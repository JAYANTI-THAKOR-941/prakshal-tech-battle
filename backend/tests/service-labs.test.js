import test from 'node:test'
import assert from 'node:assert/strict'
import { serviceLab } from '../src/engine/validation/service-labs.js'
import { grade } from '../src/engine/scoring/index.js'
import { syllabus } from '../src/seeds/curriculum.js'
const shuffle = (a) => [...a].reverse()
for (const [n, id, activity, marks] of [[21, 'h7', 'maintenance', 15], [22, 'h8', 'control-panel', 15], [23, 'h9', 'device-manager', 20]]) {
  test(id + ' generates a complete, private and gradable service lab', () => {
    const [name, instructions] = syllabus[n]
    const challenge = serviceLab({ id, name, instructions }, shuffle)
    const { view, key } = challenge
    assert.equal(view.activity, activity)
    assert.equal(view.count, marks)
    assert.equal(Object.keys(key).length, marks)
    assert.ok(!('key' in view))
    let seen = 0
    for (const task of view.cases) {
      assert.equal(task.offset, seen)
      for (let j = 0; j < task.length; j++) {
        const category = view.panel?.find(([name]) => name === key[task.offset])
        const applet = category?.[1].find(([name]) => name === key[task.offset + 1])
        const options = activity === 'control-panel'
          ? [view.panel.map(([name]) => name), category[1].map(([name]) => name), applet[1]][j]
          : task.choices || task.fields[j][1]
        assert.ok(options.includes(key[task.offset + j]))
        assert.equal(new Set(options).size, options.length)
      }
      seen += task.length
    }
    assert.equal(seen, marks)
    assert.equal(grade(challenge, key, marks), marks)
    assert.equal(grade(challenge, {}, marks), 0)
    const partial = { ...key }
    delete partial[0]
    assert.equal(grade(challenge, partial, marks), marks - 1)
    const invalid = { ...key, 0: 'invalid' }
    assert.equal(grade(challenge, invalid, marks), marks - 1)
  })
}
test('previously assigned RAM, storage and power challenges keep their scoring', () => {
  for (const id of ['h7','h8','h9']) {
    const challenge = { view: { id }, key: { 0: 'correct', 1: 'other' } }
    assert.equal(grade(challenge, { 0: 'correct', 1: 'other' }, 20), 20)
    assert.equal(grade(challenge, { 0: 'correct' }, 20), 10)
  }
})

test('existing Windows installation snapshots keep their scores', () => {
  const challenge = { view: { id: 'h8', activity: 'windows-install' }, key: { 0: 'UEFI USB installer', 1: 'US' } }
  assert.equal(grade(challenge, { 0: 'UEFI USB installer', 1: 'US' }, 15), 15)
})
