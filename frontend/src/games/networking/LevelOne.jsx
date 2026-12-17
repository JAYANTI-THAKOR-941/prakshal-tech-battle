import { useState } from 'react'
import './levelOne.css'

function Questions({ v, s, set }) {
  const [i, select] = useState(() => Math.max(0, v.fields.findIndex((_, j) => !s[j])))
  const [prompt, options] = v.fields[i]
  const skip = v.fields.findIndex((_, j) => !s[j])
  return (
    <>
      <p>Question {i + 1} of {v.count} · Select one answer, then press Next.</p>
      <h3>{prompt}</h3>
      {v.images?.[i] && <img className="max-h-40" src={v.images[i]} alt="Question reference" />}
      <div className="labOptions">
        {options.map((answer, j) => (
          <button key={answer} aria-pressed={s[i] === answer} onClick={() => set({ ...s, [i]: answer })}>
            <b>{String.fromCharCode(65 + j)}</b> {answer}
          </button>
        ))}
      </div>
      <div className="labNav">
        <button disabled={!i} onClick={() => select(i - 1)}>← Back</button>
        {i < v.count - 1 ? <button onClick={() => select(i + 1)}>Next →</button>
          : skip >= 0 && <button onClick={() => select(skip)}>First blank</button>}
      </div>
      <div className="labNav" aria-label="Review answers">
        {v.fields.map((_, j) => (
          <button key={j} aria-current={i === j ? 'step' : undefined} onClick={() => select(j)}>
            {j + 1}{s[j] ? ' ✓' : ''}
          </button>
        ))}
      </div>
    </>
  )
}

function SwitchLab({ v, s, set }) {
  const [active, select] = useState(() => Math.max(0, v.items.findIndex((_, i) => !s[i])))
  function patch(port) {
    const next = { ...s }
    const used = v.items.findIndex((_, i) => s[i] === port)
    if (used >= 0) delete next[used]
    if (used !== active) next[active] = port
    set(next)
    const free = v.items.findIndex((_, i) => !next[i])
    if (free >= 0) select(free)
  }
  return (
    <>
      <div className="labPlan">
        <b>Installation order · Ports 1 to 8</b>
        {v.plan.map(([zone, devices]) => <div key={zone}><strong>{zone}</strong> · {devices.join(' → ')}</div>)}
      </div>
      <p>Read the rows from top to bottom. Within each row follow the arrows. The first device goes to port 1.</p>
      <h4>1. Select a device</h4>
      <div className="labGrid">
        {v.items.map((name, i) => (
          <button key={name} aria-pressed={active === i} onClick={() => select(i)}>
            {name}<small>{s[i] ? 'Port ' + s[i] : 'Unplugged'}</small>
          </button>
        ))}
      </div>
      <h4>2. Connect {v.items[active]} to a port</h4>
      <div className="labGrid labSwitch">
        {v.items.map((_, i) => {
          const owner = v.items.findIndex((_, j) => s[j] === i + 1)
          return (
            <button key={i} onClick={() => patch(i + 1)} aria-pressed={owner === active}>
              <span className={owner >= 0 ? 'lit' : ''} /> {i + 1}
              <small>{v.items[owner] || 'Empty'}</small>
            </button>
          )
        })}
      </div>
      <small>Using an occupied port unplugs its previous device. Select the same device and port again to disconnect.</small>
    </>
  )
}

function AddressLab({ v, s, set }) {
  const labels = ['IPv4 address', 'Subnet mask', 'Default gateway', 'DNS server']
  return (
    <>
      <div className="labPlan">
        <b>Lab network · {v.prefix}0/24</b>
        <div>Router LAN · {v.prefix}1</div>
        <div>Local DNS · {v.prefix}2</div>
        <div>Start Student A at host {v.start}. Assign the next two host numbers in order to Student B and Printer.</div>
      </div>
      <details>
        <summary>How to read this plan</summary>
        <p>For a /24, keep the first three numbers fixed. For example, host 12 on 10.4.5.0/24 is 10.4.5.12. Use the router as the gateway. Write the mask as four numbers, not /24.</p>
      </details>
      {v.hosts.map((host, i) => (
        <fieldset key={host}>
          <legend>{i + 1}. {host}</legend>
          <div className="labOptions">
            {labels.map((label, j) => {
              const k = 4 * i + j
              const invalid = s[k] && !validIP(s[k])
              return (
                <label key={label}>{label}
                  <input value={s[k] || ''} autoComplete="off" maxLength={15} placeholder="x.x.x.x"
                    aria-invalid={!!invalid}
                    onChange={(e) => set({ ...s, [k]: e.target.value.trim() })} />
                  {invalid && <small>Use four numbers from 0 to 255 separated by dots.</small>}
                </label>
              )
            })}
          </div>
        </fieldset>
      ))}
    </>
  )
}
function validIP(value) {
  const parts = value.split('.')
  return parts.length === 4 && parts.every((x) => /^(0|[1-9]\d{0,2})$/.test(x) && Number(x) <= 255)
}

export default function LevelOne(props) {
  const { v, s } = props
  const done = Array.from({ length: v.count }, (_, i) => s[i]).filter(Boolean).length
  const Task = v.id === 'n3' ? SwitchLab : v.id === 'n4' ? AddressLab : Questions
  return (
    <div className="networkLab">
      <div className="labNav">
        <b>School LAN · {v.minutes} min suggested</b>
        <span aria-live="polite">{done} / {v.count} filled</span>
      </div>
      <progress value={done} max={v.count} aria-label="Responses filled" />
      <Task {...props} />
      <p>{done === v.count ? 'All filled. Review your work, then select Submit challenge.' : (v.count - done) + ' left to fill.'} Filled does not mean correct.</p>
    </div>
  )
}
