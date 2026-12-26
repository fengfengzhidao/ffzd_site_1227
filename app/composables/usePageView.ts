const visitorKey = 'wind-notes-visitor'
const sourceKey = 'wind-notes-source'
const sessionLength = 30 * 60 * 1000
let fallbackVisitor = ''
interface EntrySource { domain: string | null, lastSeen: number }
let source: EntrySource | undefined

function visitorId() {
  const id = fallbackVisitor ||= crypto.randomUUID()
  try {
    const stored = localStorage.getItem(visitorKey)
    if (stored && /^[a-f0-9-]{36}$/i.test(stored)) return stored
    localStorage.setItem(visitorKey, id)
  } catch { /* Storage is optional. */ }
  return id
}

function entrySource() {
  const now = Date.now()
  if (!source) {
    const referrer = document.referrer ? new URL(document.referrer) : null
    let stored: EntrySource | undefined
    try { stored = JSON.parse(sessionStorage.getItem(sourceKey) ?? 'null') } catch { /* Storage is optional. */ }
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    if (referrer && referrer.hostname && referrer.origin !== location.origin) {
      source = { domain: referrer.hostname, lastSeen: now }
    } else if ((referrer?.origin === location.origin || navigation?.type === 'reload' || navigation?.type === 'back_forward')
      && stored && now - stored.lastSeen < sessionLength) {
      source = stored
    }
  }
  if (!source || now - source.lastSeen >= sessionLength) source = { domain: null, lastSeen: now }
  source.lastSeen = now
  try { sessionStorage.setItem(sourceKey, JSON.stringify(source)) } catch { /* Storage is optional. */ }
  return source.domain
}

export function usePageView(page: 'home' | 'article', slug?: string) {
  let sent = false

  function report() {
    if (sent || document.visibilityState !== 'visible') return
    sent = true
    document.removeEventListener('visibilitychange', report)
    if (!crypto.randomUUID) return
    void fetch('/api/views', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        page, slug, eventId: crypto.randomUUID(), visitorId: visitorId(), source: entrySource(),
        touchMac: navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1,
      }),
    }).catch(() => { /* Reading continues if reporting fails. */ })
  }

  onMounted(() => {
    document.addEventListener('visibilitychange', report)
    report()
  })
  onBeforeUnmount(() => document.removeEventListener('visibilitychange', report))
}
