import { Router } from 'express'
import { z } from 'zod'
import * as db from '../models/index.js'
import { auth, role } from '../middleware/session.js'
import { ensure, str, email, paginate } from '../utils/http.js'
import * as engine from '../engine/competition/index.js'
import { generate } from '../engine/validation/challenges.js'
import { check } from '../engine/scoring/index.js'
import { pdf } from '../services/certificates.js'
import { rateLimit } from 'express-rate-limit'
export const router = Router()
const student = [auth, role('student')]
export async function stats(event) {
  const [registered, enrolled] = await Promise.all([
    db.User.countDocuments({ role: 'student', practice: { $ne: true } }),
    db.Enrollment.find({ eventId: event._id, current: true })
      .select('-progress.levels.games')
      .populate('studentId', '_id')
      .lean(),
  ])
  // A removed user can leave a legacy enrollment; it is not a current participant.
  const attempts = enrolled.filter(a => a.studentId)
  const count = (f) => attempts.filter(f).length
  const completed = count((a) => a.completedAt)
  return {
    registered,
    networking: count((a) => a.competitionId === 'networking'),
    hardware: count((a) => a.competitionId === 'hardware'),
    active: count((a) => a.status === 'playing'),
    waiting: count((a) => a.status === 'ready'),
    qualified: count((a) => a.progress.levels[0]?.status === 'qualified'),
    level2: count((a) => a.progress.levels[1]?.status === 'qualified'),
    winners: count((a) => a.status === 'winner'),
    eliminated: count((a) => a.status === 'eliminated'),
    average: Math.round(
      attempts.reduce((s, a) => s + a.progress.totalScore, 0) / (attempts.length || 1),
    ),
    completion: Math.round((completed * 100) / (attempts.length || 1)),
  }
}
router.get('/site', async (req, res) => {
  const event = await db.activeEvent()
  const [settings, courses, batches, competitions, levels, games, summary, announcements] =
    await Promise.all([
      db.Settings.findById('site'),
      db.Course.find().sort('name'),
      db.Batch.find().sort('name'),
      db.Competition.find().sort('-_id'),
      db.Level.find().sort('number'),
      db.Game.find({ enabled: true }).select('-variations').sort('order'),
      stats(event),
      db.Announcement.find().sort('-createdAt').limit(10),
    ])
  res.json({
    settings,
    courses,
    batches,
    competitions,
    levels,
    games,
    summary,
    announcements,
    event,
    open: engine.playable(event),
    now: Date.now(),
  })
})
router.get('/competitions', async (req, res) => res.json(await db.Competition.find()))
router.get('/events/active', async (req, res) => res.json(await db.activeEvent()))
for (const [path, model] of Object.entries({
  competitions: db.Competition,
  levels: db.Level,
  games: db.Game,
})) {
  router.get('/' + path + '/:id', async (req, res) => {
    const data = await model.findById(req.params.id).select('-variations')
    ensure(data, 'Not found', 404)
    res.json(data)
  })
}
router.post('/contact', rateLimit({ windowMs: 600000, limit: 15 }), async (req, res) => {
  const body = z.object({ name: str, email, message: str.max(1200) }).parse(req.body)
  await db.ContactEnquiry.create({ ...body, resolved: false })
  res.status(201).json({ ok: true })
})
router.get(['/leaderboard/:id', '/winners/:id'], async (req, res) => {
  const event = req.query.event
    ? await db.Event.findById(str.parse(req.query.event))
    : await db.activeEvent()
  ensure(event, 'No event', 404)
  res.json(
    paginate(await engine.board(event, req.params.id, req.path.startsWith('/winners')), { ...req.query, sort: undefined }),
  )
})
router.get('/previews/:id', async (req, res) => {
  const g = await db.Game.findOne({ _id: req.params.id, enabled: true })
  ensure(g && ['n4', 'n5', 'n6', 'n7', 'n8', 'n11', 'h10', 'h11', 'h12'].includes(g.templateId || g.id), 'Preview unavailable', 404)
  res.json((await generate(g)).view)
})
router.get('/certificates/verify/:id', async (req, res) => {
  const c = await db.Certificate.findOne({ certificateId: req.params.id, status: 'published' }).select(
    'fullName title certificateId date competition score rank -_id',
  )
  ensure(c, 'Certificate unavailable or revoked', 404)
  res.json(c)
})
// Certificates are retained for admin use; legacy student clients receive no records.
router.get(['/students/certificates', '/certificates'], ...student, (req, res) => res.json([]))
router.get('/certificates/:id/download', auth, role('admin'), async (req, res) => {
  const c = await db.Certificate.findOne({ certificateId: req.params.id })
  ensure(c, 'Certificate unavailable', 404)
  res.type('pdf')
  if (req.query.download !== '1')
    res.set('Content-Disposition', 'inline; filename="' + c.certificateId + '.pdf"')
  else res.attachment(c.certificateId + '.pdf')
  res.send(await pdf(c))
})
router.get('/students/results', ...student, async (req, res) => {
  const Attempts = req.user.practice ? db.Practice : db.Enrollment
  const attempts = await Attempts.find({ studentId: req.user.id })
    .sort('-createdAt')
    .populate('eventId', 'year name')
  res.json(attempts.map(engine.visible))
})
router.post('/students/visibility', ...student, async (req, res) => {
  await db.audit(req.user, 'Arena tab hidden')
  res.json({ ok: true })
})
router.post('/practice/:id/restart', ...student, async (req, res) => {
  ensure(req.user.practice === true, 'Practice account required', 403)
  res.json(engine.visible(await engine.enroll(req.user, req.params.id, true)))
})
router.post('/practice/levels/:id/start', ...student, async (req, res) => {
  ensure(req.user.practice === true, 'Practice account required', 403)
  const selection = z.object({ gameId: str.optional() }).strict().parse(req.body || {})
  res.json(engine.visible(await engine.start(req.user, req.params.id, selection)))
})
router.post('/competitions/:id/enroll', ...student, async (req, res) => {
  res.json(engine.visible(await engine.enroll(req.user, req.params.id)))
  req.changed()
})
router.patch('/enrollments/current', ...student, async (req, res) => {
  res.json(engine.visible(await engine.enroll(req.user, str.parse(req.body.competitionId))))
  req.changed()
})
router.post('/levels/:id/start', ...student, async (req, res) => {
  res.json(engine.visible(await engine.start(req.user, req.params.id)))
  req.changed()
})
const getAttempt = async (req) => engine.expire(await engine.current(req.user, await db.activeEvent()))
router.get(
  ['/students/dashboard', '/students/progress', '/enrollments/current', '/attempts/current'],
  ...student,
  async (req, res) => {
    const a = await getAttempt(req)
    const data = engine.visible(a)
    if (!req.user.practice && data?.isLocked)
      data.liveRank = (await engine.board(await db.activeEvent(), a.competitionId)).find(
        (r) => String(r.id) === a.id,
      )?.rank
    res.json(data)
  },
)
router.get('/levels/:id/result', ...student, async (req, res) => {
  const l = engine
    .visible(await getAttempt(req))
    ?.progress.levels.find((l) => l.levelId === req.params.id)
  ensure(l, 'Level unavailable', 404)
  res.json(l)
})
function validWorkspace(value, depth = 0) {
  if (depth > 10) return false
  if (value == null || typeof value !== 'object') return true
  return Object.entries(value).every(
    ([key, child]) =>
      /^[a-zA-Z0-9_-]{1,64}$/.test(key) &&
      !['__proto__', 'constructor', 'prototype'].includes(key) &&
      validWorkspace(child, depth + 1),
  )
}
const stateSchema = z
  .record(z.string(), z.unknown())
  .refine((x) => validWorkspace(x) && JSON.stringify(x).length < 32000, 'Invalid workspace')
// The public demo checks component choices without creating a competition attempt.
router.post('/previews/h10/inspect', async (req, res) => {
  const state = stateSchema.parse(req.body)
  const game = await db.Game.findOne({ _id: 'h10', enabled: true })
  ensure(game, 'Preview unavailable', 404)
  const challenge = await generate(game)
  const result = check(challenge, state)
  res.json({ review: challenge.view.build.map((_, i) => result[i * 4]) })
})
router.post(['/games/:id/:action', '/levels/:id/submit'], ...student, async (req, res) => {
  const { id, action } = req.params
  const early = !action
  const a = await getAttempt(req)
  ensure(a, 'Choose a competition', 409)
  const g = engine.game(a)
  if (action === 'start') {
    ensure(g?.gameId === id, 'Game locked', 403)
    return res.json(engine.visible(a))
  }
  ensure(early || ['save-progress', 'submit', 'test'].includes(action), 'Unknown action', 404)
  const b = z
    .object({ attemptId: str, rev: z.number().int().nonnegative().max(1000000), state: stateSchema })
    .parse(req.body)
  if (
    a.progress.levels.some((l) =>
      l.games.some(
        (x) =>
          x.id === b.attemptId &&
          x.status === 'submitted' &&
          (early ? l.levelId === id : x.gameId === id),
      ),
    )
  )
    return res.json(engine.visible(a))
  ensure(
    g && g.id === b.attemptId && (early ? engine.level(a).levelId === id : g.gameId === id),
    'Game locked or expired',
    409,
  )
  ensure(
    b.rev >= g.rev &&
      (b.rev > g.rev ||
        JSON.stringify(b.state) === JSON.stringify(g.savedState ?? {}) ||
        action === 'test'),
    'Newer progress exists on the server',
    409,
  )
  if (action === 'test') {
    const { view, key } = g.assignedChallenge
    const id = view.id // Template challenge ID; authorization above uses the actual game ID.
    if (view.activity === 'it-support' && ['h14','h15'].includes(id)) {
      const result = check(g.assignedChallenge,b.state)
      return res.json({review:view.jobs.map((_,i)=>result[id==='h15'?4*i:i]),ok:result.every(Boolean)})
    }
    ensure(!view.activity && !(id === 'h5' && view.fields), 'Test unavailable', 403)
    ensure(
      ['n6', 'n8', 'n14', 'n15', 'h10', 'h15', 'h5', 'h14', 'n13'].includes(id),
      'Test unavailable',
      403,
    )
    const result = check(g.assignedChallenge, b.state)
    const tickets = view.tickets?.map((_, i) => {
      const size = view.fields.length / view.tickets.length
      return Array.from({ length: size }, (_, j) => i * size + j).every((k) => b.state[k] === key[k])
    })
    return res.json({
      tickets,
      ok: result.every(Boolean),
      ...(id === 'h10' && view.build && b.state.inspect === true && {
        review: view.build.map((_, i) => result[i * 4]),
      }),
      ...(id === 'n6' && { leds: result.slice(0, 16) }),
    })
  }
  g.savedState = b.state
  g.rev = b.rev
  if (action !== 'save-progress') engine.finish(a, false, early)
  try {
    await a.save()
  } catch (e) {
    if (e.name !== 'VersionError') throw e
    const fresh = await getAttempt(req)
    if (
      !fresh?.progress.levels.some((l) =>
        l.games.some((x) => x.id === b.attemptId && x.status === 'submitted'),
      )
    )
      throw e
    return res.json(engine.visible(fresh))
  }
  res.json(action === 'save-progress' ? { ok: true, rev: g.rev } : engine.visible(a))
  req.changed(action === 'save-progress')
})
