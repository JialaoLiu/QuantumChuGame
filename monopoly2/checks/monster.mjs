// Regression: the animated building must never replace the settled board, even for one frame.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { Game } from '../game.js'

process.env.HOST = '127.0.0.1'
process.env.PORT = process.env.PORT || '17947'
let game
Game.prototype.start = async function () {
  game = this
  Object.assign(this.lots[46], { owner: 1, level: 5, building: '大饭店', costs: [8000,2000,3000,7000,18000,40000] })
  this.players[0].items = ['monster']
  await this.roll(this.players[0])
  await this.show('result', '准备出发', 30000)
}
await import('../server.js')
const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] })
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  p.setDefaultTimeout(7000)
  await p.goto('http://127.0.0.1:'+process.env.PORT+'/monopoly2/')
  await p.fill('#nick', '小夏')
  await p.tap('#enter')
  await p.tap('[data-mode=std]')
  await p.tap('#addBot')
  await p.tap('#begin')
  await p.getByRole('button', {name:/怪兽/}).first().tap()
  await p.locator('#btns button').filter({ hasText:'东园' }).tap()
  await p.waitForFunction(()=>snapshot.phase.scene==='monster')
  const check = async (animating=false) => {
    const rows = await p.evaluate(stop=>{
      if(stop) cancelAnimationFrame(animationId)
      return [45,46].map(i=>{
        const {level,building,owner,rent}=L[i], {b,n1,n2,n}=lots[i]
        return [level,building,owner,rent,!!b.querySelector('[data-rubble]'),!!b.querySelector('[data-flag]'),
          n1.textContent,n2.textContent,stop || (!b.style.opacity && !n.style.opacity && !$('scene').childElementCount)]
      })
    },animating)
    const empty = [0,null,1,4000,true,true,'东园·大','租 4,000',true]
    assert.deepEqual(rows,[empty,empty])
  }
  await check(true)
  game.pending.done()
  await p.waitForFunction(()=>snapshot.phase.text==='准备出发')
  await check()
  await p.reload()
  await p.waitForFunction(()=>snapshot?.phase?.text==='准备出发')
  await check()
  console.log('PASS both halves are flat during, after interruption and on reload')
} catch (e) {
  console.error(e)
  process.exitCode=1
} finally {
  await browser.close()
  process.exit(process.exitCode || 0)
}
