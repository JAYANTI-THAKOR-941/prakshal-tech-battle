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
  const field = track === 'networking' ? 'Network' : track === 'hardware' ? 'Hardware' : 'Competition'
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

// Bundled, licensed typefaces make print output consistent across platforms.
const certificateFonts = {
  Formal: readFileSync(new URL('../assets/BodoniModa-Bold.ttf', import.meta.url)),
  Display: readFileSync(new URL('../assets/PlayfairDisplay-Regular.ttf', import.meta.url)),
  Body: readFileSync(new URL('../assets/DMSans-Regular.ttf', import.meta.url)),
  Strong: readFileSync(new URL('../assets/DMSans-Bold.ttf', import.meta.url)),
}
function placementPdf(c, qr) {
  const winner = c.rank === 1
  const forest = '#12442C', deep = '#0C3624', green = '#276841', lime = '#A3D42C'
  const ink = '#173D2B', muted = '#5F7165', paper = '#FDFDF9'
  const metal = winner
    ? { edge: '#B48A3F', light: '#F8E7B9', mid: '#D7B56D', dark: '#72501F' }
    : { edge: '#93A7A0', light: '#EDF2EF', mid: '#B4C5BD', dark: '#455B51' }
  const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 0 })
  const chunks = []
  const done = new Promise((resolve, reject) => {
    doc.on('data', b => chunks.push(b))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)
  })
  for (const [name, data] of Object.entries(certificateFonts)) doc.registerFont(name, data)
  const { width: w, height: h } = doc.page
  const railX = 22, railW = 207, railMid = railX + railW / 2
  const bodyL = 260, bodyR = w - 48, bodyMid = (bodyL + bodyR) / 2
  const center = (value, x, y, size, font = 'Body', color = ink, maxWidth = 500, spacing = 0) => {
    value = String(value ?? '')
    doc.font(font).fontSize(size).fillColor(color)
    const width = () => doc.widthOfString(value) + Math.max(0, value.length - 1) * spacing
    while (width() > maxWidth && size > 10) doc.fontSize(--size)
    doc.text(value, x - width() / 2, y, { lineBreak: false, characterSpacing: spacing })
  }
  const rule = (x1, y, x2, color, weight = 1) =>
    doc.moveTo(x1, y).lineTo(x2, y).lineWidth(weight).stroke(color)
  // Formal certificate stock and fine double-rule frame.
  doc.rect(0, 0, w, h).fill(paper)
  doc.rect(12, 12, w - 24, h - 24).lineWidth(1.6).stroke(forest)
  doc.rect(18, 18, w - 36, h - 36).lineWidth(0.6).stroke('#9EB494')
  doc.rect(railX, 22, railW, h - 44).fill(forest)
  doc.rect(railX, 22, railW, 7).fill(lime)
  doc.rect(railX, h - 29, railW, 7).fill(lime)
  doc.rect(railX + railW, 22, 2, h - 44).fill(metal.edge)

  // Subtle engraved rings stay inside the dark award panel.
  doc.save().rect(railX, 29, railW, h - 58).clip()
  for (let i = 0; i < 6; i++) {
    doc.circle(railX - 22, 385, 100 + 13 * i).lineWidth(0.45).stroke('#2D6044')
    doc.circle(railX + railW + 16, 75, 48 + 13 * i).lineWidth(0.45).stroke('#2D6044')
  }
  doc.restore()

  // Engraved medal rosette and ribbon, in the appropriate placement metal.
  const mx = railMid, my = 152
  doc.path('M'+(mx-35)+' '+(my+26)+' L'+(mx-45)+' '+(my+89)+' L'+(mx-17)+' '+(my+77)+' L'+mx+' '+(my+96)+' L'+(mx+8)+' '+(my+35)+' Z').fill(metal.dark)
  doc.path('M'+(mx+35)+' '+(my+26)+' L'+(mx+45)+' '+(my+89)+' L'+(mx+17)+' '+(my+77)+' L'+mx+' '+(my+96)+' L'+(mx-8)+' '+(my+35)+' Z').fill(metal.edge)
  const petals = Array.from({length: 72}, (_, i) => {
    const a = i * Math.PI / 36 - Math.PI / 2
    const r = i % 2 ? 53 : 59
    return [mx + r * Math.cos(a), my + r * Math.sin(a)]
  })
  doc.polygon(...petals).fillAndStroke(metal.edge, metal.light)
  doc.circle(mx, my, 48).fillAndStroke(metal.light, metal.dark)
  doc.circle(mx, my, 41).lineWidth(0.7).stroke(metal.edge)
  // Laurel leaves flanking the rank inside the medal.
  for (const side of [-1, 1]) for (let i=0; i<5; i++) {
    const x = mx + side * (23 - i * 1.5), y = my - 13 + i * 7
    doc.save().translate(x, y).rotate(side * (35 + i * 8))
      .ellipse(0, 0, 2.1, 5.2).fill(metal.edge).restore()
  }
  center(String(c.rank), mx, my - 29, 42, 'Display', metal.dark, 40)
  center(winner ? 'WINNER' : 'RUNNER-UP', railMid, 260, 23, 'Strong', '#FFFFFF', 170)
  center('RANK ' + c.rank, railMid, 293, 12, 'Strong', metal.light, 150)
  rule(railX + 35, 322, railX + railW - 35, '#65906D', 0.7)
  center(String(c.score), railMid, 335, 44, 'Display', '#FFFFFF', 164)
  center('TOTAL MARKS', railMid, 390, 11, 'Strong', '#CCE3BD', 150)
  doc.roundedRect(railMid - 38, 449, 76, 76, 3).fill('#FFFFFF')
  doc.image(qr, railMid - 35, 452, { width: 70, height: 70 })
  center('Scan to verify', railMid, 535, 9, 'Body', '#D7E7D0', 165)

  // The academy remains the focal point of the main certificate.
  doc.image(prakshalLogo, bodyMid - 154, 48, { width: 308 })
  const year = new Date(c.date).toLocaleDateString('en-IN', {year:'numeric',timeZone:'Asia/Kolkata'})
  center('PRAKSHAL TECH BATTLE ' + year + '  |  GANDHINAGAR', bodyMid, 116, 11, 'Strong', green, 500)
  rule(bodyMid - 75, 138, bodyMid + 75, lime, 2.1)
  center('CERTIFICATE', bodyMid, 149, 43, 'Formal', forest, 500, 2)
  center('OF ACHIEVEMENT', bodyMid, 202, 14, 'Strong', green, 500, 3.4)
  center('This certificate is proudly presented to', bodyMid, 243, 13, 'Body', muted)
  center(String(c.fullName).toLocaleUpperCase('en-IN'), bodyMid, 266, 39, 'Formal', forest, bodyR - bodyL - 14, 1.1)

  // Elegant name rule: a placement-metal diamond accent at its center.
  rule(bodyL + 36, 320, bodyMid - 9, metal.edge, 0.8)
  rule(bodyMid + 9, 320, bodyR - 36, metal.edge, 0.8)
  doc.polygon([bodyMid,316],[bodyMid+4,320],[bodyMid,324],[bodyMid-4,320]).fill(metal.edge)
  center('In recognition of exceptional technical skills, dedication and', bodyMid, 339, 12.5, 'Body', muted, 500)
  center('outstanding performance in the', bodyMid, 357, 12.5, 'Body', muted, 500)
  center('Hardware Heroes Competition', bodyMid, 379, 20, 'Strong', green, 500)
  center(winner ? 'Awarded First Place for excellence in the competition.' :
    'Awarded Second Place for excellence in the competition.', bodyMid, 406, 12, 'Body', ink, 500)

  // Spaced footer: issue date, real handwritten signature space, and unique ID.
  rule(bodyL, 439, bodyR, '#CEDBC9', 0.8)
  const date = new Date(c.date).toLocaleDateString('en-IN', {
    day:'numeric', month:'long', year:'numeric', timeZone:'Asia/Kolkata',
  })
  center(date, bodyL + 87, 462, 14, 'Strong', ink, 172)
  rule(bodyL + 10, 485, bodyL + 164, green, 0.9)
  center('Date of issue', bodyL + 87, 493, 11, 'Body', muted, 172)
  rule(bodyR - 178, 485, bodyR - 12, green, 0.9)
  center('Authorized Signatory', bodyR - 95, 493, 11, 'Strong', ink, 176)
  center(c.certificateId, bodyMid, 537, 8.3, 'Body', muted, 500)
  if (c.status !== 'published') center(String(c.status).toUpperCase(), bodyMid, 555, 9, 'Strong', metal.dark)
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
