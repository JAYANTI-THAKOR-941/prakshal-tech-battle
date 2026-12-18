import test from 'node:test'
import assert from 'node:assert/strict'
import { generate } from '../src/engine/validation/challenges.js'
import { check, grade } from '../src/engine/scoring/index.js'
import { solve } from './solutions.js'
test('study PC awards six fits, inspection and startup', async () => {
  const ch = await generate({ _id: 'h10', variations: [] })
  assert.equal(ch.view.build.length, 6)
  assert.equal(ch.view.rig, 'intel-ddr5')
  assert.deepEqual(ch.view.build.map((_,i) => ch.key[i]), [
    'B760M · LGA1700 · DDR5', 'Core i5-12400 · UHD 730', '8 GB DDR5 DIMM',
    '512 GB M.2 NVMe SSD', 'LGA1700 CPU cooler', '500 W ATX PSU',
  ])
  const s = solve(ch)
  assert.equal(grade(ch, {}, 30), 0)
  assert.equal(grade(ch, s, 30), 30)
  assert.equal(grade(ch, {...s, boot:false}, 30), 27)
  assert.equal(grade(ch, {...s, inspect:false}, 30), 24)
  assert.equal(grade(ch, {...s, order:[]}, 30), 0)
  ch.view.build.forEach(({options, question, hint}, i) => {
    assert.ok(question.endsWith('?') && hint && options.includes(s[i]))
    assert.equal(new Set(options).size, 3)
    const wrong = {...s, [i]:options.find(x => x !== s[i])}
    assert.equal(grade(ch, wrong, 30), 20)
    assert.equal(check(ch, wrong)[4*i], false)
  })
})
test('existing twelve-slot assemblies retain their scoring', () => {
  const ch = {view:{id:'h10'}, key:{...Array.from({length:12},(_,i)=>'part'+i),inspect:true,boot:true}}
  assert.equal(grade(ch, solve(ch), 30), 30)
})
