<script setup lang="ts">
import { requestMessage } from '~/utils/blog'

definePageMeta({ layout: false })
useSeoMeta({ title: '管理员登录' })
const { data: session } = await useFetch('/api/admin/session')
if (session.value?.admin) await navigateTo('/admin', { replace: true })

const fields = reactive({ username: '', password: '' })
const pending = ref(false)
const ready = ref(false)
const errorText = ref('')
onMounted(() => { ready.value = true })

async function login() {
  if (pending.value) return
  pending.value = true
  errorText.value = ''
  try {
    await $fetch('/api/admin/login', { method: 'POST', body: fields })
    await navigateTo('/admin')
  } catch (error) {
    errorText.value = requestMessage(error, '登录失败，请稍后重试。')
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <main class="login-page">
    <div class="login-wrap">
      <div class="login-brand"><SiteBrand /></div>
      <div class="login-card">
        <h1>管理员登录</h1>
        <UAlert v-if="session?.configured === false" color="info" variant="soft" icon="i-lucide-info" title="首次使用" class="login-notice">
          <template #description>在项目终端运行 <code>npm run admin:setup</code> 设置账号和密码。</template>
        </UAlert>
        <form class="login-form" @submit.prevent="login">
          <UFormField label="账号" name="username" required>
            <UInput v-model="fields.username" class="block w-full" autocomplete="username" maxlength="48" required size="lg" :disabled="!ready" />
          </UFormField>
          <UFormField label="密码" name="password" required>
            <UInput v-model="fields.password" type="password" class="block w-full" autocomplete="current-password" maxlength="256" required size="lg" :disabled="!ready" />
          </UFormField>
          <p v-if="errorText" class="field-error" role="alert">{{ errorText }}</p>
          <UButton type="submit" size="lg" block :loading="pending" :disabled="!ready">登录</UButton>
        </form>
      </div>
      <NuxtLink to="/" class="text-action"><UIcon name="i-lucide-arrow-left" /> 返回博客</NuxtLink>
    </div>
  </main>
</template>
