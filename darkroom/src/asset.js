// 公开版里每个文件的地址都带上内容编号（index.html 开头取来的 VERSION），内容变了地址就变，普通刷新就能拿到新的
import * as THREE from 'three';
export const asset = (u) => { const m = globalThis.VERSION?.files; if (!m) return u; const p = u.split('?')[0].replace(/^\.\//, ''), v = m[p]; return v ? `./${p}?v=${v}` : u; };
THREE.DefaultLoadingManager.setURLModifier(asset);
