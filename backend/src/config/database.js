import mongoose from 'mongoose'
import dotenv from 'dotenv'
import { randomBytes } from 'node:crypto'
import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
dotenv.config({ quiet: true })
export const env = process.env
export const prod = env.NODE_ENV === 'production'
export const origin = env.FRONTEND_URL || 'http://localhost:5173'
const dir = fileURLToPath(new URL('../../.local/', import.meta.url))
if (
  prod &&
  (!env.MONGODB_URI ||
    !env.FRONTEND_URL?.startsWith('https://') ||
    ![env.JWT_SECRET, env.REFRESH_TOKEN_SECRET].every((k) => k?.length >= 32) ||
    env.JWT_SECRET === env.REFRESH_TOKEN_SECRET)
)
  throw Error('Set MONGODB_URI, HTTPS FRONTEND_URL and distinct 32+ character JWT secrets')
if (!prod) {
  mkdirSync(dir, { recursive: true })
  for (const k of ['JWT_SECRET', 'REFRESH_TOKEN_SECRET']) {
    if (env[k]) continue
    if (!existsSync(dir + k)) {
      try {
        writeFileSync(dir + k, randomBytes(48).toString('hex'), { mode: 0o600, flag: 'wx' })
      } catch (error) {
        if (error.code !== 'EEXIST') throw error
      }
    }
    env[k] ||= readFileSync(dir + k, 'utf8')
  }
}
let local
export async function connect(test = false) {
  let uri = test ? null : env.MONGODB_URI
  if (prod && !uri) throw Error('MongoDB URI is required in production')
  if (!uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server-core')
    const dbName = test ? 'battle_test' : 'battle_dev'
    if (!test) {
      try {
        await mongoose.connect('mongodb://127.0.0.1:27963/' + dbName, { serverSelectionTimeoutMS: 500 })
        return
      } catch {
        /* start private local server */
      }
    }
    local = await MongoMemoryServer.create({
      binary: { version: '7.0.24' },
      instance: { dbName, storageEngine: 'wiredTiger', ...(!test && { port: 27963, dbPath: dir }) },
      portGeneration: !test ? false : true,
    })
    uri = local.getUri(dbName)
  }
  await mongoose.connect(uri)
}
export async function close() {
  await mongoose.disconnect()
  await local?.stop()
}
