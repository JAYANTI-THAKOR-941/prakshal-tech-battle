import test from 'node:test'
import assert from 'node:assert/strict'
import { generate } from '../src/engine/validation/challenges.js'
import { grade } from '../src/engine/scoring/index.js'
import { scenarios } from '../src/seeds/scenarios.js'
import { syllabus } from '../src/seeds/curriculum.js'
import { solve } from './solutions.js'

const source = category => scenarios.filter(row => row.category === category)
for (const [index, [name, instructions]] of syllabus.entries()) {
  const id = (index < 15 ? 'n' : 'h') + (index % 15 + 1)
  test(id + ' • ' + name, async () => {
    for (let run = 0; run < 10; run++) {
      const challenge = await generate({ _id: id, name, instructions, variations: [] }, source)
      const { view, key } = challenge
      assert.equal(view.id, id)
      assert.equal(grade(challenge, {}, 20), 0)
      assert.equal(grade(challenge, solve(challenge), 20), 20)
      if (id === 'h5' || id === 'n5') {
        assert.equal(view.fields.length, 20)
        assert.equal(new Set(view.fields.map(([q]) => q)).size, 20)
        view.fields.forEach(([, options], i) => {
          assert.equal(new Set(options).size, 4)
          assert.ok(options.includes(key[i]))
        })
        assert.equal(grade(challenge, { 0: key[0] }, 20), 1)
      }
    }
  })
}
