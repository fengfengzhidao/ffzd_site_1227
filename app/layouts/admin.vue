<script setup lang="ts">
const route = useRoute()
const admin = useState<{ username: string } | null>('wind-admin', () => null)
const signingOut = ref(false)
const toast = useToast()

async function logout() {
  signingOut.value = true
  try {
    await $fetch('/api/admin/logout', { method: 'POST' })
    admin.value = null
    await navigateTo('/admin/login')
  } catch {
    toast.add({ title: '退出失败，请重试。', color: 'error' })
  } finally {
    signingOut.value = false
  }
}
</script>

<template>
  <div class="admin-shell">
    <aside class="admin-sidebar">
      <div class="admin-identity">
        <SiteBrand />
        <p>管理后台</p>
      </div>
      <nav class="admin-nav" aria-label="管理导航">
        <NuxtLink to="/admin" :class="{ selected: route.path === '/admin' || route.path.startsWith('/admin/articles/') }" no-prefetch>
          <UIcon name="i-lucide-files" /> 文章管理
        </NuxtLink>
        <NuxtLink to="/admin/stats" :class="{ selected: route.path === '/admin/stats' }" no-prefetch>
          <UIcon name="i-lucide-chart-no-axes-combined" /> 访问统计
        </NuxtLink>
      </nav>
      <div class="admin-side-footer">
        <span v-if="admin" class="admin-account"><UIcon name="i-lucide-circle-user-round" /> {{ admin.username }}</span>
        <UButton type="button" color="neutral" variant="ghost" icon="i-lucide-log-out" :loading="signingOut" @click="logout">退出登录</UButton>
      </div>
    </aside>
    <main class="admin-main">
      <slot />
    </main>
  </div>
</template>
