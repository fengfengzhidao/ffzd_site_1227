import { getRouterParam } from 'h3'
import { requireAdmin } from '../../../utils/admin-session'
import { deleteArticle } from '../../../utils/articles'

export default defineEventHandler((event) => {
  requireAdmin(event)
  deleteArticle(getRouterParam(event, 'id') ?? '')
  return { ok: true }
})
