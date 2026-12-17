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
const playlist = ['velvet', 'lobby', 'cafe']
let ctx, bus, tableGain, musicGain, bank, currentSong, loadSongTimer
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
  const r = await fetch(new URL('./audio/' + name + '.mp3?v=1', location.href))
  if (!r.ok) throw new Error('Audio file unavailable')
  return ctx.decodeAudioData(await r.arrayBuffer())
}
function level(node, value, time = 0.025) {
  if (!node) return
  node.gain.cancelScheduledValues(ctx.currentTime)
  node.gain.setTargetAtTime(value, ctx.currentTime, time)
}
const fadeTime = 2.25
// Keep the current track looping as a fallback if the next download stalls.
async function nextTrack(index) {
  const prior = currentSong
  try {
    const buffer = await recording(playlist[index])
    const source = ctx.createBufferSource(),
      fade = ctx.createGain()
    source.buffer = buffer
    source.loop = true
    source.connect(fade).connect(musicGain)
    const now = ctx.currentTime
    const start = prior ? Math.max(now + 0.04, prior.end - fadeTime) : now + 0.02
    const blend = prior ? fadeTime : 0.48
    fade.gain.setValueAtTime(0, start)
    fade.gain.linearRampToValueAtTime(1, start + blend)
    source.start(start)
    if (prior) {
      prior.fade.gain.setValueAtTime(1, start)
      prior.fade.gain.linearRampToValueAtTime(0, start + blend)
      prior.source.stop(start + blend + 0.02)
    }
    currentSong = { index, source, fade, start, end: start + buffer.duration }
    const check = () => {
      if (ctx.currentTime < currentSong.end - 12 || !musicOn || document.hidden) {
        loadSongTimer = setTimeout(check, Math.max(750, (currentSong.end - 12 - ctx.currentTime) * 1000))
      } else nextTrack((index + 1) % playlist.length)
    }
    check()
  } catch {
    loadSongTimer = setTimeout(() => nextTrack((index + 1) % playlist.length), 4000)
  }
}
let musicStarted = false
function unlockSound() {
  if (document.hidden) return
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
    if (!musicStarted && musicOn) {
      musicStarted = true
      nextTrack(0)
    }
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
    if (b && b.id !== 'mute' && !b.closest('.card.targetable') && !b.classList.contains('rollNow')) sfx('tap')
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
  if (!ctx || !effectsOn || document.hidden || !bank) return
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
    if (!buffer || !effectsOn || document.hidden || voices.size >= 18) return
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
