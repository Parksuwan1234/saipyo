import {ext,ref,esc} from './common.mjs'
import {oneReport,withoutOne} from './one-question.mjs'
const film=(box,id)=>box.films.get(id).title
const named=(box,id)=>ext(ref('e',box.films.get(id).slug),film(box,id))
const num=n=>n.toLocaleString('ko-KR')
const prompt=(box,q,n)=>ext(ref('q',q),box.prompts.get(q)+(n?' · '+n+'회':'')+' ↗')
const source=box=>ext(ref('c',box.edition.category),'출처 GenRank.com')+' · '+box.edition.week+' 시작 1주'
export function watchLinks(title) {
 const service='https://www.justwatch.com/kr/검색?q='+encodeURIComponent(title)
 const times='https://search.naver.com/search.naver?query='+encodeURIComponent(title+' 영화 상영시간표')
 return '<nav class="watch-path" aria-label="'+esc(title)+' 시청처 찾기">'+
  ext(service,'어디서 볼까? ↗','where')+ext(times,'상영시간표 검색 ↗')+'</nav>'
}
export function sampleLinks(box,state,row) {
 if(!row)return ''
 const linked=[state.a,state.b].map((k,i)=>{
  const link=box.week.link(k,row.k)
  if(!link)return ''
  const [q,n]=link.questions[0]
  return '<span><b>'+('AB'[i])+'</b>'+prompt(box,q,n)+'</span>'
 }).join('')
 if(!linked)return ''
 return '<div class="direct-prompts"><small>'+source(box)+' · 연결별 질문 예시</small>'+linked+'</div>'
}
// A tiny physical seat map of all pairs with exactly one bridge. Rows wrap
// from the top left. Grouping is by robustness, not popularity or order.
function seats(n,total) {
 const columns=23,lines=Math.ceil(total/columns)
 let marks=''
 for(let i=0;i<total;i++){
  const x=i%columns*8+1,y=Math.floor(i/columns)*7+1
  marks+=i<n?'<rect x="'+x+'" y="'+y+'" width="6" height="5" rx="1" fill="#ffc358"/>':'<path d="M'+x+' '+y+'h5v4h-5z" fill="none" stroke="#6d9180" stroke-width=".85"/>'
 }
 return '<svg aria-hidden="true" viewBox="0 0 '+columns*8+' '+lines*7+'">'+marks+'</svg>'
}
export function headline(box) {
 const {sole,stable,fragile,grouped,impacts}=oneReport(box)
 if(!sole.length||!stable.length||!impacts.length)return ''
 const [q,n]=impacts[0], [k,m]=grouped[0]
 return `<section class="one-data" aria-labelledby="one-title">
 <div class="one-chart">${seats(stable.length,sole.length)}<small>한 칸이 영화 한 쌍 · 노란 칸은 끝까지 남은 쌍</small></div>
 <div class="one-story"><small>${source(box)}</small>
 <h2 id="one-title">질문 한 장에 사라지는 영화</h2>
 <p>공통 후보가 한 편인 <strong>${sole.length}쌍</strong> 중 <strong>${fragile.length}쌍</strong>은 특정 질문 하나를 빼면 후보가 사라졌어요. ‘${prompt(box,q)}’ 하나만 빼도 ${n}쌍에서 그랬어요.</p>
 <p>어느 질문을 빼도 남은 ${stable.length}쌍. 그중 ${m}쌍을 잇는 영화는 <strong>${named(box,k)}</strong>이었어요.</p>
 <button type="button" data-act="survivors">끝까지 남은 ${stable.length}쌍 보기 →</button>
 <details><summary>어떻게 셌을까?</summary><p>영화 ${box.ids.length}편을 순서 없이 두 편씩 짝지은 ${num(box.stats.pairs)}쌍에서 시작했어요. 두 영화와 각각 같은 AI 답변에 등장한 세 번째 영화가 딱 하나인 쌍만 골랐어요. ‘봤어요’는 적용하지 않았어요.</p>
 <p>조사한 질문 ${box.facts.checked}개 중 하나에 딸린 답변을 양쪽에서 모두 빼고, 원상 복구한 뒤 다른 질문으로 반복했어요. 어느 한쪽 연결이라도 끊어진 쌍을 한 번만 세었어요. ${n}쌍은 ${fragile.length}쌍에 포함돼요. 이 기록은 관객의 평가나 현재 상영 여부를 알려 주지 않아요.</p></details></div></section>`
}
export function trialButton(box,s) {
 const {find,stable}=oneReport(box)
 const r=find(s.a,s.b)
 if(!r&&!stable.length)return ''
 const active=r&&!s.incoming&&s.off.includes(r.k)
 const text=r&&!active?'질문 하나를 빼도 〈'+esc(film(box,r.k))+'〉가 남을까?':'어느 질문을 빼도 남는 '+stable.length+'쌍'
 return `<button class="experiment" type="button" data-act="${r&&!active?'lens':'survivors'}" aria-haspopup="dialog"><i aria-hidden="true">✂</i><span><small>${box.edition.week} 시작 1주</small>${text}</span><b>실험하기 →</b></button>`
}
export function trialView(box,row,omit) {
 const c=withoutOne(box,row.a,row.b,row.k,omit)
 const {sole,stable,fragile}=oneReport(box)
 const linked=(side,k,qs)=>'<div class="why"><b>'+side+' · '+named(box,k)+'</b>'+
  qs.map(([q,n])=>'<p class="'+(omit===q?'cut-out':'')+'">'+prompt(box,q,n)+'</p>').join('')+'</div>'
 const studied=omit==null?'한 장을 빼 보세요':c.kept?'두 연결이 모두 남았어요':(c.l?'B 쪽':c.r?'A 쪽':'양쪽')+' 연결이 끊어졌어요'
 const opts=row.prompts.map((q,i)=>`<button type="button" data-act="omit" id="remove-${i}" data-idx="${i}" aria-pressed="${omit===q}"><i>${omit===q?'복원':'빼기'}</i><span>${esc(box.prompts.get(q))}</span></button>`).join('')
 const pos=stable.findIndex(x=>x.a===row.a&&x.b===row.b||x.a===row.b&&x.b===row.a)
 return `<section class="lens">
 <p class="lens-head">A · ${named(box,row.a)} × B · ${named(box,row.b)}</p>
 <div class="reveal" role="status"><p><b>A · ${c.l}회</b><i class="${c.l?'':'apart'}"></i><strong>${c.kept?named(box,row.k):'공통 후보 없음'}</strong><i class="${c.r?'':'apart'}"></i><b>B · ${c.r}회</b></p>${studied}</div>
 <div class="strips">${opts}</div>
 <p class="side-note">선택한 질문 하나의 답변만 양쪽에서 함께 제외해요. 다른 질문을 누르면 이전 질문은 돌아와요.</p>
 <div class="lens-meta">${source(box)} · 전체 ${box.facts.checked}개 질문 중 이 영화와 이어진 질문</div>
 ${linked('A',c.a,c.left)}${linked('B',c.b,c.right)}
 <p class="verdict">${row.critical.length?'이 조합은 '+sole.length+'쌍 중 질문 하나로 결과가 달라지는 '+fragile.length+'쌍에 들어요.':'어느 질문을 하나 빼도 두 연결이 남는 조합이에요. ('+(pos+1)+'/'+stable.length+')'}</p>
 <div class="lens-actions"><button data-act="lens-switch">${pos<0?'끝까지 남는 쌍 보기':'다음 쌍 보기'} →</button><button data-act="lens-copy">실험 주소 복사</button></div>
 <p class="lens-copy-state" id="lens-status" role="status"></p>
 <button class="lens-use" data-act="lens-use">원래 자료로 두 편 불러오기</button>
 <p class="side-note">여기서는 본 영화도 포함해요. 원래 표로 돌아가면 내 ‘봤어요’ 표시가 다시 적용돼요.</p>
 </section>`
}
