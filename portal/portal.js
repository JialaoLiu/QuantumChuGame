(function () {
  'use strict';
  var list = window.PROJECTS || [], $ = function (id) { return document.getElementById(id); };
  var root = document.documentElement, scenes = $('scenes'), host = $('host'), rail = $('rail'), go = $('go');
  var nav = navigator, conn = nav.connection || {};
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lite = still || conn.saveData || nav.deviceMemory <= 4 || nav.hardwareConcurrency <= 4;
  var tall = matchMedia('(max-aspect-ratio: 4/5)'), hover = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var cur = -1, turn = 0, tiles = [], state = {}, blobs = {}, jobs = {}, tiny = window.PREVIEWS || {}, wait = 0, asleep = false, eyes = [], lidTimer = 0;
  var faces = false; try { faces = localStorage.getItem('portal-face') === 'on'; } catch (e) {}
  if (lite) root.classList.add('lite');

  function el(tag, cls, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }
  function src(path) { return blobs[path] || path; }
  function sceneOf(p) { return './img/' + p.id + (tall.matches ? '-tall' : '-wide') + '.webp'; }
  function hostOf(p, open) { return './img/host-' + p.id + (open ? '-open' : '') + '.webp'; }
  // Decode before showing, so a switch never flashes or stalls half way.
  function ready(path, done) {
    var im = new Image(); im.alt = ''; im.draggable = false; im.decoding = 'async';
    im.onerror = function () { done(null); };
    im.onload = function () { im.onload = null; if (im.decode) im.decode().then(function () { done(im); }, function () { done(im); }); else done(im); };
    im.src = src(path);
  }
  // Fetch the compressed file only; it is decoded when it is shown. Asking twice shares one download.
  function keep(path) {
    if (blobs[path] || !window.fetch || conn.saveData) return Promise.resolve();
    return jobs[path] || (jobs[path] = fetch(path).then(function (r) { if (!r.ok) throw 0; return r.blob(); })
      .then(function (b) { if (!asleep && !blobs[path]) blobs[path] = URL.createObjectURL(b); }).catch(function () {}).then(function () { delete jobs[path]; }));
  }
  function get(path, done) { keep(path).then(function () { ready(path, done); }); }
  function drop(node) { if (node && node.parentNode) node.parentNode.removeChild(node); }

  // Everything the eye checks first (tile, name, a soft stand-in picture) changes at once; the big pictures follow.
  function select(i, instant, mouse) {
    if (i === cur || !list[i]) return;
    var p = list[i], me = ++turn; cur = i;
    tiles.forEach(function (t, k) { if (k === i) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); t.classList.toggle('after', k > i); });
    // The row slides so the chosen tile sits at the left edge. Never under a mouse: tiles would run away from it.
    if (!mouse) slide(i, instant);
    try { localStorage.setItem('portal', p.id); } catch (e) {}
    $('name').textContent = p.name; go.textContent = p.go || '进去'; go.href = p.url; meta();
    if (!instant) { document.body.classList.remove('swap'); void document.body.offsetWidth; document.body.classList.add('swap'); }
    stand(p); clearTimeout(wait);
    if (instant) paint(me); else { away(); wait = setTimeout(function () { paint(me); }, 45); }
  }

  // Never more than two big scenes alive; the stand-in is 40 by 25 pixels.
  function show(im, cls) {
    var old = [].slice.call(scenes.children);
    while (old.length > 2) drop(old.shift());
    im.className = 'scene ' + cls; scenes.appendChild(im); void im.offsetWidth; im.classList.add('in');
    setTimeout(function () { old.forEach(drop); }, 380);
  }
  function stand(p) {
    if (!tiny[p.id]) return;
    var im = new Image(); im.alt = ''; im.src = tiny[p.id]; show(im, 'tiny');
  }
  function paint(me) {
    get(sceneOf(list[cur]), function (im) {
      if (me !== turn || asleep) return;
      if (im) show(im, ''); else if (!tiny[list[cur].id]) scenes.textContent = '';
    });
    seat(me);
  }
  function away() {
    clearTimeout(lidTimer);
    var gone = [].slice.call(host.children); gone.forEach(function (f) { f.className = 'fig out'; });
    if (gone.length) setTimeout(function () { gone.forEach(drop); }, 210);
    eyes = []; host.className = '';
  }

  function seat(me) {
    var p = list[cur];
    away();
    if (!faces) return;
    get(hostOf(p), function (im) {
      if (me !== turn || asleep || !im) return;
      var fig = el('div', 'fig in', host), body = el('div', 'body', fig); body.appendChild(im);
      (p.eyes || []).forEach(function (e) {
        var d = el('b', 'eye', body), r = e[2];
        d.style.cssText = 'left:' + (e[0] - r) * 100 + '%;top:' + (e[1] - r) * 100 + '%;width:' + r * 200 + '%;height:' + r * 200 + '%';
        eyes.push(d);
      });
      look(.35, .1); if (!lite) watch();
      if (p.open !== false) keep(hostOf(p, true));
    });
  }

  function meta() {
    var p = list[cur], box = $('meta'); box.textContent = '';
    if (state[p.id] === false) { var s = el('span', 'down', box); s.textContent = '现在连不上'; }
  }

  // Eyes follow the pointer. No loop: it only runs when the pointer moves.
  function look(x, y) { var w = host.offsetWidth * .009; eyes.forEach(function (e) { e.style.transform = 'translate(' + x * w + 'px,' + y * w + 'px)'; }); }
  var px = 0, py = 0, queued = false;
  if (hover && !lite) addEventListener('pointermove', function (e) {
    px = e.clientX; py = e.clientY; if (queued) return; queued = true;
    requestAnimationFrame(function () {
      queued = false; var b = host.getBoundingClientRect(), dx = px - b.left - b.width * .46, dy = py - b.top - b.height * .4, d = Math.max(Math.sqrt(dx * dx + dy * dy), 60);
      look(dx / d, dy / d);
    });
  }, { passive: true });

  host.addEventListener('click', function () {
    var p = list[cur], me = turn, body = host.querySelector('.fig:not(.out) .body');
    if (!body) return;
    host.classList.remove('hop'); void host.offsetWidth; host.classList.add('hop');
    if (p.open === false || host.classList.contains('open')) return;
    ready(hostOf(p, true), function (im) {
      if (me !== turn || !im || asleep) return;
      var shut = body.querySelector('img'); body.replaceChild(im, shut); host.classList.add('open');
      lidTimer = setTimeout(function () { if (me === turn && im.parentNode) { body.replaceChild(shut, im); host.classList.remove('open'); } }, 900);
    });
  });

  // One slow switch is enough to know the device is struggling.
  var watched = false;
  function watch() {
    if (watched) return; watched = true; var n = 0, t0 = 0;
    requestAnimationFrame(function f(t) { if (!t0) t0 = t; if (++n < 30) return requestAnimationFrame(f); if (!document.hidden && (t - t0) / 29 > 30) { lite = true; root.classList.add('lite'); } });
  }

  var downOn = -1;
  list.forEach(function (p, i) {
    var a = el('a', 'tile' + (p.split ? ' split' : ''), rail); a.href = p.url; a.setAttribute('aria-label', p.name);
    var ic = el('i', '', a), im = el('img', '', ic); ic.style.background = p.tile; im.alt = ''; im.draggable = false; im.src = './img/cover-' + p.id + '.webp';
    // No cover yet: the name on the project's colour does the job.
    im.onerror = function () { drop(im); el('em', '', ic).textContent = p.name; };
    el('span', '', a).textContent = p.name; tiles.push(a);
    a.addEventListener('pointerdown', function (e) { downOn = e.pointerType === 'mouse' ? -1 : (cur === i ? -1 : i); });
    // Touch: the first tap shows the project, the second one enters.
    a.addEventListener('click', function (e) { if (downOn === i) { e.preventDefault(); select(i); } else leave(); downOn = -1; });
    a.addEventListener('focus', function () { if (downOn < 0 && a.matches(':focus-visible')) select(i); });
    // Real movement only, so a resting mouse never fights the arrow keys.
    a.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') select(i, false, true); });
  });
  function leave() { go.textContent = '正在打开'; }
  go.addEventListener('click', leave);

  function step(d) { select((cur + d + list.length) % list.length); }
  addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault(); step(e.key === 'ArrowRight' ? 1 : -1);
    if (rail.contains(document.activeElement)) tiles[cur].focus();
  });

  // The row and the chosen tile are one thing, like a dial: every tile the finger passes is chosen right then,
  // picture included. The page moves the row itself, so a flick never runs away.
  var gliding = 0;
  function loose() { return rail.scrollWidth > rail.clientWidth + 4; }
  function spot(i) { return tiles[i].offsetLeft - tiles[0].offsetLeft; }
  function slide(i, instant) {
    cancelAnimationFrame(gliding);
    if (!loose()) return;
    var from = rail.scrollLeft, to = Math.min(spot(i), rail.scrollWidth - rail.clientWidth), begin = 0;
    if (instant || still || Math.abs(to - from) < 1) { rail.scrollLeft = to; return; }
    gliding = requestAnimationFrame(function f(t) {
      if (!begin) begin = t;
      var p = Math.min(1, (t - begin) / 240), e = 1 - Math.pow(1 - p, 3);
      rail.scrollLeft = from + (to - from) * e; if (p < 1) gliding = requestAnimationFrame(f);
    });
  }
  var spots = [], drag = null;
  function nearest(x) { var b = 0; spots.forEach(function (s, i) { if (Math.abs(s - x) < Math.abs(spots[b] - x)) b = i; }); return b; }
  function within(i) { return Math.max(0, Math.min(list.length - 1, i)); }
  function grab(e) {
    if (e.touches.length > 1) { drag = null; return; }
    cancelAnimationFrame(gliding); var t = e.touches[0];
    spots = tiles.map(function (_, i) { return spot(i); });
    drag = { x0: t.clientX, x: t.clientX, y: t.clientY, way: 0, i: cur, pos: 0, at: 0, row: e.currentTarget === rail, lx: t.clientX, lt: e.timeStamp, v: 0 };
  }
  function pull(e) {
    if (!drag) return;
    var t = e.touches[0], dx = t.clientX - drag.x, dy = t.clientY - drag.y, dt = e.timeStamp - drag.lt;
    if (!drag.way) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
      drag.way = Math.abs(dx) >= Math.abs(dy) ? 1 : -1; if (drag.way < 0) return;
      // Start from where the finger is now, so nothing jumps.
      drag.x = t.clientX; dx = 0; drag.at = drag.pos = loose() ? Math.max(rail.scrollLeft, spots[cur] - tiles[0].offsetWidth / 2) : spots[cur]; rail.classList.add('held');
    }
    if (drag.way < 0) return;
    if (e.cancelable) e.preventDefault();
    if (dt > 0) { drag.v = drag.v * .4 + (t.clientX - drag.lx) / dt * .6; drag.lx = t.clientX; drag.lt = e.timeStamp; }
    // Everything fits: the finger simply runs along the tiles.
    if (drag.row && !loose()) {
      tiles.forEach(function (a, i) { var b = a.firstChild.getBoundingClientRect(); if (t.clientX >= b.left && t.clientX < b.right) select(i, false, true); }); return;
    }
    drag.pos = Math.max(0, Math.min(spots[spots.length - 1], drag.at - dx));
    if (loose()) rail.scrollLeft = drag.pos;
    select(nearest(drag.pos), false, true);
  }
  function release(e) {
    var d = drag; drag = null; if (!d || d.way < 1) return;
    rail.classList.remove('held'); if (e.cancelable) e.preventDefault();
    if (!(d.row && !loose()) && e.type === 'touchend') {
      // A quick flick carries on by one tile at most.
      var fast = e.timeStamp - d.lt < 60 && Math.abs(d.v) > .35, dir = d.v < 0 ? 1 : -1;
      if (!d.row && cur === d.i && Math.abs(d.lx - d.x0) > 30) select(within(cur + (d.lx < d.x0 ? 1 : -1)), false, true);
      else if (fast && (cur === d.i || (spots[cur] - d.pos) * dir <= 0)) select(within(cur + dir), false, true);
    }
    slide(cur);
  }
  [rail, document.querySelector('main')].forEach(function (z) {
    z.addEventListener('touchstart', grab, { passive: true }); z.addEventListener('touchmove', pull, { passive: false });
    z.addEventListener('touchend', release); z.addEventListener('touchcancel', release);
  });

  // Keep the other pictures as compressed bytes only (about 2 MB in total); nothing is decoded until it is shown.
  // Neighbours first, four at a time: a far away server costs a round trip per file.
  function warm() {
    if (conn.saveData || /2g/.test(conn.effectiveType || '') || !window.fetch) return Promise.resolve();
    var near = list.slice().sort(function (a, b) { return Math.abs(list.indexOf(a) - cur) - Math.abs(list.indexOf(b) - cur); });
    var q = near.map(sceneOf).concat(faces ? near.map(function (p) { return hostOf(p); }) : []);
    function next() { var f = q.shift(); return f && !asleep ? keep(f).then(next) : null; }
    return Promise.all([next(), next(), next(), next()]);
  }
  function check() {
    list.reduce(function (chain, p, i) {
      return chain.then(function () {
        // A project on another port only tells us that it answered, not with which status.
        var away = new URL(p.url, location.href).origin !== location.origin;
        return fetch(p.url, { method: 'HEAD', cache: 'no-store', mode: away ? 'no-cors' : 'cors' }).then(function (r) { return away || r.ok; }, function () { return false; })
          .then(function (ok) { state[p.id] = ok; tiles[i].classList.toggle('down', !ok); if (i === cur) meta(); });
      });
    }, Promise.resolve());
  }

  // Some browsers keep this page in memory after you enter a game. Hand everything back first.
  addEventListener('pagehide', function () {
    asleep = true; turn++; clearTimeout(lidTimer); clearTimeout(wait);
    [].slice.call(document.querySelectorAll('.scene,#host img')).forEach(function (im) { im.removeAttribute('src'); });
    scenes.textContent = ''; host.textContent = ''; eyes = [];
    Object.keys(blobs).forEach(function (k) { URL.revokeObjectURL(blobs[k]); }); blobs = {};
  });
  addEventListener('pageshow', function (e) { if (!e.persisted) return; asleep = false; go.textContent = list[cur].go || '进去'; paint(++turn); warm().then(check); });
  var flip = function () { if (cur >= 0) paint(++turn); };
  if (tall.addEventListener) tall.addEventListener('change', flip); else tall.addListener(flip);

  // Characters are off until a visitor turns them on; the choice stays in their own browser.
  var face = $('face');
  function setFaces(on) { faces = on; face.setAttribute('aria-checked', String(on)); host.hidden = !on; document.body.classList.toggle('bare', !on); }
  setFaces(faces);
  face.addEventListener('click', function () {
    setFaces(!faces); try { localStorage.setItem('portal-face', faces ? 'on' : 'off'); } catch (e) {}
    if (faces) { seat(++turn); warm(); } else { host.textContent = ''; eyes = []; }
  });

  function tick() { var d = new Date(), m = d.getMinutes(); $('clock').textContent = d.getHours() + ':' + (m < 10 ? '0' : '') + m; }
  tick(); setInterval(tick, 10000);

  var last = null; try { last = localStorage.getItem('portal'); } catch (e) {}
  var at = 0; list.forEach(function (p, i) { if (p.id === last) at = i; });
  select(at, true);
  warm().then(check);
})();
