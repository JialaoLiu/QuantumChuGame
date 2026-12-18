import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const lounge = fs.readFileSync(path.join(root, 'public/lounge.js'), 'utf8')
const credits = fs.readFileSync(path.join(root, 'public/audio/CREDITS.md'), 'utf8')
const server = fs.readFileSync(path.join(root, 'server.js'), 'utf8')
const LISTS = {
  dubai: ['db-footsteps-sand','db-coffee-hookah','db-desert-sands','db-mystic-crayon','db-desert-winds','db-celestial-sands','db-goldfinch','db-low-whistle','db-eastern-wind'],
  venice: ['vn-spring-strings','vn-two-mandolins','vn-autumn-strings','vn-spring-accordion','vn-polka','vn-autumn-accordion','vn-boat-song-1','vn-boat-song-2','vn-gondola-song'],
}

test('Dubai and Venice rotations contain exactly their own nine masters and no Shanghai tracks', () => {
  const block = lounge.slice(lounge.indexOf('const rotations = {'), lounge.indexOf('const cityFinale'))
  for (const [city, names] of Object.entries(LISTS)) {
    const line = block.split('\n').find(x => x.trimStart().startsWith(city + ':'))
    assert.ok(line, city + ' rotation exists')
    const listed = [...line.matchAll(/'((?:db|vn|sh)-[a-z0-9-]+)'/g)].map(m => m[1])
    assert.deepEqual(listed, names, city + ' first-round order')
    assert.equal(listed.length, 9)
    assert.ok(listed.every(n => n.startsWith(city === 'dubai' ? 'db-' : 'vn-')))
    assert.equal(/\b(?:velvet|lobby|cafe|barbara|blue|walk|finale|sh-)/.test(line), false, city + ' must not contain Shanghai/legacy tracks')
    for (const name of names) {
      const file = path.join(root, 'public/audio', name + '.mp3')
      assert.ok(fs.statSync(file).size > 500000, name + ' game master is bundled')
      assert.ok(credits.includes('public/audio/' + name + '.mp3'), name + ' credited')
      assert.ok(server.includes(name), name + ' served by allowlist')
    }
  }
  assert.match(lounge, /const CROSSFADE = 3\.5/ )
  assert.match(lounge, /if\(!usesStandaloneFinale\(\)\)return announceCityFinale\(\)/)
  assert.match(lounge, /dubai: 'db-eastern-wind', venice: 'vn-gondola-song'/)
  assert.match(lounge, /scheduleFadeIn\(fade\.gain,start,blend\)/)
  assert.match(lounge, /scheduleFadeOut\(song\.fade\.gain,start,blend/)
})

test('city music credits list authors, sources, permissive licenses, edits and measurements for all 18', () => {
  const section = credits.slice(credits.indexOf('## 迪拜、威尼斯新增'), credits.indexOf('## 决战号角'))
  for (const name of [...LISTS.dubai, ...LISTS.venice]) {
    const line = section.split('\n').find(x => x.includes('public/audio/' + name + '.mp3'))
    assert.ok(line, name + ' detailed entry')
  }
  assert.equal((section.match(/^  - 出处：https:\/\//gm) || []).length, 18)
  assert.equal((section.match(/^  - 授权：\*\*(?:CC BY 4\.0|CC BY 3\.0|CC0 1\.0|Public domain)\*\*/gm) || []).length, 18)
  assert.equal((section.match(/实测 \*\*-16\.[0-9] LUFS \/ -[0-9.]+ dBTP\*\*/g) || []).length, 18)
  assert.equal((section.match(/制作（已修改原录音）/g) || []).length, 18)
  assert.equal(/\b(?:CC[ -]?BY[ -]?(?:NC|ND|SA)|\bNC\b|\bND\b)/i.test(section), false)
})
