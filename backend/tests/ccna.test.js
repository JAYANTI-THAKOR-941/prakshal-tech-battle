import test from 'node:test'
import assert from 'node:assert/strict'
import { ccnaBank, drawCCNA } from '../src/seeds/ccna.js'
import { grade } from '../src/engine/scoring/index.js'
import { generate } from '../src/engine/validation/challenges.js'

test('CCNA log sheet covers ten groups without duplicate questions', () => {
  const rows = ccnaBank.flat()
  assert.equal(new Set(rows.map((row) => row[1])).size, 40)
  for (const [day, , ...choices] of rows) {
    assert.ok(day >= 1 && day <= 71)
    assert.equal(new Set(choices).size, 4)
  }
  const draw = drawCCNA((a) => a.slice().reverse())
  for (const group of ccnaBank) assert.equal(draw.filter((row) => group.includes(row)).length, 2)
})

test('Rapid Fire gives one mark per correct response', async () => {
  const challenge = await generate({ _id: 'n5', variations: [] })
  const { view, key } = challenge
  assert.equal(view.fields.length, 20)
  view.fields.forEach(([prompt, options], i) => {
    const row = ccnaBank.flat().find((q) => q[1] === prompt)
    assert.equal(row[0], view.days[i])
    assert.equal(row[2], key[i])
    assert.ok(options.includes(key[i]))
  })
  assert.equal(grade(challenge, key, 20), 20)
  assert.equal(grade(challenge, { 0: key[0] }, 20), 1)
  assert.equal(grade(challenge, {}, 20), 0)
})
