import { createError, getRequestHeader, getRequestURL, type H3Event } from 'h3'
import type { Device, StatsDays, TrafficStats } from '#shared/types/blog'
import { getDatabase } from '../storage/database.mjs'
import { currentAdmin } from './admin-session'
import { readJsonObject, requireSameOrigin } from './request'

const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i
const devices: Device[] = ['mobile', 'tablet', 'desktop', 'unknown']

function localDay(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function sourceDomain(value: unknown, ownHost: string) {
  if (typeof value !== 'string' || value.length > 253 || !/^[a-z\d.-]+$/i.test(value)) return null
  const domain = value.toLowerCase().replace(/\.$/, '')
  return domain && domain !== ownHost.toLowerCase() ? domain : null
}

function deviceType(agent: string, mobile: string | undefined, touchMac: unknown): Device {
  if (/ipad|tablet|playbook|kindle|silk|\bkf[a-z]{2,}\b/i.test(agent) || (touchMac === true && /macintosh/i.test(agent))) return 'tablet'
  if (/android/i.test(agent) && !/mobile/i.test(agent) && mobile !== '?1') return 'tablet'
  if (mobile === '?1' || /iphone|ipod|mobile|windows phone/i.test(agent)) return 'mobile'
  if (/windows nt|macintosh|x11|linux|cros/i.test(agent)) return 'desktop'
  return 'unknown'
}

export async function recordVisit(event: H3Event) {
  requireSameOrigin(event)
  const purpose = `${getRequestHeader(event, 'sec-purpose') ?? ''} ${getRequestHeader(event, 'purpose') ?? ''}`
  const agent = getRequestHeader(event, 'user-agent') ?? ''
  if (/prefetch|prerender/i.test(purpose) || /bot\b|crawler|spider/i.test(agent) || currentAdmin(event)) return

  const { eventId, visitorId, page, slug, source, touchMac } = await readJsonObject(event, 4096)
  if (typeof eventId !== 'string' || !uuid.test(eventId) || typeof visitorId !== 'string' || !uuid.test(visitorId)
    || (page !== 'home' && (page !== 'article' || typeof slug !== 'string' || !slug || slug.length > 160))) {
    throw createError({ statusCode: 400, message: '浏览事件无效。' })
  }

  const database = getDatabase()
  const domain = sourceDomain(source, getRequestURL(event).hostname)
  const device = deviceType(agent, getRequestHeader(event, 'sec-ch-ua-mobile'), touchMac)
  const values = [eventId.toLowerCase(), visitorId.toLowerCase(), localDay(new Date()), domain, device] as const

  if (page === 'home') {
    database.prepare(`INSERT OR IGNORE INTO visits (event_id, visitor_id, day, source, device) VALUES (?, ?, ?, ?, ?)`).run(...values)
  } else if (typeof slug === 'string') {
    database.prepare(`
      INSERT OR IGNORE INTO visits (event_id, visitor_id, day, source, device, article_id)
      SELECT ?, ?, ?, ?, ?, id FROM articles WHERE slug = ? AND published_at IS NOT NULL
    `).run(...values, slug)
  }
}

export function trafficStats(days: StatsDays): TrafficStats {
  const today = new Date()
  const dates = Array.from({ length: days }, (_, index) =>
    localDay(new Date(today.getFullYear(), today.getMonth(), today.getDate() - (days - 1 - index))),
  )
  const range = [dates[0]!, dates[dates.length - 1]!] as const
  const database = getDatabase()
  const totals = database.prepare(`
    SELECT COUNT(*) AS pv, COUNT(DISTINCT visitor_id) AS uv, COUNT(article_id) AS articlePv
    FROM visits WHERE day BETWEEN ? AND ?
  `).get(...range) as Pick<TrafficStats, 'pv' | 'uv' | 'articlePv'>
  const trendRows = database.prepare(`
    SELECT day, COUNT(*) AS pv, COUNT(DISTINCT visitor_id) AS uv
    FROM visits WHERE day BETWEEN ? AND ? GROUP BY day
  `).all(...range) as TrafficStats['trend']
  const byDay = new Map(trendRows.map(item => [item.day, item]))
  const popular = database.prepare(`
    SELECT articles.id, articles.slug, articles.title, COUNT(*) AS pv
    FROM visits JOIN articles ON articles.id = visits.article_id
    WHERE visits.day BETWEEN ? AND ? AND articles.published_at IS NOT NULL
    GROUP BY articles.id ORDER BY pv DESC, articles.title, articles.id LIMIT 10
  `).all(...range) as TrafficStats['popular']
  const sources = database.prepare(`
    SELECT source, COUNT(*) AS pv FROM visits WHERE day BETWEEN ? AND ? AND article_id IS NOT NULL
    GROUP BY source ORDER BY pv DESC, source
  `).all(...range) as TrafficStats['sources']
  const deviceRows = database.prepare(`
    SELECT device, COUNT(*) AS pv FROM visits WHERE day BETWEEN ? AND ? AND article_id IS NOT NULL GROUP BY device
  `).all(...range) as TrafficStats['devices']
  return {
    days, ...totals, popular, sources,
    trend: dates.map(day => byDay.get(day) ?? { day, pv: 0, uv: 0 }),
    devices: devices.map(device => ({ device, pv: deviceRows.find(row => row.device === device)?.pv ?? 0 })),
  }
}
