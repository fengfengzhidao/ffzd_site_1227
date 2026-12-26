export default defineNuxtConfig({
  compatibilityDate: '2026-12-26',
  modules: ['@nuxt/ui'],
  ui: { fonts: false },
  css: ['~/assets/css/main.css'],
  colorMode: { preference: 'light', fallback: 'light' },
  routeRules: {
    '/admin': { headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } },
    '/admin/**': { headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } },
    '/api/admin/**': { headers: { 'cache-control': 'no-store' } },
  },
  devtools: { enabled: false },
  app: {
    head: {
      htmlAttrs: { lang: 'zh-CN' },
      titleTemplate: '%s · 枫枫博客',
      meta: [{ name: 'description', content: '记录开发实践、工具心得和一路上的思考。' }],
    },
  },
})
