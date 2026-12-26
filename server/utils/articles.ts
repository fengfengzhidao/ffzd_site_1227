import { randomUUID } from 'node:crypto'
import { createError, type H3Event } from 'h3'
import type { AdminArticle, ArticleInput, ArticleSummary, PublicArticle } from '#shared/types/blog'
import { getDatabase } from '../storage/database.mjs'
import { readJsonObject } from './request'

interface ArticleRow {
  id: string
  slug: string
  title: string
  summary: string
  markdown: string
  published_at: string | null
  updated_at: string
  reading_minutes: number
}

type SummaryRow = Omit<ArticleRow, 'markdown'>
const summaryColumns = 'id, slug, title, summary, published_at, updated_at, reading_minutes'
const pageSize = 8

function summary(row: SummaryRow): ArticleSummary {
  return {
    id: row.id, slug: row.slug, title: row.title, summary: row.summary,
    publishedAt: row.published_at, updatedAt: row.updated_at, readingMinutes: row.reading_minutes,
  }
}

function adminArticle(row: ArticleRow): AdminArticle {
  return { ...summary(row), markdown: row.markdown, status: row.published_at ? 'published' : 'draft' }
}

function excerpt(markdown: string) {
  const plain = markdown
    .replace(/(?:^|\n)\s*(?:`{3,}|~{3,})[^\n]*\n[\s\S]*?(?:\n\s*(?:`{3,}|~{3,})[^\n]*|$)/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^[\s#>*+|-]+/gm, '')
    .replace(/[`*_~]/g, '')
    .replace(/\s+/g, ' ').trim()
  const characters = Array.from(plain)
  return `${characters.slice(0, 120).join('')}${characters.length > 120 ? '…' : ''}`
}

function readingTime(markdown: string) {
  const asian = markdown.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu)?.length ?? 0
  const words = markdown.match(/[\p{Script=Latin}\d]+/gu)?.length ?? 0
  return Math.max(1, Math.ceil(asian / 400 + words / 220))
}

export function listPublicArticles(query: string, requestedPage: number) {
  const database = getDatabase()
  const where = query ? `AND (instr(lower(title), lower(?)) > 0
    OR instr(lower(summary), lower(?)) > 0 OR instr(lower(markdown), lower(?)) > 0)` : ''
  const terms = query ? [query, query, query] : []
  const { total } = database.prepare(`SELECT COUNT(*) AS total FROM articles WHERE published_at IS NOT NULL ${where}`)
    .get(...terms) as { total: number }
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const page = Math.min(requestedPage, pages)
  const rows = database.prepare(`
    SELECT ${summaryColumns}, CASE WHEN summary = '' THEN markdown ELSE '' END AS markdown
    FROM articles WHERE published_at IS NOT NULL ${where}
    ORDER BY published_at DESC, id DESC LIMIT ? OFFSET ?
  `).all(...terms, pageSize, (page - 1) * pageSize) as unknown as ArticleRow[]
  return { articles: rows.map(row => ({ ...summary(row), summary: row.summary || excerpt(row.markdown) })), total, page, pages }
}

export function getPublicArticle(slug: string): PublicArticle {
  const row = getDatabase().prepare('SELECT * FROM articles WHERE slug = ? AND published_at IS NOT NULL').get(slug) as ArticleRow | undefined
  if (!row) throw createError({ statusCode: 404, message: '文章不存在。' })
  return { ...summary(row), markdown: row.markdown }
}

export function listAdminArticles() {
  const rows = getDatabase().prepare(`SELECT ${summaryColumns} FROM articles ORDER BY updated_at DESC, id DESC`).all() as unknown as SummaryRow[]
  return rows.map(row => ({ ...summary(row), status: row.published_at ? 'published' as const : 'draft' as const }))
}

export function getAdminArticle(id: string) {
  const row = getDatabase().prepare('SELECT * FROM articles WHERE id = ?').get(id) as ArticleRow | undefined
  if (!row) throw createError({ statusCode: 404, message: '文章不存在。' })
  return adminArticle(row)
}

export async function readArticleInput(event: H3Event): Promise<ArticleInput> {
  const { title, summary, markdown, publish } = await readJsonObject(event, 2 * 1024 * 1024)
  if (typeof title !== 'string' || !title.trim() || title.trim().length > 120) {
    throw createError({ statusCode: 400, message: '请输入 1–120 个字符的标题。' })
  }
  if (typeof summary !== 'string' || summary.trim().length > 220) {
    throw createError({ statusCode: 400, message: '摘要最多 220 个字符。' })
  }
  if (typeof markdown !== 'string' || markdown.length > 300_000 || typeof publish !== 'boolean') {
    throw createError({ statusCode: 400, message: '正文最多 300,000 个字符。' })
  }
  return { title: title.trim(), summary: summary.trim(), markdown, publish }
}

export function saveArticle(input: ArticleInput, id?: string) {
  const database = getDatabase()
  const { title, summary, markdown, publish } = input
  const now = new Date().toISOString()
  const minutes = readingTime(markdown)
  if (id) {
    const existing = getAdminArticle(id)
    if ((publish || existing.status === 'published') && !markdown.trim()) {
      throw createError({ statusCode: 400, message: '已发布的文章需要有正文。' })
    }
    const row = database.prepare(`
      UPDATE articles SET title = ?, summary = ?, markdown = ?, reading_minutes = ?,
        published_at = COALESCE(published_at, ?), updated_at = ? WHERE id = ? RETURNING *
    `).get(title, summary, markdown, minutes, publish ? now : null, now, id) as ArticleRow | undefined
    if (!row) throw createError({ statusCode: 404, message: '文章不存在。' })
    return adminArticle(row)
  }

  if (publish && !markdown.trim()) throw createError({ statusCode: 400, message: '发布前请输入正文。' })
  const articleId = randomUUID()
  const slugTitle = Array.from(title.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-')).slice(0, 48).join('').replace(/^-+|-+$/g, '')
  const slug = `${slugTitle || 'article'}-${articleId}`
  const row = database.prepare(`
    INSERT INTO articles (id, slug, title, summary, markdown, reading_minutes, published_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING *
  `).get(articleId, slug, title, summary, markdown, minutes, publish ? now : null, now) as unknown as ArticleRow
  return adminArticle(row)
}

export function deleteArticle(id: string) {
  const result = getDatabase().prepare('DELETE FROM articles WHERE id = ?').run(id)
  if (!result.changes) throw createError({ statusCode: 404, message: '文章不存在。' })
}
