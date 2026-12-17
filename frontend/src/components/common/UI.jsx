import { useEffect, useRef } from 'react'
import { Maximize, Minimize, X } from 'lucide-react'
import { useState } from 'react'
import { warn } from '../../api'
export function Loading() {
  return (
    <div className="wrap py-10" aria-busy="true">
      <div className="skeleton" />
      <div className="skeleton short" />
    </div>
  )
}
export function Empty({ children }) {
  return <div className="empty">{children}</div>
}
export function Head({ label, title, children }) {
  return (
    <div className="head">
      <span className="eyebrow">{label}</span>
      <h1>{title}</h1>
      {children && <p>{children}</p>}
    </div>
  )
}
export function Modal({ title, close, children, wide }) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current.showModal()
    document.body.style.overflow = 'hidden'
    return () => (document.body.style.overflow = '')
  }, [])
  return (
    <dialog className={wide ? 'wide' : ''} ref={ref} onCancel={close}>
      <div className="row spread mb-4">
        <h3>{title}</h3>
        <button aria-label="Close" className="icon" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  )
}
export function Fullscreen() {
  const [full, set] = useState(!!document.fullscreenElement)
  useEffect(() => {
    const handler = () => set(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', handler)
    return () => document.removeEventListener('fullscreenchange', handler)
  }, [])
  return document.fullscreenEnabled ? (
    <button
      className="icon"
      aria-label="Toggle fullscreen"
      onClick={() =>
        (full ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(warn)
      }
    >
      {full ? <Minimize /> : <Maximize />}
    </button>
  ) : null
}
