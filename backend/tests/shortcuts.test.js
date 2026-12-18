import test from 'node:test'
import assert from 'node:assert/strict'
import { shortcutView } from '../src/engine/validation/shortcuts.js'
import { generate } from '../src/engine/validation/challenges.js'
import { grade } from '../src/engine/scoring/index.js'
import { syllabus } from '../src/seeds/curriculum.js'

test('h7 has 15 distinct shortcut cards with one mark each and no client answer key', async () => {
  const [name, instructions] = syllabus[21]
  const challenge = await generate({ _id: 'h7', name, instructions, variations: [] })
  const { view, key } = challenge
  assert.equal(view.name, 'Windows Shortcut Challenge')
  assert.equal(view.activity, 'windows-shortcuts')
  assert.equal(view.count, 15)
  assert.equal(new Set(view.prompts.map(t => t.title)).size, 15)
  assert.equal(new Set(Object.values(key)).size, 15)
  assert.equal(view.rounds.length, 3)
  assert.ok(!('key' in view))
  const legacy = shortcutView({ ...view, rounds: undefined }, key)
  for (const [round, cards] of view.rounds.entries()) {
    assert.equal(cards.length, 5)
    const expected = Object.values(key).slice(5 * round, 5 * round + 5).sort()
    assert.deepEqual([...cards].sort(), expected)
    assert.deepEqual(legacy.rounds[round], expected)
  }
  for (const [i, prompt] of view.prompts.entries()) {
    assert.deepEqual(Object.keys(prompt), ['title', 'brief'])
    assert.ok(!JSON.stringify(prompt).includes(key[i]))
    assert.equal(grade(challenge, { [i]: key[i] }, 15), 1)
  }
  assert.equal(grade(challenge, key, 15), 15)
  assert.equal(grade(challenge, { ...key, 0: 'Win' }, 15), 14)
  assert.equal(grade(challenge, {}, 15), 0)
})
test('existing maintenance assignments retain original answers', () => {
  const old = { view: { id: 'h7', activity: 'maintenance' }, key: { 0: 'Inspect', 1: 'Test' } }
  assert.equal(grade(old, old.key, 15), 15)
})
