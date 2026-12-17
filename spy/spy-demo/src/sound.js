let AC = null,
  bus = null,
  mute = false;
let master, fadeBus, resting=false, suspendTimer
function restMusic(rest){
 if(rest===resting)return
 resting=rest
 clearTimeout(suspendTimer)
 if(!AC)return
 const t=AC.currentTime,g=fadeBus.gain,level=g.value
 g.cancelScheduledValues(t)
 g.setValueAtTime(level,t)
 g.linearRampToValueAtTime(rest?0:1,t+(rest?1.5:1))
 bus.gain.setTargetAtTime(rest?0:1,t,.005)
 if(rest){
  const finish=()=>{
   if(!resting)return
   if(AC.currentTime<t+1.5&&AC.state==='running'){suspendTimer=setTimeout(finish,16);return}
   AC.suspend()
  }
  suspendTimer=setTimeout(finish,1500)
 }else if(!document.hidden)AC.resume()
}
let splat,bank, ready, recordings, lastGas=-1
function wake() {
  try {
    if (!AC) {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      bus = AC.createGain();
      master=AC.createGain()
      master.gain.value=mute?0:.8
      master.connect(AC.destination)
      bus.connect(master)
      fadeBus=AC.createGain()
      fadeBus.connect(master)
      musicBus=AC.createGain();musicBus.connect(fadeBus)
      ready=AC.decodeAudioData(Uint8Array.from(atob(instruments),c=>c.charCodeAt(0)).buffer).then(buffer=>bank=buffer)
      splat=AC.decodeAudioData(Uint8Array.from(atob(tomatoSound),c=>c.charCodeAt(0)).buffer)
      recordings=gasSamples.map(data=>AC.decodeAudioData(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer))
    }
    if(!resting)AC.resume();
  } catch (e) {}
}
// All music and effects play recorded samples. Offsets are in source seconds.
function playSample(key,n,volume,time=AC.currentTime,duration=3,dest=bus,pan=0){
 if(!bank||mute||volume<=0)return
 const [root,offset,length]=key==="solo"?[track.root,0,track.buffer.duration]:regions[key].reduce((a,b)=>Math.abs(n-b[0])<Math.abs(n-a[0])?b:a)
 const rate=2**((n-root)/12),end=time+Math.min(duration,length/rate)
 const source=AC.createBufferSource(),gain=AC.createGain()
 source.buffer=key==="solo"?track.buffer:bank
 source.playbackRate.value=rate
 gain.gain.setValueAtTime(0,time)
 gain.gain.linearRampToValueAtTime(volume,time+.004)
 gain.gain.setValueAtTime(volume,end-Math.min((end-time)*.36,dest===musicBus?.125:.018))
 gain.gain.linearRampToValueAtTime(0,end)
 source.connect(gain)
 if(pan&&AC.createStereoPanner){
  const pos=AC.createStereoPanner()
  pos.pan.value=pan
  gain.connect(pos).connect(dest)
 }else gain.connect(dest)
 source.start(time,offset)
 source.stop(end)
}
function hear(e,p){
 if(!AC||mute)return
 const t=AC.currentTime,v=e.x==null?.13:.24*Math.max(0,1-dist(e,p)/10)
 if(e.kind==='gas'){
if(!AC||mute||v<=0)return
const next=(lastGas+1+Math.floor(Math.random()*(recordings.length-(lastGas>=0?1:0))))%recordings.length
lastGas=next
recordings[next].then(buffer=>{
if(mute)return
const sample=AC.createBufferSource(),gain=AC.createGain()
sample.buffer=buffer
gain.gain.value=v/.24
sample.connect(gain).connect(bus)
sample.start()
})
}else if(e.kind==='bonk'||e.kind==='wrong'){
 playSample('hit',0,v*1.85)
 // 挤压玩具采样集中在约 0.8–8 kHz，听感尖得像“吱”；命中/误敲只留低沉鼓点。
 if(e.kind==='bonk')stutter()
}else if(e.kind==='swish')playSample('air',0,v*1.4)
else if(e.kind==='splat'&&v>0){
 splat.then(buffer=>{
  if(mute)return
  const sample=AC.createBufferSource(),gain=AC.createGain()
  sample.buffer=buffer;gain.gain.value=v*5.7
  sample.connect(gain).connect(bus);sample.start()
 })
}
}
let musicBus,beat=0,nextB=0,tempo=.43
let track=typeof waltz==='function'?{song:waltz,length:songBeats*scores.length}:null
function arrangement(d,data){
 const {root,tempo,notes,chords,octave,level}=d
 return {data,root,tempo,length:432,song(t,i,step,volume){
  const bar=Math.floor(i/3),b=i%3,verse=Math.floor(bar/8),part=verse%6
  const chord=chords[(bar+(part===2?4:0))%8],base=48+chord
  const play=(key,n,gain,at=0,length=1)=>playSample(key,n,gain*volume,t+step*at,step*length,musicBus)
  if(!b)play('bass',base-12,.074,0,1.32)
  else if(part!==3)play(d.key==='beach'?'harp':'pluck',base+(b===1?7:chord===2||chord===9?15:16),.052)
  const shift=part===4?3:part===2?6:0
  const line=notes[(bar+shift)%8]
  if(part===3&&bar%2===0){play('harp',base+12+b*3,.053);return}
  const degrees=[0,2,4,5,7,9,11,12,14,16]
  for(let j=0;j<2;j++){
   const symbol=line[b*2+j]
   if(symbol==='-')continue
   const n=octave+degrees[Number(symbol)]
   const long=line[b*2+j+1]==='-'
   play(part===3?'harp':'solo',n,level*(j?.7:1),j*.51+(d.key==='classroom'&&b===1?.085:0),long?1.12:.49)
   if(part===5&&!j)play('pluck',60+degrees[Number(symbol)],.04)
  }
 }}
}
function music(){
 if(!bank||mute||AC.state!=='running')return
 if(track.data&&!track.buffer){
  track.loading??=AC.decodeAudioData(Uint8Array.from(atob(track.data),c=>c.charCodeAt(0)).buffer).then(((song)=>buffer=>song.buffer=buffer)(track))
  return
 }
 const now=AC.currentTime,active=screenName==='play'||resting
 if(nextB<now)nextB=now+.012
 while(nextB<now+.115){
 const song=track.song
 tempo+=(((track.tempo||.43)*(active&&G.left<=30?.74:1))-tempo)*.37
 song(nextB,beat,tempo,active?(G.me.guard?.46:.71):1)
 beat=(beat+1)%track.length
 nextB+=tempo
 }
}
function stutter(){
 if(!AC)return
 const t=AC.currentTime,g=musicBus.gain
 g.cancelScheduledValues(t);g.setTargetAtTime(0,t,.008);g.setTargetAtTime(1,t+.24,.014)
 nextB=Math.max(t+.24,nextB+.24)
}
function footsteps(){
 if(mute||!bank)return
 function step(p){
 if(!p.mv||p.down||p.ph%Math.PI>=1/3)return
 const d=dist(p,G.me)
 if(d>=5)return
 const pan=d>.01?.7*Math.sin(G.cy-angle(G.me,p)):0
 const v=.097*(1-d/5)**1.8
 playSample('foot',Math.floor(p.ph/Math.PI)%2,v,AC.currentTime,.34,bus,pan)
 }
 if(G.me.guard)step(G.me)
 for(const p of G.ppl)step(p)
}
try{mute=localStorage.getItem('spy-muted')==='1'}catch{}
function soundIcon(){
 const b=$('mute')
 b.title=mute?'打开声音':'静音';b.setAttribute('aria-label',b.title)
 b.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round"><path fill="white" d="M3 9H7L12 5V19L7 15H3Z"/><path d="'+(mute?'M16 9L22 15M22 9L16 15':'M16 8Q20 12 16 16 M19 5Q26 12 19 19')+'"/></svg>'
}
soundIcon()
$('mute').onclick=()=>{
 mute=!mute;wake()
 if(AC)master.gain.setTargetAtTime(mute?0:.8,AC.currentTime,.008)
 try{localStorage.setItem('spy-muted',mute?'1':'0')}catch{}
 soundIcon()
}
for(const event of ['pointerdown','keydown','touchend'])addEventListener(event,wake,{once:true})
