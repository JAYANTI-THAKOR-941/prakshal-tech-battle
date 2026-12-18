import { useState } from 'react'
import {
  ArrowLeft, ArrowRight, BatteryCharging, Check, Headphones, Laptop,
  Mic, Monitor, Moon, Mouse, Paintbrush, Settings, Speaker, Volume2,
} from 'lucide-react'
import './windows-settings.css'

const icons = { display: Monitor, sound: Volume2, power: BatteryCharging, mouse: Mouse, personal: Paintbrush }
const accents = { Blue: '#1666c1', Green: '#12805e', Violet: '#7944cc', Orange: '#c35812' }

function Wallpaper({ scene }) {
  return <svg className="ws-art" viewBox="0 0 300 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    {scene === 'Dunes' ? <>
      <rect width="300" height="170" fill="#ffb47f" />
      <circle cx="208" cy="60" r="31" fill="#fff5bc" />
      <path d="M0 90Q74 41 162 92T300 83V170H0" fill="#ea8640" />
      <path d="M0 153Q90 96 147 114T300 79V170H0" fill="#b64a24" />
      <path d="M0 100Q65 96 140 139T300 138V170H0" fill="#f6aa55" />
    </> : scene === 'Ocean' ? <>
      <rect width="300" height="170" fill="#92e5f9" />
      <circle cx="83" cy="55" r="26" fill="#fffae6" />
      <path d="M0 78H300V170H0" fill="#1fa7bd" />
      <path d="M0 93Q47 113 106 94T213 100T300 91V170H0" fill="#03778f" />
      <path d="M0 128Q70 92 155 132T300 111V170H0" fill="#04396c" />
      <path d="M46 83h78m-58 6h32m-57 26h53m100 20h46" stroke="#e0ffff" strokeWidth="2" />
    </> : <>
      <rect width="300" height="170" fill="#88cdfb" />
      <circle cx="211" cy="47" r="30" fill="#fffad9" />
      <path d="M0 109L84 26L156 100L188 73L218 87L264 42L300 75V170H0" fill="#3c83c7" />
      <path d="M48 63L84 26L124 67L86 51L74 64L72 52Z" fill="#e8f6ff" />
      <path d="M0 68L95 118L185 100L300 51V170H0" fill="#174f93" />
      <path d="M0 95L88 138L203 129L300 94V170H0" fill="#0b3264" />
    </>}
  </svg>
}

function Preview({ page, values }) {
  const [a, b, c] = values
  if (page === 'sound') {
    const Device = a === 'Headphones' ? Headphones : a === 'HDMI monitor' ? Monitor : Speaker
    return <div className="ws-sound">
      <Device size={60} strokeWidth={1.5} />
      <strong>{a || 'Audio output'}</strong>
      <div className="ws-meter">{Array.from({length: 10}, (_, i) =>
        <i key={i} className={i * 10 < parseInt(b) ? 'lit' : ''} />)}</div>
      <span>{b || 'Volume unset'}</span><small><Mic size={15} />{c || 'Input not selected'}</small>
    </div>
  }
  if (page === 'power') return <div className="ws-power">
    <Laptop size={58} strokeWidth={1.4} />
    {['Screen off', 'Sleep on battery', 'Sleep on AC'].map((label, i) =>
      <div key={label}><span>{label}</span><strong>{values[i] || '—'}</strong></div>)}
  </div>
  if (page === 'mouse') return <div className="ws-mouse">
    <svg viewBox="0 0 120 180" width="88" aria-hidden="true">
      <rect x="6" y="4" width="108" height="170" rx="52" fill="#fff" stroke="#7194af" strokeWidth="3" />
      <path d="M9 69V56Q9 9 58 7V69Z" fill={a === 'Left' ? '#2791eb' : '#c9dfef'} />
      <path d="M111 69V56Q111 9 62 7V69Z" fill={a === 'Right' ? '#2791eb' : '#c9dfef'} />
      <rect x="52" y="29" width="16" height="34" rx="8" fill="#183f5c" />
      <path d="M60 38v16" stroke="white" strokeDasharray="2 3" strokeWidth="7" />
    </svg>
    <strong>{b || 'Scroll mode'}</strong><span>Hover scroll · {c || '—'}</span>
  </div>
  const personal = page === 'personal'
  const scale = personal ? 1 : (parseInt(b) || 100) / 100 * 1920 / (parseInt(a) || 1920)
  return <div className="ws-monitor" style={{ '--accent': personal ? accents[c] : undefined }}>
    <div className="ws-screen" style={{ filter: !personal && c === 'On' ? 'sepia(.65) saturate(1.5)' : undefined }}>
      <Wallpaper scene={personal ? a : 'Peaks'} />
      <div className={'ws-app' + (b === 'Dark' ? ' dark-mode' : '')} style={{ transform: 'scale(' + scale + ')' }}>
        <i /><i /><i /><i />
      </div>
      <div className="ws-taskbar"><i /><i /><i /><i /></div>
    </div>
    <div className="ws-stand" />
    <span>{personal ? [a,b,c].filter(Boolean).join(' · ') || 'Desktop' : (a || 'Resolution unset') + (b ? ' · ' + b : '')}</span>
    {!personal && c === 'On' && <small><Moon size={14} /> Night light on</small>}
  </div>
}

function Control({ field, value, change }) {
  const [label, options, type] = field
  if (!type) return <label className="ws-field">{label}
    <select value={value || ''} onChange={e => change(e.target.value)}>
      <option value="" disabled>Choose an option</option>
      {options.map(item => <option key={item}>{item}</option>)}
    </select>
  </label>
  if (type === 'range') return <label className="ws-field">
    <span>{label}<b>{value || '—'}</b></span>
    <input type="range" aria-label={label} min="0" max="100" step="10" value={parseInt(value) || 0}
      onChange={e => change(e.target.value + '%')} onClick={e => change(e.currentTarget.value + '%')} />
  </label>
  return <fieldset className={'ws-field ws-' + type}>
    <legend>{label}</legend>
    <div>{options.map(item =>
      <button key={item} type="button" aria-pressed={value === item} onClick={() => change(item)}>
        {type === 'pictures' && <Wallpaper scene={item} />}
        {type === 'colors' && <i style={{ backgroundColor: accents[item] }} />}
        {item}
      </button>)}</div>
  </fieldset>
}

export default function WindowsSettings({ v, s, set }) {
  const filled = task => task.fields.filter((_, i) => s[task.offset + i]).length
  const [index, open] = useState(() => Math.max(0, v.cases.findIndex(t => filled(t) < t.length)))
  const task = v.cases[index]
  const values = task.fields.map((_, i) => s[task.offset + i])
  const total = v.cases.reduce((sum, t) => sum + filled(t), 0)
  const next = index + 1 < v.cases.length ? index + 1 : v.cases.findIndex(t => filled(t) < t.length)
  return <div className="ws-lab">
    <header className="ws-head">
      <Settings size={21} /><strong>Windows Settings</strong>
      <span>{total}/{v.count} configured</span>
    </header>
    <progress aria-label="Settings configured" value={total} max={v.count} />
    <div className="ws-layout">
      <nav aria-label="Settings tasks">
        {v.cases.map((t, i) => {
          const Icon = icons[t.page]
          return <button type="button" key={t.page} aria-current={i === index ? 'page' : undefined}
            onClick={() => open(i)}>
            <Icon size={19} /><span>{t.title}</span>
            <small>{filled(t) === t.length ? <Check size={16} /> : filled(t) + '/3'}</small>
          </button>
        })}
      </nav>
      <section className="ws-page" key={task.page}>
        <small>Task {index + 1} of {v.cases.length} · {task.title}</small>
        <h3>{task.job}</h3><p>{task.brief}</p>
        <div className="ws-main">
          <figure aria-label="Live preview">
            <Preview page={task.page} values={values} />
            <figcaption>Live preview</figcaption>
          </figure>
          <div className="ws-fields">
            {task.fields.map((field, i) => <Control key={field[0]} field={field} value={values[i]}
              change={value => { if (values[i] !== value) set({ ...s, [task.offset + i]: value }) }} />)}
          </div>
        </div>
        <footer>
          <button type="button" disabled={!index} onClick={() => open(index - 1)}><ArrowLeft size={15} /> Back</button>
          <small role="status">{total === v.count ? 'All set. Submit when ready.' : filled(task) + ' of 3 set'}</small>
          {next >= 0 && next !== index && <button type="button" className="ws-next" onClick={() => open(next)}>
            {next > index ? 'Next task' : 'Review'}<ArrowRight size={15} />
          </button>}
        </footer>
      </section>
    </div>
  </div>
}
