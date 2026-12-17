// Only the second phone crosses the TCP bridge. Neither WebSocket endpoint is mocked.
import assert from 'node:assert/strict'
import {connect,createServer} from 'node:net'
import {setTimeout as wait} from 'node:timers/promises'
import {chromium} from 'playwright-core'
import {WebSocket} from 'ws'
import {Game} from '../game.js'

process.env.HOST='127.0.0.1'
process.env.PORT='17951'
let game,blocked=false,latency=0,answer
Game.prototype.start=async function(){
  game=this
  this.turn=1
  this.players[0].pos=10
  Object.assign(this.players[1],{pos:6,slow:2,items:['pardon','free','revenge','remote']})
  Object.assign(this.players[2],{jailed:2,skip:2,pos:0,stay:'jail'})
  this.players[3].pos=16
  await this.show('result','准备出发',60000)
  await this.roll(this.players[1])
  answer=await this.choose('买地',[['放弃',0],['买下',1]],1)
  await this.show('result','准备出发',60000)
  await this.roll(this.players[1])
  await this.show('result','准备出发',60000)
}
await import('../server.js')
const bridge=createServer(front=>{
  if(blocked)return front.destroy()
  const back=connect(17951,'127.0.0.1')
  for(const [from,to] of [[front,back],[back,front]]){
    let due=0
    from.on('error',()=>from.destroy())
    from.on('close',()=>to.destroy())
    from.on('data',data=>{
      if(blocked)return
      due=Math.max(due,Date.now()+latency)
      setTimeout(()=>{if(!blocked&&!to.destroyed)to.write(data)},Math.max(0,due-Date.now()))
    })
  }
})
await new Promise(r=>bridge.listen(17952,'127.0.0.1',r))
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
const errors=[]
async function join(name,port=17951,watch=false){
  const p=await browser.newPage(watch?{viewport:{width:1440,height:900}}:{viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2})
  p.setDefaultTimeout(10500)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack.slice(0,250))})
  await p.goto('http://127.0.0.1:'+port+'/monopoly2/')
  await p.fill('#nick',name)
  await p.click(watch?'#watch':'#enter')
  await p.waitForFunction(()=>seated||viewing)
  return p
}
const shot=async(p,id)=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/trustee-'+id+'.png'})}
const notices=p=>p.evaluate(()=>chatLines.filter(l=>l.system).map(l=>l.text))
try{
  const a=await join('小夏'),b=await join('阿杰',17952),c=await join('小满'),v=await join('看客',17951,true)
  await a.tap('[data-mode=std]')
  await a.tap('#addBot')
  await a.tap('#begin')
  await b.waitForFunction(()=>snapshot?.phase?.kind==='result')
  if(!process.env.QUICK){
    latency=490
    await wait(4200)
    latency=0
    const cd=await b.context().newCDPSession(b)
    await cd.send('Page.setWebLifecycleState',{state:'frozen'})
    await wait(7100)
    await cd.send('Page.setWebLifecycleState',{state:'active'})
    await b.reload()
    await b.waitForFunction(()=>seated&&my===1&&playing)
    await wait(1850)
    assert.deepEqual(await notices(a),[])
    console.log('Slow, frozen, refreshed')
  }
  async function drop(){
    const t=Date.now()
    blocked=true
    await a.waitForSelector('#tl .managed')
    console.log('Signal loss to badge',Date.now()-t)
    await b.waitForSelector('#linkNotice:not([hidden])')
    for(const p of [a,c,v]){
      assert.equal(await p.locator('#tl .managed').count(),1)
      await p.waitForSelector('.tok.managed .tokenTrust')
      assert.equal(await p.locator('#tl .managed .n').innerText(),'阿杰')
    }
  }
  async function restore(){
    const t=Date.now()
    blocked=false
    await b.context().setOffline(false)
    await b.waitForFunction(()=>seated&&my===1&&socket.readyState===1&&$('linkNotice').classList.contains('back'))
    await a.waitForFunction(()=>!roster[1].managed&&roster[1].online)
    console.log('Control restored',Date.now()-t)
  }
  game.pending.done()
  await b.waitForSelector('#btns button')
  await drop()
  await wait(420)
  await shot(a,'phone')
  await shot(b,'self')
  await shot(v,'desktop')
  assert.deepEqual(await notices(v),['阿杰 断线了，托管中'])
  await restore()
  await b.locator('#btns button').filter({hasText:'掷骰子'}).first().tap()
  await b.getByText('买下',{exact:true}).first().waitFor()
  if(!process.env.QUICK){
    const end=game.phase.end
    await b.context().setOffline(true)
    await drop()
    await restore()
    assert.equal(game.phase.end,end)
  }
  await b.getByText('买下',{exact:true}).first().tap()
  await wait(350)
  assert.equal(answer,1)
  assert.deepEqual(await notices(a),['阿杰 断线了，托管中','阿杰 回来了'])
  if(!process.env.QUICK){
    await drop()
    game.pending.done()
    await wait(100)
    assert.equal(game.phase.kind,'auto')
    await restore()
  }
  game.players[1].out=true
  await b.close()
  await wait(1850)
  assert.equal(await a.locator('#tl .managed').count(),0)
  if(process.env.SHOTS){
    const peers=[]
    for(const [look,name] of ['小夏','阿杰','小满','大周','小白','小鹿','子安','阿橘'].entries()){
      const ws=new WebSocket('ws://127.0.0.1:17951/monopoly2/socket')
      peers.push(ws)
      await new Promise((resolve,reject)=>{
        ws.on('open',()=>ws.send(JSON.stringify({type:'join',id:'eight',name,look})))
        ws.on('message',d=>{
          const m=JSON.parse(d)
          if(m.type==='joined')resolve()
          if(m.type==='error')reject(new Error(m.message))
        })
      })
    }
    await a.goto('http://127.0.0.1:17951/monopoly2/?room=eight')
    await a.tap('#watch')
    await a.waitForFunction(()=>viewing)
    peers[0].send(JSON.stringify({type:'start'}))
    await a.waitForFunction(()=>snapshot?.phase?.kind==='result')
    for(const peer of peers.slice(1))peer.terminate()
    await a.waitForFunction(()=>document.querySelectorAll('#tl .managed').length===7)
    await wait(450)
    await shot(a,'eight')
    await a.setViewportSize({width:844,height:390})
    await wait(550)
    await shot(a,'wide')
    peers[0].terminate()
    await a.waitForFunction(()=>document.querySelectorAll('#tl .managed').length===8)
    assert.ok(game.paused)
  }
  assert.deepEqual(errors,[])
  console.log('OK')
}catch(e){console.error(String(e).slice(-850),e.stack.split('\n').filter(s=>s.includes('trustee.mjs')).slice(-2));process.exitCode=1}
finally{await browser.close();process.exit(process.exitCode||0)}
