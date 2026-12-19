import axios from 'axios'
import { io } from 'socket.io-client'
import { create } from 'zustand'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
export const base = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')
export const http = axios.create({
  baseURL: base,
  withCredentials: true,
  timeout: 18000,
})
// Safe reads do not need the CSRF header. Avoid unnecessary CORS preflights
// when Render is waking up; keep the header on every state-changing request.
http.interceptors.request.use((config) => {
  if (!['get', 'head', 'options'].includes((config.method || 'get').toLowerCase())) {
    config.headers.set('X-Battle-Client', 'web')
  }
  return config
})
export const socket = io(import.meta.env.VITE_SOCKET_URL || new URL(base, location.origin).origin, {
  withCredentials: true,
  autoConnect: false,
})
let refresh, initializing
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
    const error = Error(e.response?.data?.error || e.message)
    error.status = e.response?.status
    throw error
  },
)
export const warn = (e) => toast.error(e.message || String(e))
export const store = create((set, get) => ({
  user: undefined,
  site: null,
  failed: false,
  connecting: false,
  connectAttempt: 0,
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
    if (!site || typeof site !== 'object' || !site.event || !Number.isFinite(site.now)) {
      throw Error('Competition server is still starting')
    }
    site.clockOffset = site.now - Date.now()
    set({ site, tick: get().tick + 1 })
  },
  init: () => {
    if (initializing) return initializing
    set({ failed: false, connecting: true, connectAttempt: 1 })
    // Render Free can take a while to wake. Retry only safe startup reads,
    // never automatically retry submissions or other mutations.
    const delays = [0, 3000, 8000, 16000, 24000]
    initializing = (async () => {
      for (let i = 0; i < delays.length; i++) {
        set({ connectAttempt: i + 1 })
        if (delays[i]) await new Promise(resolve => setTimeout(resolve, delays[i]))
        const [auth, site] = await Promise.allSettled([http.get('/auth/me'), get().update()])
        if (auth.status === 'fulfilled' && site.status === 'fulfilled' &&
            (auth.value === null || (auth.value && typeof auth.value === 'object' && auth.value.role))) {
          get().setUser(auth.value)
          set({ failed: false })
          return
        }
        const rejected = [auth, site].filter(result => result.status === 'rejected')
        if (rejected.some(result => result.reason?.status >= 400 &&
          result.reason.status < 500 && ![408, 429].includes(result.reason.status))) break
      }
      set({ failed: true })
    })().finally(() => {
      initializing = null
      set({ connecting: false })
    })
    return initializing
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
