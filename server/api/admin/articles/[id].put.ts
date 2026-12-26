import { getRouterParam } from 'h3'
import { requireAdmin } from '../../../utils/admin-session'
import { readArticleInput, saveArticle } from '../../../utils/articles'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  return saveArticle(await readArticleInput(event), getRouterParam(event, 'id') ?? '')
})
