// 荷官八爪鱼“八哥”与放贷的大鹅“鹅总”
import * as THREE from '../vendor/three.module.min.js';
import { Sculpt, geometryFromFaces } from './sculpt.js';
import { chalkMaterial } from './people.js';
const PI = Math.PI, TAU = PI * 2, { sin, cos, sqrt, abs, max } = Math;
const bez = (a, b, c, d, t) => { const u = 1 - t; return [0, 1, 2].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]); };
const mix3 = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);

/** 八爪鱼。root: 世界位置；targets: 八条触手尖端的本地坐标（相对 root），缺省用站立卷曲短触手 */
export function makeOctopus({ root = [0, 0, 0], targets = null } = {}) {
  const S = new Sculpt();
  const main = 'b03a6e', light = 'c74f88', dark = '842853', lidc = '982f60', cream = 'fff4dc', gold = 'ffd04a';
  S.part = 'body';
  // 裙摆与球状外套膜
  S.rings([[.08, 1.34, 1.16], [.26, 1.56, 1.3], [.62, 1.5, 1.24], [1.0, 1.37, 1.13], [1.45, 1.26, 1.07], [1.9, 1.19, 1.04], [2.3, 1.1, .98]], main, 22);
  S.oval(0, 2.78, 0, 1.25, 1.28, 1.15, main, 22, 11);
  S.oval(0, 2.38, 0, 1.26, .86, 1.1, main, 22, 8);
  // 头顶的高光与小疙瘩
  S.oval(-.22, 3.35, .62, .5, .36, .38, light, 16, 6);
  for (const [x, y, z, a, b, c, col] of [[-.78, 3.42, .52, .17, .13, .1, light], [.72, 3.54, .48, .15, .12, .09, light], [.98, 3.03, .48, .13, .11, .09, 'c24a83'], [-.99, 2.95, .45, .12, .1, .08, 'c24a83'], [.24, 3.88, .3, .14, .085, .1, light], [-.25, 3.86, .24, .11, .075, .08, light], [1.08, 3.35, .12, .1, .12, .09, 'c24a83'], [-1.1, 3.3, .08, .09, .11, .08, 'c24a83']]) S.oval(x, y, z, a, b, c, col, 10, 4);
  // 眼睛：右眼金丝单片镜
  S.oval(.47, 2.82, 1.01, .41, .355, .07, gold, 20, 5);
  S.oval(.47, 2.818, 1.066, .322, .282, .085, cream, 18, 6);
  S.oval(-.47, 2.818, 1.036, .33, .29, .095, cream, 18, 6);
  S.oval(.44, 2.79, 1.135, .135, .118, .05, '221624', 12, 4);
  S.oval(-.46, 2.79, 1.118, .132, .116, .05, '221624', 12, 4);
  S.oval(.42, 2.82, 1.182, .042, .032, .018, 'fff7e0', 8, 3);
  S.oval(-.48, 2.82, 1.162, .04, .032, .018, 'fff7e0', 8, 3);
  // 耷拉的上眼皮
  S.oval(.47, 2.928, 1.085, .36, .16, .11, lidc, 18, 5);
  S.oval(-.47, 2.93, 1.06, .36, .16, .11, lidc, 18, 5);
  S.stem([.382, 3.14, 1.035], [.42, 3.16, 1.04], .07, .06, gold, 8);
  S.oval(.405, 3.155, 1.055, .1, .07, .04, 'ffec9c', 8, 3);
  // 眉毛（独立零件，可用于单边挑眉）
  S.part = 'browL'; S.oval(-.5, 3.13, 1.01, .28, .065, .085, '611c44', 12, 4);
  S.part = 'browR'; S.oval(.5, 3.13, 1.02, .28, .065, .085, '611c44', 12, 4);
  S.part = 'body';
  // 小嘴：一条没睡醒的波浪
  S.tube([[-.36, 2.43, 1.045], [-.18, 2.355, 1.105], [0, 2.385, 1.13], [.18, 2.355, 1.105], [.34, 2.43, 1.04]], [.045, .055, .052, .055, .045], '5d1b3d', 7);
  S.oval(.02, 2.335, 1.135, .1, .04, .035, 'd95b88', 8, 3);
  // 黑领结
  S.oval(-.28, 2.085, 1.03, .31, .195, .11, '1b1824', 12, 5);
  S.oval(.28, 2.085, 1.03, .31, .195, .11, '1b1824', 12, 5);
  S.oval(-.32, 2.1, 1.105, .17, .09, .05, '2d2a3d', 9, 3);
  S.oval(.28, 2.1, 1.105, .17, .09, .05, '2d2d40', 9, 3);
  S.oval(0, 2.085, 1.125, .12, .125, .095, '29283a', 10, 4);
  // 绿色遮光帽：帽箍 + 宽帽檐
  S.rings([[3.125, 1.215, 1.122], [3.17, 1.235, 1.143], [3.3, 1.215, 1.118], [3.355, 1.175, 1.082]], '2c956b', 22);
  S.rings([[3.15, 1.242, 1.15], [3.185, 1.246, 1.154]], '1d6f52', 22, .5, false);
  S.oval(0, 3.214, .905, .98, .07, .62, '1c7553', 18, 4);
  S.oval(0, 3.247, .89, .94, .07, .57, '3cc087', 18, 4);
  S.oval(0, 3.272, .86, .56, .05, .32, '63d9a3', 14, 3);
  S.oval(.02, 3.245, 1.153, .115, .105, .055, gold, 12, 4);
  S.oval(.02, 3.255, 1.198, .06, .055, .03, 'fff0a0', 9, 3);
  // 单片镜链子：一串小金珠垂到领结
  for (let i = 0; i < 10; i++) { const t = i / 9, x = .86 - .55 * t + .05 * sin(t * PI), y = 2.8 - .64 * t - .03 * sin(t * PI), z = 1.03 + .05 * sin(t * PI); S.oval(x, y, z, .035, .035, .032, i % 2 ? gold : 'ffe58a', 8, 3); }
  // 触手
  const arms = targets ? targets.length : 8;
  for (let j = 0; j < 8; j++) {
    S.part = 'tent' + j;
    let p0, p1, p2, p3;
    if (targets) {
      const T = targets[j];
      const a = -1.85 + j * (3.7 / 7);
      p0 = [1.04 * sin(a), .6 + .06 * cos(j * 2.1), .9 * cos(a) + .06];
      p1 = [p0[0] * 1.36, .46 + .08 * j % 2, p0[2] + .7];
      p2 = [T[0] * .82, T[1] + .36 + .08 * sin(j * 1.7), T[2] - .55];
      p3 = T;
    } else {
      const a = [-2.65, -1.95, -1.28, -.58, -.08, .52, 1.22, 1.95][j];
      p0 = [1.08 * sin(a), .56, .93 * cos(a) + .04];
      const dx = sin(a), dz = cos(a), px = cos(a), pz = -sin(a), curl = (j % 2 ? 1 : -1) * .22;
      p1 = [p0[0] + dx * .5 + px * curl * .3, .52, p0[2] + dz * .5 + pz * curl * .3];
      p2 = [p0[0] + dx * .98 + px * curl, .42, p0[2] + dz * .98 + pz * curl];
      p3 = [p0[0] + dx * 1.08 + px * curl * 2.2, .92 + .1 * (j % 3), p0[2] + dz * 1.08 + pz * curl * 2.2];
    }
    const N = targets ? 15 : 9; let prev = bez(p0, p1, p2, p3, 0), pr = targets ? .35 : .3;
    for (let k = 1; k <= N; k++) {
      const t = k / N, cur = bez(p0, p1, p2, p3, t), r = (targets ? .35 : .3) * (1 - t) ** .78 + .075;
      S.stem(prev, cur, pr, Math.max(.045, r), j % 2 ? main : 'b84077', 9);
      if (k % (targets ? 3 : 2) === 0 && k < N) S.oval(cur[0], cur[1] + r * .15, cur[2] - r * .15, r * .38, r * .3, r * .38, 'd8689d', 7, 3);
      prev = cur; pr = Math.max(.045, r);
    }
    S.oval(p3[0], p3[1], p3[2], .09, .09, .09, 'd8689d', 8, 3);
  }
  // 分零件
  const root3 = new THREE.Group(); root3.position.set(...root); root3.name = 'octopus';
  const mat = chalkMaterial();
  for (let j = 0; j < 8; j++) {
    const faces = S.faces.filter(f => f[0] === 'tent' + j).map(([_, col, ...pts]) => [col, ...pts]);
    if (!faces.length) continue;
    const m = new THREE.Mesh(geometryFromFaces(faces), mat); m.name = 'tentacle' + j; root3.add(m);
    (root3.userData.tentacles ||= []).push(m);
  }
  const body = new THREE.Mesh(geometryFromFaces(S.faces.filter(f => f[0] === 'body').map(([_, col, ...pts]) => [col, ...pts])), mat); root3.add(body);
  for (const k of ['browL', 'browR']) { const faces = S.faces.filter(f => f[0] === k).map(([_, col, ...pts]) => [col, ...pts]); const m = new THREE.Mesh(geometryFromFaces(faces), mat); root3.add(m); root3.userData[k] = m; root3.userData[k + 'Home'] = m.position.y; }
  return root3;
}

/** 大鹅“鹅总”。局部坐标脚底 y=0，面向 +Z。 */
export function makeGoose() {
  const S = new Sculpt(); const suit = '202638', white = 'fffaf0', orange = 'ff9a3c';
  S.part = 'body';
  // 西装身体
  S.oval(0, .86, 0, .64, .76, .59, suit, 18, 8);
  // 白衬衫前胸
  S.oval(0, 1.0, .36, .45, .56, .34, white, 16, 7);
  // 西装翻领
  for (const s of [-1, 1]) S.plate([[s * .46, 1.42, .35], [s * .14, 1.5, .67], [s * .02, 1.12, .74], [s * .34, 1.22, .64]], '2c3550', .07);
  // 红领带
  S.plate([[-.07, 1.43, .72], [.07, 1.43, .72], [.085, 1.3, .74], [-.085, 1.3, .74]], 'b3263c', .03);
  S.plate([[-.07, 1.3, .74], [.07, 1.3, .74], [.11, .96, .725], [0, .86, .72], [-.09, .98, .725]], 'e5484d', .035);
  S.rect(.035, 1.17, .765, .11, .03, 'ffd45a', .02, .2);
  for (const y of [.66, .55]) S.oval(0, y, .58 - (0.9 - y) * .2, .04, .04, .03, 'ffd45a', 8, 3);
  S.rect(-.29, 1.15, .58, .13, .07, 'fff4dc', .03, -.15);
  // 脖子和头：S 形长脖子
  S.tube([[0, 1.27, .22], [0, 1.58, .32], [0, 1.88, .25], [0, 2.13, .3], [0, 2.3, .45], [0, 2.42, .56]], [.31, .27, .225, .21, .21, .25], white, 12);
  S.oval(0, 2.45, .55, .33, .31, .35, white, 16, 8);
  // 橘色嘴：上喙宽、下喙窄
  S.stem([0, 2.41, .8], [0, 2.365, 1.3], .2, .065, orange, 10);
  S.stem([0, 2.33, .8], [0, 2.285, 1.17], .135, .045, 'ef7a24', 9);
  S.oval(0, 2.475, .8, .12, .03, .1, 'ffd09b', 8, 3);
  // 眼睛：小、黑、有压迫感，加两道压低的眉
  for (const s of [-1, 1]) {
    S.oval(s * .225, 2.535, .775, .075, .085, .065, '1b1520', 10, 4);
    S.oval(s * .21, 2.555, .828, .022, .026, .02, 'ffffff', 7, 3);
    S.tube([[s * .08, 2.685, .84], [s * .2, 2.665, .845], [s * .33, 2.62, .795]], [.036, .045, .032], '282231', 7);
  }
  // 尾羽
  S.tube([[0, 1.0, -.42], [0, 1.32, -.68], [0, 1.52, -.76]], [.3, .2, .035], white, 9);
  S.tube([[.14, 1.0, -.4], [.27, 1.3, -.64], [.3, 1.46, -.72]], [.2, .14, .03], 'ece4d2', 8);
  // 橘色脚蹼和细腿
  for (const s of [-1, 1]) {
    S.stem([s * .25, .25, .02], [s * .26, .08, .06], .08, .07, orange, 8);
    S.oval(s * .27, .055, .19, .21, .06, .32, orange, 12, 4);
    for (const dx of [-.1, 0, .1]) S.stem([s * .27 + dx, .042, .25], [s * .27 + dx * 1.5, .03, .43], .035, .018, 'f0852b', 7);
  }
  const mat = chalkMaterial(); const group = new THREE.Group(); group.name = 'goose'; const rig = {};
  const add = (part, x, y, z, name) => { const faces = S.faces.filter(f => f[0] === part).map(([_, col, ...pts]) => [col, ...pts]); const g = new THREE.Group(); g.position.set(x, y, z); const m = new THREE.Mesh(geometryFromFaces(faces), mat); g.add(m); group.add(g); rig[name] = g; return m; };
  add('body', 0, 0, 0, 'body');
  // 左翅膀：垂在身侧
  const wl = new Sculpt(); wl.part = 'body';
  wl.oval(0, 0, 0, .18, .46, .36, suit, 12, 6); wl.oval(0, -.39, .1, .16, .17, .25, '37415d', 10, 4); wl.tube([[.04, -.26, .25], [-.02, -.38, .16], [.02, -.47, .14]], [.15, .13, .07], white, 9);
  rig.wingL = new THREE.Group(); rig.wingL.position.set(-.57, 1.2, .03); const ml = new THREE.Mesh(geometryFromFaces(wl.faces.map(([_, col, ...p]) => [col, ...p])), mat); rig.wingL.add(ml); group.add(rig.wingL);
  // 右翅膀：拎公文包
  const wr = new Sculpt(); wr.part = 'body';
  wr.oval(0, 0, 0, .19, .48, .37, suit, 12, 6); wr.oval(0, -.4, .11, .16, .17, .25, '37415d', 10, 4);
  const hand = [.16, -.47, .2];
  wr.tube([[.02, -.3, .2], [.1, -.4, .18], hand], [.15, .13, .11], white, 9);
  // 公文包与提手
  wr.tube([[.16, -.42, .25], [.16, -.52, .27], [.16, -.64, .22]], [.045, .05, .045], '3d2418', 8);
  wr.box(.17, -.9, .2, .78, .5, .24, '6b4226');
  wr.box(.17, -.68, .2, .8, .085, .26, '86552f');
  wr.box(.17, -.9, .33, .12, .5, .03, '8a5a34');
  for (const dx of [-.17, .17]) wr.box(dx, -.72, .335, .09, .09, .04, 'ffd45a');
  wr.oval(.17, -.9, .335, .105, .105, .035, 'ffcf5c', 10, 3);
  wr.oval(.17, -.9, .362, .055, .055, .025, '6b4226', 8, 3);
  rig.wingR = new THREE.Group(); rig.wingR.position.set(.57, 1.2, .03); rig.wingR.add(new THREE.Mesh(geometryFromFaces(wr.faces.map(([_, col, ...p]) => [col, ...p])), mat)); group.add(rig.wingR);
  rig.wingL.rotation.z = -.12; rig.wingR.rotation.z = .16;
  group.userData.rig = rig; group.userData.home = { wingL: rig.wingL.rotation.z, wingR: rig.wingR.rotation.z };
  return group;
}
