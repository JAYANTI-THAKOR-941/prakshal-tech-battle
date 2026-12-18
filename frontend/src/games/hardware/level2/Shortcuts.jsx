import { useState } from 'react'
import {
  Activity, AppWindow, ArrowRight, ChevronLeft, Clipboard, FolderOpen, Info,
  Layers, LockKeyhole, Monitor, PanelsTopLeft, Projector, Scissors, Search,
  Settings, Terminal, Accessibility, Unlink, Check, MousePointer2,
} from 'lucide-react'
import { matchCard } from './shortcutKeys'
import './shortcuts.css'

const icons = {
  'Open Task Manager': Activity,
  'Open File Explorer': FolderOpen,
  'Open the Run dialog': Terminal,
  'Lock the computer': LockKeyhole,
  'Open Windows Settings': Settings,
  'Show the desktop': Monitor,
  'Open the Quick Link menu': AppWindow,
  'Open clipboard history': Clipboard,
  'Capture part of the screen': Scissors,
  'View system information': Info,
  'Open Windows Search': Search,
  'Open Task View': PanelsTopLeft,
  'Switch between apps': Layers,
  'Open Ease of Access': Accessibility,
  'Choose a projection mode': Projector,
}
const colors = ['#126dcd', '#943fc1', '#b25408', '#00766a', '#cf3f64']

export default function Shortcuts({ v, s, set }) {
  const { prompts, rounds } = v
  const answered = i => rounds[Math.floor(i / 5)].includes(s[i])
  const firstOpen = prompts.findIndex((_, i) => !answered(i))
  const [current, select] = useState(() => Math.max(0, firstOpen))
  const round = Math.floor(current / 5)
  const start = round * 5
  const cards = rounds[round]
  const tasks = prompts.slice(start, start + cards.length)
  const total = prompts.filter((_, i) => answered(i)).length
  const target = round + 1 < rounds.length ? round + 1 : firstOpen < 0 ? -1 : Math.floor(firstOpen / 5)

  function open(r) {
    const offset = rounds[r].findIndex((_, i) => !answered(r * 5 + i))
    select(r * 5 + Math.max(0, offset))
  }

  function pair(card) {
    const next = matchCard(s, start, cards, current, card)
    set(next)
    if (card) {
      const offset = tasks.findIndex((_, i) => !cards.includes(next[start + i]))
      if (offset >= 0) select(start + offset)
    }
  }

  return (
    <div className="sc-lab">
      <header className="sc-head">
        <div><small>WINDOWS 10</small><h3>Shortcut Match</h3></div>
        <div className="sc-count">{total}/{prompts.length} matched
          <progress value={total} max={prompts.length} aria-label="Tasks matched" />
        </div>
      </header>
      <nav className="sc-tabs" aria-label="Rounds">
        {rounds.map((group, r) => {
          const count = group.filter((_, i) => answered(r * 5 + i)).length
          return <button key={r} aria-current={r === round ? 'step' : undefined} onClick={() => open(r)}>
            Round {r + 1}<span>{count === group.length ? <Check size={15} /> : count + '/' + group.length}</span>
          </button>
        })}
      </nav>
      <div className="sc-tip" aria-live="polite">
        <MousePointer2 size={20} />
        <div><strong>{prompts[current].title}</strong><p>{prompts[current].brief}</p></div>
      </div>
      <div className="sc-board">
        <div className="sc-tasks">
          <h4>1. Pick a task</h4>
          {tasks.map(({ title }, i) => {
            const Icon = icons[title] || AppWindow
            const position = cards.indexOf(s[start + i])
            return <button key={title} style={{ '--wire': colors[i] }}
              aria-pressed={start + i === current} onClick={() => select(start + i)}>
              <span className="sc-icon"><Icon size={21} /></span>
              <span>{title}</span>
              <b>{position < 0 ? i + 1 : (i + 1) + ' → ' + 'ABCDE'[position]}</b>
            </button>
          })}
        </div>
        <div className="sc-links" aria-hidden="true">
          <svg viewBox="0 0 100 500" preserveAspectRatio="none">
            {tasks.map((task, i) => {
              const j = cards.indexOf(s[start + i])
              const y = 50 + 100 * i, end = 50 + 100 * j
              if (j < 0) return null
              return <path key={task.title} d={`M0 ${y} C50 ${y}, 50 ${end}, 100 ${end}`}
                stroke={colors[i]} strokeWidth={start + i === current ? 4 : 2.5}
                fill="none" vectorEffect="non-scaling-stroke" />
            })}
          </svg>
        </div>
        <div className="sc-cards">
          <h4>2. Match a shortcut</h4>
          {cards.map((card, j) => {
            const owner = tasks.findIndex((_, i) => s[start + i] === card)
            return <button key={card} aria-label={card} aria-pressed={s[current] === card}
              style={{ '--wire': colors[owner] }} data-used={owner >= 0} onClick={() => pair(card)}>
              <b>{owner < 0 ? 'ABCDE'[j] : (owner + 1) + ' → ' + 'ABCDE'[j]}</b>
              <span>{card.split('+').map((part, n) =>
                <span key={part}>{n > 0 && ' + '}<kbd>{part}</kbd></span>)}</span>
            </button>
          })}
        </div>
      </div>
      <footer className="sc-footer">
        <button onClick={() => open(round - 1)} disabled={!round}><ChevronLeft size={16} /> Back</button>
        <button disabled={!answered(current)} onClick={() => pair(null)}><Unlink size={15} /> Unlink</button>
        <button disabled={target < 0} onClick={() => open(target)}>
          {round + 1 < rounds.length ? 'Next round' : 'Review'}<ArrowRight size={16} />
        </button>
      </footer>
      <p className="sc-note">{total === prompts.length ? 'All matched. Review your pairs or submit the challenge.' :
        'Select a task, then its shortcut. Choose a used card to swap matches.'}</p>
    </div>
  )
}
