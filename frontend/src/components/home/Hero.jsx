import { CalendarDays, ArrowRight, Play, Box, Image } from 'lucide-react'
import { Link } from 'react-router-dom'
import { store, useNow, date } from '../../api'
import { useRef, lazy, Suspense, useState } from 'react'
import { webgl } from '../../utils/webgl'
import toast from 'react-hot-toast'
const Showcase = lazy(() => import('../../simulations/Showcase'))
export function Art() {
  const surface = useRef()
  const [orbit, setOrbit] = useState(false)
  const render = (
    <img
      src="https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1400&q=85"
      fetchPriority="high"
      style={{width:"100%",height:"100%",objectFit:"cover",borderRadius:24}}
      onError={e=>{e.currentTarget.onerror=null;e.currentTarget.src="/images/branding/battle.webp"}}
      alt="Close-up of electronic circuit board and computer hardware components"
    />
  )
  function move(e) {
    if (
      orbit ||
      document.documentElement.classList.contains('reduced') ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      return
    const b = surface.current.getBoundingClientRect()
    surface.current.style.setProperty('--rx', ((e.clientX - b.left) / b.width - 0.5) * 12 + 'deg')
    surface.current.style.setProperty('--ry', (0.5 - (e.clientY - b.top) / b.height) * 10 + 'deg')
  }
  return (
    <div
      className="art"
      ref={surface}
      onPointerMove={move}
      onPointerLeave={() => surface.current.removeAttribute('style')}
    >
      <svg className="traces" viewBox="0 0 800 580" fill="none" aria-hidden="true">
        {[
          'M10 172H100L180 252H285',
          'M0 195H90L175 280H290',
          'M800 75H695L630 140H550',
          'M800 97H700L620 177H500',
          'M800 360H706L646 300H500',
          'M800 390H710L640 460H480',
          'M80 520H180L270 430H315',
          'M150 570H193L260 503H380',
        ].map((d, i) => (
          <g key={i}>
            <path d={d} />
            <path d={d} className="pulse" style={{ animationDelay: -i * 0.6 + 's' }} />
          </g>
        ))}
        {[
          [10, 172],
          [100, 172],
          [90, 195],
          [695, 75],
          [706, 360],
          [710, 390],
          [180, 520],
          [80, 520],
          [193, 570],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="5" />
        ))}
      </svg>
      {orbit ? (
        <div className="orbit">
          <Suspense fallback={render}>
            <Showcase />
          </Suspense>
        </div>
      ) : (
        <div className="model">{render}</div>
      )}
      <button
        className="icon inspectModel"
        aria-label={orbit ? 'Show illustration' : 'Explore in 3D'}
        title={orbit ? 'Show illustration' : 'Explore in 3D'}
        onClick={() => {
          if (!orbit && !webgl()) return toast('Lightweight view is active on this device')
          setOrbit(!orbit)
        }}
      >
        {orbit ? <Image /> : <Box />}
      </button>
      <i className="plus p1">+</i>
      <i className="plus p2">+</i>
      <i className="plus p3">+</i>
    </div>
  )
}
export function Countdown() {
  const { event: e, open, clockOffset } = store((s) => s.site)
  const now = useNow() + (clockOffset || 0),
    end = open ? e.end : e.start
  const left = Math.max(0, Math.ceil((new Date(end) - now) / 1000))
  const active = open || (e.status === 'scheduled' && left > 0)
  return (
    <div className="counter">
      <div className="row calendar">
        <span className="dateicon">
          <CalendarDays size={27} />
        </span>
        <div>
          <h3>
            {open ? 'Competition ends in' : active ? 'Competition starts in' : 'Competition closed'}
          </h3>
          <p>{date(active ? end : e.end)} IST</p>
        </div>
      </div>
      <div className="ticks">
        {[
          Math.floor(left / 86400),
          Math.floor(left / 3600) % 24,
          Math.floor(left / 60) % 60,
          left % 60,
        ].map((n, i) => (
          <div key={i}>
            <b>{String(active ? n : 0).padStart(2, '0')}</b>
            <small>{['Days', 'Hours', 'Minutes', 'Seconds'][i]}</small>
          </div>
        ))}
      </div>
      <div className="status">
        <span className={'pill ' + (!e.registration ? 'muted' : '')}>
          <i />
          {e.registration ? 'Registration Open' : 'Registration Closed'}
        </span>
      </div>
    </div>
  )
}
export default function Hero() {
  const { site, user } = store()
  return (
    <section className="hero">
      <div className="wrap">
        <div className="heroMain">
          <div className="copy">
            <div className="eyebrow intro">
              <span />
              Prakshal IT Academy Presents
            </div>
            <h1>
              Prakshal
              <br />
              <span>Tech Battle</span> <em>{site.event.year}</em>
            </h1>
            <h2>Learn. Play. Compete. Conquer.</h2>
            <p>
              Put your technical skills to the test through interactive hardware challenges, networking
              simulations and exciting real-world problem solving.
            </p>
            <div className="hero-facts" aria-label="Competition format">
              <span><b>02</b> Competition tracks</span>
              <span><b>03</b> Progressive levels</span>
              <span><b>30</b> Practical challenges</span>
            </div>
            <div className="actions row">
              <Link
                className="btn"
                to={user ? (user.role === 'admin' ? '/admin/dashboard' : '/dashboard') : '/register'}
              >
                <Play fill="currentColor" size={18} />
                {user ? 'My Dashboard' : site.event.registration ? 'Register & Play' : 'View Registration'}
              </Link>
              <Link className="btn outline" to="/competitions">
                Explore Competitions <ArrowRight size={19} />
              </Link>
            </div>
          </div>
          <Art />
        </div>
        <Countdown />
      </div>
    </section>
  )
}
