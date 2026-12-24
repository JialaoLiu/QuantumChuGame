import * as THREE from 'three';
import { NOISE } from './glsl.js';
import { Pass, Pair, target, together } from './pass.js';

// 火所在的竖直平面（米制单位：1 = 半米左右）
export const AREA = { w: 2.8, h: 3.5, y0: -0.12 };
const size = new THREE.Vector2(AREA.w, AREA.h);

const advectV = /* glsl */`
uniform sampler2D V,S,C; uniform vec2 px,size; uniform float dt,t,seed,wind; ${NOISE}
float psi(vec2 p){ p.y*=.62; return vn3(vec3(p*5.,t*1.7+seed))+.5*vn3(vec3(p*12.,t*3.1+seed))+.22*vn3(vec3(p*27.,t*5.+seed)); }
void main(){
  vec2 v=texture(V,uv).xy; vec2 q=uv-dt*v/size; v=texture(V,q).xy;
  vec4 s=texture(S,uv); float T=s.r; vec2 w=(uv-vec2(.5,0.))*size;
  v.y+=dt*(12.5*T-.4*s.b);
  // 涡量约束，保住小卷
  float c=texture(C,uv).r;
  vec2 g=vec2(abs(texture(C,uv+vec2(px.x,0)).r)-abs(texture(C,uv-vec2(px.x,0)).r),
              abs(texture(C,uv+vec2(0,px.y)).r)-abs(texture(C,uv-vec2(0,px.y)).r));
  g/=length(g)+1e-3; v+=dt*.10*c*vec2(g.y,-g.x);
  // 三维湍流在平面上的等效扰动
  float hot=smoothstep(.04,.5,T); vec2 np=w-vec2(0.,t*1.5); float e=.012;
  if(hot>0.){ float p0=psi(np); vec2 cu=vec2(psi(np+vec2(0,e))-p0,-(psi(np+vec2(e,0))-p0))/e; v+=dt*cu*1.7*hot; }
  v.x+=dt*wind*(.25+hot);
  v*=exp(-dt*.55);
  float wy=uv.y*size.y; v*=smoothstep(.0,.1,wy);
  o=vec4(clamp(v,-9.,9.),0.,1.);
}`;
const curl = /* glsl */`uniform sampler2D V; uniform vec2 px,size; void main(){ vec2 h=px*size;
 o=vec4((texture(V,uv+vec2(px.x,0)).y-texture(V,uv-vec2(px.x,0)).y)/(2.*h.x)-(texture(V,uv+vec2(0,px.y)).x-texture(V,uv-vec2(0,px.y)).x)/(2.*h.y),0.,0.,1.); }`;
const diverge = /* glsl */`uniform sampler2D V,S; uniform vec2 px,size; void main(){ vec2 h=px*size;
 float d=(texture(V,uv+vec2(px.x,0)).x-texture(V,uv-vec2(px.x,0)).x)/(2.*h.x)+(texture(V,uv+vec2(0,px.y)).y-texture(V,uv-vec2(0,px.y)).y)/(2.*h.y);
 o=vec4(d-1.1*texture(S,uv).a,0.,0.,1.); }`;
// 一遍等于原来的两遍迭代，换目标的次数减半
const jacobi = /* glsl */`uniform sampler2D P,D; uniform vec2 px,size;
float s(vec2 q){ return (q.x<0.||q.x>1.||q.y>1.)?0.:texture(P,q).r; }
void main(){ float h=px.x*size.x,hh=h*h; vec2 X=vec2(px.x,0.),Y=vec2(0.,px.y);
  float a=4.*s(uv)+s(uv+2.*X)+s(uv-2.*X)+s(uv+2.*Y)+s(uv-2.*Y)+2.*(s(uv+X+Y)+s(uv+X-Y)+s(uv-X+Y)+s(uv-X-Y));
  float d=texture(D,uv+X).r+texture(D,uv-X).r+texture(D,uv+Y).r+texture(D,uv-Y).r;
  o=vec4(((a-hh*d)*.25-hh*texture(D,uv).r)*.25,0.,0.,1.); }`;
const project = /* glsl */`uniform sampler2D V,P; uniform vec2 px,size; void main(){ vec2 h=px*size;
 vec2 g=vec2(texture(P,uv+vec2(px.x,0)).r-texture(P,uv-vec2(px.x,0)).r,texture(P,uv+vec2(0,px.y)).r-texture(P,uv-vec2(0,px.y)).r)/(2.*h);
 o=vec4(texture(V,uv).xy-g,0.,1.); }`;
// r 温度  g 可燃气  b 烟  a 反应强度
const burn = /* glsl */`
uniform sampler2D V,S,Src; uniform vec2 px,size; uniform float dt,t,seed; ${NOISE}
vec4 cubic(vec2 q){ // Catmull-Rom，比线性采样锐
  vec2 r=1./px,p=q*r-.5,f=fract(p),i=floor(p)+.5;
  vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f);
  vec2 w12=w1+w2,o12=w2/w12; vec2 a=(i-1.)*px,b=(i+o12)*px,c=(i+2.)*px;
  vec4 s=texture(S,vec2(b.x,a.y))*w12.x*w0.y+texture(S,vec2(a.x,b.y))*w0.x*w12.y+texture(S,b)*w12.x*w12.y
        +texture(S,vec2(c.x,b.y))*w3.x*w12.y+texture(S,vec2(b.x,c.y))*w12.x*w3.y;
  float w=w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y; return max(s/w,0.); }
void main(){
  vec2 v=texture(V,uv).xy; vec2 m=uv-.5*dt*v/size; v=texture(V,m).xy;
  vec4 src=texture(Src,uv); { vec2 b=uv-dt*v/size,k=px*2.; vec4 n=texture(S,b)+texture(S,b+k)+texture(S,b-k)+texture(S,b+vec2(k.x,-k.y))+texture(S,b+vec2(-k.x,k.y))+src; if(n.r+n.g+n.b<2e-4){ o=vec4(0.); return; } } // 空的地方不用算
  vec4 s=cubic(uv-dt*v/size);
  s.g+=src.r*dt*7.5*(.35+1.3*vn3(vec3((uv*size)*vec2(34.,16.)-vec2(0.,t*5.),t*3.+seed))); s.g=min(s.g,1.15);
  s.r=max(s.r,src.g);
  s.b+=src.b*dt;
  float lit=smoothstep(.12,.3,s.r);
  float b=min(s.g,dt*1.75)*lit;
  s.g-=b; float rate=b/max(dt,1e-4)/1.75;
  s.r+=(1.-s.r)*(1.-exp(-dt*16.*rate))*step(s.r,1.);
  s.r-=dt*(1.-rate)*(.9+1.6*s.r+3.6*s.r*s.r);
  s.r=max(s.r,0.);
  s.b+=b*.10; s.b*=exp(-dt*.75); s.g*=exp(-dt*(1.-lit)*1.5);
  s.a=rate;
  vec2 e=smoothstep(vec2(0.),vec2(.06,.10),uv)*smoothstep(vec2(0.),vec2(.06,.18),1.-uv);
  s*=mix(1.,e.x*e.y,.25*step(.02,uv.y)); if(uv.y>.97) s*=.8;
  o=s;
}`;

export class FireLayer {
  constructor(z, seed, q) {
    this.z = z; this.seed = seed;
    const nx = q.grid, ny = Math.round(nx * AREA.h / AREA.w), k = q.detail;
    this.iter = q.iter;
    this.vpx = new THREE.Vector2(1 / nx, 1 / ny);
    this.spx = new THREE.Vector2(1 / (nx * k), 1 / (ny * k));
    this.V = new Pair(nx, ny, THREE.RGFormat); this.P = new Pair(nx, ny, THREE.RedFormat); // 只有一两个数的就只存一两个数，少搬数据
    this.C = target(nx, ny, THREE.RedFormat); this.D = target(nx, ny, THREE.RedFormat);
    this.S = new Pair(nx * k, ny * k);
    this.src = target(nx, ny);
  }
}

export class Fluid {
  constructor(r, q) {
    this.r = r;
    // 后层在柴堆后半，前层在前半，火苗能裹住木头
    this.layers = [new FireLayer(-0.13, 3.7, q), new FireLayer(0.17, 41.2, q)];
    const n = null, v = () => new THREE.Vector2();
    this.p = {
      adv: new Pass(advectV, { V: n, S: n, C: n, px: v(), size, dt: 0, t: 0, seed: 0, wind: 0 }),
      curl: new Pass(curl, { V: n, px: v(), size }), div: new Pass(diverge, { V: n, S: n, px: v(), size }),
      jac: new Pass(jacobi, { P: n, D: n, px: v(), size }), proj: new Pass(project, { V: n, P: n, px: v(), size }),
      burn: new Pass(burn, { V: n, S: n, Src: n, px: v(), size, dt: 0, t: 0, seed: 0 }),
    };
  }
  // only：只推进这一层（触屏设备两层轮流算，每层攒够时间再走一步）
  step(dt, t, wind, only) { this.r.setRenderTarget(this.layers[0].D); together(this.r, () => this.all(dt, t, wind, only)); }
  all(dt, t, wind, only) {
    const { r, p } = this; for (const L of this.layers) L.due = Math.min((L.due || 0) + dt, 1 / 28);
    for (const L of this.layers) {
      if (only !== undefined && L !== this.layers[only]) continue; dt = L.due; L.due = 0;
      const px = L.vpx, seed = L.seed;
      p.curl.run(r, L.C, { V: L.V.read.texture, px });
      p.adv.run(r, L.V.write, { V: L.V.read.texture, S: L.S.read.texture, C: L.C.texture, px, dt, t, seed, wind }); L.V.swap();
      p.div.run(r, L.D, { V: L.V.read.texture, S: L.S.read.texture, px });
      for (let i = 0; i < L.iter / 2; i++) { p.jac.run(r, L.P.write, { P: L.P.read.texture, D: L.D.texture, px }); L.P.swap(); }
      p.proj.run(r, L.V.write, { V: L.V.read.texture, P: L.P.read.texture, px }); L.V.swap();
      p.burn.run(r, L.S.write, { V: L.V.read.texture, S: L.S.read.texture, Src: L.src.texture, px: L.spx, dt, t, seed }); L.S.swap();
    }
  }
}

// 把模拟结果画成火
export function flameMesh(L) {
  const g = new THREE.PlaneGeometry(AREA.w, AREA.h);
  const m = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { S: { value: null }, px: { value: L.spx }, gain: { value: 1 }, glow: { value: 0 } },
    vertexShader: 'out vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */`
      uniform sampler2D S; uniform vec2 px; uniform float gain,glow; in vec2 q; layout(location=0) out vec4 o;
      // 双三次平滑采样：火苗放大后没有格子
      vec4 soft(vec2 u){ vec2 p=u/px-.5,f=fract(p),i=floor(p)+.5,g=1.-f; vec2 w0=g*g*g/6.,w1=2./3.-.5*f*f*(2.-f),w2=2./3.-.5*g*g*(2.-g),w3=f*f*f/6.; vec2 a=w0+w1,b=w2+w3,A=(i-1.+w1/a)*px,B=(i+1.+w3/b)*px;
        return (texture(S,A)*a.x+texture(S,vec2(B.x,A.y))*b.x)*a.y+(texture(S,vec2(A.x,B.y))*a.x+texture(S,B)*b.x)*b.y; }
      void main(){
        vec4 s=texture(S,q); { vec2 k=px*3.; if(s.r+s.b+texture(S,q+k).r+texture(S,q-k).r+texture(S,q+vec2(k.x,-k.y)).r+texture(S,q+vec2(-k.x,k.y)).r<.004) discard; } s=soft(q);
        const vec2 e=vec2(.0036,.0029); vec2 g=vec2(texture(S,q+vec2(e.x,0)).r-texture(S,q-vec2(e.x,0)).r,texture(S,q+vec2(0,e.y)).r-texture(S,q-vec2(0,e.y)).r); // 固定距离，亮纹不随精度变
        float T=s.r;
        float sheet=clamp(length(g)*3.2,0.,1.);
        float body=smoothstep(.16,1.,T); 
        float I=pow(body,2.3)*(.30+1.15*smoothstep(.0,.9,s.g)+.55*sheet)*3.3+smoothstep(.12,.42,T)*(1.-body)*.10;
        // 温度越高越偏黄白，靠曝光自然过渡
        vec3 col=mix(vec3(1.,.17,.016),vec3(1.,.365,.066),smoothstep(.25,.95,T))*I*gain;
        float a=1.-exp(-s.b*1.1);
        vec3 smoke=vec3(.30,.20,.15)*glow*a*smoothstep(1.,.12,q.y)*.10;
        float edge=smoothstep(0.,.05,q.x)*smoothstep(0.,.05,1.-q.x)*smoothstep(0.,.12,1.-q.y);
        o=vec4((col+smoke)*edge,a*.35*edge);
      }`,
  });
  const mesh = new THREE.Mesh(g, m);
  mesh.position.set(0, AREA.y0 + AREA.h / 2, L.z);
  mesh.renderOrder = 10 + L.z;
  mesh.frustumCulled = false;
  return mesh;
}
