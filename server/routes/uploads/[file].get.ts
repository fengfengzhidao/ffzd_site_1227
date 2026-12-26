import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { join } from 'node:path'
import { createError, getRouterParam, sendStream, setResponseHeaders } from 'h3'
import { imageMime, uploadsDirectory } from '../../utils/uploads'

export default defineEventHandler(async (event) => {
  const name = getRouterParam(event, 'file') ?? ''
  const match = /^[a-f0-9-]{36}\.([a-z]+)$/.exec(name)
  const mime = match?.[1] && imageMime(match[1])
  const missing = () => createError({ statusCode: 404, message: '图片不存在。' })
  if (!mime) throw missing()

  const path = join(uploadsDirectory(), name)
  const info = await stat(path).catch((error) => {
    if (error.code === 'ENOENT') throw missing()
    throw error
  })
  if (!info.isFile()) throw missing()
  setResponseHeaders(event, {
    'Content-Type': mime,
    'Content-Length': info.size,
    'Cache-Control': 'public, max-age=86400',
    'X-Content-Type-Options': 'nosniff',
  })
  return sendStream(event, createReadStream(path))
})
