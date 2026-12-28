// Only use a two-night route when the unfiltered four-week graph has
// NO common neighbour. A personal skip never turns into a corpus fact.
import {booth,calendar} from './pair.mjs'
const theatres=new WeakMap()
function room(box) {
 if(!theatres.has(box))theatres.set(box,booth(box.edition))
 return theatres.get(box)
}
export function optionsForTwo(box,a,b,off=[]) {
 if(!box.films.has(a)||!box.films.has(b)||a===b||box.all.both(a,b).length)return []
 // Keep the old cinema's symmetric tie-breaker. Never treat an unlinked
 // pair of films ("swap") or a directly adjacent pair as a three-link route.
 const skip=new Set(off)
 return room(box).select(a,b).filter(p=>p.kind==='relay'&&!p.mid.some(k=>skip.has(k)))
  .map(({mid:[x,y]})=>({a,x,y,b,reverse:false}))
}
export function isRoute(box,row) {
 if(!row||typeof row.reverse!=='boolean')return false
 const {a,x,y,b}=row
 return new Set([a,x,y,b]).size===4&&[a,x,y,b].every(k=>box.films.has(k))&&
  !box.all.both(a,b).length&&!!box.all.link(a,x)&&!!box.all.link(x,y)&&!!box.all.link(y,b)
}
export const inOrder=row=>row.reverse?[row.y,row.x]:[row.x,row.y]
export function nightsHash(box,row) {
 if(!isRoute(box,row))throw RangeError('두 편의 연결부터 확인해 주세요.')
 return '#two/'+box.edition.week+'/'+[row.a,row.x,row.y,row.b].map(k=>k.slice(1)).join('')+'/'+Number(row.reverse)
}
export function readNights(box,hash) {
 const m=/^#two\/(\d{4}-\d\d-\d\d)\/(\d\d)(\d\d)(\d\d)(\d\d)\/([01])$/.exec(hash)
 if(!m||m[1]!==box.edition.week)return null
 const row={a:'f'+m[2],x:'f'+m[3],y:'f'+m[4],b:'f'+m[5],reverse:m[6]==='1'}
 return isRoute(box,row)?row:null
}
// A common film need not sit on a certain side, even though the two
// endpoint neighbour sets are disjoint in our empty-state use case.
export function requiredTitle(rows) {
 if(rows.length<2)return null
 return [rows[0].x,rows[0].y].find(k=>rows.every(r=>r.x===k||r.y===k))??null
}
export function afterSkip(rows,skips) {
 const off=new Set(skips)
 return rows.filter(({x,y})=>!off.has(x)&&!off.has(y))
}
// Called at build time. Count unordered endpoint pairs, NOT distinct films,
// audience members or answers. Each example is recalculated on a new edition.
export function nightsCensus(box) {
 let pairs=0,blank=0,both=0,unique=0,paths=0,best=null,forced=0,focus=null
 const tally=new Map()
 for(let i=0;i<box.ids.length;i++)for(let j=i+1;j<box.ids.length;j++){
  const a=box.ids[i],b=box.ids[j]
  pairs++
  if(box.all.both(a,b).length)continue
  blank++
  const rows=optionsForTwo(box,a,b)
  if(!rows.length)continue
  both++;paths+=rows.length
  const must=requiredTitle(rows)
  if(must){
   forced++
   tally.set(must,1+(tally.get(must)||0))
  }
  if(rows.length!==1&&!must)continue
  if(rows.length===1)unique++
  const r=rows[0],edges=[[a,r.x],[r.x,r.y],[r.y,b]]
  const support=edges.map(edge=>box.all.link(...edge).n),shown=edges.filter(edge=>box.week.link(...edge)).length
  // Prefer evidence for all three edges. Then maximize the weakest edge,
  // then the sum. No demo film names or counts are fed to the selector.
  if(must){
   if(!focus||rows.length>focus.count||rows.length===focus.count&&shown>focus.shown)
    focus={r,must,count:rows.length,shown}
   continue
  }
  const score=[shown,Math.min(...support),support.reduce((s,x)=>s+x,0)]
  const firstDiff=best?score.findIndex((v,i)=>v!==best.score[i]):-1
  if(!best||(firstDiff>=0&&score[firstDiff]>best.score[firstDiff]))best={r,score}
 }
 if(focus)focus.hits=tally.get(focus.must)
 return {pairs,blank,both,unique,paths,other:blank-both,example:best?.r??null,forced,focus}
}
// Local-only calendar. The shared URL contains the edition, four title IDs
// and order. No names, screening times or seen list are sent back.
export function twoDates(box,row,slots,url='',now=Date.now()) {
 if(!isRoute(box,row)||!Array.isArray(slots)||slots.length!==2)throw RangeError('영화 두 편과 날짜를 확인하세요.')
 const titles=inOrder(row).map(k=>box.films.get(k).title)
 const parts=slots.map((slot,i)=>calendar(titles[i],slot,url,now,i?'두 번째 밤':'첫 번째 밤'))
 if(Date.parse(slots[0]+':00+09:00')<=now||slots[0].slice(0,10)>=slots[1].slice(0,10))throw RangeError('첫날은 앞으로, 둘째 날은 첫날보다 나중으로 정해 주세요.')
 return parts[0].slice(0,parts[0].indexOf('END:VCALENDAR'))+parts[1].slice(parts[1].indexOf('BEGIN:VEVENT'))
}
