<script setup lang="ts">
import type { AdminArticle } from '#shared/types/blog'
import { requestMessage } from '~/utils/blog'

definePageMeta({ layout: 'admin', middleware: 'admin' })
const id = String(useRoute().params.id)
const creating = id === 'new'
useSeoMeta({ title: creating ? '新建文章' : '编辑文章' })

let initial: AdminArticle | undefined
if (!creating) {
  const { data, error } = await useFetch(`/api/admin/articles/${id}`)
  if (error.value || !data.value) throw createError({ statusCode: error.value?.statusCode ?? 500, fatal: true })
  initial = data.value
}

const fields = reactive({ title: initial?.title ?? '', summary: initial?.summary ?? '', markdown: initial?.markdown ?? '' })
const original = ref(JSON.stringify(fields))
const dirty = computed(() => original.value !== JSON.stringify(fields))
const article = ref(initial)
const saving = ref<'save' | 'publish' | null>(null)
const isLoading = ref(true)
const uploadPending = ref(false)
const errorText = ref('')
const published = computed(() => article.value?.status === 'published')
const toast = useToast()

function warnBeforeExit(event: BeforeUnloadEvent) {
  if (dirty.value || uploadPending.value) event.preventDefault()
}

onMounted(() => window.addEventListener('beforeunload', warnBeforeExit))
onBeforeUnmount(() => window.removeEventListener('beforeunload', warnBeforeExit))
onBeforeRouteLeave(() => {
  if (dirty.value || uploadPending.value) return window.confirm('离开后会丢失当前未保存的修改。确定离开？')
})

async function save(publish: boolean) {
  if (saving.value || uploadPending.value || isLoading.value) return
  errorText.value = ''
  if (!fields.title.trim()) {
    errorText.value = '请输入文章标题。'
    return
  }
  if ((publish || published.value) && !fields.markdown.trim()) {
    errorText.value = '请输入正文。'
    return
  }

  saving.value = publish ? 'publish' : 'save'
  try {
    const body = { ...fields, publish }
    const result = creating
      ? await $fetch('/api/admin/articles', { method: 'POST', body })
      : await $fetch(`/api/admin/articles/${id}`, { method: 'PUT', body })
    article.value = result
    original.value = JSON.stringify(fields)
    toast.add({ title: publish ? '文章已发布。' : result.status === 'published' ? '修改已生效。' : '草稿已保存。', color: 'success' })
    if (publish) await navigateTo('/admin', { replace: true })
    else if (creating) await navigateTo(`/admin/articles/${result.id}`, { replace: true })
  } catch (error) {
    errorText.value = requestMessage(error, '保存失败，请重试。')
  } finally {
    saving.value = null
  }
}
</script>

<template>
  <div>
    <NuxtLink to="/admin" class="text-action editor-back"><UIcon name="i-lucide-arrow-left" /> 文章管理</NuxtLink>
    <header class="admin-heading">
      <div class="editor-title">
        <h1>{{ creating ? '新建文章' : '编辑文章' }}</h1>
        <UBadge v-if="article" :color="published ? 'success' : 'neutral'" variant="soft">{{ published ? '已发布' : '草稿' }}</UBadge>
      </div>
      <div v-if="published && article" class="admin-heading-actions">
        <UButton :to="`/articles/${encodeURIComponent(article.slug)}`" target="_blank" color="neutral" variant="outline" trailing-icon="i-lucide-external-link">查看文章</UButton>
      </div>
    </header>
    <form class="editor-form" @submit.prevent="save(false)">
      <section class="admin-card article-fields" aria-label="文章信息">
        <UFormField label="标题" name="title" required>
          <UInput v-model="fields.title" class="w-full" size="lg" placeholder="输入文章标题" maxlength="120" required :disabled="Boolean(saving) || isLoading" />
        </UFormField>
        <UFormField label="摘要" name="summary" hint="选填，留空时从正文提取">
          <UTextarea v-model="fields.summary" class="w-full" :rows="2" placeholder="输入文章摘要" maxlength="220" :disabled="Boolean(saving) || isLoading" />
        </UFormField>
      </section>
      <ClientOnly>
        <EditorBody v-model="fields.markdown" :readonly="Boolean(saving)" @blocked="uploadPending = $event" @save="save(false)" @ready="isLoading = false" />
        <template #fallback><div class="admin-card admin-empty" role="status">正在加载编辑器…</div></template>
      </ClientOnly>
      <div class="editor-save">
        <p v-if="errorText" class="field-error" role="alert">{{ errorText }}</p>
        <p v-else-if="dirty" class="quiet-text" role="status">有未保存的修改</p>
        <div class="editor-save-actions">
          <UButton v-if="!published" type="submit" variant="outline" color="neutral" :loading="saving === 'save'" :disabled="Boolean(saving) || uploadPending || isLoading">保存草稿</UButton>
          <UButton v-if="!published" type="button" icon="i-lucide-send" :loading="saving === 'publish'" :disabled="Boolean(saving) || uploadPending || isLoading" @click="save(true)">发布文章</UButton>
          <UButton v-else type="submit" icon="i-lucide-save" :loading="saving === 'save'" :disabled="Boolean(saving) || uploadPending || isLoading">保存修改</UButton>
        </div>
      </div>
    </form>
  </div>
</template>
