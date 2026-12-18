import { lazy, Suspense } from 'react'
import { Loading } from '../components/common/UI'
import { Identify, Patch, Sort, Tickets, Rapid } from './shared/Activities'
import './shared/games.css'
const NetworkFinal = lazy(() => import('./networking/level3/NetworkFinal'))
const LevelOne = lazy(() => import('./networking/LevelOne'))
const Network = lazy(() => import('./networking/Network'))
const Shortcuts = lazy(() => import('./hardware/level2/Shortcuts'))
const PCShop = lazy(() => import('./hardware/level2/PCShop'))
const IntelPC = lazy(() => import('./hardware/level2/IntelPC'))
const StudyPC = lazy(() => import('./hardware/level2/StudyPC'))
const DiskLab = lazy(() => import('./hardware/level2/DiskLab'))
const WindowsSettings = lazy(() => import('./hardware/level2/WindowsSettings'))
const ServiceLab = lazy(() => import('./hardware/level2/ServiceLab'))
const Support = lazy(() => import('./hardware/level3/Support'))
const Hardware = lazy(() => import('./hardware/Hardware'))
const shared = {
  n1: Identify, n2: Identify, n3: Patch, n4: Patch, n5: Rapid,
  n9: Sort, n10: Sort, n13: Tickets,
  h1: Identify, h3: Patch, h4: Sort, h9: Patch, h12: Tickets, h14: Tickets,
}

function componentFor(v) {
  if (v.activity === 'network-final') return NetworkFinal
  if (v.activity === 'it-support') return Support
  if (v.rig === 'pc-shop') return PCShop
  if (v.rig === 'intel-ddr5') return IntelPC
  if (v.id === 'h10' && v.build) return StudyPC
  if (v.activity === 'disk-management') return DiskLab
  if (v.activity === 'windows-settings') return WindowsSettings
  if (v.activity === 'windows-shortcuts') return Shortcuts
  // Old saved attempts can share the same game ID with a newer activity.
  if (['maintenance', 'windows-install', 'control-panel', 'device-manager'].includes(v.activity))
    return ServiceLab
  if (v.lab) return LevelOne
  if (v.id === 'h5' && v.fields) return Rapid
  return shared[v.id] || (v.id.startsWith('n') ? Network : Hardware)
}

export default function Game(props) {
  const { v } = props
  const Component = componentFor(v)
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
