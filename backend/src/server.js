import { connect, env, close } from './config/database.js'
import { seed } from './seeds/data.js'
import { createService } from './service.js'
await connect()
await seed()
const service = createService()
service.server.listen(env.PORT || 5000, () =>
  console.log('Battle server listening on ' + service.server.address().port),
)
async function shutdown() {
  await service.stop()
  await close()
}
process.once('SIGTERM', shutdown)
process.once('SIGINT', shutdown)
