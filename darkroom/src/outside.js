// 屋外：雪地、冷杉林、村子和干活的人。树是实拍贴片重新打光，房子和人是预先做好的模型
import { Stock } from './stock.js';
import * as THREE from 'three';
import { NOISE } from './glsl.js';
import { rng } from './wood.js';
import { loadActor } from './actor.js';
import { Crowd, bakeSoft } from './crowd.js';

const V = THREE.Vector3, M4 = THREE.Matrix4, PI = Math.PI, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const PEOPLE = .42; // 一格约 2.4 米
// 模型、烟囱口、占地半径、门前站位 [x, z, 朝向]
const KIND = {
  cabin: { art: 'cabin', smoke: [-.7, 2.36, -.35], r: 1.75 }, cart: { art: 'cart', r: .55 }, trap: { art: 'trap', r: .22 }, oreyard: { art: 'oreyard', r: .3 },
  hut: { art: ['hut0', 'hut1', 'hut2', 'hut3'], smoke: [[.32, 1.56, -.2], [-.35, 1.58, -.15], [.42, 1.28, -.1], [-.3, 1.72, -.3]], r: .98 },
  lodge: { art: 'lodge', smoke: [0, 2.2, -.5], r: 1.3 }, 'trading post': { art: 'tradingpost', r: 1.25 }, tannery: { art: 'tannery', smoke: [.4, 1.6, -.2], r: 1.1 }, smokehouse: { art: 'smokehouse', smoke: [0, 2.1, 0], dense: 1, r: .8 },
  workshop: { art: 'workshop', smoke: [.7, 2.1, -.3], r: 1.3 }, steelworks: { art: 'steelworks', smoke: [0, 2.55, 0], dense: 1.6, r: .95 }, armoury: { art: 'armoury', r: 1.2 },
};
const WORK = {
  tannery: [[-1.15, 1.2, PI], [-1.75, 1.1, PI], [1.3, 1.4, PI + .3], [1.1, .85, PI], [1.6, .72, PI], [-1.6, .5, PI], [-2.1, .5, PI]],
  smokehouse: [[.8, .72, PI], [1.25, .72, PI], [0, .98, PI], [-.8, .85, PI], [1.0, -.1, 0], [-1.25, .3, PI / 2]],
  steelworks: [[0, 1.12, PI], [-.72, 1.02, PI], [1.15, .92, PI], [.4, 1.22, PI], [-1.55, .22, PI / 2 + .6], [-.36, 1.24, PI]],
  armoury: [[-1.42, 1.22, PI], [1.4, 1.25, PI], [0, 1.2, PI], [-1.05, 1.28, PI], [1.0, 1.3, PI], [.45, 1.2, PI]],
  oreyard: [[-1.42, .22, 2.4], [-.52, .42, PI + .3], [.62, .38, PI], [1.22, .22, PI + .9], [.05, -.02, PI], [-1.5, -.6, PI / 2], [-.45, -1.35, .5], [.75, -1.1, -.2], [1.1, .7, PI]],
};
const LOT = { cabin: [-3.4, -.6, .38], cart: [-1.55, 1.05, -.35], lodge: [-7.6, -5.2, .55], 'trading post': [-.1, -3.6, .1], tannery: [8.9, -3.2, -.5], smokehouse: [-5.6, -8.2, .35], workshop: [3.4, -7.0, -.12], steelworks: [11.2, -8.6, -.45], armoury: [-1.8, -9.6, .1], oreyard: [-6.9, -1.5, .55] };
// 院子里的库存堆在哪：[x, z, 朝向, 大小]
const YARD = { wood: [-.35, -.45, .12, 1.7], meat: [1.05, .20, -.05, 1.45], fur: [-4.05, 2.0, .32, 1.6], leather: [-2.85, 2.45, .28, 1.6], coal: [-1.95, 2.40, 0, 1.75], iron: [-1.1, 2.55, 0, 1.75], sulphur: [-.35, 2.65, 0, 1.6], steel: [.35, 2.15, .3, 1.7] };
const HUTS = [[2.4, -1.4], [5.0, -2.6], [2.6, -4.3], [6.9, -5.4], [.3, -6.5], [5.9, -8.0], [8.6, -7.0], [-3.2, -6.0], [2.2, -10.0], [5.0, -11.0], [8.4, -10.2], [-4.4, -11.6], [.2, -12.4], [11.4, -5.6], [-8.6, -9.0], [3.6, -13.2], [7.4, -13.0], [-2.4, -14.0], [11.0, -12.0], [-7.4, -13.2]];
const TRAPS = [[3.5, .7], [2.2, 1.3], [5.0, 2.2], [6.4, 1.3], [2.5, 2.7], [6.6, 2.7], [7.8, .5], [4.0, 3.3], [8.0, 2.0], [5.8, 3.6]];
const JOBS = { gatherer: ['wood', 'maid', 'wood', 'old'], hunter: ['hunter'], trapper: ['trapper'], tanner: ['tanner'], charcutier: ['smoker'], 'iron miner': ['miner'], 'coal miner': ['miner'], 'sulphur miner': ['miner'], steelworker: ['steel'], armourer: ['armour'] };
const MOON = new V(-9, 11, 6).normalize();

const TL = new THREE.TextureLoader(), tx = (f, srgb, wrap) => { const t = TL.load(`./art/${f}.webp`); if (srgb) t.colorSpace = THREE.SRGBColorSpace; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const glowMat = (U) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { k: U }, vertexShader: 'varying vec3 p; void main(){ p=position; vec4 q=vec4(position,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*q; }', fragmentShader: `uniform float k; varying vec3 p; ${NOISE} void main(){ float n=.6+.6*vn3(p*7.); gl_FragColor=vec4(vec3(1.,.40,.10)*n*k*1.7,1.); }` });

// 模型里的坐标是压缩过的，摊平成普通网格
export function flat(m) { m.updateWorldMatrix(true, false); const g = new THREE.BufferGeometry(), s = m.geometry; if (s.index) g.setIndex(s.index); for (const k of ['position', 'normal', 'uv']) { const a = s.attributes[k]; if (!a) continue; const n = a.count, z = a.itemSize, f = new Float32Array(n * z); for (let i = 0; i < n; i++) for (let j = 0; j < z; j++) f[i * z + j] = a.getComponent(i, j); g.setAttribute(k, new THREE.BufferAttribute(f, z)); } return g.applyMatrix4(m.matrixWorld); }
const props = () => props.p ||= loadActor('props').then((f) => { const o = {}; f.scene.traverse((m) => { if (m.isMesh) o[m.name] = { geo: flat(m), mat: m.material }; }); return o; }); export { props };

// ---------- 冷杉：每棵一张对着镜头的实拍贴片 ----------
const TREE_H = [8.83, 8.83, 7.8, 7.8, 5.91, 5.91].map((h) => h / 1.85);
const TREE_VS = (post) => /* glsl */`attribute vec4 iP,iT; uniform float time; ${post ? '' : 'varying vec2 vU; varying vec3 vR,vF,vW; varying vec2 vT; varying float vD;'}`;
function treeMat(U) {
  return new THREE.ShaderMaterial({ uniforms: U, alphaToCoverage: true, vertexShader: `${TREE_VS()} void main(){ vec3 e=cameraPosition-iP.xyz; e.y=0.; vec3 f=normalize(e),r=normalize(cross(vec3(0.,1.,0.),f)); float s=iP.w,y=uv.y-.028; vec3 w=iP.xyz+(r*(position.x*.664)+vec3(0.,1.,0.)*y)*s*1.06; w+=r*sin(time*.8+iP.x*1.7+iP.z)*.012*s*y*y; vU=vec2((iT.z>0.?uv.x:1.-uv.x)*.998/3.+.0003,uv.y*.998/2.+.0005)+iT.xy; vR=r*iT.z; vF=f; vW=w; vT=vec2(iT.w,y); vec4 v=viewMatrix*vec4(w,1.); vD=-v.z; gl_Position=projectionMatrix*v; }`,
    fragmentShader: /* glsl */`uniform sampler2D map,nor; uniform vec3 moon,moonC,sky,gnd,fogC; uniform float fogD; uniform vec3 lp[5]; uniform vec4 lc[5]; varying vec2 vU,vT; varying vec3 vR,vF,vW; varying float vD;
      void main(){ vec4 c=texture2D(map,vU); float a=clamp((c.a-.42)/max(fwidth(c.a),1e-3)+.5,0.,1.); if(a<.02) discard; vec3 n=texture2D(nor,vU).xyz*2.-1.; vec3 N=normalize(vR*n.x+vec3(0.,1.,0.)*n.y+vF*(abs(n.z)+.25));
        float d=max(0.,dot(N,moon)*.75+.25); vec3 L=moonC*d*mix(.35,1.,smoothstep(0.,.55,vT.y))+mix(gnd,sky,N.y*.5+.5); for(int i=0;i<5;i++){ vec3 q=lp[i]-vW; float r2=dot(q,q),k=1.-r2*r2/pow(lc[i].w,4.); if(k>0.&&lc[i].r>0.) L+=lc[i].rgb*max(0.,dot(N,normalize(q))*.7+.3)*k*k/max(r2,.05); }
        vec3 o=c.rgb*vT.x*L/3.14159; o=mix(fogC,o,exp(-fogD*fogD*vD*vD)); gl_FragColor=vec4(o,a); }` });
}
const quad = (n) => { const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1); g.index = p.index; g.attributes.position = p.attributes.position; g.attributes.normal = p.attributes.normal; g.attributes.uv = p.attributes.uv; g.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('iT', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.instanceCount = 0; return g; };
// 只负责投影子：朝着月亮站的一片
function shadeMesh(n, map, time) {
  const yaw = Math.atan2(MOON.x, MOON.z), m = new THREE.Mesh(quad(n), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, map, alphaTest: .4, side: THREE.DoubleSide })), d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: .4, side: THREE.DoubleSide });
  d.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 iP,iT;').replace('#include <uv_vertex>', 'vMapUv=vec2(iT.z>0.?uv.x:1.-uv.x,uv.y)*vec2(1./3.,.5)+iT.xy;').replace('#include <begin_vertex>', `vec3 r_=vec3(${Math.cos(yaw).toFixed(4)},0.,${(-Math.sin(yaw)).toFixed(4)}); vec3 transformed=iP.xyz+(r_*position.x*.664+vec3(0.,uv.y-.028,0.))*iP.w*1.06;`); };
  m.material.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=vec3(0.,-99.,0.);'); };
  m.customDepthMaterial = d; m.castShadow = true; m.frustumCulled = false; m.layers.set(2); return m;
}
const smokeMat = (time) => new THREE.ShaderMaterial({ uniforms: { time, lit: { value: .3 } }, transparent: true, depthWrite: false,
  vertexShader: 'attribute vec4 S; varying vec2 q; varying float k,seed; void main(){ q=uv; k=S.x; seed=S.y; vec4 c=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.); c.xy+=position.xy*S.zw; gl_Position=projectionMatrix*c; }',
  fragmentShader: `uniform float time,lit; varying float k,seed; varying vec2 q; ${NOISE} void main(){ float y=q.y; float t=time*.42+seed; float x=(q.x-.32-.34*y*y-.05*sin(y*5.-t*3.)); float w=.035+.20*y; float n=vn(vec2(x*9.+seed,y*5.-t*2.2))*.6+vn(vec2(x*22.,y*12.-t*4.))*.4; float d=exp(-pow(x/w,2.)*1.6)*smoothstep(0.,.04,y)*pow(clamp(1.-y,0.,1.),1.5)*smoothstep(0.,.10,q.x)*smoothstep(0.,.10,1.-q.x)*smoothstep(.12,.75,n+.18*(1.-y)); vec3 c=mix(vec3(.13,.15,.19),vec3(.30,.17,.09),exp(-y*6.)*lit); gl_FragColor=vec4(c,d*.62*k); }` });

export const FOG = new THREE.Color(.030, .042, .066);
// 天：地平线的雾光、星星、远山
export function skyDome(time) { const m = new THREE.Mesh(new THREE.SphereGeometry(80, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { fogC: { value: FOG }, moon: { value: MOON }, time }, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.); gl_Position=p.xyww; }',
  fragmentShader: `uniform vec3 fogC,moon; uniform float time; varying vec3 d; ${NOISE} float rg(float a,float s){ return vn(vec2(a*5.+s,s))*.55+vn(vec2(a*13.+s,s*2.))*.28+vn(vec2(a*37.,s*3.))*.12+vn(vec2(a*90.,s))*.05; }
    void main(){ vec3 v=normalize(d); float h=max(v.y,0.); vec3 c=mix(fogC*1.05,vec3(.006,.010,.022),pow(smoothstep(0.,.75,h),.6)); float m=max(dot(v,moon),0.); c+=vec3(.10,.13,.19)*pow(m,8.)*.25; float a=atan(v.x,-v.z),R[2],I[2]; // 山先算轮廓：山挡住的天、天高处的山都不用细算
      for(int i=0;i<2;i++){ float f=float(1-i); R[i]=1.; I[i]=0.; if(v.y<.0726+.02*f+.15+.07*f){ R[i]=.05+.02*f+(.15+.07*f)*rg(a*(1.2+f*.7)+f*3.,3.1+f*7.); I[i]=1.-smoothstep(-.0025,.0025,v.y-R[i]); } }
      if(h>.02&&I[0]<1.&&I[1]<1.){ vec2 cv=v.xz/(h+.45); vec2 w=cv*1.5+time*.003; w+=.9*vec2(vn(w*1.1+3.),vn(w*1.1+11.)); float cl=0.,k=.5; for(int i=0;i<5;i++){ cl+=k*vn(w); w=mat2(1.62,1.18,-1.18,1.62)*w+4.7; k*=.5; } cl=smoothstep(.30,.86,cl); c+=fogC*.42*cl*smoothstep(.02,.40,h);
      vec3 g=floor(v*190.); float s=h31(g); if(s>=.9975) c+=vec3(.8,.9,1.)*step(.9975,s)*smoothstep(.12,.45,h)*(.36+.24*sin(time*2.+s*900.))*(1.-cl); }
      for(int i=0;i<2;i++){ float f=float(1-i),r=R[i],in_=I[i],y=v.y/r; if(in_<=0.||(i==0&&I[1]>=1.)) continue; float e=.02,sl=0.; { vec2 u=vec2(a*34.+f*9.,v.y*46.-a*9.); float k=.5; for(int j=0;j<5;j++){ sl+=k*(1.-abs(2.*vn(u)-1.)); u=mat2(1.6,1.2,-1.2,1.6)*u+3.1; k*=.5; } } float sh=rg((a+e)*(1.2+f*.7)+f*3.,3.1+f*7.)-(r-.05-.02*f)/(.15+.07*f); vec3 mt=mix(vec3(.034,.044,.066),vec3(.082,.102,.142),smoothstep(.30,1.05,sl+sh*3.+y*.30-.12)); c=mix(c,mix(fogC*1.05,mt,smoothstep(0.,1.,y)*(.52-.26*f)),in_); }
      gl_FragColor=vec4(c,1.); }` })); m.frustumCulled = false; m.renderOrder = 6; return m; } // 天最后画：被树和房子挡住的就不用算了
if (!/h31/.test(NOISE)) console.warn('缺 h31');
// 雪地：扫描的雪面，走多了的地方踩实、发脏，墙根有阴影
export function snowGround(path, U) {
  const c = tx('snow_02', true, true), n = tx('snow_02-n', false, true), c4 = tx('dirt_floor', true, true), n4 = tx('dirt_floor-n', false, true), m = new THREE.MeshStandardMaterial({ roughness: .86 });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, { sC: { value: c }, sN: { value: n }, mC: { value: c4 }, mN: { value: n4 }, path: { value: path }, box_: U });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP; uniform sampler2D sC,sN,mC,mN,path; uniform vec4 box_; ${NOISE}`).replace('#include <map_fragment>', /* glsl */`vec2 q=vP.xz; vec2 pu=(q-box_.xy)/box_.zw; vec4 pt=all(greaterThan(pu,vec2(0.)))&&all(lessThan(pu,vec2(1.)))?texture2D(path,vec2(pu.x,1.-pu.y)):vec4(0.); float ph=vn(q*2.3)*.6+vn(q*7.)*.4;
        float tr=smoothstep(.25,.85,pt.r*1.15+(ph-.5)*.7); vec3 a_=texture2D(sC,q*.37).rgb*.6+texture2D(sC,q.yx*.113+.3).rgb*.4; vec3 b_=texture2D(mC,q*.43).rgb; vec3 k_=vec3(dot(a_,vec3(.333)))*vec3(1.0,1.04,1.10)*1.72; if(tr>0.){ float mu=smoothstep(.56,.80,ph*.55+vn(q*17.)*.25+tr*.32); k_=mix(k_,mix(vec3(dot(a_,vec3(.333)))*vec3(1.0,1.0,1.02)*1.22,vec3(dot(b_,vec3(.333)))*vec3(1.02,.96,.92)*1.25,mu*.7),tr); } k_*=mix(.86,1.08,vn(q*.6)); k_*=1.-.72*pt.g; diffuseColor.rgb=k_;
        diffuseColor.rgb+=vec3(.9)*step(.9975,h21(floor(q*95.)))*smoothstep(11.,3.,length(vViewPosition))*(1.-tr);`)
      .replace('#include <normal_fragment_maps>', /* glsl */`{ vec2 n1=texture2D(sN,q*.37).xy*2.-1.,n2=texture2D(sN,q*1.31).xy*2.-1.,n3=texture2D(mN,q*.43).xy*2.-1.; float e=.03; float w0=vn(q*1.7); vec2 w=vec2(vn((q+vec2(e,0.))*1.7)-w0,vn((q+vec2(0.,e))*1.7)-w0)/e; vec2 d=mix(n1*.9+n2*.45,n3*1.1+n2*.8,tr)-vec2(w.x,-w.y)*.13; normal=normalize(normal+(viewMatrix*vec4(d.x,0.,-d.y,0.)).xyz); }`); };
  return m;
}
export function snowfall(time, r, N = 1500) { const sp = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) sp[i] = r(); const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); const p = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time, eye: { value: new V() }, px: { value: 720 } }, vertexShader: 'uniform float time,px; uniform vec3 eye; varying float a; void main(){ vec3 b=vec3(18.,9.,18.); vec3 p=position*b; p+=time*vec3(.75,-.62-.35*position.x,.12)+.25*sin(time*.9+position.yzx*40.); p=mod(p-eye,b)+eye-b*vec3(.5,.42,1.); vec4 v=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; a=smoothstep(.6,2.5,-v.z)*smoothstep(18.,7.,-v.z); gl_PointSize=clamp(px*.022/(-v.z),1.,5.); }', fragmentShader: 'varying float a; void main(){ float d=1.-smoothstep(.1,.5,length(gl_PointCoord-.5)); gl_FragColor=vec4(vec3(.26,.30,.38),d*a*.7); }' })); p.frustumCulled = false; p.renderOrder = 9; return p; }
export function forest(n, U) { const map = tx('fir', true), nor = tx('fir-n'); map.wrapS = nor.wrapS = THREE.ClampToEdgeWrapping; const m = new THREE.Mesh(quad(n), treeMat({ map: { value: map }, nor: { value: nor }, ...U })); m.frustumCulled = false; return { mesh: m, map, set(g, i, q, y) { g.attributes.iP.setXYZW(i, q.x, y, q.z, TREE_H[q.v] * q.s); g.attributes.iT.setXYZW(i, (q.v % 3) / 3, q.v < 3 ? .5 : 0, q.f, q.c); } }; }
export const treeLight = (time) => ({ time, moon: { value: MOON }, moonC: { value: new THREE.Color(0x9db4e0).multiplyScalar(2.6) }, sky: { value: new THREE.Color(0x5a6f98).multiplyScalar(1.5) }, gnd: { value: new THREE.Color(0x3a4660).multiplyScalar(1.2) }, fogC: { value: FOG }, fogD: { value: .036 }, lp: { value: [0, 1, 2, 3, 4].map(() => new V()) }, lc: { value: [0, 1, 2, 3, 4].map(() => new THREE.Vector4(0, 0, 0, 5)) } });

export class Outside {
  constructor(tex, heatTex, time, shadow) {
    const S = this.scene = new THREE.Scene(); this.time = time; S.background = FOG; S.fog = new THREE.FogExp2(FOG, .036); S.add(this.sky = skyDome(time));
    this.home = { value: 1 }; this.vil = { value: 1 }; this.glows = [glowMat(this.home), glowMat(this.vil)];
    const moon = this.moon = new THREE.DirectionalLight(0x9db4e0, 2.6); moon.target.position.set(1, 0, -4); moon.position.copy(MOON).multiplyScalar(22).add(moon.target.position); moon.castShadow = true; moon.shadow.mapSize.set(shadow * 2, shadow * 2); Object.assign(moon.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 50 }); moon.shadow.bias = -.0006; moon.shadow.normalBias = .03; S.add(moon, moon.target);
    S.add(this.hemi = new THREE.HemisphereLight(0x5a6f98, 0x3a4660, 1.35)); this.spill = new THREE.PointLight(0xff8f45, 0, 8, 1.9); this.spill.position.set(-2.75, .62, 1.75); S.add(this.spill);
    this.lamps = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight(0xff8a3a, 0, 5, 2); S.add(l); return l; });
    const h = (x, z) => .16 * Math.sin(x * .45 + 1) * Math.cos(z * .38) + .06 * Math.sin(x * 1.3 + z * .9) + .022 * Math.sin(x * 3.1 - z * 2.3); this.h = (x, z) => h(x, z) * Math.min(1, Math.max(.15, (Math.hypot(x - 1, z + 4) - 3) / 12));
    { const g = new THREE.PlaneGeometry(90, 80, 170, 150); g.rotateX(-PI / 2); g.translate(0, 0, -22); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, this.h(p.getX(i), p.getZ(i))); g.computeVertexNormals();
      this.pc = document.createElement('canvas'); this.pc.width = this.pc.height = 512; this.pt = new THREE.CanvasTexture(this.pc); this.box = [-16, -20, 32, 32]; const gm = new THREE.Mesh(g, snowGround(this.pt, { value: new THREE.Vector4(...this.box) })); gm.receiveShadow = true; gm.renderOrder = 4; S.add(gm); }
    // 树林：离屋子近的稀，远处密成一片
    const r = rng(8), taken = [...HUTS.map((q) => [q[0], q[1], 1.5]), ...Object.values(LOT).map((q) => [q[0], q[1], 2.1])], spots = [], cell = new Map(), key = (x, z) => Math.floor(x) + ',' + Math.floor(z);
    for (let i = 0; i < 9000 && spots.length < 760; i++) { const x = (r() - .5) * 62, z = 3.5 - Math.pow(r(), .8) * 52; if (z > -1.5 && Math.abs(x) < 5.6 + (z + 1.5) * .7) continue; if (Math.hypot(x + 3.4, z + .6) < 3.1 || (Math.abs(x - 1) < 3.6 && z > -4.2)) continue; const gap = z < -17 ? 1.0 : 1.25; let ok = true; for (let a = -1; a < 2 && ok; a++) for (let b = -1; b < 2 && ok; b++) for (const q of cell.get(key(x + a, z + b)) || []) if (Math.hypot(q.x - x, q.z - z) < gap) { ok = false; break; } if (!ok) continue; const lot = taken.findIndex((q) => Math.hypot(q[0] - x, q[1] - z) < q[2]), q = { x, z, lot, s: .72 + r() * .6, k: 1, v: r() * 6 | 0, f: r() < .5 ? -1 : 1, c: .85 + r() * .4 }; spots.push(q); const kk = key(x, z); (cell.get(kk) || cell.set(kk, []).get(kk)).push(q); }
    this.spots = spots; this.taken = taken; this.TU = treeLight(time); this.trees = forest(spots.length, this.TU); this.shade = shadeMesh(spots.length, this.trees.map); S.add(this.trees.mesh, this.shade); this.trees.map.onUpdate = () => { this.dirty = 3; };
    this.view = null; this.dirty = 3; this.o = new THREE.Object3D(); this.items = {}; this.gone = {}; this.used = {}; this.pops = []; this.models = {}; this.crowds = {}; this.walk = new Map(); this.huts = this.big = 0;
    { const g = new THREE.PlaneGeometry(1, 1).translate(.18, .5, 0); g.setAttribute('S', new THREE.InstancedBufferAttribute(new Float32Array(48 * 4), 4)); this.smoke = new THREE.InstancedMesh(g, smokeMat(time), 48); this.smoke.count = 0; this.smoke.renderOrder = 5; this.smoke.frustumCulled = false; S.add(this.smoke); }
    this.snow = snowfall(time, r); S.add(this.snow);
    // 人脚下的影子（月光的影子贴图只在房子变了时重画，人的用一片软影代替）
    { const az = Math.atan2(MOON.x, MOON.z), g = new THREE.PlaneGeometry(.34, .86).rotateX(-PI / 2).translate(0, 0, -.36).rotateY(az); this.shadeF = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 q; void main(){ float w=mix(.42,.26,q.y); float d=1.-smoothstep(w*.45,w,abs(q.x-.5)); d*=smoothstep(0.,.10,q.y)*smoothstep(1.,.70,q.y); gl_FragColor=vec4(.010,.016,.030,d*.58); }' }), 80); this.shadeF.frustumCulled = false; this.shadeF.count = 0; S.add(this.shadeF); }
    this.stock = new Stock(S, { ...YARD }, { scale: PEOPLE, h: (x, z) => this.h(x, z) - .004, snow: 1 }); this.place('cabin', 'cabin', LOT.cabin); this.cam = [0, 2.0, 6.6, -.7, .85, -2]; this.camT = [...this.cam]; this.paths();
  }
  focus() {}
  // 省力画法用：哪些每帧都在动；镜头停稳；只留院子里那盏火光，或者只去掉它
  moving(o) { return (this.live && (o === this.sky || o === this.trees.mesh)) || o === this.smoke || o === this.snow || o === this.shadeF || this.glows.includes(o.material) || !!o.userData.kind; }
  still(cam) { this.cam = [...this.camT]; this.camera(cam, 0); }
  only(fire) {
    const L = [this.moon, this.hemi, this.spill, ...this.lamps], was = L.map((l) => l.intensity), T = this.TU, c = ['moonC', 'sky', 'gnd', 'fogC'].map((k) => [T[k].value, T[k].value.clone()]), lc = T.lc.value.map((v) => v.clone()), fog = this.scene.fog.color.clone(), s = this.spill;
    if (fire) { L.forEach((l) => { l.intensity = 0; }); s.intensity = 1; for (const [v] of c) v.setRGB(0, 0, 0); this.scene.fog.color.setRGB(0, 0, 0); T.lc.value.forEach((v, i) => { i ? v.set(0, 0, 0, v.w) : v.set(s.color.r, s.color.g, s.color.b, s.distance); }); } else { s.intensity = 0; T.lc.value[0].set(0, 0, 0, s.distance); this.lamps.forEach((l, i) => { l.intensity = (l.userData.on || 0) * 1.2; T.lc.value[i + 1].set(l.color.r * l.intensity, l.color.g * l.intensity, l.color.b * l.intensity, l.distance); T.lp.value[i + 1].copy(l.position); }); } T.lp.value[0].copy(s.position);
    return () => { L.forEach((l, i) => { l.intensity = was[i]; }); for (const [v, o] of c) v.copy(o); T.lc.value.forEach((v, i) => v.copy(lc[i])); this.scene.fog.color.copy(fog); };
  }
  setTree() { this.view = null; }
  dirtyShadow() { if (this.dirty > 0) { this.dirty--; return true; } return false; }
  // 踩出来的小路和墙根的暗影，画在一张图上
  paths() {
    const c = this.pc.getContext('2d'), [bx, bz, bw, bh] = this.box, K = 512 / bw, P = (x, z) => [(x - bx) * K, (z - bz) * K], r = rng(4); c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.fillRect(0, 0, 512, 512); c.globalCompositeOperation = 'lighter';
    const dot = (x, z, R, col, a) => { const [u, v] = P(x, z), g = c.createRadialGradient(u, v, 0, u, v, R * K); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(u - R * K, v - R * K, R * 2 * K, R * 2 * K); };
    const way = (a, b, w = .34) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, L / .13), s = (r() - .5) * .28 * L; for (let i = 0; i <= n; i++) { const t = i / n, m = Math.sin(t * PI) * s; dot(a[0] + (b[0] - a[0]) * t - (b[1] - a[1]) / L * m + (r() - .5) * .1, a[1] + (b[1] - a[1]) * t + (b[0] - a[0]) / L * m + (r() - .5) * .1, w * (.7 + r() * .5), '255,0,0', .20); } };
    const hub = [-.6, .9], door = (m, d = 1.0) => { const R = KIND[m.kind].r * d; return [m.x + Math.sin(m.ry) * R, m.z + Math.cos(m.ry) * R]; }, nodes = [hub];
    const all = Object.values(this.items).sort((a, b) => Math.hypot(a.x - hub[0], a.z - hub[1]) - Math.hypot(b.x - hub[0], b.z - hub[1]));
    for (const m of all) { const R = KIND[m.kind].r; if (m.kind !== 'trap') { dot(m.x, m.z, R * 1.25, '0,255,0', .7); dot(m.x + .2, m.z - .15, R * 1.1, '0,255,0', .5); } const d = door(m, m.kind === 'trap' ? 1 : 1.05); if (m.kind === 'trap' && nodes.length > 40) continue; const near = nodes.reduce((q, n) => (Math.hypot(n[0] - d[0], n[1] - d[1]) < Math.hypot(q[0] - d[0], q[1] - d[1]) ? n : q)); if (near !== d && Math.hypot(near[0] - d[0], near[1] - d[1]) > .1) way(near, d, m.kind === 'trap' ? .16 : .32); if (m.kind !== 'trap') { dot(...d, .7, '255,0,0', .55); nodes.push(d); } }
    way(hub, [-.2, 3.4], .34); way(hub, [4.6, -.2], .2); this.pt.needsUpdate = true;
  }
  // 镜头动了才重排：看不见的不画，近的先画
  pick(cam) {
    const k = [...this.cam, this.panX || 0, cam.aspect].map((v) => v.toFixed(1)).join(); if (k === this.view) return; const fresh = this.view === null; this.view = k; const g = this.trees.mesh.geometry, list = [], v = new V(), e = cam.projectionMatrix.elements;
    for (const q of this.spots) { if (q.k <= 0) continue; v.set(q.x, 1, q.z).applyMatrix4(cam.matrixWorldInverse); if (v.z > 1) continue; const w = Math.max(.4, -v.z), R = 1.9 * q.s; if (Math.abs(v.x) - R > w / e[0] * 1.08) continue; list.push([w, q]); }
    list.sort((a, b) => a[0] - b[0]); list.forEach(([, q], i) => this.trees.set(g, i, q, this.h(q.x, q.z) - .02)); g.instanceCount = list.length; g.attributes.iP.needsUpdate = g.attributes.iT.needsUpdate = true;
    if (fresh) { const s = this.shade.geometry; let n = 0; for (const q of this.spots) if (q.k > 0 && Math.abs(q.x) < 20 && q.z > -24) this.trees.set(s, n++, q, this.h(q.x, q.z)); s.instanceCount = n; s.attributes.iP.needsUpdate = s.attributes.iT.needsUpdate = true; this.dirty = 2; }
  }
  model(name) { return this.models[name] ||= loadActor(name).catch(() => loadActor('hut0')).then((f) => { const cap = /^(hut|trap)/.test(name) ? 12 : 1, parts = []; f.scene.traverse((m) => { if (!m.isMesh) return; const glow = m.name.startsWith('glow'), q = new THREE.InstancedMesh(flat(m), glow ? this.glows[name === 'cabin' ? 0 : 1] : m.material, cap); q.count = 0; q.castShadow = q.receiveShadow = !glow; q.frustumCulled = false; this.scene.add(q); parts.push(q); }); return parts; }); }
  place(id, kind, pos, v = 0, grow = false) {
    const K = KIND[kind], art = Array.isArray(K.art) ? K.art[v % K.art.length] : K.art, smoke = K.smoke && (Array.isArray(K.smoke[0]) ? K.smoke[v % K.smoke.length] : K.smoke), [x, z, ry = 0] = pos, it = this.items[id] = { id, kind, art, x, z, y: this.h(x, z) - .02, ry, s: grow ? .02 : 1, t: 0, i: this.used[art] = (this.used[art] ?? -1) + 1, position: null }; it.position = new V(x, it.y, z);
    this.taken.forEach((q, i) => { if (Math.abs(q[0] - x) < .01 && Math.abs(q[1] - z) < .01) for (const t of this.spots) if (t.lot === i) { t.k = 0; this.setTree(); } });
    if (smoke) { const d = K.dense ? 1.4 : .9, i = it.puff = this.smoke.count++, o = this.o; o.position.set(...smoke).applyAxisAngle(new V(0, 1, 0), ry).add(it.position); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); this.smoke.setMatrixAt(i, o.matrix); this.smoke.instanceMatrix.needsUpdate = true; this.smoke.geometry.attributes.S.setXYZW(i, K.dense || .7, x * 3.1 + z, 1.5 * d, 2.6 * d); this.smoke.geometry.attributes.S.needsUpdate = true; }
    this.model(art).then((parts) => { it.parts = parts; this.write(it); if (grow) this.pops.push(it); }); return it;
  }
  // 烧掉的屋子、毁掉的陷阱：收起来，重建时放回原处
  drop(id) { const it = this.items[id]; delete this.items[id]; this.gone[id] = it; this.pops = this.pops.filter((p) => p !== it); it.s = 0; if (it.parts) this.write(it); this.fume(it, 0); }
  back(id, animate) { const it = this.gone[id]; delete this.gone[id]; this.items[id] = it; it.t = 0; it.s = animate ? .02 : 1; if (it.parts) this.write(it); if (animate) this.pops.push(it); this.fume(it, KIND[it.kind].dense || .7); }
  fume(it, k) { if (it.puff === undefined) return; const S = this.smoke.geometry.attributes.S; S.setX(it.puff, k); S.needsUpdate = true; }
  write(it) { const o = this.o; o.position.copy(it.position); o.rotation.set(0, it.ry, 0); it.s ? o.scale.set(1, it.s, 1) : o.scale.setScalar(0); o.updateMatrix(); for (const p of it.parts) { p.setMatrixAt(it.i, o.matrix); p.count = Math.max(p.count, it.i + 1); p.instanceMatrix.needsUpdate = true; } this.dirty = 3; }
  sync(g, animate, live = animate) { // 状态 → 画面；live：玩家正看着村子
    this.stock.set(g.stores, animate);
    const b = g.buildings, add = (kind, pos, id, v) => { if (!this.items[id]) { this.changed = true; this.gone[id] ? this.back(id, animate) : this.place(id, kind, pos, v, animate); } }; for (const id of Object.keys(this.items)) { const m = /^(hut|trap)(\d+)$/.exec(id); if (m && +m[2] >= (b[m[1]] || 0)) { this.drop(id); this.changed = true; } }
    for (const k in LOT) if (k !== 'cabin' && b[k]) add(k, LOT[k], k); for (let i = 0; i < Math.min(b.hut || 0, HUTS.length); i++) add('hut', [...HUTS[i], (1.2 - HUTS[i][0]) * .06 + ((i * 7) % 5 - 2) * .09], 'hut' + i, i); for (let i = 0; i < Math.min(b.trap || 0, TRAPS.length); i++) add('trap', [...TRAPS[i], i * 1.7], 'trap' + i);
    const W = g.workers, mine = (W['iron miner'] || 0) + (W['coal miner'] || 0) + (W['sulphur miner'] || 0); if (mine) add('oreyard', LOT.oreyard, 'oreyard'); if (this.changed) { this.changed = false; this.paths(); }
    const huts = b.hut || 0, big = Object.keys(b).filter((k) => LOT[k] && k !== 'cart').length, s = Math.min(1, (huts + big) / 14); this.huts = huts; this.big = big; this.pop = g.pop;
    this.camT = huts + big ? [.4 + s * .9, 2.2 + s * 2.3, 7.2 + s * 3.6, .3 + s * .7, .7, -2.6 - s * 1.6] : [.3, 1.9, 7.2, -.1, .85, -2]; if (!animate) this.cam = [...this.camT];
    const lit = Object.keys(this.items).filter((k) => !/^(cabin|trap|cart|oreyard)/.test(k)).slice(-4); this.lamps.forEach((l, i) => { const m = this.items[lit[i]]; l.userData.on = m ? 1 : 0; if (m) l.position.set(.1, .5, KIND[m.kind].r + .25).applyAxisAngle(new V(0, 1, 0), m.ry).add(m.position); });
    // 每个岗位几个人，画面上就几个人；没派活的都去打柴
    const want = {}; let used = 0; for (const j in JOBS) if (j !== 'gatherer') { want[j] = W[j] || 0; used += want[j]; } want.gatherer = Math.max(0, g.pop - used); const free = [];
    for (const [id, w] of this.walk) if (w.job !== 'bye' && w.n >= (want[w.job] || 0)) { free.push(w); this.walk.delete(id); w.off = true; }
    let total = 0, late = 0; for (const j in want) for (let n = 0; n < want[j] && total < 80; n++, total++) {
      const id = j + n; if (this.walk.has(id)) continue; const art = JOBS[j][n % JOBS[j].length], k = free.findIndex((f) => f.art === art), same = k >= 0 ? free.splice(k, 1)[0] : null, w = { id, job: j, n, art, x: same ? same.x : 0, z: same ? same.z : 0, a: same ? same.a : 0, wait: Math.random() * (live ? .5 : 6), v: .44 + Math.random() * .12, i: Math.random() * 9 | 0, s: PEOPLE * (.95 + ((n * 37) % 11) * .01), new: !live && !same }; this.walk.set(id, w);
      if (!live || same) continue;
      if (free.length) { const f = free.shift(), [front, inside] = this.doorOf(f); this.bye(f); Object.assign(w, { x: inside[0], z: inside[1], hold: 2 + Math.random() * 2, legs: [front] }); } // 换活：原来那个人进屋，换好行头的人出来
      else { const side = Math.random() < .5 ? -1 : 1, out = [side * (8.4 + Math.random() * .8), .3 + Math.random() * 1.6]; Object.assign(w, { x: out[0], z: out[1], hold: late++ * .8 + Math.random() * .5 }); } // 新来的：从村外走进来
    }
    if (live) for (const f of free) this.bye(f); this.live = live;
    this.seat();
  }
  // 最近的一扇门：门口、门里
  doorOf(w) { let best; for (const k in this.items) { if (!/^(cabin|hut|lodge)/.test(k)) continue; const m = this.items[k], d = Math.hypot(m.x - w.x, m.z - w.z); if (!best || d < best[0]) best = [d, m]; } const m = best[1], R = KIND[m.kind].r, at = (k) => [m.x + Math.sin(m.ry) * R * k, m.z + Math.cos(m.ry) * R * k]; return [at(1.08), at(.35)]; }
  bye(w) { const [front, inside] = this.doorOf(w), id = 'bye' + (this.byes = (this.byes || 0) + 1); this.walk.set(id, Object.assign(w, { id, job: 'bye', n: -1, new: false, hold: 0, on: false, wait: 0, legs: [front, inside], v: .56 })); }
  // 先备好最常见的几种人，第一批村民来的时候不用等
  async ready(arts) { for (const art of new Set([...[...this.walk.values()].map((w) => w.art), ...arts])) await (this.gangs?.[art] || this.gang(art)); }
  gang(art) { this.crowds[art] = 1; return (this.gangs ||= {})[art] = Promise.all([loadActor(art).catch(() => loadActor('wood')), props()]).then(async ([f, P]) => { await bakeSoft(f); const c = this.crowds[art] = new Crowd(f, 80, this.scene); this.arm(c, art, P); this.shareOut(); }); }
  // 按长相分到各自的人群里
  seat() {
    for (const w of this.walk.values()) if (!this.crowds[w.art]) this.gang(w.art);
    this.shareOut();
  }
  shareOut() { for (const k in this.crowds) if (this.crowds[k].who) this.crowds[k].who.length = 0; for (const w of this.walk.values()) { const c = this.crowds[w.art]; if (!c.who) continue; if (!w.b || w.c !== c) { w.c = c; w.b = c.spawn(); c.who.pop(); } c.who.push(w.b); } }
  arm(c, art, P) {
    const R = c.grip('r'), hold = (n) => c.prop(n, P[n].geo, P[n].mat, 'hand_r', R), at = (n, bone, off, rot = [0, 0, 0], s = 1) => c.prop(n, P[n].geo, P[n].mat, bone, new M4().compose(new V().setFromMatrixPosition(c.bone(bone)).add(new V(...off)), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new V(s, s, s)));
    const T = { wood: ['axe'], maid: ['axe'], old: ['axe'], hunter: ['spear'], trapper: ['knife'], tanner: ['knife'], smoker: ['meat'], miner: ['pick'], steel: ['hammer', 'bar'], armour: ['hammer'] }[art] || []; T.forEach(hold);
    if (/wood|maid|old/.test(art)) at('bundle', 'spine_03', [0, .02, -.215], [0, PI / 2, .12], .82); if (/hunter|tanner/.test(art)) at('furroll', 'spine_03', [0, -.10, -.20], [.12, 0, 0]); if (/miner|trapper/.test(art)) at('sack', 'spine_03', [.02, -.10, -.21], [.12, 0, .12]);
  }
  // 下一步去哪、干什么
  next(w) {
    const i = w.i++, spot = (id) => { const m = this.items[id], L = WORK[id]; if (!m || !L) return null; const k = (w.n + (i >> 2)) % L.length, ring = Math.floor(w.n / L.length), [x, z, a] = L[k], p = new V(x + ring * .3 * Math.sin(w.n), 0, z + ring * .42).applyAxisAngle(new V(0, 1, 0), m.ry); return { x: p.x + m.x, z: p.z + m.z, a: a + m.ry }; };
    const go = (p, s) => Object.assign(w, { tx: p.x, tz: p.z, fa: p.a, then: s }), R = Math.random;
    const tree = (far) => { let best; for (let n = 0; n < 60; n++) { const s = this.spots[R() * this.spots.length | 0]; if (s.k <= 0 || s.busy > 1 || s.z < (far ? -20 : -13) || s.z > 3) continue; const d = Math.hypot(s.x + 1.5, s.z - .5) * (far ? -.3 : 1) + Math.hypot(s.x - w.x, s.z - w.z) * .5; if (!best || d < best[0]) best = [d, s]; } const s = best ? best[1] : { x: -5, z: -5 }, a = Math.atan2(-1 - s.x, 0 - s.z) + (R() - .5) * 1.4, D = .42; return { x: s.x + Math.sin(a) * D, z: s.z + Math.cos(a) * D, a: a + PI }; };
    switch (w.job) {
      case 'gatherer': if (i % 5 < 3) return go(tree(), { clip: 'chop', sec: 9 + R() * 8, prop: ['axe'], walk: ['axe'] }); return go({ x: -1.15 + (w.n % 7) * .29 + R() * .08, z: .42 + (w.n % 3) * .22 + R() * .06, a: PI + (R() - .5) * .6 }, { clip: 'kneel', sec: 2.5 + R() * 2, prop: [], walk: ['bundle'] });
      case 'hunter': if (i % 2 === 0) return go(tree(true), { clip: 'wait', sec: 6 + R() * 8, prop: ['spear'], walk: ['spear'] }); { const m = this.items.lodge || this.items.cabin, a = m.ry + (w.n % 5 - 2) * .35; return go({ x: m.x + Math.sin(a) * 1.75, z: m.z + Math.cos(a) * 1.75, a: a + PI }, { clip: 'warm', sec: 4 + R() * 5, prop: ['spear'], walk: ['spear', 'furroll'] }); }
      case 'trapper': { const n = Object.keys(this.items).filter((k) => k.startsWith('trap') && k !== 'trading post'); if (n.length && i % 4 !== 3) { const m = this.items[n[(w.n * 3 + i) % n.length]], a = R() * 6.28; return go({ x: m.x + Math.sin(a) * .3, z: m.z + Math.cos(a) * .3, a: a + PI }, { clip: 'kneel', sec: 5 + R() * 4, prop: ['knife'], walk: ['sack'] }); } return go({ x: 1.0 + R(), z: 1.2 + R() * .6 }, { clip: 'warm', sec: 3 + R() * 3, prop: ['sack'], walk: ['sack'] }); }
      case 'tanner': { const p = spot('tannery'); if (p) return go(p, { clip: 'work', sec: 9 + R() * 9, prop: ['knife'], walk: i % 3 ? [] : ['furroll'] }); break; }
      case 'charcutier': { const p = spot('smokehouse'); if (p) return go(p, { clip: i % 3 ? 'work' : 'pick', sec: 8 + R() * 8, prop: ['meat'], walk: ['meat'] }); break; }
      case 'steelworker': { const p = spot('steelworks'); if (p) return go(p, { clip: i % 2 ? 'work' : 'chop', sec: 8 + R() * 7, prop: [i % 2 ? 'bar' : 'hammer'], walk: ['bar'] }); break; }
      case 'armourer': { const p = spot('armoury'); if (p) return go(p, { clip: i % 2 ? 'work' : 'chop', sec: 8 + R() * 7, prop: ['hammer'], walk: ['hammer'] }); break; }
      default: { if (i % 4 === 3) return go({ x: this.items.oreyard.x + 2.4 + R() * .4, z: this.items.oreyard.z + 1.6 + R() * .5 }, { clip: 'idle', sec: 1.5 + R(), prop: ['sack'], walk: ['sack'] }); const p = spot('oreyard'); if (p) return go(p, { clip: 'chop', sec: 9 + R() * 8, prop: ['pick'], walk: ['pick'] }); }
    }
    return go({ x: R() * 2, z: 1 + R() }, { clip: 'talk', sec: 5, prop: [], walk: [] });
  }
  people(dt, cam) {
    const o = this.o, L = [...this.walk.values()], I = [], S = this.shadeF.instanceMatrix.array; let n = 0, left = false; for (const k in this.items) { const m = this.items[k]; I.push([m.x, m.z, KIND[m.kind].r]); }
    for (const w of L) {
      if (w.new) { w.new = false; this.next(w); w.x = w.tx; w.z = w.tz; w.a = w.fa ?? 0; w.on = false; w.wait = w.then.sec * Math.random(); w.clip = w.then.clip; w.prop = w.then.prop; } // 本来就在村里的：一开始就在各自的活上
      if (!w.b) continue; // 模样还没载好，先不出场
      if (w.hold > 0) { w.hold -= dt; w.clip = 'idle'; w.prop = []; }
      else if (w.legs) { const [tx, tz] = w.legs[0], dx = tx - w.x, dz = tz - w.z, d = Math.hypot(dx, dz), st = Math.min(d, w.v * dt), a = Math.atan2(dx, dz); w.clip = 'walk'; w.prop = []; w.fa = undefined; if (d < .05) { w.legs.shift(); if (!w.legs.length) { w.legs = null; if (w.job === 'bye') { this.walk.delete(w.id); left = true; continue; } w.wait = 0; this.next(w); w.on = true; } } else { w.x += dx / d * st; w.z += dz / d * st; w.a += Math.atan2(Math.sin(a - w.a), Math.cos(a - w.a)) * Math.min(1, dt * 5); } }
      else if (w.wait > 0) { w.wait -= dt; if (w.wait <= 0) { this.next(w); w.on = true; } }
      else if (w.on) { const dx = w.tx - w.x, dz = w.tz - w.z, d = Math.hypot(dx, dz);
        if (d < .06) { w.on = false; w.wait = w.then.sec; w.clip = w.then.clip; w.prop = w.then.prop; }
        else { w.clip = 'walk'; w.prop = w.then.walk; let ax = dx / d, az = dz / d; for (const [mx, mz, R] of I) { const ex = w.x - mx, ez = w.z - mz; if (ex > R || ex < -R || ez > R || ez < -R) continue; const q = Math.hypot(ex, ez); if (q < R && Math.hypot(w.tx - mx, w.tz - mz) > q * .6) { const f = (R - q) / R * 4, sd = Math.sign(ex * dz - ez * dx) || 1; ax += ex / q * f + ez / q * -sd * f * .7; az += ez / q * f + ex / q * sd * f * .7; } }
          for (const k in this.stock.p) { const m = this.stock.spots[k], R = k === 'wood' ? .85 : .5, ex = w.x - m[0], ez = w.z - m[1], q = Math.hypot(ex, ez) || .01; if (q < R && Math.hypot(w.tx - m[0], w.tz - m[1]) > q * .6) { const f = (R - q) / R * 4, sd = Math.sign(ex * dz - ez * dx) || 1; ax += ex / q * f + ez / q * -sd * f * .7; az += ez / q * f + ex / q * sd * f * .7; } }
          for (const p of L) if (p !== w) { const ex = w.x - p.x, ez = w.z - p.z, q = ex * ex + ez * ez; if (q < .12 && q > 1e-6) { const s = Math.sqrt(q), f = (.346 - s) * 5; ax += ex / s * f - ez / s * f * .6; az += ez / s * f + ex / s * f * .6; } }
          const l = Math.hypot(ax, az) || 1, st = Math.min(d, w.v * dt); w.x += ax / l * st; w.z += az / l * st; const a = Math.atan2(ax, az); w.a += Math.atan2(Math.sin(a - w.a), Math.cos(a - w.a)) * Math.min(1, dt * 5); } }
      if (!w.on && w.fa !== undefined) w.a += Math.atan2(Math.sin(w.fa - w.a), Math.cos(w.fa - w.a)) * Math.min(1, dt * 5);
      const y = this.h(w.x, w.z); if (w.b) { const b = w.b; b.x = w.x; b.y = y; b.z = w.z; b.a = w.a; b.s = w.s; b.prop = w.prop; w.c.play(w.b, w.clip || 'idle', w.clip === 'walk' ? w.v / .50 : 1); }
      if (n < 80) { const j = n++ * 16; S.fill(0, j, j + 16); S[j] = S[j + 5] = S[j + 10] = S[j + 15] = 1; S[j + 12] = w.x; S[j + 13] = y + .02; S[j + 14] = w.z; } }
    if (left) this.shareOut(); this.shadeF.count = Math.min(n, 80); this.shadeF.instanceMatrix.needsUpdate = true; for (const k in this.crowds) this.crowds[k].update?.(dt, this.eye || o.position);
  }
  step(dt, t, firePow) {
    this.home.value = .10 + 1.25 * Math.min(1, Math.pow(firePow, .6)) * (1 + .10 * Math.sin(t * 9.1) * Math.sin(t * 3.7)); this.spill.intensity = 2.4 * (this.home.value - .08); this.vil.value = .85 + .06 * Math.sin(t * 5.7); this.lamps.forEach((l, i) => { l.intensity += ((l.userData.on || 0) * 1.2 * (1 + .1 * Math.sin(t * 7 + i * 2)) - l.intensity) * Math.min(1, dt * 2); });
    [this.spill, ...this.lamps].forEach((l, i) => { this.TU.lp.value[i].copy(l.position); this.TU.lc.value[i].set(l.color.r * l.intensity, l.color.g * l.intensity, l.color.b * l.intensity, l.distance); });
    this.sway(dt); this.cam = this.cam.map((v, i) => v + (this.camT[i] - v) * (1 - Math.exp(-dt * .8)));
    this.pops = this.pops.filter((p) => { p.t = Math.min(1, p.t + dt / .9); p.s = .02 + .98 * (1 - Math.pow(1 - p.t, 3)); this.write(p); return p.t < 1; }); this.stock.step(dt); if (this.stock.moved) { this.stock.moved = false; this.dirty = 2; } this.people(dt);
  }
  // 窄屏装不下整个村子：镜头从一头慢慢转到另一头，停一停再转回来；手指拖过以后歇几秒再接着转
  sway(dt) { const P = this.pan ||= { v: -.25, dir: 1, rest: 1.5 }; if (P.held) return; if (P.rest > 0) { P.rest -= dt; return; } P.v += P.dir * dt / 13; if (Math.abs(P.v) >= 1) { P.v = Math.sign(P.v); P.dir = -P.dir; P.rest = 2.5; } }
  drag(dx) { const P = this.pan; if (!P) return; P.v = Math.max(-1, Math.min(1, P.v - dx * 2.2)); if (dx) P.dir = -Math.sign(dx); }
  camera(cam, t) { let [x, y, z, a, b, c] = this.cam; const k = cam.aspect < 1 ? 1 + (1 - cam.aspect) * .5 : 1, need = Math.max(0, Math.min(1, (1.45 - cam.aspect) / .75)), full = this.huts + this.big ? Math.min(1, (this.huts + this.big) / 12) : 0;
    if (need > 0 && this.pan) { const e = (Math.sin(this.pan.v * PI / 2) + 1) / 2, L = -4.2 - full * .6, R = 3.4 + full * 3.4, to = a + (L + (R - L) * e - a) * need; x += (to - a) * .45; a = to; } this.panX = a; cam.position.set(x + Math.sin(t * .09) * .12, y * (k > 1 ? 1.1 : 1) + Math.sin(t * .13) * .04, z * k); cam.lookAt(a, b, c); cam.updateMatrixWorld(); this.eye = cam.position; this.pick(cam); this.snow.material.uniforms.eye.value.copy(cam.position); }
  anchor(id, out) { if (id === 'forest') return this.huts || this.big ? out.set(-1.2, 3.5, -9) : out.set(2.4, 1.5, -4); if (id === 'traps') { const m = this.items.trap0; return m ? out.copy(m.position).setY(m.position.y + .65) : null; } if (id === 'folk') { const m = this.items.hut0; return m ? out.copy(m.position).setY(m.position.y + 1.75) : null; } return null; }
}
// 建造卡片上的小图：预先拍好的
export function thumbnails() { const has = new Set(['trap', 'cart', 'hut', 'lodge', 'trading post', 'tannery', 'smokehouse', 'workshop', 'steelworks', 'armoury']); return (k) => (has.has(k) ? `./art/t-${k.replace(' ', '')}.webp` : null); }
