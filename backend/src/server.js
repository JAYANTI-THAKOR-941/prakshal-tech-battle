import { connect, env, close } from './config/database.js'
import { seed } from './seeds/data.js'
import { Settings } from './models/index.js'
import { createService } from './service.js'
await connect()
if (!(await Settings.exists({ _id: 'site' }))) await seed()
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
