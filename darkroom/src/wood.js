import * as THREE from 'three';
import { NOISE, TILE } from './glsl.js';
import { Pass } from './pass.js';

export const SEG = 8, SLOTS = 72;

// ---------- 贴图：开机时在显卡上烘一次 ----------
const bakeHead = `uniform float mode; ${NOISE}${TILE}`;
const heights = /* glsl */`
float hBark(vec2 u){ vec2 w=vec2(pfbm(u,vec2(6.,5.),4)-.5,pfbm(u+.37,vec2(5.,6.),4)-.5);
  vec2 a=pvor(u+w*vec2(.07,.30),vec2(13.,3.)), b=pvor(u+.31+w*vec2(.06,.2),vec2(29.,8.));
  float h=smoothstep(.0,.42,a.x)*(.62+.22*a.y); h*=.72+.28*smoothstep(0.,.3,b.x);
  return h+.20*pfbm(u,vec2(40.,14.),4)+.10*pfbm(u,vec2(16.,90.),3)-.06; }
float hWood(vec2 u){ float w=pfbm(u,vec2(3.,2.),3);
  return .45*pfbm(u+vec2(w*.05,0.),vec2(46.,2.),4)+.35*pfbm(u+vec2(w*.05,0.),vec2(120.,5.),3)+.2*pfbm(u,vec2(9.,3.),3); }
vec3 hChar(vec2 u){ vec2 w=vec2(pfbm(u,vec2(7.,7.),3)-.5,pfbm(u+.5,vec2(7.,7.),3)-.5);
  vec2 a=pvor(u+w*.05,vec2(9.,13.)), b=pvor(u+w*.07+.2,vec2(24.,30.));
  float c=smoothstep(0.,.26,a.x),d=smoothstep(0.,.25,b.x);
  return vec3(c*(.70+.30*a.y)*(.82+.18*d)+.10*pfbm(u,vec2(50.,40.),3),1.-smoothstep(.02,.20,a.x),1.-smoothstep(.0,.16,b.x)); }
float hDirt(vec2 u){ vec2 a=pvor(u,vec2(26.)),b=pvor(u+.4,vec2(70.));
  float g=smoothstep(.62,.8,a.y)*smoothstep(0.,.5,a.x); 
  return .62*pfbm(u,vec2(9.),7)+.20*g*step(.86,a.y)+.10*smoothstep(.1,.6,b.x)*step(.72,b.y)+.20*pfbm(u,vec2(90.),3); }
float H(vec2 u){ return mode<.5?hBark(u):mode<1.5?hWood(u):mode<2.5?hChar(u).x:hDirt(u); }
`;
const bakeA = bakeHead + heights + /* glsl */`void main(){ float h=H(uv); vec3 c;
  if(mode<.5){ float n=pfbm(uv,vec2(8.,6.),5); c=mix(vec3(.030,.017,.010),mix(vec3(.17,.105,.066),vec3(.27,.215,.165),smoothstep(.4,.72,n)),smoothstep(.12,.95,h)); }
  else if(mode<1.5){ float n=pfbm(uv,vec2(5.,2.),4); c=mix(vec3(.36,.19,.085),vec3(.70,.47,.265),smoothstep(.28,.66,h)); c*=.78+.44*n; }
  else if(mode<2.5){ vec3 k=hChar(uv); c=vec3(k.y,k.z,pfbm(uv,vec2(12.,12.),4)); o=vec4(c,h); return; }
  else { float n=pfbm(uv,vec2(5.),5); c=mix(vec3(.055,.038,.026),vec3(.155,.115,.082),smoothstep(.2,.85,h))*(.65+.7*n); }
  o=vec4(c,h); }`;
const bakeN = bakeHead + heights + /* glsl */`uniform vec2 str; void main(){ float e=1./1024.; 
  float dx=H(uv+vec2(e,0.))-H(uv-vec2(e,0.)),dy=H(uv+vec2(0.,e))-H(uv-vec2(0.,e));
  o=vec4(normalize(vec3(-dx*str.x,-dy*str.y,1.))*.5+.5,1.); }`;

export function bakeTextures(r, old) { // old：显存被回收以后，往原来那几张里重画
  const A = new Pass(bakeA, { mode: 0 }), N = new Pass(bakeN, { mode: 0, str: new THREE.Vector2() });
  const mk = (srgb) => {
    const t = new THREE.WebGLRenderTarget(1024, 1024, {
      type: srgb ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping,
    });
    t.texture.anisotropy = 8; return t;
  };
  const strength = [[26, 12], [16, 3], [15, 15], [13, 13]], out = {};
  ['bark', 'wood', 'char', 'dirt'].forEach((name, i) => {
    const [a, n] = old ? old.rt[i] : [mk(true), mk(false)]; (out.rt ||= []).push([a, n]);
    A.run(r, a, { mode: i }); N.run(r, n, { mode: i, str: new THREE.Vector2(...strength[i]) });
    out[name] = a.texture; out[name + 'N'] = n.texture;
  });
  r.setRenderTarget(null);
  return out;
}

// ---------- 木头外形 ----------
export function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function section(R, split, rand, N) {
  // 返回若干条带，每条是一串截面点；劈柴 = 一段树皮弧 + 两个劈开面
  const wob = [rand() * 6, rand() * 6, rand() * 6];
  const rad = (a) => R * (1 + .07 * Math.sin(a * 2 + wob[0]) + .045 * Math.sin(a * 3 + wob[1]) + .025 * Math.sin(a * 7 + wob[2]));
  if (!split) {
    const n = N || 26, p = [];
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; p.push([Math.cos(a) * rad(a), Math.sin(a) * rad(a)]); }
    return [{ kind: 0, p, closed: true }];
  }
  const span = 1.5 + rand() * 1.5, B = R * 1.42, a0 = -span / 2, n = 14, arc = [];
  for (let i = 0; i <= n; i++) { const a = a0 + span * i / n; arc.push([Math.cos(a) * B * rad(a) / R, Math.sin(a) * B * rad(a) / R]); }
  const tip = [B * (.02 + rand() * .1), B * (rand() - .5) * .16];
  const face = (a, b, bow) => { const q = []; for (let i = 0; i <= 7; i++) { const t = i / 7, k = Math.sin(t * Math.PI) * bow; q.push([a[0] + (b[0] - a[0]) * t + k * (b[1] - a[1]), a[1] + (b[1] - a[1]) * t - k * (b[0] - a[0])]); } return q; };
  const s = [{ kind: 0, p: arc }, { kind: 1, p: face(arc[n], tip, (rand() - .5) * .1) }, { kind: 1, p: face(tip, arc[0], (rand() - .5) * .1) }];
  let cx = 0, cy = 0, c = 0; for (const t of s) for (const q of t.p) { cx += q[0]; cy += q[1]; c++; }
  for (const t of s) t.p = t.p.map((q) => [q[0] - cx / c, q[1] - cy / c]);
  return s;
}

export function logGeometry(len, R, split, seed, slot, rings = 22, sides = 0) {
  const rand = rng(seed), strips = section(R, split, rand, sides);
  const pos = [], uv = [], info = [], idx = [];
  const bend = [(rand() - .5) * .07 * len, (rand() - .5) * .07 * len], ph = [rand() * 9, rand() * 9, rand() * 9], uo = rand(), vo = rand();
  const place = (q, t) => {
    const x = (t - .5) * len, b = 1 - Math.pow(2 * t - 1, 2);
    const a = Math.atan2(q[1], q[0]);
    const k = 1 + .045 * Math.sin(t * 9 + ph[0] + a) + .035 * Math.sin(t * 17 + ph[1] - 2 * a) + .02 * Math.sin(t * 31 + ph[2] + 3 * a);
    return [x, q[0] * k + bend[0] * b, q[1] * k + bend[1] * b];
  };
  for (const s of strips) {
    const base = pos.length / 3, n = s.p.length; let acc = 0;
    for (let j = 0; j < n; j++) {
      if (j) acc += Math.hypot(s.p[j][0] - s.p[j - 1][0], s.p[j][1] - s.p[j - 1][1]);
      for (let i = 0; i <= rings; i++) {
        const t = i / rings; pos.push(...place(s.p[j], t));
        uv.push(uo + acc / .56, vo + t * len / .56); info.push(s.kind, t, slot);
      }
    }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < rings; i++) {
      const a = base + j * (rings + 1) + i, b = a + rings + 1; idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    s.base = base;
  }
  const flat = strips.flatMap((s) => s.p), hull = [];
  for (const e of [0, 1]) {
    const c = pos.length / 3, jag = rand() * 6; pos.push(...place([0, 0], e)); uv.push(0, 0); info.push(2, e, slot);
    flat.forEach((q, i) => {
      const p = place(q, e); p[0] += (e ? 1 : -1) * R * .07 * Math.sin(i * 1.3 + jag); pos.push(...p); uv.push(q[0] / R, q[1] / R); info.push(2, e, slot);
    });
    for (let i = 0; i < flat.length - 1; i++) e ? idx.push(c, c + 1 + i, c + 2 + i) : idx.push(c, c + 2 + i, c + 1 + i);
  }
  for (const t of [0, .5, 1]) for (let i = 0; i < flat.length; i += 3) hull.push(place(flat[i], t));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('info', new THREE.Float32BufferAttribute(info, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const N = g.attributes.normal;
  for (const s of strips) if (s.closed) for (let i = 0; i <= rings; i++) {
    const a = s.base + i, b = s.base + (s.p.length - 1) * (rings + 1) + i;
    const v = new THREE.Vector3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize();
    N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z);
  }
  return { geometry: g, hull };
}

// ---------- 材质 ----------
const vHead = /* glsl */`
attribute vec3 info; uniform highp sampler2D heatTex,poseTex; varying vec3 vInfo; varying vec2 vU; varying vec3 vObj;
vec4 seg(float t,float slot){ float x=clamp(t*${SEG}.-.5,0.,${SEG - 1}.); int i=int(floor(x)); int j=min(i+1,${SEG - 1});
  return mix(texelFetch(heatTex,ivec2(i,int(slot+.5)),0),texelFetch(heatTex,ivec2(j,int(slot+.5)),0),fract(x)); }
float shrink(float t,float slot){ return mix(.30,1.,pow(clamp(seg(t,slot).g,0.,1.),.6)); }
mat4 pose(float slot){ int y=int(slot+.5); return transpose(mat4(texelFetch(poseTex,ivec2(0,y),0),texelFetch(poseTex,ivec2(1,y),0),texelFetch(poseTex,ivec2(2,y),0),vec4(0.,0.,0.,1.))); }`; // 每根柴的位置也放在贴图里，几十根柴一次画完
const vBody = /* glsl */`vec3 transformed=vec3(position); transformed.yz*=shrink(info.y,info.z); transformed=(pose(info.z)*vec4(transformed,1.)).xyz; vInfo=info; vU=uv; vObj=position;`;
const vNorm = '#include <beginnormal_vertex>\nobjectNormal=mat3(pose(info.z))*objectNormal;';
const fHead = /* glsl */`
uniform highp sampler2D heatTex; uniform sampler2D tBark,tWood,tChar,tBarkN,tWoodN,tCharN; uniform float time; varying vec3 vInfo; varying vec2 vU; varying vec3 vObj; ${NOISE}
vec4 seg(float t,float slot){ float x=clamp(t*${SEG}.-.5,0.,${SEG - 1}.); int i=int(floor(x)); int j=min(i+1,${SEG - 1});
  return mix(texelFetch(heatTex,ivec2(i,int(slot+.5)),0),texelFetch(heatTex,ivec2(j,int(slot+.5)),0),fract(x)); }
vec4 gH; float gChar; vec3 gK; vec2 gU,gC;`;

// 从来不烧的木头（墙、门、凳子）：看起来和 woodMaterial 里没烧过的一样，省掉炭和火星的计算
export function plainWood(tex) {
  const m = new THREE.MeshStandardMaterial({ roughness: .92, metalness: 0 }); m.customProgramCacheKey = () => 'plainwood';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tBark: { value: tex.bark }, tWood: { value: tex.wood }, tBarkN: { value: tex.barkN }, tWoodN: { value: tex.woodN } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 info; varying vec3 vInfo,vObj; varying vec2 vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvInfo=info; vU=uv; vObj=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vInfo,vObj; varying vec2 vU; uniform sampler2D tBark,tWood,tBarkN,tWoodN; ${NOISE}\nvec2 gU;`)
      .replace('#include <map_fragment>', /* glsl */`
        float isEnd=step(1.5,vInfo.x); gU=mix(vU,vObj.yz*2.2,isEnd); vec3 tb=texture2D(tBark,gU).rgb,tw=texture2D(tWood,isEnd>.5?vec2(length(vU)*.55+.03*vn(vU*3.),.3+.02*vn(vU*5.)):gU).rgb; vec3 c=mix(tb,tw,step(.5,vInfo.x));
        if(isEnd>.5){ float rr=length(vU); c*=.62+.5*vn(vU*9.); c*=.8+.25*sin(rr*42.+2.*vn(vU*4.)); c=mix(c,c*.35,smoothstep(.86,.95,rr)); } diffuseColor.rgb=c;`)
      .replace('#include <normal_fragment_maps>', /* glsl */`
        { vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition); vec2 s0=dFdx(gU),s1=dFdy(gU); vec3 q1p=cross(q1,normal),q0p=cross(normal,q0); vec3 T=q1p*s0.x+q0p*s1.x,B=q1p*s0.y+q0p*s1.y;
          float dd=max(dot(T,T),dot(B,B)); float k=dd==0.?0.:faceDirection*inversesqrt(dd); vec3 nb=texture2D(tBarkN,gU).xyz*2.-1.,nw=texture2D(tWoodN,gU).xyz*2.-1.,n=vInfo.x<.5?nb:nw; normal=normalize(T*k*n.x+B*k*n.y+normal*max(n.z,.2)); }`);
  };
  return m;
}
export function woodMaterial(tex, heatTex, time, snow = false) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { heatTex: { value: heatTex }, poseTex: { value: heatTex.pose }, time,
      tBark: { value: tex.bark }, tWood: { value: tex.wood }, tChar: { value: tex.char },
      tBarkN: { value: tex.barkN }, tWoodN: { value: tex.woodN }, tCharN: { value: tex.charN } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + vHead).replace('#include <beginnormal_vertex>', vNorm).replace('#include <begin_vertex>', vBody);
    if (snow) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWs;').replace(vBody, vBody + ' vWs=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + (snow ? 'varying vec3 vWs;' : '') + fHead)
      .replace('#include <map_fragment>', /* glsl */`
        gH=seg(vInfo.y,vInfo.z); float isEnd=step(1.5,vInfo.x), isFace=step(.5,vInfo.x)*(1.-isEnd);
        gU=mix(vU,vObj.yz*2.2,isEnd);
        vec4 tb=texture2D(tBark,gU), tw=texture2D(tWood,isEnd>.5?vec2(length(vU)*.55+.03*vn(vU*3.),.3+.02*vn(vU*5.)):gU);
        vec3 c=mix(tb.rgb,tw.rgb,step(.5,vInfo.x));
        if(isEnd>.5){ float rr=length(vU); c*=.62+.5*vn(vU*9.); c*=.8+.25*sin(rr*42.+2.*vn(vU*4.)); c=mix(c,c*.35,smoothstep(.86,.95,rr)); }
        gC=gU*2.7+.05*vec2(vn(gU*9.),vn(gU*9.+7.)); gK=texture2D(tChar,gC).rgb; gChar=0.; if(gH.b>0.){ float cn=vn3(vObj*17.)*.6+vn3(vObj*46.)*.4;
        gChar=smoothstep(cn*.75,cn*.75+.28,gH.b);
        c=mix(c,c*vec3(.42,.30,.22),smoothstep(.0,.35,gH.b)*(1.-gChar)*.85); }
        c=mix(c,vec3(.017,.015,.014)*(.6+gK.b),gChar);
        // 烧透以后表面挂白灰
        if(gChar>0.&&gH.g<.52){ float ash=smoothstep(.52,.12,gH.g)*smoothstep(.35,.62,vn3(vObj*23.)*.6+gK.b*.5)*gChar;
        c=mix(c,vec3(.36,.335,.31)*(.6+.6*gK.b),ash*.85); }
        ${snow ? 'diffuseColor.rgb=mix(c,vec3(.62,.68,.78),smoothstep(.35,.75,inverseTransformDirection(normalize(vNormal),viewMatrix).y+.5*vn3(vWs*6.)-.25));' : 'diffuseColor.rgb=c;'}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.92,.78,gChar);')
      .replace('#include <normal_fragment_maps>', /* glsl */`
        { vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition); vec2 s0=dFdx(gU),s1=dFdy(gU);
          vec3 q1p=cross(q1,normal),q0p=cross(normal,q0); vec3 T=q1p*s0.x+q0p*s1.x,B=q1p*s0.y+q0p*s1.y;
          float dd=max(dot(T,T),dot(B,B)); float k=dd==0.?0.:faceDirection*inversesqrt(dd);
          vec3 nb=texture2D(tBarkN,gU).xyz*2.-1.,nw=texture2D(tWoodN,gU).xyz*2.-1.,nc=texture2D(tCharN,gC).xyz*2.-1.;
          vec3 n=mix(vInfo.x<.5?nb:nw,nc,gChar); normal=normalize(T*k*n.x+B*k*n.y+normal*max(n.z,.2)); }`)
      .replace('#include <emissivemap_fragment>', /* glsl */`
        if(gChar>0.&&gH.r>.26){ float h=smoothstep(.26,1.,gH.r); float fl=.55+.9*vn3(vObj*7.+vec3(0.,time*.55,time*.3))*(.7+.6*vn3(vObj*31.+time*.8));
          float crack=gK.r*.95+gK.g*.42, patchy=smoothstep(.45,.95,h*.8+.5*vn3(vObj*13.+3.)-.12);
          vec3 wn=inverseTransformDirection(normal,viewMatrix); float under=smoothstep(.55,-.65,wn.y); float reg=smoothstep(.42,.80,vn3(vObj*6.5+11.)*.62+vn3(vObj*19.)*.22+.20*under+.10*h); float e=(crack*crack*(.012+.85*reg)+patchy*reg*(.06+.30*under))*gChar*fl;
                    vec3 em=mix(vec3(1.,.085,.006),vec3(1.,.30,.05),clamp(h*e*.9,0.,1.));
          totalEmissiveRadiance+=em*e*h*2.3; }`);
  };
  m.customProgramCacheKey = () => 'wood' + snow;
  const dist = new THREE.MeshDistanceMaterial();
  dist.onBeforeCompile = (s) => {
    s.uniforms.heatTex = { value: heatTex }; s.uniforms.poseTex = { value: heatTex.pose };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + vHead).replace('#include <begin_vertex>', vBody);
  };
  return { m, dist };
}

// 把“哪里正在冒可燃气”投影到火焰平面
export function sourceMaterial(heatTex, time) {
  return new THREE.ShaderMaterial({
    uniforms: { heatTex: { value: heatTex }, poseTex: { value: heatTex.pose }, time, z0: { value: 0 }, side: { value: 1 }, eye: { value: new THREE.Vector3() }, area: { value: new THREE.Vector4() } },
    blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    depthTest: false, depthWrite: false, transparent: true,
    vertexShader: vHead + /* glsl */`
      uniform float z0; uniform vec3 eye; uniform vec4 area; varying vec3 vW; varying vec3 vN2;
      void main(){ vec3 p=position; p.yz*=shrink(info.y,info.z); vInfo=info; vU=uv; vObj=position;
        mat4 M=modelMatrix*pose(info.z); vec4 w=M*vec4(p,1.); vW=w.xyz; vN2=mat3(M)*normal;
        float k=eye.z-w.z; vec3 q=eye*k+(w.xyz-eye)*(eye.z-z0);
        gl_Position=vec4((q.x-area.x*k)/area.z,(q.y-area.y*k)/area.w,0.,k); }`,
    fragmentShader: fHead + /* glsl */`
      uniform float side; varying vec3 vW; varying vec3 vN2;
      void main(){ vec4 h=seg(vInfo.y,vInfo.z);
        float w=smoothstep(-.10,.10,vW.z*side);
        float n=vn3(vec3(vW.xy*8.5,time*1.4+vW.z*6.))*.65+vn3(vec3(vW.xy*22.,time*2.6))*.35;
        float jet=smoothstep(.62-.42*h.a,.80-.25*h.a,n);
        float up=.45+.55*smoothstep(-.5,.6,normalize(vN2).y);
        float hot=smoothstep(.30,.55,h.r);
        gl_FragColor=vec4(h.a*jet*up*w,hot*jet*.8*w*step(.02,h.a),(smoothstep(.12,.32,h.r)*(1.-smoothstep(.36,.6,h.r)))*.9*w*h.g,1.); }`,
  });
}
