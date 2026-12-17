import { createServer } from 'node:http'
import { Server } from 'socket.io'
import { connect, env, origin, close } from './config/database.js'
import { seed } from './seeds/data.js'
import { createApp } from './app.js'
import { sweep } from './engine/competition/index.js'
import { identify } from './middleware/session.js'
import { Settings } from './models/index.js'
import cookieParser from 'cookie-parser'
await connect()
if (!(await Settings.exists({ _id: 'site' })) || env.NODE_ENV === 'development' || !env.NODE_ENV)
  await seed()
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
const server = createServer(createApp(changed, online))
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
server.listen(env.PORT || 5000, () => console.log('Battle server listening on ' + server.address().port))
async function shutdown() {
  clearInterval(sweepTimer)
  io.close()
  server.close()
  await close()
}
process.once('SIGTERM', shutdown)
process.once('SIGINT', shutdown)
