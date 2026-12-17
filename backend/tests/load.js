import { setup, close, payload } from './support.js'
import { createService } from '../src/service.js'
import { io } from 'socket.io-client'
import assert from 'node:assert/strict'
import { Enrollment } from '../src/models/index.js'
const service = createService(),
  count = 50,
  timings = {},
  sockets = []
try {
  await setup()
  await new Promise((r) => service.server.listen(0, '127.0.0.1', r))
  const root = 'http://127.0.0.1:' + service.server.address().port
  const started = performance.now()
  let changes = 0
  await Promise.all(
    Array.from({ length: count }, async (_, i) => {
      const track = i % 2 ? 'networking' : 'hardware',
        id = track[0] + '1'
      let cookie = ''
      async function run(label, url, data) {
        const start = performance.now()
        const r = await fetch(root + '/api/' + url, {
          method: data ? 'POST' : 'GET',
          headers: { cookie, 'content-type': 'application/json', 'X-Battle-Client': 'web' },
          body: JSON.stringify(data),
        })
        if (!r.ok) throw Error(url + ' ' + r.status + ' ' + (await r.text()))
        if (!cookie)
          cookie = r.headers
            .getSetCookie()
            .map((k) => k.split(';')[0])
            .join('; ')
        const out = await r.json()
        ;(timings[label] ??= []).push(performance.now() - start)
        return out
      }
      await run('register', 'auth/register', payload(i))
      const socket = io(root, {
        extraHeaders: { Cookie: cookie },
        transports: ['websocket'],
        forceNew: true,
      })
      sockets.push(socket)
      socket.on('update', () => changes++)
      await new Promise((ok, no) => {
        socket.once('connect', ok)
        socket.once('connect_error', no)
      })
      await run('enroll', 'competitions/' + track + '/enroll', {})
      const a = await run('start', 'levels/' + id + '/start', {})
      const g = a.progress.levels[0].games[0]
      const body = { attemptId: g._id, state: {}, rev: 0 }
      for (let j = 0; j < 4; j++) {
        body.state[j] = g.challenge.pictures[j]
        body.rev++
        await run('save', 'games/' + id + '/save-progress', body)
      }
      await run('submit', 'games/' + id + '/submit', body)
      await run('board', 'leaderboard/' + track)
    }),
  )
  const elapsed = performance.now() - started
  await new Promise((r) => setTimeout(r, 750))
  const saved = await Enrollment.countDocuments({ 'progress.levels.0.games.0.status': 'submitted' })
  assert.equal(saved, count)
  assert.ok(changes >= count)
  console.log({
    players: count,
    elapsedMs: Math.round(elapsed),
    saved,
    sockets: sockets.length,
    updates: changes,
  })
  for (const [name, times] of Object.entries(timings)) {
    times.sort((a, b) => a - b)
    console.log(
      name,
      'requests',
      times.length,
      'p50',
      Math.round(times[Math.floor(times.length / 2)]),
      'p95',
      Math.round(times[Math.ceil(0.95 * times.length) - 1]),
      'ms',
    )
  }
} finally {
  for (const s of sockets) s.disconnect()
  await service.stop()
  await close()
}
