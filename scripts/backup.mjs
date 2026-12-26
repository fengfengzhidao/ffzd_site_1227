import './environment.mjs'
import { cp, mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { backup, DatabaseSync } from 'node:sqlite'
import { dataDirectory } from '../server/storage/database.mjs'

const source = dataDirectory()
const databaseFile = join(source, 'blog.sqlite')
const timestamp = new Date().toISOString().replaceAll(':', '-').replace('.', '-')
const target = resolve('backups', timestamp)

if (!existsSync(databaseFile)) {
  console.error('找不到本地数据库。请先启动站点或设置管理员，并确认 BLOG_DATA_DIR 与启动时一致。')
  process.exitCode = 1
} else {
  const database = new DatabaseSync(databaseFile, { readOnly: true })
  try {
    await mkdir(target, { recursive: true })
    await backup(database, join(target, 'blog.sqlite'))
    const uploads = join(source, 'uploads')
    if (existsSync(uploads)) await cp(uploads, join(target, 'uploads'), { recursive: true })
    else await mkdir(join(target, 'uploads'))
    console.log(`备份已保存至 ${target}`)
  } finally {
    database.close()
  }
}
