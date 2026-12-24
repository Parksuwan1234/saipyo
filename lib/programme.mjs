// Build once, off-device. A full bill minus one film yields a set of dark
// seats. None of its remaining nine films can be a partial answer: any
// neighbour of one of those nine is already lit. So we index partial
// answers once per dark set, independently of a particular bill.
import {readPack} from '../assets/house.mjs'
const groupKey=ids=>ids.slice().sort().join('.')
function puzzleBank(h,winners){
 const groups=new Map()
 for(const bill of winners){
  const load=new Uint8Array(h.N)
  for(const k of bill)for(const v of h.near.get(k))load[h.pos.get(v)]++
  for(const k of bill){
   const dark=[...h.near.get(k)].filter(v=>load[h.pos.get(v)]===1).sort()
   if(dark.length<2||dark.length>13)continue
   const id=dark.join('.')
   if(!groups.has(id))groups.set(id,{id,dark,bills:new Map()})
   const {bills}=groups.get(id)
   if(!bills.has(k))bills.set(k,[])
   bills.get(k).push(bill)
  }
 }
 const menu=[]
 for(const {id,dark,bills} of groups.values()){
  const all=(1<<dark.length)-1
  const partial=[]
  for(const k of h.ids){
   let mask=0
   for(let j=0;j<dark.length;j++)if(h.near.get(k).has(dark[j]))mask|=1<<j
   if(mask&&mask!==all)partial.push({k,mask})
  }
  for(let i=1;i<partial.length;i++)for(let j=0;j<i;j++){
   const a=partial[i],b=partial[j]
   // The first lamp must leave a real choice. For the main programme
   // require both decoys together to light everything, so no single lamp
   // alone reveals the answer. A few rarer films suit a gentler session.
   if(!((a.mask|b.mask)&1))continue
   const deep=(a.mask|b.mask)===all
   for(const [k,deck] of bills)menu.push({k,id,deck,deep,a:a.k,b:b.k,tag:groupKey([a.k,b.k,k])})
  }
 }
 return menu
}
export function schedulePuzzles(h,winners,opening,pack){
 const menu=puzzleBank(h,winners)
 const days=[],seen=new Set(),sets=new Set(),seats=new Map(),lead=new Map(),roles=new Map(),positions=[0,0,0]
 const count=(m,v)=>m.get(v)?.n??0
 const age=(m,v)=>days.length-(m.get(v)?.last??-500)
 const record=(m,v)=>m.set(v,{n:count(m,v)+1,last:days.length})
 const append=frame=>{
  const q=readPack(h,frame)
  if(!q||seen.has(groupKey(q.start))||sets.has(groupKey(q.options)))throw Error('일일 문제 중복')
  seen.add(groupKey(q.start));sets.add(groupKey(q.options))
  record(seats,groupKey(q.off));record(lead,q.answer)
  for(const k of q.options)record(roles,k)
  positions[q.options.indexOf(q.answer)]++
  days.push(frame)
 }
 for(const frame of opening)append(frame)
 // Seeded tie-breaks keep the calendar reproducible without a year of preset answers.
 let seed=20261220
 const roll=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 while(days.length<366){
  let best=Infinity,choice=null
  const gentle=days.length%7===6
  for(const row of menu){
   const {id,k,tag,a,b,deep}=row
   if((!deep&&!gentle)||sets.has(tag)||age(seats,id)<=10||age(lead,k)<=8)continue
   const penalty=(!deep?4:0)+(count(lead,k)?0:-200)+count(seats,id)*36+count(lead,k)*8+
    (count(roles,a)+count(roles,b))*0.4+
    (age(roles,a)<3?12:0)+(age(roles,b)<3?12:0)+
    (age(roles,k)<3?9:0)+roll()*8
   if(penalty>=best)continue
   const startAt=Math.floor(row.deck.length*roll())
   for(let j=0;j<row.deck.length;j++){
    const start=row.deck[(startAt+j)%row.deck.length].filter(x=>x!==k)
    if(seen.has(groupKey(start)))continue
    best=penalty;choice={a,b,k,start}
    break
   }
  }
  if(!choice)throw Error('일일 상영 순서 부족')
  const {a,b,k,start}=choice
  const pool=[0,1,2].filter(i=>positions[i]<122)
  const slot=pool[Math.floor(roll()*pool.length)]
  append(pack(h,start,roll()<.5?[a,b]:[b,a],k,slot))
 }
 return days
}
