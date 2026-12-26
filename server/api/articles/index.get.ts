import { getQuery } from 'h3'
import { listPublicArticles } from '../../utils/articles'

export default defineEventHandler((event) => {
  const { q, page } = getQuery(event)
  const query = typeof q === 'string' ? q.trim().slice(0, 120) : ''
  const parsed = typeof page === 'string' ? Number(page) : 1
  return listPublicArticles(query, Number.isSafeInteger(parsed) && parsed > 0 ? parsed : 1)
})
