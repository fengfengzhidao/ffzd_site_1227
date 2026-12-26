<script setup lang="ts">
import { formatDate } from '~/utils/blog'

definePageMeta({ key: route => route.path })
const slug = String(useRoute().params.slug)
const { data: article, error } = await useFetch(`/api/articles/${encodeURIComponent(slug)}`)

if (error.value || !article.value) {
  const statusCode = error.value?.statusCode ?? 500
  throw createError({ statusCode, fatal: true, message: statusCode === 404 ? '文章不存在。' : '文章暂时无法加载。' })
}

useSeoMeta({ title: article.value.title, description: article.value.summary || undefined })
usePageView('article', slug)
</script>

<template>
  <div v-if="article" class="reading-width reading-page">
    <NuxtLink :to="{ path: '/', hash: '#articles' }" class="text-action"><UIcon name="i-lucide-arrow-left" /> 返回文章列表</NuxtLink>
    <article>
      <header class="article-header">
        <div class="article-meta">
          <time v-if="article.publishedAt" :datetime="article.publishedAt"><UIcon name="i-lucide-calendar-days" /> {{ formatDate(article.publishedAt) }}</time>
          <span><UIcon name="i-lucide-clock-3" /> {{ article.readingMinutes }} 分钟阅读</span>
        </div>
        <h1>{{ article.title }}</h1>
        <p v-if="article.summary">{{ article.summary }}</p>
      </header>
      <MarkdownContent :source="article.markdown" />
    </article>
  </div>
</template>
