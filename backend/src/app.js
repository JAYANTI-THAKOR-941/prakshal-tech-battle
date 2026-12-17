import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { rateLimit } from 'express-rate-limit'
import mongoose from 'mongoose'
import { origin, prod } from './config/database.js'
import { ensure, errors } from './utils/http.js'
import { router as auth } from './routes/auth.js'
import { router } from './routes/competition.js'
import { admin } from './routes/admin.js'
export function createApp(changed = () => {}, online = new Map()) {
  const app = express()
  if (prod) app.set('trust proxy', 1)
  app.use(
    helmet(),
    cors({ origin, credentials: true }),
    express.json({ limit: '550kb' }),
    cookieParser(),
  )
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store')
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      ensure(!req.headers.origin || req.headers.origin === origin, 'Untrusted origin', 403)
      ensure(req.get('X-Battle-Client') === 'web', 'Missing CSRF header', 403)
    }
    req.changed = changed
    req.online = online
    next()
  })
  app.get('/api/health', (req, res) => {
    const ok = mongoose.connection.readyState === 1
    res.status(ok ? 200 : 503).json({ ok })
  })
  app.use(
    '/api',
    rateLimit({ windowMs: 60000, limit: 15000, standardHeaders: 'draft-7', legacyHeaders: false }),
    auth,
    router,
  )
  app.use('/api/admin', admin)
  app.use((req, res) => res.status(404).json({ error: 'Endpoint not found' }))
  app.use(errors)
  return app
}
