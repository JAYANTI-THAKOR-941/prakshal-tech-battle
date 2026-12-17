import { useRef, useState } from 'react'
import './missions.css'

function Layers({ v, s, set }) {
  const [selected, choose] = useState('')
  const slots = [0, 1, 2, 3, 4, 5, 6]
  function place(index, name) {
    if (!v.layers.includes(name)) return
    const next = { ...s }
    const old = slots.find((i) => s[i] === name)
    if (old !== undefined) {
      if (s[index]) next[old] = s[index]
      else delete next[old]
    }
    next[index] = name
    set(next)
    choose('')
  }
  return (
    <>
      <h3>1. Build the OSI stack</h3>
      <p>Tap a layer and then a numbered slot, or drag it there. Move a placed layer to swap positions.</p>
      <div className="osiBoard">
        <div>
          {v.layers.map((name) => {
            const slot = slots.find((i) => s[i] === name)
            return (
              <button key={name} draggable aria-pressed={selected === name}
                onDragStart={(e) => e.dataTransfer.setData('text/plain', name)}
                onClick={() => choose(selected === name ? '' : name)}>
                {name} {slot !== undefined && <small> · L{7 - slot}</small>}
              </button>
            )
          })}
        </div>
        <div>
          {slots.map((i) => (
            <button key={i} onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); place(i, e.dataTransfer.getData('text/plain')) }}
              onClick={() => selected ? place(i, selected) : choose(s[i] || '')}>
              <b>L{7 - i}</b> {s[i] || 'Place here'}
            </button>
          ))}
        </div>
      </div>
      <h3>2. Match the protocols</h3>
      <p>Choose the OSI layer where each protocol operates.</p>
      {v.protocols.map((name, i) => (
        <label className="osiMatch" key={name}>{name}
          <select value={s[i + 7] || ''} onChange={(e) => set({ ...s, [i + 7]: e.target.value })}>
            <option value="">Choose layer</option>
            {v.layers.map((layer) => <option key={layer}>{layer}</option>)}
          </select>
        </label>
      ))}
    </>
  )
}

function Crossword({ v, s, set }) {
  const [index, select] = useState(0)
  const word = v.words[index]
  const [hint, reveal] = useState(false)
  const [focus, point] = useState(null)
  const cells = [...new Set(v.words.flatMap((w) => w.cells))]
  const width = Math.max(...cells.map((id) => Number(id.split('_')[0]))) + 1
  const height = Math.max(...cells.map((id) => Number(id.split('_')[1]))) + 1
  const label = (w) => w.number + (w.down ? ' Down' : ' Across')
  const complete = (w) => w.cells.every((id) => s[id])
  function activate(i, id = null) {
    select(i)
    point(id)
    reveal(false)
  }
  const boxes = useRef([])
  function write(i, value) {
    const letters = value.toUpperCase().replace(/[^A-Z]/g, '')
    const next = { ...s }
    if (!value) delete next[word.cells[i]]
    else if (!letters) return
    else word.cells.slice(i, i + letters.length).forEach((id, j) => { next[id] = letters[j] })
    set(next)
    boxes.current[Math.min(word.cells.length - 1, i + letters.length)]?.focus()
  }
  return (
    <>
      <div className="cwGrid" style={{ gridTemplateColumns: 'repeat(' + width + ',1fr)' }}>
        {Array.from({ length: width * height }, (_, i) => {
          const id = i % width + '_' + Math.floor(i / width)
          if (!cells.includes(id)) return <span key={id} />
          const options = v.words.filter((w) => w.cells.includes(id))
          const start = options.find((w) => w.cells[0] === id)
          const target = focus === id && options.length > 1 ? options.find((w) => w !== word)
            : options.includes(word) ? word : options[0]
          return (
            <button key={id} aria-label={options.map(label).join(' or ') + ' ' + (s[id] || 'blank')}
              aria-pressed={word.cells.includes(id)}
              onClick={() => activate(v.words.indexOf(target), id)}>
              {start && <small>{start.number}</small>}{s[id]}
            </button>
          )
        })}
      </div>
      <div className="cwCard">
        <strong>{label(word)} · {word.cells.length} letters</strong>
        <p>{word.clue}</p>
        <form onSubmit={(e) => { e.preventDefault(); activate((index + 1) % v.words.length) }}>
          <div className="cwLetters">
            {word.cells.map((id, i) => (
              <input key={index + '-' + id} ref={(el) => { boxes.current[i] = el }}
                aria-label={label(word) + ' letter ' + (i + 1)} autoComplete="off" spellCheck={false}
                value={s[id] || ''} onFocus={(e) => e.target.select()}
                onClick={(e) => e.target.select()}
                onPaste={(e) => { e.preventDefault(); write(i, e.clipboardData.getData('text')) }}
                onKeyDown={(e) => {
                  if (e.key === 'Backspace' && !s[id] && i > 0) {
                    e.preventDefault()
                    write(i - 1, '')
                  }
                  if (e.key === 'ArrowLeft') boxes.current[i - 1]?.focus()
                  if (e.key === 'ArrowRight') boxes.current[i + 1]?.focus()
                }}
                onChange={(e) => write(i, e.target.value.slice(-1))} />
            ))}
          </div>
          <button type="submit">Next →</button>
        </form>
        <small>Type the whole word. Shared letters update both clues.</small>
        <button onClick={() => reveal(!hint)} aria-expanded={hint}>{hint ? 'Hide hint' : 'Hint'}</button>
        {hint && <p>{word.hint}</p>}
      </div>
      <div className="cwList">
        {[false, true].map((down) => (
          <div key={String(down)}>
            <h4>{down ? 'Down ↓' : 'Across →'}</h4>
            {v.words.map((w, i) => w.down === down && (
              <button key={i} aria-pressed={i === index} onClick={() => activate(i)}>
                <b>{w.number}.</b> {w.clue} ({w.cells.length}) {complete(w) && '✓'}
              </button>
            ))}
          </div>
        ))}
      </div>
    </>
  )
}

export default function Missions(props) {
  const { v, s } = props
  const osi = v.activity === 'osi'
  const filled = osi ? Array.from({ length: 10 }, (_, i) => s[i]).filter(Boolean).length
    : v.words.filter((w) => w.cells.every((id) => s[id])).length
  return (
    <div className="netMission">
      <div className="row spread"><strong>{osi ? 'OSI model' : 'Network crossword'}</strong>
        <span aria-live="polite">{filled} / 10 filled</span>
      </div>
      <progress value={filled} max={10} aria-label="Responses filled" />
      {osi ? <Layers {...props} /> : <Crossword {...props} />}
      <small>✓ means filled. Check your answers before submitting.</small>
    </div>
  )
}
