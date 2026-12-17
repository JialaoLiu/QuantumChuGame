// Only embedded by an opted-in server. Keep sampling allocation-free.
framesProbe=(()=>{
  const ua=navigator.userAgent
  const os=/Windows/.test(ua)?'Windows':/Android/.test(ua)?'Android':/iPhone|iPad/.test(ua)?'iOS':/Mac/.test(ua)?'macOS':/Linux/.test(ua)?'Linux':'other'
  const match=ua.match(/Edg(?:A|iOS)?\/(\d+)/)||ua.match(/(Chrome|CriOS|Firefox|Version)\/(\d+)/)
  const browser=match?(match.length===2?'Edge':({CriOS:'Chrome',Version:'Safari'}[match[1]]||match[1]))+' '+match.at(-1):'other'
  let renderer='unavailable'
  const probe=()=>{
    try{
      const gl=document.createElement('canvas').getContext('webgl')
      if(!gl)return
      const debug=gl.getExtension('WEBGL_debug_renderer_info')
      renderer=gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL||gl.RENDERER)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }catch{}
  }
  if(window.requestIdleCallback)requestIdleCallback(probe,{timeout:2500})
  else setTimeout(probe,1000)
  const cinematic=new Set(["dice","card","broke","news","intro","lineup"])
  const bins={},cadence=new Uint32Array(501)
  for(const key of ['idle','drag','zoom','follow','repaint','settle','walk','scene'])
    bins[key]={counts:new Uint32Array(2002),n:0,total:0,max:0}
  let last=0,zoomUntil=0,drag=false,ending=false,paint='',samples=0
  function flush(reason){
    if(socket?.readyState!==1 || socket.bufferedAmount>32768)return
    const rows=[]
    for(const [name,b] of Object.entries(bins)){
      if(!b.n)continue
      let i=0,left=Math.ceil(.95*b.n)
      while(i<2001 && (left-=b.counts[i])>0)i++
      rows.push([name,b.n,Math.round(10000*b.n/b.total)/10,i===2001?Math.round(b.max):i>1000?500+(i-1000)*10:i/2,Math.round(b.max*10)/10])
      b.counts.fill(0);b.n=b.total=b.max=0
    }
    let i=1,n=Math.ceil(samples*.2)
    while(i<500 && (n-=cadence[i])>0)i++
    // Average the dominant fast cluster to suppress timer jitter.
    let count=0,total=0
    for(let j=Math.floor(i*.86);j<=Math.min(500,Math.ceil(i*1.14));j++){
      count+=cadence[j];total+=cadence[j]*j
    }
    if(rows.length)send({type:'frames',reason,rows,hz:count?Math.round(10000*count/total):0,width:innerWidth,height:innerHeight,dpr:devicePixelRatio,browser,os,renderer})
  }
  function frame(now){
    const h=snapshot?.phase,dt=now-last
    if(last && dt>0 && !document.hidden){
      const state=paint || (zoomUntil>last?'zoom':drag?'drag':h?.kind==='walk'?'walk':
        h?.scene || h?.rolls || cinematic.has(h?.kind) || h?.bankAt!=null || h?.amt!=null?'scene':camBusy?'follow':'idle')
      const b=bins[state]
      b.n++;b.total+=dt;b.max=Math.max(b.max,dt)
      b.counts[dt<=500?Math.round(dt*2):Math.min(2001,1000+Math.round((dt-500)/10))]++
      if(dt>=2&&dt<=50){cadence[Math.round(dt*10)]++;samples++}
    }
    last=now;paint=''
    if(ending){ending=drag=false;flush('drag')}
    requestAnimationFrame(frame)
  }
  document.addEventListener('visibilitychange',()=>{last=0;drag=ending=false;paint=''})
  requestAnimationFrame(frame)
  setInterval(()=>flush('interval'),15000)
  return {move(pinch){drag=true;if(pinch)zoomUntil=performance.now()+90},
    wheel(){zoomUntil=performance.now()+180},up(){if(drag)ending=true},
    redraw(sharp){paint=sharp?'settle':'repaint'}}
})()
