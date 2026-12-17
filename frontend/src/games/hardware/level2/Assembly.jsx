import { lazy, Suspense, useState, useMemo } from 'react'
import { RotateCw, Power, MonitorCheck } from 'lucide-react'
import toast from 'react-hot-toast'
import { Workspace, Drag, Drop } from '../../shared/Activities'
import { Loading } from '../../../components/common/UI'
const Case = lazy(() => import('./Case3D'))
export function webgl() {
  try {
    const gl = document
      .createElement('canvas')
      .getContext('webgl2', { failIfMajorPerformanceCaveat: true })
    if (!gl) return false
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}
export default function Assembly({ v, s, set }) {
  const capable = useMemo(webgl, [])
  const [model, show] = useState(capable),
    [selected, select] = useState(v.inventory[0]),
    [angle, turn] = useState(0)
  const fitted = v.slots.filter((_, i) => s[i]).length
  function attach(part, i) {
    if (s.boot) return toast.error('Turn off the simulated PC first')
    if (!part) return
    const deps = [[], [], [1], [2], [], [], [0], [], [0], [0, 7, 8], [0, 6], [0]][i]
    if (deps.some((k) => !s[k]))
      return toast.error(
        'Install first • ' +
          deps
            .filter((k) => !s[k])
            .map((k) => v.slots[k])
            .join(', '),
      )
    const types = [
      /board/,
      /CPU$/,
      /paste/,
      /cooler/,
      /DDR/,
      /SSD/,
      /HDD/,
      /SMPS/,
      /GPU/,
      /harness/,
      /SATA/,
      /fans/,
    ]
    if (!types[i].test(part)) return toast.error('This part does not fit this slot')
    if (
      ((i === 1 || i === 4) && !v.brief.includes(part.split(' ')[0])) ||
      (i === 7 && parseInt(part) < 650)
    )
      return toast.error('Incompatible with the board or power requirement')
    if (s[i] === part) return
    const next = {
      ...s,
      [i]: part,
      order: [...(s.order || []).filter((k) => k !== i), i],
      inspect: false,
      post: false,
    }
    set(next)
    select(v.inventory.find((x) => !Object.values(next).includes(x)))
  }
  return (
    <Workspace assign={attach}>
      <div className="assembly">
        <div>
          <div className="row spread mb-2">
            <button className="link" disabled={!capable} onClick={() => show(!model)}>
              {model ? 'Use 2D view' : capable ? 'Use 3D view' : '2D workbench'}
            </button>
            <b>{fitted}/12</b>
            <button className="icon" aria-label="Rotate case" onClick={() => turn(angle + 0.5)}>
              <RotateCw />
            </button>
          </div>
          <div className="case">
            {model ? (
              <Suspense fallback={<Loading />}>
                <Case s={s} angle={angle} />
              </Suspense>
            ) : (
              <div className="caseFlat" style={{ transform: 'rotateY(' + angle + 'rad)' }}>
                {v.slots.map((x, i) => (
                  <span key={x} className={s[i] ? 'installed' : ''}>
                    {s[i] || x}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
        <div>
          <h4>Snap to slot</h4>
          <div className="slots">
            {v.slots.map((x, i) => (
              <Drop key={x} id={i} className={s[i] ? 'active' : ''} onClick={() => attach(selected, i)}>
                {s[i] ? '✓ ' + s[i] : x}
              </Drop>
            ))}
          </div>
        </div>
      </div>
      <h4 className="my-3">Inventory</h4>
      <div className="options">
        {v.inventory
          .filter((x) => !Object.values(s).includes(x))
          .map((x) => (
            <Drag key={x} id={x} active={x === selected} onClick={() => select(x)}>
              {x}
            </Drag>
          ))}
      </div>
      <div className="row mt-4 flex-wrap">
        <button
          className="btn small outline"
          disabled={s.boot}
          onClick={() => set({ ...s, inspect: true })}
        >
          <MonitorCheck />
          Inspect
        </button>
        <button
          className="btn small"
          onClick={() => set({ ...s, boot: !s.boot, post: !s.boot && fitted === 12 && s.inspect })}
        >
          <Power />
          {s.boot ? 'Power down' : 'Start PC'}
        </button>
        {s.boot ? (
          <b className={s.post ? 'booted' : 'error'}>
            {s.post ? 'POST passed • Desktop ready' : 'POST halted • Check parts and inspect'}
          </b>
        ) : (
          s.inspect && <small>{12 - fitted} empty slots</small>
        )}
      </div>
    </Workspace>
  )
}
