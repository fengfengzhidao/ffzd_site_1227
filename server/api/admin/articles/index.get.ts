import { requireAdmin } from '../../../utils/admin-session'
import { listAdminArticles } from '../../../utils/articles'

export default defineEventHandler((event) => {
  requireAdmin(event)
  return listAdminArticles()
})
