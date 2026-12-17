import { useState } from 'react'
import { Check, ChevronLeft, ChevronRight, ClipboardList, Monitor, Settings, Wrench, ShieldCheck, Network, Mouse, Package, Users, FolderOpen, Clock, Accessibility, SlidersHorizontal } from 'lucide-react'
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
const categoryIcons = {
  'System and Security': ShieldCheck,
  'Network and Internet': Network,
  'Hardware and Sound': Mouse,
  Programs: Package,
  'User Accounts': Users,
  'Appearance and Personalization': FolderOpen,
  'Clock and Region': Clock,
  'Ease of Access': Accessibility,
}
function ControlPanel({ v, task, s, set }) {
  const i = task.offset
  const category = s[i]
  const applet = s[i + 1]
  const applied = s[i + 2]
  const applets = v.panel.find(([name]) => name === category)?.[1] || []
  const actions = applets.find(([name]) => name === applet)?.[1] || []
  const [pending, choose] = useState(applied || '')
  function openCategory(name) {
    if (name === category) return
    const next = { ...s, [i]: name }
    delete next[i + 1]
    delete next[i + 2]
    choose('')
    set(next)
  }
  function openApplet(name) {
    if (name === applet) return
    const next = { ...s, [i + 1]: name }
    delete next[i + 2]
    choose('')
    set(next)
  }
  return (
    <div className="control-lab">
      <div className="control-ticket"><ClipboardList size={24} /><div><small>IT SUPPORT · WORK ORDER</small><h4>{task.title}</h4><p>{task.brief}</p></div></div>
      <div className="control-workflow" aria-label="Task progress">{[["Category", category], ["Tool", applet], ["Apply setting", applied]].map(([label, value], step) => <div key={label} className={value ? "complete" : ""}><span>{value ? <Check size={15} /> : step + 1}</span><div><strong>{label}</strong><small>{value || "Pending"}</small></div></div>)}</div>
      <div className="control-window">
        <div className="control-title"><SlidersHorizontal size={19} /><strong>Control Panel</strong><span>Category view · Simulation</span></div>
        <div className="control-path" aria-label="Selected settings path">
          <span>Control Panel</span><ChevronRight size={15} /><span>{category || 'Choose a category'}</span>
          {applet && <><ChevronRight size={15} /><strong>{applet}</strong></>}
        </div>
        <div className="control-content">
          <h4>Adjust your computer’s settings</h4>
          <div className="control-categories">
            {v.panel.map(([name]) => {
              const CategoryIcon = categoryIcons[name] || Settings
              return <button type="button" key={name} aria-pressed={category === name}
                className={'control-category' + (category === name ? ' selected' : '')} onClick={() => openCategory(name)}>
                <CategoryIcon size={22} /><span>{name}</span>
              </button>
            })}
          </div>
          {category && <section className="control-step">
            <h4>Open a tool in {category}</h4>
            <div className="control-applets">
              {applets.map(([name]) => <button type="button" key={name} aria-pressed={applet === name}
                className={'service-choice' + (applet === name ? ' selected' : '')} onClick={() => openApplet(name)}>
                <Settings size={17} /><span>{name}</span><ChevronRight size={16} />
              </button>)}
            </div>
          </section>}
          {applet && <section className="control-step">
            <h4>{applet} settings</h4>
            {actions.map((action) => <button type="button" key={action} aria-pressed={pending === action}
              className={'service-choice control-setting' + (pending === action ? ' selected' : '')} onClick={() => choose(action)}>
              <span className="service-radio">{pending === action && <Check size={13} />}</span><span>{action}</span>
            </button>)}
            <div className="control-apply">
              <small aria-live="polite">{applied ? 'Applied: ' + applied : 'Select the requested setting and apply it.'}</small>
              <button type="button" className="btn small" disabled={!actions.includes(pending) || applied === pending}
                onClick={() => set({ ...s, [i + 2]: pending })}>Apply</button>
            </div>
          </section>}
        </div>
      </div>
    </div>
  )
}
export default function ServiceLab({ v, s, set }) {
  const [index, select] = useState(0)
  const task = v.cases[index]
  const maintenance = v.activity === 'maintenance'
  const driver = v.activity === 'device-manager'
  const control = v.activity === 'control-panel'
  const Icon = maintenance ? Wrench : driver ? Settings : control ? SlidersHorizontal : Monitor
  const done = (t) => Array.from({ length: t.length }, (_, i) => Boolean(s[t.offset + i])).filter(Boolean).length
  const answered = v.cases.reduce((n, t) => n + done(t), 0)
  return (
    <div className={control ? "service-lab control-challenge" : "service-lab"}>
      <div className="service-top">
        <div className="service-title"><Icon size={23} /><div>
          <h3>{maintenance ? 'PC service workbench' : driver ? 'Device Manager Lab' : control ? 'Control Panel Challenge' : 'Windows Installation Lab'}</h3>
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
        control ? <ControlPanel key={task.offset} v={v} task={task} s={s} set={set} /> : <Workstation task={task} s={s} set={set} driver={driver} />}
      <div className="service-footer">
        <button type="button" className="btn outline small" disabled={index === 0} onClick={() => select(index - 1)}><ChevronLeft size={16} /> Previous</button>
        {index < v.cases.length - 1 ? <button type="button" className="btn small" onClick={() => select(index + 1)}>Next task <ChevronRight size={16} /></button>
          : <span>{answered === v.count ? 'All answers recorded. Submit challenge when ready.' : 'Review unanswered tasks, then submit.'}</span>}
      </div>
    </div>
  )
}
