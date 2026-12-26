import { getQuery } from 'h3'
import { requireAdmin } from '../../utils/admin-session'
import { trafficStats } from '../../utils/traffic'

export default defineEventHandler((event) => {
  requireAdmin(event)
  return trafficStats(getQuery(event).days === '30' ? 30 : 7)
})
