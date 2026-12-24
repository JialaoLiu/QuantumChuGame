// 会动的人和野兽：载入 glb、放动作、换远近两档
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/three/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../vendor/three/libs/meshopt_decoder.module.js';
import { clone } from '../vendor/three/utils/SkeletonUtils.js';
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), files = new Map(), VER = 3; let hair;
const hairTex = () => hair ||= (() => { const t = new THREE.TextureLoader().load('./art/hair.webp'); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
// 毛：不翻背面法线，留透明边；人身上朝天的地方落一点雪
function furMat() { const m = new THREE.MeshStandardMaterial({ map: hairTex(), vertexColors: true, roughness: .75, side: THREE.DoubleSide, alphaTest: .22, alphaToCoverage: true }); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;'); }; return m; }
export function snowOn(m, amt) { m.onBeforeCompile = (s) => { s.uniforms.sn = { value: amt }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float sn;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n').replace('#include <lights_physical_fragment>', 'float up_=inverseTransformDirection(normal,viewMatrix).y; float k_=smoothstep(.62,.95,up_+dot(diffuseColor.rgb,vec3(.6)))*sn; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.67,.76),k_);\n#include <lights_physical_fragment>'); }; return m; }
// 触屏设备显存小：用贴图缩过一半的那份（tools/halve.mjs）
const small = matchMedia('(pointer:coarse)').matches, kept = new Set(), MAPS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap'];
const texOf = (root) => { const s = new Set(); root.traverse((o) => { if (o.isMesh) for (const k of MAPS) { const t = o.material[k]; if (t && t !== hair) s.add(t); } }); return s; };
// 只在战斗里露面的，打完可以整个放掉；别处也在用的（kept）不动
export function dropActor(name) { const p = files.get(name); if (!p || kept.has(name)) return; files.delete(name); p.then((f) => { for (const t of texOf(f.scene)) { t.dispose(); t.image?.close?.(); } f.scene.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); }).catch(() => 0); }
const HOUSE = /^(cabin|cart|trap|oreyard|hut\d|lodge|tradingpost|tannery|smokehouse|workshop|steelworks|armoury|stock|props)$/; // 不会动的，没有小份
export function loadActor(name, once) {
  if (!once) kept.add(name);
  if (!files.has(name)) files.set(name, (small && !HOUSE.test(name) ? loader.loadAsync(`./art/s/${name}.glb?v=${VER}`).catch(() => loader.loadAsync(`./art/${name}.glb?v=${VER}`)) : loader.loadAsync(`./art/${name}.glb?v=${VER}`)).then((g) => { let fur; g.scene.traverse((o) => { if (!o.isMesh) return; if (o.name.startsWith('lo')) { o.visible = false; return; } o.castShadow = o.receiveShadow = true; o.frustumCulled = false; if (o.material.name === 'fur') o.material = fur ||= furMat(); else { o.material.envMapIntensity = 1; if (o.material.map) o.material.map.anisotropy = 4; } }); return { scene: g.scene, clips: Object.fromEntries(g.animations.map((a) => [a.name, a])), name }; }));
  return files.get(name);
}
export class Actor {
  constructor(file) { this.file = file; this.root = clone(file.scene); this.mix = new THREE.AnimationMixer(this.root); this.acts = {}; this.bones = {}; this.root.traverse((o) => { if (o.isBone) this.bones[o.name] = o; }); }
  play(name, { fade = .25, loop = true, speed = 1, at = 0, then } = {}) {
    const c = this.file.clips[name] || this.file.clips.idle; if (!c) return this; const a = this.acts[c.name] ||= this.mix.clipAction(c); if (this.now === a && loop) { a.timeScale = speed; return this; }
    a.reset(); a.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity); a.clampWhenFinished = true; a.timeScale = speed; a.time = at * c.duration; a.enabled = true; a.setEffectiveWeight(1); if (this.now && this.now !== a) { this.now.fadeOut(fade); a.fadeIn(fade); } a.play(); this.now = a; this.then = loop ? null : then; this.left = loop ? 0 : c.duration / speed; return this;
  }
  step(dt) { this.mix.update(dt); if (this.left > 0 && (this.left -= dt) <= 0) { const f = this.then; this.then = null; f?.(); } }
}
export function actorLight(s) { const m = new THREE.DirectionalLight(0x9db4e0, 2.2); m.position.set(-3, 6, 3); m.castShadow = true; m.shadow.mapSize.set(2048, 2048); Object.assign(m.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 }); m.shadow.bias = -.0005; m.shadow.normalBias = .01; s.add(m, new THREE.HemisphereLight(0x5a6c90, 0x2a2e38, 1.6)); const w = new THREE.PointLight(0xff9148, 9, 9, 2); w.position.set(1.8, 1.1, 2.2); s.add(w); }
