import { createServer } from 'node:http'
import { Server } from 'socket.io'
import { origin } from './config/database.js'

import { createApp } from './app.js'
import { sweep } from './engine/competition/index.js'
import { identify } from './middleware/session.js'

import cookieParser from 'cookie-parser'
export function createService(web) {
  const online = new Map()
  let pending, monitor
  function changed(privateOnly = false) {
    monitor ??= setTimeout(() => {
      io.to('admin').emit('monitor')
      monitor = null
    }, 500)
    if (!privateOnly)
      pending ??= setTimeout(() => {
        io.emit('update')
        pending = null
      }, 500)
  }
  const api = createApp(changed, online)
  const server = createServer(web ? web(api) : api)
  const io = new Server(server, {
    cors: { origin, credentials: true },
    allowRequest: (req, cb) => cb(null, !req.headers.origin || req.headers.origin === origin),
  })
  io.engine.use(cookieParser())
  io.on('connection', async (socket) => {
    try {
      const { user } = await identify(socket.request.cookies.access)
      if (!user || !socket.connected) return
      if (user.role === 'admin') socket.join('admin')
      online.set(user.id, (online.get(user.id) || 0) + 1)
      changed(true)
      socket.on('disconnect', () => {
        const n = online.get(user.id) - 1
        if (n) online.set(user.id, n)
        else online.delete(user.id)
        changed(true)
      })
    } catch {
      socket.disconnect()
    }
  })
  const sweepTimer = setInterval(() => sweep(changed).catch((e) => console.error(e.message)), 1000)
  return {
    server,
    io,
    stop: async () => {
      clearInterval(sweepTimer)
      clearTimeout(pending)
      clearTimeout(monitor)
      await io.close()
    },
  }
}
