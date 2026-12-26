import { getRouterParam } from 'h3'
import { requireAdmin } from '../../../utils/admin-session'
import { getAdminArticle } from '../../../utils/articles'

export default defineEventHandler((event) => {
  requireAdmin(event)
  return getAdminArticle(getRouterParam(event, 'id') ?? '')
})
