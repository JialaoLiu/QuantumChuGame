import {model,pose} from './cast.mjs'
import {spawnSync} from 'node:child_process'
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a],dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),sub=(a,b)=>a.map((x,i)=>x-b[i]),unit=a=>a.map(x=>x/Math.hypot(...a))
function shot(name,items,angle=.105){
const width=items.length*1000,height=1130,scale=277,N=width*height
const triangles=items.flatMap(([suit,opts],i)=>model(suit).map(face=>{
const [color,...vs]=pose(face,opts)
return [color,...vs.map(([x,y,z])=>[x+(i-(items.length-1)*.5)*3.61-(suit===3?.39:0),y-1.37,z])]
}))
const floor=-1.37
triangles.unshift(['edf1fb',[-18,floor,-22],[-18,floor,22],[18,floor,-22]],['edf1fb',[18,floor,22],[-18,floor,22],[18,floor,-22]])
function raster(dir,w,h,k,ids){
const depth=new Float32Array(w*h).fill(-99)
const axis=unit(cross([0,1,0],dir)),up=cross(dir,axis)
function project(p){return [dot(axis,p)*k+w*.5,h*.5-dot(up,p)*k,dot(dir,p)]}
triangles.forEach(([c,a,b,d],i)=>{
const [ax,ay,az]=project(a),[bx,by,bz]=project(b),[dx,dy,dz]=project(d)
const u=bx-ax,v=by-ay,s=dx-ax,t=dy-ay,det=u*t-v*s
if(Math.abs(det)<.00001)return
const x0=Math.max(0,Math.ceil(Math.min(ax,bx,dx))),x1=Math.min(w-1,Math.max(ax,bx,dx)),y0=Math.max(0,Math.ceil(Math.min(ay,by,dy))),y1=Math.min(h-1,Math.max(ay,by,dy))
for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
const l=((x-ax)*t-(y-ay)*s)/det,m=((y-ay)*u-(x-ax)*v)/det
if(l<0||m<0||l+m>1)continue
const z=az+l*(bz-az)+m*(dz-az),p=y*w+x
if(z>depth[p]){depth[p]=z;if(ids)ids[p]=i}
}
})
return {axis,up,depth}
}
const eye=[0,Math.sin(angle),Math.cos(angle)],ids=new Int32Array(N)
const {depth,axis,up}=raster(eye,width,height,scale,ids)
const lights=Array.from({length:18},(_,j)=>{
let a=j*2.4,r=.52*Math.sqrt(j/18),dir=unit([-.48+r*Math.cos(a),1,.62+r*Math.sin(a)])
return {dir,...raster(dir,1250,740,83)}
})
const shades=triangles.map(([c,a,b,d],i)=>{
let n=unit(cross(sub(b,a),sub(d,a)))
if(dot(n,eye)<0)n=n.map(v=>-v)
const rgb=c.match(/../g).map(v=>parseInt(v,16))
return {rgb,n,fill:.765+.087*n[1]+.042*n[0]+.038*n[2],rim:Math.pow(1-Math.abs(dot(n,eye)),4)*17,key:.269*Math.max(0,dot(n,unit([-.49,1,.66])))}
})
const buf=Buffer.alloc(N*3)
for(let y=0;y<height;y++)for(let x=0;x<width;x++){
let p=y*width+x,z=depth[p],id=ids[p]
const {n,fill,key,rim,rgb}=shades[id]
const wx=(x-width*.5)/scale,wy=(height*.5-y)/scale*up[1]+z*eye[1],wz=(height*.5-y)/scale*up[2]+z*eye[2]
let shadow=0,ao=0
if(id>=2||wz>-2.4&&wz<1.5){
for(const l of lights){
const X=Math.round(625+83*(wx*l.axis[0]+wz*l.axis[2])),Y=Math.round(370-83*(wx*l.up[0]+wy*l.up[1]+wz*l.up[2]))
if(l.depth[Y*1250+X]-(wx*l.dir[0]+wy*l.dir[1]+wz*l.dir[2])>.023)shadow+=1/lights.length
}
if(id>=2)for(let j=1;j<=15;j++){
const r=j*2.38,xx=x+Math.round(Math.cos(j*2.4)*r),yy=y+Math.round(Math.sin(j*2.4)*r)
const delta=depth[yy*width+xx]-z
if(delta>r*.0042&&delta<.56)ao+=.011
}
}
let contact=0
if(id<2)for(let j=0;j<items.length;j++){
const dx=wx-(j-(items.length-1)*.5)*3.61+(items[j][0]===3?.39:0)
contact+=.17*Math.exp(-1.8*dx*dx-5*wz*wz)+.17*Math.exp(-5*dx*dx-24*wz*wz)
}
for(let k=0;k<3;k++){
const light=id<2?1-contact-shadow*.14:fill+key*(1-shadow)-ao
buf[3*p+k]=Math.min(255,Math.max(0,rgb[k]*light+ (id<2?0:rim+[3,3,6][k])))
}
}
const r=spawnSync('ffmpeg',['-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',width+'x'+height,'-i','-','-vf','scale=iw/2:ih/2:flags=lanczos','-frames:v','1','../../../../reports/spy-v2/market/'+name+'.png'],{input:buf})
if(r.status)throw new Error(r.stderr.toString())
}
shot('cast',[[0,{yaw:.15,look:.74}],[1,{yaw:.35,look:.92}],[2,{yaw:-.24,look:-.6}],[3,{yaw:-.17,look:-.88}]])
shot('motion',[[0,{yaw:.41,look:-.84}],[0,{yaw:.41,look:1,turn:.28}],[0,{yaw:.41,look:1,open:.37}],[2,{yaw:1.12,look:.83,open:.31}]],.054)
