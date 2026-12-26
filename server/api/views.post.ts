import { sendNoContent } from 'h3'
import { recordVisit } from '../utils/traffic'

export default defineEventHandler(async (event) => {
  await recordVisit(event)
  return sendNoContent(event)
})
