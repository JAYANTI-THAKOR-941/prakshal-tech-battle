import {useState} from 'react'
import {Router,Network,Monitor,Cable,Trash2} from 'lucide-react'
import './infrastructure.css'
const devices=[['router','Router',Router,50,15],['switch','Switch',Network,50,46],['pc1','PC 01',Monitor,18,82],['pc2','PC 02',Monitor,50,82],['pc3','PC 03',Monitor,82,82]]
const links=[['router','switch'],['switch','pc1'],['switch','pc2'],['switch','pc3']]
function DeviceArt({id}){
 const pc=id.startsWith('pc')
 return <svg className="lan-art" viewBox="0 0 180 100" aria-hidden="true">
 <defs><linearGradient id={'metal-'+id} x2="0" y2="1"><stop stopColor="#526776"/><stop offset="1" stopColor="#172b38"/></linearGradient></defs>
 {pc?<><path d="M15 12H126V77H15Z" fill="#263c48" stroke="#132b36" strokeWidth="3"/><rect x="22" y="19" width="97" height="50" rx="2" fill="#bce6e2"/><path d="M22 58L58 19H90L44 69H22Z" fill="#e4f6f3"/><path d="M64 77V88H43V93H100V88H79V77" fill="#526776"/><rect x="137" y="13" width="29" height="78" rx="4" fill="#263c48"/><rect x="143" y="22" width="17" height="4" fill="#8498a1"/><circle cx="151" cy="79" r="3" fill="#5edb9a"/></>:<><path d="M9 39L28 22H157L173 39V73H9Z" fill={'url(#metal-'+id+')'}/><path d="M9 39H173V73H9Z" fill="#263b48"/><path d="M9 39L28 22H157L173 39Z" fill="#718591"/>{Array.from({length:id==='router'?4:8},(_,i)=><g key={i}><rect x={22+i*17} y="49" width="13" height="13" rx="1" fill="#0c1c25" stroke="#9baab1"/><path d={'M'+(25+i*17)+' 51v4m3-4v4m3-4v4'} stroke="#d7b46c"/><circle cx={28+i*17} cy="66" r="1.5" fill="#65d49a"/></g>)}{id==='router'&&<><path d="M30 23V5M150 23V5" stroke="#263b48" strokeWidth="5" strokeLinecap="round"/><circle cx="153" cy="55" r="3" fill="#65d49a"/></>}</>}
 </svg>
}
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
 return <section className="infra"><header><Network size={34}/><div><small>NETWORK WARRIORS / LEVEL 03</small><h3>Network Infrastructure Builder</h3><span>Physical network lab · 20 marks</span></div></header>
 <div className="infra-brief"><b>Mission: Build a small office LAN</b><p>Connect the router to the switch and all three PCs to the switch using the appropriate cable. Then choose the device that routes between networks.</p></div>
 <div className="infra-layout"><aside><h4>Cable toolbox</h4>{['Straight-through','Crossover','Coaxial'].map(c=><button type="button" key={c} aria-pressed={cable===c} onClick={()=>choose(c)}><Cable size={18}/>{c}</button>)}<small>Choose cable, then click two devices.</small><button type="button" onClick={()=>{set({});pick(null);notice('Workspace cleared.')}}><Trash2 size={16}/> Reset lab</button></aside>
 <div className="infra-work"><div className="infra-bar"><b>Office LAN / Physical workspace</b><span>{count}/4 links placed</span></div><div className="infra-canvas"><div className="lan-zone lan-zone-top">01 / NETWORK GATEWAY</div><div className="lan-zone lan-zone-mid">02 / DISTRIBUTION</div><div className="lan-zone lan-zone-bottom">03 / OFFICE WORKSTATIONS</div><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{links.map(([a,b],i)=>{const x=devices.find(d=>d[0]===a),y=devices.find(d=>d[0]===b);return s[i]&&<line key={i} x1={x[3]} y1={x[4]} x2={y[3]} y2={y[4]} stroke="#16a36b" strokeWidth=".8" vectorEffect="non-scaling-stroke" style={{strokeWidth:3}} strokeDasharray={s[i]==='Coaxial'?'2 1':undefined}/>})}</svg>{devices.map(([id,label,Icon,x,y])=><button type="button" key={id} className="infra-device" aria-pressed={selected===id} style={{left:x+'%',top:y+'%'}} onClick={()=>connect(id)}><DeviceArt id={id}/><b>{label}</b><small>{id==='switch'?'8-port Ethernet switch':id==='router'?'Gateway · G0/0':'NIC · Ethernet'}</small></button>)}</div><p role="status">{message}</p></div></div>
 <div className="infra-links">{links.map(([a,b],i)=><div key={i}><span>{devices.find(d=>d[0]===a)[1]} ↔ {devices.find(d=>d[0]===b)[1]}</span><b>{s[i]||'Not connected'}</b>{s[i]&&<button type="button" aria-label={'Remove link '+(i+1)} onClick={()=>{const next={...s};delete next[i];set(next)}}><Trash2 size={15}/></button>}</div>)}</div>
 <article className="infra-quiz"><h4>Final objective · 4 marks</h4><p>{v.fields[4][0]}</p>{v.fields[4][1].map(c=><button type="button" key={c} aria-pressed={s[4]===c} onClick={()=>set({...s,4:c})}>{c}</button>)}</article></section>
}