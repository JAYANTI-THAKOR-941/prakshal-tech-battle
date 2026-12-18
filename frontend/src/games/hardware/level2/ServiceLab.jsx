import { useState } from 'react'
import { Check, ChevronLeft, ChevronRight, ClipboardList, Monitor, Settings, Wrench } from 'lucide-react'
import ControlPanelDesk from './ControlPanelDesk'
import './service-lab.css'

function Checklist({ task, s, set }) {
  const indices = Array.from({ length: task.length }, (_, i) => task.offset + i)
  const placed = indices.map((i) => s[i])
  function add(step) {
    const next = indices.find((i) => !s[i])
    if (next !== undefined && !placed.includes(step)) set({ ...s, [next]: step })
  }
  function remove(i) {
    // Compact the remaining steps so the learner can rebuild an order easily.
    const next = { ...s }
    const rest = indices.filter((j) => j !== i && next[j]).map((j) => next[j])
    indices.forEach((j, k) => {
      if (k < rest.length) next[j] = rest[k]
      else delete next[j]
    })
    set(next)
  }
  return (
    <div className="service-columns">
      <div className="service-panel">
        <h4>Available service steps</h4>
        <p className="service-hint">Tap a step to add it to your plan.</p>
        {task.choices.map((step) => (
          <button type="button" key={step} className="service-choice" disabled={placed.includes(step)}
            onClick={() => add(step)}>{step}{placed.includes(step) && <Check size={16} />}</button>
        ))}
      </div>
      <div className="service-panel">
        <h4>Your service checklist</h4>
        <p className="service-hint">Tap a placed step to remove it.</p>
        {indices.map((i, j) => (
          <button type="button" key={i} className={'service-slot' + (s[i] ? ' filled' : '')}
            disabled={!s[i]} onClick={() => remove(i)} aria-label={s[i] ? 'Remove step ' + (j + 1) + ': ' + s[i] : 'Empty step ' + (j + 1)}>
            <span>{j + 1}</span>{s[i] || 'Select a service step'}
          </button>
        ))}
      </div>
    </div>
  )
}
function Workstation({ task, s, set, driver }) {
  return (
    <div className={'service-workstation' + (driver ? ' device-workstation' : '')}>
      <div className="service-context">
        {driver ? <Settings size={24} /> : <Monitor size={24} />}
        <div>
          <h4>{driver ? 'Virtual device report' : 'Installation work order'}</h4>
          <p>{task.brief}</p>
        </div>
      </div>
      <div className="service-fields">
        {task.fields.map(([label, options], i) => {
          const index = task.offset + i
          return (
            <fieldset key={index} className="service-field">
              <legend>{label}</legend>
              {options.map((option) => (
                <button type="button" key={option} className={'service-choice' + (s[index] === option ? ' selected' : '')}
                  aria-pressed={s[index] === option} onClick={() => set({ ...s, [index]: option })}>
                  <span className="service-radio">{s[index] === option && <Check size={13} />}</span>
                  <span>{option}</span>
                </button>
              ))}
            </fieldset>
          )
        })}
      </div>
    </div>
  )
}
export default function ServiceLab({ v, s, set }) {
  const [index, select] = useState(0)
  const task = v.cases[index]
  const maintenance = v.activity === 'maintenance'
  const driver = v.activity === 'device-manager'
  if (v.activity === 'control-panel') return <ControlPanelDesk {...{ v, s, set, index, select }} />
  const Icon = maintenance ? Wrench : driver ? Settings : Monitor
  const done = (t) => Array.from({ length: t.length }, (_, i) => Boolean(s[t.offset + i])).filter(Boolean).length
  const answered = v.cases.reduce((n, t) => n + done(t), 0)
  return (
    <div className="service-lab">
      <div className="service-top">
        <div className="service-title"><Icon size={23} /><div>
          <h3>{maintenance ? 'PC service workbench' : driver ? 'Device Manager Lab' : 'Windows Installation Lab'}</h3>
          <small>Virtual practice · No changes to your computer</small>
        </div></div>
        <strong>{answered}/{v.count} answered</strong>
      </div>
      <progress className="service-progress" value={answered} max={v.count} aria-label="Lab answers completed" />
      <nav className="service-tabs" aria-label="Lab tasks">
        {v.cases.map((t, i) => (
          <button type="button" key={t.title} aria-current={i === index ? 'step' : undefined}
            onClick={() => select(i)}>
            <span>{done(t) === t.length ? <Check size={15} /> : i + 1}</span>
            {t.title}
          </button>
        ))}
      </nav>
      <div className="service-task-head">
        <ClipboardList size={21} /><div><small>Task {index + 1} of {v.cases.length}</small><h3>{task.title}</h3></div>
        <span>{done(task)}/{task.length}</span>
      </div>
      {maintenance ? <><p className="service-brief">{task.brief}</p><Checklist task={task} s={s} set={set} /></> :
        <Workstation task={task} s={s} set={set} driver={driver} />}
      <div className="service-footer">
        <button type="button" className="btn outline small" disabled={index === 0} onClick={() => select(index - 1)}><ChevronLeft size={16} /> Previous</button>
        {index < v.cases.length - 1 ? <button type="button" className="btn small" onClick={() => select(index + 1)}>Next task <ChevronRight size={16} /></button>
          : <span>{answered === v.count ? 'All answers recorded. Submit challenge when ready.' : 'Review unanswered tasks, then submit.'}</span>}
      </div>
    </div>
  )
}
