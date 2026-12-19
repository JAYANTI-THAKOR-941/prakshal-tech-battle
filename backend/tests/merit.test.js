import { closeSelection } from '../src/engine/competition/result.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { canEnter, meritRows } from '../src/engine/competition/merit.js'

function candidate(roll, score, time) {
  return {
    studentId: { rollNumber: roll }, status: 'qualified',
    progress: { levels: [{ number: 1, status: 'qualified', score, startedAt: new Date(0), submittedAt: new Date(time) }] },
  }
}

test('first level is open, each subsequent level requires its own selection', () => {
  const fresh = { status: 'ready', progress: { levels: [] } }
  assert.ok(canEnter(fresh, 1))
  assert.ok(!canEnter(fresh, 2))
  const a = candidate('01', 100, 8000)
  assert.ok(!canEnter(a, 2))
  a.approvedLevel = 3
  assert.ok(!canEnter(a, 3))
  a.approvedLevel = 2
  assert.ok(canEnter(a, 2))
  a.progress.levels.push({ number: 2, status: 'qualified' })
  assert.ok(!canEnter(a, 3))
  a.approvedLevel = 3
  assert.ok(canEnter(a, 3))
  a.progress.levels[1].status = 'failed'
  assert.ok(!canEnter(a, 3))
})

test('merit uses previous level only and shares equal ranks', () => {
  const entries = [candidate('A', 81, 1250), candidate('B', 90, 1400),
    candidate('C', 90, 1200), candidate('D', 90, 1200), candidate('E', 15, 900)]
  entries[0].approvedLevel = 2
  entries[1].progress.levels.push({ number: 2, status: 'playing' })
  entries[4].progress.levels[0].status = 'failed'
  entries[4].status = 'eliminated'
  const rows = meritRows(entries, 2)
  assert.deepEqual(rows.map(r => [r.roll, r.rank]), [['C', 1], ['D', 1], ['B', 3], ['A', 4], ['E', 5]])
  assert.ok(rows[2].started)
  assert.ok(rows[3].selected)
  assert.deepEqual(meritRows(entries, 3), [])
})

test('publishing closes merit decisions without awarding a win or changing scores', () => {
  for (const approved of [false, true]) {
    const row = candidate('01', 92, 2500)
    row.progress.totalScore = 92
    row.progress.totalTime = 2500
    if (approved) row.approvedLevel = 2
    closeSelection(row)
    assert.equal(row.status, approved ? 'did-not-start' : 'not-selected')
    assert.equal(row.result.totalScore, 92)
    assert.equal(row.result.level1Score, 92)
    assert.equal(row.result.isWinner, false)
    assert.equal(meritRows([row], 2)[0].selected, approved)
    assert.equal(canEnter(row, 2), false)
  }
})

test('rejected Level 1 students require explicit Level 2 approval and cannot bypass Level 3', () => {
  const a = candidate('R', 15, 900)
  a.status = 'eliminated'
  a.progress.levels[0].status = 'failed'
  a.progress.totalScore = 15
  a.progress.totalTime = 900
  a.result = { isPublished: false }
  assert.equal(canEnter(a, 2), false)
  assert.equal(meritRows([a], 2)[0].previousStatus, 'failed')
  a.approvedLevel = 2
  assert.equal(canEnter(a, 2), true)
  assert.equal(meritRows([a], 2)[0].selected, true)
  assert.equal(canEnter(a, 3), false)
  delete a.approvedLevel
  assert.equal(canEnter(a, 2), false)
  a.approvedLevel = 2
  a.result.isPublished = true
  assert.equal(canEnter(a, 2), false)
  a.result.isPublished = false
  closeSelection(a)
  assert.equal(a.status, 'did-not-start')
  assert.equal(a.result.level1Score, 15)
  assert.equal(a.result.isWinner, false)
  assert.equal(canEnter(a, 2), false)
  assert.equal(meritRows([a], 2)[0].selected, true)
})
