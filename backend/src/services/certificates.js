import { closeSelection } from '../engine/competition/result.js'
import PDFDocument from 'pdfkit'
import QRCode from 'qrcode'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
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
// The official Prakshal logo is bundled with the backend so PDFs do not rely on a remote download.
const prakshalLogo = readFileSync(new URL('../assets/prakshal-logo.png', import.meta.url))

function placementPdf(c, qr) {
  const winner = c.rank === 1
  const green = '#21683B', forest = '#174A2B', lime = '#A2D42A'
  const ink = '#17382A', muted = '#546B5B', pale = '#F1F7EC'
  const accent = winner ? '#B78A38' : '#81918B'
  const awardInk = winner ? '#76541D' : '#42574E'
  const awardFill = winner ? '#FBF2DB' : '#EAF0ED'
  const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 0 })
  const chunks = []
  const done = new Promise((resolve, reject) => {
    doc.on('data', b => chunks.push(b))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)
  })
  const { width: w, height: h } = doc.page
  const mid = w / 2
  const center = (value, y, size, font = 'Helvetica', color = ink, width = w - 120) => {
    value = String(value ?? '')
    doc.font(font).fontSize(size).fillColor(color)
    while (doc.widthOfString(value) > width && size > 10) doc.fontSize(--size)
    doc.text(value, mid - doc.widthOfString(value) / 2, y, { lineBreak: false })
  }
  const line = (x1, y, x2, color, weight = 1) =>
    doc.moveTo(x1, y).lineTo(x2, y).lineWidth(weight).stroke(color)

  // White, print-friendly stock with Prakshal's forest-green and lime accents.
  doc.rect(0, 0, w, h).fill('#FFFFFF')
  doc.rect(13, 13, w - 26, h - 26).lineWidth(2.5).stroke(forest)
  doc.rect(23, 23, w - 46, h - 46).lineWidth(0.7).stroke('#89B453')
  for (const [x,y,sx,sy] of [[24,24,1,1],[w-24,h-24,-1,-1]]) {
    doc.save().translate(x,y).scale(sx === -1 ? sx * 0.63 : sx, sy === -1 ? sy * 0.63 : sy)
    doc.path('M0 0 L174 0 L0 174 Z').fill(pale)
    doc.path('M0 0 L136 0 L0 136 Z').fill(forest)
    doc.path('M0 0 L105 0 L0 105 Z').fill(green)
    doc.path('M0 0 L78 0 L0 78 Z').fill(lime)
    doc.restore()
  }
  for (const [x,y,sx,sy] of [[w-24,24,-1,1],[24,h-24,1,-1]]) {
    doc.save().translate(x,y).scale(sx,sy)
    doc.path('M0 76 L0 0 L76 0').lineWidth(2).stroke(green)
    doc.path('M10 56 L10 10 L56 10').lineWidth(0.9).stroke(lime)
    doc.restore()
  }

  doc.image(prakshalLogo, mid - 171, 41, { width: 342 })
  const year = new Date(c.date).toLocaleDateString('en-IN', {year:'numeric',timeZone:'Asia/Kolkata'})
  center('PRAKSHAL TECH BATTLE ' + year + '  |  GANDHINAGAR', 118, 12, 'Helvetica-Bold', green)
  line(mid - 94, 139, mid + 94, lime, 1.8)
  center('Certificate of Achievement', 155, 32, 'Times-Bold', forest)

  // Placement medallion with metallic accent; the surrounding certificate stays on-brand.
  const bx = mid - 106, by = 204
  doc.roundedRect(bx, by, 212, 37, 18.5).fillAndStroke(awardFill, accent)
  doc.circle(bx + 20, by + 18.5, 12).fillAndStroke('#FFFFFF', accent)
  doc.font('Helvetica-Bold').fontSize(13).fillColor(awardInk)
  const rank = String(c.rank)
  doc.text(rank, bx + 20 - doc.widthOfString(rank)/2, by + 12, { lineBreak: false })
  doc.font('Helvetica-Bold').fontSize(16).fillColor(awardInk)
  const title = winner ? 'WINNER' : 'RUNNER-UP'
  doc.text(title, bx + 123 - doc.widthOfString(title)/2, by + 11, { lineBreak: false })

  center('This certificate is proudly presented to', 259, 13, 'Helvetica', muted)
  center(c.fullName, 282, 43, 'Times-BoldItalic', forest, w - 170)
  line(mid - 216, 334, mid + 216, '#A3C47F', 0.95)
  center('In recognition of outstanding performance and technical skills in', 349, 12, 'Helvetica', muted)
  center('Hardware Heroes Competition', 370, 23, 'Helvetica-Bold', green)
  center('Rank ' + c.rank + '   |   ' + c.score + ' Marks', 403, 15, 'Helvetica-Bold', forest)
  line(64, 446, w - 64, '#D9E5D2', 0.8)

  doc.image(qr, 71, 463, { width: 68, height: 68 })
  doc.font('Helvetica').fontSize(8).fillColor(muted)
    .text('Scan to verify', 57, 535, { width: 96, align: 'center' })
  const formattedDate = new Date(c.date).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata',
  })
  center('Issued on ' + formattedDate, 482, 11, 'Helvetica-Bold', forest)
  center(c.certificateId, 503, 8, 'Helvetica', muted, 380)
  line(w - 248, 510, w - 98, green, 0.8)
  doc.font('Helvetica-Bold').fontSize(10).fillColor(forest)
    .text('Authorized Signatory', w - 248, 518, { width: 150, align: 'center' })
  if (c.status !== 'published') center(String(c.status).toUpperCase(), 542, 10, 'Helvetica-Bold', awardInk)
  doc.end()
  return done
}

export async function pdf(c) {
  const qr = await QRCode.toBuffer(origin + '/verify-certificate/' + c.certificateId, {
    margin: 4,
    width: 320,
  })
  if (c.competition === 'Hardware Heroes' && ((c.rank === 1 && c.title === 'Winner') || (c.rank === 2 && c.title === 'Runner-up')))
    return placementPdf(c, qr)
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
