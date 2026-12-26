import { createHash, randomBytes } from 'node:crypto'
import { createError, getCookie, getRequestURL, setCookie, deleteCookie, type H3Event } from 'h3'
import { getDatabase } from '../storage/database.mjs'
import { verifyPassword } from '../storage/password.mjs'
import { requireSameOrigin } from './request'

const name = 'wind_notes_admin'
const lifetime = 60 * 60 * 12
const attemptWindow = 10 * 60 * 1000
let windowStarted = 0
let attempts = 0

interface AdminRow {
  username: string
  salt: string
  password_hash: string
}

function digest(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

function sessionToken(event: H3Event) {
  const token = getCookie(event, name)
  return token && /^[a-f0-9]{64}$/.test(token) ? token : null
}

export function currentAdmin(event: H3Event) {
  const token = sessionToken(event)
  if (!token) return null
  const row = getDatabase().prepare(`
    SELECT admin.username FROM admin
    WHERE EXISTS (SELECT 1 FROM sessions WHERE token_hash = ? AND expires_at > ?)
  `).get(digest(token), Date.now()) as Pick<AdminRow, 'username'> | undefined
  return row ?? null
}

export function requireAdmin(event: H3Event) {
  if (event.method !== 'GET' && event.method !== 'HEAD') requireSameOrigin(event)
  const admin = currentAdmin(event)
  if (!admin) throw createError({ statusCode: 401, message: '请先登录管理后台。' })
  return admin
}

export async function signIn(event: H3Event, username: string, password: string) {
  const database = getDatabase()
  const admin = database.prepare('SELECT username, salt, password_hash FROM admin WHERE id = 1').get() as AdminRow | undefined
  if (!admin) throw createError({ statusCode: 409, message: '请先在项目终端运行 npm run admin:setup。' })

  const now = Date.now()
  if (now - windowStarted >= attemptWindow) {
    windowStarted = now
    attempts = 0
  }
  if (attempts >= 10) throw createError({ statusCode: 429, message: '登录尝试过多，请稍后重试。' })
  attempts += 1

  if (!await verifyPassword(password, admin.salt, admin.password_hash) || admin.username !== username) {
    throw createError({ statusCode: 401, message: '账号或密码有误。' })
  }

  const token = randomBytes(32).toString('hex')
  const created = database.prepare(`
    INSERT INTO sessions (token_hash, expires_at)
    SELECT ?, ? FROM admin WHERE id = 1 AND password_hash = ?
  `).run(digest(token), now + lifetime * 1000, admin.password_hash)
  if (!created.changes) throw createError({ statusCode: 401, message: '管理员凭据已更新，请重新登录。' })

  const previous = sessionToken(event)
  if (previous) database.prepare('DELETE FROM sessions WHERE token_hash = ?').run(digest(previous))
  database.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now)
  attempts = 0
  setCookie(event, name, token, {
    path: '/', httpOnly: true, sameSite: 'lax', secure: getRequestURL(event).protocol === 'https:', maxAge: lifetime,
  })
  return { username: admin.username }
}

export function signOut(event: H3Event) {
  const token = sessionToken(event)
  if (token) getDatabase().prepare('DELETE FROM sessions WHERE token_hash = ?').run(digest(token))
  deleteCookie(event, name, { path: '/', httpOnly: true, sameSite: 'lax', secure: getRequestURL(event).protocol === 'https:' })
}
