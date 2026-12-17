import { z } from 'zod'
export function ensure(condition, message, status = 400) {
  if (!condition) throw Object.assign(Error(message), { status })
}
export const str = z.string().trim().min(1).max(120)
export const email = z.email().max(254).toLowerCase()
export const mobile = z.string().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number')
export const profile = {
  fullName: str.min(2).regex(/^[\p{L}\p{M} .'-]+$/u, 'Use your name, without numbers or symbols'),
  mobile,
  course: str,
  batch: str,
}
export const password = z
  .string()
  .min(8)
  .max(72)
  .refine((x) => Buffer.byteLength(x) <= 72, 'Password too long')
export function paginate(rows, q) {
  const page = Math.max(1, parseInt(q.page) || 1),
    limit = Math.max(1, Math.min(200, parseInt(q.limit) || 50))
  const filtered = q.search
    ? rows.filter((r) =>
        JSON.stringify(Object.values(r)).toLowerCase().includes(String(q.search).toLowerCase()),
      )
    : rows
  if (q.sort)
    filtered.sort(
      (a, b) =>
        String(a[q.sort] ?? '').localeCompare(String(b[q.sort] ?? ''), 'en', { numeric: true }) *
        (q.desc === 'true' ? -1 : 1),
    )
  return { rows: filtered.slice((page - 1) * limit, page * limit), total: filtered.length, page }
}
export function errors(e, req, res, next) {
  if (res.headersSent) return next(e)
  if (e.name === 'ZodError')
    return res
      .status(422)
      .json({ error: e.issues.map((i) => i.path.join('.') + ' ' + i.message).join(', ') })
  if (e.code === 11000)
    return res
      .status(409)
      .json({ error: 'Already registered or in use • ' + Object.keys(e.keyPattern || {}).join(', ') })
  if (e.name === 'VersionError')
    return res.status(409).json({ error: 'Progress changed. Refresh and try again.' })
  if (['CastError', 'ValidationError', 'MulterError'].includes(e.name))
    return res.status(400).json({ error: 'Invalid identifier, field or upload' })
  if (!e.status) console.error(e.name, e.message)
  res
    .status(e.status || 500)
    .json({ error: e.status ? e.message : 'Something went wrong. Try again shortly.' })
}
