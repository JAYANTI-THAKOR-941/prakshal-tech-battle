import mongoose from 'mongoose'
const { Schema, model } = mongoose
const required = { type: String, required: true, trim: true }
const unique = { ...required, unique: true }
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name, required: true })
const define = (name, fields, indexes = []) => {
  const schema = new Schema(fields, { timestamps: true, optimisticConcurrency: true, minimize: false })
  for (const index of indexes) schema.index(...index)
  return model(name, schema)
}
export const User = define('User', {
  fullName: required,
  email: { ...unique, lowercase: true },
  mobile: String,
  rollNumber: { ...unique, uppercase: true },
  course: String,
  batch: String,
  passwordHash: { ...required, select: false },
  role: { type: String, enum: ['admin', 'student'], default: 'student' },
  practice: { type: Boolean, immutable: true },
  profileImage: String,
  isActive: { type: Boolean, default: true },
  lastLogin: Date,
  version: { type: Number, default: 0 },
  termsAcceptedAt: Date,
})
export const Course = define('Course', { name: unique })
export const Batch = define('Batch', { name: unique })
export const Competition = define('Competition', {
  _id: String,
  name: required,
  enabled: Boolean,
  archived: { type: Boolean, default: false },
  template: { type: String, enum: ['hardware', 'networking'] },
  description: required,
  tagline: required,
})
export const Event = define('Event', {
  name: required,
  year: Number,
  start: Date,
  end: Date,
  registration: Boolean,
  status: { type: String, enum: ['scheduled', 'open', 'closed', 'archived'] },
  capacity: Number,
  participation: Boolean,
  published: Boolean,
  publishing: Boolean,
})
export const Level = define('Level', {
  _id: String,
  competitionId: { type: String, ref: 'Competition' },
  name: required,
  number: Number,
  minutes: Number,
  pass: Number,
  difficulty: String,
})
export const Game = define('Game', {
  _id: String,
  levelId: { type: String, ref: 'Level' },
  templateId: String,
  name: required,
  order: Number,
  instructions: required,
  marks: Number,
  enabled: Boolean,
  image: String,
  variations: [String],
})
export const Question = define('Question', {
  prompt: unique,
  category: required,
  difficulty: required,
  options: [String],
  answer: required,
  image: String,
})
export const Scenario = define('Scenario', {
  category: required,
  symptom: unique,
  evidence: required,
  fault: required,
  repair: required,
  tool: required,
})
export const GameAttempt = new Schema(
  {
    gameId: { type: String, ref: 'Game' },
    name: String,
    assignedChallenge: Schema.Types.Mixed,
    savedState: Schema.Types.Mixed,
    submittedAnswers: Schema.Types.Mixed,
    score: Number,
    maximumScore: Number,
    startedAt: Date,
    submittedAt: Date,
    status: String,
    rev: Number,
  },
  { minimize: false },
)
export const LevelAttempt = new Schema({
  levelId: { type: String, ref: 'Level' },
  number: Number,
  name: String,
  pass: Number,
  startedAt: Date,
  deadline: Date,
  submittedAt: Date,
  status: String,
  score: Number,
  timedOut: Boolean,
  games: [GameAttempt],
})
export const Result = new Schema(
  {
    level1Score: Number,
    level2Score: Number,
    level3Score: Number,
    totalScore: Number,
    totalTime: Number,
    qualificationStatus: String,
    rank: Number,
    isWinner: Boolean,
    isPublished: Boolean,
    completedAt: Date,
    displayName: String,
  },
  { _id: false },
)
// Keep one player's entire current attempt in a single versioned document.
// This makes game submission, level transition and score update one atomic write.
export const StudentProgress = new Schema(
  { levels: [LevelAttempt], totalScore: Number, totalTime: Number },
  { _id: false },
)
export const Enrollment = define(
  'Enrollment',
  {
    studentId: ref('User'),
    eventId: ref('Event'),
    competitionId: { type: String, ref: 'Competition', required: true },
    selectedAt: Date,
    isLocked: Boolean,
    status: String,
    startedAt: Date,
    completedAt: Date,
    deadline: Date,
    attemptNumber: Number,
    approvedLevel: { type: Number, enum: [2, 3] },
    progress: StudentProgress,
    result: Result,
    current: Boolean,
    slot: Number,
    retryReason: String,
  },
  [
    [
      { eventId: 1, studentId: 1 },
      { unique: true, partialFilterExpression: { current: true } },
    ],
    [
      { eventId: 1, slot: 1 },
      { unique: true, partialFilterExpression: { slot: { $type: 'number' } } },
    ],
    [{ eventId: 1, current: 1, competitionId: 1, 'progress.totalScore': -1, 'progress.totalTime': 1 }],
    [{ status: 1, deadline: 1 }],
  ],
)
// Keep practice submissions out of official rankings, capacity, and certificates.
export const Practice = model('Practice', Enrollment.schema.clone())
export const Certificate = define('Certificate', {
  certificateId: unique,
  enrollmentId: { ...ref('Enrollment'), unique: true },
  studentId: ref('User'),
  eventId: ref('Event'),
  fullName: String,
  competition: String,
  title: String,
  rank: Number,
  score: Number,
  date: Date,
  status: String,
})
export const Announcement = define('Announcement', { title: required, message: required })
export const ContactEnquiry = define('ContactEnquiry', {
  name: required,
  email: required,
  message: required,
  resolved: Boolean,
})
export const AuditLog = define('AuditLog', {
  actor: ref('User'),
  action: required,
  target: String,
  reason: String,
})
export const Settings = define('Settings', {
  _id: String,
  eventId: ref('Event'),
  phone: String,
  email: String,
  social: String,
  address: String,
})
export const PasswordResetToken = define('PasswordResetToken', {
  studentId: ref('User'),
  digest: unique,
  expiresAt: { type: Date, expires: 0 },
})
export const Leaderboard = (eventId, competitionId) =>
  Enrollment.find({ eventId, competitionId, current: true, isLocked: true })
    .sort({ 'progress.totalScore': -1, 'progress.totalTime': 1 })
    .select('-progress.levels.games')
    .populate('studentId', 'fullName')
    .lean()
export const activeEvent = async () => Event.findById((await Settings.findById('site')).eventId)
export const audit = (user, action, target, reason) =>
  AuditLog.create({ actor: user._id, action, target, reason })
