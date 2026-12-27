// The export stays hidden until both unlock steps are done, and the saved file is a whole match.
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { chromium } from 'playwright-core'
const dir=mkdtempSync(join(tmpdir(),'records-'))
Object.assign(process.env,{HOST:'127.0.0.1',PORT:process.env.PORT||'17961',MONOPOLY_SAVE_DIR:dir,NODE_ENV:'test',TEST_RATE:'60'})
await import('../server.js')
const url='http://127.0.0.1:'+process.env.PORT+'/monopoly2/?room=rec', phone=!process.env.DESKTOP
const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
try{
  const context=await browser.newContext(phone?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:800}})
  const p=await context.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>{console.error(e);process.exitCode=1})
  const shot=async n=>{if(process.env.SHOTS)await p.screenshot({path:join(process.env.SHOTS,(phone?'phone-':'desk-')+n+'.png')})}
  const shown=async()=>p.evaluate(()=>[...document.querySelectorAll('.recordOpen,#exportThis')].filter(b=>!b.hidden).length)
  const play=async()=>{
    await p.waitForFunction(()=>!document.querySelector('#begin').disabled||true)
    await p.locator('[data-mode=fast]').click();await p.locator('#addBot').click();await p.locator('#begin').click()
    await p.waitForFunction(()=>snapshot?.players&&snapshot.phase.kind!=='opening')
  }
  await p.goto(url);await p.fill('#nick','小夏');await p.locator('#enter').click();await play()
  assert.equal(await shown(),0,'ordinary player')
  const taps=async(sel,n)=>{for(let i=0;i<n;i++)await p.evaluate(s=>document.querySelector(s).click(),sel)}
  const monster=()=>p.evaluate(()=>{const l=document.querySelector('#discardList');if(l.hidden)document.querySelector('#deckKey').click();const r=[...l.querySelectorAll('span')].find(x=>x.textContent.startsWith('怪兽'));for(let i=0;i<10;i++)r.click()})
  await monster();assert.equal(await shown(),0,'monster alone does nothing')
  await taps('#devTitle',10);assert.equal(await p.evaluate(()=>developerState.enabled),true);assert.equal(await shown(),0,'developer')
  await monster();assert.equal(await p.evaluate(()=>superEnabled()),true);assert.equal(await shown(),3,'super developer')
  await p.evaluate(()=>{if(!document.querySelector('#discardList').hidden)document.querySelector('#deckKey').click();document.querySelector('#rules').hidden=true})
  await p.waitForTimeout(400);await shot('table')
  await p.evaluate(()=>showRecords(true));await p.locator('#recordRows .go').waitFor()
  assert.equal(await p.locator('#recordRows .go').isDisabled(),true,'running match stays closed')
  const refused=await p.evaluate(()=>new Promise(ok=>{const s=socket,f=e=>{const m=JSON.parse(e.data);if(m.type==='record'||m.type==='error'){s.removeEventListener('message',f);ok(m.type)}};s.addEventListener('message',f);send({type:'record',id:String(snapshot.matchId)})}))
  assert.equal(refused,'error');await p.evaluate(()=>showRecords(false))
  // Let the hosted seat finish the match.
  await p.evaluate(()=>document.querySelector('#evolvedPilot').click())
  await p.waitForFunction(()=>snapshot?.phase?.kind==='end',null,{timeout:70000});await p.waitForTimeout(1300);await shot('end')
  const save=async click=>{const [d]=await Promise.all([p.waitForEvent('download'),click()]);return {name:d.suggestedFilename(),rows:gunzipSync(readFileSync(await d.path())).toString().trim().split('\n').map(JSON.parse)}}
  const one=await save(()=>p.locator('#exportThis').click())
  assert.match(one.name,/^大富翁-快速-.*\.jsonl\.gz$/);assert.equal(one.rows[0].k,'start');assert.equal(one.rows.at(-1).phase.kind,'end')
  for(const k of ['turn','choice','scene'])assert(one.rows.some(r=>r.k===k),k)
  await p.reload();await p.waitForFunction(()=>!document.querySelector('#openRecords').hidden);await p.waitForTimeout(500);await p.evaluate(()=>document.querySelector('#openRecords').click())
  await p.locator('#recordRows .go').first().waitFor();await shot('list')
  await p.waitForTimeout(1000);const two=await save(()=>p.locator('#recordRows .go').first().click());assert.equal(two.rows.length,one.rows.length)
  console.log('PASS',phone?'phone':'desktop',one.name,one.rows.length,'rows')
}catch(e){console.error(e);process.exitCode=1}
finally{await browser.close();rmSync(dir,{recursive:true,force:true});process.exit(process.exitCode||0)}
