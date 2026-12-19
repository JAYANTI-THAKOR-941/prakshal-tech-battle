import { recordResult } from './result.js'
import { canEnter } from './merit.js'
import { Practice, Enrollment, activeEvent, Competition, Level, Game, Leaderboard, Certificate } from '../../models/index.js'
import { shortcutView } from '../validation/shortcuts.js'
import { generate } from '../validation/challenges.js'
import { grade, ranked, qualify } from '../scoring/index.js'
import { ensure } from '../../utils/http.js'
export const playable = (e) =>
  !e.published &&
  !e.publishing &&
  (e.status === 'open' || (e.status === 'scheduled' && Date.now() >= e.start)) &&
  Date.now() < e.end
export const current = (user, event) =>
  (user.practice ? Practice : Enrollment).findOne({ studentId: user._id, eventId: event._id, current: true })
export const level = (a) => a?.progress.levels.at(-1)
export const game = (a) => level(a)?.games.find((g) => g.status === 'playing')
export const visible = (a) => {
  if (!a) return null
  const obj = a.toObject()
  for (const l of obj.progress.levels)
    for (const g of l.games) {
      if (g.status === 'playing') {
        const { view, key } = g.assignedChallenge
        g.challenge = view.activity === 'windows-shortcuts' ? shortcutView(view, key) : view
      } else delete g.savedState
      delete g.assignedChallenge
      delete g.submittedAnswers
    }
  return { ...obj, serverTime: Date.now() }
}
export async function enroll(user, competitionId, restart = false) {
  const event = await activeEvent()
  ensure(
    user.practice || event.registration &&
      !event.published &&
      !event.publishing &&
      !['closed', 'archived'].includes(event.status),
    'Enrollment is closed',
    409,
  )
  ensure(await Competition.exists({ _id: competitionId, enabled: true, archived: { $ne: true } }), 'Competition unavailable')
  const Attempts = user.practice ? Practice : Enrollment
  if (restart && user.practice)
    await Practice.deleteOne({ studentId: user._id, eventId: event._id, current: true })
  const existing = await current(user, event)
  ensure(!existing?.isLocked, 'Competition locked for this event', 409)
  if (existing) {
    existing.competitionId = competitionId
    existing.selectedAt = new Date()
    return existing.save()
  }
  const last = await Attempts.findOne({ studentId: user._id, eventId: event._id }).sort(
    '-attemptNumber',
  )
  return Attempts.create({
    studentId: user._id,
    eventId: event._id,
    competitionId,
    current: true,
    status: 'ready',
    selectedAt: new Date(),
    isLocked: false,
    attemptNumber: (last?.attemptNumber || 0) + 1,
    progress: { levels: [], totalScore: 0, totalTime: 0 },
  })
}
export async function start(user, id, selection) {
  const practice = user.practice === true
  const freshPractice = selection !== undefined
  if (freshPractice) ensure(practice, 'Practice account required', 403)
  const event = await activeEvent()
  ensure(user.practice || playable(event), 'This event is not open', 409)
  let a = await current(user, event)
  if (!freshPractice)
    ensure(a && (['ready', 'qualified'].includes(a.status) ||
      (!practice && canEnter(a, 2))), 'No available level', 409)
  const l = await Level.findOne(freshPractice ? { _id: id } : {
    _id: id,
    competitionId: a.competitionId,
    number: a.progress.levels.length + 1,
  })
  ensure(l, 'Level locked', 403)
  if (!practice) ensure(canEnter(a, l.number), 'Awaiting admin selection', 403)
  ensure(await Competition.exists({ _id: l.competitionId, archived: { $ne: true }, ...(!practice && { enabled: true }) }), 'Competition unavailable', 403)
  const games = await Game.find({
    levelId: id,
    ...(!practice && { enabled: true }),
    ...(selection?.gameId && { _id: selection.gameId }),
  }).sort('order')
  ensure(
    games.length && (practice || games.reduce((s, g) => s + g.marks, 0) >= l.pass),
    'No available challenges for this selection',
  )
  const assigned = await Promise.all(
    games.map(async (g, i) => ({
      gameId: g._id,
      name: g.name,
      assignedChallenge: await generate(g),
      maximumScore: g.marks,
      score: 0,
      status: i ? 'waiting' : 'playing',
      savedState: {},
      rev: 0,
    })),
  )
  const now = new Date()
  assigned[0].startedAt = now
  // Replace only this account's practice workspace, after challenge generation succeeds.
  if (freshPractice) {
    if (!a) a = new Practice({ studentId: user._id, eventId: event._id, current: true, attemptNumber: 0 })
    a.set({
      competitionId: l.competitionId,
      selectedAt: now,
      startedAt: now,
      completedAt: undefined,
      result: undefined,
      slot: undefined,
      attemptNumber: (a.attemptNumber || 0) + 1,
      progress: { levels: [], totalScore: 0, totalTime: 0 },
    })
  }
  a.startedAt ||= now
  if (!practice) {
    // An explicitly selected Level 1 reject can continue, but their actual Level 1 score stays unchanged.
    if (a.status === 'eliminated') {
      a.result = undefined
      a.completedAt = undefined
    }
    a.approvedLevel = undefined
  }
  a.isLocked = true
  a.status = 'playing'
  a.deadline = practice ? undefined : new Date(+now + l.minutes * 60000)
  a.progress.levels.push({
    levelId: id,
    number: l.number,
    name: l.name,
    pass: l.pass,
    startedAt: now,
    deadline: a.deadline,
    status: 'playing',
    score: 0,
    games: assigned,
  })
  if (!user.practice && !a.slot && event.capacity) {
    const slots = new Set(await Enrollment.distinct('slot', { eventId: event._id, current: true }))
    const free = Array.from({ length: event.capacity }, (_, i) => i + 1).filter((i) => !slots.has(i))
    while (free.length) {
      a.slot = free.splice(Math.floor(Math.random() * free.length), 1)[0]
      try {
        return await a.save()
      } catch (e) {
        if (!e.keyPattern?.slot) throw e
      }
    }
    ensure(false, 'Event capacity reached', 409)
  }
  return a.save()
}
export function finish(a, timeout = false, early = false) {
  const l = level(a),
    g = game(a),
    at = timeout ? a.deadline : new Date()
  g.score = grade(g.assignedChallenge, g.savedState || {}, g.maximumScore)
  g.submittedAnswers = g.savedState
  g.submittedAt = at
  g.status = 'submitted'
  l.score += g.score
  a.progress.totalScore += g.score
  const next = l.games.find((x) => x.status === 'waiting')
  if (next && !timeout && !early) {
    next.status = 'playing'
    next.startedAt = at
    return
  }
  for (const t of l.games) if (t.status === 'waiting') t.status = 'skipped'
  l.submittedAt = at
  l.timedOut = timeout
  a.deadline = undefined
  a.progress.totalTime += Math.max(0, at - l.startedAt)
  const practice = a.constructor.modelName === 'Practice'
  const passed = qualify(l.score, l.pass)
  l.status = practice ? 'completed' : passed ? 'qualified' : 'failed'
  a.status = practice ? 'practice-complete' : passed ? (l.number === 3 ? 'winner' : 'qualified') : 'eliminated'
  if (a.status !== 'qualified') recordResult(a, at)
}
export async function expire(a) {
  if (a?.status === 'playing' && a.constructor.modelName !== 'Practice' && a.deadline != null && a.deadline <= new Date()) {
    finish(a, true)
    try {
      await a.save()
    } catch (e) {
      if (e.name === 'VersionError') return expire(await a.constructor.findById(a._id))
      throw e
    }
  }
  return a
}
export async function sweep(changed) {
  const due = await Enrollment.find({
    current: true,
    status: 'playing',
    deadline: { $lte: new Date() },
  }).limit(250)
  await Promise.allSettled(due.map((a) => expire(a)))
  if (due.length) changed()
}
export async function board(event, id, official = false) {
  // Published placement certificates are explicit awards, independent of passing a round.
  // Keep the participant's real scores and qualification status unchanged.
  if (official && id === 'hardware' && ['closed', 'archived'].includes(event.status)) {
    const awards = await Certificate.find({
      eventId: event._id, competition: 'Hardware Heroes', status: 'published',
      $or: [{ rank: 1, title: 'Winner' }, { rank: 2, title: 'Runner-up' }],
    }).sort('rank').lean()
    if (awards.length) {
      const attempts = await Enrollment.find({ _id: { $in: awards.map(c => c.enrollmentId) } })
        .select('progress status').lean()
      const byId = new Map(attempts.map(a => [String(a._id), a]))
      return awards.map(c => {
        const a = byId.get(String(c.enrollmentId))
        return { id: c.enrollmentId, name: c.fullName, competitionId: id,
          level: a?.progress.levels.length || 0, totalScore: c.score,
          totalTime: a?.progress.totalTime || 0, rank: c.rank, status: c.title, award: c.title }
      })
    }
  }
  if (official && !event.published) return []
  const rows = await Leaderboard(event._id, id)
  const entries = rows
    .filter((a) => official
      ? a.result?.isPublished && a.result.isWinner && (a.result.displayName || a.studentId?.fullName)
      : Boolean(a.studentId))
    .map((a) => ({
      id: a._id,
      name: official ? (a.result.displayName || a.studentId.fullName) : a.studentId.fullName,
      competitionId: id,
      level: a.progress.levels.length,
      totalScore: a.progress.totalScore,
      totalTime:
        a.progress.totalTime +
        (a.status === 'playing'
          ? Math.max(0, Math.min(Date.now(), +a.deadline) - level(a).startedAt)
          : 0),
      status: a.status,
      rank: a.result?.rank,
    }))
  return official
    ? entries.sort((a, b) => a.rank - b.rank)
    : ranked(entries.sort((a, b) => b.totalScore - a.totalScore || a.totalTime - b.totalTime))
}
