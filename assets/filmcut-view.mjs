import {teaser} from './double-bill.mjs'
import {comparison,scarcityEvidence} from './rare-pair.mjs'
import {nextDate,encoreButton} from './next-date.mjs'
import {headline,trialButton,sampleLinks,watchLinks} from './question-view.mjs'
import {esc,ref,ext} from './common.mjs'
import {optionsForTwo} from './two-nights.mjs'
import {doubleFace,nightsExample} from './nights-view.mjs'
const ico=(name,size=18)=>{
 const d={arrow:'M4 12h16M13 5l7 7-7 7',swap:'M3 7h16l-4-4M21 17H5l4 4',close:'M5 5l14 14M19 5L5 19',clap:'M3 10h18v11H3zM3 10L2 5l17-3 1 5zM7 4l-2 5m7-6-2 5m7-6-2 5',download:'M12 2v14M6 10l6 6 6-6M4 18v3h16v-3',next:'M8 5l7 7-7 7',swapdown:'M4 5h10M4 12h15M4 19h10M20 16v6m-3-3h6',share:'M3 11v9h18v-9M12 15V2m-5 5 5-5 5 5',entry:'M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4ZM15 8v2m0 4v2',save:'M6 3h12v18l-6-4-6 4z',again:'M4 11a8 8 0 1 1 2 7M4 5v6h6',tick:'M4 12l5 5L20 6'}[name]
 return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.85"><path d="${d}"/></svg>`
}
export {ico}
export const pad=n=>String(n).padStart(2,'0')
const md=d=>Number(d.slice(5,7))+'월 '+Number(d.slice(8,10))+'일'
const from=d=>md(d.from)+'~'+md(d.week)+' 시작 4주'
const period=(box,range)=>(range===4?from(box.edition):md(box.edition.week)+' 시작 1주')
const src=(box,s='출처 GenRank.com')=>ext(ref('c',box.edition.category),s)
const direct=(box,k,label)=>ext(ref('e',box.films.get(k).slug),label||box.films.get(k).title)
const name=(box,k)=>esc(box.films.get(k).title)
const frame=(label,a,title)=>`<button type="button" data-act="pick" data-side="${a}" class="choice ${a}" aria-haspopup="dialog" aria-label="${label} 영화 바꾸기, 현재 ${title}"><b>${label}</b><strong>${title}</strong><span>변경 ${ico('next',14)}</span></button>`
export function selectors(box,s){
 return frame('A','a',name(box,s.a))+frame('B','b',name(box,s.b))
}
export function study(box){
 const {stats:t,edition:e,facts:w}=box
 return `<article class="reading">
 <p class="over">두 장의 필름을 만드는 법</p>
 <h2>어떤 질문이 두 영화를 이었을까?</h2>
 <p>각자 한 작품을 고릅니다. AI가 두 작품을 한 답변에서 언급하면 선을 하나 긋고, 양쪽과 각각 선이 이어진 제3의 영화만 남깁니다. 영화 추천 순위나 관객 선호도는 사용하지 않습니다.</p>
 <p>예를 들어 〈7번방의 선물〉에는 천만 관객 영화라는 질문이, 〈곤지암〉에는 공포 영화라는 질문이 붙습니다. 서로 다른 두 질문에 〈파묘〉가 나왔습니다. 세 영화가 한꺼번에 나왔다는 뜻은 아닙니다.</p>
 <h3>80편의 영화를 두 기간으로 비교했어요</h3>
 <p>한국 전국 자료에서 집계한 ${src(box,'영화 80편')}을 고정했습니다. ${period(box,4)}를 합치면 서로 다른 ${src(box,box.all.entries.size+'쌍')}이 연결됩니다. ${period(box,1)}는 ${src(box,w.checked+'개 질문')} 중 이 목록의 작품을 둘 이상 언급한 ${w.questions}개 질문, 정상 답변 ${w.answers}건에서 ${src(box,box.week.entries.size+'쌍')}을 별도로 셌습니다. 한 답변에서 같은 영화는 한 번만 셉니다.</p>
 <p>뒤쪽 ${box.week.entries.size}쌍은 모두 앞의 ${box.all.entries.size}쌍에 들어 있습니다. 이 주의 질문에서 안 보인다고 실제로 두 영화가 무관하다는 뜻은 아닙니다. 자료는 ${e.week.slice(0,4)}년 당시의 기록이고 질문 원문 페이지는 나중에 갱신될 수 있습니다.</p>
 <h3>두 사람이 직접 고를 때</h3>
 <p>순서를 무시한 ${src(box,t.pairs.toLocaleString('ko-KR')+'가지 조합')} 중, 4주 집계에 공통 영화가 한 편인 경우는 ${t.one}가지, 여러 편은 ${(t.pairs-t.one-t.empty).toLocaleString('ko-KR')}가지, 없는 경우는 ${t.empty.toLocaleString('ko-KR')}가지입니다. 없는 연결을 덧붙이지 않습니다.</p>
 <p>여러 편이면 양쪽 동시 언급 횟수 가운데 작은 값이 큰 영화부터, 같으면 합계가 큰 것부터, 다시 같으면 영화 번호 순으로 보여 줍니다. 오른쪽과 왼쪽을 바꿔도 순서는 같습니다. ‘봤어요’는 이 기기에서 후보를 거릅니다. 밖으로 보내는 표에는 이력을 넣지 않습니다.</p>
 <h3>매일 바뀌는 두 영화는 어떻게 뽑을까요?</h3>
 <p>A와 B 사이에 직접 선이 없고, 양쪽 모두 연결된 작품이 둘 이상이며 그 중 겹치는 것이 하나인 경우만 셉니다. 이 세 조건을 각 범위에 따로 적용하면 4주는 ${t.full}쌍, 1주는 ${t.late}쌍입니다.</p>
 <table><caption>${src(box)} · ${e.from}~${e.week} 시작 주</caption>
 <tbody><tr><th>두 범위에서 조건을 모두 충족</th><td>${t.overlap}쌍</td></tr>
 <tr><th>4주에서만 충족. 한 주에는 공통 영화가 없음</th><td>${t.emptyAfter}쌍</td></tr>
 <tr><th>1주에서만 충족. 4주에는 두 단서도 직접 연결</th><td>${t.extraEdge}쌍</td></tr>
 <tr><th>1주에서만 충족. 4주에는 공통 영화가 여러 편</th><td>${t.multiple}쌍</td></tr></tbody></table>
 <p>마지막 줄에 있는 ${t.multiple}가지 조합으로 하루에 한 번씩 다른 표를 냅니다. 이 표는 한국 시각 자정에 바뀝니다. 개인이 고른 조합은 표의 주소를 복사해 다시 열 수 있습니다.</p>
 </article>`
}
function proofRow(box,key,k,range,label){
 const v=(range===4?box.all:box.week).link(key,k)
 const example=box.week.link(key,k)
 return `<li><span class="m${label}">${label}</span><div><strong>${direct(box,key)} × ${direct(box,k)}</strong><small>${period(box,range)} · ${direct(box,key,'같은 답변 '+v.n+'회 ↗')}</small>
 ${range===1?example.questions.map(([q,n])=>`<p>${ext(ref('q',q),box.prompts.get(q)+' · '+n+'회 ↗')}</p>`).join(''):
 `<p>${example?'이 중 마지막 주에 '+example.n+'회. 한 주를 선택하면 질문을 볼 수 있어요.':'마지막 주에는 해당 질문 사례가 없어요.'}</p>`}</div></li>`
}
export function factsPanel(box,s,r){
 const {stats:t}=box
 return `<section class="evidence"><h2>이 영화가 남은 이유</h2>
 <p>${src(box)} · ${period(box,s.range)} · 한국 전국</p><ol>${proofRow(box,s.a,r.k,s.range,'A')}${proofRow(box,s.b,r.k,s.range,'B')}</ol>
 <p>A와의 동시 언급, B와의 동시 언급을 따로 셌어요. 세 편이 한 답변에 나왔다는 뜻은 아니에요.</p>
 ${scarcityEvidence(box,{...s,k:r.k},period(box,s.range))}
 <details><summary>전체 ${t.pairs.toLocaleString('ko-KR')}가지 조합에서 확인한 것</summary>${study(box)}</details></section>`
}
export function indexOfPair(box,start) {
 const x=box.reels.findIndex(t=>t.a===start.a&&t.b===start.b)
 return x<0?'자유 상영':pad(x+1)+' / '+box.reels.length
}
export function ticketFace(box,s){
 const z=box.resolve(s.a,s.b,s.incoming?[]:s.off)
 const one=s.range===1
 const all=one?z.short:z.long
 const list=one?z.visibleShort:z.visibleLong
 const row=list.find(o=>o.k===s.k)||list[0]
 const n=list.length,raw=all.length
 const isSolo=n===1
 const title=row?name(box,row.k):''
 const hidden=raw-n
 const tip=t=>`<button type="button" data-act="${t[0]}" class="paper-link">${t[1]} ${ico('arrow',15)}</button>`
 if(!row){
  if(!one&&!raw){
   const allRoutes=optionsForTwo(box,s.a,s.b)
   const rows=allRoutes.filter(r=>s.incoming||!s.off.includes(r.x)&&!s.off.includes(r.y))
   if(rows.length)return {row:null,n,raw,z,night:true,inside:doubleFace(box,rows,allRoutes.length)}
   if(allRoutes.length)return {row:null,n,raw,z,inside:'<div class="void"><b>본 영화를 빼면 두 밤이 이어지지 않아요.</b><p>다른 두 영화를 고르거나 본 영화 표시를 확인하세요.</p>'+tip(['shelf','본 영화 관리'])+'</div>'}
  }
  const fixed=box.options(s.a,s.off).find(x=>x.long>0)
  const alt=one&&z.visibleLong.length
  const why=hidden?'후보를 모두 봤어요':one?'이 한 주엔 겹치지 않아요':'사이에 놓을 한 편이 없어요'
  const body=hidden?'본 영화 표시를 풀면 목록에 돌아와요.':alt?'4주 전체로 넓히면 '+z.visibleLong.length+'편이 남아요.':fixed?'A는 두고 B만 바꾸면 어떤 영화가 이어질지 볼 수 있어요.':'이번 목록에선 이 조합을 잇는 제3의 영화가 없어요. 다른 단서를 골라 주세요.'
  return {row:null,n,raw,z,inside:`<div class="void"><div class="empty-reel" aria-hidden="true"></div><b>${why}</b><p>${body}</p>
   ${hidden?tip(['shelf','본 영화 관리']):alt?tip(['wide','4주로 넓히기']):fixed?tip(['match','B에 〈'+name(box,fixed.other)+'〉 넣기']):tip(['next','다른 두 편 보기'])}
   <button class="minor" data-act="pick" data-side="a">A 바꾸기</button><button class="minor" data-act="pick" data-side="b">B 바꾸기</button></div>`}
 }
 const chips=list.map((v,i)=>`<span class="split-card"><button type="button" data-act="movie" data-key="${v.k}" aria-pressed="${row.k===v.k}" class="sliver"><i>${pad(i+1)}</i>${name(box,v.k)}</button><a href="${esc(ref('e',box.films.get(v.k).slug))}" aria-label="${name(box,v.k)} · GenRank 원문" title="${name(box,v.k)} 원문" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">↗</a></span>`).join('')
 const note=hidden?' · 본 영화 '+hidden+'편 제외':''
 const label=one&&z.long.length>1&&isSolo&&raw===1?'한 주에도 남은 한 편':isSolo?'한 편이 남았어요':'눌러서 한 편 고르기'
 const peek=isSolo?'':`<div class="phone-pick"><small>공통 ${n}편 중 선택${note}</small><b>${direct(box,row.k)}</b><button type="button" aria-controls="cut-choices" aria-expanded="false" data-act="unfold">후보 ${n}편 펼치기</button></div>`
 return {row,n,raw,z,inside:`<div class="pickline"><b>${label}</b><span>${n}편${note}</span></div>${peek}
 <div id="cut-choices" class="clist ${isSolo?'mono':''}">${isSolo?`<button type="button" class="selected-only" data-act="sources"><span>${title}</span><i>근거 ${ico('next',13)}</i></button>`:chips}</div>`}
}
export function panel(box,s){
 const {row,n,z,inside,night}=ticketFace(box,s),one=s.range===1
 const band=row?comparison(box,{...s,k:row.k}):''
 const next=one?'4주 전체로 돌아가기':z.visibleShort.length?'마지막 한 주만 비추기':'마지막 한 주 보기'
 const windowOption=(value,label,count)=>{
  const active=s.range===value
  const content=label+' <b>'+count+'편</b>'
  return active?`<span aria-current="true">${content}</span>`:`<button type="button" data-act="shift" aria-controls="candidates" aria-label="${next} · ${count}편">${content}</button>`
 }
 const periods=band?`<div role="group" class="choose-window" aria-label="4주 공통 ${z.long.length}편, 마지막 한 주 공통 ${z.short.length}편">${windowOption(4,'4주',z.visibleLong.length)}${windowOption(1,'1주',z.visibleShort.length)}</div>`:''
 const operator=night?`<div class="stripbutton tw-strip-action"><button class="shift" type="button" data-nights="open" aria-haspopup="dialog">두 밤 상영표 만들기 ${ico('entry',20)}</button><p>두 영화의 순서와 날짜를 고를 수 있어요.</p></div>`:`<div class="stripbutton">
 ${band||(!one&&z.visibleLong.length===0?'<button type="button" class="shift" data-act="next">다음 두 편 뽑기 '+ico('swap',19)+'</button>':`<button type="button" data-act="shift" class="shift ${one?'shift-back':''}" aria-controls="candidates">
 <i aria-hidden="true" class="lever"><i></i></i><b>${next}</b>${ico(one?'again':'arrow',19)}</button>`)}
 <p>${src(box)} · ${box.edition.week.slice(0,4)}년 ${period(box,s.range)}<br>
 ${one?'질문 '+box.facts.checked+'개에서 두 편씩 확인했어요.':'A와 B 각각과 같은 AI 답변에 나온 후보예요.'}</p></div>`
 const notSeen=row&&s.off.includes(row.k)
 const nextPair=row&&!s.incoming?nextDate(box,{...s,k:row.k}):null
 const actions=!row?'':`<div class="lastcall">
 <section class="take"><p>${n===1?'오늘 볼 영화':'선택한 영화'} <b>${direct(box,row.k)}</b></p>${watchLinks(box.films.get(row.k).title)}</section>
 <div><button type="button" class="invite" data-act="invite">${ico('entry',20)} <span>입장권 만들기<small>친구에게 보내기 · 내 달력에 담기</small></span></button>
 <button type="button" class="mark-seen" data-act="seen">${ico(notSeen?'again':'tick',17)} ${notSeen?'본 표시 해제':'봤어요'}</button></div>
 <button type="button" class="see-data" data-act="sources">A와 ${directCount(box,s.a,row.k,s.range)}회 · B와 ${directCount(box,s.b,row.k,s.range)}회 함께 나온 근거 ${ico('next',14)}</button></div>
 ${encoreButton(box,nextPair)}`
 const main=`<section class="projector ${one?'projecting':''}" id="desk" aria-labelledby="deskTitle">
 <div class="range-label${band?' roll-control':''}"><b id="deskTitle">${night?'두 밤으로 잇기':one?'마지막 한 주':'네 주 전체'}</b>
 ${night?'<span class="tw-badge">4주 집계 · 첫날 + 둘째 날</span>':periods||`<span class="steps" aria-label="4주 공통 ${z.long.length}편, 마지막 한 주 공통 ${z.short.length}편"><b class="long"><small>4주</small>${z.long.length}편</b> ${ico('arrow',19)} <b class="short"><small>1주</small>${z.short.length}편</b></span>`}</div>
 <div class="film"><div class="gates" aria-hidden="true"></div><div id="candidates">${inside}</div><div class="gates" aria-hidden="true"></div></div>
 ${operator}</section>${actions}
 <div class="cut-refs"><b>GenRank 원문 · 영화별</b>
 ${direct(box,s.a,'A · '+box.films.get(s.a).title)} ${direct(box,s.b,'B · '+box.films.get(s.b).title)}
 ${row?direct(box,row.k,'선택 · '+box.films.get(row.k).title):''}<span>${period(box,s.range)}</span>
 </div>${sampleLinks(box,s,row)}`
 return {main,facts:row?factsPanel(box,s,row):`<section class="evidence">${study(box)}</section>`,row,n,z}
}
function directCount(box,a,k,range){return (range===1?box.week:box.all).link(a,k).n}
export function lead(){
 return `<header class="mast"><a class="logo" href="../"><img alt="" width="35" height="30" src="../assets/mark.svg">사이표</a><nav><button type="button" class="small-btn" data-act="shelf">${ico('save',16)} 본 영화 <span id="savedCount">0</span></button><a href="../">모임 상영표 ${ico('next',15)}</a></nav></header>`
}
export function buildFront(box,s){
 const {main,facts}=panel(box,s)
 const two=nightsExample(box)
 return `<div class="stage"><section class="pitch" aria-label="두 작품 선택">
 <div id="inbox" hidden></div>
 <h1>너 한 편, 나 한 편.<br> <em>같이 볼 건?</em></h1>
 <div id="one-question">${teaser(box,s)}</div>
 <div id="saved-pair"></div>
 <div id="tw-return"></div>
 <div id="picks" tabindex="-1">${selectors(box,s)}</div>
 <button type="button" class="table-entry" data-act="table" aria-haspopup="dialog">
 <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
 <rect x="7" y="2" width="18" height="28" rx="4"/><path d="M10 16h1m4 0h2m4 0h1M11 8l5 4 5-4M11 24l5-4 5 4"/></svg>
 <b>마주 앉기</b><small>한 화면에서 둘이 투표</small>${ico('arrow',19)}</button>
 <div class="round"><button type="button" data-act="daily">자정마다 새 두 편</button><i></i><button type="button" data-act="next">다른 두 편 ${ico('swap',16)}</button></div>
 <p id="return"></p><p class="msg" id="announce" role="status"></p>
 ${two.lead}
 </section>
 <div class="right"><div id="right">${main}</div>
 <section class="follow-up" aria-labelledby="return-heading">
 <h3 id="return-heading">같은 두 편, 새 집계에선?</h3>
 <button type="button" id="new-issue" aria-controls="issue-note">새 자료 확인</button>
 <div id="issue-note" role="status" aria-live="polite" aria-atomic="true"></div>
 </section></div></div>
 ${two.story}
 <div id="tryLens">${trialButton(box,s)}</div>
 ${headline(box)}
 <div class="below"><div id="dataProofs">${facts}</div>
 <aside><h2>다음 영화는요?</h2><p>‘어디서 볼까?’는 JustWatch의 국내 검색으로, 상영시간표는 네이버 검색으로 이어져요. 두 곳에 선택한 영화 제목만 전달해요. 동명 작품과 실제 시청 가능 여부는 검색 결과에서 확인하세요.</p><p>‘봤어요’를 누르면 다음에 같은 영화가 후보에 나와도 이 브라우저에선 건너뛰어요. 지난 영화 한 편을 A로 이어갈 수도 있어요.</p>
 <p>남은 후보가 있다면 ‘다음 영화 고르기’를 눌러 보세요. 지금 고른 영화와 같은 답변에 자주 나오는 쪽과 드물게 나오는 쪽을 비교해요. ‘이 영화 남기기’로 한 편을 남겨 두면 다음에 첫 화면에서 바로 입장권을 만들 수 있어요. 링크에 본 영화 목록은 넣지 않아요.</p>
 <p>‘맞혀 보기’에서 같은 문제를 친구에게 보낼 수 있어요. 비교하는 값은 네 주에 집계된 목록의 조합 수예요. 영화의 인기도나 취향을 뜻하지 않아요.</p>
 <p>‘오늘의 두 편’은 한국 시각 자정에 바뀌어요. 영화 고르기가 끝나면 입장권을 보내거나 달력에 담아 보세요.</p>
 <a href="../#duet-study">두 장으로 푸는 반쪽 티켓 ${ico('arrow',16)}</a><a href="../program/">영화와 질문 원문 찾기 ${ico('arrow',16)}</a>
 <div class="help-note"><b>입장권은 그대로 함께 열 수 있어요</b>
 <p>‘새 자료 확인’은 사이표에 새 집계가 반영됐을 때 두 시기의 4주치를 비교해요. GenRank.com의 최신 지수는 먼저 바뀔 수 있어요. 확인이 길어지면 1.4초 뒤에 알려 드리고 10초 뒤에 확인을 멈춰요. 자료가 비었거나 오류가 나도 전에 고른 영화는 그대로예요. 연결이 돌아오면 ‘다시 시도’를 눌러 주세요.</p></div>
 </aside></div>`
}
