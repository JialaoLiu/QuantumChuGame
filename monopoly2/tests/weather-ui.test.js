import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../game.js'

function fresh(mode) {
  const g = new Game(mode, ['甲','乙','丙'], { rate: 1, online: () => false, bot: () => false, publish() {} })
  g.show = async (kind, text, ms = 1050, data = {}, decision) => decision?.auto
  return g
}
function give(g, owner, level = 2) {
  const t = g.lots.find(t => t.type === 'big' && g.m.root[t.i] === t.i && t.owner < 0)
  Object.assign(t, { owner, level, building: '大饭店', costs: [t.price, 2000, 3000, 7000, 18000, 40000].slice(0, level + 1), rubble: false })
  return t
}

test('Dubai snapshot countdown is 3,2,1; the street exists only on the day before and is gone after the storm', async () => {
  const g = fresh('dubai'), target = give(g, 1)
  g.nextEvent = 23
  const seen = []
  for (const day of [20, 21, 22]) {
    g.round = day
    await g.cityDawn()
    const s = g.snapshot()
    seen.push({ day, eventIn: s.eventIn, forecast: s.forecast && { ...s.forecast } })
    if (day === 20) { assert.equal(s.eventIn, 3); assert.equal(s.forecast, null) }
    if (day === 21) { assert.equal(s.eventIn, 2); assert.equal(s.forecast, null) }
    if (day === 22) { assert.equal(s.eventIn, 1); assert.equal(s.forecast.day, 23); assert.equal(s.forecast.street, target.name); assert.equal(s.forecast.event, '沙尘暴') }
  }
  assert.equal(seen[0].forecast, null)
  assert.equal(seen[1].forecast, null)
  g.round = 23
  await g.cityDawn()
  const after = g.snapshot()
  assert.equal(after.eventIn, null)
  assert.equal(after.forecast, null)
  assert.equal(target.owner, -1); assert.equal(target.level, 0); assert.equal(target.rubble, true)
  assert.equal(g.nextEvent, 0)
})

test('Venice bubbles get a private omen on day one and the sea monster actually takes that candidate', async () => {
  const g = fresh('venice'), hinted = give(g, 1), other = give(g, 2)
  g.nextEvent = 24
  for (const day of [21, 22]) {
    g.round = day; await g.cityDawn()
    const s = g.snapshot()
    assert.equal(s.eventIn, day === 21 ? 3 : 2)
    assert.equal(s.forecast, null)
    assert.equal(s.omenTarget, null)
  }
  g.round = 23; await g.cityDawn()
  const eve = g.snapshot()
  assert.equal(eve.eventIn, 1)
  assert.equal(eve.forecast.day, 24); assert.equal(eve.forecast.street, null); assert.equal(eve.forecast.event, '水怪')
  assert.ok([hinted.i, other.i].includes(eve.omenTarget))
  const victim = [hinted, other].find(t => t.i === eve.omenTarget), spared = victim === hinted ? other : hinted
  g.round = 24; await g.cityDawn()
  const after = g.snapshot()
  assert.equal(after.eventIn, null); assert.equal(after.forecast, null); assert.equal(after.omenTarget, null)
  assert.equal(victim.owner, -1); assert.equal(victim.level, 0); assert.equal(victim.rubble, true)
  assert.equal(spared.owner >= 0, true); assert.ok(spared.level > 0, 'the other eligible building is not swept')
  assert.equal(g.nextEvent, 0)
})

test('forecast countdown stays concealed from Shanghai/fast and the stalled schedule never reports a negative day', async () => {
  for (const mode of ['std', 'fast']) {
    const g = fresh(mode); g.nextEvent = 5; g.round = 1
    assert.equal(g.snapshot().eventIn, null)
    assert.equal(g.snapshot().forecast ?? null, null)
  }
  const g = fresh('dubai'); g.nextEvent = 20; g.round = 21
  assert.equal(g.snapshot().eventIn, null)
})

test('reannounced or delayed forecasts count down from forecast.day and Venice keeps its hinted target after reload', async () => {
  const { checkpoint, restoreGame } = await import('../saves.js')
  const d = fresh('dubai'), a = give(d, 1), b = give(d, 2)
  d.nextEvent = 23
  for (let day = 20; day <= 22; day++) { d.round = day; await d.cityDawn() }
  const street = d.forecast.street
  for (const t of d.lots) if (t.name === street) Object.assign(t, { owner: -1, level: 0, costs: [], building: null, rubble: true })
  assert.ok(d.lots.some(t => t.owner >= 0 && t.level > 0), 'another street remains eligible')
  d.round = 23; await d.cityDawn()
  assert.equal(d.forecast.day, 24); assert.equal(d.snapshot().eventIn, 1, 'reissued forecast needs a fresh day-1 hint')
  const v = fresh('venice')
  v.nextEvent = 23
  for (let day = 20; day <= 23; day++) { v.round = day; await v.cityDawn() }
  assert.equal(v.forecast, null)
  const hinted = give(v, 1), other = give(v, 2)
  v.round = 24; await v.cityDawn()
  assert.equal(v.forecast.day, 25); assert.equal(v.snapshot().eventIn, 1, 'late forecast counts from its own day')
  const target = v.omenTarget; assert.ok([hinted.i, other.i].includes(target))
  const saved = checkpoint(v), restored = fresh('venice')
  restoreGame(restored, saved)
  assert.equal(restored.omenTarget, target); assert.equal(restored.snapshot().omenTarget, target)
  restored.round = 25; await restored.cityDawn()
  assert.equal(restored.lots[target].owner, -1); assert.equal(restored.nextEvent, 0)
})
