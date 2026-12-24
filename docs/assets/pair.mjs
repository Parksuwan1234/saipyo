// Two names in a response ≠ thumbs-up from a viewer. All weights use the same 4-week window.
export const pairId = (u,v) => u<v ? u+'-'+v : v+'-'+u

export function booth(data){
  const movies = new Map(data.films.map(x=>[x.key,x]))
  const pairs = new Map(data.links.map(x=>[pairId(x.a,x.b),x]))
  const link = (a,b) => pairs.get(pairId(a,b))
  const keys=[...movies.keys()].sort()
  // Jaccard over sets of model answers. The +3 puts a small brake on one-off matches.
  function affinity(a,b){
    const n=link(a,b)?.n || 0
    if(!n) return 0
    return n/(movies.get(a).n + movies.get(b).n - n + 3)
  }
  function rate(route,kind){
    const joins=route.slice(1).map((x,i)=>link(route[i],x)).filter(Boolean)
    const w=joins.map(e=>affinity(e.a,e.b))
    return {kind,mid:route.slice(1,-1),joins,weak:joins.some(e=>e.n<2),
      low:Math.min(...w),avg:w.reduce((a,b)=>a+b,0)/w.length}
  }
  function compare(a,b){
    return Number(a.weak)-Number(b.weak)||b.low-a.low||b.avg-a.avg||
      a.mid.join('.').localeCompare(b.mid.join('.'))
  }
  function select(a,b,seen=new Set()){
    if(!movies.has(a)||!movies.has(b))return []
    // Canonical direction makes the two seats equal, even on exact ties.
    if(b<a) return select(b,a,seen).map(r=>({...r,mid:[...r.mid].reverse(),joins:[...r.joins].reverse()}))
    const pool=keys.filter(x=>x!==a&&x!==b&&!seen.has(x))
    if(a===b) return pool.filter(x=>link(a,x)).map(x=>{
      const r=rate([a,x],'same'); return {...r,mid:[x]}
    }).sort(compare)
    const direct=pool.filter(x=>link(a,x)&&link(x,b))
      .map(x=>rate([a,x,b],'one')).sort(compare)
    if(direct.length) return direct
    const left=pool.filter(x=>link(a,x)),right=pool.filter(x=>link(x,b))
    const relay=[]
    for(const x of left) for(const y of right) if(x!==y&&link(x,y))relay.push(rate([a,x,y,b],'relay'))
    if(relay.length) return relay.sort(compare)
    const swaps=[]
    for(const x of left) for(const y of right) if(x!==y)swaps.push(rate([a,x,y,b],'swap'))
    if(swaps.length) return swaps.sort(compare)
    // If the original two are linked only to one another, don't invent a third.
    if(!seen.size&&link(a,b)){
      const r=rate([a,b],'duo')
      return [{...r,mid:[a,b]}]
    }
    return []
  }
  return {movies,link,affinity,select}
}
export function startAt(t=Date.now()) {
  // Next evening in Korea, including today up to 20:50.
  const k=new Date(t+32400000)
  if(k.getUTCHours()*60+k.getUTCMinutes()>=1250) k.setUTCDate(k.getUTCDate()+1)
  return k.toISOString().slice(0,10)+'T21:00'
}
function fold(s){let out='',n=0;for(const c of s){
  const width=new TextEncoder().encode(c).length
  if(n+width>73){out+='\r\n ';n=1}
  n+=width;out+=c
}return out}
export function calendar(name,slot,url,now=Date.now(),label='둘이 보는 영화'){
  if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(slot)) throw Error('시간을 다시 선택해 주세요.')
  const begin=new Date(slot+':00+09:00')
  if(!Number.isFinite(begin.valueOf())||new Date(+begin+32400000).toISOString().slice(0,16)!==slot)throw Error('날짜를 다시 선택해 주세요.')
  const stamp=t=>new Date(t).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')
  const esc=s=>s.replace(/[\\;,]/g,m=>'\\'+m).replace(/\r?\n/g,'\\n').replace(/\r/g,'')
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Saipyo//Cinema//KO','CALSCALE:GREGORIAN','BEGIN:VEVENT',
    'UID:'+stamp(begin)+'-'+String(now)+'@saipyo.local','DTSTAMP:'+stamp(now),'DTSTART:'+stamp(begin),
    'SUMMARY:'+esc(label+' · '+name),'DESCRIPTION:'+esc('사이표에서 고른 영화입니다. 상영 시간과 시청처는 별도 확인해 주세요.\n'+url),
    'END:VEVENT','END:VCALENDAR',''].map(fold).join('\r\n')
}
export function slotKo(slot){
 return Number(slot.slice(5,7))+'월 '+Number(slot.slice(8,10))+'일 '+slot.slice(11,16)+' (한국 시간)'
}
