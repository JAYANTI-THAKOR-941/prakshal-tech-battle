import { useState } from 'react'
import { Monitor, Server, Network, ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react'
import './protocol-ports.css'

export default function ProtocolPorts({ v, s, set }) {
  const [index, select] = useState(0)
  const ticket = v.cases[index]
  const filled = v.cases.reduce((n, _, i) => n + Number(!!s[i*2]) + Number(!!s[i*2+1]), 0)
  const complete = i => !!s[i*2] && !!s[i*2+1]
  return <div className="portMaster">
    <header className="pmHead"><div><small>NETWORK OPERATIONS CENTER</small><h2>Protocol &amp; Port Master</h2><p>Configure the correct service for each connection.</p></div><strong>{filled}/20 selected</strong></header>
    <progress max={20} value={filled} aria-label="Selections completed"/>
    <nav className="pmNav" aria-label="Service tickets">{v.cases.map((_,i)=><button key={i} type="button" aria-current={i===index?'step':undefined} className={complete(i)?'pmDone':''} onClick={()=>select(i)}>{complete(i)?<CheckCircle2 size={16}/>:i+1}</button>)}</nav>
    <section className="pmTicket"><small>SERVICE TICKET {index+1} / {v.cases.length}</small><h3>{ticket.task}</h3>
      <div className="pmNetwork"><div><Monitor size={48}/><b>{ticket.client}</b></div><div className="pmLink"><Network size={24}/><span>{s[index*2] || 'Protocol ?'}</span><span>Port {s[index*2+1] || '?'}</span></div><div><Server size={48}/><b>{ticket.server}</b></div></div>
      {[['01 · Select protocol',ticket.protocols],['02 · Select destination port',ticket.ports]].map(([label,options],j)=><fieldset key={j}><legend>{label}</legend><div className="pmOptions">{options.map(option=><button key={option} type="button" aria-pressed={s[index*2+j]===option} onClick={()=>set({...s,[index*2+j]:option})}>{option}</button>)}</div></fieldset>)}
    </section>
    <footer className="pmFoot"><button type="button" disabled={!index} onClick={()=>select(index-1)}><ArrowLeft size={16}/> Previous</button><small>{complete(index)?'Ticket configured · not yet graded':'Choose both values'}</small><button type="button" disabled={index===v.cases.length-1} onClick={()=>select(index+1)}>Next <ArrowRight size={16}/></button></footer>
    <p className="pmNote">Each correct selection earns 1 mark. Answers are graded when you submit the challenge.</p>
  </div>
}
