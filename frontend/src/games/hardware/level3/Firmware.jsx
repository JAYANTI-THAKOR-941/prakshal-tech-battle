import { useState } from 'react'
import { Power, Search, MonitorCheck } from 'lucide-react'
import { Fields } from '../../shared/Activities'
import { warn } from '../../../api'
export function Bios({ v, s, set }) {
  const tabs = ['Main', 'Advanced', 'Boot', 'Hardware Monitor', 'Save and Exit']
  const [tab, show] = useState(0)
  function keys(e) {
    if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
      e.preventDefault()
      show((tab + (e.key === 'ArrowRight' ? 1 : 4)) % 5)
    }
    if (e.key === 'F10') {
      e.preventDefault()
      set({ ...s, saved: true })
      show(4)
    }
  }
  return (
    <div className="bios" onKeyDown={keys} tabIndex={0}>
      <h4>PTB • Firmware setup utility</h4>
      <div className="options">
        {tabs.map((t, i) => (
          <button className={tab === i ? 'active' : ''} key={t} onClick={() => show(i)}>
            {t}
          </button>
        ))}
      </div>
      <div>
        {tab < 4 ? (
          <>
            <pre>
              {
                [
                  'System RAM      ' + v.system[0] + '\nProcessor       ' + v.system[1],
                  'Storage scan    ' + v.system[2],
                  'Boot mode       UEFI',
                  'Sensor CPU      ' + v.system[3],
                ][tab]
              }
            </pre>
            <Fields
              v={v}
              s={s}
              set={(d) => set({ ...d, saved: false })}
              indices={[[0, 1], [2], [4], [3]][tab]}
            />
          </>
        ) : (
          <div className="stack">
            <button
              className="btn outline"
              onClick={() => set({ ...s, 4: '', defaults: true, saved: false })}
            >
              Restore defaults
            </button>
            <button className="btn" onClick={() => set({ ...s, saved: true })}>
              Save and exit (F10)
            </button>
          </div>
        )}
      </div>
      <div className="mt-6">
        ← → Change tab • {s.defaults ? 'Defaults restored' : 'Custom settings'} •{' '}
        {s.saved ? 'Configuration saved' : 'Unsaved'}
      </div>
    </div>
  )
}
export function Recovery({ v, s, set, test }) {
  const [busy, wait] = useState(false)
  async function start() {
    if (s.boot) return set({ ...s, boot: false, post: false })
    wait(true)
    try {
      const d = { ...s, boot: true }
      const { ok } = await test(d)
      set({ ...d, post: ok })
    } catch (e) {
      warn(e)
    } finally {
      wait(false)
    }
  }
  return (
    <div className="stack">
      <div className="diagnostic">
        <img src="/images/hardware/hardware.webp" alt="Faulty desktop" />
        <div>
          <h3>{s.post ? 'Operating system online' : s.off && !s.boot ? 'Power off' : 'POST failure'}</h3>
          <p>System disk • {v.target}</p>
          <button className="btn small mt-3" onClick={() => set({ ...s, inspect: true })}>
            <Search /> Inspect components
          </button>
        </div>
      </div>
      {s.inspect && (
        <>
          <button
            className="btn small outline"
            disabled={busy}
            onClick={() => (s.off ? start() : set({ ...s, off: true }))}
          >
            <Power />
            {!s.off || s.boot ? 'Power down' : 'Power on & test'}
          </button>
          {s.post ? (
            <div className="desktopSim booted">
              <MonitorCheck size={50} />
              <strong>POST passed</strong>Desktop loaded • Mission complete
            </div>
          ) : (
            <>
              {v.items.map((label, i) => (
                <label key={i} className="field">
                  {label}
                  <select
                    aria-label={label}
                    disabled={!s.off || s.boot}
                    value={s[i] || ''}
                    onChange={(e) => set({ ...s, [i]: e.target.value })}
                  >
                    <option value="">Choose repair</option>
                    {v.choices.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
              ))}
              <label className="field">
                BIOS • Boot priority
                <select
                  disabled={!s.off || s.boot}
                  value={s.bootDevice || ''}
                  onChange={(e) => set({ ...s, bootDevice: e.target.value })}
                >
                  <option>USB drive</option>
                  <option>NVMe SSD</option>
                  <option>SATA SSD</option>
                </select>
              </label>
              {s.boot && <div className="error">POST halted. Power down and recheck repairs.</div>}
            </>
          )}
        </>
      )}
    </div>
  )
}
