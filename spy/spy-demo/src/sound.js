let AC=null,bus=null,mute=false
let master,fadeBus,resting=false,suspendTimer
// Recorded soundtracks are full songs, kept outside the HTML and loaded only when their scene is needed.
const MUSIC_VERSION='20261217a'
const MUSIC_TRACKS={
 beach:{file:'beach.mp3'},classroom:{file:'classroom.mp3'},zoo:{file:'zoo.mp3'},bistro:{file:'bistro.mp3'},wedding:{file:'wedding.mp3'},
}
// The in-house waltz score remains the music for menus, the online lobby and the market.
let track={song:waltz,length:songBeats*scores.length}
let musicBus,waltzMix,beat=0,nextB=0,tempo=.43,waltzOn=false,waltzGameplay=false,waltzVol=0,waltzGoal=0,waltzStep=0
let musicForced=null,musicCurrentScene='',musicLast=0,musicDuckUntil=0,musicHidden=false,musicPendingPrefetch=''
const musicEls=new Map(),musicActive=new Map(),musicPrefetched=new Set()
const MUSIC_XFADE=.8,MUSIC_LEVEL_PLAY=.11,MUSIC_LEVEL_GUARD=.071
function waltzFade(to,seconds){
 waltzGoal=to;waltzStep=Math.abs(to-waltzVol)/(seconds||MUSIC_XFADE)
}
function musicURL(scene){
 const local=location.protocol==='file:'
 return (local?'music/':'./music/')+MUSIC_TRACKS[scene].file+(local?'':'?v='+MUSIC_VERSION)
}
function ensureMusic(scene){
 let el=musicEls.get(scene)
 if(!el){
  el=new Audio();el.preload='auto';el.loop=true;el.playsInline=true;el.volume=0;el.muted=mute
  el.preservesPitch=true
  if('webkitPreservesPitch' in el)el.webkitPreservesPitch=true
  el.src=musicURL(scene)
  musicEls.set(scene,el)
 }
 return el
}
function prefetchMusic(scene){
 if(!scene||!MUSIC_TRACKS[scene]||scene===musicCurrentScene||musicPrefetched.has(scene))return
 if(!AC){musicPendingPrefetch=scene;return}
 musicPrefetched.add(scene);ensureMusic(scene)
}
function setMusic(scene,next){
 musicForced=(scene==='waltz'||scene==='lobby'||scene==='market')?'waltz':MUSIC_TRACKS[scene]?scene:'waltz'
 waltzGameplay=scene==='market'
 if(next)prefetchMusic(next)
}
function musicLevel(scene){
 try{return typeof G!=='undefined'&&G?.me?.guard?MUSIC_LEVEL_GUARD:MUSIC_LEVEL_PLAY}catch{return MUSIC_LEVEL_PLAY}
}
function musicRate(scene){
 if(scene==='lobby'||!AC)return 1
 try{
  const left=typeof G!=='undefined'?Number(G?.left):NaN
  if(Number.isFinite(left)&&left<=30)return 1+.12*Math.max(0,Math.min(1,(30-left)/30))
 }catch{}
 return 1
}
function setMusicTarget(rec,target,seconds){
 if(rec.target===target)return
 rec.target=target
 rec.rate=seconds>0?Math.abs(target-rec.vol)/seconds:Infinity
}
function startMusicRecord(scene){
 const el=ensureMusic(scene)
 // A fresh scene starts at the top; a record resumed after pause keeps its frozen position.
 const a=musicActive.get(el)
 if(a){a.stopping=false;return a}
 el.currentTime=0;el.playbackRate=1;el.volume=0;el.muted=mute
 const rec={el,scene,vol:0,target:0,rate:0,stopping:false,retryAt:0}
 musicActive.set(el,rec)
 const target=resting?0:(performance.now()<musicDuckUntil?0:musicLevel(scene))
 setMusicTarget(rec,target,resting?1.5:MUSIC_XFADE)
 return rec
}
function switchMusic(scene){
 const old=musicCurrentScene
 if(old==='waltz'){
  waltzOn=false;waltzFade(0,MUSIC_XFADE)
 }else if(old){
  const previous=musicActive.get(musicEls.get(old))
  if(previous){previous.stopping=true;setMusicTarget(previous,0,MUSIC_XFADE)}
  for(const [el,rec] of musicActive)if(rec!==previous){el.pause();musicActive.delete(el)}
 }
 if(scene==='waltz'){
  beat=0;nextB=0;tempo=.43;waltzOn=true
  waltzFade(1,MUSIC_XFADE)
  musicCurrentScene=scene;return null
 }
 const rec=startMusicRecord(scene)
 musicCurrentScene=scene
 return rec
}
function music(){
 if(!AC)return
 const scene=musicForced||automaticMusicScene()
 if(scene!=='waltz'&&!MUSIC_TRACKS[scene])return
 if(musicPendingPrefetch){const next=musicPendingPrefetch;musicPendingPrefetch='';prefetchMusic(next)}
 const now=performance.now()
 const dt=musicLast?Math.min(.25,Math.max(0,(now-musicLast)/1000)):0
 musicLast=now
 if(!musicCurrentScene||scene!==musicCurrentScene||(scene!=='waltz'&&!musicActive.has(musicEls.get(musicCurrentScene))))switchMusic(scene)
 const duck=now<musicDuckUntil
 for(const [el,rec] of [...musicActive]){
  if(rec.stopping){
   rec.vol=Math.max(0,rec.vol-rec.rate*dt)
   if(rec.vol<=.00001){rec.vol=0;el.pause();musicActive.delete(el);continue}
  }else{
   const target=resting||duck?0:musicLevel(rec.scene)
   if(rec.target!==target){
    const seconds=target===0?(resting?1.5:.03):(rec.vol<=.00001?1.0:.25)
    setMusicTarget(rec,target,seconds)
   }
   if(rec.target>rec.vol)rec.vol=Math.min(rec.target,rec.vol+rec.rate*dt)
   else if(rec.target<rec.vol)rec.vol=Math.max(rec.target,rec.vol-rec.rate*dt)
   const rate=musicRate(rec.scene)
   if(Math.abs(el.playbackRate-rate)>.0005)el.playbackRate=rate
   if(rec.target>0&&el.paused&&now>=rec.retryAt){rec.retryAt=now+350;const p=el.play();p?.catch(()=>{})}
   if(rec.vol<=.00001&&rec.target<=0&&!el.paused)el.pause()
  }
  el.muted=mute
  if(Math.abs(el.volume-rec.vol)>.0005)el.volume=Math.max(0,Math.min(1,rec.vol))
 }
 if(waltzMix){
  if(waltzGoal>waltzVol)waltzVol=Math.min(waltzGoal,waltzVol+waltzStep*dt)
  else if(waltzGoal<waltzVol)waltzVol=Math.max(waltzGoal,waltzVol-waltzStep*dt)
  waltzMix.gain.value=waltzVol
 }
 if(waltzOn&&musicCurrentScene==='waltz')waltzMusic()
}
function automaticMusicScene(){
 try{
  if(typeof screenName==='undefined')return 'lobby'
  if(screenName==='play'||screenName==='pause'){
   // During a round, get the predicted next map ready without waiting for the result screen.
   if(AC&&screenName==='play'&&typeof rounds!=='undefined'&&typeof MAPS!=='undefined'&&round+1<rounds.length){const n=MAPS[rounds[round+1].map]?.key;if(n)prefetchMusic(n)}
   return MUSIC_TRACKS[MAP?.key]?MAP.key:'waltz'
  }
  // While waiting in a menu, fetch the map that is about to be played.
  if(AC){
   let next
   if((screenName==='choose')&&typeof mapI!=='undefined'&&mapI>=0&&typeof MAPS!=='undefined')next=MAPS[mapI]?.key
   else if(screenName==='end'&&typeof rounds!=='undefined'&&typeof MAPS!=='undefined')next=MAPS[rounds[round+1]?.map]?.key
   else if(typeof rounds!=='undefined'&&typeof MAPS!=='undefined')next=MAPS[rounds?.[round+1]?.map]?.key
   if(!next&&typeof MAPS!=='undefined')next=MAPS[0]?.key
   if(next)prefetchMusic(next)
  }
 }catch{}
 return 'waltz'
}
function restMusic(rest){
 if(rest===resting)return
 resting=rest
 clearTimeout(suspendTimer)
 if(!AC)return
 const t=AC.currentTime,g=fadeBus.gain,level=g.value
 g.cancelScheduledValues(t);g.setValueAtTime(level,t);g.linearRampToValueAtTime(rest?0:1,t+(rest?1.5:1))
 bus.gain.setTargetAtTime(rest?0:1,t,.005)
 for(const rec of musicActive.values()){
  if(rec.stopping)continue
  const target=rest?0:musicLevel(rec.scene)
  setMusicTarget(rec,target,rest?1.5:1.0)
  if(!rest&&rec.el.paused){rec.retryAt=0;const p=rec.el.play();p?.catch(()=>{})}
 }
 if(rest){
  const start=AC.currentTime
  const finish=()=>{
   if(!resting)return
   if(AC.currentTime<start+1.5&&AC.state==='running'){suspendTimer=setTimeout(finish,16);return}
   AC.suspend()
  }
  suspendTimer=setTimeout(finish,1500)
 }else if(!document.hidden)AC.resume()
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
  musicHidden=true
  for(const [el,rec] of [...musicActive]){el.pause();if(rec.stopping)musicActive.delete(el)}
 }else{
  musicHidden=false;musicLast=performance.now();musicPendingPrefetch&&prefetchMusic(musicPendingPrefetch)
  const rec=musicActive.get(musicCurrentScene&&musicEls.get(musicCurrentScene))
  if(rec&&!resting&&rec.target>0&&rec.el.paused){rec.retryAt=0;const p=rec.el.play();p?.catch(()=>{})}
 }
})
function musicState(){
 return {scene:musicCurrentScene,forced:musicForced,tracks:[...musicActive.values()].map(r=>({scene:r.scene,currentTime:+r.el.currentTime.toFixed(3),volume:+r.vol.toFixed(4),rate:+r.el.playbackRate.toFixed(4),paused:r.el.paused,loop:r.el.loop,muted:r.el.muted,src:r.el.currentSrc||r.el.src,stopping:r.stopping})),waltz:{active:waltzOn,beat,nextB,tempo,mix:+waltzVol.toFixed(4),bankReady:!!bank},loaded:[...musicEls.keys()]}
}
let splat,bank,ready,recordings,lastGas=-1
function wake(){
 try{
  if(!AC){
   AC=new (window.AudioContext||window.webkitAudioContext)()
   bus=AC.createGain();master=AC.createGain();master.gain.value=mute?0:.8;master.connect(AC.destination);bus.connect(master)
   fadeBus=AC.createGain();fadeBus.connect(master);musicBus=AC.createGain();waltzMix=AC.createGain();waltzMix.gain.value=0;musicBus.connect(waltzMix);waltzMix.connect(fadeBus)
   ready=AC.decodeAudioData(Uint8Array.from(atob(instruments),c=>c.charCodeAt(0)).buffer).then(buffer=>bank=buffer)
   splat=AC.decodeAudioData(Uint8Array.from(atob(tomatoSound),c=>c.charCodeAt(0)).buffer)
   recordings=gasSamples.map(data=>AC.decodeAudioData(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer))
   musicLast=performance.now()
   const pending=musicPendingPrefetch;musicPendingPrefetch='';if(pending)prefetchMusic(pending)
  }
  if(!resting)AC.resume()
 }catch(e){}
}
// Sound effects remain unchanged and use the embedded sample bank.
function playSample(key,n,volume,time=AC.currentTime,duration=3,dest=bus,pan=0){
 if(!bank||mute||volume<=0)return
 const [root,offset,length]=regions[key].reduce((a,b)=>Math.abs(n-b[0])<Math.abs(n-a[0])?b:a)
 const rate=2**((n-root)/12),end=time+Math.min(duration,length/rate)
 const source=AC.createBufferSource(),gain=AC.createGain()
 source.buffer=bank;source.playbackRate.value=rate
 gain.gain.setValueAtTime(0,time);gain.gain.linearRampToValueAtTime(volume,time+.004);gain.gain.setValueAtTime(volume,end-Math.min((end-time)*.36,dest===musicBus?.125:.018));gain.gain.linearRampToValueAtTime(0,end)
 source.connect(gain)
 if(pan&&AC.createStereoPanner){const pos=AC.createStereoPanner();pos.pan.value=pan;gain.connect(pos).connect(dest)}else gain.connect(dest)
 source.start(time,offset);source.stop(end)
}
function hear(e,p){
 if(!AC||mute)return
 const t=AC.currentTime,v=e.x==null?.13:.24*Math.max(0,1-dist(e,p)/10)
 if(e.kind==='gas'){
  if(!AC||mute||v<=0)return
  const next=(lastGas+1+Math.floor(Math.random()*(recordings.length-(lastGas>=0?1:0))))%recordings.length;lastGas=next
  recordings[next].then(buffer=>{
   if(mute)return
   const sample=AC.createBufferSource(),gain=AC.createGain();sample.buffer=buffer;gain.gain.value=v/.24;sample.connect(gain).connect(bus);sample.start()
  })
 }else if(e.kind==='bonk'||e.kind==='wrong'){
  playSample('hit',0,v*1.85)
  if(e.kind==='bonk')stutter()
 }else if(e.kind==='swish')playSample('air',0,v*1.4)
 else if(e.kind==='splat'&&v>0){
  splat.then(buffer=>{if(mute)return;const sample=AC.createBufferSource(),gain=AC.createGain();sample.buffer=buffer;gain.gain.value=v*5.7;sample.connect(gain).connect(bus);sample.start()})
 }
}
function waltzMusic(){
 if(!bank||mute||AC.state!=='running'||!track?.song)return
 const now=AC.currentTime,playing=musicForced?waltzGameplay:screenName==='play'&&MAP?.key==='market',active=playing||resting
 if(nextB<now)nextB=now+.012
 while(nextB<now+.115){
  const speed=active&&playing&&G.left<=30?1+.12*Math.max(0,Math.min(1,(30-G.left)/30)):1
  tempo+=(.43/speed-tempo)*.37
  track.song(nextB,beat,tempo,active?(G.me.guard?.46:.71):1)
  beat=(beat+1)%track.length
  nextB+=tempo
 }
}
function stutter(){
 if(!AC)return
 musicDuckUntil=performance.now()+240
 const t=AC.currentTime,g=musicBus.gain
 g.cancelScheduledValues(t);g.setTargetAtTime(0,t,.008);g.setTargetAtTime(1,t+.24,.014)
 nextB=Math.max(t+.24,nextB+.24)
 const rec=musicActive.get(musicEls.get(musicCurrentScene))
 if(rec&&!rec.stopping)setMusicTarget(rec,0,.028)
}
function footsteps(){
 if(mute||!bank)return
 function step(p){
  if(!p.mv||p.down||p.ph%Math.PI>=1/3)return
  const d=dist(p,G.me);if(d>=5)return
  const pan=d>.01?.7*Math.sin(G.cy-angle(G.me,p)):0,v=.097*(1-d/5)**1.8
  playSample('foot',Math.floor(p.ph/Math.PI)%2,v,AC.currentTime,.34,bus,pan)
 }
 if(G.me.guard)step(G.me)
 for(const p of G.ppl)step(p)
}
try{mute=localStorage.getItem('spy-muted')==='1'}catch{}
function soundIcon(){
 const b=$('mute');b.title=mute?'打开声音':'静音';b.setAttribute('aria-label',b.title)
 b.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round"><path fill="white" d="M3 9H7L12 5V19L7 15H3Z"/><path d="'+(mute?'M16 9L22 15M22 9L16 15':'M16 8Q20 12 16 16 M19 5Q26 12 19 19')+'"/></svg>'
}
soundIcon()
$('mute').onclick=()=>{
 mute=!mute;wake()
 if(AC)master.gain.setTargetAtTime(mute?0:.8,AC.currentTime,.008)
 for(const el of musicEls.values())el.muted=mute
 try{localStorage.setItem('spy-muted',mute?'1':'0')}catch{}
 soundIcon()
}
for(const event of ['pointerdown','keydown','touchend'])addEventListener(event,wake,{once:true})
function creditEscape(v){return String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function creditInline(v){
 return creditEscape(v).replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g,'<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
}
function musicCreditRows(md){
 const rows=md.split(/\r?\n/).filter(l=>l.trim().startsWith('|')).map(l=>l.trim().replace(/^\||\|$/g,'').split('|').map(x=>x.trim()))
 const head=rows.findIndex(r=>r[0]==='使用场合'&&r[1]==='曲名')
 return head<0?[]:rows.slice(head+2).filter(r=>r.length>=4&&r[1]&&!/^-+$/.test(r[0])).map(r=>({place:r[0],title:r[1],author:r[2],links:r[3]}))
}
function showMusicCredits(md){
 const rows=musicCreditRows(md),list=$('musicCreditList')
 if(!rows.length||!list)return false
 list.innerHTML=rows.map(r=>'<li><small>'+creditEscape(r.place)+'</small><b>'+creditEscape(r.title)+'</b> — '+creditEscape(r.author)+' · '+creditInline(r.links)+'</li>').join('')
 return true
}
const musicLink=$('musicLink'),musicDialog=$('musicDialog')
if(musicLink&&musicDialog){
 musicLink.onclick=async()=>{
  wake();musicDialog.showModal?.()
  if(location.protocol==='file:')return
  try{const res=await fetch('./music/CREDITS.md?t='+Date.now(),{cache:'no-store'});if(res.ok)showMusicCredits(await res.text())}catch{}
 }
 musicDialog.addEventListener('click',e=>{if(e.target===musicDialog)musicDialog.close?.()})
}