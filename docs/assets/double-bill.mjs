// Two different stories can connect the same films. Hiding one number
// until the reveal lets two people make the same guess on different screens.
import {esc,ref,ext} from './common.mjs'
import {isoKST,isDay} from './house.mjs'
const memo=new WeakMap()
const n=x=>x.toLocaleString('ko-KR')
const names=(q,k)=>q.films.get(k).title
const link=(q,k)=>ext(ref('e',q.films.get(k).slug),names(q,k))
const cat=q=>ext(ref('c',q.edition.category),'GenRank.com 영화')
const order=(a,b)=>a.k<b.k?-1:a.k>b.k?1:0

// All questions refer to the unfiltered 4-week collection. Never export
// a list of seen titles, player answers or a session ID in the challenge URL.
export function programme(box){
 if(memo.has(box))return memo.get(box)
 const cards=[],byId=new Map(),byPair=new Map(),total=box.ids.length*(box.ids.length-1)/2
 const counts=new Map(box.ids.map(k=>{
  const d=box.all.near.get(k).size
  return [k,{k,d,count:d*(d-1)/2}]
 }))
 for(const [i,a] of box.ids.entries())for(const b of box.ids.slice(i+1)){
  const choices=box.all.both(a,b).map(x=>counts.get(x.k))
  if(choices.length<2)continue
  choices.sort((x,y)=>x.count-y.count||order(x,y))
  const lo=choices[0],hi=choices.at(-1)
  if(lo.count===hi.count)continue
  const id=a.slice(1)+b.slice(1)
  // Vary the side by input pair, independent of popularity. The same link must always keep its order.
  const sides=Math.imul(Number(id),2654435761)<0?[hi,lo]:[lo,hi]
  const card={id,a,b,sides,lo,hi,total}
  cards.push(card);byId.set(id,card);byPair.set(b+a,card);byPair.set(a+b,card)
 }
 const first=cards.slice().sort((x,y)=>x.lo.count-y.lo.count||y.hi.count-x.hi.count)[0]??null
 const pool=cards.filter(x=>x!==first)
 // Interleave by rare title. A run of dates should not just be the
 // same famous film paired with 20 neighbours in key order.
 const bins=new Map()
 for(const card of pool){
  if(!bins.has(card.lo.k))bins.set(card.lo.k,[])
  bins.get(card.lo.k).push(card)
 }
 const series=[]
 for(let i=0;series.length<pool.length;i++){
  for(const batch of bins.values())if(batch[i])series.push(batch[i])
 }
 const daily=(day=isoKST())=>{
  if(!isDay(day))return null
  if(!series.length)return first
  const index=(Date.parse(day)-Date.parse(box.edition.week))/86400000
  return series[((index%series.length)+series.length)%series.length]
 }
 const after=card=>card===first?daily():series[(series.indexOf(card)+1)%series.length]||first
 const value={first,byId,byPair,series,daily,after,total}
 memo.set(box,value)
 return value
}
export function questionHash(box,card){
 return card&&programme(box).byId.get(card.id)===card?'#film/'+box.edition.week+'/'+card.id:null
}
export function readQuestion(box,hash){
 if(typeof hash!=='string')return null
 const m=hash.match(/^#film\/(20\d\d-\d\d-\d\d)\/(\d{4})$/)
 if(!m||m[0]!==hash||m[1]!==box.edition.week)return null
 return programme(box).byId.get(m[2])||null
}
export function teaser(box,s){
 if(s.incoming)return ''
 const deck=programme(box),card=deck.first
 if(!card)return ''
 const one=card.lo.count===1
 const ask=one?'딱 한 쌍에만 나오는 영화는?':'어느 쪽이 더 적은 쌍에 나올까?'
 return '<button type="button" class="film-question" data-act="ask-film" data-key="'+card.id+'" aria-haspopup="dialog">'+
  '<span class="fq-mark" aria-hidden="true"><b>'+(one?'1':'?')+'</b> / '+n(card.total)+'</span>'+
  '<span>'+ask+'<small class="vis">4주 · '+n(card.total)+'쌍</small></span><strong>맞혀 보기 <i aria-hidden="true">→</i></strong></button>'
}
function resultRow(box,card,o,selected){
 const m=o.k===card.lo.k
 return '<div class="fq-result'+(m?' only':'')+'"><div><b>'+link(box,o.k)+'</b><small>'+(m?'정답':'')+(selected===o.k?(m?' · 내 선택':'내 선택'):'')+'</small></div>'+
  '<span>'+n(o.d)+'편과 연결</span><strong>'+n(o.count)+'쌍</strong></div>'
}
export function questionView(box,card,pick=null){
 if(!questionHash(box,card))return ''
 const {a,b,sides,lo,total}=card
 const right=pick===lo.k,done=sides.some(o=>o.k===pick)
 const answer='정답은 〈'+esc(names(box,lo.k))+'〉입니다.'
 const start='<div class="fq-card"><p class="fq-kicker">두 사람이 고른 영화</p><div class="fq-duet"><b>'+link(box,a)+'</b><span aria-hidden="true">×</span><b>'+link(box,b)+'</b></div>'+
  '<p class="fq-copy">'+(done?'두 후보가 각각 몇 쌍에 나왔는지 볼까요?':'영화 '+box.ids.length+'편을 둘씩 짝지으면 '+n(total)+'쌍이에요.')+'</p>'
 const question=lo.count===1?'위 두 편을 골라야만 나오는 후보는?':'더 적은 쌍에서 나오는 공통 후보는?'
 const count=card.hi.count
 const math=o=>n(o.d)+' × '+n(o.d-1)+' ÷ 2 = '+n(o.count)+'쌍'
 const before='<h3>'+question+'</h3><div class="fq-options">'+sides.map((o,i)=>'<button type="button" data-act="guess-film" data-key="'+o.k+'"><span aria-hidden="true">0'+(i+1)+'</span>'+esc(names(box,o.k))+'</button>').join('')+'</div>'+
  '<p class="fq-why">두 후보 모두 위의 각 영화와 같은 AI 답변에 나온 적이 있어요. 세 편이 한꺼번에 나올 필요는 없어요.</p>'
 const after='<h3>'+answer+'</h3>'+[lo,card.hi].map(o=>resultRow(box,card,o,pick)).join('')+
  '<p class="fq-why">'+(lo.count===1?'두 편과만 연결돼서 그중 하나만 바꿔도 후보에서 빠져요.':'연결된 영화 중 두 편을 고르는 방법을 세었어요.')+' 실제 인기도와는 달라요.</p>'+
  '<details><summary>어떻게 '+n(lo.count)+'쌍과 '+n(count)+'쌍이 됐나요?</summary>'+
  '<p>후보와 같은 답변에 등장한 다른 영화 중 순서 없이 두 편씩 골랐어요. ‘회’는 각 영화와 함께 언급된 횟수예요.</p>'+
  [lo,card.hi].map(o=>'<p><b>'+link(box,o.k)+'</b> · '+math(o)+'<br>'+link(box,a)+' '+box.all.link(a,o.k).n+'회 · '+link(box,b)+' '+box.all.link(b,o.k).n+'회</p>').join('')+'</details>'+
  '<div class="fq-watch">'+[lo,card.hi].map(o=>'<button type="button" data-act="watch-film" data-key="'+o.k+'">〈'+esc(names(box,o.k))+'〉 고르기</button>').join('')+'</div>'
 const deck=programme(box),today=deck.daily(),next=deck.after(card)
 const another=next&&next!==card?'<button type="button" data-act="more-film">'+(next===today?'오늘의 문제':'다음 문제')+' →</button>':''
 const mine=done?(right?'맞혔어요':'아쉬워요'):'영화 한 문제'
 return {heading:mine,body:start+(done?after:before)+
  '<p class="fq-cite">'+cat(box)+' · '+esc(box.edition.from)+' ~ '+esc(box.edition.week)+' 시작 4주</p>'+
  '<div class="fq-tools"><button type="button" data-act="copy-film">친구에게 줄 문제 복사</button>'+another+'</div>'+
  '<p id="fq-note" role="status"></p><p class="fq-fine">문제 주소에 내가 고른 답과 본 영화 목록은 없어요. 오늘의 문제는 한국 시간 자정에 바뀌어요.</p></div>'}
}
