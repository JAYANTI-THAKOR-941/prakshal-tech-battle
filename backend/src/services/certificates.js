import { closeSelection } from '../engine/competition/result.js'
import PDFDocument from 'pdfkit'
import QRCode from 'qrcode'
import { randomUUID } from 'node:crypto'
import { origin } from '../config/database.js'
import { Enrollment, Certificate, Competition, Event } from '../models/index.js'
import { ranked } from '../engine/scoring/index.js'
import { ensure } from '../utils/http.js'
export const award = (track, rank) => {
  const field = track === 'networking' ? 'Network' : 'Hardware'
  return (
    ['', 'Ultimate ' + field + ' Champion', field + ' Expert', field + ' Star'][rank] ||
    'Competition Winner'
  )
}
export async function publish(event) {
  ensure(event.status === 'closed' && !event.published, 'Close the event before publishing results', 409)
  const lock = await Event.findOneAndUpdate(
    { _id: event.id, publishing: { $ne: true }, published: { $ne: true } },
    { $set: { publishing: true } },
  )
  ensure(lock, 'Publication already in progress', 409)
  try {
    ensure(
      !(await Enrollment.exists({ eventId: event.id, current: true, status: 'playing' })),
      'Wait for active levels to finish',
      409,
    )
    for (const c of await Competition.find()) {
      const attempts = await Enrollment.find({
        competitionId: c.id,
        eventId: event.id,
        current: true,
        $or: [{ result: { $exists: true } }, { status: 'qualified' }],
      })
        .sort({ 'progress.totalScore': -1, 'progress.totalTime': 1 })
        .populate('studentId', 'fullName')
      const rows = attempts.filter(row => row.studentId)
      const winners = ranked(
        rows.filter((r) => r.result?.isWinner).map((r) => ({ id: r.id, ...r.result.toObject() })),
      )
      const ranks = new Map(winners.map((r) => [r.id, r.rank]))
      for (const row of rows) {
        closeSelection(row)
        row.result.rank = ranks.get(row.id)
        row.result.isPublished = true
        row.result.displayName = row.studentId.fullName
        await row.save()
      }
    }
    await Event.updateOne({ _id: event.id }, { published: true })
  } finally {
    await Event.updateOne({ _id: event.id }, { publishing: false })
  }
}
export async function generateCertificates(event) {
  ensure(event.published, 'Publish verified results first', 409)
  const tracks = await Competition.find()
  for (const row of await Enrollment.find({
    eventId: event.id,
    current: true,
    'result.isPublished': true,
  })) {
    const r = row.result
    if (!r.isWinner && !event.participation) continue
    await Certificate.updateOne(
      { enrollmentId: row._id },
      {
        $setOnInsert: {
          certificateId: 'PTB-' + randomUUID(),
          studentId: row.studentId,
          eventId: event._id,
          fullName: r.displayName,
          competition: tracks.find((c) => c.id === row.competitionId).name,
          title: r.isWinner ? award(row.competitionId, r.rank) : 'Certificate of Participation',
          rank: r.rank,
          score: r.totalScore,
          date: row.completedAt,
          status: 'draft',
        },
      },
      { upsert: true },
    )
  }
}
export async function pdf(c) {
  const qr = await QRCode.toBuffer(origin + '/verify-certificate/' + c.certificateId, {
    margin: 1,
    width: 320,
  })
  const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 0 })
  const chunks = []
  const done = new Promise((resolve, reject) => {
    doc.on('data', (b) => chunks.push(b))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)
  })
  const { width: w, height: h } = doc.page
  const green = '#123d25',
    gold = '#AD812C'
  doc
    .rect(18, 18, w - 36, h - 36)
    .lineWidth(7)
    .stroke(green)
    .rect(29, 29, w - 58, h - 58)
    .lineWidth(1)
    .stroke(gold)
  const line = (text, y, size, color = green, font = 'Helvetica-Bold') => {
    doc.fillColor(color).font(font).fontSize(size)
    while (doc.widthOfString(text) > w - 100 && size > 8) doc.fontSize(--size)
    doc.text(text, 40, y, { width: w - 80, align: 'center' })
  }
  doc
    .save()
    .translate(w / 2 - 20, 50)
    .scale(0.9)
    .path('M22 0 L44 8 L40 34 L22 47 L4 34 L0 8 Z')
    .fill(green)
    .path('M25 5 L10 26 L21 26 L17 40 L35 17 L24 17 Z')
    .fill('#b5e768')
    .restore()
  line('PRAKSHAL IT ACADEMY   /   GANDHINAGAR', 106, 15)
  line(c.title, 151, 36, gold, 'Times-Bold')
  line('Presented to', 218, 15, green, 'Helvetica')
  line(c.fullName, 246, 42, green, 'Times-Italic')
  line('Prakshal Tech Battle   •   ' + c.competition, 325, 20)
  line(
    c.score +
      ' marks' +
      (c.rank ? '   /   Rank ' + c.rank : '') +
      '   /   ' +
      new Date(c.date).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' }),
    366,
    15,
  )
  doc.image(qr, 65, 411, { width: 100 })
  doc.moveTo(590, 475).lineTo(760, 475).stroke(gold)
  doc.font('Helvetica').fontSize(13).text('Authorized signature', 615, 487)
  line(c.certificateId, 531, 10)
  if (c.status !== 'published') line(c.status.toUpperCase(), 415, 19, gold)
  doc.end()
  return done
}
