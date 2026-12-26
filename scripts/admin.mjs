import './environment.mjs'
import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { openDatabase } from '../server/storage/database.mjs'
import { hashPassword } from '../server/storage/password.mjs'

const reset = process.argv.includes('--reset')
const database = openDatabase()
let terminal

try {
  const existing = database.prepare('SELECT username FROM admin WHERE id = 1').get()
  if (existing && !reset) throw new Error('管理员已设置。修改账号或密码时运行 npm run admin:setup -- --reset。')

  let username = process.env.BLOG_ADMIN_USERNAME
  let password = process.env.BLOG_ADMIN_PASSWORD
  if (username === undefined || password === undefined) {
    if (!process.stdin.isTTY) throw new Error('请在交互式终端运行此命令，或为此进程提供 BLOG_ADMIN_USERNAME 和 BLOG_ADMIN_PASSWORD。')
    let muted = false
    const output = new Writable({
      write(chunk, _encoding, done) {
        if (!muted) process.stdout.write(chunk)
        done()
      },
    })
    terminal = createInterface({ input: process.stdin, output, terminal: true })
    username ??= await terminal.question('管理员账号（字母、数字、.、_、-）：')
    async function askPassword(prompt) {
      process.stdout.write(prompt)
      muted = true
      try { return await terminal.question('') } finally {
        muted = false
        process.stdout.write('\n')
      }
    }
    if (password === undefined) {
      password = await askPassword('管理员密码（至少 12 个字符）：')
      if (password !== await askPassword('再次输入密码：')) throw new Error('两次输入的密码不一致。')
    }
  }

  username = username.trim()
  if (!/^[a-zA-Z0-9_.-]{3,48}$/.test(username)) throw new Error('账号须为 3–48 个字母、数字、点、下划线或连字符。')
  if (password.length < 12 || password.length > 256) throw new Error('密码须为 12–256 个字符。')

  const { salt, hash } = await hashPassword(password)
  database.exec('BEGIN IMMEDIATE')
  try {
    if (reset) database.exec('DELETE FROM sessions; DELETE FROM admin WHERE id = 1;')
    database.prepare('INSERT INTO admin (id, username, salt, password_hash) VALUES (1, ?, ?, ?)').run(username, salt, hash)
    database.exec('COMMIT')
  } catch (error) {
    database.exec('ROLLBACK')
    throw error
  }
  console.log(`管理员 ${username} 已设置。`)
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  terminal?.close()
  database.close()
}
