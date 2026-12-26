import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileTypeFromBuffer } from 'file-type'
import { createError, setResponseStatus } from 'h3'
import { requireAdmin } from '../../utils/admin-session'
import { readLimitedBody } from '../../utils/request'
import { imageMime, uploadsDirectory } from '../../utils/uploads'

export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const bytes = await readLimitedBody(event, 8 * 1024 * 1024)
  const type = await fileTypeFromBuffer(bytes).catch(() => undefined)
  if (!type || imageMime(type.ext) !== type.mime) {
    throw createError({ statusCode: 415, message: '请选择有效的 PNG、JPEG、GIF、WebP 或 AVIF 图片。' })
  }
  const directory = uploadsDirectory()
  const file = `${randomUUID()}.${type.ext}`
  await mkdir(directory, { recursive: true })
  await writeFile(join(directory, file), bytes, { flag: 'wx' })
  setResponseStatus(event, 201)
  return { url: `/uploads/${file}` }
})
