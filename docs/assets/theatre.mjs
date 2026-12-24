import {pairId} from './pair.mjs'

// A seat stands for an unordered pair with no direct co-mention and just one
// common neighbour. The *same* universe of zero-count pairs is used in every test.
export function theatre(data){
 const ids=data.films.map(x=>x.key).sort()
 const near=new Map(ids.map(k=>[k,new Map()]))
 for(const {a,b,n} of data.links){
   near.get(a).set(b,n)
   near.get(b).set(a,n)
 }
 const zero=new Map()
 for(let i=0;i<ids.length;++i) for(const b of ids.slice(i+1)){
   const a=ids[i],left=near.get(a),right=near.get(b)
   if(left.has(b))continue
   const bridges=[]
   for(const [k,x] of left) if(right.has(k))bridges.push({k,x,y:right.get(k)})
   bridges.sort((m,n)=>Math.min(n.x,n.y)-Math.min(m.x,m.y)||m.k.localeCompare(n.k))
   const id=pairId(a,b)
   zero.set(id,{a,b,id,bridges})
 }
 const memo=new Map()
 function show(limit=1){
   if(!Number.isSafeInteger(limit)||limit<1) throw RangeError('연결 기준은 양의 정수입니다.')
   if(memo.has(limit))return memo.get(limit)
   const groups=new Map(ids.map(k=>[k,[]])), byId=new Map()
   let none=0, many=0
   for(const r of zero.values()){
     const valid=r.bridges.filter(({x,y})=>x>=limit&&y>=limit)
     if(!valid.length){none++;continue}
     if(valid.length>1){many++;continue}
     const seat={...r,...valid[0]}
     groups.get(seat.k).push(seat)
     byId.set(r.id,seat)
   }
   // Sort strongest cases first inside each block. Count ties use the edition id.
   for(const list of groups.values())list.sort((a,b)=>Math.min(b.x,b.y)-Math.min(a.x,a.y)||a.id.localeCompare(b.id))
   const order=ids.slice().sort((a,b)=>groups.get(b).length-groups.get(a).length||a.localeCompare(b))
   const seats=order.flatMap(k=>groups.get(k))
   const hall={limit,groups,order,byId,seats,none,many}
   memo.set(limit,hall)
   return hall
 }
 function split(k){
   const old=show(1),now=show(2)
   const lost=old.groups.get(k).filter(r=>!now.byId.has(r.id))
   const kept=old.groups.get(k).filter(r=>now.byId.has(r.id))
   const gained=now.groups.get(k).filter(r=>!old.byId.has(r.id))
   return {lost,kept,gained}
 }
 return {show,split,zero,total:ids.length*(ids.length-1)/2}
}

// The shelf lives only on this device. Discard malformed or obsolete data and
// never interpret values read from storage or shared URLs as markup.
export function readShelf(raw,program,week){
 let input
 try{input=JSON.parse(raw)}catch{}
 const valid=x=>typeof x==='string'&&program.movies.has(x)
 const movies=[...new Set(Array.isArray(input?.movies)?input.movies.filter(valid):[])]
 const tickets=[],seen=new Set()
 if(Array.isArray(input?.tickets))for(const t of input.tickets){
   if(!t||t.week!==week||!valid(t.a)||!valid(t.b)||!Array.isArray(t.mid)||t.mid.length<1||t.mid.length>2||!t.mid.every(valid))continue
   const skip=new Set([...program.movies.keys()].filter(k=>!t.mid.includes(k)))
   if(!program.select(t.a,t.b,t.mid.includes(t.a)?new Set():skip).some(r=>r.mid.join('-')===t.mid.join('-')))continue
   const id=t.a+'/'+t.b+'/'+t.mid.join('-')
   if(seen.has(id))continue
   tickets.push({week,a:t.a,b:t.b,mid:[...t.mid]})
   seen.add(id)
   if(tickets.length===24)break
 }
 return {movies,tickets}
}
export function setAside(store,mids){
 return {...store,movies:[...new Set([...store.movies,...mids])]}
}
export function bookmark(store,ticket){
 const tail=store.tickets.filter(t=>t.a!==ticket.a||t.b!==ticket.b||t.mid.join('-')!==ticket.mid.join('-'))
 return {...store,tickets:[ticket,...tail].slice(0,24)}
}
