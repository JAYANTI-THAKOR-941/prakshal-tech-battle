import { connect, close } from '../config/database.js'
import { seed } from './data.js'
try {
  await connect()
  await seed()
  console.log('Competition data ready')
} finally {
  await close()
}
