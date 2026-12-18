import { useState } from 'react'
import { Panel, Memory } from './level1/Bench'
import Mainboard from './level2/Mainboard'
import Assembly from './level2/Assembly'
import { Bios, Recovery } from './level3/Firmware'
import { Workspace, Drag, Drop, Fields } from '../shared/Activities'
import './hardware.css'
function Ram({ v, s, set }) {
  const [part, select] = useState()
  function install(x, i) {
    if (x) set({ ...s, [i]: x })
  }
  return (
    <Workspace assign={install}>
      <div className="ram">
        {v.choices.map((x) => (
          <Drag key={x} id={x} active={x === part} onClick={() => select(x)}>
            <div
              className="dimm"
              style={{
                width: x.includes('SO-') ? '65%' : '100%',
                '--notch': ['53%', '52%', '35%', '47%', '49%'][parseInt(x[3] || 1) - 1] || '55%',
              }}
            />
            {x}
          </Drag>
        ))}
      </div>
      <div className="stack mt-6">
        {v.items.map((x, i) => (
          <Drop key={i} id={i} onClick={() => install(part, i)}>
            {x} → {s[i] || 'Empty slot'}
          </Drop>
        ))}
      </div>
    </Workspace>
  )
}
function Storage({ v, s, set }) {
  const [drive, pick] = useState(0)
  const ids = [0, 2, 4, 6, 8]
  function install(i, slot) {
    const next = { ...s, [i]: slot }
    for (const j of ids)
      if (i !== j && s[j] === slot) {
        delete next[j]
        delete next[j + 1]
      }
    set(next)
    pick(i)
  }
  return (
    <Workspace assign={install}>
      <h4>Drive inventory</h4>
      <div className="options my-4">
        {ids.map((i) => (
          <Drag key={i} id={i} active={drive === i} onClick={() => pick(i)}>
            {v.fields[i][0]} {s[i] ? '✓' : ''}
          </Drag>
        ))}
      </div>
      <div className="storageBays">
        {v.fields[0][1].map((slot) => {
          const i = ids.find((k) => s[k] === slot)
          return (
            <div className="bay" key={slot}>
              <Drop id={slot} onClick={() => install(drive, slot)}>
                <b>{slot}</b>
                {i === undefined ? 'Empty' : v.fields[i][0]}
              </Drop>
              {i !== undefined ? (
                <Fields {...{ v, s, set }} indices={[i + 1]} />
              ) : (
                <small>Drop a drive here</small>
              )}
            </div>
          )
        })}
      </div>
    </Workspace>
  )
}
function Fit({ v, s, set }) {
  const [component, pick] = useState(0)
  return (
    <div className="assembly">
      <div className="stack">
        <h4>Parts list</h4>
        {v.fields.map(([name], i) => (
          <button
            key={i}
            className={'piece ' + (component === i ? 'active' : '')}
            onClick={() => pick(i)}
          >
            {name} • {s[i] || 'Select part'}
          </button>
        ))}
      </div>
      <div className="stack">
        <h4>{v.fields[component][0]} options</h4>
        {v.fields[component][1].map((x) => (
          <button
            className={'piece ' + (s[component] === x ? 'active' : '')}
            key={x}
            onClick={() => {
              set({ ...s, [component]: x })
              pick((component + 1) % v.fields.length)
            }}
          >
            {x}
          </button>
        ))}
      </div>
    </div>
  )
}
export default function Hardware(props) {
  const C = {
    h2: Panel,
    h5: Memory,
    h6: Mainboard,
    h7: Ram,
    h8: Storage,
    h10: Assembly,
    h11: Bios,
    h13: Fit,
    h15: Recovery,
  }[props.v.id]
  return <C {...props} />
}
