import review from '../catalog/review.json' with { type: 'json' }

export const platforms = ['Windows', 'Android', 'macOS']
export const arches = ['x64', 'arm64', 'armv7']
export const kinds = { app: '独立应用', extension: '非独立扩展', module: 'LSPosed 模块' }

export function releaseUrl(project) {
  const s = project.source
  if (!s || project.kind !== 'app') return null
  const url = `https://github.com/${s.repo}/releases/tag/${s.tag}`
  return review.releases[project.id] === url ? url : null
}

export function valid(data, revision) {
  if (!data || data.schema_version !== 1 || data.revision !== revision ||
      !Number.isFinite(Date.parse(data.generated_at)) ||
      !Array.isArray(data.categories) || !Array.isArray(data.projects) || !data.projects.length) return false
  const ids = new Set()
  return data.projects.every(p => {
    if (!p.id || ids.has(p.id) || !p.name || !p.summary || !Object.hasOwn(kinds, p.kind) ||
        !data.categories.some(c => c.id === p.category) || !Array.isArray(p.assets) ||
        !Array.isArray(p.platforms) || !p.platforms.every(os => platforms.includes(os))) return false
    ids.add(p.id)
    if (p.kind !== 'app') return !p.source && !p.assets.length && !!p.dependency?.host &&
      (p.kind !== 'module' || p.dependency.host === 'LSPosed')
    return !!releaseUrl(p) && !!p.source.license && p.assets.every(a =>
      p.platforms.includes(a.platform) && (a.arch === null || arches.includes(a.arch)) &&
      (a.target === null || ['桌面', '全功能版'].includes(a.target)) && a.file && a.bytes > 0)
  })
}

// Browser preview uses the same immutable reviewed bytes as the desktop app.
export async function preview(snapshots) {
  for (const [index, [rev, raw]] of snapshots.entries()) {
    try {
      const data = JSON.parse(raw)
      if (!valid(data, rev)) continue
      const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw))
      const hex = Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('')
      if (hex === review.digests[rev]) return { data, fallback: index > 0 }
    } catch { /* Continue with the last known good revision. */ }
  }
  return null
}

export function matches(p, { query = '', platform = '', category = '', arch = '' }) {
  const text = [p.name, p.summary, p.dependency?.host, p.source?.repo, kinds[p.kind]].join(' ').toLowerCase()
  return (!category || p.category === category) &&
    (!platform || p.platforms.includes(platform)) &&
    (!arch || p.assets.some(a => (!platform || a.platform === platform) && a.arch === arch)) &&
    query.trim().toLowerCase().split(/\s+/).every(word => text.includes(word))
}

export function compatibility(project, platform, arch) {
  if (!platform) return '未选择平台，兼容性未知'
  if (!project.platforms.includes(platform)) return '项目未声明支持此平台'
  if (project.kind !== 'app') return '需宿主才能运行，兼容性未知'
  const assets = project.assets.filter(a => a.platform === platform)
  if (!assets.length) return '此平台暂无已收录的资源'
  if (!arch) return '未选择架构，兼容性未知'
  const exact = assets.filter(a => a.arch === arch)
  if (!exact.length) return assets.some(a => !a.arch) ? '资源架构未知，无法判断兼容性' : '已收录资源的架构不匹配'
  return exact.some(a => a.target) ? '平台与架构匹配，实际兼容性未验证' : '平台与架构匹配，设备目标未知'
}
