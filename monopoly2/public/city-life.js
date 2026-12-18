// Dubai + Venice ambient life. Static terrain foundations live in the water layer;
// every moving thing lives only in #traffic, driven by CSS transforms/opacity or SVG animateMotion.
;(function () {
  'use strict'
  var NS = 'http://www.w3.org/2000/svg'
  var K = 0.5522847498
  var STYLE_ID = 'city-life-style'
  var state = { key: '', total: 0, active: 0, low: false }
  var bound = false

  // ---------- small geometry helpers ----------
  function n(v) { return Math.round(v * 100) / 100 }
  function ellipsePath(cx, cy, rx, ry) {
    var ax = rx * K, ay = ry * K
    return 'M' + n(cx - rx) + ' ' + n(cy) +
      ' C' + n(cx - rx) + ' ' + n(cy - ay) + ' ' + n(cx - ax) + ' ' + n(cy - ry) + ' ' + n(cx) + ' ' + n(cy - ry) +
      ' C' + n(cx + ax) + ' ' + n(cy - ry) + ' ' + n(cx + rx) + ' ' + n(cy - ay) + ' ' + n(cx + rx) + ' ' + n(cy) +
      ' C' + n(cx + rx) + ' ' + n(cy + ay) + ' ' + n(cx + ax) + ' ' + n(cy + ry) + ' ' + n(cx) + ' ' + n(cy + ry) +
      ' C' + n(cx - ax) + ' ' + n(cy + ry) + ' ' + n(cx - rx) + ' ' + n(cy + ay) + ' ' + n(cx - rx) + ' ' + n(cy) + ' Z'
  }
  function timing(dur, delay) { return '--cl-dur:' + dur + 's;--cl-delay:' + delay + 's' }
  function anim(name, dur, delay) { return 'class="cl-anim ' + name + '" style="' + timing(dur, delay) + '"' }
  function motion(path, dur, begin, extra) {
    return '<animateMotion dur="' + dur + 's" begin="' + begin + 's" repeatCount="indefinite" rotate="auto" path="' + path + '"' + (extra || '') + '/>'
  }
  function lowInfo() {
    var cores = Number(navigator.hardwareConcurrency) || 4
    var dpr = Number(window.devicePixelRatio) || 1
    var save = false
    try { save = !!(navigator.connection && navigator.connection.saveData) } catch (e) {}
    return { low: cores <= 4 || dpr >= 2.5 || save, cores: cores, dpr: dpr }
  }

  var CSS = [
    '#traffic .cl-live{pointer-events:none}',
    '#traffic .cl-live.cl-paused *{animation-play-state:paused!important}',
    '#traffic .cl-anim{animation-duration:var(--cl-dur,8s);animation-delay:var(--cl-delay,0s);animation-iteration-count:infinite;animation-timing-function:ease-in-out;animation-fill-mode:both}',
    '#traffic .cl-sway{animation-name:cl-sway;animation-direction:alternate;transform-origin:0px 0px}',
    '@keyframes cl-sway{from{transform:rotate(-3.2deg)}to{transform:rotate(3.4deg)}}',
    '#traffic .cl-shimmer{animation-name:cl-shimmer;animation-direction:normal}',
    '@keyframes cl-shimmer{0%,100%{opacity:.2}38%{opacity:.92}56%{opacity:.48}72%{opacity:.88}}',
    '#traffic .cl-flicker{animation-name:cl-flicker;animation-direction:normal}',
    '@keyframes cl-flicker{0%,100%{opacity:.58}22%{opacity:1}45%{opacity:.76}68%{opacity:.94}82%{opacity:.66}}',
    '#traffic .cl-cloth{animation-name:cl-cloth;animation-direction:alternate;transform-origin:0px 0px}',
    '@keyframes cl-cloth{from{transform:rotate(-7deg)}to{transform:rotate(7deg)}}',
    '#traffic .cl-pigeon{animation-name:cl-pigeon-a;animation-direction:alternate;animation-timing-function:ease-in-out}',
    '#traffic .cl-pigeon-b{animation-name:cl-pigeon-b;animation-direction:alternate}',
    '#traffic .cl-pigeon-c{animation-name:cl-pigeon-c;animation-direction:alternate}',
    '@keyframes cl-pigeon-a{0%,12%{transform:translate(0px,0px)}22%{transform:translate(0px,-2px)}33%{transform:translate(-1px,0px)}46%{transform:translate(10px,-17px)}63%{transform:translate(27px,-22px)}82%{transform:translate(46px,-8px)}100%{transform:translate(56px,0px)}}',
    '@keyframes cl-pigeon-b{0%,15%{transform:translate(0px,0px)}25%{transform:translate(2px,-2px)}38%{transform:translate(0px,0px)}52%{transform:translate(-9px,-14px)}70%{transform:translate(-23px,-18px)}86%{transform:translate(-37px,-5px)}100%{transform:translate(-43px,0px)}}',
    '@keyframes cl-pigeon-c{0%,18%{transform:translate(0px,0px)}30%{transform:translate(2px,0px)}44%{transform:translate(1px,-2px)}58%{transform:translate(4px,-20px)}72%{transform:translate(17px,-29px)}88%{transform:translate(29px,-10px)}100%{transform:translate(34px,0px)}}',
    '#traffic .cl-bridgewalk{animation-name:cl-bridgewalk;animation-direction:normal;animation-timing-function:linear}',
    '@keyframes cl-bridgewalk{0%{transform:translate(-56px,11px)}25%{transform:translate(-34px,-16px)}50%{transform:translate(-7px,-27px)}75%{transform:translate(24px,-17px)}100%{transform:translate(56px,11px)}}',
    '#traffic .cl-fountain{animation-name:cl-fountain;animation-direction:normal;transform-origin:0px 0px}',
    '@keyframes cl-fountain{0%,100%{transform:translateY(0px) scaleY(.92);opacity:.82}50%{transform:translateY(-2px) scaleY(1.07);opacity:1}}',
    '#traffic .cl-crane{animation-name:cl-crane;animation-direction:normal;transform-origin:0px 0px}',
    '@keyframes cl-crane{0%,100%{transform:rotate(-27deg)}50%{transform:rotate(34deg)}}',
    '#traffic .cl-oar{animation-name:cl-oar;animation-direction:alternate;transform-origin:0px 0px}',
    '@keyframes cl-oar{from{transform:rotate(-17deg)}to{transform:rotate(16deg)}}',
    '#traffic .cl-walk{animation-name:cl-walk;animation-direction:alternate;animation-duration:1.1s;animation-delay:var(--cl-delay,0s);animation-iteration-count:infinite;animation-timing-function:ease-in-out}',
    '@keyframes cl-walk{from{transform:translateY(0px)}to{transform:translateY(-1.5px)}}'
  ].join('\n')

  var WEATHER_CSS = [
    // Wind answers to the forecast without touching the ordinary ambient durations.
    '#traffic .cl-live[data-watch="2"] .cl-dubai-palm .cl-sway{animation-name:cl-sway-windy!important;animation-duration:2.5s!important}',
    '#traffic .cl-live[data-watch="1"] .cl-dubai-palm .cl-sway{animation-name:cl-sway-gale!important;animation-duration:1.45s!important}',
    '@keyframes cl-sway-windy{from{transform:rotate(-8deg)}to{transform:rotate(8deg)}}',
    '@keyframes cl-sway-gale{from{transform:rotate(-12deg)}to{transform:rotate(13deg)}}',
    '#traffic .cl-live[data-watch="2"] .cl-camel-caravan,#traffic .cl-live[data-watch="1"] .cl-camel-caravan{opacity:0}',
    '#traffic .cl-live[data-watch="2"] .cl-gondola-move,#traffic .cl-live[data-watch="1"] .cl-gondola-move{opacity:0}',
    '#traffic .cl-live[data-storm="1"] > :not(.cl-weather){opacity:0}',
    // Dubai weather veil, horizon wall, grains and gusts.
    '#traffic .cl-weather{pointer-events:none}',
    '#traffic .cl-dust-veil{animation:cl-veil var(--cl-dur,5.5s) ease-in-out var(--cl-delay,0s) infinite alternate}',
    '@keyframes cl-veil{from{opacity:var(--lo,.06)}to{opacity:var(--hi,.16)}}',
    '#traffic .cl-horizon{animation:cl-horizon-breathe var(--cl-dur,7s) ease-in-out var(--cl-delay,0s) infinite alternate}',
    '@keyframes cl-horizon-breathe{from{transform:translateY(0px);opacity:.68}to{transform:translateY(-4px);opacity:1}}',
    '#traffic .cl-dust-grain{animation:cl-grain-sweep var(--cl-dur,3s) linear var(--cl-delay,0s) infinite}',
    '@keyframes cl-grain-sweep{0%{transform:translate(0px,0px);opacity:0}12%{opacity:.88}76%{opacity:.64}100%{transform:translate(var(--dx,900px),var(--dy,-20px));opacity:0}}',
    '#traffic .cl-wind-gust{fill:none;stroke:#ffedbc;stroke-linecap:round;animation:cl-gust-sweep var(--cl-dur,4.4s) linear var(--cl-delay,0s) infinite}',
    '@keyframes cl-gust-sweep{0%{transform:translate(0px,0px);opacity:0}16%{opacity:.46}68%{opacity:.33}100%{transform:translate(var(--dx,950px),var(--dy,12px));opacity:0}}',
    // Venice dark tide, ripples, underwater shadow, bubbles.
    '#traffic .cl-water-veil{fill:#073d5b;animation:cl-veil var(--cl-dur,6s) ease-in-out var(--cl-delay,0s) infinite alternate}',
    '#traffic .cl-ripple{fill:none;stroke:#a8f0e5;stroke-width:1.5;transform-origin:0px 0px;animation:cl-ripple var(--cl-dur,6s) ease-out var(--cl-delay,0s) infinite}',
    '@keyframes cl-ripple{0%{transform:scale(.22);opacity:0}12%{opacity:.74}62%{opacity:.3}100%{transform:scale(1.75);opacity:0}}',
    '#traffic .cl-under-shadow{animation:cl-shadow-swim 28s linear infinite;opacity:.86}',
    '@keyframes cl-shadow-swim{0%{transform:translate(-210px,0px) rotate(270deg);opacity:.58}12.5%{transform:translate(-148.5px,-88.4px) rotate(315deg);opacity:.9}25%{transform:translate(0px,-125px) rotate(360deg);opacity:1}37.5%{transform:translate(148.5px,-88.4px) rotate(405deg);opacity:.86}50%{transform:translate(210px,0px) rotate(450deg);opacity:1}62.5%{transform:translate(148.5px,88.4px) rotate(495deg);opacity:.82}75%{transform:translate(0px,125px) rotate(540deg);opacity:.98}87.5%{transform:translate(-148.5px,88.4px) rotate(585deg);opacity:.84}100%{transform:translate(-210px,0px) rotate(630deg);opacity:.58}}',
    '#traffic .cl-bubble-rise{animation:cl-bubble-rise var(--cl-dur,2.3s) ease-out var(--cl-delay,0s) infinite}',
    '@keyframes cl-bubble-rise{0%{transform:translate(0px,0px) scale(.55);opacity:0}16%{opacity:.92}72%{opacity:.72}100%{transform:translate(var(--bdx,2px),var(--bdy,-30px)) scale(1.1);opacity:0}}',
    // Day-of sandstorm: a one-shot wall with its own travelling dust and a yellow veil.
    '#traffic .cl-storm-veil{fill:#ffc24e;animation:cl-storm-veil 2.75s linear both}',
    '@keyframes cl-storm-veil{0%{opacity:0}14%{opacity:.31}42%{opacity:.43}68%{opacity:.46}84%{opacity:.28}100%{opacity:0}}',
    '#traffic .cl-storm-wall{transform-origin:0px 0px;animation:cl-storm-wall 2.75s linear both}',
    '@keyframes cl-storm-wall{0%{transform:translate(-820px,-45px) scale(.72);opacity:0}10%{opacity:.92}24%{transform:translate(-560px,-28px) scale(.85);opacity:.96}58%{transform:translate(-120px,-8px) scale(1);opacity:.98}72%{transform:translate(0px,0px) scale(1.05);opacity:.98}82%{transform:translate(42px,4px) scale(1.14);opacity:.62}100%{transform:translate(165px,12px) scale(1.6);opacity:0}}',
    '#traffic .cl-storm-grain{fill:#ffe2a4;animation:cl-storm-grain var(--cl-dur,1.8s) linear var(--cl-delay,0s) 1 both}',
    '@keyframes cl-storm-grain{0%{transform:translate(-120px,0px);opacity:0}18%{opacity:.88}100%{transform:translate(var(--dx,520px),var(--dy,-26px));opacity:0}}',
    '#traffic .cl-storm-gust{fill:none;stroke:#fff1c2;stroke-linecap:round;animation:cl-storm-gust var(--cl-dur,1.5s) linear var(--cl-delay,0s) 1 both}',
    '@keyframes cl-storm-gust{0%{transform:translate(-160px,0px);opacity:0}24%{opacity:.78}100%{transform:translate(var(--dx,520px),var(--dy,-8px));opacity:0}}',
    '#traffic .cl-storm-debris{transform-box:fill-box;transform-origin:center;animation:cl-storm-debris var(--cl-dur,1.4s) cubic-bezier(.2,.66,.34,1) var(--cl-delay,0s) 1 both}',
    '@keyframes cl-storm-debris{0%{transform:translate(0px,0px) rotate(0deg);opacity:0}12%{opacity:1}72%{opacity:.9}100%{transform:translate(var(--dx,190px),var(--dy,-70px)) rotate(var(--rot,220deg));opacity:0}}'
  ].join('\n')

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return
    var st = document.createElement('style')
    st.id = STYLE_ID
    st.textContent = CSS + '\n' + WEATHER_CSS
    document.head.appendChild(st)
  }
  function setPaused(paused) {
    var t = document.getElementById('traffic')
    if (!t) return
    var live = t.querySelector('.cl-live')
    if (!live) return
    live.classList.toggle('cl-paused', !!paused)
    try {
      if (paused) { if (typeof t.pauseAnimations === 'function') t.pauseAnimations() }
      else if (typeof t.unpauseAnimations === 'function') t.unpauseAnimations()
    } catch (e) {}
  }
  function bindVisibility() {
    if (bound) return
    bound = true
    document.addEventListener('visibilitychange', function () {
      if (state.key === 'dubai' || state.key === 'venice') setPaused(document.hidden)
    })
  }
  function info() {
    var t = document.getElementById('traffic')
    var live = t && t.querySelector('.cl-live')
    var anims = live ? [].slice.call(live.querySelectorAll('.cl-anim')) : []
    return {
      map: state.key, tier: state.low ? 'low' : 'full', total: state.total, active: state.active,
      animatedNodes: anims.length, motionNodes: live ? live.querySelectorAll('animateMotion').length : 0,
      paused: !!(live && live.classList.contains('cl-paused')),
      smilPaused: !!(t && typeof t.animationsPaused === 'function' && t.animationsPaused())
    }
  }

  // =====================================================================
  // DUBAI — static waterfront court, green boulevard, marina and palms.
  // =====================================================================
  var D_ROAD = 'M-1600 1082 C-1220 1055 -980 1112 -620 1108 C-260 1104 40 1098 360 1104 C720 1112 940 1078 1200 1086 S1480 1110 1650 1100'
  var D_PROM = 'M260 838 Q325 846 398 855'
  var D_CAMEL_PATH = ellipsePath(-385, 938, 230, 46)
  var D_BASIN = { x: 430, y: 895, rx: 195, ry: 54 }
  var D_COURT = { x: 314, y: 821, rx: 64, ry: 27 }
  var D_CRANE = { x: -330, y: 805, height: 76 }
  var D_PALMS = [
    { x: 28, y: 958, h: 47, tone: 0 },
    { x: -350, y: 1042, h: 52, tone: 1 },
    { x: 200, y: 866, h: 42, tone: 2 }
  ]
  function inEllipse(x, y, c, rx, ry) { var dx = (x - c.x) / rx, dy = (y - c.y) / ry; return dx * dx + dy * dy < 1 }
  function inDubaiReserve(x, y, kind, margin) {
    var m = margin || 0
    var loop = { x: -385, y: 938, rx: 250, ry: 62 }
    var basin = { x: D_BASIN.x, y: D_BASIN.y, rx: D_BASIN.rx, ry: D_BASIN.ry }
    var court = { x: D_COURT.x, y: D_COURT.y, rx: D_COURT.rx, ry: D_COURT.ry }
    if (kind === 'camel' && Math.abs(x + 480) < 12 && Math.abs(y - 967) < 12) return true
    if (kind === 'camel' && Math.abs(x - 535) < 12 && Math.abs(y - 850) < 12) return true
    if (kind === 'palm') {
      if (y > 1032) return true
      if (inEllipse(x, y, loop, loop.rx + m, loop.ry + m * .4)) return true
      if (inEllipse(x, y, basin, basin.rx + m, basin.ry + m * .45)) return true
      if (inEllipse(x, y, court, court.rx + m, court.ry + m * .45)) return true
      if (x > 235 && x < 405 && y > 822 && y < 872) return true
      if (Math.abs(x - D_CRANE.x) < 36 + m && Math.abs(y - D_CRANE.y) < 26 + m * .5) return true
      for (var i = 0; i < D_PALMS.length; i++) if (Math.abs(x - D_PALMS[i].x) < 24 + m && Math.abs(y - D_PALMS[i].y) < 24 + m) return true
    }
    return false
  }
  function dubaiGround() {
    var s = '<g class="cl-ground-dubai" data-city-life-ground="dubai" aria-hidden="true" pointer-events="none">'
    // Distant cooling wash; flat static shapes, no filters or masks.
    s += '<rect x="-3800" y="-2200" width="7600" height="900" fill="#7294c6" opacity=".09"/>'
    s += '<rect x="-3800" y="-2200" width="7600" height="1100" fill="#6589be" opacity=".06"/>'
    // Landscaped green belts hug both sides of the coastal boulevard.
    s += '<g fill="none" stroke-linecap="round" stroke-linejoin="round">'
    s += '<path d="' + D_ROAD + '" transform="translate(0 -29)" stroke="#225e59" stroke-width="17" opacity=".9"/>'
    s += '<path d="' + D_ROAD + '" transform="translate(0 -29)" stroke="#3d987c" stroke-width="12"/>'
    s += '<path d="' + D_ROAD + '" transform="translate(0 -20)" stroke="#68c09e" stroke-width="1.4" opacity=".75"/>'
    s += '<path d="' + D_ROAD + '" transform="translate(0 30)" stroke="#225e59" stroke-width="18" opacity=".9"/>'
    s += '<path d="' + D_ROAD + '" transform="translate(0 30)" stroke="#348d73" stroke-width="12"/>'
    s += '<path d="' + D_ROAD + '" transform="translate(0 21)" stroke="#69bf9e" stroke-width="1.4" opacity=".62"/>'
    s += '</g>'
    // Tiny clipped shrubs in the belts give scale without per-frame work.
    var shrubs = '', x, k = 0
    for (x = -1540; x <= 1600; x += 46) {
      var y = 1100 + 4 * Math.sin(x * .008)
      var side = (k % 2) ? -1 : 1
      var yy = side < 0 ? y - 29 : y + 30
      if (k % 3 !== 1) shrubs += 'M' + n(x + (k % 5) * 3) + ' ' + n(yy) + 'h.1'
      k++
    }
    s += '<path d="' + shrubs + '" stroke="#b7e4b1" stroke-width="7" stroke-linecap="round" opacity=".72"/>'
    // The highway: sand shoulder, pale kerb, warm slate asphalt and centre marks.
    s += '<g fill="none" stroke-linejoin="round" stroke-linecap="round">'
    s += '<path d="' + D_ROAD + '" stroke="#b9885e" stroke-width="49" opacity=".55"/>'
    s += '<path d="' + D_ROAD + '" stroke="#f0cd8e" stroke-width="43"/>'
    s += '<path d="' + D_ROAD + '" stroke="#514b63" stroke-width="35"/>'
    s += '<path d="' + D_ROAD + '" stroke="#69617c" stroke-width="29" opacity=".55"/>'
    s += '<path d="' + D_ROAD + '" stroke="#ffe4a8" stroke-width="2.4" stroke-dasharray="22 20" opacity=".96"/>'
    s += '<path d="' + D_ROAD + '" transform="translate(0 -16)" stroke="#ffdc8d" stroke-width="1.15" opacity=".55"/>'
    s += '<path d="' + D_ROAD + '" transform="translate(0 16)" stroke="#ffdc8d" stroke-width="1.15" opacity=".4"/>'
    s += '</g>'
    // Marina basin: sunlit sand lip, shallow turquoise shelf, deep blue-teal bowl.
    s += '<g class="cl-dubai-marina">'
    s += '<ellipse cx="' + (D_BASIN.x + 8) + '" cy="' + (D_BASIN.y + 10) + '" rx="' + (D_BASIN.rx + 20) + '" ry="' + (D_BASIN.ry + 13) + '" fill="#8e654c" opacity=".3"/>'
    s += '<ellipse cx="' + D_BASIN.x + '" cy="' + (D_BASIN.y + 2) + '" rx="' + (D_BASIN.rx + 14) + '" ry="' + (D_BASIN.ry + 10) + '" fill="#f4d290" stroke="#b88758" stroke-width="3"/>'
    s += '<ellipse cx="' + D_BASIN.x + '" cy="' + D_BASIN.y + '" rx="' + (D_BASIN.rx + 3) + '" ry="' + (D_BASIN.ry + 1) + '" fill="#52c2c1"/>'
    s += '<ellipse cx="' + D_BASIN.x + '" cy="' + (D_BASIN.y - 2) + '" rx="' + (D_BASIN.rx - 5) + '" ry="' + (D_BASIN.ry - 4) + '" fill="#268da0"/>'
    s += '<ellipse cx="' + D_BASIN.x + '" cy="' + (D_BASIN.y + 1) + '" rx="' + (D_BASIN.rx - 22) + '" ry="' + (D_BASIN.ry - 12) + '" fill="#187a91"/>'
    s += '<path d="M276 892 q14 -5 28 0 M360 910 q12 -4 24 0 M470 884 q10 -4 20 0 M400 878 q9 -3 18 0 M505 901 q8 -3 16 0" fill="none" stroke="#9de3dc" stroke-width="1.5" stroke-linecap="round" opacity=".58"/>'
    s += '</g>'
    // Corniche promenade linking the fountain court to the marina.
    s += '<g fill="none" stroke-linecap="round">'
    s += '<path d="' + D_PROM + '" stroke="#8f6d5e" stroke-width="12" opacity=".55"/>'
    s += '<path d="' + D_PROM + '" stroke="#efd098" stroke-width="9"/>'
    s += '<path d="' + D_PROM + '" stroke="#c69c68" stroke-width="1.25" stroke-dasharray="3 6"/>'
    s += '</g>'
    // Fountain court: layered warm plinth, inlaid paving rings, sunken pool.
    var cx = D_COURT.x, cy = D_COURT.y
    s += '<g class="cl-dubai-court">'
    s += '<ellipse cx="' + (cx + 7) + '" cy="' + (cy + 6) + '" rx="' + (D_COURT.rx + 5) + '" ry="' + (D_COURT.ry + 5) + '" fill="#6a463e" opacity=".5"/>'
    s += '<ellipse cx="' + cx + '" cy="' + (cy + 1) + '" rx="' + (D_COURT.rx + 2) + '" ry="' + (D_COURT.ry + 2) + '" fill="#b77f4c" stroke="#774c42" stroke-width="2"/>'
    s += '<ellipse cx="' + cx + '" cy="' + (cy - 2) + '" rx="' + D_COURT.rx + '" ry="' + D_COURT.ry + '" fill="#e9c181" stroke="#ffe1a6" stroke-width="1.8"/>'
    s += '<ellipse cx="' + cx + '" cy="' + (cy - 2) + '" rx="53" ry="20" fill="none" stroke="#c58f56" stroke-width="1.5" opacity=".8"/>'
    s += '<ellipse cx="' + cx + '" cy="' + (cy - 2) + '" rx="42" ry="15" fill="none" stroke="#f7dca5" stroke-width="1.1" opacity=".85"/>'
    // Stone star mosaic around the bowl.
    s += '<path d="M' + cx + ' ' + (cy - 18) + ' l19 10 -19 10 -19 -10Z M' + (cx - 36) + ' ' + (cy - 2) + ' l12 -6 -6 -6 M' + (cx + 36) + ' ' + (cy - 2) + ' l-12 -6 6 -6 M' + (cx - 36) + ' ' + (cy - 2) + ' l12 6 -6 6 M' + (cx + 36) + ' ' + (cy - 2) + ' l-12 6 6 6" fill="#f8da9a" opacity=".38" stroke="#f8da9a" stroke-width="1" stroke-linejoin="round"/>'
    s += '<ellipse cx="' + (cx + 1) + '" cy="' + (cy + 1) + '" rx="29" ry="11" fill="#9a6546" opacity=".55"/>'
    s += '<ellipse cx="' + cx + '" cy="' + (cy - 1) + '" rx="27" ry="10" fill="#ffe4a5" stroke="#8e5b43" stroke-width="1.6"/>'
    s += '<ellipse cx="' + cx + '" cy="' + (cy - 1) + '" rx="22" ry="7.6" fill="#2d9fb1" stroke="#5bc9ce" stroke-width="1.4"/>'
    s += '<ellipse cx="' + cx + '" cy="' + (cy - 2) + '" rx="17" ry="5.2" fill="#1a8098"/>'
    s += '<ellipse cx="' + (cx - 5) + '" cy="' + (cy - 3) + '" rx="7" ry="1.5" fill="#a7efeb" opacity=".55"/>'
    s += '</g>'
    // Construction site tower and heavy base. Only the arm above pivots, and it lives in #traffic.
    s += '<g class="cl-dubai-crane-mast" transform="translate(' + D_CRANE.x + ' ' + D_CRANE.y + ')">'
    s += '<ellipse cx="9" cy="4" rx="31" ry="10" fill="#4f3232" opacity=".22"/><ellipse cx="5" cy="2" rx="24" ry="8" fill="#4f3232" opacity=".28"/><ellipse cx="2" cy="1" rx="16" ry="5" fill="#4f3232" opacity=".26"/>'
    s += '<ellipse cx="0" cy="0" rx="23" ry="8" fill="#b98752" stroke="#805644" stroke-width="1.8"/><ellipse cx="0" cy="-2" rx="18" ry="6" fill="#f1cc86" stroke="#ffdfa2" stroke-width="1.2"/>'
    s += '<g fill="none" stroke-linejoin="round" stroke-linecap="round">'
    s += '<path d="M-5 0V-' + D_CRANE.height + 'M5 0V-' + D_CRANE.height + '" stroke="#885b43" stroke-width="3.6"/>'
    var zig = 'M-5 -8 L5 -16 L-5 -24 L5 -32 L-5 -40 L5 -48 L-5 -56 L5 -64 L-5 -72 L5 -' + D_CRANE.height + ' L-5 -' + (D_CRANE.height - 7)
    s += '<path d="' + zig + '" stroke="#e0aa62" stroke-width="1.6"/>'
    s += '</g>'
    s += '<rect x="-10" y="-' + (D_CRANE.height + 4) + '" width="20" height="5" rx="1.5" fill="#324857" stroke="#233444" stroke-width="1"/>'
    s += '<path d="M0 -' + (D_CRANE.height + 4) + ' L-8 -' + (D_CRANE.height + 19) + ' H8 Z" fill="none" stroke="#f1c36e" stroke-width="2.2" stroke-linejoin="round"/>'
    s += '</g>'
    s += '</g>'
    return s
  }
  var D_HELI = 'M-1800 260 C-1100 120 -300 160 180 190 C650 220 1200 110 1900 170'
  function dubaiPalm(p, i) {
    var h = p.h, cx = h * 0.11, dur = [5.8, 6.7, 5.1][i] || 5.5, delay = [-1.2, -3.4, -.5][i] || 0
    var palettes = [
      ['#155f52', '#20826c', '#3ca581', '#8bcf7f'],
      ['#174f4b', '#1e7064', '#32927b', '#6fb984'],
      ['#19685a', '#288e75', '#4ab78e', '#94d28b']
    ]
    var cols = palettes[p.tone] || palettes[0]
    var fronds = ''
    var specs = [[-172, 29, 10, 6, 0], [-142, 34, 13, 6, 1], [-111, 35, 13, 5, 2], [-79, 34, 11, 5, 1], [-48, 35, 14, 6, 2], [-18, 34, 14, 6, 1], [13, 31, 12, 5, 0], [157, 29, 12, 6, 1], [37, 29, 12, 5, 0]]
    for (var k = 0; k < specs.length; k++) {
      var sp = specs[k], a = sp[0] * Math.PI / 180, ex = Math.cos(a) * sp[1], ey = Math.sin(a) * sp[1] + sp[2]
      var c1x = ex * .36, c1y = ey * .36 - 7.5, c2x = ex * .72, c2y = ey * .72 + sp[3]
      fronds += '<path d="M0 0 Q' + n(c1x) + ' ' + n(c1y) + ' ' + n(ex) + ' ' + n(ey) + ' Q' + n(c2x) + ' ' + n(c2y) + ' 0 0Z" fill="' + cols[sp[4]] + '" stroke="' + cols[0] + '" stroke-width=".7" stroke-linejoin="round"/>'
    }
    fronds += '<path d="M0 0 Q-7 -11 -2 -21 Q1 -10 3 -1Z M0 0 Q8 -9 12 -18 Q7 -7 3 -1Z" fill="' + cols[3] + '" opacity=".75"/>'
    fronds += '<circle cx="-3" cy="2" r="2.4" fill="#6f4a36"/><circle cx="2.8" cy="2.4" r="2.1" fill="#8b5c3d"/>'
    return '<g class="cl-dubai-palm" transform="translate(' + p.x + ' ' + p.y + ')">' +
      '<ellipse cx="10" cy="4" rx="24" ry="7" fill="#3a2e35" opacity=".16"/><ellipse cx="7" cy="3" rx="18" ry="5.3" fill="#3a2e35" opacity=".2"/><ellipse cx="4" cy="2" rx="11" ry="3.4" fill="#3a2e35" opacity=".24"/>' +
      '<path d="M0 0 Q' + n(cx - 5) + ' ' + n(-h * .55) + ' ' + n(cx) + ' ' + (-h) + '" fill="none" stroke="#714432" stroke-width="6.2" stroke-linecap="round"/>' +
      '<path d="M0 0 Q' + n(cx - 5) + ' ' + n(-h * .55) + ' ' + n(cx) + ' ' + (-h) + '" fill="none" stroke="#c58a58" stroke-width="2.8" stroke-linecap="round" stroke-dasharray="4 5"/>' +
      '<g transform="translate(' + n(cx) + ' ' + (-h) + ')"><g ' + anim('cl-sway', dur, delay) + '>' + fronds + '</g></g>' +
      '</g>'
  }
  function dubaiCamel() {
    return '<g class="cl-camel"><g transform="scale(.82)">' +
      '<ellipse cx="3" cy="3" rx="25" ry="5.2" fill="#4c3332" opacity=".26"/><ellipse cx="1" cy="1" rx="17" ry="3.8" fill="#4c3332" opacity=".22"/>' +
      '<path fill="#9a543d" stroke="#66312d" stroke-width="2.4" stroke-linejoin="round" d="M-19 -1l3 -19q-3 -9 5 -11q8 -13 17 0q9 6 9 -13q1 -9 13 -3l3 5h-9q2 23 -9 25l3 17h-4l-5 -16h-16l-5 15z"/>' +
      '<path fill="#f0b24f" stroke="#7e4538" stroke-width="1.3" opacity=".85" d="M-12 -29h17v9h-17z"/><path d="M-4 -28h6v8h-6z" fill="#d95e50"/>' +
      '<path d="M-11 -20v11m20 -13v13" stroke="#f6cd76" stroke-width="1.2" stroke-linecap="round"/>' +
      '<circle cx="22" cy="-35" r="1" fill="#241d27"/>' +
      '</g></g>'
  }
  function dubaiCar(i) {
    var colors = ['#ffd56e', '#ff8574', '#72d8d2', '#f5e4bd'], c = colors[i % 4]
    var lane = i % 2 ? 7 : -7, dur = [70, 76, 82, 88][i], begin = [-5, -24, -42, -64][i]
    return '<g class="cl-car">' + motion(D_ROAD, dur, begin) + '<g transform="translate(0 ' + lane + ') scale(.88)">' +
      '<ellipse cx="1" cy="4.4" rx="16" ry="3.5" fill="#151b30" opacity=".32"/>' +
      '<path d="M-15 0 Q-14 -4 -8 -5 L-2 -5 Q4 -12 10 -10 Q14 -8 16 -2 L17 0 Q17 4 13 4 H-12 Q-15 4 -15 0Z" fill="' + c + '" stroke="#29324a" stroke-width="1.5" stroke-linejoin="round"/>' +
      '<path d="M-4 -5 Q1 -10 7 -9 L11 -4Z" fill="#275571" stroke="#142b43" stroke-width=".8"/><path d="M-14 1 H16" stroke="#fff3cb" stroke-width="1" opacity=".5"/>' +
      '<circle cx="-9" cy="4" r="2.7" fill="#22283b"/><circle cx="10" cy="4" r="2.7" fill="#22283b"/>' +
      '<ellipse cx="16.2" cy="-.2" rx="3.8" ry="1.9" fill="#fff4a8"/><ellipse cx="-15.6" cy=".4" rx="2.4" ry="1.5" fill="#ff6470"/>' +
      '<path d="M17 -.4 L29 -2.5 M17 1 L27 4" stroke="#fff2a6" stroke-width="1" stroke-linecap="round" opacity=".38"/>' +
      '</g></g>'
  }
  function sailboat(variant) {
    var main = variant ? '#fff2cf' : '#ffe09a', jib = variant ? '#6ecfc9' : '#f3ae64'
    return '<g class="cl-sailboat"><g transform="scale(.7)">' +
      '<ellipse cx="0" cy="5.2" rx="22" ry="4.2" fill="#074258" opacity=".38"/>' +
      '<path d="M-20 1 H18 L11 6 H-13Z" fill="#9b533e" stroke="#4a3039" stroke-width="1.5" stroke-linejoin="round"/><path d="M-16 2.3H16" stroke="#ffd98f" stroke-width="1.2" stroke-linecap="round"/>' +
      '<path d="M0 1V-36" stroke="#50323d" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M3 -35 Q18 -23 15 -4 H4Z" fill="' + main + '" stroke="#8c5a49" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<path d="M-2 -29 Q-16 -20 -13 -6 H-2Z" fill="' + jib + '" stroke="#6a493f" stroke-width="1.1" stroke-linejoin="round"/>' +
      '<path d="M9 -25V-9 M-7 -19V-9" stroke="#b48155" stroke-width=".8" opacity=".7"/>' +
      '<path d="M0 -36 L7 -32 -1 -31Z" fill="#ff786d"/><circle cx="16" cy="1" r="1.4" fill="#fff4ad"/>' +
      '</g></g>'
  }
  function speedboat(variant) {
    var body = variant ? '#f6ead0' : '#faf2dd', accent = variant ? '#ff765e' : '#3fbfc3'
    return '<g class="cl-speedboat"><g transform="scale(.69)">' +
      '<path d="M-21 4 Q-37 8 -53 2 M-20 7 Q-39 12 -59 7 M-18 9 Q-34 15 -48 12" fill="none" stroke="#d5f7f2" stroke-width="2.2" stroke-linecap="round" opacity=".74"/>' +
      '<ellipse cx="0" cy="5" rx="24" ry="4" fill="#063e52" opacity=".34"/>' +
      '<path d="M-25 0 L20 -1 Q28 0 31 -4 L27 4 Q17 7 5 6 H-18Z" fill="' + body + '" stroke="#284257" stroke-width="1.5" stroke-linejoin="round"/>' +
      '<path d="M-18 3 Q4 6 25 1" fill="none" stroke="' + accent + '" stroke-width="2.2" stroke-linecap="round"/>' +
      '<path d="M-9 -1 Q-4 -10 8 -9 Q15 -6 18 -1Z" fill="#23617a" stroke="#17394f" stroke-width="1.1"/><path d="M0 -8 Q4 -6 8 -1H3Z" fill="#8ce0df" opacity=".85"/>' +
      '<path d="M22 -1 L31 1" stroke="#fff7c1" stroke-width="1.5"/><circle cx="17" cy="-3" r="1.2" fill="#fff5ad"/>' +
      '</g></g>'
  }
  function dubaiFountain() {
    var s = '<g transform="translate(314 816)"><g ' + anim('cl-fountain', 2.7, -.5) + '>'
    s += '<ellipse cx="0" cy="0" rx="16" ry="4" fill="#b9f5ee" opacity=".32"/>'
    s += '<g fill="none" stroke-linecap="round" stroke-linejoin="round">'
    s += '<path d="M0 -1 C-2 -13 2 -26 0 -36" stroke="#bff7f2" stroke-width="2.3"/><path d="M-1 -1 C-7 -11 -13 -20 -17 -16 Q-15 -10 -8 -4" stroke="#86e3e4" stroke-width="1.8"/>'
    s += '<path d="M1 -1 C8 -12 15 -22 19 -18 Q17 -11 9 -4" stroke="#86e3e4" stroke-width="1.8"/><path d="M-2 -1 C-8 -8 -17 -12 -21 -8" stroke="#e7fff7" stroke-width="1.3"/>'
    s += '<path d="M2 -1 C9 -8 19 -14 23 -10" stroke="#e7fff7" stroke-width="1.3"/></g>'
    s += '<g fill="#d7fff8"><circle cx="-20" cy="-12" r="1.3"/><circle cx="-18" cy="-19" r=".9"/><circle cx="-1" cy="-38" r="1.4"/><circle cx="2" cy="-34" r=".9"/><circle cx="22" cy="-15" r="1.2"/><circle cx="20" cy="-22" r=".85"/></g>'
    s += '</g></g>'
    return s
  }
  function dubaiWalker(color, second, hair) {
    return '<g transform="scale(.82)">' +
      '<ellipse cx="1" cy=".7" rx="4.3" ry="1.4" fill="#3b2a33" opacity=".25"/>' +
      '<path d="M-1.5 0 L-2 -5 M1.8 0 L2.4 -5" stroke="#3a3047" stroke-width="1.7" stroke-linecap="round"/>' +
      '<path d="M-3 -11 Q0 -13 3 -11 L3.6 -4 H-3.3Z" fill="' + color + '" stroke="#2c2940" stroke-width=".9"/>' +
      '<path d="M-3 -10 L-5 -6 M3.2 -10 L5 -6" stroke="' + color + '" stroke-width="1.7" stroke-linecap="round"/>' +
      '<circle cx=".3" cy="-14.2" r="2.6" fill="' + (second || '#f2c49c') + '" stroke="#4a3040" stroke-width=".7"/>' +
      '<path d="M-2.4 -15 Q.3 -19 3 -15.2" fill="' + (hair || '#3e2f3d') + '"/></g>'
  }
  function dubaiCraneArm() {
    var s = '<g transform="translate(' + D_CRANE.x + ' ' + (D_CRANE.y - D_CRANE.height - 2) + ')"><g ' + anim('cl-crane', 38, -8) + '>'
    s += '<g fill="none" stroke-linejoin="round" stroke-linecap="round">'
    s += '<path d="M0 0 H86 M0 7 H76" stroke="#f0b95f" stroke-width="2.8"/><path d="M4 1 L14 7 L23 1 L32 7 L42 1 L52 7 L62 1 L72 7 L82 1" stroke="#ffe0a0" stroke-width="1.4"/>'
    s += '<path d="M0 -20 V0 M0 -20 L63 2 M0 -20 L-24 4" stroke="#ffe0a0" stroke-width="1.5"/><path d="M0 0 L-31 0 M0 6 L-27 6" stroke="#f0b95f" stroke-width="2.4"/>'
    s += '<path d="M64 4 V18" stroke="#263a50" stroke-width="1.5"/></g>'
    s += '<rect x="-31" y="-2" width="24" height="11" rx="1.6" fill="#80646a" stroke="#31354c" stroke-width="1.5"/><circle r="4.6" fill="#34495a" stroke="#1f3142" stroke-width="1.4"/><circle r="1.5" fill="#ffd77a"/>'
    s += '<path d="M61 18 h7 v4 h-7Z" fill="none" stroke="#1f3142" stroke-width="1.8" stroke-linejoin="round"/><path d="M63 22 v4 q1.5 3 3 0 v-4" fill="none" stroke="#1f3142" stroke-width="1.5"/>'
    s += '</g></g>'
    return s
  }
  function dubaiHeli() {
    return '<g class="cl-heli">' + motion(D_HELI, 68, -4) + '<g transform="scale(.82)">' +
      '<path d="M-19 -13 H20 M0 -13 V-8" stroke="#273b51" stroke-width="1.7" stroke-linecap="round"/>' +
      '<path d="M-8 -8 Q3 -15 14 -9 Q20 -6 20 0 Q17 7 5 7 H-7 Q-15 5 -15 0Z" fill="#476b7e" stroke="#20364d" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M7 -7 Q15 -6 18 -1 L6 1Z" fill="#8be2e1" stroke="#1c4058" stroke-width="1"/><path d="M-7 -7 L-31 -11 L-34 -8 L-9 -1Z" fill="#e5b75f" stroke="#243a50" stroke-width="1.3" stroke-linejoin="round"/>' +
      '<path d="M-33 -14 L-27 -3" stroke="#f3d391" stroke-width="2.2" stroke-linecap="round"/><path d="M-9 8 L-11 13 H14 M7 8 L9 13 H17" fill="none" stroke="#21394f" stroke-width="1.4" stroke-linecap="round"/>' +
      '<path d="M-12 -3 H12" stroke="#ffdb7a" stroke-width="2" stroke-linecap="round" opacity=".9"/><circle cx="18" cy="4" r="1.4" fill="#ff6d68"/>' +
      '</g></g>'
  }

  function dubaiItems() {
    var items = []
    // Three camels form one slow caravan looping the left dune garden.
    var camelColors = ['#ffcf75', '#ef8f68', '#f6ddac']
    for (var c = 0; c < 3; c++) items.push({ kind: 'camel', low: c !== 1, html: '<g class="cl-camel-caravan" data-life="camel-' + (c + 1) + '">' + motion(D_CAMEL_PATH, 52, -(18 + c * 1.7)) + dubaiCamel() + '</g>' })
    for (var p = 0; p < D_PALMS.length; p++) items.push({ kind: 'palm', low: p < 2, html: dubaiPalm(D_PALMS[p], p) })
    for (var i = 0; i < 4; i++) items.push({ kind: 'car', low: i % 2 === 0, html: dubaiCar(i) })
    // Basin traffic: two dhows and two launches, all staying inside the blue bowl.
    var sailPaths = ['M305 901 C350 878 412 874 487 880', 'M482 891 C420 886 356 887 314 904']
    for (var a = 0; a < 2; a++) items.push({ kind: 'sailboat', low: a === 0, html: '<g class="cl-sailboat-move" data-life="dhow-' + (a + 1) + '">' + motion(sailPaths[a], a ? 43 : 38, a ? -17 : -5) + sailboat(a) + '</g>' })
    var speedPaths = ['M299 925 C351 931 413 926 480 916', 'M497 922 C440 921 388 927 324 923']
    for (var b = 0; b < 2; b++) items.push({ kind: 'speedboat', low: b === 0, html: '<g class="cl-speedboat-move" data-life="speedboat-' + (b + 1) + '">' + motion(speedPaths[b], b ? 28 : 23, b ? -15 : -4) + speedboat(b) + '</g>' })
    items.push({ kind: 'fountain', low: true, html: dubaiFountain() })
    items.push({ kind: 'helicopter', low: false, html: dubaiHeli() })
    items.push({ kind: 'crane', low: false, html: dubaiCraneArm() })
    var peoples = [['#ef6f6c', '#f7cfa0', '#372c3e'], ['#45bfb5', '#f0c096', '#633f37'], ['#ffd068', '#edb98b', '#423248']]
    for (var q = 0; q < 3; q++) items.push({ kind: 'pedestrian', low: q === 0, html: '<g class="cl-walker" data-life="walker-' + (q + 1) + '"><animateMotion dur="' + [27, 32, 24][q] + 's" begin="' + [-2, -11, -19][q] + 's" repeatCount="indefinite" rotate="0" path="' + D_PROM + '"/><g class="cl-anim cl-walk" style="' + timing(0, -q * .29) + '">' + dubaiWalker(peoples[q][0], peoples[q][1], peoples[q][2]) + '</g></g>' })
    return items
  }
  // =====================================================================
  // VENICE — a small stone campo, concentric canals, arcaded houses and quay.
  // =====================================================================
  var V_PLAZA = { x: -560, y: 176, rx: 112, ry: 36 }
  var V_RING = ellipsePath(-560, 174, 160, 70)
  var V_OUTER = ellipsePath(-560, 180, 210, 125)
  var V_HOMES = [
    { x: -635, y: 185, w: 42, h: 34, wall: '#db8978', roof: '#a44f47', trim: '#ffe3ac', shutter: '#2e807a', lit: '#ffd582' },
    { x: -500, y: 184, w: 40, h: 40, wall: '#e4b56c', roof: '#9b5d4d', trim: '#fff0c8', shutter: '#8c4d68', lit: '#ffd47c' }
  ]
  var V_LINES = [
    { a: { x: -613, y: 161.5 }, b: { x: -521, y: 160.5 }, cy: 177.5 },
    { a: { x: -613, y: 172.5 }, b: { x: -521, y: 171.5 }, cy: 188 }
  ]
  var V_CLOTHES = [
    { line: 0, t: .30, dur: 5.2, delay: -1.1, fill: '#ff806d', type: 'shirt' },
    { line: 0, t: .67, dur: 4.5, delay: -.2, fill: '#fff0c9', type: 'cloth' },
    { line: 1, t: .27, dur: 4.8, delay: -2.3, fill: '#52c7bd', type: 'dress' },
    { line: 1, t: .64, dur: 5.7, delay: -.8, fill: '#ffd36e', type: 'cloth' }
  ]
  var V_LAMPS = [
    { px: -648, baseY: 187, topY: 151, headX: -641, headY: 157, dur: 3.6, delay: -.5 },
    { px: -474, baseY: 186, topY: 150, headX: -481, headY: 156, dur: 4.4, delay: -1.7 },
    { px: -562, baseY: 207, topY: 170, headX: -555, headY: 176, dur: 3.9, delay: -2.5 }
  ]
  function ropePoint(line, t) {
    var a = line.a, b = line.b, u = 1 - t
    return { x: u * u * a.x + 2 * t * u * ((a.x + b.x) / 2) + t * t * b.x, y: u * u * a.y + 2 * t * u * line.cy + t * t * b.y }
  }
  function veniceHouse(h) {
    var w = h.w, hw = w / 2, hh = h.h, s = '<g transform="translate(' + h.x + ' ' + h.y + ')">'
    // Cast shadow drifts to the same lower-right side as the Dubai buildings.
    s += '<ellipse cx="8" cy="2.6" rx="31" ry="8.4" fill="#43384d" opacity=".23"/><ellipse cx="5" cy="1.5" rx="24" ry="6.5" fill="#43384d" opacity=".25"/><ellipse cx="2" cy=".7" rx="16" ry="4.6" fill="#43384d" opacity=".24"/>'
    // Stone steps and two raised plinth courses.
    s += '<ellipse cx="1" cy="-1" rx="' + (hw + 8) + '" ry="8.4" fill="#7c737a" stroke="#473e54" stroke-width="1.5"/>'
    s += '<ellipse cx="0" cy="-3" rx="' + (hw + 4) + '" ry="7.1" fill="#ead6af" stroke="#756270" stroke-width="1.4"/>'
    s += '<path d="M-' + (hw + 3) + ' -3 H' + (hw + 1) + '" stroke="#ffefd0" stroke-width="1.6" opacity=".85"/>'
    // Facade and warm side return.
    s += '<rect x="' + (-hw) + '" y="' + (-hh - 5) + '" width="' + w + '" height="' + hh + '" rx="1.5" fill="' + h.wall + '" stroke="#343149" stroke-width="1.8"/>'
    s += '<rect x="' + (hw - 8) + '" y="' + (-hh - 4) + '" width="7" height="' + (hh - 1) + '" fill="#473955" opacity=".16"/>'
    s += '<rect x="' + (-hw + 1) + '" y="-12" width="' + (w - 2) + '" height="7" fill="' + h.trim + '" opacity=".55"/>'
    s += '<path d="M' + (-hw) + ' -12 H' + hw + ' M' + (-hw) + ' ' + (-hh - 3) + ' H' + hw + '" stroke="#4a3447" stroke-width="1" opacity=".5"/>'
    // Terracotta roof with a warm lit edge and a little Venetian cusp.
    s += '<path d="M' + (-hw - 5) + ' ' + (-hh - 3) + ' Q-8 ' + (-hh - 10) + ' 0 ' + (-hh - 17) + ' Q8 ' + (-hh - 10) + ' ' + (hw + 5) + ' ' + (-hh - 3) + ' L' + (hw + 1) + ' ' + (-hh + 1) + ' H' + (-hw - 1) + 'Z" fill="' + h.roof + '" stroke="#3a3148" stroke-width="1.8" stroke-linejoin="round"/>'
    s += '<path d="M' + (-hw) + ' ' + (-hh - 4) + ' H' + hw + ' M-10 ' + (-hh - 11) + ' L0 ' + (-hh - 17) + ' L10 ' + (-hh - 11) + '" fill="none" stroke="#ffb978" stroke-width="1.2" opacity=".75" stroke-linejoin="round"/>'
    // Chimney and tile detail.
    s += '<rect x="' + (hw - 16) + '" y="' + (-hh - 15) + '" width="5.5" height="10" rx="1" fill="#9b5f58" stroke="#453144" stroke-width="1.1"/><path d="M' + (hw - 18) + ' ' + (-hh - 15) + ' h9.5" stroke="#f3bc8d" stroke-width="1.8" stroke-linecap="round"/>'
    // Upper windows: deep teal glass, ivory surrounds, coloured shutters.
    var xs = [-12, 11], wy = -hh + 8
    for (var i = 0; i < xs.length; i++) {
      var x = xs[i]
      s += '<rect x="' + (x - 5.8) + '" y="' + (wy - 1.3) + '" width="11.6" height="14.2" rx="4" fill="' + h.trim + '" stroke="#4d3b50" stroke-width="1"/>'
      s += '<rect x="' + (x - 3.8) + '" y="' + (wy + .5) + '" width="7.6" height="10.6" rx="3" fill="' + (i === 1 ? h.lit : '#27516b') + '" stroke="#3d3a55" stroke-width=".8"/>'
      s += '<path d="M' + x + ' ' + (wy + 1) + ' V' + (wy + 11) + '" stroke="#ffedbc" stroke-width=".8" opacity=".55"/>'
      s += '<rect x="' + (x - 8.8) + '" y="' + (wy + 1.5) + '" width="2.8" height="10" rx=".8" fill="' + h.shutter + '"/><rect x="' + (x + 6) + '" y="' + (wy + 1.5) + '" width="2.8" height="10" rx=".8" fill="' + h.shutter + '"/>'
      s += '<path d="M' + (x - 6.5) + ' ' + (wy + 14) + ' h13" stroke="#5d4260" stroke-width="1.5" stroke-linecap="round"/>'
    }
    // Arched ground-floor door and lit sidelights.
    s += '<path d="M-6 -5 V-14 Q0 -22 6 -14 V-5Z" fill="#2c4562" stroke="#44364d" stroke-width="1.3"/><path d="M0 -16 V-5 M-3 -5 V-13 M3 -5 V-13" stroke="#8abcc5" stroke-width=".8" opacity=".65"/>'
    s += '<circle cx="3.7" cy="-10" r=".8" fill="#ffd477"/>'
    s += '<circle cx="-14" cy="-17" r="3.2" fill="#fff0b5" stroke="#5f3e45" stroke-width=".8"/><path d="M-14 -20 V-24" stroke="#413348" stroke-width="1.3"/>'
    s += '</g>'
    return s
  }
  function veniceGround() {
    var s = '<g class="cl-ground-venice" data-city-life-ground="venice" aria-hidden="true" pointer-events="none">'
    // Cool, faintly blue far-water wash.
    s += '<rect x="-3800" y="-2200" width="7600" height="800" fill="#94c4d7" opacity=".07"/>'
    // Two concentric deeper-water canals around the little stone campo.
    s += '<g fill="none" stroke-linecap="round" stroke-linejoin="round">'
    s += '<path d="' + V_OUTER + '" stroke="#0f6580" stroke-width="32" opacity=".62"/><path d="' + V_OUTER + '" stroke="#63c4c7" stroke-width="1.2" opacity=".42"/>'
    s += '<path d="' + V_RING + '" stroke="#0d617b" stroke-width="27" opacity=".7"/><path d="' + V_RING + '" stroke="#50b4bd" stroke-width="1.1" opacity=".4"/>'
    s += '<path d="' + V_OUTER + '" stroke="#a5e6df" stroke-width="1.3" stroke-dasharray="9 29 18 44" opacity=".36"/>'
    s += '<path d="' + V_RING + '" stroke="#a5e6df" stroke-width="1.2" stroke-dasharray="7 22 15 34" opacity=".38"/>'
    s += '</g>'
    // Campo foundation: wet shadow, stone quay, worn paving, inset tracery.
    var cx = V_PLAZA.x, cy = V_PLAZA.y, rx = V_PLAZA.rx, ry = V_PLAZA.ry
    s += '<defs><clipPath id="cl-venice-plaza-clip"><ellipse cx="' + cx + '" cy="' + (cy - 1) + '" rx="' + (rx - 3) + '" ry="' + (ry - 3) + '"/></clipPath></defs>'
    s += '<ellipse cx="' + (cx + 3) + '" cy="' + (cy + 11) + '" rx="' + (rx + 8) + '" ry="' + (ry + 8) + '" fill="#0a4865" opacity=".58"/>'
    s += '<ellipse cx="' + (cx + 1) + '" cy="' + (cy + 4) + '" rx="' + (rx + 5) + '" ry="' + (ry + 4) + '" fill="#526078" stroke="#1e324b" stroke-width="2.2"/>'
    s += '<ellipse cx="' + (cx - 1) + '" cy="' + (cy + 1) + '" rx="' + (rx + 1) + '" ry="' + (ry + 1) + '" fill="#b09b88" stroke="#4f4e65" stroke-width="2"/>'
    s += '<ellipse cx="' + (cx - 1) + '" cy="' + (cy - 1) + '" rx="' + rx + '" ry="' + ry + '" fill="#d8bd99" stroke="#68576b" stroke-width="2.2"/>'
    s += '<ellipse cx="' + (cx - 1) + '" cy="' + (cy - 1) + '" rx="' + (rx - 3) + '" ry="' + (ry - 3) + '" fill="#cfb18d" stroke="#f6e1b7" stroke-width="1.4"/>'
    // Static paving pattern clipped to the campo.
    s += '<g clip-path="url(#cl-venice-plaza-clip)" fill="none">'
    s += '<ellipse cx="' + cx + '" cy="' + (cy - 1) + '" rx="91" ry="27" stroke="#a68670" stroke-width="1.1" opacity=".8"/>'
    s += '<ellipse cx="' + cx + '" cy="' + (cy - 1) + '" rx="70" ry="20" stroke="#f0d8ac" stroke-width="1.1" opacity=".8"/>'
    s += '<ellipse cx="' + cx + '" cy="' + (cy - 1) + '" rx="48" ry="13.5" stroke="#a68670" stroke-width="1.1" opacity=".8"/>'
    var rays = 'M' + cx + ' ' + (cy - 1)
    for (var j = 0; j < 16; j++) { var a = j * Math.PI / 8; rays += ' M' + n(cx + Math.cos(a) * 49) + ' ' + n(cy - 1 + Math.sin(a) * 13.7) + ' L' + n(cx + Math.cos(a) * 90) + ' ' + n(cy - 1 + Math.sin(a) * 26.5) }
    s += '<path d="' + rays + '" stroke="#9f806c" stroke-width=".9" opacity=".65"/>'
    s += '<path d="M' + (cx - 96) + ' ' + (cy + 5) + ' Q' + cx + ' ' + (cy + 15) + ' ' + (cx + 94) + ' ' + (cy + 4) + '" stroke="#f8e3b8" stroke-width="3" opacity=".35"/>'
    s += '</g>'
    // Rim highlight at upper-left (same daylight direction as Dubai).
    s += '<path d="M' + (cx - 99) + ' ' + (cy - 11) + ' Q' + cx + ' ' + (cy - 42) + ' ' + (cx + 99) + ' ' + (cy - 11) + '" fill="none" stroke="#fff0c9" stroke-width="2.2" opacity=".8" stroke-linecap="round"/>'
    s += '<path d="M' + (cx - 106) + ' ' + (cy + 1) + ' Q' + cx + ' ' + (cy + 39) + ' ' + (cx + 106) + ' ' + (cy + 1) + '" fill="none" stroke="#6f7684" stroke-width="2.4" opacity=".8"/>'
    // Two pastel facades grounded on the campo.
    s += veniceHouse(V_HOMES[0]) + veniceHouse(V_HOMES[1])
    // Clothes lines and their iron wall hooks.
    for (var l = 0; l < V_LINES.length; l++) {
      var line = V_LINES[l], ctrlX = (line.a.x + line.b.x) / 2
      s += '<path d="M' + line.a.x + ' ' + line.a.y + ' Q' + ctrlX + ' ' + line.cy + ' ' + line.b.x + ' ' + line.b.y + '" fill="none" stroke="#443245" stroke-width="1.25" stroke-linecap="round"/>'
      s += '<circle cx="' + line.a.x + '" cy="' + line.a.y + '" r="1.7" fill="#2d3147"/><circle cx="' + line.b.x + '" cy="' + line.b.y + '" r="1.7" fill="#2d3147"/>'
    }
    // Wrought-iron lantern posts: poles stay baked into the terrain; only glowing heads animate.
    for (var k = 0; k < V_LAMPS.length; k++) {
      var p = V_LAMPS[k]
      s += '<g fill="none" stroke="#26344d" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">'
      s += '<ellipse cx="' + (p.px + 3) + '" cy="' + (p.baseY + 1.4) + '" rx="7" ry="2.3" fill="#33405a" stroke="none" opacity=".3" transform="rotate(-13 ' + (p.px + 3) + ' ' + (p.baseY + 1.4) + ')"/>'
      s += '<ellipse cx="' + p.px + '" cy="' + p.baseY + '" rx="4.2" ry="1.5" fill="#26344d" stroke="none"/>'
      s += '<path d="M' + p.px + ' ' + p.baseY + ' V' + p.topY + ' Q' + p.px + ' ' + (p.topY - 5) + ' ' + p.headX + ' ' + (p.topY - 1) + ' V' + (p.headY - 5) + '"/>'
      s += '<path d="M' + (p.px - 3) + ' ' + (p.topY + 8) + ' H' + (p.px + 3) + '" stroke="#d8a95e" stroke-width="1.3"/></g>'
    }
    // Striped mooring poles at the bank, purely static.
    var poles = [[-426, 231, 23], [-426, 242, 17], [-702, 209, 19]]
    for (var q = 0; q < poles.length; q++) {
      var pp = poles[q], x = pp[0], bot = pp[1], top = bot - pp[2]
      s += '<g><path d="M' + (x + 2) + ' ' + bot + ' l4 2 -5 2Z" fill="#0b4a63" opacity=".45"/><path d="M' + x + ' ' + bot + ' V' + top + '" stroke="#fff0cc" stroke-width="3.3" stroke-linecap="round"/>'
      s += '<path d="M' + x + ' ' + (bot - 4) + ' V' + (top + 3) + '" stroke="#e25561" stroke-width="3.3" stroke-dasharray="3.6 4"/><circle cx="' + x + '" cy="' + (top - 1) + '" r="2.4" fill="#ffd77a" stroke="#8e573c" stroke-width=".9"/></g>'
    }
    s += '</g>'
    return s
  }
  function veniceGondola(styleIndex) {
    var seats = ['#ef7167', '#f2a250', '#dc6a75', '#f3c85f'], seat = seats[styleIndex % 4]
    var s = '<g class="cl-gondola-move" data-life="gondola-' + (styleIndex + 1) + '">' + motion(V_RING, 44, -(2 + styleIndex * 10.2)) + '<g transform="scale(.68)">'
    s += '<ellipse cx="0" cy="5.6" rx="34" ry="5.6" fill="#063f59" opacity=".42"/>'
    s += '<path d="M-33 -4 Q-24 8 0 7 Q22 7 34 -9 Q23 -2 4 -2 Q-15 -2 -33 -4Z" fill="#19294e" stroke="#0c1933" stroke-width="1.7" stroke-linejoin="round"/>'
    s += '<path d="M-27 -1 Q0 7 29 -5" fill="none" stroke="#ffd36b" stroke-width="1.9" stroke-linecap="round"/><path d="M-22 5 Q0 10 19 5" fill="none" stroke="#0d1b36" stroke-width="1.4" stroke-linecap="round"/>'
    s += '<path d="M-33 -4 Q-39 -15 -31 -22 Q-26 -20 -28 -11 Q-30 -8 -30 -11" fill="none" stroke="#ffd36b" stroke-width="2" stroke-linecap="round"/>'
    s += '<path d="M31 -7 Q34 -19 37 -24 M34 -23 H40 M34 -18 H39 M34 -13 H38 M37 -24 Q39 -19 36 -16" fill="none" stroke="#d9e4ef" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>'
    s += '<path d="M-12 -2 Q0 -7 14 -3 L15 2 Q2 5 -11 3Z" fill="' + seat + '" stroke="#392e4a" stroke-width="1.2"/><path d="M-6 -1 Q1 -3 8 -1" fill="none" stroke="#ffe4bd" stroke-width="1" opacity=".65"/>'
    // Gondolier: striped shirt, straw boater with ribbon, reaching for the oar.
    s += '<path d="M-21 -4 L-19 -14 L-12 -14 L-11 -4Z" fill="#20345e" stroke="#162542" stroke-width="1.1" stroke-linejoin="round"/>'
    s += '<path d="M-20 -13 Q-18 -24 -10 -23 L-8 -12 Q-14 -10 -20 -13Z" fill="#fff3da" stroke="#263653" stroke-width="1.2"/><path d="M-18 -20 L-10 -19 M-18 -16 L-9 -15" stroke="#243b62" stroke-width="1.8"/>'
    s += '<path d="M-17 -21 Q-12 -19 -7 -21" fill="none" stroke="#243b62" stroke-width="1.7" stroke-linecap="round"/>'
    s += '<circle cx="-13.2" cy="-27" r="3.2" fill="#edbd91" stroke="#49364d" stroke-width=".9"/><path d="M-14 -30.2 H-11.5" stroke="#563a45" stroke-width="1"/><ellipse cx="-13.2" cy="-29.5" rx="6.4" ry="1.7" fill="#ffe29a" stroke="#6d4d47" stroke-width=".8"/><path d="M-16.3 -29.7 Q-13 -35 -9.8 -29.7Z" fill="#ffe29a" stroke="#6d4d47" stroke-width=".8"/><path d="M-15.2 -29.6 H-11.2" stroke="#dc5661" stroke-width="1.4"/>'
    s += '<path d="M-11 -20 Q-8 -17 -7 -14" fill="none" stroke="#fff3da" stroke-width="3" stroke-linecap="round"/><circle cx="-7" cy="-14" r="1.9" fill="#edbd91"/>'
    // The oar rotates around the gondolier's hand at (-7,-14); CSS transform only.
    s += '<g transform="translate(-7 -14)"><g ' + anim('cl-oar', 2.8 + styleIndex * .17, -.5 - styleIndex * .31) + '><path d="M0 0 L14 20" fill="none" stroke="#e0ba80" stroke-width="1.9" stroke-linecap="round"/><path d="M12 18 Q20 22 17 30 Q9 25 9 20Z" fill="#c58d58" stroke="#684b48" stroke-width="1"/></g></g>'
    s += '</g></g>'
    return s
  }
  function veniceBus(variant) {
    var roof = variant ? '#3f9b9e' : '#d8934f', accent = variant ? '#6fd4c8' : '#ffd47d'
    var s = '<g class="cl-vaporetto-move" data-life="vaporetto-' + (variant + 1) + '">' + motion(V_OUTER, variant ? 58 : 52, variant ? -31 : -6) + '<g transform="scale(.6)">'
    s += '<path d="M-48 5 Q-67 9 -88 3 M-45 9 Q-65 15 -96 9 M-42 13 Q-58 20 -80 16" fill="none" stroke="#d2f3ef" stroke-width="2.5" stroke-linecap="round" opacity=".72"/>'
    s += '<ellipse cx="0" cy="8" rx="49" ry="6.5" fill="#063f59" opacity=".4"/>'
    s += '<path d="M-49 -4 Q-47 8 23 8 Q46 8 55 -4 L50 4 Q35 12 8 12 H-33 Q-45 11 -49 -4Z" fill="#1a395d" stroke="#10233f" stroke-width="1.7" stroke-linejoin="round"/>'
    s += '<path d="M-47 -1 Q0 5 53 -3" fill="none" stroke="' + accent + '" stroke-width="2.2" stroke-linecap="round"/>'
    s += '<rect x="-35" y="-22" width="61" height="20" rx="5" fill="#fff0cf" stroke="#293857" stroke-width="1.7"/><rect x="-37" y="-24" width="64" height="5" rx="2.3" fill="' + roof + '" stroke="#27354f" stroke-width="1.3"/>'
    s += '<rect x="27" y="-18" width="15" height="15" rx="3.5" fill="#f9e3b5" stroke="#293857" stroke-width="1.5"/><path d="M29 -16 H40 V-6 H29Z" fill="#72cbd3" opacity=".88"/>'
    s += '<path d="M-31 -17 H25 V-8 H-31Z" fill="#234e68" stroke="#17374f" stroke-width="1"/><path d="M-26 -17 V-8 M-17 -17 V-8 M-8 -17 V-8 M1 -17 V-8 M10 -17 V-8 M19 -17 V-8" stroke="#ffe6a3" stroke-width="1.8" opacity=".9"/>'
    s += '<path d="M-31 -5 H30" stroke="' + accent + '" stroke-width="1.8"/><rect x="-39" y="-15" width="4" height="10" rx="1.5" fill="' + accent + '"/>'
    s += '<circle cx="34" cy="-1" r="3.2" fill="none" stroke="#ff8368" stroke-width="2"/><circle cx="-26" cy="2" r="2.3" fill="none" stroke="#ffe7ad" stroke-width="1.5"/><circle cx="-14" cy="2" r="2.3" fill="none" stroke="#ffe7ad" stroke-width="1.5"/>'
    s += '<path d="M-52 -9 V-28 H-56 M-45 -25 V-11" stroke="#d1a05c" stroke-width="1.8" stroke-linecap="round"/><circle cx="50" cy="-4" r="2.1" fill="#fff1a6"/>'
    s += '</g></g>'
    return s
  }
  function venicePigeon(kind, dur, delay, x, y) {
    var cls = kind === 0 ? 'cl-pigeon' : kind === 1 ? 'cl-pigeon cl-pigeon-b' : 'cl-pigeon cl-pigeon-c'
    var s = '<g transform="translate(' + x + ' ' + y + ')"><g ' + anim(cls, dur, delay) + '><g transform="scale(1.08)">'
    s += '<ellipse cx="0" cy="1.1" rx="5.6" ry="1.4" fill="#24334a" opacity=".23"/>'
    s += '<path d="M-8 0 Q-5 -5 1 -5 Q6 -4 9 -1 L12 0 Q8 1 5 3 Q0 4 -4 2Z" fill="#edf3f1" stroke="#53657d" stroke-width=".9" stroke-linejoin="round"/>'
    s += '<path d="M-3 -3 Q3 -8 8 -3 Q4 0 -3 -3Z" fill="#9bb7c3" stroke="#4c627a" stroke-width=".8"/><path d="M-4 -2 Q-9 -1 -11 1" fill="none" stroke="#8ba4b0" stroke-width="1.2" stroke-linecap="round"/>'
    s += '<circle cx="6.5" cy="-4.2" r="2.1" fill="#d7dfe1" stroke="#53617a" stroke-width=".7"/><path d="M8.2 -4.4 L11 -3.4 8.3 -3Z" fill="#e89648"/><circle cx="7.1" cy="-4.8" r=".55" fill="#1d293a"/>'
    s += '<path d="M-.6 2 V4.3 M2.6 2 V4.3" stroke="#b0764b" stroke-width=".9" stroke-linecap="round"/>'
    s += '</g></g></g>'
    return s
  }
  function veniceCloth(c) {
    var line = V_LINES[c.line], p = ropePoint(line, c.t), fill = c.fill
    var art
    if (c.type === 'shirt') art = '<path d="M-3.2 0 H3.2 L8 3.3 L6 8 L4.2 6.5 L4.8 15 Q0 16.2 -4.8 15 L-4.2 6.5 L-6 8 L-8 3.3Z" fill="' + fill + '" stroke="#55405a" stroke-width=".95" stroke-linejoin="round"/><path d="M0 1 V14.2" stroke="#b54e57" stroke-width=".8" opacity=".55"/><path d="M-3 0 Q0 2.6 3 0" fill="none" stroke="#fff1ca" stroke-width=".9"/>'
    else if (c.type === 'dress') art = '<path d="M-3.5 0 H3.5 L4.6 4 L7 8.6 L9.5 16 Q4 18 -9.5 16 L-7 8.6 L-4.6 4Z" fill="' + fill + '" stroke="#3e485a" stroke-width=".95" stroke-linejoin="round"/><path d="M-3.5 4.5 H3.5 M-6.4 12 Q0 13.6 6.4 12" fill="none" stroke="#fff0c5" stroke-width=".9" opacity=".78"/><circle cx="0" cy="9.5" r="1.2" fill="#ffe29a"/>'
    else art = '<path d="M-5.5 0 H5.5 L6 13.4 Q4.8 16.1 3.4 13.9 Q2 16 0 13.9 Q-2 16 -3.4 13.9 Q-4.8 16 -6 13.4Z" fill="' + fill + '" stroke="#6b5260" stroke-width=".95" stroke-linejoin="round"/><path d="M-3.4 2 V13 M3.4 2 V13 M-5 9.5 H5" fill="none" stroke="#d9855e" stroke-width=".75" opacity=".7"/><path d="M-5.5 0 H5.5" stroke="#fff5d8" stroke-width="1.2" stroke-linecap="round"/>'
    return '<g transform="translate(' + n(p.x) + ' ' + n(p.y - 1) + ')"><g ' + anim('cl-cloth', c.dur, c.delay) + '>' + art + '</g></g>'
  }
  function veniceShimmer(variant, dur, delay) {
    if (!variant) return '<g ' + anim('cl-shimmer', dur, delay) + ' fill="none" stroke-linecap="round">' +
      '<path d="M-738 122 q6 -3 12 0 t12 0" stroke="#d6fff4" stroke-width="2.1"/><path d="M-711 107 q4 -2 8 0 t8 0" stroke="#95e3e5" stroke-width="1.5"/>' +
      '<path d="M-683 125 q4 -2 8 0 t8 0" stroke="#ffefc0" stroke-width="1.8"/><path d="M-750 149 q3 -2 6 0 t6 0" stroke="#95e3e5" stroke-width="1.4"/>' +
      '<circle cx="-722" cy="116" r="1.4" fill="#fff5c9" stroke="none"/><circle cx="-671" cy="117" r="1.1" fill="#d6fff4" stroke="none"/></g>'
    return '<g ' + anim('cl-shimmer', dur, delay) + ' fill="none" stroke-linecap="round">' +
      '<path d="M-530 234 q5 -3 10 0 t10 0" stroke="#ffedc0" stroke-width="1.8"/><path d="M-486 229 q4 -2 8 0 t8 0" stroke="#c9fbf1" stroke-width="1.6"/>' +
      '<path d="M-424 220 q4 -2 8 0 t8 0" stroke="#d6fff4" stroke-width="1.5"/><circle cx="-453" cy="224" r="1.1" fill="#fff5c9" stroke="none"/></g>'
  }
  function veniceLantern(l, i) {
    var s = '<g transform="translate(' + l.headX + ' ' + l.headY + ')"><g ' + anim('cl-flicker', l.dur, l.delay) + '>'
    s += '<ellipse cx="0" cy="1" rx="11" ry="12" fill="#ffd36e" opacity=".17"/><ellipse cx="0" cy="1" rx="6.5" ry="8" fill="#ffe49d" opacity=".22"/>'
    s += '<path d="M0 -8 V-5 M-2.4 -6 H2.4" stroke="#493145" stroke-width="1.5" stroke-linecap="round"/>'
    s += '<path d="M-3 -5 H3 L5.2 -2.5 V4 L3 6.8 H-3 L-5.2 4 V-2.5Z" fill="' + ['#ffd36e', '#ffb85c', '#ffe28a'][i] + '" stroke="#7d463c" stroke-width="1.2" stroke-linejoin="round"/>'
    s += '<path d="M-5 -2.5 H5 M-4.5 4.2 H4.5 M0 -5 V6.8" stroke="#9c603e" stroke-width=".8" opacity=".8"/><ellipse cx="0" cy=".5" rx="1.9" ry="3.2" fill="#fff7cc"/>'
    s += '<path d="M-2 7.5 H2" stroke="#59394a" stroke-width="1.3" stroke-linecap="round"/></g></g>'
    return s
  }
  function veniceItems() {
    var items = []
    for (var g = 0; g < 4; g++) items.push({ kind: 'gondola', low: g === 0 || g === 2, html: veniceGondola(g) })
    for (var v = 0; v < 2; v++) items.push({ kind: 'vaporetto', low: v === 0, html: veniceBus(v) })
    var p = [[-596, 189, 6.8, -.4], [-556, 192, 7.6, -2.1], [-531, 186, 6.2, -3.4]]
    for (var b = 0; b < 3; b++) items.push({ kind: 'pigeon', low: b === 0, html: venicePigeon(b, p[b][2], p[b][3], p[b][0], p[b][1]) })
    items.push({ kind: 'glint', low: true, html: veniceShimmer(0, 4.4, -.7) })
    items.push({ kind: 'glint', low: false, html: veniceShimmer(1, 5.1, -2.2) })
    var bridgeWalkers = [
      { x: -484, y: 539, dur: 21, delay: -3, color: '#ef6f6c', skin: '#f4c9a0', hair: '#342b3f' },
      { x: -658, y: 612, dur: 24, delay: -11, color: '#50bfb4', skin: '#eab88e', hair: '#5c3b35' }
    ]
    for (var w = 0; w < bridgeWalkers.length; w++) {
      var it = bridgeWalkers[w]
      items.push({ kind: 'bridge-walker', low: w === 0, html: '<g transform="translate(' + it.x + ' ' + it.y + ')"><g ' + anim('cl-bridgewalk', it.dur, it.delay) + '>' + dubaiWalker(it.color, it.skin, it.hair) + '</g></g>' })
    }
    for (var l = 0; l < V_LAMPS.length; l++) items.push({ kind: 'lantern', low: l < 2, html: veniceLantern(V_LAMPS[l], l) })
    for (var c = 0; c < V_CLOTHES.length; c++) items.push({ kind: 'laundry', low: c < 2, html: veniceCloth(V_CLOTHES[c]) })
    return items
  }
  // =====================================================================
  // Static grounding for every board tile, applied only on Dubai / Venice.
  // =====================================================================
  function groundBuilding(group, t, M) {
    if (!group || !t) return
    var sand = M === MODES.dubai || (M && M.name === '迪拜')
    var name = String(t.name || ''), lv = Number(t.level) || 0
    var big = t.type === 'big' || lv >= 2 || /塔|楼|宫|教堂|殿|寺|庙|银行|医院|酒店|饭店|商场|中心|车站|机场|城堡|广场|市场|博物馆|歌剧院|码头|清真寺|修道院/.test(name)
    var dst = sand ? ['#f0c985', '#d7a15f', '#996942', '#ffe4a1'] : ['#e9d9bd', '#b7a693', '#706c7e', '#fff2d1']
    var s = ''
    if (big) {
      var rx = t.type === 'big' || lv >= 3 ? 41 : 34, ry = rx * .31
      s += '<ellipse cx="' + (6 + rx * .07) + '" cy="' + (3.2 + ry * .16) + '" rx="' + (rx + 5.5) + '" ry="' + (ry + 2.2) + '" fill="#0b1020" opacity=".13"/>'
      s += '<ellipse cx="' + (4 + rx * .05) + '" cy="' + (2.2 + ry * .1) + '" rx="' + (rx + 1) + '" ry="' + (ry + .6) + '" fill="#0b1020" opacity=".17"/>'
      s += '<ellipse cx="' + (2 + rx * .04) + '" cy="' + (1.3 + ry * .05) + '" rx="' + (rx - 7) + '" ry="' + (ry - 2.4) + '" fill="#0b1020" opacity=".22"/>'
      s += '<ellipse cx="1.2" cy="2.3" rx="' + rx + '" ry="' + ry + '" fill="' + dst[2] + '" stroke="#17243b" stroke-opacity=".38" stroke-width="1.1"/>'
      s += '<ellipse cx=".4" cy=".2" rx="' + (rx - 3.2) + '" ry="' + (ry - 1.8) + '" fill="' + dst[1] + '" stroke="' + dst[3] + '" stroke-width="1.1"/>'
      s += '<ellipse cx="-.5" cy="-1.6" rx="' + (rx - 7.5) + '" ry="' + (ry - 3.5) + '" fill="' + dst[0] + '" opacity=".95"/>'
      s += '<path d="M' + (-rx + 9) + ' ' + (-ry * .34) + ' Q0 ' + (-ry - 1.6) + ' ' + (rx - 13) + ' ' + (-ry * .2) + '" fill="none" stroke="' + dst[3] + '" stroke-width="1.35" stroke-linecap="round" opacity=".8"/>'
    } else {
      var sr = /银行|医院|邮局|警局|车站|机场/.test(name) ? 35 : 27
      var sh = sr * .326
      s += '<ellipse cx="' + (sr * .22 + 2) + '" cy="' + (sh * .24 + 1.2) + '" rx="' + (sr + 2.5) + '" ry="' + (sh + 1.4) + '" fill="#0b1020" opacity=".13"/>'
      s += '<ellipse cx="' + (sr * .14 + 1) + '" cy="' + (sh * .12 + .6) + '" rx="' + sr + '" ry="' + sh + '" fill="#0b1020" opacity=".18"/>'
      s += '<ellipse cx="' + (sr * .08) + '" cy="' + (sh * .04) + '" rx="' + (sr * .67) + '" ry="' + (sh * .67) + '" fill="#0b1020" opacity=".22"/>'
    }
    var d = document.createElementNS(NS, 'g')
    d.setAttribute('class', 'cl-tile-ground')
    d.setAttribute('data-grounding', big ? 'plinth-shadow' : 'shadow')
    d.setAttribute('pointer-events', 'none')
    d.setAttribute('aria-hidden', 'true')
    d.innerHTML = s
    group.insertBefore(d, group.firstChild)
  }

  function finishGround(g, M, sand) {
    if (!g || !document) return
    var d = document.createElementNS(NS, 'g')
    d.setAttribute('class', 'cl-depth-wash')
    d.setAttribute('data-city-life-depth', sand ? 'dubai' : 'venice')
    d.setAttribute('pointer-events', 'none')
    d.setAttribute('aria-hidden', 'true')
    d.innerHTML = sand
      ? '<rect x="-3800" y="-2200" width="7600" height="2350" fill="#6e8fc2" opacity=".075"/><rect x="-3800" y="-2200" width="7600" height="1580" fill="#5c7db5" opacity=".07"/><rect x="-3800" y="-2200" width="7600" height="880" fill="#6d91c7" opacity=".055"/>'
      : '<rect x="-3800" y="-2200" width="7600" height="2200" fill="#8bb7d0" opacity=".075"/><rect x="-3800" y="-2200" width="7600" height="1350" fill="#7aa6c9" opacity=".065"/><rect x="-3800" y="1060" width="7600" height="500" fill="#063b59" opacity=".075"/>'
    g.appendChild(d)
  }

  function avoidStatic(x, y, kind, M) {
    if (M === MODES.dubai || !M || M.name === '迪拜') return inDubaiReserve(x, y, kind, 0)
    return false
  }

  // =====================================================================
  // Optional weather storytelling. Nodes exist only while a countdown or storm is active.
  // All of it is CSS transform/opacity inside #traffic; no JavaScript runs per frame.
  // =====================================================================
  var W_LIMITS = { restCamels: 3, grains2: 8, gusts2: 4, grains1: 16, gusts1: 6, ripples: 4, bubbles: 8, stormGrains: 24, stormGusts: 8 }
  function rng(seed) { var s = seed >>> 0; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296 } }
  function dubaiRestingCamel(x, y, flip, tone) {
    var c = tone ? '#a55d42' : '#99533c', dark = tone ? '#713d36' : '#66312d', saddle = tone ? '#e5b45e' : '#f0b24f'
    var body = '<ellipse cx="4" cy="3.2" rx="32" ry="7" fill="#4c3332" opacity=".2"/><ellipse cx="1.5" cy="1.8" rx="23" ry="4.9" fill="#4c3332" opacity=".23"/>'
    body += '<g transform="translate(0 0) scale(.82 .48)"><path fill="' + c + '" stroke="' + dark + '" stroke-width="2.8" stroke-linejoin="round" d="M-19 -1l3 -19q-3 -9 5 -11q8 -13 17 0q9 6 9 -13q1 -9 13 -3l3 5h-9q2 23 -9 25l3 17h-4l-5 -16h-16l-5 15z"/><path fill="' + saddle + '" stroke="' + dark + '" stroke-width="1.5" d="M-12 -29h17v9h-17z"/><path d="M-4 -28h6v8h-6z" fill="#d95e50"/></g>'
    body += '<path d="M-15 1 Q-3 -7 12 0 M-8 3 Q3 -1 18 3" fill="none" stroke="' + dark + '" stroke-width="2.6" stroke-linecap="round"/>'
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + (flip ? -1 : 1) + ' 1)">' + body + '</g>'
  }
  function dubaiWatch(days, low) {
    var watch2 = days <= 2
    var grains = days === 1 ? (low ? 8 : W_LIMITS.grains1) : watch2 ? (low ? 4 : W_LIMITS.grains2) : 0
    var gusts = days === 1 ? (low ? 3 : W_LIMITS.gusts1) : watch2 ? (low ? 2 : W_LIMITS.gusts2) : 0
    var veil = days === 1 ? [.27, .39] : watch2 ? [.15, .25] : [.065, .13]
    var s = '<g class="cl-weather cl-weather-dubai cl-watch-' + days + '" pointer-events="none" aria-hidden="true">'
    s += '<rect class="cl-dust-veil" x="-2300" y="-800" width="4600" height="2800" fill="#ffc54e" style="--lo:' + veil[0] + ';--hi:' + veil[1] + ';--cl-dur:' + (days === 1 ? 3.8 : watch2 ? 5.2 : 7.4) + 's;--cl-delay:-1.4s"/>'
    var sy = days === 1 ? 1.05 : watch2 ? .72 : .36, wy = days === 1 ? 452 : watch2 ? 430 : 410
    var fill = days === 1 ? '#e4a95f' : watch2 ? '#f5cd82' : '#ffeaad', base = days === 1 ? .86 : watch2 ? .6 : .32
    s += '<g transform="translate(0 ' + wy + ') scale(1 ' + sy + ')" opacity="' + base + '"><path class="cl-horizon" fill="' + fill + '" style="--cl-dur:' + (days === 1 ? 3.2 : watch2 ? 5 : 8) + 's;--cl-delay:-1.2s" d="M-1800 112 C-1720 80 -1660 54 -1580 82 C-1520 24 -1420 37 -1370 73 C-1300 11 -1160 23 -1090 64 C-1030 30 -940 36 -890 74 C-810 28 -700 30 -640 68 C-560 22 -470 30 -400 74 C-330 40 -220 42 -160 76 C-90 28 20 32 90 72 C180 24 290 32 360 70 C440 30 560 38 640 72 C720 26 820 30 890 68 C970 22 1080 30 1160 74 C1240 34 1340 42 1410 78 C1500 38 1600 54 1700 92 L1800 106 L1800 205 L-1800 205Z"/></g>'
    if (watch2) {
      var camels = [[-525, 973, 0, 0], [-438, 984, 0, 1], [-347, 967, 1, 0]]
      s += '<g class="cl-camels-rest">'
      for (var c = 0; c < camels.length; c++) s += dubaiRestingCamel(camels[c][0], camels[c][1], camels[c][2], camels[c][3])
      s += '</g>'
    }
    var r = rng(7141 + days * 97), i
    for (i = 0; i < grains; i++) {
      var gx = -760 + r() * 1450, gy = 310 + r() * 700, gr = .95 + r() * 2.2
      var gstyle = '--dx:' + n(480 + r() * 760) + 'px;--dy:' + n(-75 + r() * 120) + 'px;--cl-dur:' + n((days === 1 ? 1.9 : 2.8) + r() * 2) + 's;--cl-delay:' + n(-r() * 4.8) + 's'
      s += '<circle class="cl-dust-grain" cx="' + n(gx) + '" cy="' + n(gy) + '" r="' + n(gr) + '" fill="' + (i % 4 === 0 ? '#fff1c0' : i % 3 === 0 ? '#f5c176' : '#ffe4a0') + '" style="' + gstyle + '"/>'
    }
    var gustD = ['M0 0 Q28 -8 54 -1 Q79 4 106 -2 Q124 -5 138 -1', 'M0 2 Q35 -5 68 -1 Q92 2 116 -3 Q130 -5 146 -1', 'M0 -2 Q20 -7 43 -1 Q65 3 87 0 Q108 0 124 3']
    r = rng(9917 + days * 53)
    for (i = 0; i < gusts; i++) {
      var wx = -720 + r() * 700, wy2 = 330 + r() * 650
      var wstyle = '--dx:' + n((days === 1 ? 1050 : 820) + r() * 320) + 'px;--dy:' + n(-28 + r() * 58) + 'px;--cl-dur:' + n((days === 1 ? 2.2 : 4) + r() * 1.7) + 's;--cl-delay:' + n(-r() * 5) + 's'
      s += '<g transform="translate(' + n(wx) + ' ' + n(wy2) + ')"><path class="cl-wind-gust" d="' + gustD[i % gustD.length] + '" stroke-width="' + (days === 1 ? 1.7 : 1.15) + '" style="' + wstyle + '"/></g>'
    }
    s += '</g>'
    return s
  }
  function mooredGondola(x, y, k, flip) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + (flip ? -k : k) + ' ' + k + ')">' +
      '<ellipse cx="0" cy="5.5" rx="32" ry="5" fill="#063b54" opacity=".4"/><path d="M-31 -4 Q-23 8 0 7 Q22 7 32 -8 Q22 -2 4 -2 Q-14 -2 -31 -4Z" fill="#17294c" stroke="#0b1831" stroke-width="1.7"/><path d="M-25 -1 Q0 7 28 -4" fill="none" stroke="#ffd36b" stroke-width="1.8" stroke-linecap="round"/><path d="M-30 -4 Q-37 -14 -30 -20 Q-25 -18 -27 -10" fill="none" stroke="#ffd36b" stroke-width="1.8"/><path d="M29 -7 Q32 -17 34 -21 H39 Q36 -15 33 -7Z" fill="#ffe4a0" stroke="#263650" stroke-width="1.1"/><path d="M-14 -3 Q0 -6 14 -2 L15 2 Q0 5 -12 3Z" fill="#e96863" stroke="#3a304c" stroke-width="1.1"/><circle cx="23" cy="-7" r="2.4" fill="#ffd36b" opacity=".8"/></g>'
  }
  function veniceWatch(days, low, target) {
    var veil = days === 1 ? [.09, .18] : days === 2 ? [.11, .2] : [.07, .145]
    var s = '<g class="cl-weather cl-weather-venice cl-watch-' + days + '" pointer-events="none" aria-hidden="true">'
    s += '<rect class="cl-water-veil" x="-2300" y="-700" width="4600" height="2900" style="--lo:' + veil[0] + ';--hi:' + veil[1] + ';--cl-dur:' + (days === 3 ? 7.2 : 5.8) + 's;--cl-delay:-1.5s"/>'
    var ripples = [[-716, 102, 28], [-452, 230, 21], [-328, 165, 19], [-703, 241, 24]], nr = low ? 2 : W_LIMITS.ripples, j
    for (j = 0; j < nr; j++) {
      var rp = ripples[j]
      s += '<g transform="translate(' + rp[0] + ' ' + rp[1] + ')"><ellipse class="cl-ripple" rx="' + rp[2] + '" ry="' + n(rp[2] * .35) + '" style="--cl-dur:' + (5.6 + j * 1.15) + 's;--cl-delay:-' + n(1.2 + j * 1.6) + 's"/></g>'
    }
    if (days <= 2) {
      s += '<g transform="translate(-560 180)"><g class="cl-under-shadow"><path d="M-66 0 Q-44 -18 -2 -15 Q34 -14 53 -3 L72 -14 86 -2 72 11 54 2 Q28 15 -9 15 Q-42 14 -66 0Z" fill="#062f4a" opacity=".38"/><path d="M-37 -11 Q-16 -25 16 -12 Q21 -3 2 4 Q-18 -1 -37 -11Z" fill="#062f4a" opacity=".32"/><path d="M-4 -14 L7 -25 15 -13 M-11 14 L-2 23 7 14" fill="#062f4a" opacity=".3"/><path d="M-33 8 Q-5 4 17 8 Q32 9 43 4 Q24 13 -3 13Z" fill="#0a4864" opacity=".4"/></g></g>'
      s += mooredGondola(-683, 199, .72, false) + mooredGondola(-441, 201, .7, true)
    }
    if (days === 1 && target) {
      var off = [[-78, 20, 3.5, -6, -25], [76, 15, 4.6, 5, -32], [-65, -20, 2.7, -3, -22], [64, -23, 3.9, 4, -29], [-30, 42, 3.3, -4, -27], [25, -45, 2.7, 3, -23], [-94, 4, 2.2, -4, -19], [94, -2, 3.1, 4, -25]], nb = low ? 4 : W_LIMITS.bubbles
      s += '<g class="cl-forecast-bubbles" transform="translate(' + target.x + ' ' + target.y + ')">'
      for (j = 0; j < nb; j++) {
        var b = off[j]
        s += '<g transform="translate(' + b[0] + ' ' + b[1] + ')"><g class="cl-bubble-rise" style="--bdx:' + b[3] + 'px;--bdy:' + b[4] + 'px;--cl-dur:' + n(1.9 + (j % 4) * .27) + 's;--cl-delay:-' + n(.25 + j * .31) + 's"><circle r="' + b[2] + '" fill="#9deee0" fill-opacity=".23" stroke="#ddfff8" stroke-width="1"/><circle cx="' + n(-b[2] * .32) + '" cy="' + n(-b[2] * .32) + '" r="' + n(b[2] * .27) + '" fill="#f3fffb" opacity=".82"/></g></g>'
      }
      s += '</g>'
    }
    return s + '</g>'
  }
  function sandstormShow(h, low) {
    var p = P[h.zoom] || { x: 0, y: 576 }, tx = n(p.x), ty = n(p.y)
    var s = '<g class="cl-weather cl-storm-show" pointer-events="none" aria-hidden="true" transform="translate(' + tx + ' ' + ty + ')">'
    s += '<rect class="cl-storm-veil" x="-1500" y="-900" width="3200" height="2200"/>'
    s += '<g class="cl-storm-wall">'
    s += '<path d="M-196 54 C-220 4 -185 -35 -154 -39 C-176 -94 -120 -130 -77 -111 C-77 -160 -17 -183 17 -147 C42 -199 111 -177 117 -125 C165 -142 197 -91 174 -44 C213 -40 217 15 184 54Z" fill="#bb7548" opacity=".92"/>'
    s += '<path d="M-168 54 C-186 8 -146 -22 -116 -27 C-128 -80 -75 -109 -38 -84 C-21 -140 41 -133 54 -92 C88 -140 151 -113 143 -61 C184 -66 191 -17 166 24 L157 54Z" fill="#dd9a55"/>'
    s += '<ellipse cx="-111" cy="-10" rx="55" ry="57" fill="#e9af66"/><ellipse cx="-48" cy="-55" rx="54" ry="58" fill="#f1bd74"/><ellipse cx="25" cy="-46" rx="62" ry="69" fill="#edb56d"/><ellipse cx="92" cy="-18" rx="54" ry="57" fill="#e2a15e"/><ellipse cx="10" cy="11" rx="100" ry="48" fill="#f4c987"/><ellipse cx="-110" cy="22" rx="62" ry="33" fill="#d99758"/><ellipse cx="115" cy="19" rx="46" ry="36" fill="#d79557"/>'
    s += '<path d="M-190 41 Q-110 7 -36 30 Q35 -4 110 26 Q154 13 187 39 L202 64 Q100 42 4 61 Q-94 43 -195 65Z" fill="#f8d493" opacity=".92"/>'
    s += '<path d="M-140 -72 Q-118 -101 -84 -95 M-25 -115 Q4 -141 36 -117 M76 -98 Q108 -117 130 -83 M-147 19 Q-128 3 -103 14 M54 0 Q77 -20 105 -3" fill="none" stroke="#ffe0a2" stroke-width="3.1" stroke-linecap="round" opacity=".63"/>'
    s += '<path d="M-151 31 L-183 48 -146 44 M-85 43 L-112 60 -76 52 M29 46 L15 66 45 55 M125 30 L145 53 150 31" fill="#f4cd87" opacity=".76"/>'
    s += '</g>'
    var ng = low ? 12 : W_LIMITS.stormGrains, nu = low ? 4 : W_LIMITS.stormGusts, i, r = rng(50123)
    for (i = 0; i < ng; i++) {
      var gx = -1000 + r() * 1310, gy = -170 + r() * 330, rr = 1 + r() * 2.9
      var style = '--dx:' + n(430 + r() * 470) + 'px;--dy:' + n(-55 + r() * 90) + 'px;--cl-dur:' + n(1.25 + r() * 1.15) + 's;--cl-delay:-' + n(r() * .72) + 's'
      s += '<circle class="cl-storm-grain" cx="' + n(gx) + '" cy="' + n(gy) + '" r="' + n(rr) + '" fill="' + (i % 3 === 0 ? '#fff1c4' : i % 3 === 1 ? '#f8d287' : '#ffe6ae') + '" style="' + style + '"/>'
    }
    var gustPaths = ['M0 0 Q32 -10 62 -2 Q97 5 130 -3 Q151 -6 170 -1', 'M0 1 Q40 -8 80 -1 Q116 4 150 -3 Q168 -4 184 0', 'M0 -1 Q28 -9 52 -2 Q77 2 100 -1 Q128 0 148 3']
    for (i = 0; i < nu; i++) {
      var wx = -940 + r() * 850, wy = -120 + r() * 250
      var wstyle = '--dx:' + n(520 + r() * 420) + 'px;--dy:' + n(-28 + r() * 44) + 'px;--cl-dur:' + n(1.15 + r() * .9) + 's;--cl-delay:-' + n(.06 + r() * .52) + 's'
      s += '<g transform="translate(' + n(wx) + ' ' + n(wy) + ')"><path class="cl-storm-gust" d="' + gustPaths[i % gustPaths.length] + '" stroke-width="' + n(1.4 + r() * 1.5) + '" style="' + wstyle + '"/></g>'
    }
    var nd = low ? 7 : 14, shards = ['#d47d5d', '#f6d69a', '#8f514d', '#ffd36e', '#b85f54', '#e9b67b']
    for (i = 0; i < nd; i++) {
      var sx = -30 + r() * 60, sy = -90 + r() * 74
      var dstyle = '--dx:' + n(150 + r() * 300) + 'px;--dy:' + n(-115 + r() * 125) + 'px;--rot:' + n(170 + r() * 470) + 'deg;--cl-dur:' + n(1.05 + r() * .62) + 's;--cl-delay:' + n(.8 + r() * .16) + 's'
      s += '<rect class="cl-storm-debris" x="' + n(sx) + '" y="' + n(sy) + '" width="' + n(4 + r() * 5) + '" height="' + n(3 + r() * 4) + '" rx="1" fill="' + shards[i % shards.length] + '" style="' + dstyle + '"/>'
    }
    return s + '</g>'
  }
  function updateWeather(snap, h) {
    var traffic = document.getElementById('traffic'), live = traffic && traffic.querySelector('.cl-live')
    if (!live || (state.key !== 'dubai' && state.key !== 'venice')) return null
    var f = snap && snap.forecast, inDays = snap && Number.isFinite(snap.eventIn) && snap.eventIn > 0 && snap.eventIn <= 3 ? snap.eventIn : 0
    var watch = inDays && ((state.key === 'dubai' && (!f || f.event === '沙尘暴')) || (state.key === 'venice' && (!f || f.event === '水怪'))) ? inDays : 0
    var storm = state.key === 'dubai' && h && h.weather === '沙尘暴' ? 'sand' : state.key === 'venice' && h && h.weather === '水怪' ? 'monster' : ''
    var target = null
    if (state.key === 'venice' && watch === 1 && snap && Number.isInteger(snap.omenTarget) && P[snap.omenTarget]) target = P[snap.omenTarget]
    var token = [state.key, watch, storm, target ? snap.omenTarget : '', f && f.day, f && f.street, h && h.id].join('|')
    if (state.weatherToken === token) return info()
    state.weatherToken = token
    var old = live.querySelector('.cl-weather')
    if (old) old.remove()
    if (!watch && !storm) { live.dataset.watch = ''; live.dataset.storm = ''; return info() }
    if (watch) live.dataset.watch = String(watch); else delete live.dataset.watch
    if (storm) live.dataset.storm = '1'; else delete live.dataset.storm
    var markup = ''
    if (watch) markup = state.key === 'dubai' ? dubaiWatch(watch, state.low) : veniceWatch(watch, state.low, target || { x: -560, y: 176 })
    else if (storm === 'sand') markup = sandstormShow(h, state.low)
    if (markup) {
      live.insertAdjacentHTML('afterbegin', markup)
      if (storm === 'sand' && h && typeof h.start === 'number' && typeof h.end === 'number') {
        var elapsed = Math.max(0, Math.min(h.end - h.start, Date.now() + (typeof offset === 'number' ? offset : 0) - h.start))
        try {
          var overlay = live.querySelector('.cl-storm-show')
          if (overlay) overlay.getAnimations({ subtree: true }).forEach(function (a) {
            if (a.animationName && a.animationName.indexOf('cl-storm') === 0) a.currentTime = elapsed
          })
        } catch (e) {}
      }
      setPaused(document.hidden)
    }
    return info()
  }

  function mount(M) {
    injectStyle(); bindVisibility()
    var traffic = document.getElementById('traffic')
    if (!traffic) return info()
    var old = traffic.querySelector('.cl-live')
    if (old) old.remove()
    var key = M === MODES.dubai || (M && M.name === '迪拜') ? 'dubai' : M === MODES.venice || (M && M.name === '威尼斯') ? 'venice' : ''
    if (!key) { state = { key: '', total: 0, active: 0, low: false }; return info() }
    var tier = lowInfo(), items = key === 'dubai' ? dubaiItems() : veniceItems(), picked = tier.low ? items.filter(function (o) { return o.low }) : items
    var html = '<g class="cl-live cl-' + key + '" data-city-life="' + key + '" data-tier="' + (tier.low ? 'low' : 'full') + '" aria-hidden="true" pointer-events="none">'
    for (var i = 0; i < picked.length; i++) html += picked[i].html
    html += '</g>'
    traffic.insertAdjacentHTML('beforeend', html)
    state = { key: key, total: items.length, active: picked.length, low: tier.low }
    setPaused(document.hidden)
    return info()
  }
  globalThis.CityLife = {
    mount: mount, info: info,
    paintGround: function (g, M, sand) { if (!g || !document) return; var d = document.createElementNS(NS, 'g'); d.innerHTML = sand ? dubaiGround() : veniceGround(); g.appendChild(d.firstChild) },
    finishGround: finishGround, groundBuilding: groundBuilding, avoidStatic: avoidStatic, weather: updateWeather, weatherLimits: W_LIMITS,
    pauseForTest: setPaused, items: { dubai: dubaiItems, venice: veniceItems }
  }
})()
