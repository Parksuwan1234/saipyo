import {house,enumerate,readPack} from '../assets/house.mjs'

import {schedulePuzzles} from './programme.mjs'
const serial=xs=>xs.map(x=>x.slice(1)).join('')
const outside=(h,used)=>h.ids.filter(k=>!used.includes(k))
function pack(h,start,other,k,order){
 const options=other.slice()
 options.splice(order%3,0,k)
 const v=[serial(start),serial(options),k.slice(1)].join('.')
 if(!readPack(h,v))throw Error('해답이 하나인 문제만 편성합니다.')
 return v
}

function topCut(h){
 const firstTen=h.byCount.slice(0,10)
 const position=h.ids.map(k=>Math.max(...[...h.near.get(k)].map(t=>h.films.get(t).n)))
 const at=Math.min(...position)
 const before=h.ids.filter(k=>h.films.get(k).n>at),tie=h.ids.filter(k=>h.films.get(k).n===at)
 // Find the earliest and latest possible crossing inside the cutoff tie.
 if(tie.length>10)throw Error('공동 순위가 너무 많습니다.')
 const ranked=[]
 function walk(xs){
  if(h.floor([...before,...xs]).count===h.N){ranked.push(before.length+xs.length);return}
  for(const k of tie)if(!xs.includes(k))walk([...xs,k])
 }
 walk([])
 return {at,firstTen,lit:h.floor(firstTen).count,before:before.length,tie,earliest:Math.min(...ranked),latest:Math.max(...ranked)}
}

function warmUp(h,a){
 const picked=[]
 while(picked.length<a.minimum){
   const next=h.extras(picked)[0]
   if(!next?.add.length)break
   picked.push(next.k)
 }
 const star=a.must[0]
 const start=(h.floor(picked).count===h.N?picked:a.example).filter(x=>x!==star)
 const dark=h.floor(start).dark
 const bad=dark.map(k=>[k,dark.filter(z=>h.near.get(k).has(z)).length])
  .filter(([,n])=>n<dark.length)
  .sort(([x,i],[y,j])=>j-i||h.films.get(y).n-h.films.get(x).n)
 return pack(h,start,[bad[0][0],bad.at(-1)[0]],star,1)
}

// Keep the six already issued tickets for 20–25 December byte for byte.
function openingDays(h,sol){
 const days=[],seen=new Set(),recent=[],used=new Map()
 const offset=1543
 // Alternate the missing position, and retain distinct bills. The two other
 // choices must each light at least one dark seat and leave another unlit.
 for(let i=0;i<sol.length&&days.length<6;i++){
  const bill=sol[(i*offset+19)%sol.length]
  const possible=bill.filter(k=>!recent.includes(k)).sort((a,b)=>(used.get(a)||0)-(used.get(b)||0)||a.localeCompare(b))
  for(const k of possible){
   const start=bill.filter(x=>x!==k),tag=serial(start)
   if(seen.has(tag))continue
   const dark=h.floor(start).dark
   if(dark.length<2||dark.length>13)continue
   const bad=outside(h,bill).map(v=>[v,dark.filter(x=>h.near.get(v).has(x)).length])
    .filter(([,n])=>n>0&&n<dark.length)
    .sort(([a,m],[b,n])=>n-m||a.localeCompare(b))
   if(bad.length<2)continue
   const near=bad[(i%Math.min(2,bad.length))][0]
   const rest=bad.filter(([o])=>o!==near)
   const friend=rest[(3*i+7)%rest.length][0]
   const ix=days.length
   const options=(i+ix)%2?[friend,near]:[near,friend]
   days.push(pack(h,start,options,k,(i*2+Math.floor(i/5)+ix)%3))
   used.set(k,(used.get(k)||0)+1)
   seen.add(tag);recent.push(k)
   if(recent.length>5)recent.shift()
   break
  }
 }
 if(days.length!==6)throw Error('서로 다른 문제 부족')
 return days
}
export function playbill(data){
 const h=house(data),hard=house(data,2),sol=[]
 const one=enumerate(h,bill=>sol.push(bill))
 const two=enumerate(hard)
 // The annotated feature is tied to this specific editorial edition.
 // Never pass off a later or different observation window as the same puzzle.
 if(!fits(data,one,two))return null
 const first=warmUp(h,one)
 const days=schedulePuzzles(h,sol,openingDays(h,sol),pack)
 return {week:data.week,one,two,first,days,top:topCut(h)}
}
function fits(data,one,two){
 return data.week==='2026-12-20'&&data.films.length===80&&one.minimum===10&&two.minimum===11&&one.must.length===1
}
