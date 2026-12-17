import { lazy, Suspense, useState, useMemo } from 'react'
import { RotateCw, Power, MonitorCheck } from 'lucide-react'
import toast from 'react-hot-toast'
import { Workspace, Drag, Drop } from '../../shared/Activities'
import { Loading } from '../../../components/common/UI'
const Case = lazy(() => import('./Case3D'))
import { webgl } from '../../../utils/webgl'
export default function Assembly({ v, s, set }) {
  const capable = useMemo(webgl, [])
  const [model, show] = useState(capable),
    [selected, select] = useState(v.inventory[0]),
    [angle, turn] = useState(0)
  const fitted = v.slots.filter((_, i) => s[i]).length
  const dependencies = [[], [], [1], [2], [], [], [0], [], [0], [0, 7, 8], [0, 6], [0]]
  const ready = fitted === v.slots.length
  const status = s.boot ? (s.post ? 'POST passed' : 'POST halted') : ready ? (s.inspect ? 'Ready to power on' : 'Inspection required') : 'Assembly in progress'
  function attach(part, i) {
    if (s.boot) return toast.error('Turn off the simulated PC first')
    if (!part) return toast.error('First select a component from the inventory below.')
    const deps = dependencies[i]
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
    if (!types[i].test(part)) return toast.error(part + ' does not fit ' + v.slots[i] + '. Choose another slot or component.')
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
      <section className="card stack mb-3" aria-label="Build progress">
        <div className="row spread flex-wrap"><h3>PC Assembly Workbench</h3><b className="pill">{status}</b></div>
        <p>{v.brief}</p>
        <progress max={v.slots.length} value={fitted} aria-label="Installed components" />
        <div className="row spread flex-wrap"><small>{fitted} of {v.slots.length} components installed</small><small>{Math.round(fitted * 100 / v.slots.length)}% complete</small></div>
        <small>Install compatible parts → Inspect the build → Power on and verify POST.</small>
      </section>
      <section className="card stack mb-3">
        <h4>How to play</h4>
        <ol style={{ paddingLeft: '1.4rem', listStyle: 'decimal', lineHeight: 1.7 }}>
          <li>Read the build requirements above. Choose parts that match the requested PC.</li>
          <li>Click a component in the inventory, then click its installation slot. You can also drag and drop.</li>
          <li>Install prerequisite parts first. For example, install the CPU before applying thermal paste and fitting the cooler.</li>
          <li>Watch the 2D or 3D PC preview update after each successful installation.</li>
          <li>When all slots are filled, click Inspect, then Start PC. Submit the challenge after POST passes.</li>
        </ol>
        <p><b>POST:</b> Power-On Self-Test checks whether the assembled computer can start successfully.</p>
      </section>
      <section className="card stack mb-3">
        <div className="row spread flex-wrap"><h4>Step 1 — Select a component</h4><small aria-live="polite">Selected: <b>{selected || 'None'}</b></small></div>
        <div className="options">
          {v.inventory.filter((x) => !Object.values(s).includes(x)).map((x) => (
            <Drag key={x} id={x} active={x === selected} onClick={() => select(x)}>{x}</Drag>
          ))}
        </div>
        <small>Next, choose the matching slot in the workbench below.</small>
      </section>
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
          <h4>Step 2 — Installation slots</h4>
          <small>Select a component or drag it into its matching slot.</small>
          <div className="slots">
            {v.slots.map((x, i) => (
              <Drop key={x} id={i} className={s[i] ? 'active' : ''} onClick={() => attach(selected, i)}>
                {s[i] ? '✓ ' + s[i] : x}
                {!s[i] && dependencies[i].some((k) => !s[k]) && <small> • Install first: {dependencies[i].filter((k) => !s[k]).map((k) => v.slots[k]).join(', ')}</small>}
              </Drop>
            ))}
          </div>
        </div>
      </div>
      <h4 className="my-3">Step 3 — Inspect and test</h4>
      <p>{ready ? (s.inspect ? 'Inspection complete. Start the PC to check POST.' : 'All slots filled. Click Inspect before starting the PC.') : 'Install the remaining ' + (v.slots.length - fitted) + ' components before inspection.'}</p>
      <div className="row mt-4 flex-wrap">
        <button
          className="btn small outline"
          disabled={s.boot || !ready}
          onClick={() => set({ ...s, inspect: true })}
        >
          <MonitorCheck />
          Inspect
        </button>
        <button
          className="btn small"
          onClick={() => set({ ...s, boot: !s.boot, post: !s.boot && ready && s.inspect })}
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
