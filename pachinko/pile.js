// 上皿里的钢珠：真的一颗颗滚进去、互相挤着停下来。三维小球堆，位置法求解。
export const PR = 6.2; const D = PR * 2, H = 1 / 240;
export class Pile {
  /* 盒子：x 左右、z 前后、底面往右下斜（珠子往发射口滚） */
  constructor(box) { this.b = box; this.a = []; this.out = []; this.acc = 0; }
  floor(x) { const { x0, x1, y0, tilt } = this.b; return y0 + (x1 - x) * tilt + Math.max(0, 16 - (x - x0)) * .5; }
  add(x, y, z, vx = 0, vy = 0) { this.a.push({ x, y, z, px: x - vx * H, py: y - vy * H, pz: z, c: 1 }); }
  /* 发射口吸走最靠右下的一颗 */
  take() { let k = 0, m = -1e9; this.a.forEach((b, i) => { const s = b.x - b.y * .8; if (s > m) { m = s; k = i; } }); const [b] = this.a.splice(k, 1); if (b) this.out.push({ x: b.x, y: b.y, z: b.z }); }
  fill(n) { const { x0, x1, z0, z1, y0 } = this.b; this.a.length = 0; for (let i = 0; i < n; i++) { this.add(x0 + PR + Math.random() ** 1.3 * (x1 - x0 - D), y0 + 14 + i * 1.6, z0 + PR + Math.random() * (z1 - z0 - D)); } for (let i = 0; i < 900; i++) this.step(); this.shade(); }
  step() {
    const { a, b } = this, { x0, x1, z0, z1 } = b, g = 1500 * H * H; for (const p of a) { const dx = p.x - p.px, dy = p.y - p.py, dz = p.z - p.pz; p.px = p.x; p.py = p.y; p.pz = p.z; p.x += dx * .997; p.y += dy * .997 - g; p.z += dz * .99; p.t = 0; }
    for (let it = 0; it < 3; it++) {
      for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) { const p = a[i], q = a[j], dx = q.x - p.x; if (dx > D || dx < -D) continue; const dy = q.y - p.y; if (dy > D || dy < -D) continue; const dz = q.z - p.z, s = dx * dx + dy * dy + dz * dz; if (s >= D * D || s < 1e-6) continue; const l = Math.sqrt(s), k = (D - l) / l * .5; p.x -= dx * k; p.y -= dy * k; p.z -= dz * k; q.x += dx * k; q.y += dy * k; q.z += dz * k; p.t = q.t = 1; }
      for (const p of a) { const f = this.floor(p.x) + PR; if (p.y < f) { const n = b.tilt + (p.x - x0 < 16 ? .5 : 0), e = (f - p.y) / (1 + n * n); p.y += e; p.x += e * n; p.t = 1; } if (p.x < x0 + PR) p.x = x0 + PR; if (p.x > x1 - PR) p.x = x1 - PR; if (p.z < z0 + PR) p.z = z0 + PR; if (p.z > z1 - PR) p.z = z1 - PR; }
    }
    for (const p of a) if (p.t) { const dx = p.x - p.px, dy = p.y - p.py, dz = p.z - p.pz, v = Math.hypot(dx, dy, dz) / H, k = v < .12 ? 0 : .994; if (!k) { p.x = p.px; p.y = p.py; p.z = p.pz; } else { p.px = p.x - dx * k; p.py = p.y - dy * (dy > 0 ? .35 : k); p.pz = p.z - dz * k; } }
  }
  /* 上面压着的、挡在前面的珠子越多越暗：缝里才会黑下去 */
  shade() { const { a } = this; for (const p of a) { let s = 0; for (const q of a) if (q !== p) { const dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, d = dx * dx + dy * dy + dz * dz; if (d < 520) s += Math.max(0, dy * .9 + dz * .6) / 13 * (1 - d / 520); } const c = Math.max(.2, 1 - s * .3); p.c += (c - p.c) * .25; } }
  run(dt) { for (const q of this.out) q.x += 420 * dt; this.out = this.out.filter(q => q.x < this.b.x1 + 4); this.acc = Math.min(this.acc + dt, 1 / 24); while (this.acc >= H) { this.acc -= H; this.step(); } this.shade(); }
}
