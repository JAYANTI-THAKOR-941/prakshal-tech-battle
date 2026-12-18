import { useState } from 'react'
import { Cpu, Fan, MemoryStick, HardDrive, Zap, Cable, Check, Power, Lightbulb, ScanLine, MonitorCheck } from 'lucide-react'
import './study-pc.css'

const icons = [Cpu, Fan, MemoryStick, HardDrive, Zap, Cable]
function Tower({ s, active }) {
  return <div className={'pc-case' + (s.boot ? ' running' : '')} aria-label="Open computer case">
    <div className="pc-board">
      <img src="/images/hardware/b450.webp" alt="ASUS TUF B450-PLUS with the current installation point highlighted" />
      {s[0] && <span className="pc-chip">CPU</span>}
      {s[1] && <span className="pc-fan" />}
      {s[2] && <span className="pc-dimm" />}
      {s[3] && <span className="pc-drive">SSD</span>}
      {s[5] && <span className="pc-plug" />}
      {active < 6 && active !== 4 && <span className={'pc-target at'+active}><b>{active+1}</b></span>}
    </div>
    <div className="pc-bay">
      <div className={s[4] ? 'pc-psu' : ''}>{s[4] ? s[4] : 'PSU bay'}</div>
      {active === 4 && <span className="pc-target at4"><b>5</b></span>}
      <span><Power size={14}/>{s.boot ? 'Online' : 'Power off'}</span>
    </div>
  </div>
}
export default function StudyPC({ v, s, set, test }) {
  const steps = v.build
  const count = steps.filter((_, i) => s[i]).length
  const [index, jump] = useState(s.inspect ? steps.length : count)
  const [hint, show] = useState(false)
  const [busy, wait] = useState(false)
  const [message, notify] = useState('')
  const step = steps[index]
  function go(i) { jump(i); show(false); notify('') }
  function fit(value) {
    const next = { ...s, [index]: value, order: s[index] ? s.order : [...(s.order || []), index],
      inspect: false, boot: false }
    set(next)
    go(steps.filter((_, i) => next[i]).length)
  }
  async function inspect() {
    wait(true)
    try {
      const { review } = await test({ ...s, inspect: true })
      if (!Array.isArray(review) || review.length !== steps.length) throw Error()
      const wrong = review.indexOf(false)
      if (wrong >= 0) {
        go(wrong)
        show(true)
        notify('Check this part and choose a replacement.')
      } else set({ ...s, inspect: true })
    } catch {
      notify('Inspection unavailable. Check your connection and try again.')
    } finally { wait(false) }
  }
  return <div className="pc-lab">
    <div className="pc-head"><div><strong>Study PC</strong><small>AM4 · DDR4 · Integrated graphics</small></div>
      <div><b>{count} / 6 fitted</b><progress value={count} max="6"/></div>
    </div>
    <div className="pc-work">
      <div className="pc-view">
        <Tower s={s} active={index}/>
        <small>Photo by <a href="https://commons.wikimedia.org/wiki/File:ASUS_TUF_B450-PLUS_GAMING_20181221.jpg" target="_blank" rel="noreferrer">Tiia Monto</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a> · Rotated with overlays</small>
      </div>
      <div className="pc-panel">
        <div className="pc-rail">{steps.map(({title}, i) => {
          const Icon = icons[i]
          return <button key={title} title={title} aria-label={'Step '+(i+1)+' '+title}
            aria-current={index === i ? 'step' : undefined} disabled={busy || s.boot || i > count}
            onClick={() => go(i)}><Icon size={19}/>{s[i] && <Check size={12}/>}</button>
        })}</div>
        <div aria-live="polite">
          {message && <p className="pc-error">{message}</p>}
          {step ? <>
            <small>Step {index+1} of 6 · {step.title}</small>
            <h3>{step.question}</h3>
            <div className="pc-options">{step.options.map((value,i) =>
              <button key={value} aria-pressed={s[index] === value} onClick={() => fit(value)}>
                <b aria-hidden="true">{'ABC'[i]}</b>{value}
              </button>)}</div>
            <button className="pc-help" aria-expanded={hint} onClick={() => show(!hint)}><Lightbulb size={16}/>{hint ? 'Hide hint' : 'Show hint'}</button>
            {hint && <p className="pc-tip">{step.hint}</p>}
            {count === 6 && <button className="pc-help" onClick={() => go(6)}>Back to review</button>}
          </> : <>
            {s.boot ? <div className="pc-success"><MonitorCheck size={28}/><strong>POST passed</strong><p>Your PC started successfully. Submit your build to finish.</p></div>
              : <h3>{s.inspect ? 'All six parts passed inspection' : 'Review your build'}</h3>}
            <div className="pc-list">{steps.map(({title},i) =>
              <button key={title} disabled={busy || s.boot} onClick={() => go(i)}><span>{title}</span><b>{s[i]}</b></button>)}</div>
            {!s.boot && <button className="pc-action" disabled={busy} onClick={s.inspect ? () => set({...s, boot:true}) : inspect}>
              {s.inspect ? <><Power size={18}/>Start PC</> : <><ScanLine size={18}/>{busy ? 'Inspecting…' : 'Inspect build'}</>}
            </button>}
          </>}
        </div>
      </div>
    </div>
  </div>
}
