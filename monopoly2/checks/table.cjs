// Plays one full game in several isolated browser windows over real WebSockets.
// node checks/table.cjs [std|fast] [people] [bots]
const { chromium } = require('playwright-core')
const { spawn } = require('node:child_process')
const assert = require('node:assert/strict')
const [mode = 'std', people = 3, bots = 2] = process.argv.slice(2)
const port = process.env.PORT || '17864',
  url = 'http://127.0.0.1:' + port + '/monopoly2/'
const server = spawn(process.execPath, ['server.js'], {
  cwd: require('node:path').resolve(__dirname, '..'),
  env: { ...process.env, PORT: port, NODE_ENV: 'test', TEST_RATE: process.env.RATE || '14' },
  stdio: ['ignore', 'pipe', 'inherit'],
  windowsHide: true,
})
const errors = []
let browser
async function open(size, saved) {
  const context = saved || (await browser.newContext({ viewport: size || { width: 1280, height: 720 } }))
  const p = await context.newPage()
  p.setDefaultTimeout(9000)
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => {
    addEventListener('load', () =>
      setInterval(() => {
        const h = typeof snapshot !== 'undefined' && snapshot?.phase
        if (!h || h.kind !== 'ask' || h.actor !== my || window.lastAsk === h.id) return
        if (window.capture && h[window.capture] && !window.captured) {
          window.captured = true
          window.hold = h.id
          setTimeout(() => (window.hold = null), 390)
        }
        if (window.hold === h.id) return
        window.lastAsk = h.id
        const b = h.cards
          ? document.querySelector('.flip')
          : [...document.querySelectorAll('#btns button:enabled')].at(-1)
        b?.click()
      }, 15),
    )
  })
  await p.goto(url)
  return p
}
async function join(p, name) {
  await p.fill('#nick', name)
  await p.waitForSelector('#enter:enabled')
  await p.click('#enter')
}
const seated = (p) => p.waitForFunction(() => snapshot?.phase && !document.body.classList.contains('lobby'))
;(async () => {
  await new Promise((ok) => server.stdout.once('data', ok))
  browser = await chromium.launch({
    channel: 'chrome',
    args: ['--mute-audio'],
    headless: process.env.HEADLESS !== '0',
  })
  const pages = []
  for (let i = 0; i < Number(people); i++) {
    const p = await open(i % 3 === 2 ? { width: 390, height: 844 } : null)
    await join(p, '玩家' + (i + 1))
    await p.waitForSelector('#room:visible')
    pages.push(p)
  }
  let [host, second] = pages
  await second.waitForFunction(() => ctx?.state === 'running' && currentSong)
  assert.ok(await second.evaluate(async () => (await bank).duration >= 21))
  await second.click('#music')
  assert.deepEqual(await second.evaluate(() => [musicOn, effectsOn]), [false, true])
  await second.click('#mute')
  await second.reload()
  await second.waitForSelector('#room:visible')
  assert.deepEqual(await second.evaluate(() => [musicOn, effectsOn]), [false, false])
  await second.click('#music')
  await second.click('#mute')
  assert.deepEqual(await second.evaluate(() => [musicOn, effectsOn]), [true, true])
  await host.click('[data-mode=' + mode + ']')
  const twin = await host.context().newPage()
  await twin.goto(url + 'index.html')
  await twin.fill('#nick','玩家1')
  await twin.waitForFunction(()=>document.querySelector('#intro').textContent.includes('正在线'))
  assert.ok(await twin.isDisabled('#enter'))
  await twin.click('#newTable')
  await twin.click('#createRoom label:has(input[value=private])')
  await twin.click('#createRoomGo')
  await twin.waitForURL(/room=/)
  await twin.waitForSelector('#enter:enabled')
  assert.equal(await twin.locator('#roles button:enabled').count(),8)
  const privateUrl=twin.url()
  await join(twin,'小李')
  await twin.waitForSelector('#room:visible')
  await twin.click('#addBot')
  await twin.click('#begin')
  await seated(twin)
  await twin.close()
  const visitor=await browser.newPage({viewport:{width:390,height:664},hasTouch:true,isMobile:true})
  await visitor.goto(privateUrl)
  await visitor.waitForSelector('#resetTable:visible')
  await visitor.tap('#continueTable')
  await seated(visitor)
  assert.equal(await visitor.evaluate(()=>my),0)
  await visitor.close()
  const reset=await browser.newPage()
  await reset.goto(privateUrl)
  await reset.click('#resetTable')
  await reset.waitForFunction(()=>!playing && roster.length===0)
  await reset.waitForSelector('#enter:enabled')
  assert.equal(await reset.locator('#roles button:enabled').count(),8)
  await reset.close()
  console.log('new table, offline continuation and reset passed')
  for (let i = 0; i < Number(bots); i++) {
    await host.click('#addBot')
    await host.waitForFunction((n) => roster.length === n, Number(people) + i + 1)
  }
  const days = await host.evaluate(()=>roundOptions.map(x=>x[0]))
  const first=days[1],initial=days[0]
  assert.equal(await host.evaluate(() => duelRound), initial)
  await second.evaluate(() => send({ type: 'limit', duelRound: 0 }))
  await host.waitForTimeout(100)
  assert.equal(await host.evaluate(() => duelRound), initial)
  await host.click('[data-round="' + first + '"]')
  await host.click('[data-mode=fast]')
  await host.waitForFunction(() => mode === 'fast')
  await host.click('[data-mode=' + mode + ']')
  await host.waitForFunction(n=>duelRound===n,first)
  const limit = process.env.ROUNDS==='default'?initial:Number(process.env.ROUNDS||initial)
  await host.click('[data-round="' + limit + '"]')
  await host.waitForFunction((n) => duelRound === n, limit)
  await host.click('#begin')
  await Promise.all(pages.map(seated))
  for (const p of pages) {
    assert.ok(
      await p.evaluate(
        () =>
          snapshot.players.every((q, i) => q.items.length === q.goods.length) &&
          (snapshot.phase.actor === my || !snapshot.phase.options?.length),
      ),
    )
  }
  console.log('started with', await host.evaluate(() => roster.map((s) => s.name)))

  // pause: needs a majority, anybody can resume
  const vote = async (id, kind) => {
    await host.click(id)
    if (kind === 'again') await host.click(id)
    for (const p of pages.slice(1, Math.floor(pages.length / 2) + 1)) await p.click('#vote .yes')
  }
  await vote('#tPause')
  await Promise.all(pages.map((p) => p.waitForSelector('#paused:visible')))
  await host.waitForTimeout(400)
  const frozen = await host.evaluate(() => snapshot.phase.id)
  await host.waitForTimeout(500)
  assert.equal(await host.evaluate(() => snapshot.phase.id), frozen)
  await second.click('#paused button')
  await host.waitForFunction((id) => snapshot.phase.id > id, frozen)
  console.log('paused and resumed')
  for (const p of pages) assert.ok(await p.evaluate(() => {
    const row = [...pl].sort((a, b) => a.card.style.order - b.card.style.order)
    const expected = snapshot.turnOrder.map(i=>pl[i]).sort((a,b)=>{
      if (!!a.out !== !!b.out) return a.out ? 1 : -1
      return b.cash - a.cash
    })
    const h = snapshot.phase
    if (h.actor === my && ['slow','block','frame'].includes(h.portraits))
      expected.push(...expected.splice(expected.indexOf(pl[my]),1))
    return row.every((q,k)=>q===expected[k] && +q.card.dataset.seat===snapshot.turnOrder.indexOf(q.i)+1)
  }), 'cards are sorted by cash')
  // restart: one "no" too many keeps the game, a majority sends everyone to the room
  await host.click('#tAgain')
  await host.click('#tAgain')
  for (const p of pages.slice(1, 1 + Math.ceil(pages.length / 2))) await p.click('#vote .no')
  await host.waitForSelector('#vote', { state: 'hidden' })
  assert.equal(await host.evaluate(() => playing), true)
  const shot = async (p, name) => {
    if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/' + mode + '-' + name + '.png' })
  }
  if (pages[2]) {
    await pages[2].waitForSelector('#status:not(:empty)')
    assert.ok(
      await pages[2].evaluate(
        () =>
          document.querySelector('#status').getBoundingClientRect().top >
          document.querySelector('#tl').getBoundingClientRect().bottom,
      ),
    )
    await shot(pages[2], 'vote')
  }
  await host.click('#tAgain')
  await host.click('#tAgain')
  await second.waitForSelector('#vote:visible')
  assert.equal(await second.textContent('#status'), '')
  for (const p of pages.slice(1, Math.floor(pages.length / 2) + 1)) await p.click('#vote .yes')
  await Promise.all(pages.map((p) => p.waitForSelector('#room:visible')))
  await host.click('#begin')
  await Promise.all(pages.map(seated))
  assert.equal(await host.evaluate(() => snapshot.round), 1)
  console.log('restart vote: refused once, then passed')

  await second.reload()
  await seated(second)
  assert.equal(await second.evaluate(() => pl[my].name), '玩家2')
  console.log('refresh keeps the seat')

  await second.context().close()
  await host.waitForFunction(() => !roster[1].online)
  const back = await open()
  await back.fill('#nick', '玩家2')
  await back.click('#enter')
  await seated(back)
  assert.equal(await back.evaluate(() => my), 1)
  pages[1] = back
  console.log('offline name on a new device takes the seat back')

  if (Number(bots)) {
    const late = await open()
    await late.waitForFunction(() => playing)
    await join(late, '迟到的')
    await seated(late)
    await host.waitForFunction(() => pl.some((p) => p.name === '迟到的'))
    pages.push(late)
    console.log('latecomer took over a bot')
  }
  const home = host.context()
  await host.close()
  await back.waitForFunction(() => owner === my)
  host = pages[0] = await open(null, home)
  await join(host,"玩家1")
  await seated(host)
  assert.equal(await host.evaluate(() => my === 0 && owner === 1), true)
  console.log('host left during play, returned to the same seat under the new host')
  if (process.env.SHOTS) {
    const capture = async (p, key, name) => {
      await p.evaluate((k) => (window.capture = k), key)
      await p.waitForFunction(
        () => window.hold || snapshot.phase.kind === 'end' || snapshot.round >= 16,
        null,
        { timeout: 120000, polling: 20 },
      )
      if (await p.evaluate(() => !!window.hold)) await p.waitForTimeout(145)
      await shot(p, name)
    }
    await Promise.all([
      capture(host, mode === 'std' ? 'fork' : 'remote', 'desktop'),
      ...(pages[2] ? [capture(pages[2], 'remote', 'mobile')] : []),
    ])
  }
  await host.waitForFunction(() => snapshot.phase.kind === 'end', null, { timeout: 280000, polling: 200 })
  await Promise.all(pages.map((p) => p.waitForSelector('#end.on')))
  const ledgers = await Promise.all(
    pages.map((p) =>
      p.evaluate(() => [
        snapshot.round,
        snapshot.phase.winner,
        snapshot.lots,
        snapshot.players,
        snapshot.phase.order,
      ]),
    ),
  )
  ledgers.forEach((l) => assert.deepEqual(l, ledgers[0]))
  if (!limit) assert.equal(ledgers[0][3].filter((p) => !p.out).length, 1)
  console.log('showdown finish', await host.evaluate(() => snapshot.phase.showdown))
  assert.deepEqual(errors, [])
  await shot(host, 'end')
  await host.close()
  pages.shift()
  await back.waitForFunction(() => owner === my)
  await back.click('#end .cta')
  await Promise.all(pages.map((p) => p.waitForSelector('#room:visible')))
  console.log(
    'PASS',
    mode,
    'round',
    ledgers[0][0],
    '- all',
    ledgers.length,
    'ledgers match, back in the lobby',
  )
})()
  .catch((e) => {
    console.error(e, errors)
    process.exitCode = 1
  })
  .finally(async () => {
    await browser?.close()
    server.kill()
  })
