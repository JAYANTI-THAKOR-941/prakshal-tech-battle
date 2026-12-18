import test from 'node:test'
import assert from 'node:assert/strict'
import { generate } from '../src/engine/validation/challenges.js'
import { check, grade } from '../src/engine/scoring/index.js'
import { solve } from './solutions.js'
test('PC shop checks budget, compatible purchases, placement and startup independently', async () => {
  const ch = await generate({ _id: 'h10', variations: [] })
  const s = solve(ch)
  const marks = patch => grade(ch, {...s,...patch}, 30)
  assert.equal(ch.view.budget, 35000)
  assert.equal(ch.view.rig, 'pc-shop')
  assert.equal(grade(ch, {}, 30), 0)
  assert.equal(marks({}), 30)
  assert.equal(marks({boot:false}), 27)
  assert.equal(marks({inspect:false}), 24)
  assert.equal(marks({order:[]}), 12)
  assert.equal(marks({purchased:false}), 0)
  assert.equal(marks({chassis:'Free case'}), 0)
  assert.equal(marks({4:'Intel Quiet',chassis:'Air Mini RGB'}), 30)
  assert.equal(marks({5:'650 W Gold'}), 30)
  assert.equal(marks({5:'650 W Gold',chassis:'Air Mini RGB',total:1}), 0)
  assert.equal(marks({2:'8 GB DDR4'}), 20)
  assert.equal(marks({order:[5,0,3,2,1,4]}), 30)
  assert.ok(marks({order:[0,4,1,2,3,5]}) < 24)
  assert.ok(marks({order:[0,1,2,2,4,5]}) < 24)
  ch.view.build.forEach(({products,hint},i) => {
    assert.ok(hint && products.some(item=>item.name===s[i]))
    assert.equal(check(ch, {...s,[i]:'unknown'})[i*4], false)
  })
})
test('saved guided six-part builds keep their original answers', () => {
  const ch = {view:{id:'h10',build:Array(6).fill({})},key:{...Array.from({length:6},(_,i)=>'part'+i),inspect:true,boot:true}}
  assert.equal(grade(ch,solve(ch),30),30)
})
test('existing twelve-slot assemblies retain their scoring', () => {
  const ch = {view:{id:'h10'}, key:{...Array.from({length:12},(_,i)=>'part'+i),inspect:true,boot:true}}
  assert.equal(grade(ch, solve(ch), 30), 30)
})
