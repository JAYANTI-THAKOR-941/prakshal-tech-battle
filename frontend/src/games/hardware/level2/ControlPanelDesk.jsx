import { useState } from 'react'
import {
  Accessibility, Check, ChevronLeft, ChevronRight, Clock, FolderOpen, Headphones,
  Mouse, Network, Package, Printer, Settings, ShieldCheck, Users,
} from 'lucide-react'
import './control-panel.css'

const categories = {
  'System and Security': [ShieldCheck, '#26704d'],
  'Network and Internet': [Network, '#2065aa'],
  'Hardware and Sound': [Mouse, '#8251b5'],
  Programs: [Package, '#a75519'],
  'User Accounts': [Users, '#11777e'],
  'Appearance and Personalization': [FolderOpen, '#ad4c66'],
  'Clock and Region': [Clock, '#495abe'],
  'Ease of Access': [Accessibility, '#487422'],
}

function TicketImage({ title }) {
  if (title === 'Printer verification') return <Printer className="cp-photo" strokeWidth={1.25} aria-hidden />
  const tile = { 'Paging file service': 1, 'Performance workstation': 0, 'Driver update preparation': 5 }[title]
  if (tile == null) return <img className="cp-photo" src="/images/hardware/hardware.webp" alt="" />
  return <div className="cp-photo cp-part" aria-hidden style={{
    backgroundPosition: (tile % 4) * 100 / 3 + '% ' + Math.floor(tile / 4) * 100 / 3 + '%',
  }} />
}

function SettingsPanel({ v, task, s, set }) {
  const i = task.offset
  const [category, tool, applied] = [s[i], s[i + 1], s[i + 2]]
  const tools = v.panel.find(([name]) => name === category)?.[1] || []
  const actions = tools.find(([name]) => name === tool)?.[1] || []
  const [step, show] = useState(tool ? 2 : category ? 1 : 0)
  const [choice, choose] = useState(applied || '')
  const options = [v.panel, tools, actions.map(name => [name])][step]

  function open(name) {
    if (step === 2) return choose(name)
    if (s[i + step] !== name) {
      const next = { ...s, [i + step]: name }
      if (step === 0) delete next[i + 1]
      delete next[i + 2]
      choose('')
      set(next)
    }
    show(step + 1)
  }

  return <>
    <nav className="cp-path" aria-label="Control Panel steps">
      {['Category', category || 'Tool', tool || 'Setting'].map((label, n) =>
        <button type="button" key={n} aria-current={step === n ? 'step' : undefined}
          disabled={n === 1 ? !category : n === 2 && !tool} onClick={() => show(n)}>
          <b>{s[i+n] ? <Check size={15} /> : n+1}</b>{label}
        </button>)}
    </nav>
    <div className="cp-window">
      <h4 aria-live="polite">{['Choose a Control Panel category', 'Choose a tool', 'Select a setting'][step]}</h4>
      <div className={'cp-options cp-step-' + step}>
        {options.map(([name]) => {
          const [Icon, color] = categories[name] || [Settings, '#317952']
          const selected = name === [category, tool, choice][step]
          return <button key={name} type="button" onClick={() => open(name)} aria-pressed={selected}>
            {step === 2 ? <b>{selected && <Check size={14} />}</b> :
              <span style={{ color, backgroundColor: color + '12' }}><Icon size={22} /></span>}
            {name}
            {step !== 2 && <ChevronRight size={16} />}
          </button>
        })}
      </div>
      <div className="cp-actions">
        {step > 0 && <button type="button" onClick={() => show(step-1)}><ChevronLeft size={16} /> Back</button>}
        {step === 2 && <>
          <small role="status">{choice === applied && applied ? 'Setting applied' :
            applied ? 'Still applied: ' + applied : choice ? 'Apply to save this setting' : ''}</small>
          <button type="button" className="cp-primary" disabled={!choice || choice === applied}
            onClick={() => set({ ...s, [i+2]: choice })}>Apply</button>
        </>}
      </div>
    </div>
  </>
}

export default function ControlPanelDesk({ v, s, set, index, select }) {
  const task = v.cases[index]
  const complete = t => Boolean(s[t.offset + 2])
  const count = v.cases.filter(complete).length
  const next = v.cases.findIndex((t, n) => n !== index && !complete(t))
  const target = index < v.cases.length - 1 ? index + 1 : next
  return <div className="cp-desk">
    <nav className="cp-queue" aria-label="Work orders">
      <h4><Headphones size={21} /> IT Helpdesk</h4>
      <small>{count} of {v.cases.length} tasks applied</small>
      <progress value={count} max={v.cases.length} aria-label="Tasks applied" />
      {v.cases.map((t, n) =>
        <button type="button" key={t.offset} aria-current={n === index ? 'step' : undefined}
          aria-label={t.title + (complete(t) ? ', applied' : ', open')} onClick={() => select(n)}>
          <b>{complete(t) ? <Check size={16} /> : String(n+1).padStart(2, '0')}</b><span>{t.title}</span>
        </button>)}
    </nav>
    <div className="cp-ticket">
      <div className="cp-brief">
        <div><small>WORK ORDER {String(index+1).padStart(2, '0')} · WINDOWS 10</small>
          <h3>{task.title}</h3><p>{task.brief}</p></div>
        <TicketImage title={task.title} />
      </div>
      <SettingsPanel key={[task.offset, s[task.offset], s[task.offset+1]].join('|')} {...{ v, task, s, set }} />
      <div className="cp-footer">
        <small>{count === v.cases.length ? 'All settings applied. Submit when ready.' : 'Simulation only · Apply before switching tasks.'}</small>
        {target !== -1 && <button type="button" className="cp-primary" onClick={() => select(target)}>
          {target > index ? 'Next task' : 'Review open tasks'} <ChevronRight size={16} />
        </button>}
      </div>
    </div>
  </div>
}
