import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { ArrowRight, Menu, X, ChevronDown, Phone, MapPin, ExternalLink } from 'lucide-react'
import { store, warn } from '../api'
export function Brand() {
  const [logoFailed, setLogoFailed] = useState(false)
  return (
    <Link className="brand" to="/" aria-label="Prakshal Tech Battle home">
      {logoFailed ? (
        <span>
          Prakshal<small>Tech Battle</small>
        </span>
      ) : (
        <img
          src="https://prakshalgandhinagar.com/assets/images/logo.png"
          alt="Prakshal IT Academy"
          width="2382"
          height="448"
          style={{ width: 'clamp(128px, 42vw, 196px)', height: 'auto' }}
          onError={() => setLogoFailed(true)}
        />
      )}
    </Link>
  )
}
const links = [
  ['/', 'Home'],
  ['/competitions', 'Competitions'],
  ['/how-to-play', 'How to Play'],
  ['/leaderboard', 'Leaderboard'],
  ['/winners', 'Winners'],
]
export function Account() {
  const { user, logout } = store(),
    go = useNavigate()
  const admin = user?.role === 'admin'
  return user ? (
    <div className="row">
      <Link className="btn small" to={admin ? '/admin/dashboard' : '/dashboard'}>
        Dashboard
      </Link>
      <details className="account">
        <summary className="row">
          <b>{user.fullName[0]}</b>
          <span>{user.fullName.split(' ')[0]}</span>
          <ChevronDown size={15} />
        </summary>
        <div className="menu">
          <Link to={admin ? '/admin/settings' : '/student/profile'}>
            {admin ? 'Settings' : 'My profile'}
          </Link>
          <button
            onClick={() =>
              logout()
                .then(() => go('/'))
                .catch(warn)
            }
          >
            Log out
          </button>
        </div>
      </details>
    </div>
  ) : (
    <div className="row auth-links">
      <Link className="login" to="/login">
        Login
      </Link>
      <Link className="btn small" to="/register">
        Register Now <ArrowRight size={17} />
      </Link>
    </div>
  )
}
export default function Public() {
  const { site } = store(),
    { settings: s } = site
  const [open, set] = useState(false)
  const location = useLocation()
  useEffect(() => {
    const close = (event) => { if (event.key === 'Escape') set(false) }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [])
  useEffect(() => {
    set(false)
    document.querySelectorAll('.account').forEach((d) => (d.open = false))
  }, [location])
  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="topbar">
        <div className="wrap row spread">
          <Brand />
          <nav id="public-navigation" aria-label="Main navigation" className={open ? 'nav open' : 'nav'}>
            {links.map(([to, name]) => (
              <NavLink key={to} to={to}>
                {name}
              </NavLink>
            ))}
            <div className="mobile">
              <Account />
            </div>
          </nav>
          <div className="desktop">
            <Account />
          </div>
          <button aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} aria-controls="public-navigation" className="mobile icon" onClick={() => set(!open)}>
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <main id="main-content">
        <Outlet />
      </main>
      <footer>
        <div className="wrap">
          <div className="footgrid">
            <div>
              <Brand />
              <p>Practical hardware and networking competitions at Prakshal IT Academy, Gandhinagar.</p>
            </div>
            {[
              ['Quick links', ...links.slice(2), ['/about', 'About us']],
              [
                'Competitions',
                ['/competitions/networking', 'Network Warriors'],
                ['/competitions/hardware', 'Hardware Heroes'],
                ['/rules', 'Rules & regulations'],
                ['/verify-certificate', 'Verify certificate'],
              ],
            ].map(([heading, ...items]) => (
              <div key={heading}>
                <h4>{heading}</h4>
                {items.map(([path, label]) => (
                  <Link key={path} to={path}>
                    {label}
                  </Link>
                ))}
              </div>
            ))}
            <div>
              <h4>Contact</h4>
              <Link to="/contact">
                <MapPin size={16} />
                {s.address}
              </Link>
              <a href={'tel:' + s.phone}>
                <Phone size={16} />
                {s.phone}
              </a>
              {s.social && (
                <a href={s.social}>
                  Follow the academy <ExternalLink size={15} />
                </a>
              )}
              <Link to="/contact">Send an enquiry</Link>
            </div>
          </div>
          <div className="copyright row spread">
            <span>© {site.event.year} Prakshal IT Academy</span>
            <div className="row">
              <Link to="/privacy">Privacy Policy</Link>
              <Link to="/terms">Terms & Conditions</Link>
            </div>
          </div>
        </div>
      </footer>
    </>
  )
}
