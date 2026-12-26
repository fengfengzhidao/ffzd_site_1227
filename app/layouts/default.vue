<template>
  <div class="reader-shell">
    <header class="site-header">
      <div class="site-width site-nav">
        <SiteBrand />
        <nav aria-label="站点导航">
          <NuxtLink :to="{ path: '/', hash: '#articles' }" class="site-nav-link">
            文章
          </NuxtLink>
          <NuxtLink to="/admin" class="site-admin-link" no-prefetch>
            <UIcon name="i-lucide-layout-dashboard" />
            <span>管理后台</span>
          </NuxtLink>
        </nav>
      </div>
    </header>
    <main id="main" class="reader-main">
      <slot />
    </main>
    <footer class="site-footer">
      <div class="site-width footer-content">
        <SiteBrand />
        <a href="#main" class="back-top">返回顶部 <UIcon name="i-lucide-arrow-up" /></a>
      </div>
    </footer>
  </div>
</template>
