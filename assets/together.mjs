// An invitation can outlive the day it was made. Its two film ids and the
// observation week are sufficient to reconstruct the board without a user id.
import {isoKST,isDay,addDay} from './house.mjs'
import {weeks,guestWeek} from './club.mjs'

const num = k => Number(k.slice(1))
const epoch = '2026-12-26'
const cmp = (a,b) => a < b ? -1 : a > b ? 1 : 0
const cardId = (a,b) => a.slice(1)+b.slice(1)
const sample = (h,x,y) => h.link(x,y)?.n || 0

// Partners exclude the film itself. A movie is *not* its own clue even
// though playing it does light its own seat on the separate club floor.
export function partners(h, minimum=1) {
 if (!Number.isInteger(minimum) || minimum<1) throw RangeError('연결 횟수를 확인해 주세요.')
 return new Map(h.ids.map(k => [k,h.ids.filter(x => x!==k && sample(h,x,k)>=minimum)]))
}
export function tickets(h) {
 const byFilm=partners(h)
 const rows=[],answers=new Map()
 let pairs=0, unique=0
 for(let i=0;i<h.ids.length;i++){
  const a=h.ids[i], A=byFilm.get(a)
  const hit=new Set(A)
  for(const b of h.ids.slice(i+1)){
   pairs++
   const B=byFilm.get(b), both=B.filter(v=>hit.has(v))
   if(both.length!==1) continue
   unique++
   if(A.length<2||B.length<2) continue
   const answer=both[0]
   const left=h.link(a,answer),right=h.link(b,answer)
   const id=cardId(a,b), seed=num(a)*103+num(b)*67
   const decoy=(group,other,offset)=>{
    const privateSide=group.filter(k=>k!==answer&&k!==other)
    // Only list titles from that half's real partner set.
    const usable=privateSide.length?privateSide:group.filter(k=>k!==answer)
    return usable[(seed+offset)%usable.length]
   }
   const aOnly=decoy(A,b,5),bOnly=decoy(B,a,23)
   const options=[aOnly,bOnly]
   if(seed%2===1)options.reverse()
   options.splice(seed%3,0,answer)
   const row={a,b,A,B,answer,id,options,left,right,
    stable:Math.min(left.n,right.n)>=2,
    exampleCount:Number(Boolean(left.example))+Number(Boolean(right.example)),
    distinct:!h.link(a,b)}
   rows.push(row)
   if(!answers.has(answer))answers.set(answer,[])
   answers.get(answer).push(row)
  }
 }
 // Give the strongest illustrated example of each answer a turn before
 // cycling back to the same title, irrespective of its mention volume.
 const rank=(a,b)=>b.exampleCount-a.exampleCount || Number(b.stable)-Number(a.stable) ||
  b.A.length+b.B.length-a.A.length-a.B.length || cmp(a.id,b.id)
 const separate=rows.filter(r=>r.distinct)
 const groups=[...answers].map(([key,all])=>{
  const pool=all.filter(r=>r.distinct).sort(rank)
  return {key,pool,index:0,solid:pool.filter(o=>o.stable).length}
 }).filter(g=>g.pool.length).sort((a,b)=>rank(a.pool[0],b.pool[0]))
 // Give each film a slot first, then interleave according to the number
 // of cards remaining. No two consecutive answers on this edition.
 const sequence=groups.map(g=>g.pool[g.index++])
 const debt=g=>g.pool.length*(sequence.length+1)-g.index*separate.length
 while(sequence.length<separate.length){
  const open=groups.filter(g=>g.index<g.pool.length)
  const fresh=open.filter(g=>g.key!==sequence.at(-1).answer)
  const next=(fresh.length?fresh:open).sort((a,b)=>debt(b)-debt(a)||cmp(a.key,b.key))[0]
  sequence.push(next.pool[next.index++])
 }
 const byId=new Map(sequence.map(o=>[o.id,o]))
 const stable=separate.filter(r=>r.stable)
 const prominent=groups.slice().sort((x,y)=>y.pool.length-x.pool.length||cmp(x.key,y.key))
 return {rows,byFilm,unique,pairs,byId,answers,sequence,stable,groups,prominent,
   stillAnswers:new Set(stable.map(o=>o.answer)).size,
   separate:separate.length,week:h.week}
}
export function dayTicket(set,day=isoKST()){
 if(!isDay(day)||!set.sequence.length)return null
 const n=(Date.parse(day+'T00:00:00Z')-Date.parse(epoch+'T00:00:00Z'))/86400000
 const index=((n%set.sequence.length)+set.sequence.length)%set.sequence.length
 return set.sequence[index]
}
export function halfURL(set,id,side='a'){
 if(!set.byId.has(id)||!['a','b'].includes(side))throw RangeError('티켓의 두 작품을 확인해 주세요.')
 return '#half/'+set.week+'/'+id+'/'+side
}
export function readHalf(set,hash){
 const m=String(hash).match(/^#half\/(20\d\d-\d\d-\d\d)\/(\d{4})\/([ab])$/)
 if(!m||m[1]!==set.week||!set.byId.has(m[2])||hash!==halfURL(set,m[2],m[3]))return null
 return {row:set.byId.get(m[2]),side:m[3]}
}
export function savedDays(set,values,today=isoKST()){
 if(!Array.isArray(values)||!isDay(today))return []
 return [...new Set(values.filter(d=>typeof d==='string'&&isDay(d)&&d<=today&&dayTicket(set,d)))].sort().slice(-90)
}
export function lastWeek(set,days,today=isoKST()){
 const seen=new Set(days)
 return Array.from({length:7},(_,j)=>{
  const day=addDay(today,j-6),row=dayTicket(set,day)
  return {day,done:seen.has(day),row}
 })
}
// Start on the current or next planned showing. If already stamped, jump
// ahead. After the season, offer a missed night before suggesting a repeat.
export function resumeNight(programme,marks=[],time=Date.now()){
 const dates=weeks(programme.slot,programme.result.length)
 const seen=new Set(marks.filter(i=>Number.isInteger(i)&&i>0&&i<=dates.length))
 const day=isoKST(time),current=guestWeek(programme,time)
 const open=dates.findIndex((d,j)=>j+1>=current && d.slice(0,10)>=day && !seen.has(j+1))
 const older=dates.findIndex((_,j)=>!seen.has(j+1))
 const idx=open!==-1?open:older
 if(idx===-1)return {done:true,seen:seen.size,when:dates.at(-1),index:0}
 return {done:false,seen:seen.size,when:dates[idx],index:idx+1,
  kind:dates[idx].slice(0,10)===day?'오늘 볼 영화':open===-1?'놓친 입장권':'다음 모임'}
}
