import { useState } from 'react'
import { Panel, Memory } from './level1/Bench'
import Assembly from './level2/Assembly'
import { Bios, Recovery } from './level3/Firmware'
import { Workspace, Drag, Drop, Fields, Picture } from '../shared/Activities'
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
  return (
    <div className="stack">
      {[0, 2, 4, 6, 8].map((i) => (
        <div className="drive row" key={i}>
          <Picture num={v.fields[i][0].includes('HDD') ? 3 : 4} />
          <Fields {...{ v, s, set }} indices={[i, i + 1]} />
        </div>
      ))}
    </div>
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
    h6: Panel,
    h7: Ram,
    h8: Storage,
    h10: Assembly,
    h11: Bios,
    h13: Fit,
    h15: Recovery,
  }[props.v.id]
  return <C {...props} />
}
