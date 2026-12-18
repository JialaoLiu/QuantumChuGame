// Browser regression: refresh a portrait phone game after at least one computer seat is bankrupt.
// Run with: node checks/mobile-reload.mjs  (uses local Chrome through playwright-core).
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
let server = null
let browser = null
const base = process.env.TEST_URL
if (!base) {
  const port = String(process.env.TEST_PORT || 18397)
  server = spawn(process.execPath, ['server.js'], {
    cwd: root, stdio: ['ignore', 'pipe', 'inherit'],
    env: { ...process.env, PORT: port, HOST: '127.0.0.1', NODE_ENV: 'test', TEST_RATE: '100',
      MONOPOLY_SAVE_DIR: join(tmpdir(), 'monopoly2-mobile-reload-' + process.pid + '-' + Date.now()) },
  })
  await Promise.race([once(server.stdout, 'data'), once(server, 'exit').then(([code]) => { throw Error('audit server exited ' + code) })]).catch(e => { server.kill(); throw e })
}
const origin = base || ('http://127.0.0.1:' + String(process.env.TEST_PORT || 18397))
const errors = [], consoleErrors = []
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] })
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const page = await context.newPage()
  page.setDefaultTimeout(20000)
  page.on('pageerror', e => errors.push(e))
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) })
  await page.goto(origin + '/monopoly2/?room=phone-reload-' + process.pid + '-' + Date.now())
  await page.fill('#nick', '自测')
  await page.tap('#enter')
  await page.waitForSelector('#room:visible')
  await page.tap('[data-mode=venice]')
  for (let i = 0; i < 4; i++) { await page.tap('#addBot'); await page.waitForTimeout(260) }
  await page.tap('#begin')
  await page.waitForFunction(() => typeof snapshot === 'object' && snapshot?.players?.length === 5 && typeof pl !== 'undefined')
  await page.waitForTimeout(150)
  if (await page.locator('#pilot').isVisible()) {
    await page.locator('#pilot').tap()
    await page.waitForFunction(() => roster?.[my]?.pilot === true)
  }
  let before = null
  const deadline = Date.now() + 150000
  let reportAt = Date.now() + 10000
  while (Date.now() < deadline) {
    const now = await page.evaluate(() => typeof snapshot === 'object' && snapshot?.players ? ({
      round: snapshot.round, kind: snapshot.phase?.kind, out: snapshot.players.map(p => !!p.out), pilot: roster?.[my]?.pilot,
    }) : null).catch(() => null)
    if (now?.out.some(Boolean)) { before = now; break }
    if (Date.now() >= reportAt) {
      reportAt += 10000
      console.log('waiting for a bankruptcy', JSON.stringify({ now, errors: errors.map(e => e.message) }))
    }
    await page.waitForTimeout(60)
  }
  assert.ok(before, 'reached a live table with a bankrupt computer seat')
  errors.length = 0; consoleErrors.length = 0
  const previousRound = before.round
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.waitForFunction(r => typeof snapshot === 'object' && snapshot?.players?.length === 5 && snapshot.round >= r, previousRound)
  await page.waitForTimeout(1400)
  const after = await page.evaluate(() => ({
    round: snapshot.round, kind: snapshot.phase?.kind, out: snapshot.players.map(p => !!p.out),
    liveTokens: pl.filter(p => !p.out).map(p => ({ i: p.i, x: p.x, y: p.y, transform: p.tok?.getAttribute('transform') || '' })),
    hiddenOutTokens: pl.filter(p => p.out).map(p => !!p.tok && p.tok.style.display === 'none'),
    badTransforms: [...document.querySelectorAll('#gTok .tok')].map(t => t.getAttribute('transform') || '').filter(x => /NaN|undefined/.test(x)),
  }))
  console.log(JSON.stringify({ before, after, errors: errors.map(e => e.message), consoleErrors: consoleErrors.slice(0, 8) }))
  assert.deepEqual(errors.map(e => e.message), [], 'reload must not throw in the phone renderer')
  assert.equal(consoleErrors.filter(x => /NaN|Expected number/.test(x)).length, 0, 'no malformed token transforms')
  assert.ok(after.liveTokens.every(t => Number.isFinite(t.x) && Number.isFinite(t.y) && !/NaN|undefined/.test(t.transform)), 'every active token has finite coordinates')
  assert.ok(after.hiddenOutTokens.every(Boolean), 'bankrupt players stay hidden')
  assert.equal(after.badTransforms.length, 0)
  console.log('PASS portrait reload keeps active tokens finite after a bankruptcy')
} finally {
  if (browser) await browser.close().catch(() => {})
  if (server && server.exitCode == null) {
    server.kill('SIGTERM')
    await Promise.race([once(server, 'exit'), new Promise(ok => setTimeout(ok, 2000))])
    if (server.exitCode == null) server.kill('SIGKILL')
  }
}
