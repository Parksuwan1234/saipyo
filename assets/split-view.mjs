import {esc,ext,ref,ico,stamp} from './common.mjs'
import {isoKST} from './house.mjs'
import {two,monthDay} from './club.mjs'
import {dayTicket,lastWeek,halfURL} from './together.mjs'
import {tag,chair,qr} from './booth-view.mjs'

const more=ico('right',15)
const yearless=s=>s.slice(5,10).replace('-','.')
const byTitle=(h,k,label)=>ext(ref('e',h.films.get(k).slug),label,'film-src')
const linkToCategory=(data,txt)=>ext(ref('c',data.category),txt,'film-src')
const mark=(side,attr='')=>`<i aria-hidden="true" class="half-mark ${attr}">${side.toUpperCase()}</i>`
const printed=(c,r,side)=>{
 const k=r[side],n=r[side.toUpperCase()].length
 return `<span class="split-film">${mark(side)}<span>${tag(c.h,k)}<small>${byTitle(c.h,k,'연결 '+n+'편 ↗')}</small></span></span>`
}
export function strip(c,set,{day=null,solved=[],local=true}={}){
 const row=day?dayTicket(set,day):set.sequence[0]
 if(!row)return ''
 const yes=solved.includes(day)
 return `<section class="split-strip" aria-label="매일 바뀌는 반쪽 티켓">
 <div class="split-day"><button data-do="pocket" aria-label="내가 찾은 영화 ${solved.length}일, 티켓 수첩 열기">
 <i aria-hidden="true">${day?yearless(day):'01'}</i><span>${yes?'오늘 한 편 찾음':'오늘의 반쪽 티켓'}<small>${solved.length?'수첩 '+solved.length+'일 · '+(local?'이 기기':'이 창'):'매일 0시 새 표 · 수첩'} ${more}</small></span></button></div>
 <div class="split-two">${printed(c,row,'a')}<i class="plus" aria-hidden="true">+</i>${printed(c,row,'b')}</div>
 <div class="split-act"><span>${yes?'내일은 다른 영화가 나와요.':'두 표에 겹치는 영화는 한 편.'}</span><button data-do="daily">${yes?'정답 보기':'두 장 맞춰 보기'} ${more}</button></div>
 </section>`
}
function card(c,r,s,hide=false){
 const k=r[s],N=r[s.toUpperCase()].length
 return `<section class="torn side-${s} ${hide?'closed':''}" aria-label="${s.toUpperCase()}표">
 <div class="torn-name"><b>${s.toUpperCase()}</b><span>${hide?'상대방의 표':tag(c.h,k)}</span></div>
 ${hide?`<div class="torn-closed"><p>혼자서도 풀 수 있어요.</p><button data-do="unfold">두 장 펼치기 ${more}</button></div>`:`<p>${byTitle(c.h,k,N+'편과 함께 언급 ↗')}</p>
 <ol>${r.options.map((z,i)=>{
   const hit=c.h.link(k,z)
   return `<li class="${hit?'hit':''}"><i>${two(i+1)}</i>${hit?esc(c.h.name(z)):'—'}</li>`
 }).join('')}</ol>`}
 </section>`
}
function twin(c,r){
 const {h}=c
 const names=r.options.map(k=>esc(h.name(k)))
 return `<div class="duo-rows">
 ${r.options.map((k,i)=>`<button data-guess="${k}">
 <i>${two(i+1)}</i><b>${names[i]}</b>${more}</button>`).join('')}</div>`
}
function common(c,r){
 const {h}=c
 return `<div class="combo-viz" role="img" aria-label="80편 중 주황은 A에만 나온 영화, 초록은 B에만 나온 영화, 별 하나는 두 목록의 공통 영화입니다.">
 <div class="seats-merge">${h.ids.map(k=>{
  const seen=r.A.includes(k),also=r.B.includes(k)
  return `<i class="${seen&&also?'join':seen?'one':also?'two':''}" title="${esc(h.name(k))}">${seen&&also?'★':''}</i>`
 }).join('')}</div>
 <div><p>A표　${r.A.length}편<br>B표　${r.B.length}편</p>
 <b>★ ${chair(h,r.answer)} 한 편</b></div></div>`
}
function evidence(c,r,side){
 const {h,prompts,data}=c
 const key=r[side],edge=h.link(key,r.answer)
 const q=prompts.get(edge.example?.slug)
 const line=tag(h,key)+' × '+tag(h,r.answer)
 return `<li><div><b>${side.toUpperCase()}</b> ${line}  <strong>${byTitle(h,key,'함께 '+edge.n+'회 ↗')}</strong></div>
 <p>${q?yearless(data.week)+' 시작 주 사례 · '+ext(ref('q',q.slug),q.text+' ('+edge.example.count+'회) ↗'):linkToCategory(data,'영화 분류 원문 ↗')+' · 마지막 주의 질문 예시는 없습니다.'}</p></li>`
}
export function answer(c,set,r,{saved=false,local=true,isToday=false}={}){
 const {h,data}=c
 const all=set.answers.get(r.answer).filter(x=>x.distinct)
 const solid=all.filter(v=>v.stable)
 const qty=all.length, num=byTitle(h,r.answer,qty+'쌍')
 return `<section class="correct-half"><div class="found-line"><span>정답</span> ${tag(h,r.answer)}<small>${saved?(local?'수첩에 저장됨':'이 창에만 기록'):'보낸 표의 해답'}</small></div>
 ${common(c,r)}
 <p class="pc-copy">${tag(h,r.a)} 후보 ${r.A.length}편과 ${tag(h,r.b)} 후보 ${r.B.length}편. 두 목록에 모두 남는 작품은 딱 한 편이에요.</p>
 <div class="pc-actions"><button data-do="bring" class="pc-fill">상영표에 꼭 넣기</button>
 <button data-do="partner" class="pc-outline">반쪽 나누기 ${ico('share',15)}</button></div>
 <ul class="two-proofs">${evidence(c,r,'a')}${evidence(c,r,'b')}</ul>
 <p class="pc-source">${stamp(data)} · 두 영화씩 따로 센 횟수예요. 세 편이 같은 답변에 나왔는지는 알 수 없어요.</p>
 <p class="pc-copy">두 번 이상 함께 나온 연결만 인정하면 ${r.stable?'이 정답이 그대로 남아요.':'이 표는 한쪽 이상의 연결이 끊겨 공통 작품이 없어져요.'} 이 영화가 정답인 ${num} 가운데 ${solid.length}쌍이 그 조건에서도 이어집니다.</p>
 <div class="pc-links"><button data-do="unmask">${set.separate}쌍의 근거</button><button data-do="mineagain">다시 풀기</button><button data-do="pocket">내 티켓 수첩 ${more}</button></div>
 <p class="pc-source">${isToday?'한국 시각 자정에 다른 표가 와요.':'보낸 날짜가 달라도 같은 문제를 풀 수 있어요.'}</p></section>`
}
export function playHalf(c,set,r,side,{opened=false,wrong='',isToday=false}={}){
 const other=side==='a'?'b':'a'
 const msg=wrong?`〈${esc(c.h.name(wrong))}〉 선택. ${r.A.includes(wrong)?'A':'B'}표에만 있어요. 양쪽에 있는 제목을 골라 보세요.`:''
 return `<div class="half-scene"><div class="half-intro"><b>${isToday?'오늘의 한 편':'함께 받은 표'}</b><span>${yearless(c.data.from)}~${yearless(c.data.week)} 시작 4주</span></div>
 <p class="pc-copy">단서 영화와 같은 AI 답변에 나온 제목만 표에 찍혔어요. 두 표에서 <b>제목이 겹치는 칸</b>은 몇 번일까요?</p>
 <div class="torn-pair">${card(c,r,'a',!opened&&side!=='a')}${card(c,r,'b',!opened&&side!=='b')}</div>
 <div class="split-opts"><button data-do="partner">${ico('share',15)} ${other.toUpperCase()}표 나누기</button>
 <button data-do="unfold">${opened?'한 장씩 보기':'혼자서 두 장 펼치기'}</button></div>
 <div class="half-note" role="status">${msg||'보기 셋 중에서 한 편을 골라 보세요.'}</div>${twin(c,r)}
 <div class="half-end"><span>${stamp(c.data,true)}</span><button data-do="unmask">만든 방법 ${more}</button></div>
 </div>`
}
export function shareHalf(c,row,side,href){
 const upper=side.toUpperCase()
 const msg=`내 표와 네 표에 똑같이 찍힌 영화, 몇 번일까? ${upper}표에서 보이는 두 제목을 알려 줘.`
 return `<p class="pc-copy">내 화면엔 ${side==='a'?'B':'A'}표를 남기고, 친구에게는 ${upper}표만 건네요. 서로 보이는 두 제목을 불러 보세요.</p>
 <div class="share-slip">${card(c,row,side)}${qr(href,upper+'표를 여는 QR')}</div>
 <label for="passURL" class="pc-field">${upper}표 주소</label><input class="pc-entry" readonly id="passURL" value="${esc(href)}" data-msg="${esc(msg)}">
 <div class="pc-actions"><button class="pc-fill" data-do="copyText">문구와 주소 복사</button><button class="pc-outline" data-do="imageHalf">그림표 저장</button></div>
 <p id="shareNote" role="status" class="pc-source">주소에는 단서 번호와 측정 주, 표 종류만 담았습니다. 모임 일정과 내 기록은 공유하지 않아요.</p>
 <div class="pc-links"><button data-do="mineagain">내 표로 돌아가기</button><button data-do="copy">주소만 복사</button></div>`
}
export function pocket(c,set,days,today,local){
 const week=lastWeek(set,days,today)
 return `<p class="pc-copy">한국 시각 자정마다 새 표가 나옵니다. 오늘 정답을 맞히면 표 한 장이 남아요. ${local?'이 브라우저에서만 최근 90장까지 보관합니다.':'이 창을 닫으면 새 기록은 사라집니다.'}</p>
 <ul class="pocket-days">${week.slice().reverse().map(w=>`<li><time datetime="${w.day}">${monthDay(w.day)}</time>${w.done?`<b>${tag(c.h,w.row.answer)}</b><button data-old="${w.row.id}">다시 보기 ${more}</button>`:w.day===today?'<button data-do="daily">오늘 표 펼치기 →</button>':'<span>받은 표 없음</span>'}</li>`).join('')}</ul>
 ${days.length>week.filter(w=>w.done).length?`<details><summary>지난 표</summary>${days.filter(t=>t<week[0].day).reverse().map(d=>`<button class="pc-text" data-old="${dayTicket(set,d).id}">${d}  ·  ${esc(c.h.name(dayTicket(set,d).answer))}</button>`).join('')}</details>`:''}
 <p class="pc-copy">정답을 상영표에 고정하려면 해당 표를 다시 열어 보세요. 이번에 고른 열 편을 먼저 확인할 수 있어요.</p>
 <button class="pc-fill" data-do="daily">오늘의 반쪽 티켓 ${more}</button>
 <p class="pc-source">${stamp(c.data)}</p>`
}

// A source-backed, crawlable note stays readable if JS or the edition fails.
// Keep the result for the example behind a disclosure so the player can guess.
export function firstStudy(c,set){
 const {h,data}=c,lead=set.prominent[0],often=h.byCount[0],first=set.sequence[0]
 if(!first||!lead)return ''
 const top=set.prominent.find(o=>o.key===often)
 const title=k=>tag(h,k,'film-src')
 const scale=(key,v)=>`<tr><th scope="row">${title(key)}</th><td>${h.films.get(key).n}회</td><td>${v?.pool.length||0}쌍</td><td>${v?.solid||0}쌍</td></tr>`
 return `<section class="pc-stories source-notes" id="duet-study" aria-label="두 표의 관찰 기록">
 <article><div class="pc-slug"><i></i>영사실 노트 <span></span>02</div>
 <h2>언급이 가장 많으면,<br>두 표에 더 자주 겹칠까?</h2>
 <p>${linkToCategory(data,'영화 80편')} 중 두 편을 고르는 경우는 ${set.pairs.toLocaleString('ko-KR')}쌍. 각 영화와 같은 답변에 나온 작품을 모아 두 목록을 겹쳤더니, 공통 작품이 한 편뿐인 경우가 ${set.unique}쌍이었어요.</p>
 <p>한쪽 목록에 후보가 하나뿐인 경우를 빼니 ${set.rows.length}쌍. 두 단서가 서로 함께 나온 경우도 빼니 <b>${set.separate}쌍</b>이 남았습니다.</p>
 <table><caption>언급 1위와 공통 작품 횟수 1위 비교</caption>
 <thead><tr><th scope="col">작품 원문 ↗</th><th scope="col">언급</th><th scope="col">정답</th><th scope="col">유지¹</th></tr></thead>
 <tbody>${scale(often,top)}${often===lead.key?'':scale(lead.key,lead)}</tbody></table>
 <p class="pc-source">¹ ${set.separate}쌍을 고정한 채 한 번뿐인 연결을 지우면 ${set.stable.length}쌍에 같은 정답이 남아요. 정답 영화는 ${set.prominent.length}편에서 ${set.stillAnswers}편으로 줄어듭니다. 두 영화의 유지 비율은 각각 ${top?.solid||0}/${top?.pool.length||0}, ${lead.solid}/${lead.pool.length}입니다. 한 번의 언급이 여러 문제에 쓰일 수 있어요.</p>
 <div class="pc-studyacts"><button class="pc-outline" data-do="unmask">${set.prominent.length}편 모두 보기 ${more}</button><button class="pc-text" data-do="auditCsv">${set.separate}쌍 근거표 저장 ↓</button></div>
 </article>
 <aside><div class="pc-slug"><i></i>한 장씩 살펴보기</div>
 <h2>${title(first.a)}<br>그리고 ${title(first.b)}</h2>
 <p>첫 영화와 함께 나온 ${first.A.length}편. 두 번째 영화와 함께 나온 ${first.B.length}편. 양쪽에 다 있는 한 편을 찾아보세요.</p>
 <a class="read-half" href="${halfURL(set,first.id,'a')}">두 장 맞춰 보기 ${more}</a>
 <details><summary>이 문제의 정답과 질문 원문</summary><p>정답은 ${title(first.answer)}.</p><ul class="two-proofs">${evidence(c,first,'a')}${evidence(c,first,'b')}</ul></details>
 <p class="pc-source">${stamp(data)}<br>두 영화씩 따로 관찰했습니다. 세 편이 한꺼번에 나왔는지, 관객이 실제로 좋아하는지는 알 수 없습니다.</p>
 </aside></section>`
}

export function report(c,set){
 const {h,data}=c,lead=set.prominent[0],often=h.byCount[0],who=set.prominent.find(g=>g.key===often)
 const a=set.prominent
 return `<section class="pair-report">
 <p class="pc-copy">${linkToCategory(data,'영화 80편')}에서 서로 다른 두 편을 고르는 경우는 ${set.pairs.toLocaleString('ko-KR')}쌍입니다. 각 영화와 같은 AI 답변에 한 번이라도 함께 나온 작품의 목록을 만들어 겹쳤습니다. 원래 영화 자신은 자기 목록에서 뺐어요.</p>
 <ol class="split-count"><li>겹치는 영화가 한 편뿐인 쌍 <b>${set.unique}</b></li>
 <li>한쪽만 보고도 맞히는 쌍 ${set.unique-set.rows.length}개 제외 <b>${set.rows.length}</b></li>
 <li>두 단서도 서로 연결된 ${set.rows.length-set.separate}쌍 제외 <b>${set.separate}</b></li></ol>
 <h3>가장 많이 나온 영화가 가장 자주 정답일까요?</h3>
 <p class="pc-copy">${tag(h,lead.key)}의 언급 횟수는 ${h.films.get(lead.key).n}회인데, 이 영화가 유일한 답인 표는 ${lead.pool.length}쌍이에요. 언급 1위 ${tag(h,often)}의 경우 ${h.films.get(often).n}회 언급에 정답은 ${who?.pool.length||0}쌍입니다. 단서를 고른 쌍을 센 값이라 한 번의 언급도 여러 문제에 쓰일 수 있어요.</p>
 <p class="pc-copy">${set.separate}쌍을 고정하고 한 번뿐인 연결을 지우면 그중 ${set.stable.length}쌍에서 같은 한 편이 남습니다. 정답 영화는 ${a.length}종에서 ${set.stillAnswers}종으로 줄어요. 조건을 바꾼 뒤 새로 생기는 문제는 더하지 않았습니다.</p>
 <p class="pc-source">${stamp(data)} · 아래 수치는 이 목록에서 계산한 값입니다. 영화 제목을 누르면 해당 작품 원문이 열립니다. 관람객 수와 선호도는 알 수 없어요.</p>
 <table><caption>정답 영화별 문제 수</caption><thead><tr><th>영화 원문 ↗</th><th>정답</th><th>2회 이상 유지</th></tr></thead>
 <tbody>${a.map(g=>`<tr><td>${tag(h,g.key)}</td><td>${g.pool.length}</td><td>${g.solid}</td></tr>`).join('')}</tbody></table>
 <div class="pc-actions"><button class="pc-outline" data-do="auditCsv">근거표 저장</button><button class="pc-fill" data-do="mine">문제로 돌아가기</button></div>
 <p class="pc-source">근거표는 이 집계에 쓴 두 작품과 정답, 각 연결의 관측 횟수, 해당 영화의 출처를 담습니다. 미리 보면 정답을 알게 됩니다.</p>
 </section>`
}
