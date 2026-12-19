import * as db from '../models/index.js'
import { env, prod } from '../config/database.js'
import bcrypt from 'bcrypt'
import { tracks, syllabus, hardware, networking } from './curriculum.js'
import { scenarios } from './scenarios.js'
import mongoose from 'mongoose'
export async function seed(test = false) {
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()))
  async function insert(model, items, id = '_id') {
    await model.bulkWrite(
      items.map((data) => ({
        updateOne: {
          filter: { [id]: data[id] },
          update: { $setOnInsert: data },
          upsert: true,
          timestamps: false,
        },
      })),
    )
  }
  const names = (m, s) =>
    insert(
      m,
      s.split('|').map((name) => ({ name })),
      'name',
    )
  await names(db.Course, 'Computer Hardware|Hardware and Networking|CCNA|Cyber Security|Other')
  await names(db.Batch, 'Morning|Afternoon|Evening')
  for (const [t, [_id, name, tagline, description, levels]] of tracks.entries()) {
    await insert(db.Competition, [{ _id, name, tagline, description, enabled: true }])
    await insert(
      db.Level,
      levels.map((name, i) => ({
        _id: _id[0] + (i + 1),
        competitionId: _id,
        name,
        number: i + 1,
        pass: [60, 70, 75][i],
        minutes: [40, 30, 30][i],
        difficulty: ['Easy', 'Medium', 'Hard'][i],
      })),
    )
    await insert(
      db.Game,
      syllabus.slice(15 * t, 15 * t + 15).map(([name, instructions], i) => ({
        _id: _id[0] + (i + 1),
        name,
        instructions,
        enabled: true,
        levelId: _id[0] + Math.ceil((i + 1) / 5),
        order: i + 1,
        marks: (t
          ? [20, 20, 20, 20, 20, 20, 15, 15, 20, 30, 20, 15, 15, 20, 30]
          : [20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20])[i],
        variations: [],
      })),
    )
    if (_id === 'networking') {
      const retired = ['IP Configuration Simulator','Network Command Challenge','Network Troubleshooting','Wi-Fi Setup Simulator','Build a Computer Lab']
      await Promise.all(retired.map((name,i) => db.Game.updateOne(
        {_id:'n'+(11+i), name:{$in:[name,syllabus[10+i][0]]}},
        {$set:{name:syllabus[10+i][0],instructions:syllabus[10+i][1],marks:20}}
      )))
      await db.Game.updateOne(
        { _id: 'n5', instructions: 'Solve the short hardware and networking questions before the level clock expires.' },
        { $set: { instructions: syllabus[4][1] } },
      )
      // Update existing default games without changing marks, order or enabled flags.
      await Promise.all(['Topology Builder', 'Connect the Devices'].map((name, i) =>
        db.Game.updateOne(
          { _id: 'n' + (i + 7), name },
          { $set: { name: syllabus[i + 6][0], instructions: syllabus[i + 6][1] } },
        ),
      ))
      await db.Game.updateOne({ _id: 'n8', name: 'Network Crossword' },
        { $set: { name: syllabus[7][0], instructions: syllabus[7][1] } })
      // Restore only the five renamed defaults without touching customized names.
      const oldNames = ['Device Desk', 'Cable & Link Lab', 'Patch the Switch', 'IPv4 Setup', 'Network Check']
      await Promise.all(oldNames.map((name, i) =>
        db.Game.updateOne({ _id: 'n' + (i + 1), name },
          { $set: { name: syllabus[i][0], instructions: syllabus[i][1] } }),
      ))
    }
    if (_id === 'hardware') {
      await db.Level.updateOne({_id:'h3',name:'Hardware Doctor'},{$set:{name:levels[2]}})
      const retired = ['BIOS Simulator','Fault Finder','Compatibility Challenge','Repair Challenge','Bring the PC Back to Life']
      await Promise.all(retired.map((name,i) => {
        const [next,instructions] = syllabus[25+i]
        return db.Game.updateOne({_id:'h'+(11+i),name},{$set:{name:next,instructions,marks:[20,15,15,20,30][i]}})
      }))
      await db.Game.updateOne({ _id: 'h5', name: 'Memory Master' }, {
        $set: { name: syllabus[19][0], instructions: syllabus[19][1] },
      })
      // Replace the retired default games in place so existing IDs, scores and
      // already-assigned challenge snapshots remain intact.
      await Promise.all(['RAM Challenge', 'Storage Master', 'Power Connection Challenge'].map((name, i) =>
        db.Game.updateOne({ _id: 'h' + (i + 7), name }, {
          $set: { name: syllabus[21 + i][0], instructions: syllabus[21 + i][1] }
        }),
      ))
      await db.Game.updateOne(
        { _id: 'h7', $or: [
          { name: 'PC Maintenance Lab' },
          { name: 'Windows Shortcut Challenge', instructions: 'Use the on-screen keyboard to build 15 Windows shortcuts. Tap a key again to remove it. Each correct combination earns one mark.' },
        ] },
        { $set: { name: syllabus[21][0], instructions: syllabus[21][1] } },
      )
      await db.Game.updateOne(
        { _id: 'h10', instructions: { $in: ['Build a Core i5 desktop with 8 GB DDR5 and a 512 GB NVMe SSD. Fit six components, inspect the build and power it on.', 'Fit compatible parts to the open case with power off. Inspect the machine and start it to check POST.', 'Build a basic study PC in six steps. The motherboard is already installed. Inspect your build, then start the PC.'] } },
        { $set: { instructions: syllabus[24][1] } },
      )
      await db.Game.updateOne(
        { _id: 'h9', name: 'Device Manager Lab' },
        { $set: { name: syllabus[23][0], instructions: syllabus[23][1] } },
      )
      await db.Game.updateOne(
        { _id: 'h8', name: { $in: ['Windows Installation Simulator', 'Control Panel Challenge'] } },
        { $set: { name: syllabus[22][0], instructions: syllabus[22][1] } },
      )
    }
    const bank = t ? hardware : networking
    await insert(
      db.Question,
      bank.flatMap(([term, meaning], i) =>
        [0, 1].map((reverse) => ({
          category: _id,
          difficulty: ['Easy', 'Medium', 'Hard'][i % 3],
          prompt: reverse
            ? 'Which statement describes ' + term + '?'
            : 'Which term fits this clue? It ' + meaning + '.',
          options: [0, 3, 8, 17].map((offset) => bank[(i + offset) % bank.length][reverse]),
          answer: bank[i][reverse],
        })),
      ),
      'prompt',
    )
  }
  // Upgrade existing seeded 15-minute Level 3 settings without changing other
  // levels, custom durations, or the deadlines of attempts already in progress.
  await db.Level.updateMany(
    { number: 3, competitionId: { $in: ['hardware', 'networking'] }, minutes: 15 },
    { $set: { minutes: 30 } },
  )
  await insert(db.Scenario, scenarios, 'symptom')
  if (!(await db.Settings.exists({ _id: 'site' }))) {
    // Concurrent first starts use the same bootstrap event and site record.
    const initialEventId = new mongoose.Types.ObjectId('505442000000000000002026')
    const event = await db.Event.findByIdAndUpdate(
      initialEventId,
      {
        $setOnInsert: {
          name: 'Prakshal Tech Battle',
          year: 2026,
          start: new Date(Date.now() + (prod ? 7 * 86400000 : -3600000)),
          end: new Date(Date.now() + 30 * 86400000),
          registration: !prod,
          status: prod ? 'scheduled' : 'open',
          capacity: 0,
          participation: true,
          published: false,
        },
      },
      { upsert: true, returnDocument: 'after' },
    )
    await db.Settings.updateOne(
      { _id: 'site' },
      {
        $setOnInsert: {
          eventId: event._id,
          phone: '+91 9375753939',
          address: 'Prakshal IT Academy, Gandhinagar',
        },
      },
      { upsert: true },
    )
  }
  async function account(email, password, role, fullName, rollNumber) {
    if (!password || !email || (await db.User.exists({ email }))) return
    if (role === 'admin' && (await db.User.exists({ role: 'admin', rollNumber }))) {
      console.warn('Existing seeded admin preserved; use its original login email.')
      return
    }
    if (password.length < (prod ? 12 : 8) || Buffer.byteLength(password) > 72)
      throw Error(
        'Seed account passwords require 8 characters locally, 12 in production and at most 72 bytes',
      )
    await db.User.updateOne(
      { email },
      {
        $setOnInsert: {
          email,
          passwordHash: await bcrypt.hash(password, 12),
          role,
          fullName,
          rollNumber,
          course: 'CCNA',
          batch: 'Morning',
        },
      },
      { upsert: true },
    )
  }
  if (!test)
    await account(
      env.ADMIN_EMAIL,
      env.ADMIN_PASSWORD,
      'admin',
      env.ADMIN_NAME || 'Academy Admin',
      'ADMIN',
    )
  if (!test && env.PRACTICE_SEED_PASSWORD) {
    const email = 'battle.qa26@example.test'
    const password = env.PRACTICE_SEED_PASSWORD
    const existing = await db.User.findOne({ email })
    if (!existing && password.length >= 12 && Buffer.byteLength(password) <= 72) {
      try {
        await db.User.create({
          email,
          passwordHash: await bcrypt.hash(password, 12),
          fullName: 'Practice Tester',
          rollNumber: 'PTB-QA26',
          role: 'student',
          practice: true,
        })
      } catch (err) {
        if (err.code !== 11000) throw err
      }
    }
    const tester = await db.User.findOne({ email, practice: true, isActive: true }).select('+passwordHash')
    if (tester && await bcrypt.compare(password, tester.passwordHash))
      console.log('Practice account ready')
    else console.warn('Practice seed skipped or credentials changed')
  }
  if (!test && !prod)
    for (let i = 1; i <= 2; i++)
      await account(
        'demo' + i + '@example.test',
        env.DEMO_PASSWORD,
        'student',
        'Lab Student ' + i,
        'DEMO' + i,
      )
}
