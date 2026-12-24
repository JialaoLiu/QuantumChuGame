import * as THREE from 'three';
import { Pass, target, together } from './pass.js';
import { NOISE } from './glsl.js';

export class Post {
  constructor(r) {
    this.r = r;
    // 第一级要逐点压住过亮的点，老实取九次；往下每级正好缩一半，四次线性取样和九次的结果一样
    this.down = new Pass(/* glsl */`uniform sampler2D A; uniform vec2 px; void main(){ vec3 s=vec3(0.); float w=0.;
      for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec3 c=min(texture(A,uv+g*px).rgb,vec3(40.)); float k=(2.-abs(g.x))*(2.-abs(g.y)); k/=1.+max(c.r,c.g); s+=c*k; w+=k; } o=vec4(s/w,1.); }`,
      { A: null, px: new THREE.Vector2() });
    this.half = new Pass(/* glsl */`uniform sampler2D A; uniform vec2 px; void main(){ vec2 d=px*.75; o=vec4((texture(A,uv+d).rgb+texture(A,uv-d).rgb+texture(A,uv+vec2(d.x,-d.y)).rgb+texture(A,uv+vec2(-d.x,d.y)).rgb)*.25,1.); }`, { A: null, px: new THREE.Vector2() });
    this.up = new Pass(/* glsl */`uniform sampler2D A; uniform vec2 px; void main(){ vec2 p=uv/px-.5,f=fract(p),i=floor(p)-.5, wa=3.-2.*f, wb=1.+2.*f, a=(i+(2.-f)/wa)*px, b=(i+2.+f/wb)*px;
      o=vec4((texture(A,a).rgb*wa.x*wa.y+texture(A,vec2(b.x,a.y)).rgb*wb.x*wa.y+texture(A,vec2(a.x,b.y)).rgb*wa.x*wb.y+texture(A,b).rgb*wb.x*wb.y)/16.,1.); }`,
      { A: null, px: new THREE.Vector2() }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });
    // 换场景时把上一幕留一张，淡过去
    this.hold = new Pass('uniform sampler2D A,B; uniform float exposure,bloom; void main(){ o=vec4((texture(A,uv).rgb+texture(B,uv).rgb*bloom)*exposure,1.); }', { A: null, B: null, exposure: 1, bloom: .09 }); this.mix = 0;
    this.final = new Pass(/* glsl */`uniform sampler2D A,B,O; uniform float exposure,t,aspect,bloom,up,was; uniform vec2 px; ${NOISE}
      // 场景比屏幕小时：双三次放大，边缘不起方块
      vec3 K(float u,float v){ vec3 c=texture(A,vec2(u,v)).rgb; return c/(1.+c.r); }
      vec3 pick(vec2 q){ vec3 m=texture(A,q).rgb; if(up>.5){ vec2 p=q/px-.5,f=fract(p),i=floor(p)+.5;
        vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w12=w1+w2; vec2 a=(i-1.)*px,b=(i+w2/w12)*px,c=(i+2.)*px;
        // 先压亮再混，火边上不出黑圈
        float kw=w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y;
        vec3 s=(K(b.x,a.y)*w12.x*w0.y+K(a.x,b.y)*w0.x*w12.y+K(b.x,b.y)*w12.x*w12.y+K(c.x,b.y)*w3.x*w12.y+K(b.x,c.y)*w12.x*w3.y)/kw; s=max(s,0.); m=s/max(1.-min(s.r,.999),.001); } return m; }
      vec3 tone(vec3 x){ x=max(x,0.); return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      void main(){ vec3 c=pick(uv)+texture(B,uv).rgb*bloom; vec2 q=(uv-.5)*vec2(min(aspect,1.4),1.);
        c*=exposure; if(was>0.) c=mix(c,texture(O,uv).rgb,was*was*(3.-2.*was)); c*=(1.-.55*smoothstep(.25,.95,length(q))); c=tone(c*.72);
        float l=dot(c,vec3(.3,.6,.1)); c=mix(vec3(l),c,.94);
        c=mix(c*12.92,1.055*pow(max(c,1e-6),vec3(1./2.4))-.055,step(.0031308,c));
        // 胶片颗粒，顺便盖住暗部色带；全黑处不加
        vec2 g=gl_FragCoord.xy+fract(t*vec2(61.7,37.3))*512.; float n=h21(g)+h21(g+91.7)-1.; c+=n*(.0035+.022*l)*smoothstep(0.,.02,l+c.r)+(h21(g+13.)-.5)/255.*smoothstep(0.,.004,c.r);
        o=vec4(c,1.); }`, { A: null, B: null, O: null, was: 0, up: 0, px: new THREE.Vector2(), exposure: 1, t: 0, aspect: 1, bloom: .09 });
  }
  resize(w, h, samples) {
    this.tiny ||= target(64, 64, THREE.RGBAFormat, { depthBuffer: true, samples });
    this.scene?.dispose(); this.mips?.forEach((m) => m.dispose());
    this.scene = target(w, h, THREE.RGBAFormat, { depthBuffer: true, samples });
    this.mips = []; for (let i = 0; i < 7; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); this.mips.push(target(w, h)); }
    this.aspect = this.scene.width / this.scene.height;
  }
  // 抗锯齿的中间数据用完就丢，不写回内存（平板、手机上很占带宽）
  settle() { const { r } = this, g = r.getContext(), f = r.properties.get(this.scene).__webglMultisampledFramebuffer; if (!f) return; r.state.bindFramebuffer(g.FRAMEBUFFER, f); g.invalidateFramebuffer(g.FRAMEBUFFER, [g.COLOR_ATTACHMENT0, g.DEPTH_ATTACHMENT]); }
  keep(exposure) { const w = this.scene.width >> 1, h = this.scene.height >> 1; if (this.old?.width !== w || this.old.height !== h) { this.old?.dispose(); this.old = target(w, h); } this.hold.run(this.r, this.old, { A: this.scene.texture, B: this.mips[0].texture, exposure }); this.mix = 1; }
  run(exposure, t) { this.r.setRenderTarget(this.mips[0]); together(this.r, () => this.all(exposure, t)); }
  all(exposure, t) {
    let a = this.scene; const { r } = this, px = this.pxs ||= [];
    const at = (i, m) => (px[i] ||= new THREE.Vector2()).set(1 / m.width, 1 / m.height);
    this.mips.forEach((m, i) => { (i ? this.half : this.down).run(r, m, { A: a.texture, px: at(i, a) }); a = m; });
    for (let i = this.mips.length - 1; i > 0; i--) { const m = this.mips[i]; r.autoClear = false; this.up.run(r, this.mips[i - 1], { A: m.texture, px: at(10 + i, m) }); r.autoClear = true; }
    this.final.run(r, null, { was: this.mix, O: this.old?.texture || null, up: r.domElement.width > this.scene.width + 2 ? 1 : 0, px: at(20, this.scene), A: this.scene.texture, B: this.mips[0].texture, exposure, t, aspect: this.aspect });
  }
}
