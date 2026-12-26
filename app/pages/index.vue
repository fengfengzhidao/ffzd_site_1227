<script setup lang="ts">
import { formatCount, formatDate } from '~/utils/blog'

const route = useRoute()
const query = computed(() => typeof route.query.q === 'string' ? route.query.q.trim().slice(0, 120) : '')
const page = computed(() => typeof route.query.page === 'string' ? route.query.page : '1')
const search = ref(query.value)
watch(query, value => { search.value = value })

const { data, status, error, refresh } = await useFetch('/api/articles', { query: { q: query, page }, dedupe: 'cancel' })

function articlePage(number?: number, text = query.value) {
  return { path: '/', query: { q: text || undefined, page: number && number > 1 ? number : undefined }, hash: '#articles' }
}

function submitSearch() {
  return navigateTo(articlePage(1, search.value.trim()))
}

useSeoMeta({ title: '首页' })
usePageView('home')
</script>

<template>
  <div class="site-width home-page">
    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-copy">
        <h1 id="hero-title">写代码，<br><span>也写日常。</span></h1>
        <p>记录开发实践、工具心得，以及一路上的思考。</p>
        <UButton to="#articles" size="lg" trailing-icon="i-lucide-arrow-down" class="hero-button">浏览文章</UButton>
      </div>
      <div class="hero-art">
        <img src="/images/wind-notes.webp" alt="" width="1200" height="800" fetchpriority="high">
      </div>
    </section>

    <section id="articles" class="articles-section" aria-labelledby="articles-title">
      <div class="articles-heading">
        <div>
          <h2 id="articles-title">{{ query ? '搜索结果' : '最新文章' }}</h2>
          <p v-if="data && !error" aria-live="polite">{{ query ? `“${query}”` : '全部文章' }} · {{ formatCount(data.total) }} 篇</p>
        </div>
        <form action="/" method="get" class="article-search" role="search" @submit.prevent="submitSearch">
          <UInput v-model="search" name="q" type="search" aria-label="搜索文章" placeholder="搜索文章" icon="i-lucide-search" size="lg" maxlength="120" class="search-input" />
          <UButton type="submit" color="neutral" variant="outline" size="lg">搜索</UButton>
        </form>
      </div>

      <div v-if="error" class="empty-state" role="alert">
        <UIcon name="i-lucide-circle-alert" class="empty-icon" />
        <p>文章列表加载失败。</p>
        <UButton variant="soft" @click="refresh()">重试</UButton>
      </div>
      <div v-else-if="status === 'pending'" class="empty-state" role="status">正在加载文章…</div>
      <div v-else-if="!data?.articles.length" class="empty-state">
        <UIcon :name="query ? 'i-lucide-search-x' : 'i-lucide-book-open'" class="empty-icon" />
        <p>{{ query ? '没有找到相关文章。' : '还没有已发布的文章。' }}</p>
        <NuxtLink v-if="query" :to="articlePage(1, '')" class="text-action">查看全部文章 <UIcon name="i-lucide-arrow-right" /></NuxtLink>
      </div>
      <ul v-else class="article-feed">
        <li v-for="article in data.articles" :key="article.id">
          <NuxtLink :to="`/articles/${encodeURIComponent(article.slug)}`" class="article-row">
            <div class="article-meta">
              <time v-if="article.publishedAt" :datetime="article.publishedAt">{{ formatDate(article.publishedAt) }}</time>
              <span><UIcon name="i-lucide-clock-3" /> {{ article.readingMinutes }} 分钟阅读</span>
            </div>
            <div class="article-row-copy">
              <h3>{{ article.title }}</h3>
              <p v-if="article.summary">{{ article.summary }}</p>
            </div>
            <UIcon name="i-lucide-arrow-up-right" class="article-arrow" />
          </NuxtLink>
        </li>
      </ul>

      <nav v-if="data && !error && data.pages > 1" class="pagination" aria-label="文章分页">
        <UButton :to="data.page > 1 ? articlePage(data.page - 1) : undefined" :disabled="data.page === 1" variant="outline" color="neutral" icon="i-lucide-chevron-left">上一页</UButton>
        <span>{{ data.page }} / {{ data.pages }}</span>
        <UButton :to="data.page < data.pages ? articlePage(data.page + 1) : undefined" :disabled="data.page === data.pages" variant="outline" color="neutral" trailing-icon="i-lucide-chevron-right">下一页</UButton>
      </nav>
    </section>
  </div>
</template>
