import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { matches, preview, compatibility, releaseUrl, valid, platforms } from '../src/catalog.js'

const raw = rev => readFileSync(new URL(`../catalog/${rev}.json`, import.meta.url), 'utf8')
const current = JSON.parse(raw(2))
const [local, misa, , , shizuku, extension, module] = current.projects

test('both pinned snapshots pass schema and digest checks', async () => {
  for (const rev of [1, 2]) assert.equal((await preview([[rev, raw(rev)]])).data.revision, rev)
  assert.deepEqual(platforms, ['Windows', 'Android', 'macOS'])
  assert.ok(misa.assets.every(a => !a.file.includes('-TV-')))
})
test('reject broken JSON, unsupported schema, wrong revision and modified content', async () => {
  for (const bad of ['{', JSON.stringify({ ...current, schema_version: 2 }), raw(1), raw(2).replace('LocalSend', 'X')]) {
    const pick = await preview([[2, bad], [1, raw(1)]])
    assert.equal(pick.data.revision, 1)
    assert.ok(pick.fallback)
  }
  assert.equal(await preview([[2, '{'], [1, '{}']]), null)
})
test('filters require platform and architecture on the same asset', () => {
  assert.ok(matches(local, { query: '  LOCAL 文件 ', category: 'tools', platform: 'Windows' }))
  assert.ok(!matches(local, { platform: 'Windows', arch: 'arm64' }))
  assert.ok(matches(local, { platform: 'Android', arch: 'arm64' }))
  assert.ok(!matches(local, { category: 'media' }))
  assert.ok(!matches(shizuku, { arch: 'arm64' }))
})
test('distinguish unknown, wrong arch, missing asset and unverified device', () => {
  assert.match(compatibility(local, 'Windows', 'arm64'), /不匹配/)
  assert.match(compatibility(local, 'macOS', 'x64'), /架构未知/)
  assert.match(compatibility(local, 'Android', 'arm64'), /设备目标未知/)
  assert.match(compatibility(misa, 'Android', 'arm64'), /未验证/)
  assert.match(compatibility({ ...local, assets: [] }, 'Windows', 'x64'), /暂无/)
  assert.match(compatibility(shizuku, 'Windows', 'x64'), /未声明/)
})
test('modules and extensions require hosts and have no outgoing action', () => {
  assert.equal(module.dependency.host, 'LSPosed')
  assert.ok(matches(module, { query: 'lsposed' }))
  for (const p of [extension, module]) {
    assert.equal(releaseUrl(p), null)
    assert.match(compatibility(p, p.platforms[0], 'x64'), /宿主/)
    assert.ok(!valid({ ...current, projects: [{ ...p, dependency: null }] }, 2))
  }
})
test('release destinations are pinned by project, owner and tag', () => {
  for (const change of [{ repo: 'other/repo' }, { tag: '../download/file' }, { tag: 'v1.17.0?x' }]) {
    assert.equal(releaseUrl({ ...local, source: { ...local.source, ...change } }), null)
  }
  assert.equal(releaseUrl(local), 'https://github.com/localsend/localsend/releases/tag/v1.17.0')
})
