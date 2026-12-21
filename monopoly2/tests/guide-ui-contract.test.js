import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { bag, deck, guideData, shanghaiEvents, weights } from '../game.js'

const read = (name) => readFileSync(new URL('../public/' + name, import.meta.url), 'utf8')
const playSource = read('play.js')
const indexSource = read('index.html')
const pureMatch = playSource.match(/\/\/ \[UI-RULES-PURE-BEGIN\]\r?\n([\s\S]*?)\r?\n\/\/ \[UI-RULES-PURE-END\]/)
assert.ok(pureMatch, 'play.js keeps a DOM-free UI rules block')
const rules = new Function(pureMatch[1] + '\nreturn {' + [
  'GUIDE_CARD_COPY', 'guideCardRows', 'guideCardDetail', 'guideDeckNote', 'guideChanceRows', 'guideCityRow',
  'guideCardSections', 'flattenGuideSections', 'readDeveloperFlag', 'saveDeveloperFlag',
  'createDeveloperState', 'tapDeveloper', 'shouldShowPilot', 'DEVELOPER_STORAGE_KEY',
  'DEVELOPER_STORAGE_VALUE', 'DEVELOPER_TAPS_REQUIRED', 'DEVELOPER_RESET_MS',
].join(',') + '};')()

const money = (n) => '$' + Math.round(n).toLocaleString('en-US')
const EXPECTED = [
  ['block', '路障', 800, 11], ['slow', '乌龟', 800, 8], ['reverse', '转向', 800, 11],
  ['steal', '抢夺', 800, 12], ['free', '免租', 800, 11], ['pardon', '免罪', 800, 11],
  ['remote', '遥控骰子', 1500, 8], ['redirect', '嫁祸', 1500, 4], ['revenge', '复仇', 800, 4],
  ['ally', '同盟', 1500, 2], ['equal', '均贫', 1500, 3], ['coup', '政变', 3000, 5],
  ['frame', '陷害', 3000, 8], ['monster', '怪兽', 5000, 2],
]
const NAMES = EXPECTED.map(([, name]) => name)
const MODES = ['std', 'fast', 'dubai', 'venice']
const snapshotFor = (mode) => ({ mode, shopScale: 1, highRent: mode === 'fast' ? 5000 : 10000 })
const rowsFor = (mode) => rules.guideCardRows(guideData, snapshotFor(mode), money)
const byName = (rows, name) => {
  const row = rows.find((item) => item[0] === name)
  assert.ok(row, 'has guide row ' + name)
  return row
}
const sectionsFor = (mode) => rules.guideCardSections({
  G: guideData, snapshot: snapshotFor(mode), mode, std: mode !== 'fast', money,
})

test('the real draw bag is exactly the 14 action items and the guide renders 14 rows / 100 copies / real prices', () => {
  assert.equal(bag.length, 100)
  assert.deepEqual(deck, EXPECTED.map(([key]) => key))
  assert.deepEqual(Object.keys(guideData.cards), NAMES)
  const counts = bag.reduce((out, key) => ({ ...out, [key]: (out[key] || 0) + 1 }), {})
  for (const [key, name, price, count] of EXPECTED) {
    assert.equal(weights[key], count, key + ' weight')
    assert.equal(counts[key], count, key + ' actual copies in bag')
    assert.deepEqual(guideData.cards[name], [price, count], name + ' guideData entry')
  }
  assert.deepEqual(shanghaiEvents, { 抽卡: 20, 住院: 20, 坐牢: 8, 横财: 16, 罚单: 12, 拆迁队: 12, 劫富济贫: 12 })
  for (const name of ['拆迁队', '沙尘暴', '水怪', '东方明珠', '东方明珠激光', '红色激光']) {
    assert.equal(Object.hasOwn(guideData.cards, name), false, name + ' is not an action item')
    assert.equal(Object.hasOwn(shanghaiEvents, name), name === '拆迁队', name + ' chance classification')
  }
  for (const mode of MODES) {
    const rows = rowsFor(mode)
    assert.deepEqual(rows.map((row) => row[0]), NAMES, mode + ' guide names and order')
    for (const [key, name, basePrice, count] of EXPECTED) {
      const row = byName(rows, name)
      assert.equal(row.length, 3)
      const suffix = row[2].match(/　全桌 (\d+) 张 · (\$[0-9,]+)$/)
      assert.ok(suffix, mode + ' ' + name + ' shows copies and price')
      assert.equal(Number(suffix[1]), count, mode + ' ' + name + ' displayed copies')
      const price = name === '免租' && mode !== 'fast' ? guideData.freeShanghai : basePrice
      assert.equal(suffix[2], money(price), mode + ' ' + name + ' displayed price')
      assert.ok(row[1].length > 0 && row[2].length > suffix[0].length, name + ' has short and detailed copy')
    }
  }
  assert.equal(byName(rowsFor('std'), '免租')[2].split('　').at(-1), '全桌 11 张 · $1,500')
  assert.equal(byName(rowsFor('fast'), '免租')[2].split('　').at(-1), '全桌 11 张 · $800')
})

test('the card page only grids the 14 action items; chance and city events are labelled non-hand sections', () => {
  for (const mode of MODES) {
    const sections = sectionsFor(mode)
    const ids = sections.map((section) => section.id)
    assert.deepEqual(ids, mode === 'fast' ? ['cards', 'chance'] : ['cards', 'chance', 'city'], mode + ' sections')
    assert.equal(sections[0].title, '可入手道具牌（14 种 · 100 张）')
    assert.match(sections[0].note, /牌堆只含这 14 种道具牌，全桌共用 100 张，每人手牌上限 5 张/)
    assert.deepEqual(sections[0].rows.map((row) => row[0]), NAMES, mode + ' card grid is only the real action deck')
    for (const excluded of ['抽卡', '拆迁队', '沙尘暴', '水怪', '东方明珠', '东方明珠激光']) {
      assert.equal(sections[0].rows.some((row) => row[0] === excluded), false, mode + ' card grid excludes ' + excluded)
    }
    assert.equal(sections[1].title, '机会事件（不是手牌）')
    assert.match(sections[1].note, /不会进入手牌，也不在 100 张道具牌堆里/)
    assert.deepEqual(sections[1].rows.map((row) => row[0]), ['拆迁队'])
    if (mode !== 'fast') {
      assert.equal(sections[2].title, '城市事件（不是卡牌）')
      assert.match(sections[2].note, /不是道具牌，不进入牌堆/)
      assert.deepEqual(sections[2].rows.map((row) => row[0]), [mode === 'std' ? '东方明珠' : mode === 'dubai' ? '沙尘暴' : '水怪'])
    }
    const entries = rules.flattenGuideSections(sections)
    assert.equal(entries.length, 14 + (mode === 'fast' ? 1 : 2) + ids.length, mode + ' rows plus section markers only')
    assert.deepEqual(entries.filter((row) => typeof row.section === 'string').map((row) => row.section), ids)
  }
})

test('corrected guide copy keeps every audited rule qualifier and Venice uses the candidate wording', () => {
  const rows = rowsFor('std')
  const text = (name) => byName(rows, name).slice(1).join(' ')
  for (const part of ['机会翻到坐牢', '不能挡罚款', '自己用陷害自囚']) assert.ok(text('免罪').includes(part), '免罪: ' + part)
  for (const part of ['差额至少 $2', '差额的一半', '只动现金', '奇数时双方最终相差 $1']) assert.ok(text('均贫').includes(part), '均贫: ' + part)
  for (const part of ['遥控骰子除外', '不能再被施加乌龟', '遥控骰子可选 1 至 12 步', '不受乌龟限行', '仍消耗一天限行']) assert.ok(text('乌龟').includes(part), '乌龟: ' + part)
  for (const part of ['自己用陷害自囚', '已被转嫁入狱时不能再转', '补税满 $750', '决战保护后的实付租金达到 $10,000', '给房东或其盟友实付零', '第三人可用免租但不能继续转', '大饭店住宿仍由原踩地者承担']) assert.ok(text('嫁祸').includes(part), '嫁祸: ' + part)
  assert.ok(text('嫁祸').includes('$5,000') === false)
  assert.ok(byName(rowsFor('fast'), '嫁祸')[2].includes('决战保护后的实付租金达到 $5,000'))
  for (const part of ['免租时也不触发对方大饭店住宿', '陷害盟友立即解盟', '一方出局同盟结束']) assert.ok(text('同盟').includes(part), '同盟: ' + part)
  for (const part of ['付给原业主', '地契和全部楼层一并过户', '免本次租金及大饭店住宿']) assert.ok(text('政变').includes(part), '政变: ' + part)
  for (const part of ['只能对对手一处有楼地产使用', '无目标时不能打出', '原地主失去地契且无退款', '双格大地两格一起变为无主空地']) assert.ok(text('怪兽').includes(part), '怪兽: ' + part)
  for (const part of ['免本次租金及大饭店住宿', '超时且现金不足会自动用', '托管会结合现金和租金决定是否使用']) assert.ok(text('免租').includes(part), '免租: ' + part)
  const std = sectionsFor('std')
  const dust = sectionsFor('dubai')[2].rows[0]
  const tide = sectionsFor('venice')[2].rows[0]
  const team = sectionsFor('std')[1].rows[0]
  for (const part of ['这是机会事件', '当前租金最高的一处有楼地产', '可能拆到自己的楼', '产权保留', '无楼则无事发生']) assert.ok(team[2].includes(part), '拆迁队: ' + part)
  for (const part of ['仅标准上海图', '首次预定第 20 至 30 天', '有可拆的楼才提前一天闪红光', '保留地契', '22 至 28 天后', '无合格楼就顺延', '实际首次可能晚于第 30 天']) assert.ok(std[2].rows[0][2].includes(part), '东方明珠: ' + part)
  for (const part of ['仅迪拜图', '提前一天随机选一条有楼街道', '全部楼层清空', '原地主失去地契且无补偿', '双格大地两格一起恢复无主空地并按原价待售', '会重新选街并再次预告次日', '第 30 天该街仍无楼则本局不触发，即使别街有楼也不改道', '第 29 天', '第 30 天也不能补发', '不拦路、不停租']) assert.ok(dust[2].includes(part), '沙尘暴: ' + part)
  for (const part of ['仅威尼斯图', '冒泡提示候选，若仍符合条件次日命中', '候选已不再有主有楼', '从届时其他合格地产中随机另选一处', '全部楼层清空', '原地主失去地契且无补偿', '最晚只能命中第 30 天', '当天不再新发预告', '本局不触发']) assert.ok(tide[2].includes(part), '水怪: ' + part)
  assert.equal(tide[2].includes('不锁定'), false)
  assert.equal(tide[2].includes('不透露目标'), false)
  const visible = JSON.stringify({ std, dust, tide, team })
  assert.equal(/AI/.test(visible), false, 'guide UI copy never shows the letters AI')
})

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial))
  let writes = 0
  return {
    getItem(key) { return data.has(key) ? data.get(key) : null },
    setItem(key, value) { writes++; data.set(key, String(value)) },
    get writes() { return writes },
    get data() { return data },
  }
}

test('developer title taps 1-5 are silent, 6-9 count down 4..1, and exact 2000ms still counts', () => {
  const storage = memoryStorage()
  let state = rules.createDeveloperState(rules.readDeveloperFlag(storage))
  const start = 100000
  for (let count = 1; count <= 9; count++) {
    state = rules.tapDeveloper(state, start + (count - 1) * 2000, storage)
    assert.equal(state.enabled, false)
    assert.equal(state.count, count)
    assert.equal(state.hint, count < 6 ? '' : '还有 ' + (10 - count) + ' 步进入超级开发者模式')
  }
  assert.equal(state.hint, '还有 1 步进入超级开发者模式')
  assert.equal(storage.writes, 0, 'no persistence before the tenth tap')
  assert.equal(rules.readDeveloperFlag(storage), false)
})

test('the tenth tap enters developer mode, persists once, survives recreation, and later taps say already enabled', () => {
  const storage = memoryStorage()
  let state = rules.createDeveloperState(rules.readDeveloperFlag(storage))
  let now = 0
  for (let tap = 1; tap <= 9; tap++) { now += 900; state = rules.tapDeveloper(state, now, storage) }
  now += 900
  state = rules.tapDeveloper(state, now, storage)
  assert.deepEqual(state, { enabled: true, count: 10, lastTap: now, hint: '已进入超级开发者模式' })
  assert.equal(storage.writes, 1)
  assert.equal(storage.getItem(rules.DEVELOPER_STORAGE_KEY), rules.DEVELOPER_STORAGE_VALUE)
  assert.equal(storage.getItem(rules.DEVELOPER_STORAGE_KEY), 'true')
  assert.equal(rules.readDeveloperFlag(storage), true)
  state = rules.tapDeveloper(state, now + 999999, storage)
  assert.equal(state.enabled, true)
  assert.equal(state.hint, '你已经是超级开发者了')
  assert.equal(storage.writes, 1, 'already enabled clicks never rewrite storage')
  const restored = rules.createDeveloperState(rules.readDeveloperFlag(storage))
  assert.deepEqual(restored, { enabled: true, count: 0, lastTap: null, hint: '' })
  const afterReload = rules.tapDeveloper(restored, 42, memoryStorage())
  assert.equal(afterReload.hint, '你已经是超级开发者了')
  assert.equal(afterReload.enabled, true)
})

test('a tap gap over 2000ms restarts the streak at one and clears any countdown', () => {
  const storage = memoryStorage()
  let state = rules.createDeveloperState()
  let now = 5000000
  for (let tap = 1; tap <= 6; tap++) { now += 300; state = rules.tapDeveloper(state, now, storage) }
  assert.equal(state.hint, '还有 4 步进入超级开发者模式')
  let next = rules.tapDeveloper(state, now + 2001, storage)
  assert.equal(next.count, 1)
  assert.equal(next.hint, '')
  assert.equal(next.enabled, false)
  assert.equal(storage.writes, 0)
  let silent = rules.createDeveloperState()
  for (let tap = 1; tap <= 5; tap++) silent = rules.tapDeveloper(silent, tap * 100, storage)
  assert.equal(silent.count, 5)
  silent = rules.tapDeveloper(silent, 500 + 2100, storage)
  assert.equal(silent.count, 1)
  for (let tap = 2; tap <= 5; tap++) silent = rules.tapDeveloper(silent, 2600 + tap * 100, storage)
  assert.equal(silent.count, 5)
  assert.equal(silent.hint, '')
  assert.equal(silent.enabled, false)
})

test('storage failures are safe: missing flag reads false and in-session unlock still reports correctly', () => {
  const broken = { getItem() { throw new Error('blocked') }, setItem() { throw new Error('blocked') } }
  assert.equal(rules.readDeveloperFlag(broken), false)
  let state = rules.createDeveloperState(rules.readDeveloperFlag(broken))
  for (let tap = 1; tap <= 10; tap++) state = rules.tapDeveloper(state, tap * 100, broken)
  assert.equal(state.enabled, true)
  assert.equal(state.hint, '已进入超级开发者模式')
  assert.match(rules.tapDeveloper(state, 99999, broken).hint, /已经/)
})

test('pilot visibility is opt-in by developer or existing active pilot, never by disconnect management', () => {
  const base = { developer: false, activePilot: false, viewing: false, hasPlayer: true, out: false, ended: false }
  assert.equal(rules.shouldShowPilot(base), false, 'default hidden')
  assert.equal(rules.shouldShowPilot({ ...base, developer: true }), true, 'stored/entered developer mode shows button')
  assert.equal(rules.shouldShowPilot({ ...base, activePilot: true }), true, 'already active pilot keeps its cancel button')
  assert.equal(rules.shouldShowPilot({ ...base, developer: true, viewing: true }), false)
  assert.equal(rules.shouldShowPilot({ ...base, activePilot: true, ended: true }), false)
  assert.equal(rules.shouldShowPilot({ ...base, activePilot: true, out: true }), false)
  assert.equal(rules.shouldShowPilot({ ...base, developer: true, hasPlayer: false }), false)
  assert.equal('managed' in base, false)
})

test('the page wires default-hidden pilot and inline title hint to the pure helpers without a popup', () => {
  assert.match(indexSource, /<button id="pilot" type="button" aria-pressed="false" hidden>托管<\/button>/)
  assert.match(indexSource, /<b id="devTitle" role="button" tabindex="0">玩法图解<\/b><small id="devHint" aria-live="polite" hidden><\/small>/)
  assert.ok(indexSource.includes("showPilot=shouldShowPilot({developer:developerState.enabled,activePilot:active,viewing,hasPlayer:!!me,out:!!me?.out,ended:snapshot.phase.kind==='end'})"))
  assert.ok(indexSource.includes('pilot.hidden=!showPilot'))
  assert.ok(indexSource.includes('evolvedButton.hidden=!showPilot || !superEnabled()'))
  assert.ok(indexSource.includes('developerState=tapDeveloper(developerState,Date.now(),developerStore)'))
  assert.ok(indexSource.includes('devHint.textContent=developerState.hint'))
  assert.ok(indexSource.includes('devHint.hidden=!developerState.hint'))
  const titleStart = indexSource.indexOf('function tapGuideTitle()')
  assert.ok(titleStart > 0, 'title handler exists')
  assert.equal(/window\.alert|\balert\(|\bconfirm\(|\bprompt\(/.test(indexSource.slice(titleStart, titleStart + 500)), false)
  assert.ok(playSource.includes('flattenGuideSections(guideCardSections({ G, snapshot, mode, std, money }))'))
  assert.equal(playSource.includes("['拆迁队','拆掉一层楼'"), false, 'old inline card-grid event row removed')
})
