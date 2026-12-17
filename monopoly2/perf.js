import {appendFile,rename,stat} from 'node:fs/promises'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'

// Never serialize an incoming packet directly or use a seat credential for correlation.
const states=['drag','zoom','follow','repaint','settle','walk','scene','idle']
export function performanceLog(directory){
  const file=join(directory,'frames.jsonl'),limit=2*1024*1024
  let queue=Promise.resolve(),size,waiting=0
  return (ws,msg)=>{
    const now=Date.now()
    if(waiting>128 || now-(ws.frameTime||0)<80 || !Array.isArray(msg.rows))return
    ws.frameTime=now
    const rows=[]
    for(const row of msg.rows.slice(0,states.length)){
      if(!Array.isArray(row)||row.length!==5||!states.includes(row[0])||
         !row.slice(1).every(x=>Number.isFinite(x)&&x>=0&&x<1e8))continue
      const [state,n,fps,p95,max]=row
      rows.push({state,n,fps,p95,max})
    }
    if(!rows.length)return
    const num=v=>Number.isFinite(v)&&v>=0&&v<1e5?v:0
    const renderer=typeof msg.renderer==='string'?msg.renderer.replace(/[\x00-\x1f]/g,'').slice(0,220):''
    const webgl=/swiftshader|llvmpipe|softpipe|software|basic render|\bwarp\b/i.test(renderer)?'software':
      /nvidia|intel|radeon|apple m|adreno|mali|geforce/i.test(renderer)?'hardware-likely':'unknown'
    const line=JSON.stringify({at:new Date(now).toISOString(),client:ws.frameID??=randomUUID().slice(0,12),
      reason:msg.reason==='drag'?'drag':'interval',hz:num(msg.hz),width:num(msg.width),height:num(msg.height),dpr:num(msg.dpr),
      os:['Windows','macOS','iOS','Android','Linux'].includes(msg.os)?msg.os:'other',
      browser:/^(Chrome|Edge|Firefox|Safari) [0-9]{1,4}$/.test(msg.browser)?String(msg.browser):'other',
      renderer,webgl,rows})+'\n'
    waiting++
    queue=queue.then(async()=>{
      if(size==null)size=await stat(file).then(s=>s.size,e=>{if(e.code==='ENOENT')return 0;throw e})
      const bytes=Buffer.byteLength(line)
      if(size+bytes>limit){await rename(file,file+'.1');size=0}
      await appendFile(file,line,{mode:0o600})
      size+=bytes
    }).catch(e=>{size=undefined;console.error('Frame log',e.code)}).finally(()=>waiting--)
  }
}
