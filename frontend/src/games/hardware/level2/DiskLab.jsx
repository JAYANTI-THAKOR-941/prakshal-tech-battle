import { useState } from 'react'
import {
  HardDrive, Check, Plus, Minimize2, Maximize2, Eraser, LetterText, Trash2,
  ArrowRight, ArrowLeft, Undo2, LockKeyhole, X, AlertTriangle,
} from 'lucide-react'
import { actions, available, letters, limit, replay, simulate } from './diskModel'
import './disk-lab.css'

const icons = { create: Plus, shrink: Minimize2, extend: Maximize2, format: Eraser, letter: LetterText, delete: Trash2 }
const title = p => p.letter ? p.name + ' (' + p.letter + ':)' : 'Unallocated'
const palette = ['#2b6fc4', '#078779', '#8052c1', '#bd6716', '#247b9f']
const color = (p, i) => p.letter ? palette[i % palette.length] : '#303849'

function MapBar({ parts, selected, select }) {
  return <div className="dm-bar">
    {parts.map((p, i) => {
      const style = { width: p.size / 5 + '%', '--tone': color(p, i) }
      if (!select) return <span key={i} style={style} />
      return <button key={i} style={style} className={p.letter ? '' : 'dm-free'}
        aria-label={title(p) + ' ' + p.size + ' GB'} aria-pressed={selected === i}
        onClick={() => select(i)} title={title(p) + ' · ' + p.size + ' GB'}>
        <span>{p.letter ? p.letter + ':' : 'Free'}</span>
        {p.size >= 65 && <small>{p.size} GB</small>}
      </button>
    })}
  </div>
}

function Editor({ parts, op, index, cancel, apply }) {
  const [draft, change] = useState({ op, target: index })
  const [confirm, ask] = useState(false)
  const part = parts[index]
  const preview = simulate(parts, draft)
  const max = limit(parts, index, op)
  const destructive = op === 'format' || op === 'delete'
  function choose(label, field, options) {
    return <label>{label}
      <select value={draft[field] || ''} onChange={e => change({ ...draft, [field]: e.target.value })}>
        <option disabled value="">Select…</option>
        {options.map(item => <option key={item} value={item}>{item}{field === 'letter' ? ':' : ''}</option>)}
      </select>
    </label>
  }
  return <div className="dm-editor">
    <div className="dm-line"><strong>{actions[op]}</strong>
      <button aria-label="Cancel operation" onClick={cancel}><X size={17} /></button>
    </div>
    <small>{title(part)} · {part.size} GB</small>
    {confirm ? <div className="dm-warning"><AlertTriangle size={19} />
      <p>{op === 'delete' ? 'Delete' : 'Format'} {title(part)}? This erases its simulated data. Your real files are safe.</p>
    </div> : <>
      {['create','shrink','extend'].includes(op) && <label>
        {op === 'create' ? 'Volume size' : op === 'extend' ? 'Extend by' : 'Shrink by'} (GB)
        <input type="number" min="1" max={max} step="1" placeholder={'1 – ' + max}
          value={draft.size ?? ''} onChange={e => change({ ...draft, size: e.target.value ? Number(e.target.value) : undefined })} />
      </label>}
      {['letter','create'].includes(op) && choose('Drive letter', 'letter', letters(parts))}
      {['format','create'].includes(op) && choose('File system', 'fs', ['NTFS','FAT32'])}
      {op === 'format' && choose('Format type', 'mode', ['Quick','Full'])}
    </>}
    <div className="dm-preview" aria-live="polite">
      {preview.error ? <small>{preview.error}</small> : <>
        <small>After applying</small>
        <MapBar parts={preview.parts} />
        <small>{preview.parts.map(p => (p.letter ? p.letter + ':' : 'Free') + ' ' + p.size + ' GB').join(' · ')}</small>
      </>}
    </div>
    <button className={'dm-primary' + (confirm ? ' danger' : '')} disabled={!!preview.error}
      onClick={() => destructive && !confirm ? ask(true) : apply(draft)}>
      {confirm ? 'Confirm ' + op : 'Apply'}<ArrowRight size={15} />
    </button>
  </div>
}

function DiskTask({ task, log, save }) {
  const parts = replay(task.parts, log)
  const [selected, select] = useState(null)
  const [op, edit] = useState(null)
  const part = parts[selected]
  const options = available(parts, selected)
  const done = log.length === task.steps
  function pick(i) {
    select(i)
    edit(null)
  }
  function commit(next) {
    save(next)
    pick(null)
  }
  return <>
    <div className="dm-order">
      <div className="dm-line"><h3>{task.title}</h3><small>4 marks</small></div>
      <p>{task.brief}</p>
    </div>
    <div className="dm-body">
      <section className="dm-drive">
        <div className="dm-line">
          <div className="dm-drive-name"><HardDrive size={29} /><div><strong>Disk 1</strong><small>Basic · 500 GB · Online</small></div></div>
          <button className="dm-undo" disabled={!log.length} onClick={() => commit(log.slice(0, -1))}><Undo2 size={15} /> Undo</button>
        </div>
        <MapBar parts={parts} selected={selected} select={pick} />
        <div className="dm-table">
          <div><span>Volume</span><span>Format</span><span>Size</span><span>Free</span></div>
          {parts.map((p, i) => <button key={i} aria-pressed={i === selected} onClick={() => pick(i)}>
            <span><i style={{ background: color(p, i) }} />{title(p)}{i === 0 && <LockKeyhole size={13} />}</span>
            <span>{p.fs || '—'}</span><span>{p.size} GB</span><span>{p.letter ? p.size - p.used + ' GB' : '—'}</span>
          </button>)}
        </div>
        <small className="dm-hint">Select a block or a row. The striped area is unallocated space.</small>
      </section>
      <section className="dm-tools">
        {done ? <div className="dm-done" role="status"><Check size={26} /><strong>Operations applied</strong>
          <p>Review the disk layout. Use Undo to change your work.</p></div>
        : op ? <Editor key={op} parts={parts} op={op} index={selected} cancel={() => edit(null)}
            apply={command => commit([...log, command])} />
        : <>
          <strong>{part ? title(part) : 'Volume actions'}</strong>
          <p>{!part ? 'Select a partition or unallocated space to enable actions.' : selected === 0 ? 'The Windows volume is protected.' : 'Choose an operation.'}</p>
          <div className="dm-ops">
            {Object.entries(actions).map(([name, text]) => {
              const Icon = icons[name]
              return <button key={name} disabled={!options.includes(name)} onClick={() => edit(name)}>
                <Icon size={16} />{text}
              </button>
            })}
          </div>
        </>}
      </section>
    </div>
    <div className="dm-log" aria-live="polite">
      <b>{log.length}/{task.steps} applied</b>
      {log.map((cmd, i) => <span key={i}>{actions[cmd.op]} {cmd.size && cmd.size + ' GB'}</span>)}
    </div>
  </>
}

export default function DiskLab({ v, s, set }) {
  const pending = v.cases.findIndex((t, i) => s[i]?.length !== t.steps)
  const [index, open] = useState(() => Math.max(0, pending))
  const completed = v.cases.filter((t, i) => s[i]?.length === t.steps).length
  const next = index < v.cases.length - 1 ? index + 1 : pending
  return <div className="disk-lab">
    <header><HardDrive size={21} /><strong>Disk Management</strong><small>Virtual lab · {completed}/5</small></header>
    <nav aria-label="Disk tasks">
      {['Create','Format','Shrink','Extend','Delete'].map((label, i) =>
        <button key={label} onClick={() => open(i)} aria-current={index === i ? 'step' : undefined}>
          <b>{s[i]?.length === v.cases[i].steps ? <Check size={14} /> : i+1}</b>{label}
        </button>)}
    </nav>
    <DiskTask key={index} task={v.cases[index]} log={s[index] || []} save={log => set({ ...s, [index]: log })} />
    <footer>
      <button disabled={!index} onClick={() => open(index-1)}><ArrowLeft size={15} /> Back</button>
      <small>{pending < 0 ? 'All tasks attempted. Submit when ready.' : 'Each task starts with a separate virtual disk.'}</small>
      {next >= 0 && next !== index && <button className="dm-primary" onClick={() => open(next)}>
        {next > index ? 'Next task' : 'Review'} <ArrowRight size={15} /></button>}
    </footer>
  </div>
}
