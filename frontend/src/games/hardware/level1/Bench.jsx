import { useEffect, useState, useRef } from 'react'
import { ZoomIn, ZoomOut } from 'lucide-react'
import Mainboard from '../level2/Mainboard'
import { Drag, Drop, Workspace, Picture } from '../../shared/Activities'
import { duration } from '../../../api'
const ports = ['usb', 'typec', 'hdmi', 'vga', 'dp', 'ps', 'jack', 'power']
const spots = [
  [46, 33],
  [72, 35],
  [43, 67],
  [89, 78],
  [47, 82],
  [71, 73],
  [52, 55],
  [89, 39],
  [22, 7],
  [61, 13],
  [83, 93],
]
export function Panel({ v, s, set }) {
  const [scale, zoom] = useState(1),
    [label, select] = useState(0)
  const port = v.id === 'h2'
  function place(i, n) {
    const next = { ...s, [i]: n }
    v.items.forEach((_, j) => {
      if (j !== i && s[j] === n) delete next[j]
    })
    set(next)
    select(
      Math.max(
        0,
        v.items.findIndex((_, j) => next[j] === undefined),
      ),
    )
  }
  const pan = useRef(null)
  function begin(e) {
    if (e.target.closest('button')) return
    pan.current = [e.clientX + e.currentTarget.scrollLeft, e.clientY + e.currentTarget.scrollTop]
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function move(e) {
    if (pan.current) {
      e.currentTarget.scrollLeft = pan.current[0] - e.clientX
      e.currentTarget.scrollTop = pan.current[1] - e.clientY
    }
  }
  return (
    <Workspace assign={place}>
      <div className="row spread mb-3">
        <strong>{port ? 'Rear I/O panel' : 'ATX mainboard'}</strong>
        <div className="row">
          <button className="icon" aria-label="Zoom out" onClick={() => zoom(Math.max(1, scale - 0.25))}>
            <ZoomOut />
          </button>
          <button
            className="icon"
            aria-label="Zoom in"
            onClick={() => zoom(Math.min(2.5, scale + 0.25))}
          >
            <ZoomIn />
          </button>
        </div>
      </div>
      <div
        className="pan"
        onPointerDown={begin}
        onPointerMove={move}
        onPointerUp={() => (pan.current = null)}
        onPointerCancel={() => (pan.current = null)}
      >
        <div
          className={port ? 'backplate' : 'mainboard'}
          style={{
            width: port ? scale * 100 + '%' : 'min(' + scale * 100 + '%, ' + scale * 420 + 'px)',
          }}
        >
          {!port && <Mainboard />}
          {(port ? ports : spots).map((x, n) => {
            const tagged = v.items.findIndex((_, i) => s[i] === n)
            return (
              <div key={n} className="spot" style={!port ? { left: x[0] + '%', top: x[1] + '%' } : {}}>
                <Drop
                  id={n}
                  aria-label={'Socket ' + (n + 1)}
                  onClick={() => place(label, n)}
                  className={tagged !== -1 ? 'active' : ''}
                >
                  {port ? (
                    <span className={'socket ' + x}>
                      {Array.from(
                        { length: x === 'vga' ? 15 : x === 'ps' ? 6 : x === 'power' ? 3 : 1 },
                        (_, i) => (
                          <i key={i} />
                        ),
                      )}
                    </span>
                  ) : (
                    n + 1
                  )}
                </Drop>
                {tagged !== -1 && <small>{v.items[tagged]}</small>}
              </div>
            )
          })}
        </div>
      </div>
      <div className="options mt-5">
        {v.items.map((x, i) => (
          <Drag key={x} id={i} active={label === i} onClick={() => select(i)}>
            {x}
            {s[i] !== undefined ? ' ✓' : ''}
          </Drag>
        ))}
      </div>
    </Workspace>
  )
}
const names = [
  'CPU',
  'RAM',
  'Motherboard',
  'HDD',
  'SSD',
  'Graphics card',
  'SMPS',
  'CMOS battery',
  'Heat sink',
  'Cooling fan',
]
export function Memory({ v, s, set, remaining }) {
  const [flipped, flip] = useState([])
  useEffect(() => {
    if (flipped.length === 2) {
      const id = setTimeout(() => flip([]), 800)
      return () => clearTimeout(id)
    }
  }, [flipped])
  function choose(i) {
    if (flipped.includes(i) || flipped.length === 2) return
    flip([...flipped, i])
    if (!flipped.length) return
    const j = flipped[0],
      photo = typeof v.cards[i] === 'number' ? i : j,
      name = photo === i ? j : i
    const matched = names[v.cards[photo]] === v.cards[name]
    set({ ...s, moves: (s.moves || 0) + 1, ...(matched ? { [photo]: name } : {}) })
  }
  const matched = (card, i) =>
    typeof card === 'number'
      ? s[i] !== undefined
      : v.cards.some((c, j) => typeof c === 'number' && s[j] === i)
  return (
    <>
      <div className="row spread">
        <b>Moves {s.moves || 0}</b>
        <b>{v.cards.every(matched) ? 'All pairs matched!' : duration(remaining)}</b>
      </div>
      <div className="memory">
        {v.cards.map((card, i) => (
          <button
            key={i}
            className={matched(card, i) ? 'paired' : flipped.includes(i) ? 'turned' : ''}
            disabled={matched(card, i)}
            aria-label={'Card ' + (i + 1)}
            onClick={() => choose(i)}
          >
            {flipped.includes(i) || matched(card, i) ? (
              typeof card === 'number' ? (
                <Picture num={card} />
              ) : (
                card
              )
            ) : (
              '?'
            )}
          </button>
        ))}
      </div>
    </>
  )
}
