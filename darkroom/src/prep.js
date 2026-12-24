// 新东西露面前先备好：着色程序在后台编，贴图在后台解开，一张一张传给显卡，中间让画面照常走
const wait = (ms) => new Promise((k) => setTimeout(k, ms)), V = /Version\/(\d+)[\d.]* .*Safari/.exec(navigator.userAgent), BITS = typeof createImageBitmap === 'function' && !(V && +V[1] < 17); // 老版 Safari 解出来的图是反的，照旧
let r, tiny, cam; export const setup = (R, T, C) => { r = R; tiny = T; cam = C; };
export const compile = (obj, c, scene) => { const was = r.getRenderTarget(); r.setRenderTarget(tiny); r.compile(obj, c, scene); r.setRenderTarget(was); };
export async function compiled() { for (let i = 0; i < 400 && !r.info.programs.every((p) => p.isReady()); i++) await wait(20); }
function textures(obj) { const S = new Set(), add = (t) => { if (t?.isTexture && !t.isRenderTargetTexture) S.add(t); }; obj.traverse((o) => { for (const m of [o.material, o.customDepthMaterial, o.customDistanceMaterial].flat()) if (m) { for (const v of Object.values(m)) add(v); for (const u of Object.values(m.uniforms || {})) add(u?.value); for (const u of Object.values(r.properties.get(m).uniforms || {})) add(u?.value); } }); return S; }
// 图片先在后台解成位图再传，主线程不用现解；传完就放掉位图，换回原图（显卡上下文丢了还能重传）
async function send(t) {
  const has = () => r.properties.get(t).__version === t.version, im = t.image, src = t.source, flip = t.flipY; let b = null;
  if (BITS && im instanceof HTMLImageElement && im.src) { try { const q = await fetch(im.src, { cache: 'force-cache' }); if (q.ok) b = await createImageBitmap(await q.blob(), { imageOrientation: flip ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch { /* 用原图 */ } }
  if (!b) { try { await im.decode?.(); } catch { /* 照常上传 */ } } if (has()) { b?.close(); return; }
  if (!b) { r.initTexture(t); return; } try { src.data = b; t.flipY = false; r.initTexture(t); } finally { src.data = im; t.flipY = flip; b.close(); }
}
export async function upload(obj, go = () => true, gap = 16) {
  const end = performance.now() + (gap ? 4000 : 0); // 开场不等没下完的图
  for (const t of textures(obj)) { while (!t.image && performance.now() < end) await wait(40); if (!go()) return false; if (!t.image || !t.version || r.properties.get(t).__version === t.version) continue; await send(t); if (gap) await wait(gap); }
  return true;
}
export async function ready(obj, scene) { if (!r) return; try { compile(obj, cam, scene); await compiled(); await upload(obj); } catch (e) { console.warn(e); } }
