import * as THREE from '../vendor/three.module.min.js';
import { makeCharacter, setPose, chalkMaterial, LOOKS } from './people.js';
import { makeOctopus, makeGoose } from './extras.js';
import { Sculpt, geometryFromFaces } from './sculpt.js';
const PI = Math.PI;
const q = new URLSearchParams(location.search);
const mode = q.get('mode') || 'people';
const W = innerWidth, H = innerHeight;
const canvas = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.background = new THREE.Color(q.get('bg') || '#14323a');
// 灯光：一盏暖灯在头顶，粉色霓虹从背后勾边，青蓝色反射光托住暗部
const hemi = new THREE.HemisphereLight(0xfff0da, 0x3a2440, 1.25); scene.add(hemi);
const key = new THREE.DirectionalLight(0xffd9a0, 2.35); key.position.set(2.5, 7, 8); scene.add(key);
const fill = new THREE.DirectionalLight(0x8fd2ff, .55); fill.position.set(-7, 3, 5); scene.add(fill);
const rim = new THREE.DirectionalLight(0xff4f8b, 1.15); rim.position.set(-3, 4, -6); scene.add(rim);
const rim2 = new THREE.DirectionalLight(0x39d6c0, .45); rim2.position.set(5, 3, -4); scene.add(rim2);
const camera = new THREE.OrthographicCamera(-5, 5, 3, -3, .1, 100);
const labels = document.getElementById('labels');
const dummy = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), chalkMaterial());
function label(name, sub, pos, cls = '') {
  const el = document.createElement('div'); el.className = 'tag ' + cls; el.innerHTML = '<b>' + name + '</b>' + (sub ? '<small>' + sub + '</small>' : '');
  labels.appendChild(el); const v = new THREE.Vector3(...pos).project(camera);
  el.style.left = ((v.x + 1) / 2 * W) + 'px'; el.style.top = ((1 - v.y) / 2 * H) + 'px';
}
function floorDisc(x, z, rx, rz, col) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: col })); m.position.set(x, .006, z); m.scale.set(rx, rz, 1); m.rotation.x = -Math.PI / 2; scene.add(m); return m;
}
window.__ready = false;
function setup() {
  if (mode === 'portrait') {
    scene.background = null; renderer.setClearColor(0x000000, 0);
    const look = +(q.get('look') || 0); const fig = makeCharacter(look); scene.add(fig.group);
    const tilts = [-.08, .07, -.05, .08, -.06, .05, .07, -.04]; fig.group.rotation.y = tilts[look] || 0;
    const looks = [[.32, .02],[-.2, .03],[.25, .02],[.3, .04],[.22, .02],[.18, .03],[-.25, .04],[.28, .03]]; setPose(fig, { lookX: looks[look][0], lookY: looks[look][1] });
    camera.left = -2.0; camera.right = 2.0; camera.top = 2.08; camera.bottom = -1.5; camera.updateProjectionMatrix();
    camera.position.set(0, 1.55, 12); camera.lookAt(0, 1.38, 0);
    renderer.render(scene, camera); window.__ready = true; window.__fig = fig;
  } else if (mode === 'single') {
    const look = +(q.get('look') || 0), view = q.get('view') || 'front';
    const fig = makeCharacter(look); scene.add(fig.group); window.__fig = fig; window.__scene = scene;
    setPose(fig, { open: +(q.get('open') || 0), lookX: +(q.get('lookX') || 0), lookY: +(q.get('lookY') || 0) });
    fig.group.rotation.y = view === 'side' ? Math.PI / 2 : view === 'back' ? Math.PI : view === 'q' ? .5 : view === 'ql' ? -.5 : 0;
    camera.left = -2.1; camera.right = 2.1; camera.top = 2.1; camera.bottom = -1.6; camera.updateProjectionMatrix();
    camera.position.set(0, 1.5, 12); camera.lookAt(0, 1.35, 0);
    floorDisc(0, 0, 2.4, 1.4, '#1c4a4d');
    renderer.render(scene, camera);
  } else if (mode === 'octo' || mode === 'goose') {
    const obj = mode === 'octo' ? makeOctopus() : makeGoose(); scene.add(obj);
    camera.left = -3.1; camera.right = 3.1; camera.top = 2.6; camera.bottom = -2.6; camera.updateProjectionMatrix();
    camera.position.set(0, 3.4, 14); camera.lookAt(0, 1.65, 0); floorDisc(0, 0, 2.9, 1.6, '#1c4a4d');
    renderer.render(scene, camera);
    window.__extra = obj;
  } else if (mode === 'row') {
    // 透明背景的头部特写横条：四个角色一排，供 tools/heads-build.mjs 拼成 heads.png
    scene.background = null; renderer.setClearColor(0x000000, 0);
    const row = +(q.get('row') || 0), isOpen = q.get('open') === '1'; const ids = row === 0 ? [0, 1, 2, 3] : [4, 5, 6, 7]; const xs = [-4.62, -1.54, 1.54, 4.62];
    const black = chalkMaterial();
    function coins(fig, layout) { const mat = new THREE.MeshLambertMaterial({ color: 0xffd23f, emissive: 0x4b2b00, flatShading: true }), mat2 = new THREE.MeshLambertMaterial({ color: 0xffefa0, emissive: 0x5a3b00, flatShading: true }); for (const [x, z, rot, col] of layout) { const y = 1.475 + .26 * Math.sqrt(Math.max(.03, 1 - (x / .412) ** 2 - ((z - .431) / .34) ** 2)) + .035; const m = new THREE.Mesh(new THREE.CylinderGeometry(.082, .082, .035, 12), col ? mat2 : mat); m.position.set(x, y, z); m.rotation.y = rot; m.rotation.z = .12 * Math.sin(rot * 2); fig.group.add(m); const rim = new THREE.Mesh(new THREE.TorusGeometry(.072, .012, 5, 12), mat2); rim.position.set(x, y + .022, z); rim.rotation.x = PI / 2; rim.rotation.z = rot; fig.group.add(rim); } }
    function dice(fig, vals) { const S = new Sculpt(); const h = .093; const posi = [[-.245, .293], [-.08, .38], [.12, .335], [.255, .22], [-.095, .16]]; const yaw = [.25, -.3, .34, -.18, .1]; const pips = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }; vals.forEach((v, i) => { const x = posi[i][0], z = posi[i][1]; const y = 1.475 + .26 * Math.sqrt(Math.max(.03, 1 - (x / .412) ** 2 - ((z - .431) / .34) ** 2)) + .065; S.at(x, y, z, () => { S.box(0, 0, 0, h * 2, h * 2, h * 2, ['fff4df', 'ffeecf', 'fff8e6'][i % 3]); for (const [px, pz] of pips[v]) S.box(px * .05, h + .005, pz * .05, .034, .01, .034, (v === 1 || v === 4) ? 'd63552' : '2c2233', .785); }, yaw[i]); }); const mesh = new THREE.Mesh(geometryFromFaces(S.faces.map(([_, col, ...pts]) => [col, ...pts])), black); fig.group.add(mesh); }
    const figs = [];
    ids.forEach((look, k) => {
      const f = makeCharacter(look, isOpen ? { lining: true } : {}); f.group.position.set(xs[k], 0, 0); f.group.rotation.y = [-.13, .06, -.07, .12, -.09, .06, .09, -.06][look] + .02; scene.add(f.group); figs.push(f);
      if (!isOpen) setPose(f, { lookX: [.42, -.28, .34, .38, .28, .22, -.3, .36][look], lookY: [.06, .02, .09, .06, .04, .03, .09, .05][look], headRoll: [-.035, .022, -.026, .03, -.02, .02, .026, -.02][look], armL: { x: .05, z: look === 3 ? .12 : .02 }, armR: { x: .03, z: look === 1 ? .15 : .03 } });
      else {
        const openAngle = [1.3, 1.14, 1.36, 1.5, 1.38, 1.24, 1.46, 1.34][look];
        setPose(f, { open: openAngle, lookX: [.12, -.15, .18, .1, .08, 0, -.1, .2][look], lookY: [-.25, -.18, -.2, -.3, -.34, -.3, -.25, -.22][look], headRoll: [.035, -.018, .026, -.03, .018, -.015, .028, -.02][look], blink: look === 7, armL: { x: look === 5 ? -.12 : .04, z: look === 0 || look === 1 ? -.45 : .02 }, armR: { x: .04, z: look === 0 || look === 1 ? .45 : .03 } });
        if (look === 0) coins(f, [[-.23, .29, .4, 0], [.02, .37, -.2, 1], [.22, .3, .8, 0], [-.06, .21, .9, 1], [.12, .2, .1, 0]]);
        if (look === 1) coins(f, [[-.27, .29, .2, 0], [-.1, .36, .6, 1], [.11, .36, -.4, 0], [.25, .27, .3, 1], [0, .24, .9, 0], [.15, .2, .5, 1]]);
        if (look === 4) dice(f, [2, 3, 5, 6, 4]);
        if (look === 6) { const rose = new THREE.Mesh(new THREE.SphereGeometry(.16, 10, 8), new THREE.MeshLambertMaterial({ color: 0xe5486b, flatShading: true })); rose.position.set(0, 1.72, .42); f.group.add(rose); const leaf = new THREE.Mesh(new THREE.SphereGeometry(.09, 8, 5), new THREE.MeshLambertMaterial({ color: 0x3fa76b, flatShading: true })); leaf.scale.set(1.4, .5, .7); leaf.position.set(.14, 1.77, .4); f.group.add(leaf); }
      }
    });
    const pitch = (isOpen ? 15 : 7) * PI / 180; const targetY = isOpen ? 1.98 : 1.94; const half = 1.2;
    camera.left = -6.4; camera.right = 6.4; camera.top = half; camera.bottom = -half; camera.updateProjectionMatrix();
    camera.position.set(0, targetY + Math.tan(pitch) * 30, 30); camera.lookAt(0, targetY, 0); camera.updateProjectionMatrix();
    renderer.render(scene, camera); window.__ready = true; window.__figs = figs;
  } else if (mode === 'heads') {
    scene.background = new THREE.Color('#0f2c36');
    const viewW = 3600, viewH = 1600;
    const xs = [-9.22, -6.6, -3.98, -1.34, 1.3, 3.94, 6.56, 9.2];
    const black = chalkMaterial();
    // 用金币和骰子当“脑袋里的东西”
    function addCoins(fig, layout) {
      const mat = new THREE.MeshLambertMaterial({ color: 0xffd23f, emissive: 0x4b2b00, flatShading: true }); const mat2 = new THREE.MeshLambertMaterial({ color: 0xffefa0, emissive: 0x5a3b00, flatShading: true });
      for (const [x, z, rot, col] of layout) { const y = 1.475 + .26 * Math.sqrt(Math.max(.03, 1 - (x / .412) ** 2 - ((z - .431) / .34) ** 2)) + .035; const m = new THREE.Mesh(new THREE.CylinderGeometry(.082, .082, .035, 12), col ? mat2 : mat); m.position.set(x, y, z); m.rotation.y = rot; m.rotation.z = .12 * Math.sin(rot * 2); fig.group.add(m); const rim = new THREE.Mesh(new THREE.TorusGeometry(.072, .012, 5, 12), mat2); rim.position.set(x, y + .022, z); rim.rotation.x = PI / 2; rim.rotation.z = rot; fig.group.add(rim); }
    }
    function addDice(fig, vals) {
      const S = new Sculpt(); const h = .093; const posi = [[-.245, .293], [-.08, .38], [.12, .335], [.255, .22], [-.095, .16]]; const yaw = [.25, -.3, .34, -.18, .1];
      const pips = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
      vals.forEach((v, i) => { const x = posi[i][0], z = posi[i][1]; const y = 1.475 + .26 * Math.sqrt(Math.max(.03, 1 - (x / .412) ** 2 - ((z - .431) / .34) ** 2)) + .065; S.at(x, y, z, () => { S.box(0, 0, 0, h * 2, h * 2, h * 2, ['fff4df', 'ffeecf', 'fff8e6'][i % 3]); for (const [px, pz] of pips[v]) S.box(px * .05, h + .005, pz * .05, .034, .01, .034, (v === 1 || v === 4) ? 'd63552' : '2c2233', .785); }, yaw[i]); });
      const mesh = new THREE.Mesh(geometryFromFaces(S.faces.map(([_, col, ...pts]) => [col, ...pts])), black); fig.group.add(mesh);
    }
    const figsTop = [], figsOpen = []; const YOFF = 0;
    camera.left = -10.8; camera.right = 10.8; camera.top = 4.32; camera.bottom = -5.28; camera.updateProjectionMatrix();
    camera.position.set(0, 10.4, 30); camera.lookAt(0, 1.3, 0); camera.updateProjectionMatrix();
    for (let i = 0; i < 8; i++) {
      // 上排：合盖大头照
      const a = makeCharacter(i); a.group.position.set(xs[i], 0, 0); a.group.rotation.y = [-.11, .06, -.08, .12, -.09, .07, .1, -.06][i]; scene.add(a.group); figsTop.push(a);
      setPose(a, { lookX: [.38, -.25, .32, .36, .26, .2, -.28, .34][i], lookY: [.05, .02, .08, .06, .04, .03, .08, .05][i], headRoll: [-.03, .02, -.025, .03, -.02, .02, .025, -.02][i], armL: { x: .05, z: i === 3 ? .12 : .02 }, armR: { x: .03, z: i === 1 ? .15 : .03 } });
    }
    // 下排：掀开盖子。每一颗都露出里面——钱包、骰盅、西瓜瓤
    const YB = -4.28;
    for (let i = 0; i < 8; i++) {
      const b = makeCharacter(i); b.group.position.set(xs[i], YB, i === 5 ? .05 : 0); b.group.rotation.y = [-.09, .045, -.06, .1, -.07, .05, .075, -.045][i]; scene.add(b.group); figsOpen.push(b);
      const openAngle = [1.18, 1.02, 1.25, 1.42, 1.28, 1.16, 1.36, 1.22][i];
      setPose(b, { open: openAngle, lookX: [.12, -.15, .18, .1, .08, .02, -.1, .2][i], lookY: [-.25, -.18, -.2, -.3, -.34, -.3, -.25, -.22][i], headRoll: [.03, -.018, .025, -.03, .018, -.015, .028, -.02][i], blink: i === 7, armL: { x: i === 5 ? -.1 : .04, z: i === 1 || i === 0 ? -.45 : .02 }, armR: { x: .04, z: i === 1 || i === 0 ? .45 : .03 } });
      if (i === 0) addCoins(b, [[-.23, .29, .4, 0], [.02, .37, -.2, 1], [.22, .3, .8, 0], [-.06, .21, .9, 1], [.12, .2, .1, 0]]);
      if (i === 1) addCoins(b, [[-.27, .29, .2, 0], [-.1, .36, .6, 1], [.11, .36, -.4, 0], [.25, .27, .3, 1], [0, .24, .9, 0], [.15, .2, .5, 1]]);
      if (i === 4) addDice(b, [2, 3, 5, 6, 4]);
      if (i === 6) { const rose = new THREE.Mesh(new THREE.SphereGeometry(.15, 10, 8), new THREE.MeshLambertMaterial({ color: 0xe5486b, flatShading: true })); rose.position.set(0, 1.72, .42); b.group.add(rose); }
    }
    renderer.render(scene, camera); window.__ready = true;
    // 标题和名字用 DOM 叠在画面上
    labels.innerHTML = '';
    const head = document.createElement('div'); head.style.cssText = 'position:absolute;left:76px;top:42px;text-align:left;color:#fff4dc;text-shadow:0 3px 0 #081a22'; head.innerHTML = '<div style="font-family:Smile,Noto,sans-serif;font-size:64px;line-height:1.05;letter-spacing:.06em">掀盖俱乐部 <span style="color:#f2b632">·</span> 脑袋图鉴</div><div style="font-family:Noto,sans-serif;font-size:24px;color:#9fd3cf;margin-top:12px;letter-spacing:.16em">上面是平时合盖的样子 · 下面是掀开之后：钱包、骰盅、还有一整个夏天的西瓜</div>'; labels.appendChild(head);
    const tag = (text, color, x, y) => { const d = document.createElement('div'); d.style.cssText = 'position:absolute;left:' + x + 'px;top:' + y + 'px;font-family:Smile,Noto,sans-serif;font-size:26px;letter-spacing:.08em;color:' + color + ';background:#0a202a;border:2px solid ' + color + ';border-radius:30px;padding:6px 22px 8px;box-shadow:0 4px 0 rgba(0,0,0,.3)'; d.textContent = text; labels.appendChild(d); };
    tag('合盖 ① 八张脸', '#ffd45a', 76, 150); tag('掀盖 ② 里面装什么', '#ff8fb0', 76, 862);
    for (let i = 0; i < 8; i++) { const [, y, w] = [0, 0, 0]; const d = document.createElement('div'); d.style.cssText = 'position:absolute;left:' + ((xs[i] + 10.8) / 21.6 * viewW) + 'px;top:1448px;transform:translateX(-50%);text-align:center;white-space:nowrap;color:#fff4dc'; d.innerHTML = '<div style="font-family:Smile,Noto,sans-serif;font-size:31px;letter-spacing:.08em">' + LOOKS[i].name + '</div><div style="font-family:Noto,sans-serif;font-size:19px;color:#9fd3cf;margin-top:6px;letter-spacing:.05em">' + (i === 0 || i === 1 ? '掀盖：金币跳进钱包' : i === 4 ? '掀盖：五颗骰子滚出来' : i === 5 ? '掀盖：红瓤黑籽当大脑' : i === 2 ? '掀盖：卷发筒跟着飞起来' : i === 3 ? '掀盖：补丁高帽也掀翻' : i === 6 ? '掀盖：玫瑰花藏不住' : '掀盖：黑眼圈连盖子都困') + '</div>'; labels.appendChild(d); }
    window.__figs = figsOpen;
  } else if (mode === 'people') {
    scene.background = new THREE.Color('#10303a');
    const gap = 2.47, xs = [-8.95, -6.42, -3.95, -1.52, .95, 3.4, 5.86, 8.38]; const figs = []; window.__figs = figs;
    // 荷官八哥：先用自己卷曲的八条短触手站定
    const oct = makeOctopus({ root: [-12.55, 0, 0] }); oct.scale.setScalar(.77); oct.rotation.y = .05; scene.add(oct); window.__oct = oct;
    floorDisc(-12.55, .16, 1.9, .6, '#0f3a44'); floorDisc(-12.55, .16, 1.25, .4, '#174a52');
    for (let i = 0; i < 8; i++) {
      const f = makeCharacter(i); const x = xs[i]; f.group.position.set(x, 0, i === 0 ? .05 : -.03 + .02 * (i % 3)); f.group.rotation.y = [-.08, .05, -.06, .09, -.07, .05, .08, -.04][i]; scene.add(f.group); figs.push(f);
      const padW = i === 0 ? 1.22 : i === 3 || i === 1 ? 1.22 : 1.02; floorDisc(x + (i === 0 ? -.08 : 0), .18, padW, .5, i % 2 ? '#1a4b4e' : '#164449'); floorDisc(x + (i === 0 ? -.08 : 0), .19, padW * .78, .34, i % 2 ? '#1e5255' : '#194a4e');
      label(LOOKS[i].name, '0' + (i + 1) + ' · ' + LOOKS[i].move, [x, -.72, 0], 'big');
    }
    const goose = makeGoose(); goose.scale.setScalar(.9); goose.position.set(11.7, 0, 0); goose.rotation.y = -.1; scene.add(goose); window.__goose = goose;
    for (const rg of Object.values(goose.userData.rig)) if (rg.userData && rg.userData.home) {}
    goose.userData.rig.wingR.rotation.z = .04; goose.userData.rig.wingL.rotation.z = -.06;
    floorDisc(11.72, .18, 1.08, .5, '#1c4a4e');
    label('八哥', '荷官 · 八爪鱼', [-12.55, -.72, 0], 'big'); label('鹅总', '放贷的 · 大鹅', [11.72, -.72, 0], 'big');
    const CX = -.7, HW = 15.3; camera.left = -HW; camera.right = HW; camera.top = 2.56; camera.bottom = -2.32; camera.updateProjectionMatrix();
    camera.position.set(CX, 2.55, 30); camera.lookAt(CX, 1.24, 0); camera.updateProjectionMatrix();
    renderer.render(scene, camera); window.__ready = true;
    labels.innerHTML = '';
    for (let i = 0; i < 8; i++) label(LOOKS[i].name, '0' + (i + 1) + ' · ' + LOOKS[i].move, [xs[i], -.4, 0]);
    label('八哥', '荷官 · 八爪鱼', [-12.55, -.4, 0]); label('鹅总', '放贷的 · 大鹅', [11.72, -.4, 0]);
    let t0 = performance.now();
    function tick(now) {
      const t = (now - t0) / 1000 % 30 + 8; // 定格在动作幅度好看的一刻附近缓慢循环
      figs.forEach((f, i) => { const ph = i * .9; setPose(f, { lookX: [.28, -.18, .24, .32, .22, .18, -.24, .3][i], lookY: .02, blink: false, armL: { x: Math.sin(t * .8 + ph) * .03, z: Math.sin(t * .7 + ph) * .03 }, armR: { x: Math.cos(t * .75 + ph) * .03, z: Math.sin(t * .85 + ph) * .03 } }); });
      oct.position.y = Math.sin(t * 1.1) * .025; oct.rotation.z = Math.sin(t * .8) * .012;
      goose.rotation.z = Math.sin(t * 1.9) * .018; goose.position.y = Math.abs(Math.sin(t * 1.9)) * .015;
      renderer.render(scene, camera); requestAnimationFrame(tick);
    }
    tick(t0);
  }
}
function looptest(figs) {
  let t0 = performance.now();
  function tick(now) {
    const t = (now - t0) / 1000;
    figs.forEach((f, i) => {
      const ph = i * .9;
      setPose(f, { lookX: Math.sin(t * .9 + ph) * .55, lookY: Math.cos(t * .6 + ph) * .2, armL: { x: Math.sin(t * 1.2 + ph) * .04, z: Math.sin(t * 1.1 + ph) * .04 }, armR: { x: Math.cos(t * 1.1 + ph) * .04, z: Math.sin(t * 1.3 + ph) * .04 } });
      f.group.position.y = Math.abs(Math.sin(t * 2 + ph)) * .015;
    });
    renderer.render(scene, camera);
    window.__ready = true;
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
document.fonts.ready.then(setup);
window.__info = () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geos: renderer.info.memory.geometries });
