import { useRef, useState, useLayoutEffect } from 'react'
import {
  DndContext,
  useDroppable,
  useDraggable,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  Wifi,
  Headphones,
  Building2,
  Monitor,
  Globe,
  Home,
  GraduationCap,
  Building,
  Eye,
  ChevronRight,
} from 'lucide-react'
import { duration } from '../../api'
export function Drag({ id, children, active, onClick, className = '', ...props }) {
  const { attributes, listeners, setNodeRef, transform } = useDraggable({ id })
  return (
    <button
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      {...props}
      onClick={onClick}
      className={'piece ' + className + (active ? ' active' : '')}
      style={{
        touchAction: 'none',
        ...(transform && {
          transform: 'translate3d(' + transform.x + 'px,' + transform.y + 'px,0)',
          zIndex: 9,
        }),
      }}
    >
      {children}
    </button>
  )
}
export function Drop({ id, children, onClick, className = '', ...props }) {
  const { setNodeRef, isOver } = useDroppable({ id })
  return (
    <button
      ref={setNodeRef}
      onClick={onClick}
      className={'drop ' + className + (isOver ? ' over' : '')}
      {...props}
    >
      {children}
    </button>
  )
}
export function Workspace({ children, assign }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor),
  )
  return (
    <DndContext sensors={sensors} onDragEnd={({ active, over }) => over && assign(active.id, over.id)}>
      {children}
    </DndContext>
  )
}
export function Picture({ num }) {
  return num === 16 ? (
    <span className="repeater">
      <Wifi />
      <i />
      <i />
    </span>
  ) : (
    <span
      className="picture"
      style={{
        backgroundPosition: ((num % 4) * 100) / 3 + '% ' + (Math.floor(num / 4) * 100) / 3 + '%',
      }}
    />
  )
}
export function Identify({ v, s, set }) {
  const [index, select] = useState(0)
  function place(num) {
    const next = { ...s, [index]: num }
    v.items.forEach((_, i) => {
      if (i !== index && s[i] === num) delete next[i]
    })
    set(next)
    select(
      Math.max(
        0,
        v.items.findIndex((_, i) => next[i] === undefined),
      ),
    )
  }
  return (
    <>
      <div className="options">
        {v.items.map((x, i) => (
          <button
            key={i}
            className={index === i ? 'active' : ''}
            onClick={() => {
              select(i)
            }}
          >
            {i + 1}. {x} {s[i] !== undefined ? '✓' : ''}
          </button>
        ))}
      </div>
      <div className="pictures">
        {v.pictures.map((num, i) => (
          <button
            key={num}
            aria-label={'Object ' + (i + 1)}
            className={Object.values(s).includes(num) ? 'tagged' : ''}
            onClick={() => place(num)}
          >
            <Picture num={num} />
            {Object.values(s).includes(num) && <b>{Object.values(s).indexOf(num) + 1}</b>}
          </button>
        ))}
      </div>
    </>
  )
}
export function Connector({ name }) {
  const count = name.includes('24')
    ? 24
    : name.includes('4+') || name.includes('6+')
      ? 8
      : name.includes('Molex')
        ? 4
        : name === 'RJ45'
          ? 8
          : name === 'DE-15'
            ? 15
            : name === 'Type-A'
              ? 4
              : name === 'LC duplex'
                ? 2
                : 0
  return (
    <span
      className={
        'connector ' +
        (!count ? 'flat ' : '') +
        (name === 'F-type' || name.includes('Molex') ? 'round ' : '') +
        (name === 'DE-15' || name.includes('HDMI') ? 'bevel' : '')
      }
      style={{
        gridTemplateColumns:
          'repeat(' +
          (count === 24
            ? 12
            : count === 15
              ? 5
              : name.includes('-pin') && count === 8
                ? 4
                : count || 1) +
          ',1fr)',
      }}
    >
      {Array.from({ length: count }, (_, i) => (
        <i key={i} />
      ))}
    </span>
  )
}
const portPhotos = {
  "RJ45": [
    "https://media.rs-online.com/F7820823-01.jpg",
    "https://image.allekabels.nl/image/1098139-10/netwerkkabel-cat-5e-u-utp-lengte-10-meter.jpg"
  ],
  "LC duplex": [
    "https://res.cloudinary.com/rsc/image/upload/b_rgb%3AFFFFFF%2Cc_pad%2Cdpr_1.0%2Cf_auto%2Cq_auto%2Cw_700/c_pad%2Cw_700/F8208218-01",
    "https://products.rosenberger.com/media/image/98lck8lc-k00-bu_b.jpg"
  ],
  "F-type": [
    "https://media.rs-online.com/image/upload/bo_1.5px_solid_white%2Cb_auto%2Cc_pad%2Cdpr_2%2Cf_auto%2Ch_399%2Cq_auto%2Cw_710/c_pad%2Ch_399%2Cw_710/F5462706-01?pgw=1",
    "https://cdn11.bigcommerce.com/s-rdoyf1qk1u/images/stencil/1280x1280/products/21398/14186/cof055_1__03511.1690383699.jpg?c=1"
  ],
  "HDMI Type A": [
    "https://media.digikey.com/Photos/FCI%20Photos/10029449-111RLF.JPG",
    "https://kr.element14.com/productimages/large/en_GB/2112524-40.jpg"
  ],
  "DE-15": [
    "https://images.tcdn.com.br/img/img_prod/672486/conector_db15_femea_solda_fio_vga_180o_2551_2_aadcdc3c028d5f70dbc824bd2d9c1c4a.jpg",
    "https://www.motorobit.com/dr15p-vga-d-sub-15-pin-disi-konnektor-90c-pcb-tipi-diger-konnektorler-motorobit-56194-44-B.jpg"
  ],
  "Type-A": [
    "https://media.rs-online.com/t_large/Y2671762-01.jpg",
    "https://media.rs-online.com/image/upload/bo_1.5px_solid_white%2Cb_auto%2Cc_pad%2Cdpr_2%2Cf_auto%2Ch_399%2Cq_auto%2Cw_710/c_pad%2Ch_399%2Cw_710/Y2596791-01?pgw=1"
  ],
  "7-pin data": [
    "https://www.marutsu.co.jp/contents/shop/marutsu/dgimg/goods/Photos/Molex/67491-0020.JPG",
    "https://assets.rs-online.com/f_auto%2Cq_auto/70237754.jpg"
  ],
  "DB9 serial adapter": [
    "https://mm.digikey.com/Volume0/opasdata/d220001/medias/images/1073/410F0-09-1-00.jpg",
    "https://nde3d.co.za/1417-large_default/db9-female-connector-pcb-mount-straight.jpg"
  ]
}

function PortPhoto({ name }) {
  const [source, retry] = useState(0)
  const url = portPhotos[name]?.[source]
  if (!url) return <Connector name={name} />
  return (
    <img src={url} alt={name + ' socket'} referrerPolicy="no-referrer"
      width="104" height="64" draggable={false}
      style={{ width: '104px', height: '64px', maxWidth: '100%', objectFit: 'contain', background: 'white', borderRadius: 6 }}
      onError={() => retry((n) => n + 1)} />
  )
}

export function Patch({ v, s, set }) {
  const [active, select] = useState(0),
    ref = useRef(),
    [paths, draw] = useState([])
  function join(i, x) {
    const next = { ...s, [i]: x }
    v.items.forEach((_, j) => {
      if (s[j] === x && j !== i) delete next[j]
    })
    set(next)
    select(
      Math.max(
        0,
        v.items.findIndex((_, k) => next[k] === undefined),
      ),
    )
  }
  useLayoutEffect(() => {
    const el = ref.current
    function render() {
      const b = el.getBoundingClientRect()
      draw(
        v.items.flatMap((_, i) => {
          const j = v.choices.indexOf(s[i])
          if (j === -1) return []
          const start = el.querySelectorAll('.piece')[i].getBoundingClientRect(),
            end = el.querySelectorAll('.drop')[j].getBoundingClientRect()
          const x = start.right - b.left,
            y = start.top - b.top + start.height / 2,
            x2 = end.left - b.left,
            y2 = end.top - b.top + end.height / 2
          return [
            'M' +
              x +
              ' ' +
              y +
              ' C' +
              (x + 55) +
              ' ' +
              y +
              ',' +
              (x2 - 55) +
              ' ' +
              y2 +
              ',' +
              x2 +
              ' ' +
              y2,
          ]
        }),
      )
    }
    const observer = new ResizeObserver(render)
    observer.observe(el)
    render()
    return () => observer.disconnect()
  }, [s, v])
  return (
    <Workspace assign={join}>
      <div className="patch" ref={ref}>
        <div>
          {v.items.map((x, i) => (
            <Drag key={i} id={i} active={active === i} onClick={() => select(i)}>
              {v.id === 'h9' && <Connector name={x} />}
              {x}
            </Drag>
          ))}
        </div>
        <svg>
          {paths.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </svg>
        <div>
          {v.choices.map((x) => (
            <Drop key={x} id={x} onClick={() => join(active, x)}>
              {v.id === 'n4' && <PortPhoto name={x} />}
              {x}
            </Drop>
          ))}
        </div>
      </div>
    </Workspace>
  )
}
export function Sort({ v, s, set }) {
  const [item, select] = useState(0)
  function assign(i, x) {
    set({ ...s, [i]: x })
    select(
      Math.max(
        0,
        v.items.findIndex((_, j) => s[j] === undefined && i !== j),
      ),
    )
  }
  return (
    <Workspace assign={assign}>
      <h4>
        {v.id === 'n10'
          ? 'Geographic scope'
          : v.id === 'n9'
            ? v.syntax
              ? 'Dotted-decimal syntax'
              : 'Address type'
            : 'Primary function'}
      </h4>
      <div className="options mt-4">
        {v.items.map((x, i) => {
          const Icon = {
            Bluetooth: Headphones,
            Computer: Monitor,
            Home: Home,
            Single: Building2,
            Small: GraduationCap,
            'City-wide': Building,
            International: Globe,
          }[x.split(' ')[0]]
          return (
            <Drag key={i} id={i} active={item === i} onClick={() => select(i)}>
              {Icon && <Icon />}
              {x}
              {s[i] && ' ✓'}
            </Drag>
          )
        })}
      </div>
      <div className="bins">
        {v.choices.map((x) => (
          <Drop key={x} id={x} onClick={() => assign(item, x)}>
            <strong>{x}</strong>
            {v.items.map((y, i) => s[i] === x && <span key={i}>{y}</span>)}
          </Drop>
        ))}
      </div>
      {v.id === 'n10' && (
        <div className="mt-6">
          <h4>
            Access medium • {v.wireless ? 'Wi-Fi tablet in a lab' : 'Ethernet workstation in a lab'}
          </h4>
          <div className="options mt-3">
            {['WLAN', 'Wired LAN'].map((x) => (
              <button
                className={s.medium === x ? 'active' : ''}
                key={x}
                onClick={() => set({ ...s, medium: x })}
              >
                {x}
              </button>
            ))}
          </div>
        </div>
      )}
    </Workspace>
  )
}
export function Fields({ v, s, set, indices = v.fields.map((_, i) => i) }) {
  return (
    <div className="stack">
      {indices.map((i) => {
        const [label, options] = v.fields[i]
        function update(e) {
          set({ ...s, [i]: e.target.value })
        }
        return (
          <label className="field" key={i}>
            <span>{label}</span>
            {options ? (
              <select onChange={update} value={s[i] || ''}>
                <option value="">Choose…</option>
                {options.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            ) : (
              <input value={s[i] || ''} onChange={update} autoComplete="off" spellCheck="false" />
            )}
          </label>
        )
      })}
    </div>
  )
}
export function Rapid({ v, s, set, remaining, preview }) {
  const [i, select] = useState(() => Math.max(0, v.fields.findIndex((_, j) => !s[j])))
  return (
    <div className="stack">
      <div className="row spread">
        <b>
          Question {i + 1} / {v.fields.length}
        </b>
        {!preview && <b className="clock">{duration(remaining)}</b>}
      </div>
      <progress value={Object.keys(s).filter((k) => /^\d+$/.test(k)).length} max={v.fields.length} aria-label="Questions answered" />
      {v.days && <small>CCNA 200-301 with AI · Log sheet day {v.days[i]}</small>}
      <h3>{v.fields[i][0]}</h3>
      {v.images?.[i] && (
        <img className="max-h-40 object-contain" src={v.images[i]} alt="Question reference" />
      )}
      {v.fields[i][1].map((x) => (
        <button
          key={x}
          className={'piece ' + (s[i] === x ? 'active' : '')}
          onClick={() => {
            set({ ...s, [i]: x })
            select(Math.min(i + 1, v.fields.length - 1))
          }}
        >
          {x}
        </button>
      ))}
      <div className="tabs">
        {v.fields.map((_, j) => (
          <button key={j} className={i === j ? 'active' : ''} onClick={() => select(j)}>
            {j + 1} {s[j] && '✓'}
          </button>
        ))}
      </div>
    </div>
  )
}
export function Tickets({ v, s, set, test }) {
  const [index, select] = useState(0)
  const [feedback, report] = useState('')
  const ticket = v.tickets[index],
    len = v.fields.length / v.tickets.length
  const applied = 'apply' + index
  async function repair() {
    const next = { ...s, [applied]: true }
    set(next)
    try {
      const response = await test(next)
      report(
        response.tickets?.[index] ? 'Service test passed' : 'Fault persists • review the service report',
      )
    } catch (e) {
      report(e.message)
    }
  }
  return (
    <div className="stack">
      <div className="tabs">
        {v.tickets.map((t, i) => (
          <button
            key={i}
            className={index === i ? 'active' : ''}
            onClick={() => {
              select(i)
              report('')
            }}
          >
            Ticket {i + 1} {s[i * len + len - 1] && '✓'}
          </button>
        ))}
      </div>
      <div className="diagnostic">
        <img
          src={v.id === 'n13' ? '/images/networking/networking.webp' : '/images/hardware/hardware.webp'}
          alt=""
        />
        <div>
          <small>Service report</small>
          <h3>{ticket.symptom}</h3>
          <button className="btn small mt-3" onClick={() => set({ ...s, ['inspect' + index]: true })}>
            <Eye size={16} />
            {v.id === 'n13' ? 'Inspect link' : 'Inspect PC'}
          </button>
        </div>
      </div>
      {s['inspect' + index] && (
        <>
          <div className="brief">{ticket.evidence}</div>
          {v.id === 'h14' && (
            <>
              <h4>Tool tray</h4>
              <div className="options">
                {v.fields[index * len][1].map((x) => (
                  <button
                    className={s[index * len] === x ? 'active' : ''}
                    key={x}
                    onClick={() => {
                      report('')
                      set({ ...s, [index * len]: x, [applied]: false })
                    }}
                  >
                    {x}
                  </button>
                ))}
              </div>
            </>
          )}
          <Fields
            v={v}
            s={s}
            set={(d) => {
              report('')
              set({ ...d, [applied]: false })
            }}
            indices={Array.from({ length: len }, (_, j) => index * len + j).slice(
              v.id === 'h14' ? 1 : 0,
            )}
          />
          {v.id !== 'h12' && (
            <div className="row flex-wrap">
              <button
                className="btn small"
                disabled={!Array.from({ length: len }, (_, j) => s[index * len + j]).every(Boolean)}
                onClick={repair}
              >
                {v.id === 'h14' ? 'Perform repair & test' : 'Apply fix & retest link'}
              </button>
              <strong>{feedback}</strong>
            </div>
          )}
          {index < v.tickets.length - 1 && (
            <button
              className="link row"
              onClick={() => {
                select(index + 1)
                report('')
              }}
            >
              Next ticket <ChevronRight size={17} />
            </button>
          )}
        </>
      )}
    </div>
  )
}
