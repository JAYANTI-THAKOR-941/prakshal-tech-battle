import AddressLab from './AddressLab'
import DhcpLab from './DhcpLab'
import RouterLab from './RouterLab'
import SubnetLab from './SubnetLab'
import Infrastructure from './Infrastructure'
import { Router, Network, Monitor, Server, Terminal, Calculator } from 'lucide-react'
import './network-final.css'
export default function NetworkFinal({v,s,set}) {
 if(v.id==='n11' && v.layoutVersion===2) return <Infrastructure v={v} s={s} set={set}/>
 if(v.id==='n12') return <SubnetLab v={v} s={s} set={set}/>
 if(v.id==='n13') return <RouterLab v={v} s={s} set={set}/>
 if(v.id==='n14') return <DhcpLab v={v} s={s} set={set}/>
 if(v.id==='n15') return <AddressLab v={v} s={s} set={set}/>
 const icons = {n11:Network,n12:Calculator,n13:Terminal,n14:Server,n15:Monitor}
 const Icon = icons[v.id] || Network
 const filled = v.fields.filter((_,i)=>s[i]).length
 return <section className="nf">
 <header><Icon size={32}/><div><small>NETWORK WARRIORS / LEVEL 03</small><h3>{v.name}</h3><span>5 objectives · 4 marks each</span></div></header>
 <div className="nf-map"><div><Router/>Gateway</div><i/><div><Network/>LAN switch</div><i/><div>{v.id==='n14'?<Server/>:<Monitor/>}{v.id==='n14'?'DHCP server':'Workstation'}</div></div>
 <div className="nf-progress"><span>{v.network}</span><span>{filled}/5 completed</span></div>
 <progress value={filled} max={5}/>
 <div className="nf-grid">{v.fields.map(([label,choices],i)=><article key={i}><small>OBJECTIVE {i+1} · 4 MARKS</small><h4>{label}</h4><div className="nf-options">{choices.map(choice=><button type="button" key={choice} aria-pressed={s[i]===choice} onClick={()=>set({...s,[i]:choice})}>{choice}</button>)}</div></article>)}</div>
 </section>
}
