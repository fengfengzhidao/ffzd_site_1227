export default defineNuxtRouteMiddleware(async () => {
  const session = await useRequestFetch()('/api/admin/session')
  if (!session.admin) return navigateTo('/admin/login', { replace: true })
  useState('wind-admin', () => session.admin).value = session.admin
})
