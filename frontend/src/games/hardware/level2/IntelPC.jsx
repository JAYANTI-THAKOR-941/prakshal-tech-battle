import { useState } from 'react'
import { Check, Lightbulb, Power, ArrowRight, MonitorCheck, Pencil, ScanLine, Cpu, MemoryStick, HardDrive } from 'lucide-react'
import { IntelTower, Thumbnail } from './IntelTower'
import './intel-pc.css'

export default function IntelPC({v,s,set,test}) {
  const parts = v.build
  const count = parts.filter((_,i)=>s[i]).length
  const [index, jump] = useState(count)
  const [choice, pick] = useState('')
  const [hint, show] = useState(false)
  const [error, notify] = useState('')
  const [busy, wait] = useState(false)
  const current = parts[index]
  function go(i) {
    jump(i)
    pick('')
    show(false)
    notify('')
  }
  function install() {
    if (!choice) return
    const order = s[index] ? s.order : [...(s.order || []), index]
    set({...s, [index]: choice, order, inspect:false, boot:false})
    go(order.length)
  }
  async function inspect() {
    wait(true)
    try {
      const {review} = await test({...s, inspect:true})
      if (!Array.isArray(review) || review.length !== parts.length) throw Error()
      const wrong = review.indexOf(false)
      if (wrong === -1) set({...s, inspect:true})
      else {
        go(wrong)
        notify('Replace '+s[wrong]+'. It does not match the build.')
        show(true)
      }
    } catch {
      notify('Could not check the build. Please retry.')
    } finally { wait(false) }
  }
  return <div className="rig">
    <div className="rig-title"><h2>Build your PC</h2><span>{count} of 6 installed</span></div>
    <div className="rig-spec"><span><Cpu/>Core i5-12400</span><span><MemoryStick/>8 GB DDR5</span><span><HardDrive/>512 GB NVMe SSD</span></div>
    <div className="rig-layout">
      <div className="rig-scene">
        <div className="rig-status"><span><Power/>{s.boot?'Online':'Power off'}</span><b>{s.boot?'POST passed':current?.title || 'Assembly complete'}</b></div>
        <IntelTower s={s} index={index}/>
        <div className="rig-strip">{['Board','CPU','RAM','SSD','Cooler','PSU'].map((label,i)=>
          <button key={label} aria-label={'Edit '+parts[i].title} aria-current={index===i?'step':undefined}
            disabled={busy || s.boot || i>count} onClick={()=>go(i)}>
            <span>{s[i]?<Check size={15}/>:i+1}</span>{label}
          </button>)}</div>
      </div>
      <div className="rig-controls" aria-live="polite">
        {error && <div className="pc-error">{error}</div>}
        {current ? <>
          <div className="rig-row"><strong>Step 0{index+1} / 06</strong>
            <button className="rig-hint" aria-expanded={hint} onClick={()=>show(!hint)}><Lightbulb/>{hint?'Hide hint':'Hint'}</button>
          </div>
          <h3>{current.title}</h3>
          <p>{current.question}</p>
          {hint && <p className="rig-tip">{current.hint}</p>}
          <div className="rig-options">{current.options.map(value=>
            <button key={value} aria-label={value} aria-pressed={choice===value} onClick={()=>pick(value)}>
              <span><Thumbnail i={index} name={value}/></span>
              <b>{value}{s[index]===value && <small>Installed</small>}</b>
              <i>{choice===value && <Check size={14}/>}</i>
            </button>)}</div>
          <button className="rig-main" disabled={!choice} onClick={install}>Install part <ArrowRight/></button>
          {index<count && <button className="rig-cancel" onClick={()=>go(count)}>Cancel change</button>}
        </> : <>
          {s.boot ? <div className="pc-success"><MonitorCheck/>POST passed · PC ready</div> :
            <strong>{s.inspect?'Inspection passed':'All parts installed'}</strong>}
          <h3>{s.boot?'Your PC is ready':s.inspect?'Ready to start':'Check your build'}</h3>
          <p>{s.boot?'Submit your build to finish this challenge.':'Power and fan cables are connected automatically.'}</p>
          <div className="rig-review">{parts.map(({title},i)=>
            <button key={title} disabled={busy || s.boot} onClick={()=>go(i)}>
              <span><small>{title}</small>{s[i]}</span>{!s.boot && <Pencil/>}
            </button>)}</div>
          {!s.boot && <button className="rig-main" disabled={busy} onClick={s.inspect?()=>set({...s,boot:true}):inspect}>
            {s.inspect?<><Power/>Start PC</>:<><ScanLine/>{busy?'Checking…':'Inspect build'}</>}
          </button>}
        </>}
      </div>
    </div>
  </div>
}
