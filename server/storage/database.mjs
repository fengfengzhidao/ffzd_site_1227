import { mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

export function dataDirectory() {
  return resolve(process.env.BLOG_DATA_DIR || '.data')
}

export function openDatabase() {
  const directory = dataDirectory()
  mkdirSync(directory, { recursive: true })
  const database = new DatabaseSync(join(directory, 'blog.sqlite'), { timeout: 5000 })
  database.exec(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS admin (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      username TEXT NOT NULL,
      salt TEXT NOT NULL,
      password_hash TEXT NOT NULL
    ) STRICT;

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      expires_at INTEGER NOT NULL
    ) STRICT;

    CREATE INDEX IF NOT EXISTS sessions_expires ON sessions(expires_at);

    CREATE TABLE IF NOT EXISTS articles (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      markdown TEXT NOT NULL,
      reading_minutes INTEGER NOT NULL,
      published_at TEXT,
      updated_at TEXT NOT NULL
    ) STRICT;

    CREATE INDEX IF NOT EXISTS articles_published ON articles(published_at DESC);

    CREATE TABLE IF NOT EXISTS visits (
      event_id TEXT PRIMARY KEY,
      visitor_id TEXT NOT NULL,
      day TEXT NOT NULL,
      article_id TEXT,
      source TEXT,
      device TEXT NOT NULL CHECK (device IN ('mobile', 'tablet', 'desktop', 'unknown'))
    ) STRICT;

    CREATE INDEX IF NOT EXISTS visits_day_visitor ON visits(day, visitor_id);
  `)
  return database
}

let database

export function getDatabase() {
  database ??= openDatabase()
  return database
}
