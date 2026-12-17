import { useState } from 'react'
import { Drag, Drop, Workspace } from '../../shared/Activities'
import { Cable, Check, Network } from 'lucide-react'
function Wire({ label }) {
  if (!label) return <i className="wire" />
  const c = label.split(' ').pop().toLowerCase()
  return <i className={'wire ' + (label.startsWith('White') ? 'striped' : '')} style={{ '--wire': c }} />
}
export function RJ45({ v, s, set }) {
  const [wire, select] = useState(v.choices[0])
  function assign(x, index) {
    const next = { ...s, [index]: x, crimp: false, test: false }
    const start = index < 8 ? 0 : 8
    for (let j = start; j < start + 8; j++) if (j !== index && s[j] === x) next[j] = s[index] || null
    set(next)
  }
  const ready = Array.from({ length: 16 }, (_, i) => s[i]).every(Boolean)
  return (
    <Workspace assign={assign}>
      <div className="wires">
        {v.choices.map((x) => (
          <Drag key={x} id={x} active={wire === x} onClick={() => select(x)}>
            <Wire label={x} />
            {x}
          </Drag>
        ))}
      </div>
      <div className="plugs">
        {v.ends.map((e, j) => (
          <div key={j}>
            <h4>
              End {j + 1} • T568{e}
            </h4>
            <div className={'plug ' + (s.crimp ? 'crimp' : '')}>
              {Array.from({ length: 8 }, (_, i) => {
                const n = j * 8 + i
                return (
                  <Drop id={n} onClick={() => assign(wire, n)} key={n} title={s[n] || 'Pin ' + (i + 1)}>
                    <b>{i + 1}</b>
                    <i />
                    <Wire label={s[n]} />
                  </Drop>
                )
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="row flex-wrap mt-4">
        <button
          className="btn small"
          disabled={!ready}
          onClick={() => set({ ...s, crimp: true, test: false })}
        >
          <Cable />
          {s.crimp ? 'Crimped' : 'Crimp both ends'}
        </button>
        <button
          className="btn small outline"
          disabled={!s.crimp}
          onClick={() => set({ ...s, test: true })}
        >
          Run tester
        </button>
      </div>
      {s.test && (
        <div className="tester">
          {Array.from({ length: 8 }, (_, i) => {
            const j = Array.from({ length: 8 }, (_, j) => s[8 + j]).indexOf(s[i])
            const good = j === (v.ends[0] === v.ends[1] ? i : [2, 5, 0, 3, 4, 1, 6, 7][i])
            return (
              <span key={i}>
                <i className={good ? 'led ok' : 'led'} style={{ animationDelay: i * 0.16 + 's' }} />
                {i + 1}→{j + 1}
              </span>
            )
          })}
        </div>
      )}
    </Workspace>
  )
}
export function Devices({ v, s, set }) {
  return (
    <div className="stack">
      <h4>Switch • ports 1–8</h4>
      <div className="rack">
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i}>
            {i + 1}
            <i
              className={
                'led ' + (Object.values(s).some((h) => h.port === i + 1 && h.cable) ? 'ok' : '')
              }
            />
          </span>
        ))}
      </div>
      {v.items.map((name, i) => {
        const d = s[i] || {},
          modern = v.modern.includes(i)
        const linked =
          d.port &&
          d.cable &&
          (modern || d.cable === (name.startsWith('Router') ? 'Crossover' : 'Straight-through'))
        return (
          <div className="device" key={i}>
            <div>
              <strong>{name}</strong>
              <p>{modern ? 'Auto-MDI-X' : 'Legacy • no auto-MDI-X'}</p>
            </div>
            <select
              aria-label={name + ' port'}
              value={d.port || ''}
              onChange={(e) => set({ ...s, [i]: { ...d, port: Number(e.target.value) } })}
            >
              <option value="">Port</option>
              {Array.from({ length: 8 }, (_, j) => (
                <option key={j} disabled={Object.values(s).some((h) => h.port === j + 1)}>
                  {j + 1}
                </option>
              ))}
            </select>
            <select
              aria-label={name + ' cable'}
              value={d.cable || ''}
              onChange={(e) => set({ ...s, [i]: { ...d, cable: e.target.value } })}
            >
              <option value="">Cable</option>
              <option>Straight-through</option>
              <option>Crossover</option>
            </select>
            <i className={'led ' + (linked ? 'ok' : '')} />
          </div>
        )
      })}
    </div>
  )
}
