import { lazy, Suspense } from 'react'
import { Loading } from '../components/common/UI'
import { Identify, Patch, Sort, Fields, Tickets, Rapid } from './shared/Activities'
import './shared/games.css'
const LevelOne = lazy(() => import('./networking/LevelOne'))
const Network = lazy(() => import('./networking/Network'))
const ServiceLab = lazy(() => import('./hardware/level2/ServiceLab'))
const Hardware = lazy(() => import('./hardware/Hardware'))
export default function Game(props) {
  const { v } = props
  const Component = ['maintenance', 'windows-install', 'control-panel', 'device-manager'].includes(v.activity) ? ServiceLab : v.lab ? LevelOne :
    {
      n1: Identify,
      n2: Identify,
      n3: Patch,
      n4: Patch,
      n5: Rapid,
      n9: Sort,
      n10: Sort,
      n13: Tickets,
      h1: Identify,
      h5: v.fields ? Rapid : Hardware,
      h3: Patch,
      h4: Sort,
      h9: Patch,
      h12: Tickets,
      h14: Tickets,
    }[v.id] || (v.id.startsWith('n') ? Network : Hardware)
  return (
    <div className="game">
      {v.variation && <p className="mb-3">{v.variation}</p>}
      {v.brief && <div className="brief">{v.brief}</div>}
      <Suspense fallback={<Loading />}>
        <Component {...props} />
      </Suspense>
    </div>
  )
}
