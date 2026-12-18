import { lazy, useState } from 'react'
import { Fields } from '../shared/Activities'
import { RJ45, Devices } from './level2/Wiring'
import Console from './level3/Console'
import Lab from './level3/Lab'
const ProtocolPorts = lazy(() => import('./level2/ProtocolPorts'))
const Missions = lazy(() => import('./level2/Missions'))
const Topology = lazy(() => import('./level2/Topology'))
export default function Network(props) {
  const { v, s, set } = props
  const [applied, apply] = useState(false)
  if (v.activity === 'protocol-ports') return <ProtocolPorts {...props} />
  if (v.activity) return <Missions {...props} />
  const Component = { n6: RJ45, n7: Topology, n8: Devices, n12: Console, n15: Lab }[v.id]
  if (Component) return <Component {...props} />
  const wifi = v.id === 'n14'
  const ready = v.fields.every((_, i) => s[i])
  const connected = wifi && v.fields.every((_, i) => s[i] === v.brief.split(' • ')[1].split(' / ')[i])
  const host = Number(s[0]?.slice(v.prefix?.length))
  const valid =
    !wifi &&
    s[0] === v.prefix + host &&
    host >= 10 &&
    host <= 254 &&
    Number.isInteger(host) &&
    s[1] === '255.255.255.0' &&
    s[2] === v.prefix + '1' &&
    s[3] === '1.1.1.1' &&
    s[4] === '8.8.8.8'
  return (
    <div className={'config ' + (wifi ? 'wifi' : '')}>
      <h4>{wifi ? 'Prakshal Air • Wireless setup' : 'Ethernet • IPv4 properties'}</h4>
      <div className="stack">
        <small>{wifi ? 'Virtual router settings' : 'Use the following IP address'}</small>
        <Fields
          v={v}
          s={s}
          set={(value) => {
            apply(false)
            set({ ...value, join: false })
          }}
        />
        <button
          disabled={!ready}
          className="btn small"
          onClick={() => {
            apply(true)
            if (wifi) set({ ...s, join: true })
          }}
        >
          {wifi ? 'Apply & connect tablet' : 'Check connectivity'}
        </button>
        {applied && (
          <p>
            {(wifi ? connected : valid)
              ? 'Connected • settings verified'
              : 'Connection failed • check your settings'}
          </p>
        )}
      </div>
    </div>
  )
}
