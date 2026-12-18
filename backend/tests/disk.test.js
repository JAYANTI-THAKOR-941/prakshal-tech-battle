import test from 'node:test'
import assert from 'node:assert/strict'
import { serviceLab } from '../src/engine/validation/service-labs.js'
import { grade } from '../src/engine/scoring/index.js'
import { simulate } from '../../frontend/src/games/hardware/level2/diskModel.js'

const challenge = n => serviceLab({ id: 'h9' }, a => [...a.slice(n), ...a.slice(0, n)])
test('every disk variant can be solved with the simulator', () => {
  for (let n = 0; n < 3; n++) {
    const lab = challenge(n)
    assert.equal(lab.view.cases.length, 5)
    assert.equal(grade(lab, lab.key, 20), 20)
    for (const [i, task] of lab.view.cases.entries()) {
      let parts = task.parts
      assert.equal(grade(lab, { [i]: lab.key[i] }, 20), 4)
      for (const cmd of lab.key[i]) {
        const result = simulate(parts, cmd)
        assert.ifError(result.error)
        parts = result.parts
        assert.equal(parts.reduce((sum, p) => sum + p.size, 0), 500)
        assert.deepEqual(parts[0], task.parts[0])
        const letters = parts.map(p => p.letter).filter(Boolean)
        assert.equal(new Set(letters).size, letters.length)
      }
    }
  }
})
test('protects Windows, drive letters, adjacency and format limits', () => {
  const parts = challenge(0).view.cases[1].parts
  for (const cmd of [
    { op: 'delete', target: 0 }, { op: 'extend', target: 1, size: 10 },
    { op: 'letter', target: 2, letter: 'D' },
    { op: 'create', target: 3, letter: 'E', fs: 'FAT32', size: 33 },
  ]) assert.ok(simulate(parts, cmd).error)
})
test('awards ordered partial credit and supports saved Device Manager attempts', () => {
  const lab = challenge(0)
  const [first, last] = lab.key[4]
  assert.equal(grade(lab, {4: [first]}, 20), 2)
  assert.equal(grade(lab, {4: [last, first]}, 20), 0)
  const old = { view: { id: 'h9', activity: 'device-manager' }, key: {0: 'Update driver'} }
  assert.equal(grade(old, old.key, 20), 20)
})
