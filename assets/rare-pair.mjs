// If C appears with d different titles, exactly d*(d-1)/2 unordered
// pairs can bring C up as a shared candidate. This is about possible
// inputs, not about users or the number of times they open an invitation.
import {ext,ref,esc} from './common.mjs'

const comb=n=>n<2?0:n*(n-1)/2
const fmt=n=>n.toLocaleString('ko-KR')
const network=(box,range)=>range===1?box.week:box.all
function counts(box,range,k){
 const d=network(box,range).near.get(k)?.size??0
 return {k,d,pairs:comb(d)}
}
export function scarceChoice(box,s){
 const {a,b,k,range,off=[],incoming}=s
 if(![1,4].includes(range)||a===b||![a,b,k].every(i=>box.films.has(i)))return null
 const networkRows=box.resolve(a,b,incoming?[]:off)
 const rows=range===1?networkRows.visibleShort:networkRows.visibleLong
 const options=rows.map(r=>counts(box,range,r.k))
 const current=options.find(i=>i.k===k)
 if(!current)return null
 const first=options[0],rare=options.reduce((best,x)=>x.pairs<best.pairs?x:best)
 // Only keep a return trip if both films are still visible in this window.
 const previous=options.find(x=>x.k===s.comparisonFrom&&x.pairs!==current.pairs)
 const common=options.reduce((best,x)=>x.pairs>best.pairs?x:best)
 let target=null
 if(!incoming){
  if(previous)target=previous
  else if(rare.pairs<current.pairs)target=rare
  else if(common.pairs>current.pairs)target=common
 }
 return {current,first,rare,common,target,returning:!!previous&&!incoming,total:comb(box.ids.length),size:options.length}
}

// Never turn a seen title into a candidate. The denominator describes
// the underlying film collection and never depends on the local shelf.
export function singleDoors(box,range){
 const out=[]
 for(const k of box.ids){
  const near=network(box,range).near.get(k)
  if(near.size!==2)continue
  const [a,b]=[...near].sort()
  out.push({a,b,k})
 }
 return out
}

const title=(b,k)=>esc(b.films.get(k).title)
const doc=(b,k)=>ext(ref('e',b.films.get(k).slug),b.films.get(k).title)
export function comparison(box,s){
 const both=scarceChoice(box,s)
 if(!both||s.incoming)return ''
 const {target,current,total,returning}=both
 const text=current.pairs===1?'이 두 편을 골라야만 나오는 후보':fmt(total)+'쌍 중 '+fmt(current.pairs)+'쌍의 공통 후보'
 const note=`<button type="button" class="rare-explain" aria-controls="rare-proof" data-act="distribution">
 <span>〈${title(box,current.k)}〉 · ${text}</span><span aria-hidden="true">ⓘ</span><span class="vis">조합 수와 영화별 예시 보기</span></button>`
 if(!target)return '<div class="rare-band rare-solo">'+note+'</div>'
 const lower=current.pairs>target.pairs
 const label=returning?'이전 선택으로 돌아가기':lower?'더 적은 조합에 나오는 영화':'더 많은 조합에 나오는 영화'
 return `<div class="rare-band">${note}
 <button class="rare-option" type="button" data-act="rare" data-key="${target.k}" aria-controls="candidates">
 <span><small>${label}</small>
 <b>${title(box,target.k)}</b></span><span class="stub-count">${fmt(target.pairs)}쌍 <i aria-hidden="true">${returning?'↶':'→'}</i></span></button></div>`
}

export function scarcityEvidence(box,s,stamp){
 const set=scarceChoice(box,s)
 if(!set)return ''
 const {current:c,total}=set
 const pairs=singleDoors(box,s.range)
 const ink=pairs.map(i=>{
  const seen=s.off?.includes(i.k)
  const selected=c.k===i.k
  const note=selected?'지금 고른 영화':seen?'본 영화':''
  const details=`<div class="rare-picks">${title(box,i.a)} × ${title(box,i.b)}</div>`
  return `<li>${details}<div class="rare-find">${doc(box,i.k)}</div>`+(seen||selected||s.incoming?(note?'<small>'+note+'</small>':''):'<button type="button" data-act="rare-pair" data-key="'+i.k+'">이 두 편 넣기 <span class="vis">'+title(box,i.a)+' · '+ title(box,i.b)+'</span><span aria-hidden="true"> →</span></button>')+'</li>'
 }).join('')
 return `<section id="rare-proof" class="rare-proof" aria-labelledby="rare-title" tabindex="-1"><h3 id="rare-title">다른 두 편을 골라도 나올까요?</h3>
 <p>영화 ${box.ids.length}편 중 두 편을 고르는 방법은 ${fmt(total)}가지예요. 그중 <b>${fmt(c.pairs)}가지</b>에서 〈${doc(box,c.k)}〉가 공통 후보로 나옵니다.</p>
 <details><summary>이 영화를 고를 수 있는 조합 수 계산법</summary>
 <p>〈${title(box,c.k)}〉와 같은 답변에 나온 영화는 ${c.d}편이에요. 그중 서로 다른 두 편을 고르면 둘 다 이 영화와 이어져요. 두 편의 순서만 바꾼 경우는 한 번만 셌어요.</p>
 <p class="rare-math">${c.d} × ${c.d-1} ÷ 2 = ${fmt(c.pairs)}쌍</p>
 <p>본 영화 표시는 후보를 고를 때만 반영해요. 쌍의 수는 같은 기간 전체 목록으로 계산했어요. 실제 관객 수나 작품의 인기도를 뜻하지 않아요.</p></details>
 ${pairs.length?'<h4>딱 한 쌍에서만 나오는 영화 '+pairs.length+'편</h4><ul>'+ink+'</ul>':''}
 <p>${ext(ref('c',box.edition.category),'GenRank.com 영화 자료')} · ${stamp}</p>
 ${s.incoming?'':'<button class="rare-return" type="button" data-act="back-from-proof">↑ 선택한 영화로 돌아가기</button>'}</section>`
}
