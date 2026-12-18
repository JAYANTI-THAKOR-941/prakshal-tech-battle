import {useState} from 'react'
import {Router,Terminal,RotateCcw,ChevronRight} from 'lucide-react'
import './router-lab.css'
const prompts=['Router>','Router#','Router(config)#','Router(config-if)#','Router(config-if)#']
export default function RouterLab({v,s,set}){
 const [command,change]=useState('')
 const step=v.fields.findIndex((_,i)=>!s[i])
 const done=step===-1
 const count=v.fields.filter((_,i)=>s[i]).length
 const submit=()=>{if(done||!command.trim())return;set({...s,[step]:command.trim().toLowerCase().replace(/\\s+/g,' ')});change('')}
 return <section className="router-lab"><header><Router size={36}/><div><small>NETWORK WARRIORS / LEVEL 03</small><h3>Router Configuration Challenge</h3><p>Cisco IOS command practice · 20 marks</p></div><strong>{count}/5</strong></header>
 <div className="rl-layout"><aside><h4>Lab equipment</h4><svg viewBox="0 0 240 125" className="rl-art" aria-label="Router front panel"><path d="M15 45L38 24H204L225 45V91H15Z" fill="#72858f"/><rect x="15" y="45" width="210" height="46" rx="4" fill="#263b48"/>{[0,1,2,3].map(i=><g key={i}><rect x={30+i*33} y="57" width="24" height="20" fill="#101e27" stroke="#a3b2b8"/><path d={'M'+(35+i*33)+' 60v7m4-7v7m4-7v7m4-7v7'} stroke="#c9a55c"/><text x={42+i*33} y="105" fontSize="9" textAnchor="middle" fill="currentColor">G0/{i}</text></g>)}<circle cx="207" cy="68" r="4" fill="#5edb9a"/></svg><b>Router 01</b><small>GigabitEthernet 0/0</small><div className="rl-info"><small>ASSIGNED NETWORK</small><b>{v.network}</b><small>Interface address</small><b>{v.network?.replace(/\.0\/24$/,'.1/24')}</b></div><h4>Configuration objectives</h4>{v.fields.map(([label],i)=><div className="rl-objective" key={i}><span>{s[i]?'✓':i+1}</span>{label}</div>)}<button type="button" onClick={()=>{set({});change('')}}><RotateCcw size={15}/> Reset console</button></aside>
 <div className="rl-main"><div className="rl-console"><div className="rl-consolebar"><Terminal size={17}/> Router 01 — IOS practice console <span>SIMULATION</span></div><div className="rl-screen"><p>Router configuration training session</p><p>Enter the full command for each objective.</p>{v.fields.map((_,i)=>s[i]&&<div key={i}><span>{prompts[i]}</span> {s[i]}</div>)}{done?<p>All five commands recorded. Submit the challenge for scoring.</p>:<div className="rl-input"><label htmlFor="rl-command">{prompts[step]}</label><input id="rl-command" value={command} onChange={e=>change(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();submit()}}} autoComplete="off" spellCheck={false} placeholder="Type command"/></div>}</div></div>
 {!done&&<article className="rl-task"><small>OBJECTIVE {step+1} / 5 · 4 MARKS</small><h4>{v.fields[step][0]}</h4><button type="button" disabled={!command.trim()} onClick={submit}>Record command <ChevronRight size={16}/></button></article>}
 <div className="rl-progress"><progress value={count} max={5}/><span>{count} of 5 commands recorded</span></div><p className="rl-note">Training console records commands in sequence. It does not execute real IOS commands or verify correctness until scoring.</p></div></div></section>
}
