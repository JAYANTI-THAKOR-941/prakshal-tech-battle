import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import ExcelJS from 'exceljs'
import { setup, close, client, payload, app, solve } from './support.js'
import * as db from '../src/models/index.js'
import { finish, game } from '../src/engine/competition/index.js'
import { grade } from '../src/engine/scoring/index.js'
import { generate } from '../src/engine/validation/challenges.js'
before(setup)
after(close)
const admin = client()
test('reject untrusted writes, guard management and perform workbook import', async () => {
  await request(app).post('/api/auth/register').send(payload(7)).expect(403)
  await client()('auth/register', payload(7)).set('Origin', 'https://other.example').expect(403)
  await client()('admin/monitoring').expect(401)
  await admin('admin/login', { identifier: 'ROOT', password: payload(0).password }).expect(200)
  for (const name of [
    'students',
    'events',
    'competitions',
    'levels',
    'games',
    'questions',
    'monitoring',
    'results',
    'winners',
    'audit-logs',
    'settings',
  ])
    await admin('admin/' + name).expect(200)
  const book = new ExcelJS.Workbook(),
    sheet = book.addWorksheet('questions')
  sheet.addRow(['prompt', 'category', 'difficulty', 'options', 'answer', 'image'])
  sheet.addRow([
    'Which device stores data on a magnetic platter?',
    'hardware',
    'Easy',
    'RAM|HDD',
    'HDD',
    '',
  ])
  await admin('admin/questions/import', undefined, 'post')
    .attach('file', Buffer.from(await book.xlsx.writeBuffer()), 'import.xlsx')
    .expect(200)
  assert.ok(await db.Question.exists({ prompt: /magnetic platter\?/ }))
  await admin('admin/upload', undefined, 'post')
    .attach('file', Buffer.from('invalid'), 'invalid.png')
    .expect(400)
})
test('capacity, session revocation, audited retry, stale work and future events', async () => {
  const event = await db.activeEvent()
  event.capacity = 1
  await event.save()
  const clients = [client(), client()]
  for (const [n, c] of clients.entries()) {
    await c('auth/register', payload(n + 10)).expect(201)
    await c('competitions/hardware/enroll', {}).expect(200)
  }
  const { body: a } = await clients[0]('levels/h1/start', {}).expect(200)
  const id = a.studentId,
    g = a.progress.levels[0].games[0]
  await clients[1]('levels/h1/start', {}).expect(409)
  await clients[0]('games/h1/save-progress', { attemptId: g._id, state: { 0: 1 }, rev: 2 }).expect(200)
  await clients[0]('games/h1/save-progress', { attemptId: g._id, state: { 0: 2 }, rev: 2 }).expect(409)
  await clients[0]('games/h1/save-progress', {
    attemptId: g._id,
    state: { nested: { $invalid: true } },
    rev: 3,
  }).expect(422)
  await admin('admin/students/' + id + '/retry', { reason: 'Lab workstation damaged' }).expect(200)
  assert.ok(await db.AuditLog.exists({ target: a._id, reason: 'Lab workstation damaged' }))
  const { body: retry } = await clients[0]('competitions/networking/enroll', {}).expect(200)
  assert.equal(retry.attemptNumber, 2)
  await clients[1]('levels/h1/start', {}).expect(200)
  const { body: u } = await admin('admin/students/' + id)
  await admin('admin/students/' + id, { ...u, isActive: false }, 'patch').expect(200)
  await clients[0]('students/dashboard').expect(401)
  const { body: future } = await admin('admin/events', {
    name: 'Lab championship',
    year: 2027,
    status: 'open',
    start: new Date(),
    end: new Date(Date.now() + 86400000),
    capacity: 0,
    registration: true,
    participation: false,
  }).expect(200)
  await admin('admin/events/' + future.id + '/activate', {}).expect(409)
  const { body: session } = await clients[1]('attempts/current')
  const last = session.progress.levels[0].games[0]
  await clients[1]('levels/h1/submit', { attemptId: last._id, state: {}, rev: 0 }).expect(200)
  await admin('admin/events/' + future.id + '/activate', {}).expect(200)
  await clients[1]('competitions/networking/enroll', {}).expect(200)
  const { body: history } = await clients[1]('students/results')
  assert.equal(history.length, 2)
})
test('timer grading at exact thresholds unlocks the next stage or declares a winner', () => {
  for (const [i, pass] of [60, 70, 75].entries()) {
    for (const delta of [-1, 0]) {
      const l = {
        number: i + 1,
        pass,
        score: pass + delta - 10,
        startedAt: new Date(0),
        games: [
          {
            gameId: 'test',
            status: 'playing',
            maximumScore: 20,
            savedState: { 0: 'ok' },
            assignedChallenge: { view: { id: 'test' }, key: { 0: 'ok', 1: 'wrong' } },
          },
        ],
      }
      const a = {
        deadline: new Date(9000),
        progress: { levels: [l], totalTime: 0, totalScore: l.score },
      }
      finish(a, true)
      assert.equal(a.progress.totalScore, pass + delta)
      assert.equal(a.progress.totalTime, 9000)
      assert.equal(a.status, delta ? 'eliminated' : i === 2 ? 'winner' : 'qualified')
    }
  }
})
test('physical constraints, subnet and graph invariants affect grades', async () => {
  for (const id of ['n6', 'n7', 'n11', 'n15', 'h10', 'h15']) {
    const ch = await generate(await db.Game.findById(id)),
      state = solve(ch)
    if (id === 'n6') state[0] = state[1]
    if (id === 'n7') state.edges.push(state.edges[0])
    if (id === 'n11') state[0] = ch.view.prefix + '255'
    if (id === 'n15') state[2].ip = state[1].ip
    if (id === 'h10') state.order.reverse()
    if (id === 'h15') state.off = false
    assert.ok(grade(ch, state, 30) < 30)
  }
})

test('concurrent first-time seeds share one event', async () => {
  const { seed } = await import('../src/seeds/data.js')
  // setup() always connects to a disposable isolated test database.
  const { default: mongoose } = await import('mongoose')
  assert.equal(mongoose.connection.name, 'battle_test')
  await db.Settings.deleteMany({})
  const previous = await db.Event.countDocuments()
  await Promise.all([seed(true), seed(true)])
  assert.equal(await db.Settings.countDocuments(), 1)
  assert.equal(await db.Event.countDocuments(), previous)
  assert.ok(await db.activeEvent())
})
