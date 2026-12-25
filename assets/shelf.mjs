import {readPass,pass,two} from './club.mjs'
import {when,tag} from './booth-view.mjs'
import {resumeNight} from './together.mjs'

// A bookmark consists of a canonical programme link and local stamp numbers.
// Neither the shelf nor the completed days appear in any invitation.
export function fromShelf(h,raw){
 const saved=new Map()
 if(!raw||raw.edition!==h.week||!Array.isArray(raw.bills))return saved
 for(const item of raw.bills.slice(-8)){
  const r=readPass(h,item?.key)
  if(!r||r.index||!Array.isArray(item?.marks))continue
  const ok=item.marks.filter(i=>Number.isInteger(i)&&i>=1&&i<=r.result.length)
  saved.delete(item.key)
  saved.set(item.key,[...new Set(ok)])
 }
 return saved
}
export function addBill(shelf,key,marks){
 shelf.delete(key)
 shelf.set(key,marks)
 if(shelf.size>8)shelf.delete(shelf.keys().next().value)
}
export function fromLatest(h,saved,time=Date.now()){
 return [...saved.entries()].reverse().map(([key,marks])=>{
  const r=readPass(h,key),next=resumeNight(r,marks,time)
  return {key,slot:r.slot,n:r.result.length,first:r.result[0],next,
   film:r.result[next.index-1],link:pass(h,r.result,r.slot,next.index)}
 })
}
export function myBookings(c,saved,temporary){
 const rows=fromLatest(c.h,saved)
 return `<p class="pc-copy">${temporary?'지금 연 창에서만 볼 수 있어요.':'이 브라우저에 최근 여덟 모임을 보관해요.'} 도장을 찍거나 저장하면 맨 위로 올라옵니다. 모임표 주소에 개인 도장은 들어가지 않아요.</p>
 <ol class="shelf-list">${rows.map(({key,slot,n,first,next,film,link},i)=>`<li>
 <div><b>${two(i+1)}</b>${when(slot,true)} ${slot.slice(11)} 시작 · ${n}주 <strong>도장 ${next.seen}/${n}</strong></div>
 <p>첫 영화　${tag(c.h,first)}</p>
 ${next.done?'<p>마지막 도장까지 찍었어요.</p>':`<p>${next.kind}　${when(next.when)} · ${tag(c.h,film)}</p>`}
 <div>${next.done?'':`<a class="shelf-ticket" href="${link}">${next.index}주차 이어 보기</a>`}<a href="${key}">전체 상영표</a></div>
 </li>`).join('')}</ol>`
}
