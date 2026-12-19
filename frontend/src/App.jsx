import { lazy, Suspense, useEffect } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import toast from 'react-hot-toast'
import { store, socket } from './api'
import Public from './layouts/Public'
import { Loading } from './components/common/UI'
import Home from './pages/public/Home'
const Info = lazy(() => import('./pages/public/Info'))
const Auth = lazy(() => import('./pages/auth/Auth'))
const Student = lazy(() => import('./pages/student/Student'))
const Admin = lazy(() => import('./pages/admin/Admin'))
const Arena = lazy(() => import('./pages/student/Arena'))
function Protect({ role, children }) {
  const u = store((s) => s.user)
  return u?.role === role ? (
    children
  ) : (
    <Navigate replace to={role === 'admin' ? '/admin/login' : '/login'} />
  )
}
export default function App() {
  const { site, failed, user, init, update, connecting, connectAttempt } = store()
  const loc = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [loc.pathname])
  useEffect(() => {
    document.documentElement.classList.toggle('reduced', localStorage.motion === 'off')
    init()
    const reload = () => update().catch(() => {})
    const lost = () => toast('Offline • your timer keeps running', { id: 'network', duration: Infinity })
    const back = () => {
      toast.success('Back online', { id: 'network' })
      if (store.getState().failed) init()
      else reload()
    }
    socket.on('update', reload)
    socket.on('connect', reload)
    window.addEventListener('offline', lost)
    window.addEventListener('online', back)
    const interval = setInterval(reload, 60000)
    return () => {
      clearInterval(interval)
      socket.off('update', reload)
      socket.off('connect', reload)
      window.removeEventListener('offline', lost)
      window.removeEventListener('online', back)
    }
  }, [])
  if (failed)
    return (
      <div className="wrap section">
        <h1>Unable to reach the arena</h1>
        <p>The server did not respond after several attempts. Check your connection and retry.</p>
        <button className="btn" onClick={init}>
          Retry
        </button>
      </div>
    )
  if (!site || user === undefined || connecting)
    return connectAttempt > 1 ? (
      <div className="wrap section">
        <h1>Connecting to the arena</h1>
        <p>The server may be waking up. We're reconnecting automatically.</p>
        <Loading />
      </div>
    ) : <Loading />
  const student = (node) => <Protect role="student">{node}</Protect>
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route element={<Public />}>
          <Route index element={<Home />} />
          {[
            'competitions',
            'competitions/:id',
            'how-to-play',
            'rules',
            'leaderboard',
            'winners',
            'about',
            'contact',
            'privacy',
            'terms',
            'verify-certificate/:id?',
            '*',
          ].map((p) => (
            <Route path={p} key={p} element={<Info />} />
          ))}
          <Route path="choose-competition" element={student(<Info />)} />
        </Route>
        {['register', 'login', 'admin/login', 'forgot-password', 'reset-password'].map((p) => (
          <Route key={p} path={p} element={<Auth key={p} />} />
        ))}
        <Route path="dashboard" element={student(<Student />)} />
        <Route path="student/:section" element={student(<Student />)} />
        <Route path="arena" element={student(<Arena />)} />
        <Route
          path="admin/:section"
          element={
            <Protect role="admin">
              <Admin />
            </Protect>
          }
        />
      </Routes>
    </Suspense>
  )
}
