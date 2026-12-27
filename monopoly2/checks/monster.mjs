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
  for (const i of [35,36]) Object.assign(this.lots[i], { owner:1, level:2, costs:[8000,2000,3000] })
  this.players[0].items = ['monster','remote']
  await this.roll(this.players[0])
  await this.show('result', '准备出发', 30000)
}
await import('../server.js')
const browser = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] })
try {
  const desktop=!!process.env.MONSTER_DESKTOP
  const p = await browser.newPage(desktop?{viewport:{width:1280,height:800}}:{ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  const hit=el=>desktop?el.click():el.tap()
  p.on('pageerror',e=>console.error(e))
  p.setDefaultTimeout(7000)
  await p.goto('http://127.0.0.1:'+process.env.PORT+'/monopoly2/')
  await p.fill('#nick', '小夏')
  await hit(p.locator('#enter'))
  await hit(p.locator('[data-mode=std]'))
  await hit(p.locator('#addBot'))
  await hit(p.locator('#begin'))
  const shot=async name=>{
    if(process.env.MONSTER_SHOT)await p.screenshot({path:process.env.MONSTER_SHOT+'/'+name+'.png'})
  }
  const cancel=()=>hit(p.locator('#btns button').filter({hasText:'取消'}))
  await hit(p.getByRole('button',{name:/遥控骰子/}).first())
  const pin=p.locator('.stepPin').first()
  if(desktop)await pin.hover()
  else await pin.tap()
  await p.waitForTimeout(700)
  await shot('remote')
  await cancel()
  const open=async()=>{
    await hit(p.getByRole('button',{name:/怪兽/}).first())
    await p.waitForSelector('[data-lot="35"]')
    await p.waitForTimeout(750)
  }
  await open()
  await cancel()
  await open()
  for(const i of desktop?[35,36]:[35,36,45]){
    const tile=p.locator('[data-lot="'+i+'"]')
    if(desktop)await tile.hover()
    else await tile.tap()
    const id=i===45?46:i
    assert.match(await p.locator('#what').textContent(),new RegExp((id+1)+'号'))
    if(i===36)await shot('monster')
  }
  await hit(p.locator('[data-lot="45"]'))
  assert.equal(game.lots[35].owner,1)
  assert.equal(game.lots[36].owner,1)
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
    const empty = [0,null,-1,0,true,false,'东园','$8,000',true]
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
