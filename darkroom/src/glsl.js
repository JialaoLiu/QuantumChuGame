export const NOISE = /* glsl */`
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 h22(vec2 p){ float n=h21(p); return vec2(n,h21(p+n+17.3)); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  vec2 e=vec2(0,1);
  return mix(mix(mix(h31(i),h31(i+e.yxx),f.x),mix(h31(i+e.xyx),h31(i+e.yyx),f.x),f.y),
             mix(mix(h31(i+e.xxy),h31(i+e.yxy),f.x),mix(h31(i+e.xyy),h31(i+e.yyy),f.x),f.y),f.z); }
`;
// 可平铺的噪声，烘焙贴图用
export const TILE = /* glsl */`
float ph(vec2 i,vec2 per){ return h21(mod(i,per)+.5); }
float pn(vec2 p,vec2 per){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(ph(i,per),ph(i+vec2(1,0),per),f.x),mix(ph(i+vec2(0,1),per),ph(i+vec2(1,1),per),f.x),f.y); }
float pfbm(vec2 uv,vec2 per,int oct){ float a=.5,s=0.; for(int i=0;i<oct;i++){ s+=a*pn(uv*per,per); per*=2.; a*=.5; } return s; }
// x: 到最近边界的距离  y: 单元随机数
vec2 pvor(vec2 uv,vec2 per){ vec2 p=uv*per,i=floor(p),f=fract(p); float a=9.,b=9.,id=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); vec2 c=mod(i+g,per);
    vec2 o=vec2(ph(c,per),ph(c+vec2(37.,91.),per+1000.)); vec2 r=g+.15+.7*o-f; float d=length(r);
    if(d<a){ b=a; a=d; id=o.x; } else if(d<b) b=d; }
  return vec2(b-a,id); }
`;
export const QUAD_VS = /* glsl */`
in vec3 position; out vec2 uv; void main(){ uv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
