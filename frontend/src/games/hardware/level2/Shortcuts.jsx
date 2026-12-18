import { useState } from 'react'
import {
  Check, ChevronLeft, ChevronRight, Folder, Keyboard, Monitor, RotateCcw,
  Search, Volume2, Wifi, Copy, Minus, Square, X,
} from 'lucide-react'
import { complete, keysOf, toggleKey } from './shortcutKeys'
import './shortcuts.css'

const rows = [
  ['Esc', ...'1234567890', 'Pause'],
  ['Tab', ...'QWERTYUIOP'],
  [...'ASDFGHJKL', 'Enter'],
  ['Shift', ...'ZXCVBNM', ',', '.', '/'],
  ['Ctrl', 'Win', 'Alt', 'Space', 'Delete'],
]

function WindowIcon() {
  return <span className="sc-logo" aria-hidden="true"><i /><i /><i /><i /></span>
}

export default function Shortcuts({ v, s, set }) {
  const { prompts, count } = v
  const [index, go] = useState(() => Math.max(0, prompts.findIndex((_, i) => !complete(s[i]))))
  const task = prompts[index]
  const keys = keysOf(s[index])
  const answered = prompts.filter((_, i) => complete(s[i])).length
  const pending = prompts.findIndex((_, i) => i !== index && !complete(s[i]))
  const last = index === count - 1

  function change(key) {
    const answer = key ? toggleKey(s[index], key) : ''
    const next = { ...s }
    if (answer) next[index] = answer
    else delete next[index]
    set(next)
  }

  return (
    <div className="sc-lab">
      <div className="sc-desktop">
        <div className="sc-window">
          <div className="sc-title">
            <Monitor size={16} /> Lab PC · Windows 10
            <span aria-hidden="true"><Minus /><Square /><X /></span>
          </div>
          <div className="sc-task" aria-live="polite">
            <small>Task {index + 1} of {count} · 1 mark</small>
            <h3>{task.title}</h3>
            <p>{task.brief}</p>
          </div>
        </div>
        <div className="sc-bar" aria-hidden="true">
          <WindowIcon /><Search /><Copy /><Folder className="sc-folder" />
          <span>Simulation</span><Wifi /><Volume2 />
        </div>
      </div>
      <div className="sc-answer">
        <Keyboard size={20} aria-hidden="true" />
        <div aria-live="polite" aria-label="Selected keys">
          {keys.length ? keys.map((key, i) =>
            <span key={key}>{i > 0 && ' + '}<kbd>{key}</kbd></span>
          ) : 'Select keys below'}
        </div>
        <button type="button" onClick={() => change()} disabled={!keys.length}>
          <RotateCcw size={14} /> Clear
        </button>
      </div>
      <div className="sc-keys" role="group" aria-label="Virtual keyboard">
        {rows.map((row, i) => (
          <div key={i}>
            {row.map(key => (
              <button type="button" key={key} aria-label={key} aria-pressed={keys.includes(key)}
                data-key={key} onClick={() => change(key)}>
                {key === 'Win' && <WindowIcon />}{key}
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="sc-nav">
        <button type="button" disabled={!index} onClick={() => go(index - 1)}><ChevronLeft size={16} /> Back</button>
        <span className="sc-count">{answered}/{count} answered</span>
        <button type="button" disabled={last && pending < 0} onClick={() => go(last ? pending : index + 1)}>
          {last ? 'Review' : 'Next'}<ChevronRight size={16} />
        </button>
      </div>
      <nav className="sc-numbers" aria-label="Shortcut tasks">
        {prompts.map(({ title }, i) => (
          <button type="button" key={title} onClick={() => go(i)} title={title}
            aria-label={'Task ' + (i + 1) + (complete(s[i]) ? ', answered' : ', incomplete')}
            data-done={complete(s[i])} aria-current={i === index ? 'step' : undefined}>
            {i + 1}{complete(s[i]) && <Check size={11} />}
          </button>
        ))}
      </nav>
      <p className="sc-help" role="status">
        {answered === count ? 'All shortcuts entered. Review your answers or submit the challenge.'
          : keys.length && !complete(s[index]) ? 'Incomplete shortcut. Add a modifier and an action key.'
          : 'Tap keys in any order. Tap again to remove. Green shows your selection.'}
      </p>
    </div>
  )
}
