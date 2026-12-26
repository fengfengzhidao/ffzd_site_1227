<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()
const title = computed(() => props.error.statusCode === 404 ? '找不到这个页面' : '页面暂时无法打开')
useSeoMeta({ title })
</script>

<template>
  <UApp>
    <NuxtLayout name="default">
      <div class="site-width error-page">
        <UIcon :name="error.statusCode === 404 ? 'i-lucide-file-question-mark' : 'i-lucide-circle-alert'" class="empty-icon" />
        <h1>{{ title }}</h1>
        <p v-if="error.statusCode === 404">链接可能有误，或文章已被删除。</p>
        <UButton icon="i-lucide-arrow-left" @click="clearError({ redirect: '/' })">返回首页</UButton>
      </div>
    </NuxtLayout>
  </UApp>
</template>
