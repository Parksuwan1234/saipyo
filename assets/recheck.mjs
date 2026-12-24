// Keep links shared by a group anchored to their original issue. This
// comparison can move on to a later four-week window without rewriting them.
import {house,isDay,addDay} from './house.mjs'
export function scanWindow(fixed,fresh){
 if(!fresh||!isDay(fresh.week)||!isDay(fresh.from)||fresh.week<fixed.week||
    fresh.from!==addDay(fresh.week,-21)||fresh.category!==fixed.category||
    new Date(fresh.week+'T00:00:00Z').getUTCDay()!==0||
    !Array.isArray(fresh.films)||!Array.isArray(fresh.links)||!fresh.links.length)throw Error('BAD_WINDOW')
 const original=new Map(fixed.films.map(f=>[f.key,f.slug]))
 for(const f of fresh.films)if(!original.has(f.key)||original.get(f.key)!==f.slug||!Number.isSafeInteger(f.n)||f.n<1)throw Error('BAD_FILM')
 const h=house(fresh)
 for(const e of fresh.links)if(e.n>Math.min(h.films.get(e.a).n,h.films.get(e.b).n))throw Error('BAD_EDGE')
 return h
}
// A film outside the new sample is unobserved, not a zero. When any
// programmed title is missing we withhold the total rather than guessing.
export function stability(fixed,fresh,plan){
 const h=scanWindow(fixed,fresh)
 const missing=fixed.films.map(m=>m.key).filter(k=>!h.pos.has(k))
 const unknown=plan.filter(k=>!h.pos.has(k))
 if(unknown.length)return {missing,unknown}
 const once=h.floor(plan),twice=house(fresh,2).floor(plan)
 const fragile=twice.dark.filter(k=>once.on.has(k)).map(k=>({
  film:k,shown:plan.filter(m=>h.link(k,m)?.n===1)
 }))
 return {missing,unknown,once:once.count,twice:twice.count,unlit:once.dark,fragile}
}
// An unchanged issue reuses the original snapshot, without a second download.
export function release(fixed,previous,latest){
 const selected=[previous,latest].filter(Boolean).reduce((best,doc)=>{
  scanWindow(fixed,doc)
  return doc.week>=best.week?doc:best
 },fixed)
 if(selected.week===fixed.week)return {week:fixed.week}
 const {from,week,category}=selected
 const films=selected.films.map(({key,slug,n})=>({key,slug,n}))
 const links=selected.links.map(({a,b,n})=>({a,b,n}))
 return {week,window:{from,week,category,films,links}}
}
