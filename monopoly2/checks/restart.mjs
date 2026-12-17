// Run against an isolated directory and port, never the live tables.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {chromium} from 'playwright-core'
import {Game} from '../game.js'
import {checkpoint,restoreGame,storage} from '../saves.js'

const dir=mkdtempSync(join(process.env.TEST_ROOT||tmpdir(),'monopoly-check-'))
const io={online:()=>true,bot:()=>false}
const game=new Game('std',['甲','乙'],io)
const p=game.players[0]
p.cash=34500
p.items.push(...game.pile.splice(0,5))
game.discard.push(...game.pile.splice(0,6))
game.round=72
game.final=69
game.pairDay=2
game.treaties.set('0-1',74)
game.recentRent.add(1)
Object.assign(game.lot(3),{owner:0,building:'大饭店',level:2,costs:[8000,2000,0]})
const store=storage(dir)
store.save({id:'sample',seats:game.players.map(({i,name})=>({look:i,name,bot:false})),mode:'std',game,saved:checkpoint(game)})
const read=id=>JSON.parse(readFileSync(join(dir,'table-'+id+'.json'),'utf8'))
const copy=new Game('std',['甲','乙'],io)
restoreGame(copy,read('sample').game)
const normalized=x=>JSON.parse(JSON.stringify(checkpoint(x)))
assert.deepEqual(normalized(copy),normalized(game))
console.log('1. Saved ledger, hands, ordered pile and turn data match')

const port='17962'
let service,browser
async function start(){
  service=spawn(process.execPath,['server.js'],{env:{...process.env,HOST:'127.0.0.1',PORT:port,MONOPOLY_SAVE_DIR:dir,NODE_ENV:'test',TEST_RATE:'2'},stdio:['ignore','pipe','inherit']})
  await Promise.race([once(service.stdout,'data'),once(service,'exit').then(()=>{throw Error('Server failed')})])
}
async function stop(signal){
  const done=once(service,'exit')
  service.kill(signal)
  await done
  service=null
}
writeFileSync(join(dir,'table-broken.json'),'{')
try{
  await start()
  assert.ok(readdirSync(dir).some(n=>n.startsWith('table-broken.json.bad-')))
  console.log('2. Started with a corrupt save and preserved it')
  browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
  const pages=[]
  for(const name of ['阿杰','小夏']){
    const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
    page.setDefaultTimeout(16000)
    page.on('pageerror',e=>console.error(e.stack.slice(0,270)))
    await page.goto('http://127.0.0.1:'+port+'/monopoly2/')
    await page.fill('#nick',name)
    await page.tap('#enter')
    await page.waitForSelector('#room:visible')
    pages.push(page)
  }
  const a=pages[0]
  await a.tap('#addBot')
  await a.evaluate(()=>send({type:'chat',text:'一起玩'}))
  await a.tap('#begin')
  const ready=()=>a.waitForFunction(()=>snapshot?.phase?.kind==='ask')
  await ready()
  for(const signal of ['SIGTERM','SIGKILL']){
    const actor=await a.evaluate(()=>snapshot.phase.actor)
    await pages[actor].tap('.rollNow')
    await a.waitForFunction(()=>snapshot.phase.kind==='dice')
    const old=await a.evaluate(()=>buildId)
    const saved=read('main').game
    await stop(signal)
    if(signal==='SIGTERM')assert.equal(await a.locator('#linkNotice b').textContent(),'正在更新，马上回来')
    await start()
    await Promise.all(pages.map((page,i)=>page.waitForFunction(([id,i])=>typeof buildId!=='undefined'&&buildId!==id&&my===i&&snapshot?.phase?.kind==='ask',[old,i])))
    const restored=read('main')
    assert.deepEqual(restored.game,saved)
    assert.equal(restored.owner,0)
    assert.deepEqual(restored.chat.map(l=>l.text),['一起玩'])
    for(const page of pages){
      const state=await page.evaluate(()=>snapshot)
      assert.deepEqual(state.players.map(p=>[p.cash,p.items]),saved.players.map(p=>[p.cash,p.items]))
      assert.equal(state.remaining+state.discards.length+state.players.flatMap(p=>p.items).length,100)
      assert.equal(state.turn,actor)
    }
    console.log(signal,'both clients returned to the same turn')
  }
  await pages[await a.evaluate(()=>snapshot.turn)].tap('.rollNow')
  await a.waitForFunction(()=>snapshot.phase.kind==='dice')
  console.log('3. Both restarts passed, rolling again')
}finally{
  if(service)await stop('SIGTERM')
  await browser?.close()
}
