// A complete bill has ten distinct films. Keep a packed, nameless table of
// seat numbers so a visitor can repair an impossible bill without starting over.
import {enumerate} from './house.mjs'
export function cuttingRoom(h,expected){
 const n=expected.minimum,deck=new Uint8Array(n*expected.wins)
 let offset=0
 const audit=enumerate(h,arr=>{
  for(const key of arr)deck[offset++]=h.pos.get(key)
 })
 if(offset!==deck.length||audit.wins!==expected.wins||audit.minimum!==n||
   h.ids.some(k=>audit.counts[k]!==expected.counts[k]))throw Error('다른 편성의 자료가 섞였습니다.')
 function analyse(choices) {
  if(choices.length>n||new Set(choices).size!==choices.length||choices.some(k=>!h.pos.has(k)))throw Error('잘못된 선택')
  const current=new Uint8Array(h.N)
  for(const k of choices)current[h.pos.get(k)]=1
  const next=Object.fromEntries(h.ids.map(k=>[k,0]))
  const offsets=[]
  let best=-1
  for(let start=0;start<deck.length;start+=n){
   let hits=0
   for(let j=start;j<start+n;j++)hits+=current[deck[j]]
   if(hits<best)continue
   if(hits>best){best=hits;offsets.length=0}
   offsets.push(start)
   if(hits===choices.length){
    for(let j=start;j<start+n;j++)if(!current[deck[j]])next[h.ids[deck[j]]]++
   }
  }
  const changes=choices.length-best
  function fix(variant=0){
   if(!Number.isSafeInteger(variant)||variant<0)throw Error('수정안 번호')
   const start=offsets[variant%offsets.length]
   const target=Array.from(deck.subarray(start,start+n),i=>h.ids[i])
   const unused=target.filter(k=>!choices.includes(k))
   const swaps=[]
   const retained=choices.map((old,i)=>{
    if(target.includes(old))return old
    const replacement=unused.shift()
    swaps.push({i,old,replacement})
    return replacement
   })
   return {retained,swaps,additions:unused,full:retained.concat(unused)}
  }
  return {changes,best,next,ways:changes?0:offsets.length,variants:offsets.length,fix}
 }
 return {analyse,bytes:deck.byteLength}
}

// One dark seat at a time. Let the player inspect why the projection works,
// even when no pair of titles has a recognizable theme in common.
export function clue(h,q,idx){
 if(!Number.isInteger(idx)||idx<0||idx>=q.off.length)throw Error('없는 자리')
 const seat=q.off[idx]
 const options=q.options.filter(k=>h.near.get(seat).has(k))
 return {seat,options:options.map(k=>({k,n:k===seat?0:h.link(k,seat).n}))}
}
