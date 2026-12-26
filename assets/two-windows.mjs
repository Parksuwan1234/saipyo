import {pairId} from './pair.mjs'
import {isoKST,isDay} from './house.mjs'
const safeInt=n=>Number.isSafeInteger(n)&&n>0
function requireThat(value,msg){if(!value)throw new RangeError('집계 검토 필요 · '+msg)}
const order=(a,b)=>a<b?-1:a>b?1:0
export function validateWeek(edition,facts){
 requireThat(isDay(facts?.week)&&facts.week===edition.week,'측정 주')
 requireThat(safeInt(facts.answers)&&safeInt(facts.checked)&&facts.checked===edition.checked,'답변·질문 수')
 requireThat(Array.isArray(facts.rows)&&facts.rows.length>0,'빈 자료')
 const prompts=new Map(edition.prompts.map(q=>[q.slug,q.text]))
 const cells=new Map(edition.links.map(l=>[pairId(l.a,l.b),l.n]))
 const used=new Set(), seen=new Set()
 let pairs=0
 for (const [key,values] of facts.rows) {
  requireThat(cells.has(key)&&!seen.has(key)&&values.length>0,'영화쌍')
  seen.add(key)
  let sum=0
  const found=new Set()
  for (const [slug,n] of values){
   requireThat(prompts.has(slug)&&!found.has(slug)&&safeInt(n),'질문별 횟수')
   found.add(slug);used.add(slug);sum+=n
  }
  requireThat(sum<=cells.get(key)&&sum<=facts.answers,'4주 횟수 초과')
  pairs+=sum
 }
 requireThat(facts.questions===used.size&&used.size===prompts.size&&facts.questions<=facts.checked&&facts.questions<=facts.answers&&pairs>=facts.answers,'자료 범위')
 return true
}
function linksOf(ids,rows){
 const entries=new Map(),near=new Map(ids.map(id=>[id,new Set()]))
 for (const [a,b,n,questions] of rows){
  if(a===b||!near.has(a)||!near.has(b)||!safeInt(n)||entries.has(pairId(a,b)))throw RangeError('영화 연결 확인 필요')
  entries.set(pairId(a,b),{n,questions})
  near.get(a).add(b);near.get(b).add(a)
 }
 const link=(a,b)=>entries.get(pairId(a,b))
 const both=(a,b)=>{
  if(a===b||!near.has(a)||!near.has(b))return []
  const out=[]
  for(const k of near.get(a))if(near.get(b).has(k)){
   const l=link(a,k).n,r=link(b,k).n
   out.push({k,l,r,low:Math.min(l,r),total:l+r})
  }
  return out.sort((x,y)=>y.low-x.low||y.total-x.total||order(x.k,y.k))
 }
 const deal=(a,b,bothRows=both(a,b))=>Boolean(bothRows.length===1&&!link(a,b)&&near.get(a).size>=2&&near.get(b).size>=2)
 return {near,entries,link,both,deal}
}
export function boxOffice(edition,facts) {
 validateWeek(edition,facts)
 const films=new Map(edition.films.map(o=>[o.key,o]))
 const prompts=new Map(edition.prompts.map(o=>[o.slug,o.text]))
 const ids=[...films.keys()].sort()
 if(ids.length!==edition.films.length||!ids.every(s=>/^f[0-9]{2}$/.test(s)))throw Error('목록 불일치')
 const all=linksOf(ids,edition.links.map(e=>[e.a,e.b,e.n,null]))
 const week=linksOf(ids,facts.rows.map(([pair,qs])=>[...pair.split('-'),qs.reduce((v,q)=>v+q[1],0),qs]))
 const resolve=(a,b,omit=[])=>{
  if(!films.has(a)||!films.has(b)||a===b)throw RangeError('각자 다른 영화 한 편씩 골라 주세요.')
  const short=week.both(a,b),long=all.both(a,b),off=new Set(omit)
  return {a,b,short,long,visibleShort:short.filter(x=>!off.has(x.k)),visibleLong:long.filter(x=>!off.has(x.k))}
 }
 // Direct, independently chosen A and B are permitted. The daily double
 // feature below requires non-adjacent clues to avoid suggesting a triple.
 const stats={pairs:0,full:0,late:0,overlap:0,extraEdge:0,multiple:0,emptyAfter:0,empty:0,one:0}
 const rolls=[]
 for(const [i,a] of ids.entries())for(const b of ids.slice(i+1)){
  const {short,long}=resolve(a,b)
  stats.pairs++
  stats.empty+=+(long.length===0)
  stats.one+=+(long.length===1)
  const before=all.deal(a,b,long),after=week.deal(a,b,short)
  if(before)stats.full++
  if(after)stats.late++
  if(before&&after){
   requireThat(short[0].k===long[0].k,'기간별 공통 영화 불일치')
   stats.overlap++
  }else if(before){
   if(!short.length)stats.emptyAfter++
  }else if(after){
   if(all.link(a,b))stats.extraEdge++
   else if(long.length>1){
    stats.multiple++
    rolls.push({a,b,k:short[0].k,many:long.length,low:short[0].low,sum:short[0].total})
   }
  }
 }
 // Give each answer one turn before repeating. First, the strongest
 // illustrated example with both links repeated, then the biggest reduction.
 const grade=(x,y)=>Number(y.low>=2)-Number(x.low>=2)||y.many-x.many||y.low-x.low||y.sum-x.sum
 const ranked=rolls.sort((x,y)=>grade(x,y)||order(x.a+x.b,y.a+y.b))
 const groups=new Map()
 for(const item of ranked){if(!groups.has(item.k))groups.set(item.k,[]);groups.get(item.k).push(item)}
 // Space the common titles proportionally. A plain greedy rotation would
 // use up all other answers and finish with consecutive copies of one film.
 const batches=[...groups.values()].map(list=>({list,i:0}))
 const reels=batches.map(b=>b.list[b.i++])
 while(reels.length<ranked.length){
  const prior=reels.at(-1).k
  const rest=batches.filter(g=>g.i<g.list.length&&g.list[0].k!==prior)
  const due=g=>(reels.length+1)*g.list.length-g.i*ranked.length
  rest.sort((a,b)=>due(b)-due(a)||order(a.list[0].k,b.list[0].k))
  if(!rest.length)throw Error('연속 상영을 피할 편성이 없습니다.')
  const next=rest[0]
  reels.push(next.list[next.i++])
 }
 if(reels.length>1&&reels[0].k===reels.at(-1).k){
  const last=reels.at(-1),penultimate=reels.at(-2)
  const swap=reels.findIndex((row,i)=>i>=batches.length&&i+2<reels.length&&
   ![reels[0].k,penultimate.k].includes(row.k)&&reels[i-1].k!==last.k&&reels[i+1].k!==last.k)
  if(swap<0)throw Error('다음 주기 첫 작품과 겹칩니다.')
  reels[reels.length-1]=reels[swap];reels[swap]=last
 }
 function daily(day=isoKST()){
  if(!isDay(day)||!reels.length)return null
  const age=(Date.parse(day+'T00:00:00Z')-Date.parse(edition.week+'T00:00:00Z'))/86400000
  return reels[((age%reels.length)+reels.length)%reels.length]
 }
 function options(key,blocked=[]){
  if(!films.has(key))return []
  return ids.filter(other=>key!==other).map(other=>{
   const {visibleShort:s,visibleLong:l}=resolve(key,other,blocked)
   return {other,short:s.length,long:l.length,best:s[0]?.k||l[0]?.k}
  }).sort((x,y)=>Number(y.short===1)-Number(x.short===1)||Number(y.long===1)-Number(x.long===1)||Number(y.long>0)-Number(x.long>0)||order(x.other,y.other))
 }
 return {edition,facts,all,week,resolve,ids,films,prompts,stats,reels,daily,options}
}
export function filterKeys(x,films,max=80){
 if(!Array.isArray(x))return []
 return [...new Set(x.filter(k=>typeof k==='string'&&films.has(k)))].slice(0,max)
}
export function sharedState(box,hash){
 if(!hash)return null
 const m=String(hash).match(/^#pick\/(20\d\d-\d\d-\d\d)\/(\d{2})(\d{2})\/(1|4)(?:\/(\d{2}))?$/)
 if(!m||m[1]!==box.edition.week||hash!==m[0])return null
 const [a,b]=['f'+m[2],'f'+m[3]]
 if(!box.films.has(a)||!box.films.has(b)||a===b)return null
 const rows=box.resolve(a,b)[m[4]==='1'?'short':'long']
 const k=m[5]?'f'+m[5]:null
 if(k&&!rows.some(v=>v.k===k))return null
 return {a,b,range:+m[4],k}
}
export function pickUrl(box,a,b,range,k=null){
 if(![1,4].includes(range)||!box.films.has(a)||!box.films.has(b))throw Error('기간과 작품을 확인하세요.')
 const s='#pick/'+box.edition.week+'/'+a.slice(1)+b.slice(1)+'/'+range+(k?'/'+k.slice(1):'')
 if(!sharedState(box,s))throw RangeError('후보에 있는 작품을 골라 주세요.')
 return s
}
export function readWord(s){
 return String(s).normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,'')
}
const start='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'
export function matchTitle(title,q){
 const word=readWord(title),first=[...word].map(c=>{
  const v=c.charCodeAt(0)-44032
  return v>=0&&v<11172?start[Math.floor(v/588)]:c
 }).join('')
 return word.includes(readWord(q))||readWord(first).includes(readWord(q))
}
