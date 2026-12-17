import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { Menu, X, LogOut, ArrowLeft } from 'lucide-react'
import { Brand } from './Public'
import { store, warn } from '../api'
import '../styles/panel.css'
export default function Panel({ links, title, children, admin = false }) {
  const [open, set] = useState(false),
    { user, logout } = store(),
    go = useNavigate()
  return (
    <div className="panel">
      <aside className={open ? 'show' : ''}>
        <Brand />
        <nav>
          {links.map(([path, label, I]) => (
            <NavLink key={path} onClick={() => set(false)} to={path}>
              <I size={18} />
              {label}
            </NavLink>
          ))}
          <button
            onClick={() =>
              logout()
                .then(() => go('/'))
                .catch(warn)
            }
          >
            <LogOut size={18} />
            Log out
          </button>
        </nav>
      </aside>
      <div className="workspace">
        <div className="row spread mb-6">
          <button aria-label="Menu" className="icon mobile" onClick={() => set(!open)}>
            {open ? <X /> : <Menu />}
          </button>
          <Link className="row link" to="/">
            <ArrowLeft size={16} /> Home
          </Link>
          <span className="row">
            {admin ? 'Admin • ' : ''}
            {user.fullName}
            <b className="number">{user.fullName[0]}</b>
          </span>
        </div>
        <h1 className="mb-6">{title}</h1>
        {children}
      </div>
    </div>
  )
}
