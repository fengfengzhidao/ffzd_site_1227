import { Buffer } from 'node:buffer'
import { createError, getRequestHeader, getRequestURL, type H3Event } from 'h3'

export function requireSameOrigin(event: H3Event) {
  const origin = getRequestHeader(event, 'origin')
  const site = getRequestHeader(event, 'sec-fetch-site')
  if ((origin && origin !== getRequestURL(event).origin) || (site && !['same-origin', 'none'].includes(site))) {
    throw createError({ statusCode: 403, message: '仅允许站内请求。' })
  }
}

export async function readLimitedBody(event: H3Event, limit: number) {
  const request = event.node.req
  const tooLarge = () => createError({ statusCode: 413, message: '请求内容超出大小限制。' })
  if (Number(getRequestHeader(event, 'content-length')) > limit) throw tooLarge()
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    size += buffer.length
    if (size > limit) {
      request.resume()
      throw tooLarge()
    }
    chunks.push(buffer)
  }
  return Buffer.concat(chunks, size)
}

export async function readJsonObject(event: H3Event, limit: number): Promise<Record<string, unknown>> {
  if (getRequestHeader(event, 'content-type')?.split(';')[0]?.trim() !== 'application/json') {
    throw createError({ statusCode: 415, message: '请求格式须为 JSON。' })
  }
  const body = await readLimitedBody(event, limit)
  let parsed: unknown
  try { parsed = JSON.parse(body.toString('utf8')) } catch {
    throw createError({ statusCode: 400, message: '请求内容无效。' })
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw createError({ statusCode: 400, message: '请求内容无效。' })
  }
  return parsed as Record<string, unknown>
}
