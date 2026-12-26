<script setup lang="ts">
import type { EChartsOption } from 'echarts'
import type { Device, StatsDays } from '#shared/types/blog'
import { formatCount, requestMessage } from '~/utils/blog'

definePageMeta({ layout: 'admin', middleware: 'admin' })
useSeoMeta({ title: '访问统计' })

const days = ref<StatsDays>(7)
const { data, error, status, refresh } = await useFetch('/api/admin/stats', { query: { days }, dedupe: 'cancel' })
const ranges = [7, 30] as const
const deviceMeta: Record<Device, { label: string, color: string }> = {
  mobile: { label: '手机', color: '#2955df' },
  tablet: { label: '平板', color: '#38a99b' },
  desktop: { label: '电脑', color: '#849cfa' },
  unknown: { label: '未知设备', color: '#a8b3c8' },
}
const stats = computed(() => [
  { title: '全站浏览量', key: 'PV', value: data.value?.pv ?? 0, icon: 'i-lucide-eye' },
  { title: '估算访客数', key: 'UV', value: data.value?.uv ?? 0, icon: 'i-lucide-users-round' },
  { title: '文章浏览量', key: '', value: data.value?.articlePv ?? 0, icon: 'i-lucide-file-text' },
])
const trendOption = computed<EChartsOption>(() => ({
  animation: false,
  color: ['#2654dc', '#178e82'],
  grid: { left: 50, right: 20, top: 16, bottom: 32 },
  tooltip: { trigger: 'axis', confine: true },
  xAxis: {
    type: 'category', boundaryGap: false,
    data: data.value?.trend.map(item => item.day.slice(5)) ?? [],
    axisLine: { lineStyle: { color: '#dce3ef' } },
    axisLabel: { color: '#596781' },
  },
  yAxis: { type: 'value', minInterval: 1, axisLabel: { color: '#596781' }, splitLine: { lineStyle: { color: '#e9edf4' } } },
  series: [
    { name: '浏览量', type: 'line', symbolSize: 5, lineStyle: { width: 2 }, areaStyle: { opacity: .08 }, data: data.value?.trend.map(item => item.pv) ?? [] },
    { name: '估算访客数', type: 'line', symbolSize: 5, lineStyle: { width: 2, type: 'dashed' }, data: data.value?.trend.map(item => item.uv) ?? [] },
  ],
}))

const deviceOption = computed<EChartsOption>(() => ({
  animation: false,
  tooltip: { trigger: 'item', confine: true },
  series: [{
    type: 'pie', radius: ['58%', '82%'], label: { show: false }, stillShowZeroSum: false,
    itemStyle: { borderColor: '#fff', borderWidth: 2 },
    data: data.value?.devices.filter(item => item.pv > 0).map(item => ({
      name: deviceMeta[item.device].label, value: item.pv, itemStyle: { color: deviceMeta[item.device].color },
    })) ?? [],
  }],
}))

function percent(pv: number) {
  const total = data.value?.articlePv ?? 0
  return total ? Math.round(pv * 1000 / total) / 10 : 0
}
</script>

<template>
  <div>
    <header class="admin-heading">
      <h1>访问统计</h1>
      <div class="button-group" role="group" aria-label="统计时间范围">
        <button v-for="range in ranges" :key="range" type="button" :aria-pressed="days === range" @click="days = range">近 {{ range }} 天</button>
      </div>
    </header>
    <div v-if="error" class="admin-card admin-empty" role="alert">
      <p>{{ requestMessage(error, '统计加载失败。') }}</p>
      <UButton variant="soft" @click="refresh()">重试</UButton>
    </div>
    <div v-else-if="!data" class="admin-card admin-empty" role="status">正在加载统计…</div>
    <div v-else class="stats-content" :aria-busy="status === 'pending'">
      <dl class="stat-tiles">
        <div v-for="item in stats" :key="item.title" class="admin-card stat-tile">
          <div class="stat-label">
            <dt>{{ item.title }} <span v-if="item.key">{{ item.key }}</span></dt>
            <UIcon :name="item.icon" class="stat-icon" />
          </div>
          <dd>{{ formatCount(item.value) }}</dd>
          <p v-if="item.key === 'UV'">按所选时段内的浏览器去重</p>
        </div>
      </dl>
      <section class="admin-card stat-panel" aria-labelledby="trend-title">
        <div class="stat-heading">
          <h2 id="trend-title">访问趋势</h2>
          <div class="chart-legend">
            <span><i class="trend-pv" /> 浏览量</span>
            <span><i class="trend-uv" /> 估算访客数</span>
          </div>
        </div>
        <TrafficChart :option="trendOption" label="每日浏览量和估算访客数折线图" class="trend-chart" />
        <details class="trend-details">
          <summary>查看每日数据</summary>
          <table class="admin-table">
            <thead><tr><th scope="col">日期</th><th scope="col">浏览量</th><th scope="col">估算访客数</th></tr></thead>
            <tbody><tr v-for="item in data.trend" :key="item.day"><td>{{ item.day }}</td><td>{{ formatCount(item.pv) }}</td><td>{{ formatCount(item.uv) }}</td></tr></tbody>
          </table>
        </details>
      </section>
      <div class="stat-columns">
        <section class="admin-card stat-panel" aria-labelledby="popular-title">
          <div class="stat-heading"><h2 id="popular-title">热门文章</h2><span>浏览量</span></div>
          <p v-if="!data.popular.length" class="stat-empty">暂无文章访问记录。</p>
          <ol v-else class="stats-list">
            <li v-for="(article, index) in data.popular" :key="article.id">
              <span class="stat-rank">{{ index + 1 }}</span>
              <NuxtLink :to="`/articles/${encodeURIComponent(article.slug)}`" class="table-title">{{ article.title }}</NuxtLink>
              <strong>{{ formatCount(article.pv) }}</strong>
            </li>
          </ol>
        </section>
        <section class="admin-card stat-panel" aria-labelledby="sources-title">
          <div class="stat-heading"><h2 id="sources-title">访问来源</h2><span>按文章浏览量</span></div>
          <p v-if="!data.sources.length" class="stat-empty">暂无来源记录。</p>
          <ul v-else class="stats-list sources-list">
            <li v-for="source in data.sources" :key="source.source ?? ''">
              <span>{{ source.source || '直接访问或来源未知' }}</span>
              <strong>{{ formatCount(source.pv) }}</strong>
              <div class="source-track" aria-hidden="true"><div :style="{ width: `${percent(source.pv)}%` }" /></div>
            </li>
          </ul>
        </section>
      </div>
      <section class="admin-card stat-panel" aria-labelledby="device-title">
        <div class="stat-heading"><h2 id="device-title">设备分布</h2><span>按文章浏览量</span></div>
        <p v-if="!data.articlePv" class="stat-empty">暂无设备记录。</p>
        <div v-else class="device-panel">
          <TrafficChart :option="deviceOption" label="文章浏览的设备占比环形图" class="device-chart" />
          <ul class="stats-list device-list">
            <li v-for="item in data.devices" :key="item.device">
              <span class="device-dot" :style="{ background: deviceMeta[item.device].color }" />
              <span>{{ deviceMeta[item.device].label }}</span>
              <strong>{{ formatCount(item.pv) }} · {{ percent(item.pv) }}%</strong>
            </li>
          </ul>
        </div>
      </section>
    </div>
  </div>
</template>
