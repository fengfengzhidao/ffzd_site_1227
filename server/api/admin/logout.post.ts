import { signOut } from '../../utils/admin-session'
import { requireSameOrigin } from '../../utils/request'

export default defineEventHandler((event) => {
  requireSameOrigin(event)
  signOut(event)
  return { ok: true }
})
