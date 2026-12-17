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
export function solve({ view: v, key }) {
  switch (v.id) {
    case 'n8':
      return Object.fromEntries(v.items.map((_, i) => [i, { cable: key[i], port: i + 1 }]))
    case 'n7': {
      const nodes = Array.from({ length: v.count }, (_, i) => ({
        id: String(i),
        data: {
          label:
            (v.shape === 'Tree' && i < 3) || (v.shape === 'Star' && !i)
              ? 'Switch'
              : v.shape === 'Bus' && !i
                ? 'Bus'
                : 'PC',
        },
      }))
      const edges = []
      const add = (a, b) => edges.push({ source: String(a), target: String(b) })
      for (let i = 1; i < v.count; i++) {
        if (v.shape === 'Mesh') for (let j = 0; j < i; j++) add(j, i)
        else add(v.shape === 'Ring' ? i - 1 : v.shape === 'Tree' ? Math.floor((i - 1) / 2) : 0, i)
      }
      if (v.shape === 'Ring') add(4, 0)
      return { nodes, edges }
    }
    case 'n12':
      return { history: Object.values(key) }
    case 'n15':
      return {
        ...Array.from({ length: 8 }, (_, i) => ({
          ip: v.prefix + (i === 0 ? 1 : i === 7 ? 50 : 10 + i),
          mask: '255.255.255.0',
          gateway: v.prefix + '1',
          port: i + 1,
        })),
        test: true,
      }
    case 'h10':
      return { ...key, order: Array.from({ length: 12 }, (_, i) => i) }
    default:
      return { ...key }
  }
}
