import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Game } from '../game.js'
import { checkpoint, restoreGame } from '../saves.js'

const HOSPITAL_MODES = ['std', 'dubai', 'venice']
const NAMES = ['甲', '乙', '丙']

function fresh(mode = 'std', {
  n = 3, online = () => true, bot = () => false, pilot = () => false, rate = 1,
  opening = 60000, duelRound = 25,
} = {}) {
  const g = new Game(mode, NAMES.slice(0, n), {
    rate, opening, duelRound, online, bot, pilot, publish() {}, checkpoint() {},
  })
  g.show = async (kind, text, ms, data = {}, decision) => decision?.auto
  return g
}

function moveToHospital(g, p) {
  const tile = g.lots.find((t) => t.type === 'hospital')
  assert.ok(tile, g.mode + ' has a hospital tile')
  p.pos = tile.i
  p.from = g.m.links[tile.i][0]
}

// Run the actual two statements emitted by public/index.html's inline renderer
// without a DOM, so the stale-key regression cannot pass by duplicating a mock.
const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8')
const mergeSource = html.match(
  /Object\.assign\(p, m\.players\[i\]\)\r?\n\s*(p\.stay = m\.players\[i\]\.stay \?\? null)/,
)
assert.ok(mergeSource, 'renderState keeps its explicit stay synchronization')
const mergePlayer = new Function('p', 'm', 'i', 'Object.assign(p, m.players[i]);' + mergeSource[1])

test('natural hospital timeline lasts one rest turn, then releases and clears the merged client cache', async () => {
  for (const mode of HOSPITAL_MODES) {
    const g = fresh(mode)
    const p = g.players[0]
    const seen = { rest: [], releases: [], admitted: null, finalRoll: null }
    let p0Rolls = 0
    assert.equal(p.stay, null)
    assert.equal(Object.hasOwn(g.snapshot().players[0], 'stay'), true)
    assert.equal(g.snapshot().players[0].stay, null)

    g.show = async (kind, text, ms, data = {}, decision) => {
      if (kind === 'result' && text === p.name + ' 休息一天') {
        const view = g.snapshot().players[0]
        seen.rest.push({ pos: p.pos, skip: p.skip, stay: p.stay, snapshotStay: view.stay })
      }
      if (data.release) seen.releases.push({ text, pos: p.pos, stay: p.stay, skip: p.skip })
      return decision?.auto
    }
    g.roll = async (player) => {
      if (player.i !== 0) return null
      p0Rolls++
      if (p0Rolls === 1) {
        assert.equal(player.stay, null)
        moveToHospital(g, player)
        player.cash = 10000
        await g.hospital(player)
        assert.equal(player.skip, 1)
        assert.equal(player.stay, 'hospital')
        seen.admitted = { ...g.snapshot().players[0] }
        return null
      }
      const view = g.snapshot().players[0]
      seen.finalRoll = {
        round: g.round, pos: player.pos, from: player.from, stay: player.stay, skip: player.skip,
        snapshotStay: view.stay, hasStay: Object.hasOwn(view, 'stay'), lot: g.lot(player.pos).type,
      }
      g.closed = true
      return null
    }

    await g.run()

    assert.equal(p0Rolls, 2, mode + ': admission roll and released same-turn roll only')
    assert.equal(g.round, 3, mode + ': one intervening rest turn passes before release')
    assert.equal(seen.rest.length, 1, mode + ': exactly one rest turn')
    assert.deepEqual(seen.rest[0], { pos: g.lots.find((t) => t.type === 'hospital').i, skip: 0, stay: 'hospital', snapshotStay: 'hospital' }, mode + ': still legitimately hospitalized while resting')
    assert.equal(seen.releases.length, 1, mode + ': exactly one release walk')
    assert.match(seen.releases[0].text, /出院/)
    assert.equal(seen.releases[0].stay, 'hospital', mode + ': status is present before the release animation resolves')
    assert.equal(seen.finalRoll.round, 3, mode + ': released on the third personal turn')
    assert.equal(seen.finalRoll.skip, 0)
    assert.equal(seen.finalRoll.stay, null)
    assert.equal(seen.finalRoll.snapshotStay, null)
    assert.equal(seen.finalRoll.hasStay, true, mode + ': authoritative snapshot carries explicit null')
    assert.notEqual(seen.finalRoll.lot, 'hospital')
    assert.ok(g.m.links[p.pos].includes(p.from), mode + ': returned to a legal junction connection')
    assert.ok(g.paths(p, 1).length > 0, mode + ': can roll immediately after release')
    assert.equal(p.stay, null)
    assert.equal(p.skip, 0)

    const admitted = seen.admitted
    assert.equal(admitted.stay, 'hospital')
    const released = g.snapshot().players[0]
    assert.equal(released.stay, null)
    assert.equal(Object.hasOwn(released, 'stay'), true)

    // Cached player object from an earlier hospital snapshot, as held in renderState's pl.
    const cached = { ...admitted }
    mergePlayer(cached, { players: [released] }, 0)
    assert.equal(cached.pos, released.pos)
    assert.equal(cached.stay, null, mode + ': new-shape snapshot clears stale hospital cache')

    // A pre-fix/old server payload omitted the key instead of sending null.
    const legacy = { ...released }
    delete legacy.stay
    const cachedLegacy = { ...admitted }
    mergePlayer(cachedLegacy, { players: [legacy] }, 0)
    assert.equal(cachedLegacy.stay, null, mode + ': client fallback also clears an omitted key')
  }
})

test('hospital fee bankruptcy clears stay and counters before elimination', async () => {
  for (const mode of HOSPITAL_MODES) {
    const g = fresh(mode)
    const p = g.players[0]
    const shown = []
    p.cash = 0
    p.items = []
    p.borrowed = g.creditLimit
    p.debt = g.creditLimit
    p.jailed = 2
    moveToHospital(g, p)
    g.show = async (kind, text, ms, data = {}, decision) => {
      shown.push({ kind, text })
      return decision?.auto
    }

    await g.hospital(p)

    assert.equal(p.out, 1, mode + ': eliminated during day one')
    assert.equal(p.cash, 0)
    assert.equal(p.stay, null, mode + ': stay cleared on bankruptcy')
    assert.equal(p.skip, 0, mode + ': skip cleared on bankruptcy')
    assert.equal(p.jailed, 0, mode + ': jail counter cleared on bankruptcy')
    assert.equal(g.alive.includes(p), false)
    assert.equal(p.items.length, 0)
    const wire = g.snapshot().players[0]
    assert.equal(wire.out, 1)
    assert.equal(Object.hasOwn(wire, 'stay'), true)
    assert.equal(wire.stay, null)
    assert.equal(shown.some((entry) => entry.kind === 'broke' && entry.text.includes('破产出局')), true)
    assert.equal(shown.some((entry) => entry.text.includes('出院')), false)
  }
})

test('offline trustee and reconnect keep the hospital clock and release on the right turn', async () => {
  for (const reconnect of [false, true]) {
    const online = new Map([[0, false], [1, true], [2, true]])
    const g = fresh('std', { online: (i) => !!online.get(i), bot: () => false, pilot: () => false })
   const p = g.players[0]
    const startPos = p.pos
   const log = { auto: [], ask: [], rest: [], moves: [], release: false }
    let admitted = false
    g.show = async (kind, text, ms, data = {}, decision) => {
      if (data.actor === 0) {
        if (kind === 'auto') log.auto.push({ text, stay: p.stay, skip: p.skip })
        if (kind === 'ask') log.ask.push({ text, stay: p.stay, skip: p.skip })
      }
      if (kind === 'result' && text === p.name + ' 休息一天')
        log.rest.push({ round: g.round, stay: p.stay, skip: p.skip })
      if (data.release) log.release = true
      return decision?.auto
    }
    g.move = async (player) => {
      if (player.i !== 0) return
      if (!admitted) {
        admitted = true
        log.moves.push({ stage: 'first-pass', pos: player.pos, stay: player.stay, skip: player.skip })
        moveToHospital(g, player)
        await g.hospital(player)
        return
      }
      log.moves.push({
        stage: 'after-release', round: g.round, pos: player.pos, stay: player.stay, skip: player.skip,
        snapshotStay: g.snapshot().players[0].stay,
      })
      g.closed = true
    }
    const finishTreaties = g.finishTreaties.bind(g)
    g.finishTreaties = (player) => {
      finishTreaties(player)
      if (reconnect && admitted && p.stay === 'hospital' && online.get(0) === false) online.set(0, true)
    }

    await g.run()

    assert.equal(log.auto.length, reconnect ? 1 : 2, 'offline managed seat uses trustee before reconnect')
    assert.equal(log.ask.length, reconnect ? 1 : 0, 'reconnected seat gets its normal roll prompt')
    assert.equal(log.auto[0].stay, null)
    assert.equal(log.auto[0].skip, false)
    if (reconnect) {
      assert.equal(log.ask[0].stay, null, 'post-release roll is prompted after reconnect')
      assert.equal(log.ask[0].skip, 0)
    } else {
      assert.equal(log.auto[1].stay, null, 'post-release roll is also handled by offline trustee')
      assert.equal(log.auto[1].skip, 0)
    }
    assert.deepEqual(log.rest, [{ round: 2, stay: 'hospital', skip: 0 }])
    assert.equal(log.release, true)
    assert.equal(log.moves.length, 2)
    assert.deepEqual(log.moves[0], { stage: 'first-pass', pos: startPos, stay: null, skip: false })
    assert.equal(log.moves[1].stage, 'after-release')
    assert.equal(log.moves[1].stay, null)
    assert.equal(log.moves[1].skip, 0)
    assert.equal(log.moves[1].snapshotStay, null)
    assert.equal(g.lot(log.moves[1].pos).type === 'hospital', false)
    assert.equal(g.players[0].stay, null)
  }
})

test('voluntary pilot advances a hospital stay through release and rolls again without answers', { timeout: 5000 }, async () => {
  for (const mode of HOSPITAL_MODES) {
    const g = fresh(mode, { rate: 1000, pilot: (i) => i === 0 })
    g.show = Game.prototype.show
    const p = g.players[0]
    const moves = []
    let admitted = false
    g.move = async (player) => {
      if (player.i !== 0) return
      if (!admitted) {
        admitted = true
        moves.push({ stage: 'first-pass', stay: player.stay })
        moveToHospital(g, player)
        await g.hospital(player)
        return
      }
      moves.push({ stage: 'after-release', pos: player.pos, stay: player.stay, skip: player.skip })
      g.closed = true
    }

    await g.run()

    assert.equal(moves.length, 2, mode + ': pilot answered both real roll prompts')
    assert.equal(moves[0].stay, null)
    assert.equal(moves[1].stay, null, mode + ': released despite no human answers')
    assert.equal(moves[1].skip, 0)
    assert.equal(g.lot(moves[1].pos).type === 'hospital', false)
    assert.equal(p.stay, null)
    assert.equal(g.snapshot().players[0].stay, null)
  }
})

test('refresh and checkpoint recovery read explicit clearance from the authoritative snapshot', async () => {
  const g = fresh('std')
  const p = g.players[0]
  p.cash = 10000
  moveToHospital(g, p)
  await g.hospital(p)

  const duringStay = g.snapshot().players[0]
  assert.equal(duringStay.stay, 'hospital')
  const restoredDuringStay = fresh('std')
  restoreGame(restoredDuringStay, structuredClone(checkpoint(g)))
  assert.equal(restoredDuringStay.players[0].stay, 'hospital')
  assert.equal(restoredDuringStay.snapshot().players[0].stay, 'hospital')
  assert.equal(restoredDuringStay.players[0].skip, 1)

  const stayed = restoredDuringStay.players[0]
  stayed.skip = 0
  await restoredDuringStay.release(stayed)
  assert.equal(stayed.stay, null)
  const afterRelease = restoredDuringStay.snapshot().players[0]
  assert.equal(afterRelease.stay, null)
  assert.equal(Object.hasOwn(afterRelease, 'stay'), true)

  // A freshly loaded page/process has no old player cache; its authoritative view is already clear.
  const refreshed = fresh('std')
  restoreGame(refreshed, structuredClone(checkpoint(restoredDuringStay)))
  assert.equal(refreshed.players[0].stay, null)
  const freshView = refreshed.snapshot().players[0]
  assert.equal(freshView.stay, null)
  assert.equal(Object.hasOwn(freshView, 'stay'), true)
  assert.equal(freshView.stay === 'hospital', false)

  // Even retaining a cached hospitalized object must clear when a refresh-equivalent snapshot arrives.
  const cached = { ...duringStay }
  mergePlayer(cached, { players: [freshView] }, 0)
  assert.equal(cached.stay, null)
})

test('pardon is a jail defense only, is never offered for hospital discharge, and remains after recovery', async () => {
  const g = fresh('std')
  const p = g.players[0]
  p.cash = 10000
  p.items = ['pardon']
  moveToHospital(g, p)
  let chooseCalls = 0
  let pardonCalls = 0
  g.choose = async () => { chooseCalls++; throw new Error('hospital must not open a card choice') }
  g.pardon = async () => { pardonCalls++ }

  await g.land(p, 1)

  assert.equal(chooseCalls, 0, 'hospitalization has no optional card-use decision')
  assert.equal(pardonCalls, 0, 'pardon is not invoked to discharge a hospital patient')
  assert.equal(p.stay, 'hospital')
  assert.equal(p.skip, 1)
  assert.deepEqual(p.items, ['pardon'], 'pardon stays in hand when admitted')
  assert.equal(g.discard.includes('pardon'), false)

  p.skip = 0
  await g.release(p)
  assert.equal(p.stay, null)
  assert.deepEqual(p.items, ['pardon'], 'natural discharge does not consume pardon')
  assert.equal(g.discard.includes('pardon'), false)
  const view = g.snapshot().players[0]
  assert.equal(view.stay, null)
  assert.deepEqual(view.goods, ['免罪'])
})
