const cv = $('c'),
  gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
if (!gl) {
  $('nogl').hidden = false;
  throw new Error('WebGL2 unavailable');
}
const HDR = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
let LOW = matchMedia('(pointer:coarse)').matches || location.hash === '#low';

const M = {
  mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++)
      for (let r = 0; r < 4; r++)
        o[c * 4 + r] =
          a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    return o;
  },
  persp(f, as, n, fr) {
    const t = 1 / Math.tan(f / 2),
      o = new Float32Array(16);
    o[0] = t / as;
    o[5] = t;
    o[10] = (fr + n) / (n - fr);
    o[11] = -1;
    o[14] = (2 * fr * n) / (n - fr);
    return o;
  },
  ortho(l, r, b, t, n, f) {
    const o = new Float32Array(16);
    o[0] = 2 / (r - l);
    o[5] = 2 / (t - b);
    o[10] = -2 / (f - n);
    o[12] = -(r + l) / (r - l);
    o[13] = -(t + b) / (t - b);
    o[14] = -(f + n) / (f - n);
    o[15] = 1;
    return o;
  },
  look(e, d, u = [0, 1, 0]) {
    const z = norm([-d[0], -d[1], -d[2]]),
      x = norm(cross(u, z)),
      y = cross(z, x);
    return new Float32Array([
      x[0],
      y[0],
      z[0],
      0,
      x[1],
      y[1],
      z[1],
      0,
      x[2],
      y[2],
      z[2],
      0,
      -dot(x, e),
      -dot(y, e),
      -dot(z, e),
      1,
    ]);
  },
};
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm = (a) => {
    const l = Math.hypot(...a) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  };
const lin = (h) => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.pow(v / 255, 2.2));
};

function lathe(prof, seg) {
  const v = [],
    ix = [];
  for (let i = 0; i < prof.length; i++) {
    const a = prof[Math.max(0, i - 1)],
      b = prof[Math.min(prof.length - 1, i + 1)],
      nx = b[1] - a[1],
      ny = a[0] - b[0],
      l = Math.hypot(nx, ny) || 1;
    for (let j = 0; j <= seg; j++) {
      const t = (j / seg) * TAU,
        c = Math.cos(t),
        s = Math.sin(t);
      v.push(c * prof[i][0], prof[i][1], s * prof[i][0], (c * nx) / l, ny / l, (s * nx) / l);
    }
  }
  for (let i = 0; i < prof.length - 1; i++)
    for (let j = 0; j < seg; j++) {
      const a = i * (seg + 1) + j,
        b = a + seg + 1;
      ix.push(a, b, a + 1, a + 1, b, b + 1);
    }
  return { v, ix };
}
function boxGeo() {
  const v = [],
    ix = [];
  [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ].forEach((n, k) => {
    const u = n[0] ? [0, 1, 0] : [1, 0, 0],
      w = cross(n, u);
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].forEach(([a, b]) => v.push(...[0, 1, 2].map((i) => (n[i] + u[i] * a + w[i] * b) * 0.5), ...n));
    const o = k * 4;
    ix.push(o, o + 1, o + 2, o, o + 2, o + 3);
  });
  return { v, ix };
}
const sphereP = (n) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI;
    return [Math.max(0, Math.cos(a)), Math.sin(a)];
  });
const SEG = LOW ? 8 : 12;
const GEO = [
  boxGeo(),
  lathe(sphereP(LOW ? 5 : 8), SEG),
  lathe(
    [
      [0, 0],
      [1, 0],
      [1, 0],
      [1, 1],
      [1, 1],
      [0, 1],
    ],
    SEG + 6,
  ),
  lathe(
    LOW
      ? [
          [0, -0.12],
          [0.8, -0.06],
          [1.03, 0.1],
          [1, 0.94],
          [0.8, 1.05],
          [0, 1.12],
        ]
      : [
          [0, -0.13],
          [0.6, -0.1],
          [0.93, -0.04],
          [1.02, 0.06],
          [1.05, 0.35],
          [1, 0.94],
          [0.9, 1.03],
          [0.55, 1.1],
          [0, 1.13],
        ],
    LOW ? 7 : 9,
  ),
  lathe(
    [
      [0, 0],
      [0.98, 0],
      [1, 0.06],
      [0.87, 0.3],
      [0.93, 0.5],
      [1.05, 0.72],
      [1.03, 0.84],
      [0.8, 0.95],
      [0.42, 1.0],
      [0, 1.03],
    ],
    SEG,
  ),
  lathe(
    [
      [0, 0],
      [1, 0],
      [0.97, 0.05],
      [0.8, 0.3],
      [0.64, 0.55],
      [0.5, 0.76],
      [0.41, 0.92],
      [0.4, 1],
    ],
    SEG + 4,
  ),
lathe([[0,0],[1,0],[1,.06],[.97,.28],[.86,.55],[.66,.8],[.37,.96],[0,1]],16),
lathe([[0,0],[.69,0],[.86,.12],[.98,.35],[1,.63],[.94,.91],[.924,1],[0,1]],16),
].map((g) => {
  const b = gl.createBuffer(),
    i = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.v), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(g.ix), gl.STATIC_DRAW);
  return { b, i, n: g.ix.length };
});
const BOX = 0,
  SPH = 1,
  CYL = 2,
  LIMB = 3,
  TORSO = 4,
  SKIRT = 5,
  ST = 20;
class Batch {
  constructor(max, dyn) {
    this.dyn = dyn;
    this.s = GEO.map((g, k) => {
      const o = {
        d: new Float32Array(max * ST),
        n: 0,
        max,
        buf: gl.createBuffer(),
        vao: gl.createVertexArray(),
        g,
      };
      gl.bindVertexArray(o.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, g.b);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
      gl.bindBuffer(gl.ARRAY_BUFFER, o.buf);
      gl.bufferData(gl.ARRAY_BUFFER, max * ST * 4, dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
      [
        [2, 3, 0],
        [3, 3, 3],
        [4, 3, 6],
        [5, 3, 9],
        [6, 4, 12],
        [7, 4, 16],
      ].forEach(([l, c, f]) => {
        gl.enableVertexAttribArray(l);
        gl.vertexAttribPointer(l, c, gl.FLOAT, false, ST * 4, f * 4);
        gl.vertexAttribDivisor(l, 1);
      });
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.i);
      gl.bindVertexArray(null);
      return o;
    });
  }
  clear() {
    for (const o of this.s) o.n = 0;
  }
  put(k, ax, ay, az, bx, by, bz, cx, cy, cz, x, y, z, c, e = 0, tap = 1, gloss = 0.2, pat = 0) {
    const o = this.s[k];
    if (o.n >= o.max) return;
    const d = o.d;
    let i = o.n++ * ST;
    d[i++] = ax;
    d[i++] = ay;
    d[i++] = az;
    d[i++] = bx;
    d[i++] = by;
    d[i++] = bz;
    d[i++] = cx;
    d[i++] = cy;
    d[i++] = cz;
    d[i++] = x;
    d[i++] = y;
    d[i++] = z;
    d[i++] = c[0];
    d[i++] = c[1];
    d[i++] = c[2];
    d[i++] = e;
    d[i++] = tap;
    d[i++] = gloss;
    d[i++] = pat;
    d[i] = this.fade||0;
  }
  box(x, y, z, sx, sy, sz, c, o = {}) {
    const a = o.yaw || 0,
      cs = Math.cos(a),
      sn = Math.sin(a);
    this.put(BOX, sx * cs, 0, -sx * sn, 0, sy, 0, sz * sn, 0, sz * cs, x, y, z, c, o.e, 1, o.g, o.p);
  }
  ball(x, y, z, sx, sy, sz, c, o = {}) {
    this.put(SPH, sx, 0, 0, 0, sy, 0, 0, 0, sz, x, y, z, c, o.e, 1, o.g, o.p);
  }
  cyl(x, y, z, r, h, c, o = {}) {
    this.put(CYL, r, 0, 0, 0, h, 0, 0, 0, o.rz || r, x, y, z, c, o.e, o.t === undefined ? 1 : o.t, o.g, o.p);
  }
  bar(a, b, r1, r2, c, o = {}, k = LIMB) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2],
      l = Math.hypot(dx, dy, dz) || 1e-4,
      ux = dx / l,
      uy = dy / l,
      uz = dz / l;
    let px, py, pz;
    if (Math.abs(uy) < 0.95) {
      px = -uz;
      py = 0;
      pz = ux;
    } else {
      px = 0;
      py = uz;
      pz = -uy;
    }
    const q = Math.hypot(px, py, pz);
    px /= q;
    py /= q;
    pz /= q;
    const wx = uy * pz - uz * py,
      wy = uz * px - ux * pz,
      wz = ux * py - uy * px;
    this.put(
      k,
      px * r1,
      py * r1,
      pz * r1,
      dx,
      dy,
      dz,
      -wx * r1,
      -wy * r1,
      -wz * r1,
      a[0],
      a[1],
      a[2],
      c,
      o.e,
      r2 / r1,
      o.g,
      o.p,
    );
  }
  up() {
    for (const o of this.s)
      if (o.n) {
        gl.bindBuffer(gl.ARRAY_BUFFER, o.buf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, o.d, 0, o.n * ST);
      }
  }
  draw() {
    for (const o of this.s)
      if (o.n) {
        gl.bindVertexArray(o.vao);
        gl.drawElementsInstanced(gl.TRIANGLES, o.g.n, gl.UNSIGNED_SHORT, 0, o.n);
      }
  }
}

const NL = 11;
function prog(v, f) {
  const p = gl.createProgram();
  for (const [t, s] of [
    [gl.VERTEX_SHADER, v],
    [gl.FRAGMENT_SHADER, f],
  ]) {
    const o = gl.createShader(t);
    gl.shaderSource(o, '#version 300 es\nprecision highp float;precision highp sampler2DShadow;\n' + s);
    gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
    gl.attachShader(p, o);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const a = gl.getActiveUniform(p, i).name.replace('[0]', '');
    u[a] = gl.getUniformLocation(p, a);
  }
  return { p, u };
}
const VS = `layout(location=0)in vec3 P;layout(location=1)in vec3 N;layout(location=2)in vec3 A;layout(location=3)in vec3 B;layout(location=4)in vec3 C;layout(location=5)in vec3 T;layout(location=6)in vec4 K;layout(location=7)in vec4 Q;
uniform mat4 VP;uniform float mir;out vec3 w;out vec3 n;out vec4 k;out vec4 q;out vec3 lp;
void main(){float t=mix(1.,Q.x,clamp(P.y,0.,1.));vec3 p=vec3(P.x*t,P.y,P.z*t);w=A*p.x+B*p.y+C*p.z+T;n=A*(N.x/dot(A,A))+B*(N.y/dot(B,B))+C*(N.z/dot(C,C));k=K;q=Q;lp=P;vec3 g=w;if(mir>.5)g.y=-g.y;gl_Position=VP*vec4(g,1.);}`;
const SCN = prog(
  VS,
  `in vec3 w;in vec3 n;in vec4 k;in vec4 q;in vec3 lp;out vec4 o;
uniform vec3 focus;uniform vec3 eye;uniform vec4 L[${NL}];uniform vec3 LC[${NL}];uniform mat4 SM;uniform sampler2DShadow sh;uniform sampler2D sg;uniform float fk;uniform vec3 dado,dc;uniform float mir,alpha,T,unlit;uniform vec3 sun,sunC;uniform float haze;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float shadow(){vec4 s=SM*vec4(w,1.);vec3 c=s.xyz*.5+.5;if(c.x<0.||c.y<0.||c.x>1.||c.y>1.||c.z>1.)return 1.;return texture(sh,vec3(c.xy,c.z-.002));}
void main(){
 if(q.w>0.&&h1(floor(gl_FragCoord.xy))<q.w)discard;
 if(focus.y>0.){
 vec3 a=focus-eye;float t=dot(w-eye,a)/dot(a,a);
 if(t>=0.&&t<.95&&distance(w,eye+a*t)<.5+.48*t)discard;
 }
 vec3 c=k.rgb;float gl=q.y,em=k.a;int p=int(q.z+.5);
 if(unlit>.5){o=vec4(c*em,1.);return;}
 vec3 N=normalize(n),V=normalize(eye-w);if(dot(N,V)<0.)N=-N;
 if(p==1){float rw=floor(w.z/.36),x=w.x/2.6+h1(vec2(rw,3.))*7.;vec2 f=vec2(fract(x),fract(w.z/.36));c=mix(vec3(.2,.095,.036),vec3(.34,.175,.07),h1(vec2(floor(x),rw)));c*=.82+.3*ns(vec2(w.x*1.4,w.z*16.));c*=1.-.65*max(smoothstep(.035,.0,min(f.y,1.-f.y)),smoothstep(.006,.0,min(f.x,1.-f.x)));
  if(fk>3.5){c=vec3(.045,.028,.09)+vec3(.15,.015,.18)*step(.97,max(fract(w.x),fract(w.z)));}else if(fk>2.5){c=vec3(.79,.55,.28)*(.86+.13*ns(w.xz*9.));}else if(fk>1.5){vec2 t=w.xz/1.1,q=abs(fract(t)-.5);c=mix(vec3(.36,.35,.31),vec3(.45,.44,.4),h1(floor(t)))*(1.-.5*smoothstep(.48,.495,max(q.x,q.y)));gl=.55;}
  else if(fk>.5){c=vec3(.22,.25,.22)*(.9+.2*ns(w.xz*.8));float s=h1(floor(w.xz*22.));c+=step(.86,s)*vec3(.12)-step(s,.1)*vec3(.09);vec2 q=abs(fract(w.xz/3.2)-.5);c*=1.-.5*smoothstep(.494,.498,max(q.x,q.y));gl=.4;}
  float d=length(w.xz-dc.xy)+3.2-dc.z;if(fk<.5){if(d<4.){c=d>3.75||abs(d-3.3)<.07?vec3(.5,.33,.09):vec3(.36,.035,.045)*(.85+.25*ns(w.xz*26.));gl=.05;}}else if(abs(d-3.5)<.06)c=fk>1.5?vec3(.6,.42,.03):vec3(.6);}
 if(p==2){float a=abs(N.x)>.5?w.z:w.x;c*=.82+.2*ns(vec2(a*.9,w.y*1.3));if(w.y<1.45)c=w.y>1.36?dado*.4:dado*(.85+.2*ns(vec2(a*3.,w.y*2.)));if(w.y<.16)c=vec3(.05,.05,.045);}
 if(p==3){bool bg=w.x<-5.&&w.x>-9.;vec2 a=lp.xy*vec2(bg?1.36:.76,1.);float id=floor(w.x/3.);vec3 cc=.22+.2*cos(vec3(0.,2.1,4.2)+id*1.7);c=mix(vec3(.05,.12,.13),vec3(.3,.24,.12),a.y+.5+ns(a*6.)*.2);
  if(a.y<-.16&&abs(a.x)<.26-.2*(a.y+.16)*.6)c=cc;float hd=length(a-vec2(0.,clamp(a.y,-.2,.14)))-.17;if(hd<0.)c=a.y>.17?vec3(.02,.012,.02):vec3(.75,.42,.25);
  for(int i=-1;i<=1;i+=2){vec2 e=a-vec2(float(i)*.078,.06);if(length(e)<.074)c=vec3(.85);if(length(e-vec2(sin(T*.5),cos(T*.37)*.6)*.034)<.023)c=vec3(.01);}if(abs(a.y+.075)<.007&&abs(a.x)<.07)c=vec3(.12,.02,.02);}
 if(p==9){vec2 u=w.xz*vec2(.28,2.1);u.x+=floor(u.y)*.4;vec2 f=fract(u);c*=.77+.18*h1(floor(u))+.08*ns(w.xz*vec2(.7,19.));if(f.y<.025||f.x<.004)c*=.73;}
 if(p==10)c*=.86+.11*ns(w.xz*.91)+.05*ns(w.xz*42.);
 if(p==11)c=mod(floor(atan(lp.z,lp.x)*2.546),2.)<1.?vec3(.99,.08,.04):vec3(1.);
 if(p==12){vec2 a=lp.xy*vec2(1.36,1.);c=vec3(.8,.78,.72);float l=abs(length(a-vec2(0.,.2))-.12);l=min(l,max(abs(a.x+sin(a.y*30.)*.004),abs(a.y+.08)-.16));vec2 q=vec2(abs(a.x),a.y);l=min(l,max(abs(q.y-.0-q.x*.5),q.x-.22));l=min(l,max(abs(q.y+.24+q.x*1.1),q.x-.15));l=min(l,max(length(q-vec2(.045,.22))-.004,0.));if(l<.016)c=vec3(.02,.02,.05);if(length(a-vec2(.52,.34))<.1)c=vec3(.8,.05,.03);}
 if(p==13){vec2 a=N.y>.7?w.xz*4.:vec2(atan(lp.z,lp.x)*3.183,w.y*4.);vec2 g=step(.5,fract(a));c=mix(vec3(.66,.6,.5),vec3(.55,.03,.04),(g.x+g.y)*.5);}
 if(p==14){vec2 g=vec2(atan(lp.z,lp.x)*3.2+T*.4,asin(clamp(lp.y,-1.,1.))*6.);float r=h1(floor(g));vec2 f=abs(fract(g)-.5);c*=.15+r*1.2;em=r>.8?2.2:.12;if(max(f.x,f.y)>.45)c*=.2;}
 if(p==15){float q=ns(vec2(atan(lp.z,lp.x)*1.6+9.,lp.y*2.6+4.));c=mix(c,vec3(.12,.36,.08),smoothstep(.5,.53,q));}
 if(p==16){float q=sin(atan(lp.z,lp.y)*9.+ns(lp.xy*7.)*2.5);c*=q>.1?1.15:.35;}
 if(p==17){if(abs(lp.x)<.05||abs(lp.y)<.05||abs(abs(lp.z)-.62)<.05)c=vec3(.02);}
 if(p>=20){float x=(abs(N.x)>.5?-sign(N.x)*lp.z:sign(N.z)*lp.x)+.5,y=lp.y+.5;int i=p>=40?(p-40)*2:p-20;vec4 b=vec4(p>=40?0.:float(i%2)*.5,1.-float(i/2+1)/8.,p>=40?1.:.5,.125);c=pow(texture(sg,b.xy+vec2(x,y)*b.zw).rgb,vec3(2.2));}
 if(p==4){vec2 b=vec2((abs(N.x)>.5?w.z:w.x)/1.5,w.y/.62);b.x+=.5*mod(floor(b.y),2.);vec2 f=abs(fract(b)-.5);c*=.8+.4*h1(floor(b));c*=1.-.55*smoothstep(.46,.5,max(f.x,f.y*.98));c*=.8+.3*ns(w.xy*1.7);}
 if(p==5){vec2 b=vec2(w.x/2.2,w.y/2.9);vec2 f=fract(b)-.5;float r=h1(floor(b)+3.);float wi=step(abs(f.x),.26)*step(abs(f.y),.33);c*=.7+.4*ns(w.xy*2.);c=mix(c,vec3(.008,.012,.02),wi);if(r>.83)em=wi*.55,c=mix(c,vec3(.9,.52,.2),wi);if(max(step(abs(f.x),.012),step(abs(f.y-.06),.01))>.5&&wi>.5)c*=.15;}
 if(p==6){float a=sin(lp.x*3.14);c*=.5+.8*abs(a);}
 if(p==7){float a=atan(lp.z,lp.x),f=sin(a*11.+ns(vec2(a*3.,lp.y*2.))*5.)*(1.-lp.y)*.42;N=normalize(N+cross(N,vec3(0,1,0))*f);c*=.82+.22*f+.1;}
 if(p==8){float f=ns(vec2(atan(lp.z,lp.x)*3.,lp.y*9.))-.5;N=normalize(N+vec3(0,f*.5,0)+cross(N,vec3(0,1,0))*f*.35);}
 vec3 R=vec3(0.);float ao=p==1?1.:.55+.45*clamp(w.y/.9,0.,1.);
 R+=c*mix(vec3(.016,.02,.033),vec3(.038,.046,.07),N.y*.5+.5)*ao*9.5;
 float s=shadow();{vec3 l=sun;float d=max(dot(N,l),0.);vec3 H=normalize(l+V);R+=(c*d+gl*.22*pow(max(dot(N,H),0.),mix(12.,90.,gl)))*sunC*s;}
 for(int i=0;i<${NL};i++){vec3 d=L[i].xyz-w;float r=length(d),a=clamp(1.-r/L[i].w,0.,1.);if(a<=0.)continue;d/=r;a=a*a/(1.+r*r*.16);float df=max(dot(N,d)*.8+.2,0.);vec3 H=normalize(d+V);R+=LC[i]*a*(c*df+gl*.5*pow(max(dot(N,H),0.),mix(10.,120.,gl))*(i<3?mix(.5,1.,s):1.));}
 float fr=pow(1.-max(dot(N,V),0.),3.);if(p!=1)R+=fr*vec3(.06,.055,.06)*(.12+c*1.6)*ao*(.3+gl);
 R+=c*em;
 if(p==1&&fk<.5){vec2 v=w.xz-dc.xy;float r=length(v);vec2 g=vec2(atan(v.y,v.x)*3.8197+T*.35,r*.75);vec2 f=fract(g)-.5;vec3 hc=.6+.4*cos(vec3(0.,2.1,4.2)+h1(vec2(mod(floor(g.x),24.),floor(g.y)))*6.3);R+=hc*smoothstep(.26,.14,length(f))*.07*exp(-r*.1);}
 if(haze>0.){float D=length(eye-w);R=mix(R,vec3(.05,.03,.018),(1.-exp(-D*.03))*haze);}
 o=vec4(R,p==1?alpha:1.);}`,
);
const SHD = prog(VS, `in vec3 w;in vec3 n;in vec4 k;in vec4 q;in vec3 lp;void main(){}`);
const FSQ =
  'out vec2 v;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);v=p;gl_Position=vec4(p*2.-1.,0.,1.);}';
const BLR = prog(
  FSQ,
  `in vec2 v;out vec4 o;uniform sampler2D t;uniform vec2 d;uniform float th;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-5;i<=5;i++){float g=exp(-float(i*i)*.09);vec3 s=min(texture(t,v+d*float(i)).rgb,vec3(14.));if(th>0.)s=max(s-th,0.);c+=s*g;w+=g;}o=vec4(c/w,1.);}`,
);
const CMP = prog(
  FSQ,
  `in vec2 v;out vec4 o;uniform sampler2D t,b,b2;uniform float bloom,ex;
void main(){vec3 s=texture(t,v).rgb;
 if(bloom>.5)s+=texture(b,v).rgb*.42+texture(b2,v).rgb*.31;
 s*=ex;s=pow(clamp((s*(2.51*s+.03))/(s*(2.43*s+.59)+.14),0.,1.),vec3(.4545));
 o=vec4(s*(1.-dot(v-.5,v-.5)*.52),1.);}`,
);
const SHS = LOW ? 1024 : 2048,
  shT = gl.createTexture(),
  shF = gl.createFramebuffer();
gl.bindTexture(gl.TEXTURE_2D, shT);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SHS, SHS, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
for (const [a, b] of [
  [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
  [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
  [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
  [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE],
  [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL],
])
  gl.texParameteri(gl.TEXTURE_2D, a, b);
gl.bindFramebuffer(gl.FRAMEBUFFER, shF);
gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shT, 0);
gl.drawBuffers([gl.NONE]);
gl.readBuffer(gl.NONE);
const sgT = gl.createTexture();
(() => {
  const k = document.createElement('canvas');
  k.width = k.height = 1024;
  const x = k.getContext('2d'),
    F = '"Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif',
    t = (s, a, b, w, bg, fg, z) => {
      x.fillStyle = bg;
      x.fillRect(a, b, w, 128);
      x.fillStyle = fg;
      x.font = '900 ' + z + 'px ' + F;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(s, a + w / 2, b + 68, w - 36);
    };
  const full = (i, s, bg, fg, z) => t(s, 0, i * 128, 1024, bg, fg, z),
    half = (i, s, bg, fg, z) => t(s, (i % 2) * 512, (i >> 1) * 128, 512, bg, fg, z);
  full(0, '百年好合　请勿换新郎', '#c8161d', '#ffe27a', 66);
  full(1, '离考试还有 3 天', '#1f4d3a', '#eef3e2', 92);
  full(2, '海风果汁　买一送冰', '#1f4d3a', '#ff9fc6', 92);
  full(3, '鳄鱼不吃素　请勿开门', '#f3ead2', '#c8161d', 92);
  full(4, '老板跑路　全场清仓', '#ffd21f', '#c8161d', 96);
  half(10, '牛排与红酒', '#2a0a0c', '#ff5a3c', 104);
  half(11, '出口', '#0c8a50', '#eafff2', 104);
  half(12, '禁止捣蛋', '#f3ead2', '#c8161d', 100);
  half(13, '收银台', '#c8161d', '#ffe9b0', 104);
  half(14, '鸡蛋 9.9 元', '#fff6e0', '#c8161d', 84);
  half(15, '鸡蛋不要钱', '#ffd21f', '#111111', 90);
  gl.bindTexture(gl.TEXTURE_2D, sgT);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, k);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
})();
const FMT = HDR ? gl.RGBA16F : gl.RGBA8,
  TYP = HDR ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
  emptyVAO = gl.createVertexArray();
let W = 0,
  H = 0,
  PW = 0,
  PH = 0,
  RT = null,
  quality = 1;
function target(w, h) {
  const t = gl.createTexture(),
    f = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, FMT, w, h, 0, gl.RGBA, TYP, null);
  for (const [a, b] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, a, b);
  gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  return { t, f, w, h };
}
function size() {
  W = innerWidth;
  H = innerHeight;
  const d = Math.min(devicePixelRatio || 1, LOW ? 1.15 : 1.5) * quality;
  PW = cv.width = Math.max(2, Math.round(W * d));
  PH = cv.height = Math.max(2, Math.round(H * d));
  if (RT) {
    [RT.r, RT.a, RT.b, RT.c, RT.d].forEach((x) => {
      gl.deleteTexture(x.t);
      gl.deleteFramebuffer(x.f);
    });
    gl.deleteRenderbuffer(RT.cr);
    gl.deleteRenderbuffer(RT.dr);
    gl.deleteFramebuffer(RT.ms);
  }
  const s = 0,
    cr = gl.createRenderbuffer(),
    dr = gl.createRenderbuffer(),
    ms = gl.createFramebuffer();
  gl.bindRenderbuffer(gl.RENDERBUFFER, cr);
  gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, FMT, PW, PH);
  gl.bindRenderbuffer(gl.RENDERBUFFER, dr);
  gl.renderbufferStorageMultisample(gl.RENDERBUFFER, s, gl.DEPTH_COMPONENT24, PW, PH);
  gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, cr);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, dr);
  const w2 = Math.max(1, PW >> 2),
    h2 = Math.max(1, PH >> 2),
    w3 = Math.max(1, PW >> 4),
    h3 = Math.max(1, PH >> 4);
  RT = {
    cr,
    dr,
    ms,
    r: target(PW, PH),
    a: target(w2, h2),
    b: target(w2, h2),
    c: target(w3, h3),
    d: target(w3, h3),
  };
}
addEventListener('resize', size);
function quad(P, f, w, h, set) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  gl.viewport(0, 0, w, h);
  gl.useProgram(P.p);
  set(P.u);
  gl.bindVertexArray(emptyVAO);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
const bind = (i, t) => {
  gl.activeTexture(gl.TEXTURE0 + i);
  gl.bindTexture(gl.TEXTURE_2D, t);
};

const SUN = norm([0.3, 1, 0.52]),
  LV = M.mul(
    M.ortho(-19, 19, -13, 15, 1, 50),
    M.look([SUN[0] * 25, SUN[1] * 25, SUN[2] * 25], [-SUN[0], -SUN[1], -SUN[2]]),
  );
/* cam:{eye,dir,fov}  fx:{rain,scope,danger,fade,flash} */
let VPm = null;
function render(cam, sets, lights, fx, T) {
  // sets:{cast:[..],keep:[..],floor,glow}
  gl.enable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND);
  gl.enable(gl.CULL_FACE);
  gl.depthMask(true);
  gl.bindFramebuffer(gl.FRAMEBUFFER, shF);
  gl.viewport(0, 0, SHS, SHS);
  gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.useProgram(SHD.p);
  gl.uniformMatrix4fv(SHD.u.VP, false, LV);
  gl.uniform1f(SHD.u.mir, 0);
  gl.enable(gl.POLYGON_OFFSET_FILL);
  gl.polygonOffset(1.5, 3);
  sets.cast.forEach((b) => b.draw());
  gl.disable(gl.POLYGON_OFFSET_FILL);
  const VP = (VPm = M.mul(M.persp(cam.fov, W / H, cam.near || 0.1, 120), M.look(cam.eye, cam.dir)));
  gl.bindFramebuffer(gl.FRAMEBUFFER, RT.ms);
  gl.viewport(0, 0, PW, PH);
  gl.clearColor(0.23, 0.72, 1, 1);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.useProgram(SCN.p);
  const u = SCN.u;
  gl.uniformMatrix4fv(u.VP, false, VP);
  gl.uniformMatrix4fv(u.SM, false, LV);
  gl.uniform3fv(u.eye, cam.eye);
  gl.uniform4fv(u.L, lights.p);
  gl.uniform3fv(u.LC, lights.c);
  gl.uniform3fv(u.sun, SUN);
  gl.uniform3fv(u.sunC, MAP.floor === 3 ? [1.3, 1.19, 1.06] : [0.6, 0.5, 0.39]);
  gl.uniform1f(u.T, T);
  gl.uniform1f(u.unlit, 0);
  gl.uniform1f(u.haze, fx.haze || 0);
  bind(0, shT);
  gl.uniform1i(u.sh, 0);
  bind(3, sgT);
  gl.uniform1i(u.sg, 3);
  gl.uniform1f(u.fk, MAP.floor);
  gl.uniform3fv(u.dado, MAP.dado);
  gl.uniform3f(u.dc, MAP.dance.x, MAP.dance.z, MAP.dance.r);
  const rich = !LOW && quality > 0.8;
  gl.uniform1f(u.mir, 0);
  gl.uniform1f(u.alpha, 1);
  sets.floor.draw();
  const p = G.me;
  if (!p.guard) gl.uniform3f(u.focus, p.x, 1.42, p.z);
  sets.cast[0].draw();
  sets.glow.draw();
  sets.keep.forEach((b) => b.draw());
  gl.uniform3f(u.focus, 0, 0, 0);
  sets.cast[1].draw();

  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, RT.ms);
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, RT.r.f);
  gl.blitFramebuffer(0, 0, PW, PH, 0, 0, PW, PH, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  gl.disable(gl.CULL_FACE);
  gl.disable(gl.DEPTH_TEST);
  const bl = (s, d, dx, dy, th) =>
    quad(BLR, d.f, d.w, d.h, (q) => {
      bind(0, s.t);
      gl.uniform1i(q.t, 0);
      gl.uniform2f(q.d, dx / s.w, dy / s.h);
      gl.uniform1f(q.th, th);
    });
  if (rich) {
    bl(RT.r, RT.a, 4, 0, 0.8);
    bl(RT.a, RT.b, 0, 1, 0);
    bl(RT.b, RT.c, 3, 0, 0);
    bl(RT.c, RT.d, 0, 1.2, 0);
  }
  quad(CMP, null, PW, PH, (q) => {
    bind(0, RT.r.t);
    bind(1, RT.b.t);
    bind(2, RT.d.t);
    gl.uniform1i(q.t, 0);
    gl.uniform1i(q.b, 1);
    gl.uniform1i(q.b2, 2);
    gl.uniform1f(q.bloom, rich ? 1 : 0);
    gl.uniform1f(q.ex, fx.ex);
  });
}
function project(x, y, z) {
  const m = VPm;
  if (!m) return null;
  const w = m[3] * x + m[7] * y + m[11] * z + m[15],
    a = (m[0] * x + m[4] * y + m[8] * z + m[12]) / Math.abs(w || 1e-5),
    b = (m[1] * x + m[5] * y + m[9] * z + m[13]) / Math.abs(w || 1e-5);
  return { x: (a * 0.5 + 0.5) * W, y: (0.5 - b * 0.5) * H, front: w > 0 };
}
