import { useEffect, useState, useRef } from 'react'
import { ZoomIn, ZoomOut } from 'lucide-react'
import Mainboard from '../level2/Mainboard'
import { Drag, Drop, Workspace, Picture } from '../../shared/Activities'
import { duration } from '../../../api'
const ports = ['usb', 'typec', 'hdmi', 'vga', 'dp', 'ps', 'jack', 'power']
const portPhotos = {
  "usb": [
    "https://media.rs-online.com/t_large/Y2671762-01.jpg",
    "https://media.rs-online.com/image/upload/bo_1.5px_solid_white%2Cb_auto%2Cc_pad%2Cdpr_2%2Cf_auto%2Ch_399%2Cq_auto%2Cw_710/c_pad%2Ch_399%2Cw_710/Y2596791-01?pgw=1"
  ],
  "typec": [
    "https://media.rs-online.com/F8950552-01.jpg",
    "https://media.rs-online.com/Y2725360-01.jpg"
  ],
  "hdmi": [
    "https://media.digikey.com/Photos/FCI%20Photos/10029449-111RLF.JPG",
    "https://kr.element14.com/productimages/large/en_GB/2112524-40.jpg"
  ],
  "vga": [
    "https://images.tcdn.com.br/img/img_prod/672486/conector_db15_femea_solda_fio_vga_180o_2551_2_aadcdc3c028d5f70dbc824bd2d9c1c4a.jpg",
    "https://www.motorobit.com/dr15p-vga-d-sub-15-pin-disi-konnektor-90c-pcb-tipi-diger-konnektorler-motorobit-56194-44-B.jpg"
  ],
  "dp": [
    "https://res.cloudinary.com/rsc/image/upload/b_rgb%3AFFFFFF%2Cc_pad%2Cdpr_1.0%2Cf_auto%2Cq_auto%2Cw_700/c_pad%2Cw_700/F8007021-01",
    "https://www.newark.com/productimages/large/en_US/25AM8499-40.jpg"
  ],
  "ps": [
    "https://i.ebayimg.com/images/g/YxMAAOSw-G1jJDJi/s-l400.jpg",
    "https://ae01.alicdn.com/kf/H762ed438b18c4cea9a9db406c392582aH/10PCS-Keyboard-socket-PS2-6P-purple-green-mouse-socket-6-pin-Connector.jpg"
  ],
  "jack": [
    "https://shop.inforbatista.pt/13122-large_default/female-connector-for-panel-35-mm-stereo-jack.jpg",
    "https://res.cloudinary.com/rsc/image/upload/b_rgb%3AFFFFFF%2Cc_pad%2Cdpr_1.0%2Cf_auto%2Cq_auto%2Cw_700/c_pad%2Cw_700/F6659585-01"
  ],
  "power": [
    "https://probots.co.in/pub/media/catalog/product/cache/ca2cd736c0c15942c77daffc8cf27b66/p/r/pro2770_1-1.jpg",
    "https://www.cetronic.es/sqlcommerce/ficheros/dk_93/productos/999127085-5.jpg"
  ]
}
function PortPicture({ type }) {
  const [source, retry] = useState(0)
  const url = portPhotos[type]?.[source]
  if (url) return <img src={url} referrerPolicy="no-referrer" alt="" draggable={false}
    className="port-photo" onError={() => retry((n) => n + 1)} />
  return (
    <span className={'socket ' + type} aria-hidden="true">
      {Array.from({length: type === 'vga' ? 15 : type === 'ps' ? 6 : type === 'power' ? 3 : 1},
        (_, i) => <i key={i} />)}
    </span>
  )
}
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
        <strong>{port ? 'Hardware port photographs' : 'ATX mainboard'}</strong>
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
                    <span className="port-image"><PortPicture type={x} /></span>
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
