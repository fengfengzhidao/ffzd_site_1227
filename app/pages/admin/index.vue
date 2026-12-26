<script setup lang="ts">
import { formatDate, requestMessage } from '~/utils/blog'

definePageMeta({ layout: 'admin', middleware: 'admin' })
useSeoMeta({ title: '文章管理' })

const { data: articles, error, refresh } = await useFetch('/api/admin/articles')
const filter = ref<'all' | 'draft' | 'published'>('all')
const shown = computed(() => (articles.value ?? []).filter(article => filter.value === 'all' || article.status === filter.value))
const filters = [
  { value: 'all', label: '全部' },
  { value: 'published', label: '已发布' },
  { value: 'draft', label: '草稿' },
] as const

const selected = ref<{ id: string, title: string } | null>(null)
const dialog = ref(false)
const deleting = ref(false)
const deleteError = ref('')
const toast = useToast()

function chooseDelete(article: { id: string, title: string }) {
  selected.value = article
  deleteError.value = ''
  dialog.value = true
}

async function remove() {
  if (!selected.value || deleting.value) return
  deleting.value = true
  deleteError.value = ''
  try {
    await $fetch(`/api/admin/articles/${selected.value.id}`, { method: 'DELETE' })
    dialog.value = false
    toast.add({ title: '文章已删除。', color: 'success' })
    await refresh()
  } catch (error) {
    deleteError.value = requestMessage(error, '删除失败，请重试。')
  } finally {
    deleting.value = false
  }
}
</script>

<template>
  <div>
    <header class="admin-heading">
      <h1>文章管理</h1>
      <UButton to="/admin/articles/new" icon="i-lucide-plus" size="lg">新建文章</UButton>
    </header>
    <section class="admin-card" aria-label="文章列表">
      <div class="admin-card-actions">
        <div class="button-group" role="group" aria-label="按状态筛选">
          <button v-for="item in filters" :key="item.value" type="button" :aria-pressed="filter === item.value" @click="filter = item.value">{{ item.label }}</button>
        </div>
      </div>
      <div v-if="error" class="admin-empty" role="alert">
        <p>{{ requestMessage(error, '文章列表加载失败。') }}</p>
        <UButton variant="soft" @click="refresh()">重试</UButton>
      </div>
      <div v-else-if="!shown.length" class="admin-empty">
        <UIcon name="i-lucide-files" class="empty-icon" />
        <p>{{ filter === 'published' ? '没有已发布的文章。' : filter === 'draft' ? '没有草稿。' : '还没有文章。' }}</p>
      </div>
      <div v-else class="table-scroll">
        <table class="admin-table">
          <thead><tr><th scope="col">标题</th><th scope="col">状态</th><th scope="col">最后更新</th><th scope="col">操作</th></tr></thead>
          <tbody>
            <tr v-for="article in shown" :key="article.id">
              <td><NuxtLink :to="`/admin/articles/${article.id}`" class="table-title">{{ article.title }}</NuxtLink></td>
              <td><UBadge :color="article.status === 'published' ? 'success' : 'neutral'" variant="soft">{{ article.status === 'published' ? '已发布' : '草稿' }}</UBadge></td>
              <td><time :datetime="article.updatedAt">{{ formatDate(article.updatedAt) }}</time></td>
              <td class="table-actions">
                <UButton :to="`/admin/articles/${article.id}`" variant="ghost" size="sm">编辑</UButton>
                <UButton color="error" variant="ghost" size="sm" @click="chooseDelete(article)">删除</UButton>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
    <UModal v-model:open="dialog" title="删除文章" :dismissible="!deleting">
      <template #body>
        <p class="delete-message">确定删除《{{ selected?.title }}》？删除后原链接将无法打开。</p>
        <p v-if="deleteError" class="field-error" role="alert">{{ deleteError }}</p>
      </template>
      <template #footer>
        <UButton color="neutral" variant="outline" :disabled="deleting" @click="dialog = false">取消</UButton>
        <UButton color="error" :loading="deleting" @click="remove">确认删除</UButton>
      </template>
    </UModal>
  </div>
</template>
