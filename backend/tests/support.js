import { connect, close } from '../src/config/database.js'
import { seed } from '../src/seeds/data.js'
import { createApp } from '../src/app.js'
import request from 'supertest'
import * as db from '../src/models/index.js'
import bcrypt from 'bcrypt'
export const app = createApp()
export const payload = (i) => ({
  fullName: 'Lab Tester',
  course: 'CCNA',
  batch: 'Morning',
  email: 'test' + i + '@example.test',
  mobile: '9876543210',
  rollNumber: 'R' + i,
  password: 'Laboratory#Testing1',
  confirmPassword: 'Laboratory#Testing1',
  terms: true,
})
export async function setup() {
  await connect(true)
  await seed(true)
  await db.User.create({
    role: 'admin',
    fullName: 'Test Admin',
    email: 'admin@example.test',
    rollNumber: 'ROOT',
    passwordHash: await bcrypt.hash(payload(1).password, 4),
  })
}
export function client() {
  const agent = request.agent(app)
  return (url, data, method = data ? 'post' : 'get') =>
    agent[method]('/api/' + url)
      .set('X-Battle-Client', 'web')
      .send(data)
}
export { close }
export { solve } from './solutions.js'
