import { meritRows } from '../engine/competition/merit.js'
import { Router } from 'express'
import { randomUUID } from 'node:crypto'
import mongoose from 'mongoose'
import { z } from 'zod'
import multer from 'multer'
import { v2 as cloudinary } from 'cloudinary'
import ExcelJS from 'exceljs'
import archiver from 'archiver'
import { env, prod } from '../config/database.js'
import * as db from '../models/index.js'
import { auth, role, safe } from '../middleware/session.js'
import { roll } from './auth.js'
import { stats } from './competition.js'
import { str, profile, ensure, email, paginate } from '../utils/http.js'
import { level, game, visible, playable } from '../engine/competition/index.js'
import { generateCertificates, publish, pdf } from '../services/certificates.js'
export const admin = Router()
admin.use(auth, role('admin'))
const image = z
  .string()
  .max(450000)
  .regex(/^(https:\/\/|data:image\/(png|jpeg|webp);base64,|$)/)
  .optional()
const flag = z.boolean(),
  num = z.number().int().min(1).max(100),
  category = z.enum(['hardware', 'networking'])
const question = z
  .object({
    prompt: str.max(600),
    category: str,
    difficulty: str,
    answer: str,
    options: z.array(str).min(2).max(8),
    image,
  })
  .refine(
    (d) => d.options.includes(d.answer) && new Set(d.options).size === d.options.length,
    'Provide distinct options including the answer',
  )
const event = z
  .object({
    name: str,
    year: z.number().int().min(2026).max(2100),
    registration: flag,
    participation: flag,
    capacity: z.number().int().min(0).max(50000),
    status: z.enum(['open', 'scheduled', 'closed', 'archived']),
    start: z.coerce.date(),
    end: z.coerce.date(),
  })
  .refine((d) => d.start < d.end, 'End must be after start')
const resources = {
  students: [db.User, z.object({ ...profile, email, rollNumber: roll, isActive: flag }), false],
  courses: [db.Course, z.object({ name: str }), true],
  batches: [db.Batch, z.object({ name: str }), true],
  competitions: [
    db.Competition,
    null, // Dedicated competition lifecycle routes below.
  ],
  events: [db.Event, event, true],
  levels: [db.Level, z.object({ name: str, minutes: num, pass: num, difficulty: str })],
  games: [
    db.Game,
    z.object({
      name: str,
      instructions: str.max(1200),
      enabled: flag,
      marks: num,
      image,
      variations: z.array(str.max(400)).max(30),
    }),
  ],
  questions: [db.Question, question, true],
  scenarios: [
    db.Scenario,
    z.object({ category, symptom: str, evidence: str.max(600), fault: str, repair: str, tool: str }),
    true,
  ],
  announcements: [db.Announcement, z.object({ title: str, message: str.max(1200) }), true],
  enquiries: [db.ContactEnquiry, z.object({ resolved: flag })],
  settings: [
    db.Settings,
    z.object({
      phone: str,
      email: z.union([email, z.literal('')]).optional(),
      address: str,
      social: z.union([z.url().startsWith('https://'), z.literal('')]).optional(),
    }),
  ],
  'audit-logs': [db.AuditLog],
  certificates: [db.Certificate],
}
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2000000, files: 1 },
}).single('file')
admin.post('/upload', upload, async (req, res) => {
  const buf = req.file?.buffer
  const mime =
    buf?.subarray(0, 8).toString('hex') === '89504e470d0a1a0a'
      ? 'png'
      : buf?.subarray(0, 3).toString('hex') === 'ffd8ff'
        ? 'jpeg'
        : buf?.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP'
          ? 'webp'
          : null
  ensure(mime && req.file.mimetype === 'image/' + mime, 'Upload a PNG, JPEG or WebP image')
  const uri = 'data:image/' + mime + ';base64,' + buf.toString('base64')
  if (!env.CLOUDINARY_CLOUD_NAME) {
    ensure(!prod && buf.length < 320000, 'Configure Cloudinary or use local images below 320 KB')
    return res.json({ url: uri })
  }
  cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
  })
  const uploaded = await cloudinary.uploader.upload(uri, { resource_type: 'image', folder: 'battle' })
  res.json({ url: uploaded.secure_url })
})
const meritQuery = z.object({ track: str.max(100), level: z.coerce.number().int().min(2).max(3) })
const frozen = e => Boolean(e.publishing || e.published || e.status === 'archived')
admin.get('/merit', async (req, res) => {
  const { track, level } = meritQuery.parse(req.query)
  const event = await db.activeEvent()
  const attempts = await db.Enrollment.find({
    eventId: event._id, competitionId: track, current: true,
    ['progress.levels.' + (level - 2) + '.status']: level === 2 ? { $in: ['qualified', 'failed'] } : 'qualified',
  }).select('studentId approvedLevel status result.isPublished progress.levels.number progress.levels.status progress.levels.score progress.levels.startedAt progress.levels.submittedAt')
    .populate('studentId', 'fullName rollNumber batch').lean()
  const rows = meritRows(attempts, level)
  const visibleRows = req.query.filter === 'selected' ? rows.filter(r => r.selected || r.started)
    : req.query.filter === 'pending' ? rows.filter(r => !r.selected && !r.started)
    : req.query.filter === 'rejected' ? rows.filter(r => r.previousStatus === 'failed') : rows
  const search = String(req.query.search || '').trim().toLowerCase()
  const matches = visibleRows.filter(r => [r.name, r.roll, r.batch].some(x => x?.toLowerCase().includes(search)))
  const page = Math.max(1, parseInt(req.query.page, 10) || 1)
  res.json({
    event: event.name, frozen: frozen(event), qualified: rows.length,
    selected: rows.filter(r => r.selected || r.started).length,
    total: matches.length, rows: matches.slice((page - 1) * 30, page * 30),
  })
})
admin.post('/merit/:id', async (req, res) => {
  const { track, level, selected } = meritQuery.extend({ selected: flag }).strict().parse(req.body)
  const event = await db.activeEvent()
  ensure(!frozen(event), 'Selections are closed for this event', 409)
  const id = z.string().regex(/^[a-f0-9]{24}$/i).parse(req.params.id)
  // Increment the document version so a concurrent start cannot use a revoked approval.
  const a = await db.Enrollment.findOneAndUpdate({
    _id: id, eventId: event._id, competitionId: track, current: true,
    'progress.levels': { $size: level - 1 },
    ['progress.levels.' + (level - 2) + '.number']: level - 1,
    'result.isPublished': { $ne: true },
    $or: [
      { status: 'qualified', ['progress.levels.' + (level - 2) + '.status']: 'qualified' },
      ...(level === 2 ? [{ status: 'eliminated', 'progress.levels.0.status': 'failed' }] : []),
    ],
    approvedLevel: selected ? { $ne: level } : level,
  }, {
    ...(selected ? { $set: { approvedLevel: level } } : { $unset: { approvedLevel: 1 } }),
    $inc: { __v: 1 },
  }).select('_id')
  ensure(a, 'Selection changed or level already started. Refresh the merit list.', 409)
  await db.audit(req.user, (selected ? 'Grant' : 'Revoke') + ' Level ' + level, a.id, track)
  req.changed()
  res.json({ ok: true })
})
admin.get('/dashboard', async (req, res) => res.json(await stats(await db.activeEvent())))
admin.get('/students/:id', async (req, res) => {
  const user = await db.User.findOne({ _id: req.params.id, role: 'student' })
  ensure(user, 'Student not found', 404)
  res.json({ ...safe(user), attempts: (await db.Enrollment.find({ studentId: user.id })).map(visible) })
})
// Student deletion is separate from generic resource deletion: it must remove dependent records.
admin.delete('/students/:id', async (req, res) => {
  const id = z.string().regex(/^[a-f0-9]{24}$/i).parse(req.params.id)
  async function removeStudent(session) {
    const options = { session }
    const student = await db.User.findOne({ _id: id, role: 'student' }, null, options)
    ensure(student, 'Student not found', 404)
    const filter = { studentId: student._id }
    const eventIds = await db.Enrollment.distinct('eventId', filter, options)
    ensure(
      !(await db.Event.exists({ _id: { $in: eventIds }, $or: [{ published: true }, { publishing: true }] }).session(session)),
      'This student has finalized or publishing results. Deactivate the account instead.',
      409,
    )
    // Guard against publication starting while an Atlas transaction is in progress.
    if (session && eventIds.length)
      await db.Event.updateMany({ _id: { $in: eventIds } }, { $inc: { __v: 1 } }, options)
    // Disable sign-in before cleanup (also protects standalone local development).
    await db.User.updateOne({ _id: student._id, role: 'student' }, { $set: { isActive: false }, $inc: { version: 1, __v: 1 } }, options)
    await db.Enrollment.deleteMany(filter, options)
    await db.Practice.deleteMany(filter, options)
    await db.Certificate.deleteMany(filter, options)
    await db.PasswordResetToken.deleteMany(filter, options)
    await db.AuditLog.deleteMany({ actor: student._id }, options)
    await db.User.deleteOne({ _id: student._id, role: 'student' }, options)
    await db.AuditLog.create([{ actor: req.user._id, action: 'DELETE students', target: id }], options)
  }
  try {
    await db.User.db.transaction(removeStudent)
  } catch (error) {
    // The local development database may be a standalone MongoDB instance.
    if (prod || error.code !== 20) throw error
    await removeStudent(null)
  }
  req.changed()
  res.json({ ok: true, id })
})
admin.post('/students/:id/retry', async (req, res) => {
  const event = await db.activeEvent()
  ensure(!event.published && !event.publishing, 'Results already finalized', 409)
  const reason = str.min(5).parse(req.body.reason)
  const a = await db.Enrollment.findOne({ studentId: req.params.id, eventId: event.id, current: true })
  ensure(a, 'No attempt to reset', 404)
  a.current = false
  a.retryReason = reason
  a.slot = undefined
  a.deadline = undefined
  await a.save()
  await db.audit(req.user, 'Authorized retry', a.id, reason)
  req.changed()
  res.json({ ok: true })
})
const competitionInfo = z.object({
  name: str.max(100), tagline: str.max(160), description: str.max(600),
})
const newCompetition = competitionInfo.extend({ template: category }).strict()
const getCompetition = async id => {
  const c = await db.Competition.findOne({ _id: id, archived: { $ne: true } })
  ensure(c, 'Competition not found', 404)
  return c
}
async function competitionChanged(req, res, action, id) {
  await db.audit(req.user, action, id)
  req.changed()
  res.json({ ok: true, id })
}
admin.post('/competitions', async (req, res) => {
  const b = newCompetition.parse(req.body)
  const id = 'battle-' + randomUUID()
  const levels = await db.Level.find({ competitionId: b.template }).sort('number').lean()
  ensure(levels.length === 3, 'Template must have three levels', 409)
  const games = await db.Game.find({ levelId: { $in: levels.map(l => l._id) } }).lean()
  ensure(levels.every(l => games.some(g => g.levelId === l._id && g.enabled)), 'Template has an empty level', 409)
  const levelIds = new Map(levels.map(l => [l._id, id + '-l' + l.number]))
  try {
    await db.Level.insertMany(levels.map(({ _id, name, number, minutes, pass, difficulty }) =>
      ({ _id: levelIds.get(_id), competitionId: id, name, number, minutes, pass, difficulty })))
    await db.Game.insertMany(games.map(({ _id, name, levelId, order, instructions, marks, enabled, image, variations }) =>
      ({ _id: id + '-' + _id, templateId: _id, name, levelId: levelIds.get(levelId), order, instructions, marks, enabled, image, variations })))
    await db.Competition.create({ _id: id, ...b, enabled: false })
  } catch (e) {
    await db.Game.deleteMany({ levelId: { $in: [...levelIds.values()] } })
    await db.Level.deleteMany({ competitionId: id })
    throw e
  }
  await competitionChanged(req, res, 'Create competition', id)
})
admin.patch('/competitions/:id', async (req, res) => {
  const c = await getCompetition(req.params.id)
  c.set(competitionInfo.strict().parse(req.body))
  await c.save()
  await competitionChanged(req, res, 'Update competition', c.id)
})
admin.post('/competitions/:id/:action', async (req, res) => {
  const c = await getCompetition(req.params.id)
  const action = z.enum(['start', 'stop']).parse(req.params.action)
  if (action === 'start') {
    const current = await db.activeEvent()
    if (!playable(current)) {
      // Create a fresh event instead of reopening the completed one.
      const b = z.object({ name: str.max(100), end: z.coerce.date() }).strict().parse(req.body)
      const now = new Date()
      ensure(b.end > now, 'Choose a future end date', 409)
      ensure(!current.publishing && (['closed', 'archived'].includes(current.status) || current.published || +current.end <= +now),
        'A scheduled event already exists. Manage it under Events.', 409)
      ensure(!(await db.Enrollment.exists({ current: true, status: 'playing' })), 'Finish active levels first', 409)
      async function activate(session) {
        const options = session ? { session } : {}
        const [next] = await db.Event.create([{ name: b.name, year: Number(new Intl.DateTimeFormat('en', {year:'numeric',timeZone:'Asia/Kolkata'}).format(now)),
          start: now, end: b.end, status: 'open', registration: true, capacity: 0, participation: false, published: false }], options)
        // In production this switch is atomic; no historical records are modified.
        const changed = await db.Settings.updateOne({ _id: 'site', eventId: current._id }, { $set: { eventId: next._id } }, options)
        ensure(changed.matchedCount === 1, 'Active event changed; refresh and try again', 409)
        await db.Competition.updateMany({ _id: { $ne: c.id } }, { $set: { enabled: false } }, options)
        const started = await db.Competition.updateOne({ _id: c.id, archived: { $ne: true } }, { $set: { enabled: true } }, options)
        ensure(started.matchedCount === 1, 'Competition has been deleted', 409)
      }
      if (prod) await mongoose.connection.transaction(activate)
      else await activate()
    } else {
      ensure(current.registration, 'Enable registration in Events first', 409)
      c.enabled = true
      await c.save()
    }
  } else {
    c.enabled = false
    await c.save()
  }
  await competitionChanged(req, res, action + ' competition', c.id)
})
admin.delete('/competitions/:id', async (req, res) => {
  const c = await getCompetition(req.params.id)
  ensure(!c.enabled || !playable(await db.activeEvent()), 'Stop this competition before deleting it', 409)
  ensure(!(await db.Enrollment.exists({ competitionId: c.id, status: 'playing' })), 'Finish active levels first', 409)
  // Logical removal keeps historic attempts, referenced challenges and certificates valid.
  c.enabled = false
  c.archived = true
  await c.save()
  await competitionChanged(req, res, 'Delete competition (archive)', c.id)
})
admin.post('/events/:id/:action', async (req, res) => {
  const e = await db.Event.findById(req.params.id)
  ensure(e, 'Event not found', 404)
  switch (req.params.action) {
    case 'activate':
      ensure(
        !(await db.Enrollment.exists({ current: true, status: 'playing' })),
        'Finish active levels first',
        409,
      )
      ensure(e.status !== 'archived', 'This event is archived')
      await db.Settings.updateOne({ _id: 'site' }, { eventId: e.id })
      break
    case 'publish':
      await publish(e)
      break
    case 'generate':
      await generateCertificates(e)
      break
    default:
      ensure(false, 'Action not found', 404)
  }
  await db.audit(req.user, req.params.action, e.id)
  req.changed()
  res.json({ ok: true })
})
admin.post('/certificates/:id/:action', async (req, res) => {
  const action = z.enum(['publish', 'revoke']).parse(req.params.action)
  const event = await db.activeEvent()
  const filter =
    req.params.id === 'all' ? { eventId: event.id, status: 'draft' } : { _id: req.params.id }
  await db.Certificate.updateMany(filter, { status: action === 'publish' ? 'published' : 'revoked' })
  await db.audit(req.user, action + ' certificate', req.params.id)
  req.changed()
  res.json({ ok: true })
})
admin.get('/certificates/export', async (req, res) => {
  const rows = await db.Certificate.find({ eventId: (await db.activeEvent()).id, status: 'published' })
  res.attachment('certificates.zip')
  const zip = archiver('zip')
  zip.on('error', () => res.destroy())
  zip.pipe(res)
  for (const row of rows) zip.append(await pdf(row), { name: row.certificateId + '.pdf' })
  await zip.finalize()
})
admin.post('/questions/import', upload, async (req, res) => {
  ensure(
    req.file?.originalname.endsWith('.xlsx') && req.file.buffer.readUInt16LE(0) === 0x4b50,
    'Select a question workbook',
  )
  const book = new ExcelJS.Workbook()
  try {
    await book.xlsx.load(req.file.buffer)
  } catch {
    ensure(false, 'Invalid workbook')
  }
  const sheet = book.worksheets[0]
  ensure(sheet && sheet.rowCount <= 1001, 'Maximum 1000 questions per import')
  const items = []
  sheet.eachRow((row, i) => {
    if (i === 1) return
    const [, prompt, category, difficulty, options, answer, image] = row.values
    items.push(
      question.parse({
        prompt,
        category,
        difficulty,
        options: String(options)
          .split('|')
          .map((x) => x.trim()),
        answer,
        image: image || '',
      }),
    )
  })
  ensure(items.length, 'No questions')
  await db.Question.bulkWrite(
    items.map((q) => ({
      updateOne: { filter: { prompt: q.prompt }, update: { $set: q }, upsert: true },
    })),
  )
  await db.audit(req.user, 'Import questions', String(items.length))
  res.json({ count: items.length })
})
async function entries(req, name) {
  const q = req.query,
    e = await db.activeEvent()
  let rows
  if (['monitoring', 'results', 'winners'].includes(name)) {
    const attempts = await db.Enrollment.find({ eventId: e._id, current: true })
      .populate('studentId', 'fullName rollNumber course batch')
      .lean()
    const awards = name === 'winners' ? await db.Certificate.find({
      eventId: e._id, competition: 'Hardware Heroes', status: 'published',
      $or: [{ rank: 1, title: 'Winner' }, { rank: 2, title: 'Runner-up' }],
    }).lean() : []
    const awardByEnrollment = new Map(awards.map(c => [String(c.enrollmentId), c]))
    rows = attempts
      .filter((a) => a.studentId && (name !== 'winners' || awardByEnrollment.has(String(a._id)) ||
        (a.result?.isWinner && (a.competitionId !== 'hardware' || !awards.length))))
      .map((a) => ({
        _id: a._id,
        fullName: a.studentId.fullName,
        rollNumber: a.studentId.rollNumber,
        competition: a.competitionId,
        level: level(a)?.number || 0,
        game: game(a)?.name || '—',
        score: a.progress.totalScore,
        status: a.status,
        deadline: a.deadline,
        online: req.online.has(String(a.studentId._id)),
        activity: a.updatedAt,
        submitted: !!a.completedAt,
        level1: a.result?.level1Score ?? a.progress.levels[0]?.score,
        level2: a.progress.levels[1]?.score,
        level3: a.progress.levels[2]?.score,
        totalTime: a.progress.totalTime,
        rank: awardByEnrollment.get(String(a._id))?.rank ?? a.result?.rank,
        ...(name === 'winners' && {
          award: awardByEnrollment.get(String(a._id))?.title || (a.result?.isWinner ? 'Winner' : '—'),
          certificateId: awardByEnrollment.get(String(a._id))?.certificateId,
        }),
        published: awardByEnrollment.has(String(a._id)) || a.result?.isPublished || false,
      }))
    if (name === 'winners') rows.sort((a,b) => a.competition.localeCompare(b.competition) || (a.rank ?? 999) - (b.rank ?? 999) || b.score - a.score)
  } else {
    const item = Object.hasOwn(resources, name) && resources[name]
    ensure(item, 'Unknown collection', 404)
    const model = item[0]
    rows = await model
      .find(name === 'students' ? { role: 'student' } : name === 'certificates' ? { eventId: e.id } : {})
      .sort('-createdAt')
      .lean()
    if (name === 'students') {
      const attempts = await db.Enrollment.find({ eventId: e._id, current: true })
        .select('studentId competitionId status')
        .lean()
      const byId = new Map(attempts.map((a) => [String(a.studentId), a]))
      rows = rows.map((u) => ({
        ...u,
        competition: byId.get(String(u._id))?.competitionId || '—',
        status: byId.get(String(u._id))?.status || 'waiting',
      }))
    }
  }
  return rows.filter((r) =>
    ['course', 'batch', 'competition', 'level', 'status', 'category', 'difficulty'].every(
      (k) => !q[k] || String(r[k]) === q[k],
    ),
  )
}
admin.get('/reports', async (req, res) => {
  const name = z
    .enum(['students', 'results', 'winners', 'questions', 'monitoring'])
    .parse(req.query.type || 'results')
  const rows = await entries(req, name)
  const columns =
    name === 'questions'
      ? ['prompt', 'category', 'difficulty', 'options', 'answer', 'image']
      : Object.keys(rows[0] || { fullName: 1, score: 1 }).filter(
          (k) => !['_id', '__v', 'version', 'profileImage'].includes(k),
        )
  const book = new ExcelJS.Workbook(),
    sheet = book.addWorksheet(name)
  sheet.columns = columns.map((key) => ({ header: key, key, width: key === 'prompt' ? 60 : 24 }))
  sheet.getRow(1).font = { bold: true, color: { argb: 'FF245C32' } }
  for (const row of rows)
    sheet.addRow({
      ...row,
      options: row.options?.join('|'),
      image: row.image?.startsWith('data:') ? '' : row.image,
    })
  res.attachment(name + '.xlsx')
  await book.xlsx.write(res)
  res.end()
})
admin.get('/:name', async (req, res) =>
  res.json(paginate(await entries(req, req.params.name), req.query)),
)
admin.use(['/:name/:id', '/:name'], async (req, res, next) => {
  const { name, id } = req.params
  const [model, schema, create] = Object.hasOwn(resources, name) ? resources[name] : []
  if (!schema || !['POST', 'PATCH', 'DELETE'].includes(req.method)) return next()
  const add = req.method === 'POST',
    remove = req.method === 'DELETE'
  ensure(add ? !id && create : !!id, 'Unsupported action', 405)
  const doc = add ? new model() : await model.findById(id)
  ensure(doc, 'Record not found', 404)
  if (name === 'students') ensure(doc.role === 'student', 'Students only', 403)
  if (remove) {
    ensure(create && name !== 'events', 'Deletion unavailable', 403)
    if (['questions', 'scenarios', 'courses', 'batches'].includes(name))
      ensure(
        (await model.countDocuments(name === 'scenarios' ? { category: doc.category } : {})) >
          (name === 'scenarios' ? 5 : 1),
        'Keep enough content for active games',
      )
    await doc.deleteOne()
  } else {
    const b = schema.parse(req.body)
    if (name === 'events') {
      ensure(!doc.publishing, 'Publication in progress', 409)
      if (b.status === 'closed' || b.status === 'archived') b.registration = false
      if (b.status === 'archived')
        ensure(
          !(await db.Enrollment.exists({ eventId: doc._id, current: true, status: 'playing' })),
          'An active level is still in progress',
          409,
        )
    }
    if (name === 'events' && doc.published)
      ensure(
        ['closed', 'archived'].includes(b.status) && !b.registration,
        'Published events stay closed',
      )
    if (name === 'students' && b.isActive !== doc.isActive) doc.version++
    Object.assign(doc, b)
    await doc.save()
  }
  await db.audit(req.user, req.method + ' ' + name, String(doc._id))
  req.changed()
  res.json({ ok: true, id: doc._id })
})
