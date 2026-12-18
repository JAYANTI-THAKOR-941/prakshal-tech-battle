import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { setup, close, solve, payload, client } from './support.js'
import * as db from '../src/models/index.js'
import { grade, ranked, qualify } from '../src/engine/scoring/index.js'
import { generate } from '../src/engine/validation/challenges.js'
import { game, sweep } from '../src/engine/competition/index.js'
import { seed } from '../src/seeds/data.js'
before(setup)
after(close)
test('qualification boundaries and shared ranks', () => {
  for (const n of [60, 70, 75]) {
    assert.ok(qualify(n, n))
    assert.ok(!qualify(n - 1, n))
  }
  assert.deepEqual(
    ranked([10, 10, 20].map((totalTime) => ({ totalTime, totalScore: 200 }))).map((x) => x.rank),
    [1, 1, 3],
  )
})
test('seed is idempotent and all 30 challenges distinguish empty and correct work', async () => {
  await db.Game.updateOne({ _id: "h7" }, { $set: { name: "PC Maintenance Lab" } })
  await db.Game.updateOne({ _id: 'h9' }, { $set: { name: 'Device Manager Lab' } })
  await db.Game.updateOne({ _id: "h8" }, { $set: { name: "Control Panel Challenge" } })
  await db.Level.updateOne({ _id: 'h2' }, { $set: { minutes: 27 } })
  await db.Level.updateOne({_id:'h3'},{$set:{name:'Hardware Doctor'}})
  const retired=['BIOS Simulator','Fault Finder','Compatibility Challenge','Repair Challenge','Bring the PC Back to Life']
  for (const [i,name] of retired.entries())
    await db.Game.updateOne({_id:'h'+(11+i)},{$set:{name,marks:[15,20,20,15,30][i]}})
  await seed(true)
  assert.equal((await db.Level.findById('h3')).name,'IT Support Engineer')
  const tasks=await db.Game.find({levelId:'h3'}).sort({order:1})
  assert.deepEqual(tasks.map(t=>t.marks),[20,15,15,20,30])
  assert.equal(tasks[4].name,'Office PC Setup Challenge')
  assert.equal((await db.Level.findById('h2')).minutes, 27)
  assert.equal((await db.Game.findById("h7")).name, "Windows Shortcut Challenge")
  assert.equal((await db.Game.findById('h9')).name, 'Disk Management Simulator')
  assert.equal((await db.Game.findById("h8")).name, "Windows Settings Challenge")
  assert.equal(await db.Game.countDocuments(), 30)
  for (const category of ['networking', 'hardware']) {
    assert.ok((await db.Question.countDocuments({ category })) >= 100)
    assert.equal(await db.Scenario.countDocuments({ category }), 20)
  }
  for (const g of await db.Game.find())
    for (let i = 0; i < 5; i++) {
      const c = await generate(g)
      assert.equal(grade(c, solve(c), g.marks), g.marks, g._id)
      assert.equal(grade(c, {}, g.marks), 0, g._id)
    }
})
test('register, dual login, access controls, lock, persistence, timeout and elimination', async () => {
  const c = client(),
    b = payload(1)
  await c('auth/register', b).expect(201)
  await c('auth/me')
    .expect(200)
    .expect((r) => assert.equal(r.body.email, b.email))
  await c('auth/register', { ...b, rollNumber: 'DIFF' }).expect(409)
  await c('auth/register', { ...b, email: 'other@example.test' }).expect(409)
  await c('admin/dashboard').expect(403)
  await c('students/profile', { role: 'admin' }, 'patch').expect(422)
  await c('competitions/networking/enroll', {}).expect(200)
  await c('competitions/hardware/enroll', {}).expect(200)
  await c('levels/h2/start', {}).expect(403)
  const { body: a } = await c('levels/h1/start', {}).expect(200)
  await c('competitions/networking/enroll', {}).expect(409)
  const g = a.progress.levels[0].games[0]
  assert.ok(!JSON.stringify(a).includes('assignedChallenge'))
  await c('games/h1/save-progress', { attemptId: g._id, state: { 0: 2 }, rev: 1 }).expect(200)
  for (const identifier of [b.rollNumber, b.email]) {
    await c('auth/logout', {}).expect(200)
    await c('auth/login', { identifier, password: b.password }).expect(200)
    const { body: f } = await c('attempts/current').expect(200)
    assert.equal(f.deadline, a.deadline)
    assert.equal(f.progress.levels[0].games[0].savedState[0], 2)
  }
  await db.Enrollment.updateOne({ _id: a._id }, { deadline: new Date(Date.now() - 10) })
  await sweep(() => {})
  assert.equal((await c('attempts/current')).body.status, 'eliminated')
  await c('levels/h2/start', {}).expect(409)
})
test('both full runs, concurrency, ranking, publication, certificate verification and export', async () => {
  const reviewer = client()
  await reviewer('admin/login', { identifier: 'ROOT', password: payload(1).password }).expect(200)
  for (const [i, track] of ['networking', 'hardware'].entries()) {
    const c = client()
    await c('auth/register', payload(i + 2)).expect(201)
    await c('competitions/' + track + '/enroll', {}).expect(200)
    for (let l = 1; l <= 3; l++) {
      const start = 'levels/' + track[0] + l + '/start'
      if (l > 1) {
        await c(start, {}).expect(403)
        const list = 'admin/merit?track=' + track + '&level=' + l
        await c(list).expect(403)
        const { body } = await reviewer(list).expect(200)
        assert.equal(body.rows.length, 1)
        const endpoint = 'admin/merit/' + body.rows[0].id
        const decision = { track, level: l, selected: true }
        await c(endpoint, decision).expect(403)
        await reviewer(endpoint, { ...decision, level: l === 2 ? 3 : 2 }).expect(409)
        await reviewer(endpoint, decision).expect(200)
        await reviewer(endpoint, { ...decision, selected: false }).expect(200)
        await c(start, {}).expect(403)
        await reviewer(endpoint, decision).expect(200)
      }
      const { body: a } = await c(start, {}).expect(200)
      if (l > 1) await reviewer('admin/merit/' + a._id, { track, level: l, selected: false }).expect(409)
      for (let n = 0; n < 5; n++) {
        const g = game(await db.Enrollment.findById(a._id))
        const path = 'games/' + g.gameId + '/submit'
        const body = { attemptId: g.id, state: solve(g.assignedChallenge), rev: 1, score: 9999 }
        const results = await Promise.all([c(path, body), c(path, body)])
        for (const r of results) assert.equal(r.status, 200, JSON.stringify(r.body.error))
      }
      const { body: f } = await c('students/dashboard')
      assert.equal(f.progress.totalScore, 100 * l)
      assert.equal(f.status, l === 3 ? 'winner' : 'qualified')
    }
    assert.equal((await c('leaderboard/' + track)).body.rows[0].totalScore, 300)
    assert.equal((await c('winners/' + track)).body.total, 0)
  }
  const c = client(),
    event = await db.activeEvent()
  await c('admin/login', { identifier: 'ROOT', password: payload(1).password }).expect(200)
  await c('admin/dashboard').expect(200)
  await c(
    'admin/events/' + event.id,
    { ...event.toObject(), status: 'closed', registration: false },
    'patch',
  ).expect(200)
  await c('admin/events/' + event.id + '/publish', {}).expect(200)
  await c('admin/events/' + event.id + '/generate', {}).expect(200)
  await c('admin/certificates/all/publish', {}).expect(200)
  const cert = await db.Certificate.findOne({ rank: 1 })
  await c('certificates/verify/' + cert.certificateId).expect(200)
  await c('certificates/' + cert.certificateId + '/download')
    .expect('Content-Type', /pdf/)
    .expect(200)
  await c('admin/reports?type=results')
    .expect('Content-Type', /spreadsheet/)
    .expect(200)
  await c('admin/certificates/' + cert.id + '/revoke', {}).expect(200)
  await c('certificates/verify/' + cert.certificateId).expect(404)
})
