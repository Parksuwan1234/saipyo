// This is a game board, not attendance or a film rating. One movie = one named seat.
// A light propagates to a direct co-mention only, never to a neighbour's neighbour.
import {pairId} from './pair.mjs'
export const isoKST=(time=Date.now())=>new Date(time+32400000).toISOString().slice(0,10)
export const addDay=(d,step)=>new Date(Date.parse(d+'T00:00:00Z')+step*86400000).toISOString().slice(0,10)
export const isDay=s=>typeof s==='string'&&/^20\d\d-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&addDay(s,0)===s
export function house(data,t=1){
 if(![1,2].includes(t)||!data?.films?.length)throw RangeError('편성 또는 연결 기준을 확인하세요.')
 const films=new Map(data.films.map(f=>[f.key,f]))
 const ids=[...films.keys()].sort(),N=ids.length
 if(N!==data.films.length||N>80||ids.some(k=>!/^f\d\d$/.test(k)))throw Error('편성표 영화 번호 오류')
 const pos=new Map(ids.map((k,i)=>[k,i]))
 const edges=new Map(),near=new Map(ids.map(k=>[k,new Set([k])]))
 for(const row of data.links){
  const {a,b,n}=row
  if(!near.has(a)||!near.has(b)||a===b||!Number.isSafeInteger(n)||n<1||edges.has(pairId(a,b)))throw Error('영화 연결 자료 오류')
  edges.set(pairId(a,b),row)
  if(n>=t){near.get(a).add(b);near.get(b).add(a)}
 }
 const byCount=ids.slice().sort((a,b)=>films.get(b).n-films.get(a).n||a.localeCompare(b))
 const name=k=>films.get(k).title
 const link=(a,b)=>edges.get(pairId(a,b))
 function floor(picks){
  const on=new Set(), gains=[]
  for(const k of picks){
   if(!near.has(k))throw Error('편성표에 없는 작품')
   const gain=[...near.get(k)].filter(v=>!on.has(v))
   for(const z of gain)on.add(z)
   gains.push(gain)
  }
  return {on,dark:ids.filter(k=>!on.has(k)),count:on.size,gains}
 }
 function extras(picks){
  const {on}=floor(picks)
  return ids.filter(k=>!picks.includes(k)).map(k=>({k,add:[...near.get(k)].filter(v=>!on.has(v))}))
   .sort((a,b)=>b.add.length-a.add.length||a.k.localeCompare(b.k))
 }
 return {ids,films,pos,N,t,near,edges,byCount,floor,extras,name,link,week:data.week,from:data.from}
}

// Each selected seat has a list of films that could light it. If two lists
// intersect, they cannot both serve as witnesses for this lower bound.
export function witnesses(h){
 const used=new Set(),rows=[]
 for(const k of h.ids.slice().sort((a,b)=>h.near.get(a).size-h.near.get(b).size||a.localeCompare(b))){
  const keys=[...h.near.get(k)].sort()
  if(keys.some(a=>used.has(a)))continue
  rows.push({seat:k,keys})
  for(const a of keys)used.add(a)
 }
 return rows
}
// Enumerate exactly one choice per disjoint list. A full house at that bound
// proves minimality. A lack of winners would NOT prove how many more we need.
// Coverage fits in three 32-bit limbs, including bit 31. No BigInt in the UI.
export function enumerate(h,onWin){
 const rows=witnesses(h)
 const span=rows.reduce((n,v)=>n*v.keys.length,1)
 if(span>5e6||!Number.isSafeInteger(span))throw Error('계산 범위 밖의 편성')
 const counts=Object.fromEntries(h.ids.map(k=>[k,0]))
 const encode=set=>{
  const b=new Uint32Array(3)
  for(const k of set){const i=h.pos.get(k);b[i>>>5]|=1<<(i&31)}
  return Array.from(b,v=>v|0)
 }
 const end=encode(h.ids),bag=rows.map(({keys})=>keys.map(k=>[k,...encode(h.near.get(k))]))
 const chosen=Array(rows.length)
 let wins=0,visited=0,example=null
 function walk(i,x,y,z){
  if(i===rows.length){
   visited++
   if(x!==end[0]||y!==end[1]||z!==end[2])return
   if(!example)example=chosen.slice()
   for(let j=0;j<chosen.length;j++)counts[chosen[j]]++
   wins++
   if(onWin)onWin(chosen.slice())
   return
  }
  const list=bag[i]
  for(let j=0;j<list.length;j++){
   const v=list[j]
   chosen[i]=v[0]
   walk(i+1,x|v[1],y|v[2],z|v[3])
  }
 }
 walk(0,0,0,0)
 if(visited!==span)throw Error('후보 누락')
 return {t:h.t,rows,visited,wins,minimum:wins?rows.length:null,example,counts,must:wins?h.ids.filter(k=>counts[k]===wins):[]}
}
export function readPack(h,pack){
 if(typeof pack!=='string'||pack.length>28)return null
 const v=pack.split('.')
 if(v.length!==3)return null
 const take=str=>/^(?:\d{2})+$/.test(str)?str.match(/../g).map(s=>'f'+s):[]
 const start=take(v[0]),options=take(v[1]),answer='f'+v[2]
 if(start.length!==9||options.length!==3||!options.includes(answer)||new Set([...start,...options]).size!==12||[...start,...options].some(k=>!h.films.has(k)))return null
 const off=h.floor(start).dark
 const valid=options.filter(k=>off.every(z=>h.near.get(k).has(z)))
 if(!off.length||valid.length!==1||valid[0]!==answer)return null
 return {start,options,answer,off}
}
export function challenge(h,m,d){
 if(!isDay(d)||m.week!==h.week||!m.days?.length)return null
 const i=Math.floor((Date.parse(d)-Date.parse(h.week))/86400000),n=m.days.length
 return readPack(h,m.days[(i%n+n)%n])
}
export function relayHash(h,picks){
 if(picks.length>10||new Set(picks).size!==picks.length||!picks.every(k=>h.films.has(k)))throw Error('표를 확인하세요.')
 return picks.length?'#relay/'+h.week+'/'+picks.map(k=>k.slice(1)).join(''):'#relay'
}
export function readRelay(h,hash){
 if(hash==='#relay')return []
 const parts=String(hash).split('/')
 if(parts[0]!=='#relay'||parts[1]!==h.week||parts.length!==3||!/^(?:\d{2}){1,10}$/.test(parts[2]))return null
 const a=parts[2].match(/../g).map(x=>'f'+x)
 return new Set(a).size===a.length&&a.every(x=>h.films.has(x))?a:null
}
// Keep only choices that really belonged to that day's edition. A shared badge
// cannot overwrite this device's play record. No dates of birth or account IDs.
export function restore(h,m,raw,today=isoKST()){
 let obj
 try{obj=JSON.parse(raw)}catch{}
 const log={}
 if(obj?.week!==h.week||!Array.isArray(obj.rounds))return log
 for(const r of obj.rounds.slice(-366)){
  if(!isDay(r?.day)||r.day>today||r.day<addDay(today,-365)||!Array.isArray(r.picks)||r.picks.length>3)continue
  const q=challenge(h,m,r.day)
  if(!q||!r.picks.every(k=>q.options.includes(k))||new Set(r.picks).size!==r.picks.length||r.picks.slice(0,-1).includes(q.answer))continue
  log[r.day]={day:r.day,picks:r.picks,hint:r.hint===true,used:r.used===true||r.hint===true,walk:Number.isInteger(r.walk)&&r.walk>=0&&r.walk<q.off.length?r.walk:0}
 }
 return log
}
export function stamps(h,m,log,today){
 const won=d=>!!log[d]?.picks?.length&&log[d].picks.at(-1)===challenge(h,m,d)?.answer
 let d=won(today)?today:addDay(today,-1),run=0
 while(run<366&&won(d)){run++;d=addDay(d,-1)}
 const dates=Object.keys(log).sort().filter(won)
 return {dates,run,won,days:Array.from({length:7},(_,i)=>addDay(today,i-6))}
}
