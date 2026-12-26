export type ArticleStatus = 'draft' | 'published'

export interface ArticleSummary {
  id: string
  slug: string
  title: string
  summary: string
  publishedAt: string | null
  updatedAt: string
  readingMinutes: number
}

export interface PublicArticle extends ArticleSummary {
  markdown: string
}

export interface AdminArticle extends PublicArticle {
  status: ArticleStatus
}

export interface ArticleInput {
  title: string
  summary: string
  markdown: string
  publish: boolean
}

export type Device = 'mobile' | 'tablet' | 'desktop' | 'unknown'
export type StatsDays = 7 | 30

export interface TrafficStats {
  days: StatsDays
  pv: number
  uv: number
  articlePv: number
  trend: { day: string, pv: number, uv: number }[]
  popular: { id: string, slug: string, title: string, pv: number }[]
  sources: { source: string | null, pv: number }[]
  devices: { device: Device, pv: number }[]
}
