// Times are in seconds in the single, gap-padded recording bank.
const recordings = {
  roll: [
    [0.1, 0.8138],
    [1.0138, 0.7128],
  ],
  tap: [
    [1.8266, 0.2024],
    [2.129, 0.14],
    [2.369, 0.1109],
  ],
  step: [
    [2.5799, 0.1608],
    [2.8407, 0.1608],
    [3.1014, 0.1608],
    [3.3622, 0.1608],
    [3.6229, 0.1608],
  ],
  paper: [
    [3.8837, 0.47],
    [4.4537, 0.4661],
  ],
  chips: [
    [5.0198, 0.36],
    [5.4798, 0.565],
    [6.1448, 0.68],
  ],
  wood: [
    [6.9248, 0.2346],
    [7.2594, 0.4557],
    [7.8151, 0.2931],
  ],
  slide: [
    [8.2082, 0.51],
    [8.8182, 0.593],
  ],
  fall: [
    [9.5113, 1.131],
    [10.7422, 1.4103],
  ],
  siren: [
    [12.2525, 1.8],
    [14.1525, 1.779],
  ],
  clap: [
    [16.0315, 2.6],
    [18.7315, 2.7396],
  ],
}
// 每张图独立的对局歌单。首轮按表内顺序，之后每完整一轮洗牌；跨轮不连续重复同一首。
// 新曲母带统一约 -16 LUFS；与现役旧曲混排时按增益衰减到旧曲的平均听感，迪拜/威尼斯仍只用原六首。
const rotations = {
  std: [
    { name: 'velvet' }, { name: 'sh-sheridan-square', gain: 0.53 }, { name: 'lobby' }, { name: 'sh-kellis-number', gain: 0.53 },
    { name: 'cafe' }, { name: 'sh-not-on-the-bus', gain: 0.53 }, { name: 'barbara' }, { name: 'sh-sakura', gain: 0.53 },
    { name: 'blue' }, { name: 'sh-reunion-dues', gain: 0.53 }, { name: 'walk' }, { name: 'sh-uno-mas', gain: 0.53 },
  ],
  fast: [
    { name: 'velvet' }, { name: 'sh-sheridan-square', gain: 0.53 }, { name: 'lobby' }, { name: 'sh-not-on-the-bus', gain: 0.53 }, { name: 'cafe' }, { name: 'sh-sakura', gain: 0.53 },
    { name: 'barbara' }, { name: 'sh-reunion-dues', gain: 0.53 }, { name: 'walk' }, { name: 'sh-uno-mas', gain: 0.53 }, { name: 'blue' },
  ],
  // 迪拜、威尼斯只播放各自城市的新母带；与上海新曲采用相同播放增益，切图不忽大忽小。
  dubai: ['db-footsteps-sand','db-coffee-hookah','db-desert-sands','db-mystic-crayon','db-desert-winds','db-celestial-sands','db-goldfinch','db-low-whistle','db-eastern-wind'].map(name => ({ name, gain: 0.53 })),
  venice: ['vn-spring-strings','vn-two-mandolins','vn-autumn-strings','vn-spring-accordion','vn-polka','vn-autumn-accordion','vn-boat-song-1','vn-boat-song-2','vn-gondola-song'].map(name => ({ name, gain: 0.53 })),
}
const cityFinale = { dubai: 'db-eastern-wind', venice: 'vn-gondola-song' }
const CROSSFADE = 3.5
const FADE_STEPS = 64
const fadeInCurve = Float32Array.from({ length: FADE_STEPS + 1 }, (_, i) => Math.sin(i / FADE_STEPS * Math.PI / 2))
const fadeOutCurve = Float32Array.from({ length: FADE_STEPS + 1 }, (_, i) => Math.cos(i / FADE_STEPS * Math.PI / 2))
let ctx, bus, tableGain, musicGain, bank, currentSong, loadSongTimer
let tablePaused=false, stopTimer, audioEpoch=0, pendingSong
function pauseAudio(paused) {
  if(paused===tablePaused)return
  tablePaused=paused
  clearTimeout(stopTimer)
  if(paused){
    audioEpoch++
    for(const source of voices)source.stop()
  }
  if(!ctx)return
  const gain=bus.gain, now=ctx.currentTime
  const levelNow=gain.value
  gain.cancelScheduledValues(now)
  gain.setValueAtTime(levelNow,now)
  if(paused){
    gain.linearRampToValueAtTime(0,now+1.5)
    stopTimer=setTimeout(()=>{
      if(tablePaused)ctx.suspend().catch(()=>{})
    },1500)
  }else{
    gain.linearRampToValueAtTime(1,now+1)
    pendingSong?.()
    pendingSong=null
    if(!document.hidden){
      ctx.resume().catch(()=>{})
      unlockSound()
    }
  }
}
const voices = new Set()
const lastClip = {}
let effectsOn = store('night-city/muted') !== 'yes'
let musicOn = store('night-city/music') !== 'off'
const fxLevel = 0.78,
  musicLevel = 0.135
function soundLabels() {
  for (const [id, on, name] of [
    ['music', musicOn, '音乐'],
    ['mute', effectsOn, '音效'],
  ]) {
    const el = $(id)
    el.title = (on ? '关闭' : '开启') + name
    el.setAttribute('aria-label', el.title)
    el.setAttribute('aria-pressed', String(on))
  }
}
async function recording(name) {
  const r = await fetch(new URL('./audio/' + name + '.mp3?v='+buildId, location.href))
  if (!r.ok) throw new Error('Audio file unavailable')
  return ctx.decodeAudioData(await r.arrayBuffer())
}
function level(node, value, time = 0.025) {
  if (!node) return
  node.gain.cancelScheduledValues(ctx.currentTime)
  node.gain.setTargetAtTime(value, ctx.currentTime, time)
}
let generation=0, loading=false, queue=[], rotationKey='', roundsPlayed=0, roundLast=null, finaleBuffer, sting
const tracks=new Set()
function syncMusic(final){
  document.body.classList.toggle('showdown',final)
  if(!final && sting){
    const now=ctx.currentTime
    sting.source.stop(now+.15)
    level(sting.fade,0,.04)
    sting=null
    const song=currentSong
    if(song){
      song.source.playbackRate.cancelScheduledValues(now)
      song.source.playbackRate.setValueAtTime(1,now)
      level(song.fade,1,.2)
    }
  }
}
function scheduleFadeIn(param,start,duration){
  param.cancelScheduledValues(start)
  param.setValueCurveAtTime(fadeInCurve,start,duration)
}
function scheduleFadeOut(param,start,duration,from=1){
  const curve=from===1?fadeOutCurve:Float32Array.from(fadeOutCurve,v=>v*from)
  param.cancelScheduledValues(start)
  param.setValueCurveAtTime(curve,start,duration)
}
function usesStandaloneFinale(){return mode==='std'||mode==='fast'}
function prepareFinale(){
  if(usesStandaloneFinale()&&ctx&&musicOn&&!finaleBuffer)finaleBuffer=recording('finale').catch(()=>{finaleBuffer=null})
}
// Dubai and Venice never fetch or play the Shanghai-style finale. Their closing cue is one of their own tracks,
// crossfaded with the same 3.5 s equal-power overlap as regular rotation changes.
async function announceCityFinale(){
  const key=activeRotation(),name=cityFinale[key]
  if(!ctx||!musicOn||document.hidden||tablePaused||!name||!currentSong)return
  if(currentSong.name===name)return
  const token=++generation
  loading=true
  clearTimeout(loadSongTimer)
  let buffer
  try{buffer=await recording(name)}catch{
    if(token===generation){loading=false;planNext(currentSong,token)}
    return
  }
  if(token!==generation||!ctx||!musicOn||document.hidden||tablePaused||activeRotation()!==key){if(token===generation)loading=false;return}
  const now=ctx.currentTime+.05,track=rotations[key].find(t=>t.name===name)
  const source=ctx.createBufferSource(),mix=ctx.createGain(),fade=ctx.createGain()
  source.buffer=buffer;source.loop=true;mix.gain.value=track?.gain??1
  source.connect(mix).connect(fade).connect(musicGain)
  scheduleFadeIn(fade.gain,now,CROSSFADE)
  for(const song of tracks){
    const gain=Math.max(0,Math.min(1,Number(song.fade.gain.value)||0))
    scheduleFadeOut(song.fade.gain,now,CROSSFADE,gain)
    song.source.stop(now+CROSSFADE+.05)
  }
  source.start(now)
  const song=currentSong={source,mix,fade,start:now,end:now+buffer.duration,index:-1,name,round:roundsPlayed}
  tracks.add(song)
  source.onended=()=>tracks.delete(song)
  loading=false
  planNext(song,token)
}
async function announceFinale(){
  if(!usesStandaloneFinale())return announceCityFinale()
  if(!ctx||!musicOn||document.hidden||tablePaused||sting)return
  prepareFinale()
  const buffer=await finaleBuffer
  if(!buffer||!musicOn||!scoreVisible()||document.hidden||sting)return
  const now=ctx.currentTime+.02, resume=now+4.8, end=resume+2
  const song=[...tracks].filter(s=>s.start<=now).sort((a,b)=>b.fade.gain.value-a.fade.gain.value)[0]
  if(song){
    generation++
    loading=false
    clearTimeout(loadSongTimer)
    currentSong=song
    for(const track of tracks){
      const f=track.fade.gain,volume=track.start>now?0:f.value
      f.cancelScheduledValues(now)
      f.setValueAtTime(volume,now)
      f.linearRampToValueAtTime(0,now+.55)
      if(track!==song)track.source.stop(now+.56)
    }
    // The source cursor and the two fades use the same suspendable audio clock.
    song.source.playbackRate.setValueAtTime(0,now+.55)
    song.source.playbackRate.setValueAtTime(1,resume)
    song.fade.gain.setValueAtTime(0,resume)
    song.fade.gain.linearRampToValueAtTime(1,end)
    song.end=Math.max(end+4,song.end+4.25)
    if(tracks.size>1)song.source.stop(song.end+36000)
    loadSongTimer=setTimeout(()=>planNext(song,generation),7000)
  }
  const source=ctx.createBufferSource(),fade=ctx.createGain()
  source.buffer=buffer
  source.connect(fade).connect(musicGain)
  fade.gain.setValueAtTime(0,now)
  fade.gain.linearRampToValueAtTime(.92,now+.22)
  fade.gain.setValueAtTime(.92,resume)
  fade.gain.linearRampToValueAtTime(0,end)
  source.start(now,.79,6.8)
  sting={source,fade}
  source.onended=()=>{if(sting?.source===source)sting=null}
}
function scoreVisible(){return document.body.classList.contains('showdown')}
function planNext(song,token){
  if(token!==generation)return
  const wait=song.end-12-ctx.currentTime
  if(wait>0||!musicOn||document.hidden||tablePaused||sting){
    loadSongTimer=setTimeout(()=>planNext(song,token),Math.max(750,wait*1000))
  }else nextTrack()
}
function activeRotation() {
  return Object.hasOwn(rotations, mode) ? mode : 'std'
}
function nextIndex() {
  const key = activeRotation(), list = rotations[key]
  if (rotationKey !== key) { rotationKey = key; queue = []; roundsPlayed = 0; roundLast = null }
  if (!queue.length) {
    const round = list.map((_, i) => i)
    if (roundsPlayed > 0) {
      for (let i = round.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[round[i], round[j]] = [round[j], round[i]]
      }
      if (round.length > 1 && round[0] === roundLast) {
        const j = 1 + Math.floor(Math.random() * (round.length - 1))
        ;[round[0], round[j]] = [round[j], round[0]]
      }
    }
    roundLast = round[round.length - 1]
    queue = round.reverse()
    roundsPlayed++
  }
  return queue.pop()
}
async function nextTrack(immediate=false) {
  if(loading||!ctx||!musicOn||tablePaused)return
  loading=true
  clearTimeout(loadSongTimer)
  const token=generation,index=nextIndex(),track=rotations[rotationKey][index]
  try{
    const buffer=await recording(track.name)
    if(tablePaused)await new Promise(resolve=>{pendingSong=resolve})
    if(token!==generation||rotationKey!==activeRotation()){if(token===generation)loading=false;return}
    const source=ctx.createBufferSource(),mix=ctx.createGain(),fade=ctx.createGain()
    source.buffer=buffer
    source.loop=true
    mix.gain.value=track.gain ?? 1
    source.connect(mix).connect(fade).connect(musicGain)
    const prior=currentSong
    const start=Math.max(ctx.currentTime+.03,immediate||!prior?0:prior.end-CROSSFADE)
    const blend=CROSSFADE
    scheduleFadeIn(fade.gain,start,blend)
    for(const song of tracks){
      if(!immediate && song!==prior)continue
      const gain=Math.max(0,Math.min(1,Number(song.fade.gain.value)||0))
      scheduleFadeOut(song.fade.gain,start,blend,immediate?gain:1)
      song.source.stop(start+blend+.01)
    }
    source.start(start)
    const song=currentSong={source,mix,fade,start,end:start+buffer.duration,index,name:track.name,round:roundsPlayed}
    tracks.add(song)
    source.onended=()=>tracks.delete(song)
    loading=false
    planNext(song,token)
  }catch(error){
    console.warn('music track transition failed',error)
    if(token!==generation)return
    loading=false
    loadSongTimer=setTimeout(()=>nextTrack(immediate),3000)
  }
}
// 换图时立即交叉淡入新图的第一首；未解锁音频或暂停时保持安静，等下次解锁按当前图起播。
setInterval(() => {
  if (!ctx || !currentSong || loading || !musicOn || document.hidden || tablePaused || sting) return
  if (rotationKey !== activeRotation()) nextTrack(true)
}, 350)
function unlockSound() {
  if (document.hidden || tablePaused) return
  try {
    if (!ctx) {
      ctx = new AudioContext({ latencyHint: 'interactive' })
      bus = ctx.createGain()
      tableGain = ctx.createGain()
      musicGain = ctx.createGain()
      tableGain.gain.value = effectsOn ? fxLevel : 0
      musicGain.gain.value = musicOn ? musicLevel : 0
      const limiter = ctx.createDynamicsCompressor()
      limiter.threshold.value = -10
      limiter.knee.value = 6
      limiter.ratio.value = 8
      limiter.attack.value = 0.004
      limiter.release.value = 0.17
      tableGain.connect(limiter)
      musicGain.connect(limiter)
      limiter.connect(bus).connect(ctx.destination)
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
    if (!bank && effectsOn)
      bank = recording('table').catch(() => {
        bank = null
      })
    if (musicOn && !currentSong) nextTrack(true)
  } catch {}
}
for (const event of ['pointerdown', 'touchend', 'keydown', 'click'])
  document.addEventListener(event, unlockSound, { capture: true, passive: true })
function audioVisibility() {
  if (!ctx) return
  if (document.hidden) {
    for (const source of voices) source.stop()
    ctx.suspend().catch(() => {})
  } else unlockSound()
}
document.addEventListener('visibilitychange', audioVisibility)
window.addEventListener('pageshow', audioVisibility)
$('music').onclick = () => {
  musicOn = !musicOn
  store('night-city/music', musicOn ? 'on' : 'off')
  unlockSound()
  level(musicGain, musicOn ? musicLevel : 0, 0.045)
  soundLabels()
}
$('mute').onclick = () => {
  effectsOn = !effectsOn
  store('night-city/muted', effectsOn ? 'no' : 'yes')
  unlockSound()
  if (!effectsOn) for (const source of voices) source.stop()
  level(tableGain, effectsOn ? fxLevel : 0, 0.008)
  soundLabels()
  if (effectsOn) sfx('tap', 0.03)
}
soundLabels()
document.addEventListener(
  'click',
  (e) => {
    const b = e.target.closest('button')
    if (b && !b.closest('#tPause,#paused,#vote,#chatPanel,#social') && b.id !== 'mute' && !b.closest('.card.targetable') && !b.classList.contains('rollNow')) sfx('tap')
  },
  true,
)
const clipKinds = {
  use: 'paper',
  draw: 'paper',
  earn: 'chips',
  pay: 'chips',
  build: 'wood',
  sell: 'slide',
  monster: 'fall',
  broke: 'slide',
  end: 'clap',
  warn: 'paper',
  cuff: 'chips',
}
let lastTap = -1
function sfx(event, delay = 0, volume = 1, variant) {
  if (tablePaused || !ctx || !effectsOn || document.hidden || !bank) return
  const epoch=audioEpoch
  const key = clipKinds[event] || event
  if (key === 'tap' && delay <= 0.03) {
    if (ctx.currentTime - lastTap < 0.11) return
    lastTap = ctx.currentTime
  }
  const list = recordings[key]
  const index = variant ?? ((lastClip[key] ?? -1) + 1) % list.length
  lastClip[key] = index
  const [at, length] = list[index]
  const due = ctx.currentTime + delay
  bank.then((buffer) => {
    if (epoch!==audioEpoch || tablePaused || !buffer || !effectsOn || document.hidden || voices.size >= 18) return
    const late = Math.max(0, ctx.currentTime - due)
    if (late > Math.min(length, 0.18)) return
    const source = ctx.createBufferSource(),
      gain = ctx.createGain()
    source.buffer = buffer
    gain.gain.value = volume * (key === 'chips' || key === 'paper' ? 0.81 : 1)
    source.connect(gain).connect(tableGain)
    source.onended = () => voices.delete(source)
    voices.add(source)
    source.start(Math.max(due, ctx.currentTime), at + late, length - late)
  })
}
// Wind, water and the monster's voice are shaped from noise, on the scene's own clock.
let noiseBuffer
function weatherSound(h){
  if(tablePaused || !ctx || ctx.state!=='running' || !effectsOn || document.hidden)return
  const total=(h.end-h.start)/1000,passed=(Date.now()+offset-h.start)/1000
  if(passed>.6)return
  const zero=ctx.currentTime-passed,at=u=>Math.max(ctx.currentTime,zero+u*total)
  if(!noiseBuffer){
    noiseBuffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
    const data=noiseBuffer.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  }
  const layer=(source,type,q,tones,volumes)=>{
    const filter=ctx.createBiquadFilter(),gain=ctx.createGain()
    filter.type=type
    filter.Q.value=q
    tones.forEach(([u,v],i)=>i?filter.frequency.exponentialRampToValueAtTime(v,at(u)):filter.frequency.setValueAtTime(v,at(u)))
    gain.gain.setValueAtTime(0,ctx.currentTime)
    volumes.forEach(([u,v])=>gain.gain.linearRampToValueAtTime(v,at(u)))
    source.connect(filter).connect(gain).connect(tableGain)
    source.onended=()=>voices.delete(source)
    voices.add(source)
    source.start(at(volumes[0][0]))
    source.stop(at(volumes.at(-1)[0])+.05)
  }
  const noise=()=>{const s=ctx.createBufferSource();s.buffer=noiseBuffer;s.loop=true;return s}
  if(h.weather==='沙尘暴'){
    layer(noise(),'bandpass',.8,[[0,260],[.45,900],[.62,1500],[1,300]],[[0,0],[.3,.22],[.55,.5],[.76,.42],[1,0]])
    layer(noise(),'bandpass',9,[[0,380],[.22,620],[.36,450],[.55,1050],[.68,720],[.8,980],[1,350]],[[0,0],[.25,.3],[.55,.75],[.78,.5],[1,0]])
    layer(noise(),'lowpass',1,[[0,90],[.5,170],[1,80]],[[0,0],[.4,.7],[.7,.7],[.95,0]])
    layer(noise(),'lowpass',.7,[[.205,420],[.4,70]],[[.2,0],[.215,.8],[.3,.25],[.42,0]])
  }else if(h.weather==='水怪'){
    layer(noise(),'lowpass',2,[[0,70],[.23,190],[.35,90]],[[0,0],[.19,.75],[.26,.9],[.35,0]])
    for(const [u,v] of [[.232,.55],[.893,.45]])
      layer(noise(),'bandpass',.5,[[u,2400],[Math.min(1,u+.13),600]],[[u,0],[u+.013,v],[u+.05,v*.45],[Math.min(1,u+.14),0]])
    // Voice: a cracked bellow, then a satisfied burp.
    for(const [a,b,tones,v] of [[.345,.46,[62,132,50],.55],[.868,.893,[96,58,44],.5]]){
      const mid=a+(b-a)*.35,throat=ctx.createOscillator()
      throat.type='sawtooth'
      tones.forEach((hz,k)=>k?throat.frequency.linearRampToValueAtTime(hz,at([a,mid,b][k])):throat.frequency.setValueAtTime(hz,at(a)))
      layer(throat,'lowpass',5,[[a,240],[mid,900],[b,180]],[[a,0],[a+.015,v],[mid+.01,v*.8],[b,0]])
      layer(noise(),'bandpass',2,[[a,300],[mid,820],[b,220]],[[a,0],[a+.015,v*.6],[mid+.01,v*.45],[b,0]])
    }
  }else return
  const cue=(u,key,volume)=>{const wait=u*total-passed;if(wait>=0)sfx(key,wait,volume)}
  if(h.weather==='沙尘暴'){cue(.5,'monster',.8);cue(.61,'wood',.7)}
  else{cue(.596,'wood',.9);cue(.645,'monster',1);cue(.77,'wood',.8);cue(.825,'slide',.4)}
}
