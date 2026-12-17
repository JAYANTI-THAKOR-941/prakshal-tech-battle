import jwt from 'jsonwebtoken'
import { env, prod } from '../config/database.js'
import { User } from '../models/index.js'
import { ensure } from '../utils/http.js'
const options = {
  httpOnly: true,
  secure: prod,
  sameSite: prod && env.COOKIE_CROSS_SITE === 'true' ? 'none' : 'lax',
  path: '/',
}
export function setSession(res, u, remember = false) {
  const claims = { sub: u.id, v: u.version, remember }
  const access = jwt.sign(claims, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN || '8h' })
  const refresh = jwt.sign(claims, env.REFRESH_TOKEN_SECRET, { expiresIn: remember ? '30d' : '1d' })
  res.cookie('access', access, { ...options, ...(remember && { maxAge: 28800000 }) })
  res.cookie('refresh', refresh, { ...options, ...(remember && { maxAge: 2592000000 }) })
}
export function clear(res) {
  for (const name of ['access', 'refresh']) res.clearCookie(name, options)
}
export async function identify(token, refresh = false) {
  let data
  try {
    data = jwt.verify(token, refresh ? env.REFRESH_TOKEN_SECRET : env.JWT_SECRET, {
      algorithms: ['HS256'],
    })
  } catch {
    return {}
  }
  return {
    user: await User.findOne({ _id: data.sub, isActive: true, version: data.v }),
    remember: data.remember,
  }
}
export async function auth(req, res, next) {
  const { user } = await identify(req.cookies.access)
  ensure(user, 'Please sign in', 401)
  req.user = user
  next()
}
export const role = (type) => (req, res, next) => {
  ensure(req.user.role === type, 'Access denied', 403)
  next()
}
export function safe(u) {
  const { passwordHash, version, __v, ...info } = u.toObject()
  return info
}
