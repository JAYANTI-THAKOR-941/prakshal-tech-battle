import {useState} from 'react'
import {Router,Network,Monitor,Cable,Trash2} from 'lucide-react'
import './infrastructure.css'
const devices=[['router','Router',Router,50,13],['switch','Switch',Network,50,43],['pc1','PC 01',Monitor,18,80],['pc2','PC 02',Monitor,50,80],['pc3','PC 03',Monitor,82,80]]
const links=[['router','switch'],['switch','pc1'],['switch','pc2'],['switch','pc3']]
export default function Infrastructure({v,s,set}){
 const [selected,pick]=useState(null)
 const [cable,choose]=useState('Straight-through')
 const [message,notice]=useState('Select two devices to connect them.')
 const connect=id=>{
 if(!selected){pick(id);return}
 if(selected===id){pick(null);return}
 const pair=[selected,id].sort().join('-')
 const i=links.findIndex(l=>[...l].sort().join('-')===pair)
 if(i<0){notice('This connection is outside the requested topology. Try another device.');pick(null);return}
 set({...s,[i]:cable});pick(null);notice('Connection recorded. Select another pair.')
 }
 const count=links.filter((_,i)=>s[i]).length
 return <section className="infra"><header><Network size={34}/><div><small>NETWORK WARRIORS / LEVEL 03</small><h3>Network Infrastructure Builder</h3><span>Office LAN · 20 marks</span></div></header>
 <div className="infra-brief"><b>Mission: Build a small office LAN</b><p>Connect the router to the switch and all three PCs to the switch using the appropriate cable. Then choose the device that routes between networks.</p></div>
 <div className="infra-layout"><aside><h4>Cable toolbox</h4>{['Straight-through','Crossover','Coaxial'].map(c=><button type="button" key={c} aria-pressed={cable===c} onClick={()=>choose(c)}><Cable size={18}/>{c}</button>)}<small>Choose cable, then click two devices.</small><button type="button" onClick={()=>{set({});pick(null);notice('Workspace cleared.')}}><Trash2 size={16}/> Reset lab</button></aside>
 <div className="infra-work"><div className="infra-bar"><b>Logical workspace</b><span>{count}/4 links placed</span></div><div className="infra-canvas"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{links.map(([a,b],i)=>{const x=devices.find(d=>d[0]===a),y=devices.find(d=>d[0]===b);return s[i]&&<line key={i} x1={x[3]} y1={x[4]} x2={y[3]} y2={y[4]} stroke="#27915c" strokeWidth=".65" strokeDasharray={s[i]==='Coaxial'?'2 1':undefined}/>})}</svg>{devices.map(([id,label,Icon,x,y])=><button type="button" key={id} className="infra-device" aria-pressed={selected===id} style={{left:x+'%',top:y+'%'}} onClick={()=>connect(id)}><Icon size={30}/><b>{label}</b><small>{id==='switch'?'LAN ports':id==='router'?'G0/0':'Ethernet'}</small></button>)}</div><p role="status">{message}</p></div></div>
 <div className="infra-links">{links.map(([a,b],i)=><div key={i}><span>{devices.find(d=>d[0]===a)[1]} ↔ {devices.find(d=>d[0]===b)[1]}</span><b>{s[i]||'Not connected'}</b>{s[i]&&<button type="button" aria-label={'Remove link '+(i+1)} onClick={()=>{const next={...s};delete next[i];set(next)}}><Trash2 size={15}/></button>}</div>)}</div>
 <article className="infra-quiz"><h4>Final objective · 4 marks</h4><p>{v.fields[4][0]}</p>{v.fields[4][1].map(c=><button type="button" key={c} aria-pressed={s[4]===c} onClick={()=>set({...s,4:c})}>{c}</button>)}</article></section>
}