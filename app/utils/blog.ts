const dateFormatter = new Intl.DateTimeFormat('zh-CN', { timeZone: 'UTC', dateStyle: 'long' })
const countFormatter = new Intl.NumberFormat('zh-CN')

export function formatDate(value: string) {
  return dateFormatter.format(new Date(value))
}

export function formatCount(value: number) {
  return countFormatter.format(value)
}

export function requestMessage(error: unknown, fallback: string) {
  const response = error as { data?: { message?: string, statusCode?: number }, statusCode?: number } | null
  const code = response?.data?.statusCode ?? response?.statusCode
  return code && code < 500 && response?.data?.message ? response.data.message : fallback
}
