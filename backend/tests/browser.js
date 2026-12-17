import express from 'express'
import { resolve } from 'node:path'
import { setup, close, payload, solve } from './support.js'
import { createService } from '../src/service.js'
import { Enrollment, User } from '../src/models/index.js'
import { game } from '../src/engine/competition/index.js'
const dist = resolve('frontend/dist')
const service = createService((api) => {
  const app = express()
  app.use('/api', (req, res, next) => {
    req.url = '/api' + req.url
    api(req, res, next)
  })
  app.use(express.static(dist))
  app.get('/{*splat}', (req, res) => res.sendFile(resolve(dist, 'index.html')))
  return app
})
export async function start() {
  await setup()
  await new Promise((resolve) => service.server.listen(5199, '127.0.0.1', resolve))
}
export async function stop() {
  await service.stop()
  await close()
}
export async function active(email) {
  const u = await User.findOne({ email })
  const a = await Enrollment.findOne({ studentId: u._id, current: true })
  const g = game(a)
  return { view: g.assignedChallenge.view, solution: solve(g.assignedChallenge), deadline: a.deadline }
}
export { payload }
