import test from 'node:test'
import assert from 'node:assert/strict'
import { generate } from '../src/engine/validation/challenges.js'
import { check, grade } from '../src/engine/scoring/index.js'
import { syllabus } from '../src/seeds/curriculum.js'
import { solve } from './solutions.js'

const lab = id => generate({_id:id,variations:[]})
for (const [i,marks] of [20,15,15,20,30].entries()) {
  const id='h'+(11+i)
  test(id+' assigns a complete IT support activity with partial credit', async()=>{
    for(let n=0;n<10;n++){
      const [name,instructions]=syllabus[25+i]
      const ch=await generate({_id:id,name,instructions,variations:[]})
      assert.equal(ch.view.activity,'it-support')
      assert.ok(!('key' in ch.view))
      assert.ok(ch.view.jobs.every(job=>job.title && job.task))
      assert.equal(grade(ch,{},marks),0)
      const state=solve(ch)
      assert.equal(grade(ch,state,marks),marks)
      assert.equal(Object.keys(state).length,ch.view.count)
      for(const k of Object.keys(state)){
        const partial={...state}
        delete partial[k]
        assert.ok(grade(ch,partial,marks)<marks)
      }
    }
  })
}
test('setup rejects backup selection, and commands must run in order',async()=>{
  const setup=await lab('h11')
  assert.equal(grade(setup,{...setup.key,3:{...setup.key[3],disk:'Disk 1'}},20),16)
  const cmd=await lab('h12')
  assert.equal(grade(cmd,{...cmd.key,0:{cmd:'HOSTNAME'}},15),15)
  assert.equal(grade(cmd,{...cmd.key,1:{cmd:'dir'}},15),3)
})
test('permissions require the right user and settings must pass a retest',async()=>{
  const users=await lab('h13')
  assert.equal(grade(users,{...users.key,0:{...users.key[0],role:'Administrator'}},15),0)
  const fixes=await lab('h14')
  assert.deepEqual(check(fixes,{...fixes.key,3:{...fixes.key[3],notes:true}}),[true,true,true,false])
})
test('workstation verification depends on all seven correct settings',async()=>{
  const office=await lab('h15')
  assert.equal(grade(office,{...office.key,7:null},30),28)
  assert.equal(grade(office,{...office.key,6:{...office.key[6],ip:'0.0.0.0'}},30),24)
  assert.equal(grade(office,{...office.key,2:{app:'Media Player'}},30),20)
})
test('legacy firmware, diagnostics and repair attempts still grade their snapshots',()=>{
  for(const id of ['h11','h12','h13','h14']){
    const old={view:{id,fields:['fault'],tickets:[{}]},key:{0:'original'}}
    assert.equal(grade(old,{0:'original',apply0:true},20),20)
  }
  const old={view:{id:'h15',items:['test']},key:{0:'repair',bootDevice:'USB'}}
  assert.equal(grade(old,{...old.key,off:true,inspect:true,boot:true},30),30)
})
