import { Router } from 'express'
import { z } from 'zod'
import bcrypt from 'bcrypt'
import crypto from 'node:crypto'
import nodemailer from 'nodemailer'
import { rateLimit } from 'express-rate-limit'
import { env, origin } from '../config/database.js'
import { User, Course, Batch, PasswordResetToken, activeEvent, audit } from '../models/index.js'
import { ensure, str, email, profile, password } from '../utils/http.js'
import { auth, role, safe, setSession, identify, clear } from '../middleware/session.js'
export const router = Router()
const guard = rateLimit({
  windowMs: 600000,
  limit: 120,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
})
const digest = (s) => crypto.createHash('sha256').update(s).digest('hex')
export const roll = z
  .string()
  .trim()
  .regex(/^[\w/-]{1,40}$/, 'Enter a valid roll number')
  .toUpperCase()
async function options(body) {
  ensure(
    (await Course.exists({ name: body.course })) && (await Batch.exists({ name: body.batch })),
    'Select a listed course and batch',
  )
}
router.post('/auth/register', guard, async (req, res) => {
  const b = z
    .object({
      ...profile,
      email,
      rollNumber: roll,
      password,
      confirmPassword: password,
      terms: z.literal(true),
    })
    .strict()
    .parse(req.body)
  ensure(b.password === b.confirmPassword, 'Passwords must match')
  ensure((await activeEvent()).registration, 'Registration closed', 409)
  ensure(b.rollNumber !== 'ADMIN', 'This roll number is reserved', 409)
  await options(b)
  const { password: plainPassword, confirmPassword, terms, ...student } = b
  const u = await User.create({
    ...student,
    passwordHash: await bcrypt.hash(plainPassword, 12),
    lastLogin: new Date(),
    termsAcceptedAt: new Date(),
  })
  setSession(res, u)
  res.status(201).json(safe(u))
  req.changed()
})
router.post(['/auth/login', '/admin/login'], guard, async (req, res) => {
  const { identifier, password, remember } = z
    .object({
      identifier: z.string().trim().min(1).max(254),
      password: z.string().max(100),
      remember: z.boolean().optional(),
    })
    .parse(req.body)
  const admin = req.path.startsWith('/admin')
  const u = await User.findOne({
    role: admin ? 'admin' : 'student',
    ...(identifier.includes('@')
      ? { email: identifier.toLowerCase() }
      : { rollNumber: identifier.toUpperCase() }),
  }).select('+passwordHash')
  ensure(
    u?.isActive && (await bcrypt.compare(password, u.passwordHash)),
    'Sign-in details are incorrect or account is disabled',
    401,
  )
  u.lastLogin = new Date()
  await u.save()
  if (admin) await audit(u, 'Administrator sign-in')
  setSession(res, u, remember)
  res.json(safe(u))
})
router.post('/auth/logout', async (req, res) => {
  const { user } = await identify(req.cookies.refresh, true)
  if (user) await User.updateOne({ _id: user.id }, { $inc: { version: 1 } })
  clear(res)
  res.json({ ok: true })
})
router.post('/auth/refresh', async (req, res) => {
  const { user, remember } = await identify(req.cookies.refresh, true)
  ensure(user, 'Session expired', 401)
  setSession(res, user, remember)
  res.json(safe(user))
})
router.get('/auth/me', async (req, res) => {
  const { user } = await identify(req.cookies.access)
  if (user) return res.json(safe(user))
  const v = await identify(req.cookies.refresh, true)
  if (v.user) setSession(res, v.user, v.remember)
  res.json(v.user ? safe(v.user) : null)
})
router.get('/students/profile', auth, role('student'), (req, res) => res.json(safe(req.user)))
router.patch('/students/profile', auth, role('student'), async (req, res) => {
  const body = z
    .object({ ...profile, profileImage: z.url().startsWith('https://').optional() })
    .strict()
    .parse(req.body)
  await options(body)
  Object.assign(req.user, body)
  await req.user.save()
  res.json(safe(req.user))
})
router.patch('/students/change-password', auth, async (req, res) => {
  const data = z.object({ currentPassword: str, password }).parse(req.body)
  const u = await User.findById(req.user.id).select('+passwordHash')
  ensure(await bcrypt.compare(data.currentPassword, u.passwordHash), 'Incorrect current password')
  u.passwordHash = await bcrypt.hash(data.password, 12)
  u.version++
  await u.save()
  setSession(res, u)
  res.json({ ok: true })
})
router.post('/auth/forgot-password', guard, async (req, res) => {
  const address = email.parse(req.body.email)
  ensure(
    env.PASSWORD_RESET_ENABLED === 'true' && env.SMTP_HOST,
    'Email reset is disabled. Contact the academy for help.',
    503,
  )
  const u = await User.findOne({ email: address, isActive: true, role: 'student' })
  if (u) {
    const token = crypto.randomBytes(32).toString('hex')
    await PasswordResetToken.deleteMany({ studentId: u.id })
    await PasswordResetToken.create({
      studentId: u.id,
      digest: digest(token),
      expiresAt: new Date(Date.now() + 900000),
    })
    const port = Number(env.SMTP_PORT || 587)
    const smtp = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    })
    smtp
      .sendMail({
        to: address,
        from: env.SMTP_USER,
        subject: 'Prakshal Tech Battle password reset',
        text: 'Reset your password within 15 minutes at ' + origin + '/reset-password#' + token,
      })
      .catch(() => console.error('Reset mail delivery failed'))
  }
  res.json({ ok: true })
})
router.post('/auth/reset-password', guard, async (req, res) => {
  const b = z.object({ token: str, password }).parse(req.body)
  const token = await PasswordResetToken.findOneAndDelete({
    digest: digest(b.token),
    expiresAt: { $gt: new Date() },
  })
  ensure(token, 'Invalid or expired reset link')
  await User.updateOne(
    { _id: token.studentId },
    { $set: { passwordHash: await bcrypt.hash(b.password, 12) }, $inc: { version: 1 } },
  )
  res.json({ ok: true })
})
