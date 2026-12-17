<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick, reactive } from 'vue'
import { invoke, isTauri } from '@tauri-apps/api/core'
import { preview, releaseUrl, matches, compatibility, platforms, kinds, arches } from './catalog.js'
import latest from '../catalog/2.json?raw'
import previous from '../catalog/1.json?raw'
import Icon from './Icon.vue'

const native = isTauri()
const snapshot = ref(null)
const ready = ref(false)
const data = computed(() => snapshot.value?.data)
const selected = ref(null)
const dialog = ref(null)
const search = ref(null)
const error = ref('')
const offline = ref(!navigator.onLine)
const filters = reactive({ query: '', category: '', platform: '', arch: '' })
const target = reactive({ platform: '', arch: '' })
const categories = computed(() => [{ id: '', name: '全部项目' }, ...data.value.categories])
const count = id => data.value.projects.filter(p => !id || p.category === id).length
const results = computed(() => data.value.projects.filter(p => matches(p, filters)))
const stale = computed(() => Date.now() - Date.parse(data.value.generated_at) > 90 * 86400000)

function reset() {
  Object.assign(filters, { query: '', category: '', platform: '', arch: '' })
  search.value.focus()
}
function connectivity() { offline.value = !navigator.onLine }
function shortcut(event) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k' && !dialog.value?.open) {
    event.preventDefault()
    search.value?.focus()
  }
}
onMounted(async () => {
  window.addEventListener('offline', connectivity)
  window.addEventListener('online', connectivity)
  window.addEventListener('keydown', shortcut)
  try {
    snapshot.value = native ? await invoke('catalog') : await preview([[2, latest], [1, previous]])
  } catch { snapshot.value = null }
  ready.value = true
})
onUnmounted(() => {
  window.removeEventListener('offline', connectivity)
  window.removeEventListener('online', connectivity)
  window.removeEventListener('keydown', shortcut)
})

async function show(project) {
  selected.value = project
  error.value = ''
  const runtime = snapshot.value.runtime
  target.platform = filters.platform || runtime?.platform || ''
  target.arch = filters.arch || (target.platform === runtime?.platform ? runtime?.arch : '') || ''
  await nextTick()
  dialog.value.showModal()
  dialog.value.scrollTop = 0
}
async function openRelease() {
  const url = releaseUrl(selected.value)
  if (!url || offline.value) return
  try {
    if (native) await invoke('open_release', { id: selected.value.id })
    else window.open(url, '_blank', 'noopener,noreferrer')
  } catch { error.value = '无法打开系统浏览器，请稍后重试。' }
}
</script>

<template>
  <p v-if="!data" class="empty" role="status">{{ ready ? '没有可用的目录版本，无法显示项目。' : '正在校验目录…' }}</p>
  <div v-else class="shell">
    <aside>
      <div class="brand"><b>T</b> Timo Store</div>
      <nav aria-label="分类">
        <h2>项目分类</h2>
        <button v-for="c in categories" :key="c.id" :aria-pressed="filters.category === c.id"
          @click="filters.category = c.id">
          <Icon :name="c.id || 'all'" />{{ c.name }}<small>{{ count(c.id) }}</small>
        </button>
      </nav>
      <footer>内置目录 · r{{ data.revision }}<br>更新于 {{ data.generated_at.slice(0,10) }}</footer>
    </aside>
    <main>
      <div class="toolbar">
        <div class="search">
          <Icon name="search" />
          <input type="search" ref="search" v-model="filters.query" placeholder="搜索项目、用途或宿主" aria-label="搜索项目">
          <kbd v-if="!filters.query">Ctrl K</kbd>
        </div>
        <div class="filters">
          <select aria-label="平台" v-model="filters.platform">
            <option value="">全部平台</option><option v-for="os in platforms" :key="os">{{ os }}</option>
          </select>
          <select aria-label="架构" v-model="filters.arch">
            <option value="">全部架构</option><option v-for="arch in arches" :key="arch">{{ arch }}</option>
          </select>
          <select class="mobile" aria-label="分类" v-model="filters.category">
            <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </div>
      </div>
      <div role="status">
        <p v-if="offline">当前离线，正在浏览本地目录。联网后可查看发布页。</p>
        <p v-if="snapshot.fallback">新版目录无效，已回退至 r{{ data.revision }} · {{ data.generated_at.slice(0,10) }}</p>
        <p v-if="stale">目录已超过 90 天未更新，版本信息可能过期。</p>
        <p v-if="filters.arch">只显示收录资源中明确匹配该架构的项目。</p>
      </div>
      <header>
        <h1>{{ categories.find(c => c.id === filters.category).name }}</h1>
        <span aria-live="polite">{{ results.length }} 项</span>
        <button v-if="Object.values(filters).some(Boolean)" class="clear" @click="reset">清除筛选</button>
      </header>
      <ul>
        <li v-for="project in results" :key="project.id">
          <button class="row" @click="show(project)" aria-haspopup="dialog">
            <span class="tile"><Icon :name="project.id" /></span>
            <span class="copy">
              <strong>{{ project.name }}</strong><small v-if="!project.source">测试数据 · {{ kinds[project.kind] }}</small>
              <span class="summary">{{ project.summary }}</span>
            </span>
            <span class="platform">{{ project.platforms.join(' · ') || '平台未知' }}</span>
            <Icon name="right" />
          </button>
        </li>
      </ul>
      <p v-if="!results.length" class="empty">没有匹配的项目，请更换关键词或清除筛选。</p>
    </main>
    <dialog ref="dialog" aria-labelledby="name" @close="selected = null">
      <template v-if="selected">
        <header>
          <span class="tile"><Icon :name="selected.id" /></span>
          <div><h1 id="name">{{ selected.name }}</h1>
            <span>{{ kinds[selected.kind] }} · {{ selected.source?.tag ?? '测试数据' }}</span>
          </div>
          <button aria-label="关闭详情" autofocus @click="dialog.close()"><Icon name="close" /></button>
        </header>
        <p>{{ selected.summary }}</p>
        <p>声明平台　{{ selected.platforms.join(' · ') || '未知' }}</p>
        <section v-if="selected.dependency">
          <strong>需宿主，无法独立运行</strong>
          <p>宿主　{{ selected.dependency.host }}　·　版本范围 {{ selected.dependency.versions || '未知' }}</p>
          <p>作用范围　{{ selected.dependency.scope || '未知' }}</p>
          <p>仅用于演示依赖关系，未核实上游和发布资源。</p>
        </section>
        <template v-else>
          <button class="primary" v-if="releaseUrl(selected)" :disabled="offline" @click="openRelease">
            {{ offline ? '离线，无法查看发布页' : '查看 GitHub Releases' }}<Icon name="link" />
          </button>
          <p v-if="error" role="alert">{{ error }}</p>
        </template>
        <section>
          <h2>兼容性对照</h2>
          <p v-if="snapshot.runtime">客户端运行目标 · {{ snapshot.runtime.platform || '未知' }} / {{ snapshot.runtime.arch || '未知' }}</p>
          <div class="filters">
            <select v-model="target.platform" aria-label="对照平台">
              <option value="">选择平台</option><option v-for="os in platforms" :key="os">{{ os }}</option>
            </select>
            <select v-model="target.arch" aria-label="对照架构">
              <option value="">选择架构</option><option v-for="arch in arches" :key="arch">{{ arch }}</option>
            </select>
          </div>
          <p role="status">{{ compatibility(selected, target.platform, target.arch) }}</p>
        </section>
        <section v-if="selected.source">
          <h2>收录的发布资源</h2>
          <p>{{ selected.source.repo }} · {{ selected.source.published }} · {{ selected.source.license }}</p>
          <p v-if="selected.id === 'misatv'">Android 10 及以上 · 仅列全功能版</p>
          <ul>
            <li class="asset" v-for="a in selected.assets" :key="a.file">
              <strong>{{ a.platform }} · {{ a.arch || '架构未知' }} · {{ a.target || '设备目标未知' }}</strong>
              <span>{{ a.file }} · {{ (a.bytes / 1048576).toFixed(1) }} MiB</span>
            </li>
          </ul>
        </section>
      </template>
    </dialog>
  </div>
</template>
