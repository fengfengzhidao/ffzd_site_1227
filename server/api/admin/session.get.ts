import { getDatabase } from '../../storage/database.mjs'
import { currentAdmin } from '../../utils/admin-session'

export default defineEventHandler((event) => ({
  admin: currentAdmin(event),
  configured: Boolean(getDatabase().prepare('SELECT 1 FROM admin WHERE id = 1').get()),
}))
