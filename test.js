process.env.DB=':memory:'
process.env.ADMIN_KEY='test'
const api=require('./server'), assert=require('node:assert/strict'), test=require('node:test')
const issue=track=>api({action:'issue',key:'test',name:'A',track}).code
for(const track of [0,1]) test('Full course '+track,()=>{
 const code=issue(track)
 let state
 for(let id=0;id<3;id++){
  state=api({code,action:'start',id})
  for(let i=0;i<5;i++){
   const answers=require('./missions')[track][id][i+1].split('|').slice(1).map(x=>x.split('=')[1])
   assert.equal(new Set(answers).size,4)
   const req={code,action:'submit',id:id+'-'+i,answers}
   state=api(req)
   assert.equal(api(req).scores[id],(i+1)*20)
  }
 }
 assert.equal(state.status,'winner')
 assert.equal(api({action:'board',track})[0].total,300)
})
test('Locks and expiration',()=>{
 const code=issue(0)
 assert.equal(api({code,action:'start',id:2}).status,'ready')
 api({code,action:'start',id:0},100)
 assert.equal(api({code},700).status,'out')
 assert.equal(api({code,action:'start',id:0},701).status,'out')
})
