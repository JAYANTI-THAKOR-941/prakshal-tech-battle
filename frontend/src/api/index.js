import axios from 'axios'
import { io } from 'socket.io-client'
import { create } from 'zustand'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
export const base = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')
export const http = axios.create({
  baseURL: base,
  withCredentials: true,
  headers: { 'X-Battle-Client': 'web' },
  timeout: 18000,
})
export const socket = io(import.meta.env.VITE_SOCKET_URL || new URL(base, location.origin).origin, {
  withCredentials: true,
  autoConnect: false,
})
let refresh
http.interceptors.response.use(
  (r) => r.data,
  async (e) => {
    const cfg = e.config
    if (e.response?.status === 401 && cfg && !cfg.retry && !/login|auth\//.test(cfg.url)) {
      cfg.retry = true
      try {
        refresh ??= http.post('/auth/refresh').finally(() => (refresh = null))
        await refresh
        return http(cfg)
      } catch {
        store.getState().setUser(null)
      }
    }
    throw Error(e.response?.data?.error || e.message)
  },
)
export const warn = (e) => toast.error(e.message || String(e))
export const store = create((set, get) => ({
  user: undefined,
  site: null,
  failed: false,
  tick: 0,
  setUser: (user) => {
    set({ user })
    socket.disconnect().connect()
  },
  logout: async () => {
    await http.post('/auth/logout')
    get().setUser(null)
  },
  update: async () => {
    const site = await http.get('/site')
    site.clockOffset = site.now - Date.now()
    set({ site, tick: get().tick + 1 })
  },
  init: async () => {
    try {
      const [user] = await Promise.all([http.get('/auth/me'), get().update()])
      get().setUser(user)
      set({ failed: false })
    } catch {
      set({ failed: true })
    }
  },
}))
export function useData(path, live = false) {
  const [state, set] = useState({}),
    [version, bump] = useState(0)
  const tick = store((s) => (live ? s.tick : 0))
  useEffect(() => {
    let valid = true
    if (path)
      http
        .get(path)
        .then((data) => {
          if (valid) set({ path, data })
        })
        .catch((e) => {
          if (valid) set({ path, error: e.message })
        })
    return () => (valid = false)
  }, [path, version, tick])
  return [
    state.path === path ? state.data : undefined,
    () => bump((n) => n + 1),
    state.path === path ? state.error : null,
  ]
}
export const date = (v, time = true) =>
  new Date(v).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(time && { hour: 'numeric', minute: '2-digit', hour12: true }),
  })
export const duration = (ms) =>
  ms === Infinity ? 'Untimed' : [Math.floor(ms / 60000), Math.floor((ms / 1000) % 60)]
    .map((v) => String(Math.max(0, v)).padStart(2, '0'))
    .join(':')
export function useNow() {
  const [time, set] = useState(Date.now)
  useEffect(() => {
    const id = setInterval(() => set(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])
  return time
}
