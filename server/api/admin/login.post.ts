import { createError } from 'h3'
import { signIn } from '../../utils/admin-session'
import { readJsonObject, requireSameOrigin } from '../../utils/request'

export default defineEventHandler(async (event) => {
  requireSameOrigin(event)
  const { username, password } = await readJsonObject(event, 8192)
  if (typeof username !== 'string' || !username.trim() || username.length > 48 || typeof password !== 'string' || !password || password.length > 256) {
    throw createError({ statusCode: 400, message: '请输入有效的账号和密码。' })
  }
  return signIn(event, username.trim(), password)
})
