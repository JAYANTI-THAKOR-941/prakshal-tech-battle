import { useState, useRef } from 'react'
import { Monitor, Router, Printer, Network } from 'lucide-react'
const devices = ['Router', 'PC 1', 'PC 2', 'PC 3', 'PC 4', 'PC 5', 'PC 6', 'Printer']
const start = [
  [50, 10],
  [12, 22],
  [12, 51],
  [12, 81],
  [88, 22],
  [88, 51],
  [88, 81],
  [50, 87],
]
export default function Lab({ v, s, set }) {
  const [index, select] = useState(0),
    drag = useRef(),
    board = useRef()
  const d = s[index] || {}
  function update(key, x) {
    set({ ...s, [index]: { ...d, [key]: x }, test: false })
  }
  function valid(i) {
    const h = s[i] || {},
      ip = h.ip || '',
      n = Number(ip.slice(v.prefix.length))
    return (
      h.port &&
      h.mask === '255.255.255.0' &&
      ip === v.prefix + n &&
      (i === 0
        ? n === 1
        : h.gateway === v.prefix + '1' &&
          (i === 7 ? n === 50 : Number.isInteger(n) && n >= 10 && n <= 99 && n !== 50)) &&
      !devices.some((_, j) => i !== j && s[j]?.ip === ip)
    )
  }
  const coords = (i) => s.positions?.[i] || start[i]
  function move(e) {
    if (drag.current == null) return
    const rect = board.current.getBoundingClientRect(),
      x = ((e.clientX - rect.left) * 100) / rect.width,
      y = ((e.clientY - rect.top) * 100) / rect.height
    set({
      ...s,
      positions: {
        ...s.positions,
        [drag.current]: [Math.min(92, Math.max(8, x)), Math.min(90, Math.max(10, y))],
      },
    })
  }
  return (
    <>
      <div className="lab">
        <div
          className="labmap"
          ref={board}
          onPointerMove={move}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        >
          <svg viewBox="0 0 100 100" preserveAspectRatio="none">
            {devices.map(
              (_, i) =>
                s[i]?.port && (
                  <line
                    key={i}
                    x1={coords(i)[0]}
                    y1={coords(i)[1]}
                    x2="50"
                    y2="50"
                    className={s.test && valid(i) && valid(0) ? 'good' : ''}
                  />
                ),
            )}
          </svg>
          <div className="switch">
            <Network />
            Switch
          </div>
          {devices.map((name, i) => {
            const I = i === 0 ? Router : i === 7 ? Printer : Monitor
            return (
              <button
                className={i === index ? 'active' : ''}
                key={i}
                style={{ left: coords(i)[0] + '%', top: coords(i)[1] + '%' }}
                onPointerDown={(e) => {
                  select(i)
                  drag.current = i
                  e.currentTarget.setPointerCapture(e.pointerId)
                }}
                onClick={() => select(i)}
              >
                <I size={20} />
                {name} {s[i]?.port ? '• ' + s[i].port : ''}
                <i className={'led ' + (s.test && valid(i) && valid(0) ? 'ok' : '')} />
              </button>
            )
          })}
        </div>
        <div className="stack">
          <h4>{devices[index]} • Ethernet 0</h4>
          <label>
            Switch port
            <select value={d.port || 0} onChange={(e) => update('port', Number(e.target.value))}>
              <option value="0">Disconnected</option>
              {devices.map((_, i) => (
                <option key={i} value={i + 1} disabled={devices.some((_, j) => s[j]?.port === i + 1)}>
                  Port {i + 1}
                </option>
              ))}
            </select>
          </label>
          {[
            ['ip', 'IP address'],
            ['mask', 'Subnet mask'],
            ...(index ? [['gateway', 'Gateway']] : []),
          ].map(([k, label]) => (
            <label key={k}>
              {label}
              <input value={d[k] || ''} onChange={(e) => update(k, e.target.value)} />
            </label>
          ))}
        </div>
      </div>
      <div className="row spread mt-4 flex-wrap">
        <small>
          Wired {devices.filter((_, i) => s[i]?.port).length}/8 •{' '}
          {s.test
            ? 'Reachable ' + devices.filter((_, i) => valid(i) && valid(0)).length + '/8'
            : 'Test pending'}
        </small>
        <button className="btn small" onClick={() => set({ ...s, test: true })}>
          Test connectivity
        </button>
      </div>
    </>
  )
}
