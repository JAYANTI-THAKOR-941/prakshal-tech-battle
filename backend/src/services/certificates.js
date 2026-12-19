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
// Dedicated award layout for the two Hardware Heroes placements.
function placementPdf(c, qr) {
  const winner = c.rank === 1
  const palette = winner
    ? { ink: '#153D2D', accent: '#AC7725', light: '#F5E8C7', dark: '#754E15', paper: '#FFFCF4' }
    : { ink: '#203A48', accent: '#788C9C', light: '#E7EEF3', dark: '#435B6E', paper: '#FAFCFE' }
  const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 0 })
  const chunks = []
  const done = new Promise((resolve, reject) => {
    doc.on('data', b => chunks.push(b))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)
  })
  const { width: w, height: h } = doc.page
  const { ink, accent, light, dark, paper } = palette
  // Printed background and a double frame with restrained corner ornament.
  doc.rect(0, 0, w, h).fill(paper)
  doc.rect(12, 12, w-24, h-24).lineWidth(2).stroke(ink)
  doc.rect(20, 20, w-40, h-40).lineWidth(0.8).stroke(accent)
  doc.rect(27, 27, w-54, h-54).lineWidth(0.4).stroke(accent)
  for (const [x,y,sx,sy] of [[28,28,1,1],[w-28,28,-1,1],[28,h-28,1,-1],[w-28,h-28,-1,-1]]) {
    doc.save().translate(x,y).scale(sx,sy)
    doc.path('M0 0 L78 0 L0 78 Z').fill(ink)
    doc.path('M0 10 L56 10 L10 56 L10 0').lineWidth(1.1).stroke(accent)
    doc.path('M0 0 L30 0 L0 30 Z').fill(accent)
    doc.restore()
  }
  const center = (label, y, size, font = 'Helvetica', color = ink, width = w-120) => {
    const value = String(label ?? '')
    doc.font(font).fontSize(size).fillColor(color)
    while (doc.widthOfString(value) > width && size > 10) doc.fontSize(--size)
    doc.text(value, (w-width)/2, y, { width, align: 'center', lineBreak: false })
  }
  center('PRAKSHAL IT ACADEMY  |  GANDHINAGAR', 56, 13, 'Helvetica-Bold', ink)
  center('PRAKSHAL TECH BATTLE', 82, 19, 'Helvetica-Bold', ink)
  doc.moveTo(w/2-100,110).lineTo(w/2+100,110).lineWidth(1).stroke(accent)
  // Medal icon and ribbon, using vector artwork that prints cleanly.
  const mx=w/2, my=154
  doc.path('M'+(mx-23)+' '+(my+13)+' L'+(mx-28)+' '+(my+56)+' L'+(mx-9)+' '+(my+47)+' L'+mx+' '+(my+60)+' L'+(mx+7)+' '+(my+20)+' Z').fill(dark)
  doc.path('M'+(mx+23)+' '+(my+13)+' L'+(mx+28)+' '+(my+56)+' L'+(mx+9)+' '+(my+47)+' L'+mx+' '+(my+60)+' L'+(mx-7)+' '+(my+20)+' Z').fill(accent)
  doc.circle(mx,my,36).fillAndStroke(light,accent)
  doc.circle(mx,my,29).lineWidth(1.2).stroke(accent)
  doc.font('Helvetica-Bold').fontSize(26).fillColor(dark).text(String(c.rank),mx-25,my-14,{width:50,align:'center',lineBreak:false})
  center('CERTIFICATE OF ACHIEVEMENT', 218, 12, 'Helvetica-Bold', dark)
  center(winner ? 'WINNER' : 'RUNNER-UP', 242, 43, 'Times-Bold', ink)
  center('Proudly presented to', 305, 13, 'Helvetica', dark)
  center(c.fullName, 329, 40, 'Times-BoldItalic', ink, w-150)
  doc.moveTo(w/2-205,381).lineTo(w/2+205,381).lineWidth(0.8).stroke(accent)
  center('For outstanding performance in the Hardware Heroes competition', 393, 13, 'Helvetica', ink)
  center('Rank '+c.rank+'  |  '+c.score+' marks', 418, 17, 'Helvetica-Bold', dark)
  doc.image(qr, 69, 463, { width: 66, height: 66 })
  doc.font('Helvetica').fontSize(8).fillColor(ink).text('Scan to verify', 58, 534, {width:88,align:'center'})
  const formattedDate = new Date(c.date).toLocaleDateString('en-IN', {day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Kolkata'})
  center('Issued '+formattedDate, 483, 11, 'Helvetica', ink, 360)
  center(c.certificateId, 505, 8, 'Helvetica', dark, 385)
  doc.moveTo(w-226,511).lineTo(w-68,511).lineWidth(0.8).stroke(accent)
  doc.font('Helvetica-Bold').fontSize(9).fillColor(ink).text('Authorized signatory',w-226,519,{width:158,align:'center'})
  if (c.status !== 'published') center(String(c.status).toUpperCase(),550,10,'Helvetica-Bold',dark)
  doc.end()
  return done
}

export async function pdf(c) {
  const qr = await QRCode.toBuffer(origin + '/verify-certificate/' + c.certificateId, {
    margin: 1,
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
