import { join } from 'node:path'
import { dataDirectory } from '../storage/database.mjs'

export const imageTypes = {
  png: 'image/png',
  jpg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  avif: 'image/avif',
} as const

export function imageMime(extension: string) {
  return Object.hasOwn(imageTypes, extension) ? imageTypes[extension as keyof typeof imageTypes] : undefined
}

export function uploadsDirectory() {
  return join(dataDirectory(), 'uploads')
}
