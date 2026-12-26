<script setup lang="ts">
import { MdEditor, type ExposeParam, type ToolbarNames, type UploadImgCallBack } from 'md-editor-v3'
import 'md-editor-v3/lib/style.css'
import { requestMessage } from '~/utils/blog'

const props = defineProps<{ readonly: boolean }>()
const model = defineModel<string>({ required: true })
const emit = defineEmits<{ blocked: [value: boolean], save: [], ready: [] }>()
const editor = ref<ExposeParam>()
const picker = ref<HTMLInputElement>()
const toolbars: ToolbarNames[] = ['title', 'bold', 'italic', 'quote', '-', 'unorderedList', 'orderedList', 'codeRow', 'code', 'link', 'table', '-', 'revoke', 'next']
const errorText = ref('')
const uploading = ref(false)
const pending = shallowRef<{ files: { file: File, url?: string }[], insert: UploadImgCallBack } | null>(null)

watch(pending, value => emit('blocked', Boolean(value)), { flush: 'sync' })
onMounted(() => emit('ready'))

async function upload() {
  if (!pending.value || uploading.value) return
  const batch = pending.value
  uploading.value = true
  errorText.value = ''
  try {
    const images: { url: string, alt: string, title: string }[] = []
    for (const image of batch.files) {
      if (image.file.size > 8 * 1024 * 1024) throw new Error('image-size')
      if (!image.url) {
        const result = await $fetch('/api/admin/uploads', {
          method: 'POST', body: image.file, headers: { 'content-type': image.file.type || 'application/octet-stream' },
        })
        image.url = result.url
      }
      images.push({ url: image.url, alt: '配图', title: '' })
    }
    batch.insert(images)
    pending.value = null
  } catch (error) {
    errorText.value = error instanceof Error && error.message === 'image-size'
      ? '图片超过 8 MB，请取消后换一张图片。'
      : requestMessage(error, '图片上传失败，请重试。')
  } finally {
    uploading.value = false
  }
}

function queueUpload(files: File[], insert: UploadImgCallBack) {
  if (props.readonly || pending.value || !files.length) return
  pending.value = { files: files.map(file => ({ file })), insert }
  void upload()
}

function pickImages(event: Event) {
  const input = event.target as HTMLInputElement
  queueUpload(Array.from(input.files ?? []), images => {
    const markdown = images.map(image => typeof image === 'string' ? `![配图](${image})` : `![配图](${image.url})`).join('\n')
    editor.value?.insert(() => ({ targetValue: `\n${markdown}\n` }))
  })
  input.value = ''
}

function discard() {
  pending.value = null
  errorText.value = ''
}
</script>

<template>
  <section class="admin-card editor-card" aria-label="Markdown 编辑器">
    <div class="editor-heading">
      <div>
        <h2>正文</h2>
        <p>支持 Markdown，可直接粘贴图片。</p>
      </div>
      <input ref="picker" type="file" accept="image/png,image/jpeg,image/gif,image/webp,image/avif" multiple hidden @change="pickImages">
      <UButton type="button" icon="i-lucide-image-plus" variant="outline" color="neutral" :disabled="readonly || Boolean(pending)" @click="picker?.click()">添加图片</UButton>
    </div>
    <div v-if="uploading" class="upload-notice" role="status">正在上传图片…</div>
    <div v-if="errorText" class="upload-notice" role="alert">
      <p class="field-error">{{ errorText }}</p>
      <div class="upload-actions">
        <UButton type="button" size="xs" variant="soft" :disabled="uploading" @click="upload">重试上传</UButton>
        <UButton type="button" size="xs" variant="ghost" color="neutral" :disabled="uploading" @click="discard">取消上传</UButton>
      </div>
    </div>
    <div class="editor-split">
      <MdEditor ref="editor" v-model="model" editor-id="article-markdown" :toolbars="toolbars" :floating-toolbars="[]"
        :preview="false" :footers="[]" :read-only="readonly" :sanitize="() => ''" placeholder="从这里开始写作…"
        no-mermaid no-katex no-prettier no-highlight :on-upload-img="queueUpload" :on-save="() => emit('save')" />
      <section class="editor-preview" aria-label="实时预览">
        <h3>实时预览</h3>
        <div class="editor-preview-content">
          <MarkdownContent v-if="model.trim()" :source="model" />
          <p v-else class="quiet-text">预览会随正文更新。</p>
        </div>
      </section>
    </div>
  </section>
</template>
