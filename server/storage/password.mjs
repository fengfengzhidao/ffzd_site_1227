import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const deriveKey = promisify(scrypt)

export async function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  const key = await deriveKey(password, salt, 64)
  return { salt, hash: key.toString('hex') }
}

export async function verifyPassword(password, salt, passwordHash) {
  const { hash } = await hashPassword(password, salt)
  return timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(passwordHash, 'hex'))
}
