import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../game.js'

function fresh(mode) {
  const g = new Game(mode, ['甲', '乙', '丙'], { rate: 1, online: () => false, bot: () => false, publish() {} })
  g.show = async (kind, text, ms = 1050, data = {}, decision) => decision?.auto
  return g
}

function observe(g) {
  const log = []
  const clear = g.clearDeed.bind(g), demolish = g.demolish.bind(g)
  g.clearDeed = async (t, weather) => { log.push({ day: g.round, kind: 'clear', weather, i: t.i }); return clear(t, weather) }
  g.demolish = async (t, weather) => { if (weather) log.push({ day: g.round, kind: 'demolish', weather, i: t?.i }); return demolish(t, weather) }
  return log
}

function giveBuilding(g, owner = 1, level = 2) {
  const t = g.lots.find(t => t.type === 'big' && g.m.root[t.i] === t.i)
  Object.assign(t, { owner, level, building: '大饭店', costs: [t.price, ...[2000, 3000, 7000, 18000, 40000].slice(0, level)], rubble: false })
  return t
}

test('every possible scheduled day 20-30 gets exactly one forecast then one hit on both new maps', async () => {
  for (const mode of ['dubai', 'venice']) for (let firstDay = 20; firstDay <= 30; firstDay++) {
    const g = fresh(mode), log = observe(g), forecasts = [], t = giveBuilding(g)
    g.nextEvent = firstDay
    let afterHit = null
    for (let day = 2; day <= 75; day++) {
      g.round = day
      await g.cityDawn()
      if (g.forecast) forecasts.push({ seen: day, ...g.forecast })
      if (day === firstDay) {
        const hit = g.lots[t.i]
        afterHit = { fields: [hit.owner, hit.level, hit.costs, hit.building, hit.rubble], rows: g.snapshot().lots.filter(row => row[6] === t.i).map(row => [row[0], row[1], row[8]]) }
      }
      // A fresh building after the event must not enable a second occurrence.
      if (day === firstDay + 1) giveBuilding(g)
    }
    const weather = mode === 'dubai' ? '沙尘暴' : '水怪'
    assert.deepEqual(forecasts, [{ seen: firstDay - 1, day: firstDay, street: mode === 'dubai' ? t.name : null, event: weather }], mode + ' forecast day ' + firstDay)
    assert.deepEqual(log.map(e => [e.day, e.kind, e.weather]), [[firstDay, 'clear', weather]], mode + ' single event day ' + firstDay)
    assert.equal(g.nextEvent, 0, mode + ' closes the event schedule after its hit')
    assert.deepEqual(afterHit.fields, [-1, 0, [], null, true], mode + ' clears the whole deed on the hit')
    assert.ok(afterHit.rows.length >= 2 && afterHit.rows.every(row => row[0] === -1 && row[1] === 0 && row[2]), mode + ' shows every shared cell vacant')
  }
})

test('Dubai and Venice expire a missed weather window instead of firing after day 30', async () => {
  for (const mode of ['dubai', 'venice']) {
    const g = fresh(mode), log = observe(g)
    g.nextEvent = 20
    for (let day = 2; day <= 29; day++) { g.round = day; await g.cityDawn(); assert.equal(g.forecast, null) }
    giveBuilding(g) // First eligible building appears at dawn of day 30: too late for a day-30 forecast.
    g.round = 30; await g.cityDawn()
    assert.equal(g.nextEvent, 0, mode + ' closes the missed window on day 30')
    assert.equal(g.forecast, null, mode + ' does not announce a day-31 event')
    for (let day = 31; day <= 50; day++) { g.round = day; await g.cityDawn() }
    assert.deepEqual(log, [], mode + ' never fires outside days 20-30')
    assert.equal(g.forecast, null)
  }
})

test('an emptied Dubai forecast street at day 30 expires instead of being re-announced for day 31', async () => {
  const g = fresh('dubai'), log = observe(g)
  const first = giveBuilding(g, 1, 2)
  const second = g.lots.find(t => t.type === 'big' && g.m.root[t.i] === t.i && t !== first)
  Object.assign(second, { owner: 2, level: 2, building: '商业中心', costs: [second.price, 2000, 3000] })
  g.nextEvent = 30
  for (let day = 2; day <= 28; day++) { g.round = day; await g.cityDawn() }
  g.round = 29; await g.cityDawn()
  assert.equal(g.forecast.day, 30)
  for (const t of g.lots) if (t.name === g.forecast.street) Object.assign(t, { owner: -1, level: 0, costs: [], building: null, rubble: true })
  assert.ok(g.lots.some(t => t.owner >= 0 && t.level > 0), 'another eligible building still exists')
  g.round = 30; await g.cityDawn()
  assert.equal(g.nextEvent, 0); assert.equal(g.forecast, null); assert.deepEqual(log, [])
  for (let day = 31; day <= 45; day++) { g.round = day; await g.cityDawn() }
  assert.deepEqual(log, []); assert.equal(g.forecast, null)
})

test('Shanghai keeps its repeatable laser and only removes one level while ownership stays', async () => {
  const g = fresh('std'), log = observe(g), t = giveBuilding(g, 1, 3)
  g.nextEvent = 20
  for (let day = 2; day <= 60; day++) { g.round = day; await g.cityDawn() }
  assert.equal(log.length, 2)
  assert.deepEqual(log.map(e => [e.kind, e.weather, e.i]), [['demolish', '红色激光', t.i], ['demolish', '红色激光', t.i]])
  assert.equal(log[0].day, 20)
  assert.ok(log[1].day - log[0].day >= 22 && log[1].day - log[0].day <= 28, 'next laser is 22-28 days after the first')
  assert.equal(t.owner, 1, 'laser keeps ownership'); assert.equal(t.level, 1, 'two lasers lower three levels to one'); assert.equal(t.building, '大饭店')
  assert.deepEqual(t.costs, [t.price, 2000])
})
