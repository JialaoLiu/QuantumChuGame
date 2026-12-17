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
const playlist = ['velvet', 'lobby', 'cafe','barbara','blue','walk']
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
let generation=0, loading=false, queue=[], finaleBuffer, sting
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
function prepareFinale(){
  if(ctx&&musicOn&&!finaleBuffer)finaleBuffer=recording('finale').catch(()=>{finaleBuffer=null})
}
async function announceFinale(){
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
function nextIndex() {
  if(!queue.length){
    queue=playlist.map((_,i)=>i)
    for(let i=queue.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[queue[i],queue[j]]=[queue[j],queue[i]]
    }
    if(queue.at(-1)===currentSong?.index)queue.unshift(queue.pop())
  }
  return queue.pop()
}
async function nextTrack(immediate=false) {
  if(loading||!ctx||!musicOn||tablePaused)return
  loading=true
  clearTimeout(loadSongTimer)
  const token=generation,index=nextIndex()
  try{
    const buffer=await recording(playlist[index])
    if(tablePaused)await new Promise(resolve=>{pendingSong=resolve})
    if(token!==generation)return
    const source=ctx.createBufferSource(),fade=ctx.createGain()
    source.buffer=buffer
    source.loop=true
    source.connect(fade).connect(musicGain)
    const prior=currentSong
    const start=Math.max(ctx.currentTime+.03,immediate||!prior?0:prior.end-3.5)
    const blend=immediate?.65:3.5
    fade.gain.setValueAtTime(0,start)
    fade.gain.linearRampToValueAtTime(1,start+blend)
    for(const song of tracks){
      if(!immediate && song!==prior)continue
      song.fade.gain.cancelScheduledValues(start)
      song.fade.gain.setValueAtTime(song.start>start?0:1,start)
      song.fade.gain.linearRampToValueAtTime(0,start+blend)
      song.source.stop(start+blend+.01)
    }
    source.start(start)
    const song=currentSong={source,fade,start,end:start+buffer.duration,index}
    tracks.add(song)
    source.onended=()=>tracks.delete(song)
    loading=false
    planNext(song,token)
  }catch{
    if(token!==generation)return
    loading=false
    loadSongTimer=setTimeout(()=>nextTrack(immediate),3000)
  }
}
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
