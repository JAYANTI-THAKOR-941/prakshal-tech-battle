import test from 'node:test'
import assert from 'node:assert/strict'
import { networkLab } from '../src/engine/validation/networkLab.js'
import { grade } from '../src/engine/scoring/index.js'

test('network foundations: 40 minutes, 60 responses, server grading and port order', () => {
  for (const shuffle of [(items) => [...items], (items) => [...items].reverse()]) {
    let minutes = 0
    for (const [index, count] of [10, 10, 8, 12, 20].entries()) {
      const challenge = networkLab({ id: 'n' + (index + 1) }, shuffle, '192.168.47.')
      const { view, key } = challenge
      minutes += view.minutes
      assert.equal(view.count, count)
      assert.equal(grade(challenge, {}, 20), 0)
      assert.equal(grade(challenge, key, 20), 20)
      assert.equal(grade(challenge, { 0: key[0] }, 20), Math.floor(20 / count))
      view.fields?.forEach(([, choices], i) => {
        assert.equal(choices.length, 4)
        assert.ok(choices.includes(key[i]))
      })
      if (view.id === 'n3') {
        const plan = view.plan.flatMap(([, devices]) => devices)
        view.items.forEach((device, i) => assert.equal(plan[key[i] - 1], device))
      }
      if (view.id === 'n4') {
        assert.equal(key[8], '192.168.47.59')
        assert.equal(key[11], '192.168.47.2')
      }
    }
    assert.equal(minutes, 40)
  }
})
