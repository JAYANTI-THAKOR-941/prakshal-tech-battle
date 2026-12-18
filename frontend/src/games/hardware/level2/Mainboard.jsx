import { useLayoutEffect, useRef, useState } from 'react'
import { Eye, EyeOff, Maximize, ZoomIn, ZoomOut } from 'lucide-react'
import { Drag, Drop, Workspace } from '../../shared/Activities'
import './mainboard.css'

// Native upright photo coordinates. The order matches the h6 scoring key.
// Each callout sits beside its part so the connector remains visible.
const targets = [
  [487, 354, 366, 350], // CPU
  [738, 295, 617, 250], // DIMMs
  [355, 660, 247, 710], // PCIe
  [813, 983, 821, 900], // SATA
  [416, 790, 316, 782], // CMOS
  [665, 751, 675, 849], // B450 heatsink
  [563, 601, 478, 545], // M.2
  [857, 386, 794, 458], // ATX
  [218, 51, 149, 134], // EPS
  [648, 100, 550, 124], // CPU fan
  [675, 1038, 574, 962], // Front panel
]
const width = 904
const height = 1069

export default function Mainboard({ v, s, set }) {
  const [scale, zoom] = useState(1)
  const [hidden, hide] = useState(false)
  const [label, select] = useState(() => v.items.findIndex((_, i) => s[i] === undefined))
  const frame = useRef(null)
  const center = useRef(null)
  const pan = useRef(null)
  const filled = v.items.filter((_, i) => s[i] !== undefined).length

  function place(i, n) {
    if (i < 0 || hidden) return
    const next = { ...s, [i]: n }
    const old = v.items.findIndex((_, j) => s[j] === n)
    if (old !== -1 && old !== i) {
      if (s[i] === undefined) delete next[old]
      else next[old] = s[i]
    }
    set(next)
    select(v.items.findIndex((_, j) => next[j] === undefined))
  }

  function resize(value) {
    const el = frame.current
    center.current = [(el.scrollLeft + el.clientWidth / 2) / el.scrollWidth,
      (el.scrollTop + el.clientHeight / 2) / el.scrollHeight]
    zoom(value)
  }
  useLayoutEffect(() => {
    const el = frame.current
    if (!center.current) return
    el.scrollLeft = center.current[0] * el.scrollWidth - el.clientWidth / 2
    el.scrollTop = center.current[1] * el.scrollHeight - el.clientHeight / 2
  }, [scale])

  function begin(e) {
    if (scale === 1 || e.target.closest('button') || e.pointerType === 'touch') return
    const el = e.currentTarget
    el.setPointerCapture(e.pointerId)
    pan.current = [e.clientX + el.scrollLeft, e.clientY + el.scrollTop]
  }

  return (
    <Workspace assign={place}>
      <div className="mb-lab">
        <div className="mb-toolbar">
          <strong>ASUS TUF B450-PLUS</strong>
          <div>
            <button aria-pressed={hidden} onClick={() => hide(!hidden)}>
              {hidden ? <Eye size={16} /> : <EyeOff size={16} />}
              {hidden ? 'Show pins' : 'Hide pins'}
            </button>
            <button aria-label="Zoom out" disabled={scale === 1} onClick={() => resize(scale - 0.5)}><ZoomOut size={18} /></button>
            <span>{scale * 100}%</span>
            <button aria-label="Zoom in" disabled={scale === 3} onClick={() => resize(scale + 0.5)}><ZoomIn size={18} /></button>
            <button aria-label="Fit board" title="Fit board" onClick={() => resize(1)}><Maximize size={17} /></button>
          </div>
        </div>
        <div className="mb-grid">
          <div className="mb-frame" ref={frame} data-zoomed={scale > 1}
            onPointerDown={begin} onLostPointerCapture={() => (pan.current = null)}
            onPointerMove={e => {
              if (!pan.current) return
              frame.current.scrollLeft = pan.current[0] - e.clientX
              frame.current.scrollTop = pan.current[1] - e.clientY
            }}>
            <div className="mb-sheet" style={{ '--scale': scale }}>
              <img src="/images/hardware/b450.webp" alt="ASUS TUF B450-PLUS Gaming motherboard viewed from above" draggable={false} />
              {!hidden && <>
                <svg viewBox="0 0 904 1069" aria-hidden="true">
                  {targets.map(([x,y,cx,cy], n) => <g key={n}>
                    <line x1={x} y1={y} x2={cx} y2={cy} stroke="#10231f" strokeWidth="8" />
                    <line x1={x} y1={y} x2={cx} y2={cy} stroke="white" strokeWidth="3" />
                    <circle cx={x} cy={y} r="9" fill="#baff64" stroke="#10231f" strokeWidth="4" />
                  </g>)}
                </svg>
                {targets.map(([, , x, y], n) => {
                  const assigned = v.items.findIndex((_, i) => s[i] === n)
                  const title = 'Pin ' + (n + 1) + (assigned < 0 ? '' : ' · ' + v.items[assigned])
                  return <div className="spot" key={n} style={{ left: x / width * 100 + '%', top: y / height * 100 + '%' }}>
                    <Drop id={n} aria-label={title} title={title} className={assigned < 0 ? '' : 'placed'}
                      onClick={() => label < 0 ? select(assigned) : place(label, n)}>{n + 1}</Drop>
                  </div>
                })}
              </>}
            </div>
          </div>
          <div className="mb-legend">
            <div><strong>Components</strong><b>{filled}/{v.items.length}</b></div>
            <progress value={filled} max={v.items.length} aria-label="Components placed" />
            <p role="status">{hidden ? 'Show pins to place labels.' : label < 0 ? 'All placed. Select a label to swap.' : 'Tap a pin for ' + v.items[label]}</p>
            <div className="options">
              {v.items.map((part, i) =>
                <Drag key={part} id={i} active={label === i} aria-pressed={label === i}
                  onClick={() => { hide(false); select(i) }}>
                  <span>{s[i] === undefined ? '–' : s[i] + 1}</span>{part}
                </Drag>)}
            </div>
          </div>
        </div>
        <small className="mb-credit">Photo by <a href="https://commons.wikimedia.org/wiki/File:ASUS_TUF_B450-PLUS_GAMING_20181221.jpg" target="_blank" rel="noreferrer">Tiia Monto</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a> · WebP, rotated with interactive pins</small>
      </div>
    </Workspace>
  )
}
