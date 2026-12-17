function reset() {
  keys = {};
  input = { f: 0, r: 0, use: false };
  stick = drag = action = null;
  $('stick').firstChild.style.transform = '';
}
let sensitivity=1
try{sensitivity=clamp(Number(localStorage.getItem('spy-look'))||1,.45,2)}catch{}
function steer(){
 const {r,f}=input
 if(Math.hypot(r,f)<.15)return [0,0]
 const head=G.cy-Math.atan2(r,f)
 return [Math.sin(head),Math.cos(head)]
}
addEventListener('keydown', (e) => {
  if (paused) return;
  if(e.code==='KeyM'&&!e.repeat)$('mute').click();
  if(e.code==='KeyF'&&!e.repeat)input.gas=true;
  if (e.code === 'Escape') menu('pause');
  keys[e.code] = 1;
  if(e.code==='KeyE'&&!e.repeat){
    if(G.me.ghost)input.haunt=G.me.atPad?0:tomatoTarget(G.me,G.cy,G.ppl,OB)?.token
    else input.use=true
  }
});
addEventListener('keyup', (e) => {
  keys[e.code] = 0;
  if ( e.code === 'KeyE') if(!G.me.guard)input.use = false;
});
addEventListener('blur', () => {
  if (!paused) interrupt();
});
document.addEventListener('pointerlockchange', () => {
  if (!paused && !touch && !document.pointerLockElement) interrupt();
});
function turn(dx, dy) {
  G.cy -= dx * sensitivity * (touch ? .009 : .003);
  G.cp = clamp(G.cp + dy * sensitivity * (touch ? .0045 : .002), G.me.guard ? -0.85 : -0.2, 0.72);

}
addEventListener('pointerdown', (e) => {
  if (paused || e.target===$('mute') || e.target === $('stop')) return;
  if (e.pointerType === 'touch') {touch=true;e.target.setPointerCapture?.(e.pointerId)}
  if(e.target===$('gas')){input.gas=true;return}
  if (e.target === $('use')) {
    if(action!=null||e.target.disabled)return;action = e.pointerId;
    if(G.me.ghost)input.haunt=G.me.atPad?0:tomatoTarget(G.me,G.cy,G.ppl,OB)?.token
    else input.use=true;
    return;
  }
  if (e.target !== cv) return;
  if(!touch&&G.me.guard&&e.button===0&&performance.now()-enteredAt>220)input.use=true;
  if (!touch && !document.pointerLockElement) cv.requestPointerLock?.()?.catch(() => {});
  const q = { id: e.pointerId, x: e.clientX, y: e.clientY };
  if (touch && q.x < W * 0.5) stick ??= q;
  else drag ??= q;
});
addEventListener('pointermove', (e) => {
  if (paused) return;
  if (document.pointerLockElement) {
    turn(e.movementX, e.movementY);
    return;
  }
  if (stick?.id === e.pointerId) {
    const x = e.clientX - stick.x,
      y = e.clientY - stick.y,
      d = Math.max(42, Math.hypot(x, y));
    input.f = -y / d;
    input.r = x / d;
    $('stick').firstChild.style.transform = 'translate(' + input.r * 32 + 'px,' + -input.f * 32 + 'px)';
  } else if (drag?.id === e.pointerId) {
turn(e.clientX - drag.x, e.clientY - drag.y);
    drag.x = e.clientX;
    drag.y = e.clientY;
  }
});
for (const name of ['pointercancel', 'pointerup'])
  addEventListener(name, (e) => {
    if (stick?.id === e.pointerId) {
      stick = null;
      input.f = input.r = 0;
      $('stick').firstChild.style.transform = '';
    }
    if (action === e.pointerId) {
      action = null;
      if (!G.me.guard || name === 'pointercancel') input.use = false;
    }
    if (drag?.id === e.pointerId) drag=null
  });

document.addEventListener('visibilitychange',()=>{
 if(document.hidden){
 if(!paused)interrupt()
 AC?.suspend()
 }else if(!resting)AC?.resume()
})

// Chromium can freeze a tab without delivering keyup or blur.
function interrupt(){
 if(!paused)menu('pause')
 reset()
}
document.addEventListener('freeze',interrupt)
addEventListener('pagehide',interrupt)
