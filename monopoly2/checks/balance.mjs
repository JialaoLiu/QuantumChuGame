// Run the production rules with the tools/sim.mjs decision time.
import { Game, defaultLimit, choices } from '../game.js'
const runs = Number(process.argv[2] || 400)
const winners = g => g.phase.winners ?? [g.phase.winner]
const stats = (a) => {
  a.sort((x, y) => x - y)
  return [
    a.reduce((x, y) => x + y, 0) / a.length,
    (a[Math.floor((a.length - 1) / 2)] + a[Math.floor(a.length / 2)]) / 2,
  ].map((n) => +(n / 60000).toFixed(2))
}
for (const mode of process.argv.slice(3).filter((mode) => mode !== 'compare' && mode !== 'bank' && mode !== 'pace' && mode !== 'econ' && mode !== 'duel' && mode !== 'survival'))
  for (const n of [2, 4, 5, 8]) {
    const times = [],
      first = []
    const wins = { time: 0, skill: 0, idle: 0, hold: 0, buy: 0, spend: 0, normal: 0 }
    const peaks = { hold: [], buy: [], spend: [], normal: [] }
    for (const group in wins)
      for (let j = 0; j < runs; j++) {
        const seat = j % n,
          g = new Game(mode, [...'ABCDEFGH'].slice(0, n), { duelRound: 0, online: () => true, publish() {} })
        let ms = 0,
          peak = 0,
          exit
        g.show = async (kind, text, t = 1050, data = {}, dec) => {
          if (g.round > 5000) throw Error('Observation limit')
          const idle = group === 'idle' && data.actor === seat
          ms += dec && !idle ? 2500 : t
          if (kind === 'broke') exit ??= ms
          peak = Math.max(peak, g.players[seat].items.length)
          if (!dec) return
          if (peaks[group]) {
            if (data.actor === seat) {
              if (data.shop && ['buy', 'spend'].includes(group)) return dec.options[0][1]
              if (
                ['hold', 'buy'].includes(group) &&
                dec.options.some((o) => o[1] === 'roll') &&
                g.players[seat].items.length < 6
              )
                return 'roll'
            }
            return dec.bot
          }
          if (idle) return dec.auto
          if (Math.random() < (group === 'skill' && data.actor !== seat ? 0.5 : 0.1)) {
            const opts = dec.options
            if (opts.some((o) => o[1] === 'roll')) return 'roll'
            return opts[Math.floor(Math.random() * opts.length)][1]
          }
          return dec.bot
        }
        await g.run()
        if (!g.phase.winningSites && (g.alive.length !== 1 || !exit)) throw Error('Invalid finish')
        if (peaks[group]) peaks[group].push(peak)
        if (winners(g).includes(seat)) wins[group]++
        if (group === 'time') {
          times.push(ms)
          if(exit!=null)first.push(exit)
        }
      }
    console.log(
      mode,
      n,
      runs,
      stats(times),
      stats(first),
      wins,
      Object.values(peaks).map((a) => [a.filter((x) => x >= 6).length, Math.max(...a)]),
    )
  }

// Compare equal policies with and without the Shanghai bank payment.
if (process.argv.includes('bank')) {
  for (const n of [5, 2, 4, 8]) for (const payout of [false, true]) {
    const times = [], first = []
    let trails = 0, wins = 0, payments = 0, timed = 0, limitedWins = 0, limitedMs = 0
    for (let j = 0; j < runs; j++) {
      const g = new Game('std', [...'ABCDEFGH'].slice(0, n), { duelRound: 0, online: () => true, publish() {} })
      if (!payout) Object.defineProperty(g,'bankAward',{value:0})
      let ms = 0, trailer, exit, limitedWinner, stop
      Object.defineProperty(g, 'expired', {
        get() {
          if (!stop && ms >= 3600000) {
            limitedWinner = g.ranking()[0].i
            stop = ms
          }
          return false
        },
      })
      g.show = async (kind, text, t = 1050, data = {}, dec) => {
        if (g.round > 5000) throw Error('Observation limit')
        if (g.round === 11 && g.turn === 0 && trailer === undefined) {
          const order = g.ranking()
          trailer = g.alive.length === n && g.worth(order.at(-1)) < g.worth(order.at(-2)) ? order.at(-1).i : -1
        }
        if (data.bankAt != null) payments++
        ms += dec ? 2500 : t
        if (kind === 'broke') exit ??= ms
        if (!dec) return
        if (Math.random() >= 0.1) return dec.bot
        if (dec.options.some((o) => o[1] === 'roll')) return 'roll'
        return dec.options[Math.floor(Math.random() * dec.options.length)][1]
      }
      await g.run()
      if (trailer >= 0) {
        trails++
        if (winners(g).includes(trailer)) wins++
        if (limitedWinner==null ? winners(g).includes(trailer) : trailer===limitedWinner) limitedWins++
      }
      if (stop) timed++
      limitedMs += stop ?? ms
      times.push(ms)
      if(exit!=null)first.push(exit)
    }
    console.log({
      n, payout, runs, times: stats(times), first: stats(first),
      wins, trails, payments, timed, limitedWins, mean60: limitedMs / runs / 60000,
    })
  }
}

// Run both clocks over the same actions, isolating animation time from game rules.
if (process.argv.includes('pace')) {
  for (const mode of ['std','fast'])for(const n of [2,4,5,8]){
    const rows=[]
    for(let j=0;j<runs;j++){
      const g=new Game(mode,[...'ABCDEFGH'].slice(0,n),{online:()=>true,publish(){}})
      const now={ms:0}, old={ms:0}

      g.show = async (kind, text, ms = 1050, h = {}, decision) => {
        if (g.round > 5000) throw Error('Observation limit')
        if (decision) {
          now.ms += g.std?4500:3500
          old.ms += g.std?4500:3500
          if (Math.random() >= 0.1) return decision.bot
          if (decision.options.some(o => o[1] === 'roll')) return 'roll'
          return decision.options[Math.floor(Math.random() * decision.options.length)][1]
        }
        let before = ms
        if (kind === 'dice') before = 1500 + (h.restricted ? 650 : 0)
        else if (h.controlled) before = 1100
        else if (text.startsWith('遇到路障') || text.includes('红包到账') || text.includes('已补税') || text.includes('现金不足，未购买')) before = 0
        else if (h.scene === 'rent') before = h.large ? 1500 : 1000
        else if (h.scene === 'point') before = h.waived === undefined ? ms : 2400
        else if (h.scene === 'sell') before = Math.min(500, Math.floor(4000 / h.salesCount))
        else if (kind === 'card') before = 1230
        else if (kind === 'news' && ms === 2300) before=1500
        else if (kind === 'news' && ms === 2350) before = 1700
        else if (kind === 'result' && !h.scene) {
          if(h.drawn) before=1600
          else if (h.bankAt != null) before = h.bankAt===0 ? 750 : 850
          else if (text.includes('经过起点')) before = 750
          else if (text.includes('被拆掉一层')) before = 1150
          else if (h.due != null) before = 950
          else if (text.includes('现金不足，开始变卖')) before = 0
          else if ([1800,1850,1900,2850].includes(ms)) before = 1050
        }
        now.ms += ms
        old.ms += before
        if (kind === 'broke') for (const c of [old, now]) c.first ??= c.ms
      }
      await g.run()
      rows.push({old,now})
    }
    console.log(mode,n,stats(rows.map(x=>x.old.ms)),stats(rows.map(x=>x.now.ms)),stats(rows.map(x=>x.now.ms-x.old.ms)))
  }
}

// Compare income schedules without changing rules for the players in the server.
if (process.argv.includes('econ')) {
  const scenarios = {
    low: [4000, [1,2,3,5,8,12,18,25,35]],
    mid: [6000, [1,2,4,8,14,24,40,64,96]],
    rich: [8000, [1,2,5,10,20,35,60,96,150]],
    speed: [6000,[1,2,4,8,14,24,40,64,96],18],
    boost: [7000,[1,2,4,8,14,24,40,64,96],16],
    sprint: [6500,[1,2,4,8,14,24,40,64,96],14],
    live: null,
    std: null,
  }
  for (const name of (process.env.PLANS || 'low,mid,rich').split(',')) {
    for (const count of (process.env.SEATS || '5,8').split(',').map(Number)) {
      const cases = [], stages = {}, plan = scenarios[name]
      const sum = (key) => cases.reduce((s,row)=>s+row[key],0)
      const median = a => a.sort((x,y)=>x-y)[Math.floor(a.length/2)]
      for (let j = 0; j < runs; j++) {
        const g = new Game(name === 'std' ? 'std' : 'fast', [...'ABCDEFGH'].slice(0,count),
          {online:()=>true,publish(){}})
        if (plan) Object.defineProperty(g,'bonus',{get(){
          const interval=plan[2]?Math.min(4,plan[2]/count):4
          return plan[0]*plan[1][Math.min(plan[1].length-1,Math.floor((g.round-1)/interval))]
        }})
        let ms = 0, first, leader, trailing, capped
        const row = {mid:0,high:0,lead:0,cards:0,bought:0,rents:0,survived:0,large:0,largeSurv:0}
        Object.defineProperty(g,'expired',{get(){
          const order = g.ranking()
          if(g.worth(order[0]) > g.worth(order[1])){
            if(leader!=null && leader!==order[0].i)row.lead++
            leader=order[0].i
          }
          if (g.round===10 && g.alive.length===count && g.worth(order.at(-1))<g.worth(order.at(-2))) trailing=order.at(-1).i
          if(g.round+1>=defaultLimit(g.mode,count) && !capped)
            capped={ms,first,winner:order[0].i,cards:row.cards+row.bought}
          return !!capped
        }})
        g.show=async (kind,text,t=1050,h={},dec)=>{
          if(g.round>500)throw Error('Long game')
          ms += dec?(g.std?4500:3500):t
          if(kind==='broke')first??=ms
          if(h.drawn)row.cards+=h.drawn
          if(h.scene==='rent'){
            const paid=Math.abs(h.amt)
            const stage = g.std ? g.mult : g.round
            const bin = stages[stage]??={amounts:[],ok:0}
            bin.amounts.push(h.due)
            row.rents++
            if(paid>=20000 && paid<100000)row.mid++
            if(paid>=100000)row.high++
            if(h.due>=100000)row.large++
            if(paid===h.due){row.survived++;bin.ok++;if(h.due>=100000)row.largeSurv++}
          }
          if(!dec)return
          const value=Math.random()<.9?dec.bot:dec.options.some(o=>o[1]==='roll')?'roll':dec.options[Math.floor(Math.random()*dec.options.length)][1]
          if(h.shop && value)row.bought++
          return value
        }
        await g.run()
        row.finish=ms
        row.first=first
        row.wait=first?ms-first:0
        row.time=capped?.ms??ms
        row.delay=capped?(capped.first?capped.ms-capped.first:0):row.wait
        row.actualCards=row.cards+row.bought
        row.last=Number(trailing!=null)
        row.comeback=Number(winners(g).includes(trailing))
        cases.push(row)
      }
      const result = Object.fromEntries(['finish','first','wait','time','delay'].map(k=>[k,+(median(cases.map(r=>r[k]))/60000).toFixed(2)]))
      for(const k of ['mid','high','lead','cards','bought','actualCards','rents'])result[k]=+(sum(k)/runs/(['cards','bought','actualCards'].includes(k)?count:1)).toFixed(2)
      console.log(name,count,JSON.stringify({...result,survive:sum('survived')/sum('rents'),large:sum('largeSurv')/sum('large'),last:[sum('comeback'),sum('last')]}))
      console.log(JSON.stringify(Object.entries(stages).map(([key,b])=>[+key,b.amounts.length,median(b.amounts),b.amounts.at(-1),Math.round(100*b.ok/b.amounts.length)])))
    }
  }
}

if (process.argv.includes('duel')) {
  const sets = {
    quick:[0,1,2].map(i=>['fast',10000,i]),
    presets:['std','fast'].flatMap(m=>[0,1,2].map(i=>[m,m==='std'?60000:10000,i])),
    capital:[20000,30000,40000,50000,60000,80000].map(v=>['std',v]),
    long: [['std',40000,105],['std',40000,110],['fast',10000,30]],
    test: ['std','fast'].flatMap(m=>[[1.5,6],[1.6,5],[2,4]].map(([r,d])=>[m,m==='std'?60000:10000,null,r,d])),
    funds: [['std',40000],['std',400000],['std',60000],['fast',10000],['fast',12500]],
    duel: ['std','fast'].flatMap(mode=>[[1.5,6],[1.6,5],[2,4]].map(([r,k])=>[mode,mode==='std'?40000:10000,30,r,k])),
    clocks: [['std',40000,60],['std',40000,45],['fast',10000,60]],
  }
  for (const [mode,capital,roundChoice,growth=1.5] of sets[process.env.SET||'funds']) for(const n of (['presets','quick'].includes(process.env.SET)?[2,3,4,5,6,7,8]:[2,4,5,8])){
    const all=[]
    const limit=['presets','quick'].includes(process.env.SET)?choices(mode,n)[roundChoice]:roundChoice??defaultLimit(mode,n)
    for(let j=0;j<runs;j++){
      const g=new Game(mode,[...'ABCDEFGH'].slice(0,n),{duelRound:limit,online:()=>true,publish(){}})
      if(!['presets','quick'].includes(process.env.SET)){
        g.growth=growth
        for(const p of g.players)p.cash=capital
      }
      let ms=0,first,begin,lead,tail,mid,lastLead,changes=0
      let bills=0,paid=0
      const lap=[],dry=[],cards=[],miss=[],poor=[],bought=[]
      g.duelRound=limit
      g.show=async(kind,text,t=1050,h={},d)=>{
        if(!mid && ms>=1800000)mid=g.ranking()[0].i+1
        if(h.scene==='rent'){
          if(!g.duel){bills++;if(Math.abs(h.amt)===h.due)paid++}
          const front=g.ranking()[0].i
          if(front!==lastLead&&lastLead!=null)changes++
          lastLead=front
        }
        if(g.duel>500)throw Error('Stall')
        if(h.showdown){
          begin=ms
          const order=g.ranking().filter(p=>!p.out)
          if(g.worth(order[0])!==g.worth(order[1]))lead=order[0].i
          if(g.worth(order.at(-1))!==g.worth(order.at(-2)))tail=order.at(-1).i
        }
        if(h.bankAt!=null&&!lap[g.turn])lap[g.turn]=[bought[g.turn]||0,g.players[g.turn].cash-(g.std?3000*g.index:g.bonus),g.round]
        if(text.includes(' 买下')&&!lap[g.turn])bought[g.turn]=(bought[g.turn]||0)+1
        if(text.includes('未购买')&&!lap[g.turn])miss[g.turn]=1
        if(h.bankAt!=null && lap[g.turn][1]<3000)poor[g.turn]=1
        if(h.drawn)cards.push(h.drawn)
        for(const p of g.players)if(!lap[p.i]&&p.cash<(g.std?3000:1000))dry[p.i]??=g.round
        ms+=d?Number(process.env.THINK || (g.std?4500:3500)):t
        if(kind==='broke')first??=ms
        if(!d)return
        const v=Math.random()<.9?d.bot:d.options.some(o=>o[1]==='roll')?'roll':d.options[Math.floor(Math.random()*d.options.length)][1]
        if(h.shop&&v)cards.push(1)
        return v
      }
      await g.run()
      if(!g.phase.winningSites && g.alive.length!==winners(g).length)throw Error('survivors')
      all.push({bills,paid,changes,mid:mid?+(winners(g).includes(mid-1)):null,miss:miss.filter(Boolean).length,poor:poor.filter(Boolean).length,ms,first,wait:first==null?null:ms-first,round:g.duel,duel:begin?ms-begin:null,lead:lead==null?null:+(winners(g).includes(lead)),tail:tail==null?null:+(winners(g).includes(tail)),lap,dry,cards:cards.reduce((a,b)=>a+b,0)/n})
    }
    const values=k=>all.map(x=>x[k]).filter(v=>v!=null)
    const mean=a=>+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(2)
    const lap=all.flatMap(x=>x.lap.filter(Boolean)),dry=all.flatMap(x=>x.dry.filter(Boolean)),d=values('duel')
    console.log(mode,n,capital,limit,growth,JSON.stringify({games:runs,coverage:values("paid").reduce((a,b)=>a+b,0)/values("bills").reduce((a,b)=>a+b,0),mid:mean(values('mid')),changes:mean(values('changes')),miss:values('miss').reduce((a,b)=>a+b,0),poor:values('poor').reduce((a,b)=>a+b,0),lap:lap.length,buy:mean(lap.map(x=>x[0])),cash:mean(lap.map(x=>x[1])),low:dry.length,when:mean(dry),time:stats(values('ms')),first:stats(values('first')),wait:stats(values('wait')),entered:d.length,rounds:mean(values('round').filter(Boolean)),duel:stats(d),top:mean(values('lead')),last:mean(values('tail')),cards:mean(values('cards'))}))
  }
}

// Each trial uses fresh crypto randomness. Compare the old self-bill bug in isolation.
if (process.argv.includes('survival')) {
  const {readFileSync}=await import('node:fs')
  const old=readFileSync(new URL('../game.js',import.meta.url),'utf8')
    .replace("'./pilot.js'","'"+new URL('../pilot.js',import.meta.url).href+"'")
    .replace("'./board.js'","'"+new URL('../board.js',import.meta.url).href+"'")
    .replace('if (to === p) return','')
    .replace('if (waived) return','if (waived && payer!==other) return')
    .replace('if (payer.items.includes(\'free\'))','if (payer!==other && payer.items.includes(\'free\'))')
  const Legacy=(await import('data:text/javascript;base64,'+Buffer.from(old).toString('base64'))).Game
  const pct=(a,q)=>a.slice().sort((a,b)=>a-b)[Math.floor(q*a.length)]
  const avg=a=>+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(3)
  for(const cap of (process.env.CAPS||'-1,0,30000,60000,100000').split(',').map(Number))for(const n of [2,4,5,8]){
    const a=[]
    for(let j=0;j<runs;j++){
      const g=new (cap<0?Legacy:Game)('std',[...'ABCDEFGH'].slice(0,n),{online:()=>true,publish(){}})
      Object.defineProperty(g,'creditLimit',{value:cap===1?g.creditLimit:Math.max(0,cap)})
      const row={turns:[],early:'',mid:0,high:0,loan:0,redirect:0,entered:0}
      let ms=0,prior,begin,leader,last,top,front,changes=0
      const recent=g.players.map(()=>[])

      g.show=async(kind,text,t=1050,h={},d)=>{
        if(g.duel>500)throw Error('stall')
        if(!top&&ms>=1800000)top=g.ranking()[0].i+1
        if(h.showdown){
          begin=ms;row.entered=1
          const order=g.ranking().filter(p=>!p.out)
          if(g.worth(order[0])!==g.worth(order[1]))leader=order[0].i
          if(g.worth(order.at(-1))!==g.worth(order.at(-2)))last=order.at(-1).i
        }
        if(h.advance)row.loan++
        if(h.scene==='point'&&h.waived)row.redirect++
        if(h.due!=null){
          const amounts=recent[h.target]
          if(h.scene==='rent'){
            if(-h.amt>=100000)row.high++
            else if(-h.amt>=20000)row.mid++
            const id=g.ranking()[0].i
            if(front!=null&&front!==id)changes++
            front=id
            amounts.push([g.round,h.due])
          }
          prior=h.target===h.transfer?'self':h.scene!=='rent'?'fine':h.target!==h.visitor?'third':amounts.filter(([r,x])=>g.round-r<=2&&x>=10000).length>=2?'repeat':h.due>=10000?'big':'other'
        }
        ms+=d?4500:t
        if(kind==='broke'){
          if(!row.turns.length){row.early=prior;row.final=+!!g.duel}
          row.turns.push(ms)
        }
        if(!d)return
        return h.rescue||Math.random()<.9?d.bot:d.options.some(o=>o[1]==='roll')?'roll':d.options[Math.floor(Math.random()*d.options.length)][1]
      }
      await g.run()
      if(!g.phase.winningSites && g.alive.length!==winners(g).length)throw Error('unfinished')
      row.turns.push(ms)
      row.frac=row.turns.map(t=>Math.round(1000*t/ms)/10)
      row.time=ms;row.first=row.turns[0];row.wait=ms-row.first;row.duel=begin?ms-begin:null
      row.rounds=g.duel||null;row.changes=changes
      for(const [k,v] of [['leader',leader],['last',last],['front',top?top-1:null]])row[k]=v==null?null:+(winners(g).includes(v))
      a.push(row)
    }
    const vals=k=>a.map(r=>r[k]).filter(x=>x!=null)
    const early=a.filter(x=>x.first<x.time*2/3)
    const risk={}
    for(const r of early)risk[r.early]=(risk[r.early]||0)+1
    console.log(cap,n,JSON.stringify({runs,early:early.length,risk,
      ...Object.fromEntries(['time','first','wait','duel'].map(k=>[k,stats(vals(k))])),
      ...Object.fromEntries(['loan','final','entered','leader','last','rounds','front','mid','high','changes','redirect'].map(k=>[k,avg(vals(k))])),
      frac:Array.from({length:n},(_,i)=>[.5,.1].map(q=>pct(a.map(r=>r.frac[i]),q)))}))
  }
}
// Compare original and adjusted tables with the same policy and decision budget.
if (process.argv.includes('compare')) {
  const Engine=process.env.BASELINE?(await import(process.env.BASELINE)).Game:Game
  const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)]
  for(const mode of (process.env.MAPS||'std,fast').split(','))for(const n of (process.env.SEATS||'2,5,8').split(',').map(Number)){
    const times=[],firsts=[],bills=[],days=[]
    let eliminated=0,jail=0,hospital=0,chance=0,tails=0,wins=0,rent=0,top=0,fully=0,entered=0
    for(let j=0;j<runs;j++){
      const g=new Engine(mode,[...'ABCDEFGH'].slice(0,n),{online:()=>true,publish(){}})
      let ms=0,first,tail
      const charge=g.charge.bind(g)
      g.charge=async(p,amount,to,...rest)=>{
        await charge(p,amount,to,...rest)
        if(p.out && to)rent++
      }
      g.show=async(kind,text,t=1050,h={},d)=>{
        if(h.facility==='hospital')hospital++
        if(h.facility==='jail')jail+=h.transport.length
        if(!g.std && h.approach!=null && ['arrest','redirect','revenge'].includes(h.scene))jail+=h.scene==='revenge'?2:1
        if(kind==='card')chance++
        if(g.duel>500 || g.round>1000)throw Error('Game stalled')
        if(h.showdown){
          entered++
          const order=g.ranking().filter(p=>!p.out)
          if(g.worth(order.at(-1))<g.worth(order.at(-2)))tail=order.at(-1).i
        }
        if(h.scene==='rent'){
          const actual=Math.abs(h.amt)
          top=Math.max(top,actual)
          if(g.duel){bills.push(actual);if(actual===h.due)fully++}
        }
        ms+=d?(g.std?4500:3500):t
        if(kind==='broke')first??=ms
        if(!d)return
        return Math.random()<.9?d.bot:d.options.some(o=>o[1]==='roll')?'roll':d.options[Math.floor(Math.random()*d.options.length)][1]
      }
      await g.run()
      if(!g.phase.winningSites && (g.alive.length!==winners(g).length||(!first&&winners(g).length===1)))throw Error('Bad finish')
      eliminated+=n-g.alive.length
      if(g.duel)days.push(g.duel)
      if(tail!=null){tails++;if(winners(g).includes(tail))wins++}
      times.push(ms);if(first!=null)firsts.push(first)
    }
    const ratio=(x,y)=>+(100*x/y).toFixed(2)
    const avg=(xs,unit=1)=>+(xs.reduce((a,b)=>a+b,0)/xs.length/unit).toFixed(1)
    console.log(mode,n,JSON.stringify({runs,meanMinutes:avg(times,60000),meanFirst:avg(firsts,60000),meanDays:avg(days),past20:days.filter(n=>n>20).length,days:median(days),jail:jail/runs/n,hospital:hospital/runs/n,chance:chance/runs/n,minutes:+(median(times)/60000).toFixed(1),first:+(median(firsts)/60000).toFixed(1),entered,tails,wins,comeback:ratio(wins,tails),rent:ratio(rent,eliminated),top,fully:ratio(fully,bills.length)}))
  }
}
