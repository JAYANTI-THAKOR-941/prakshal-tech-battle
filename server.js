const {DatabaseSync}=require('node:sqlite'), {randomBytes,randomInt}=require('node:crypto')
const missions=require('./missions'), db=new DatabaseSync(process.env.DB || 'battle.db')
const admin=process.env.ADMIN_KEY || randomBytes(12).toString('hex')
if(!process.env.ADMIN_KEY) console.log('Teacher key',admin)
db.exec('CREATE TABLE IF NOT EXISTS players(code TEXT PRIMARY KEY,data TEXT)')
const save=p=>db.prepare('INSERT OR REPLACE INTO players VALUES (?,?)').run(p.code,JSON.stringify(p))
const pass=[60,70,75], seconds=[600,900,1200]
function shuffle(a){
 for(let i=a.length-1;i>0;i--){
  let j=randomInt(i+1)
  ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
function task(p){
 const [title,...pairs]=missions[p.track][p.level][1+p.step].split('|')
 return {title,rows:pairs.map(x=>x.split('=')[0]),answers:pairs.map(x=>x.split('=')[1])}
}
function finish(p,now){
 p.time+=Math.min(seconds[p.level],now-p.start)
 p.start=null
 p.status=p.scores[p.level]<pass[p.level]?'out':p.level===2?'winner':'ready'
 if(p.status==='ready') p.level++
 save(p)
}
function expire(p,now){
 if(p.start && now>=p.start+seconds[p.level]) finish(p,now)
 return p
}
function api({action,key,code,name,track,answers,id},now=Math.floor(Date.now()/1000)){
 if(action==='issue'||action==='roster'){
  if(key!==admin) throw Error('Check teacher key')
  if(action==='issue'){
   if(typeof name!=='string'||!name.trim()||name.length>40||![0,1].includes(track)) throw Error('Check student details')
   code=randomBytes(6).toString('hex')
   save({code,name:name.trim(),track,status:'ready',level:0,scores:[0,0,0],time:0})
   return {code}
  }
  return db.prepare('SELECT data FROM players').all().map(r=>expire(JSON.parse(r.data),now))
 }
 if(action==='board'){
  return db.prepare('SELECT data FROM players').all().map(r=>expire(JSON.parse(r.data),now))
   .filter(p=>p.track===track&&p.status==='winner')
   .map(({name,scores,time})=>({name,total:scores.reduce((a,b)=>a+b),time}))
   .sort((a,b)=>b.total-a.total||a.time-b.time)
 }
 const row=db.prepare('SELECT data FROM players WHERE code=?').get(String(code))
 if(!row) throw Error('Check entry code')
 const p=expire(JSON.parse(row.data),now)
 if(action==='start'&&p.status==='ready'&&id===p.level){
  Object.assign(p,{status:'playing',step:0,start:now})
  save(p)
 }
 if(action==='submit'&&p.status==='playing'&&id===p.level+'-'+p.step){
  const correct=task(p).answers
  if(!Array.isArray(answers)||answers.length!==4||new Set(answers).size!==4||!answers.every(a=>correct.includes(a))) throw Error('Complete all four matches')
  p.scores[p.level]+=5*correct.filter((a,i)=>answers[i]===a).length
  if(++p.step===5) finish(p,now)
  else save(p)
 }
 const result={...p,titles:missions[p.track].map(m=>m[0]),pass,seconds}
 if(p.status==='playing'){
  const {title,rows,answers}=task(p)
  Object.assign(result,{title,rows,choices:shuffle(answers),left:p.start+seconds[p.level]-now})
 }
 return result
}
module.exports=api
if(require.main===module){
 const page=require('node:fs').readFileSync(__dirname+'/index.html')
 require('node:http').createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  if(req.url==='/'&&req.method==='GET'){
   res.setHeader('Content-Type','text/html; charset=utf-8')
   return res.end(page)
  }
  res.setHeader('Content-Type','application/json')
  try{
   if(req.url!=='/api'||req.method!=='POST'||req.headers['content-type']!=='application/json') throw Error('Invalid request')
   let body=''
   req.setEncoding('utf8')
   for await(const chunk of req){body+=chunk;if(body.length>4096) throw Error('Request too large')}
   res.end(JSON.stringify(api(JSON.parse(body))))
  }catch(e){res.writeHead(400);res.end(JSON.stringify({error:e.message}))}
 }).listen(process.env.PORT||3000,()=>console.log('Open http://localhost:'+(process.env.PORT||3000)))
}
