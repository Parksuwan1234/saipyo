// Solve an 80-seat season exactly. A bit stands for a particular film.
// For a fixed subset of the submitted titles, we may add *only* titles
// outside the whole submission. This makes the number of retained choices
// unambiguous. A second stage compares every feasible subset.
export function seasons(h,slate,protectedTitles=[],blocked=null){
 if(h.N!==80||h.t!==1||h.week!=='2026-12-20'||slate.length!==10||new Set(slate).size!==10||!slate.every(k=>h.pos.has(k))||
  !protectedTitles.every(k=>slate.includes(k)))throw RangeError('열 편과 고정할 제목을 확인하세요.')
 const locked=new Set(protectedTitles),original=new Set(slate)
 if(blocked!==null&&(!h.pos.has(blocked)||locked.has(blocked)))throw RangeError('지켜 둔 영화는 제외할 수 없습니다.')
 const bit=k=>1n<<BigInt(h.pos.get(k))
 const caps=new Map(h.ids.map(k=>[k,[...h.near.get(k)].reduce((n,x)=>n|bit(x),0n)]))
 const full=(1n<<BigInt(h.N))-1n
 // Eliminate dominated new films. If their seats are identical, prefer the
 // earlier edition ID. No retained pick is subject to this reduction.
 const pool=h.ids.filter(k=>!original.has(k)&&k!==blocked)
 const frontier=pool.filter(k=>!pool.some(j=>j!==k&&(caps.get(k)|caps.get(j))===caps.get(j)&&
   (caps.get(j)!==caps.get(k)||j<k)))
 const gates=h.ids.map(k=>({bit:bit(k),list:frontier.filter(j=>h.near.get(k).has(j))}))
  .sort((a,b)=>a.list.length-b.list.length)
 const memo=new Map([[0n,[]]])
 // Every completion must light the hardest remaining seat. Try every way
 // to do it. A chosen film always removes its whole neighbourhood.
 function complete(rest){
  if(memo.has(rest))return memo.get(rest)
  const gate=gates.find(g=>g.bit&rest)
  let best=null
  for(const k of gate.list){
   const more=complete(rest&~caps.get(k))
   if(more&&(!best||more.length+1<best.length)){
    best=[k,...more]
    if(best.length===1)break
   }
  }
  memo.set(rest,best)
  return best
 }
 const bins=new Map()
 function search(i,kept,miss){
  if(i===slate.length){
   const adds=complete(miss)
   if(!adds)return
   const length=kept.length+adds.length,old=bins.get(length)
   if(old&&old.kept>kept.length)return
   const keep=new Set(kept),extra=adds.slice(),swaps=[]
   const result=slate.map((k,at)=>{
    if(keep.has(k))return k
    const replacement=extra.shift()
    swaps.push({at,old:k,replacement})
    return replacement
   }).concat(extra)
   if(result.length!==length||length<10)throw Error('다른 편성의 자료가 들어왔습니다.')
   if(!old||old.kept<kept.length)bins.set(length,{kept:kept.length,length,choices:[]})
   bins.get(length).choices.push({result,swaps,extra})
   return
  }
  const k=slate[i]
  if(k!==blocked)search(i+1,kept.concat(k),miss&~caps.get(k))
  if(!locked.has(k))search(i+1,kept,miss)
 }
 search(0,[],full)
 const out=[]
 for(const n of [...bins.keys()].sort((a,b)=>a-b)){
  const row=bins.get(n)
  if(out.length&&out.at(-1).kept>=row.kept)continue
  out.push(row)
 }
 if(!out.length)throw RangeError('이 설정으로는 전석을 켤 수 없어요. 제외한 영화를 다시 풀어 주세요.')
 return {options:out,states:memo.size}
}
