import { setResponseStatus } from 'h3'
import { requireAdmin } from '../../../utils/admin-session'
import { readArticleInput, saveArticle } from '../../../utils/articles'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const article = saveArticle(await readArticleInput(event))
  setResponseStatus(event, 201)
  return article
})
