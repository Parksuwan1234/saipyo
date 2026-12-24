import {esc,ext,ref,stamp,ico,ticketInner,pairTitles} from './common.mjs'
import {pairId} from './pair.mjs'
const fmt=n=>n.toLocaleString('ko-KR')
const origin=(f,title=f.title)=>ext(ref('e',f.slug),title,'orig')
const question=q=>ext(ref('q',q.slug),q.text+' ↗','orig')
const hint='서로 다른 두 편이 한 AI 답변에 함께 나온 횟수로 계산했습니다.'
const tag=`<svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 3Q4 2 6 2H14Q16 2 16 3V18L10 14L4 18Z" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linejoin="round"/></svg>`
export const shelfTag=tag
export const heading='우리 사이, <em>빈칸 하나.</em>'
export function evidence(data,p,u,v){
 const e=p.link(u,v)
 if(!e)return ''
 const ex=e.example,q=ex&&data.prompts.find(t=>t.slug===ex.slug)
 return `<div class="reel"><div>${origin(p.movies.get(u))} <span>×</span> ${origin(p.movies.get(v))} <strong>${e.n}회</strong></div>
 ${q?`<div class="quote">${question(q)} · ${ex.count}회</div>`:'<div class="quote">마지막 주에 확인한 질문 예시 없음</div>'}</div>`
}
export function instant(data,p,h,selected,r,excluded=[]){
 const [a,b]=selected, A=p.movies.get(a),B=p.movies.get(b)
 if(!B)return `<h2>${esc(A.title)} 다음은?</h2><p>옆자리에 좋아하는 영화를 골라 주세요. 결과가 바로 나옵니다.</p>`
 if(!r)return `<h2>이번 조합은 잠시 매진!</h2><p>남은 영화로는 한두 편의 연결도, 서로 바꿔 볼 쌍도 찾지 못했어요. 다른 출발작을 고르거나 보관함에서 본 영화 표시를 풀어 주세요.</p>`
 const row=h.zero.get(pairId(a,b)), [x,y]=r.mid
 const only=r.kind==='one'&&row?.bridges.length===1
 const desc={
  same:'같은 영화를 골랐네요. 이 영화와 함께 나온 다른 한 편입니다.',
  one:only?`두 영화가 함께 나온 답변은 <b>0개</b>. ${data.films.length}편 중 양쪽과 각각 함께 나온 건 <b>이 한 편뿐</b>이에요.`:
  row?`두 선택이 함께 나온 답변은 <b>0개</b>. 둘을 잇는 ${row.bridges.length}편 중 지금 볼 한 편이에요.`:`두 선택은 ${p.link(a,b)?.n}회 함께 나왔어요. 두 편과 각각 이어지는 후보를 골랐어요.`,
  relay:'한 편으로는 잇기 어려워요. 서로도 연결되는 두 편을 두 번의 영화 밤으로 나눠 보세요.',
  swap:'한두 편으로 잇기 어려워요. 각자의 영화와 이어지는 두 작품을 서로 바꿔 보세요.',
  duo:'다른 작품을 잇기 어려워, 둘이 처음 고른 두 편을 교환 상영합니다.'
 }
 const lines={one:[[a,x],[b,x]],same:[[a,x]],duo:[[a,b]],relay:[[a,x],[x,y],[b,y]],swap:[[a,x],[b,y]]}[r.kind]
 const first=r.mid.map(k=>origin(p.movies.get(k))).join('<small>＋</small>')
 const last=data.week.slice(5).replace('-','.')
 return `<div class="nowtag"><span>${only?'딱 한 편이 이어 줘요':pairTitles[r.kind]}</span>
 <button id="keep" class="tinyact">${tag} 표 저장</button></div>
 <h2 class="billname ${y||p.movies.get(x).title.length>11?'tight':''}">${first}</h2>
 <p class="match-note">${desc[r.kind]}${r.weak?' 한 번뿐인 연결은 가벼운 힌트로 봐 주세요.':''}</p>
 <div class="provenance"><div class="line"><span>같은 AI 답변에 등장 · 4주 합계</span><span>출처 ${ext(ref('c',data.category),'GenRank.com ↗')}</span></div>
 ${lines.map(([u,v])=>evidence(data,p,u,v)).join('')}
 <p>밑줄은 GenRank 원문 · 질문별 횟수는 ${last} 시작 한 주만 집계</p></div>
 ${excluded.length?`<p class="saw">${excluded.length}편 제외 중 · <button data-shelf>본 영화 관리</button></p>`:''}`
}
// A seat is drawn exactly once per singleton pair. An equivalent native select
// and previous/next buttons below the picture expose every pair without a mouse.
function room(n){
 const cols=30,rows=Math.ceil(n/cols),cells=[]
 for(let j=0;j<rows;j++){
   const len=Math.min(cols,n-j*cols)
   for(let i=0;i<len;i++){
     const col=i+(cols-len)/2
     const off=col-14.5, depth=rows===1?0:j/(rows-1)
     const x=300+off*(14.5+1.65*depth)+(off>4.6?14:off<-4.6?-14:0)
     const y=22+j*13.25-Math.pow(off/14.5,2)*10
     cells.push(`x="${Math.round(x)}" y="${Math.round(y)}"`)
   }
 }
 return {cells,high:Math.max(40,Math.round(24+13.25*rows))}
}
const layout=new Map()
export function constellation(panel,focus,selected,off){
 if(!layout.has(panel.seats.length))layout.set(panel.seats.length,room(panel.seats.length))
 const {cells,high}=layout.get(panel.seats.length)
 const active=pairId(...selected)
 return `<svg class="seating" viewBox="0 0 600 ${high}" aria-hidden="true" focusable="false">
 <defs><g id="chair"><path d="M-6 2v-4q0-4 4-4h4q4 0 4 4v4H4v2h-8V2Z" fill="currentColor"/><path d="M-4 1h8" stroke="#142920" stroke-opacity=".45" stroke-width="1.3"/><rect x="-7" y="-7" width="14" height="13" fill="transparent"/></g></defs>
 ${panel.seats.map((s,i)=>`<use href="#chair" data-i="${i}" class="${s.k===focus?off?'lost':'lit':''}${s.id===active?' chosen-seat':''}" ${cells[i]}/>`).join('')}</svg>`
}
export function hall(data,p,h,focus,selected,off=false,limit=1){
 const m=p.movies, panel=h.show(limit)
 const n=panel.seats.length,count=panel.groups.get(focus).length
 const member=m.get(focus)
 const first=panel.byId.get(pairId(...selected))||panel.groups.get(focus)[0]||panel.seats[0]
 const total=h.zero.size
 const f=origin(member)
 return `<div class="proscenium ${off?'blackout':''}"><div class="halltop"><span class="mini">SAIPYO &nbsp; / &nbsp; SCREEN 01</span><span class="line"><i></i>${limit}회 이상</span></div>
 <div class="screen-text"><div>${f}${off?' 없이 남는 영화 쌍':' 하나로만 이어지는 영화 쌍'}</div><p><b>${fmt(off?n-count:count)}</b> <span>/ ${fmt(n)}쌍</span></p></div>
 <div class="inearth">${constellation(panel,focus,selected,off)}</div>
 <div id="seatStatus" class="seatStatus">${first?readSeat(first,m):'이 기준을 만족하는 자리가 없습니다.'}</div>
 <div class="underlight"><span><i></i>${off?'꺼진':'금빛'} ${count}쌍</span><button id="blackout" aria-pressed="${off}"><b aria-hidden="true">${off?'＋':'−'}</b>${esc(member.title)} ${off?'다시 켜기':'빼 보기'}</button></div></div>
 <div class="aisle"><div class="aisleHead"><h2>한 자리에 두 영화</h2><button id="nextSeat" class="small-action">다른 자리 뽑기 ${ico('right',16)}</button></div>
 <p>함께 나온 적 없는 ${fmt(total)}쌍 중 <b>중간 영화가 딱 하나인 ${fmt(n)}쌍</b>에만 자리를 줬어요. ${off?`이 중 ${count}쌍은 중간 한 편을 잃어요. 다른 경로는 남을 수 있어요.`:'한 자리를 골라 빈칸 퀴즈로 보내세요.'}</p>
 <div class="seat-tools"><label for="seatNumber">자리 찾기</label><select id="seatNumber" aria-label="영화 쌍 선택">${panel.seats.map((r,i)=>`<option value="${i}"${r===first?' selected':''}>${i+1}. ${esc(m.get(r.a).title)} × ${esc(m.get(r.b).title)}</option>`).join('')}</select><button id="sit">고르기</button></div>
 <div class="quiz-tease"><button id="puzzle" class="small-action">${ico('share',16)} ${limit===1?'고른 자리 퀴즈로 보내기':'빈칸 퀴즈용 1회 기준으로 돌아가기'}</button><button class="small-action" data-lab>1회와 2회 비교 ${ico(`down`,15)}</button></div>
 <div class="mini-source">${stamp(data,true)} · ${origin(member,'영화 원문 ↗')}</div></div>`
}
export function readSeat(r,m){
 return `${esc(m.get(r.a).title)} <span>×</span> ${esc(m.get(r.b).title)} <b>→ ${esc(m.get(r.k).title)}</b>`
}
export function lab(data,p,h,limit=1,spot){
 const a=h.show(1),b=h.show(2),panel=h.show(limit)
 const k=spot||b.order[0], t=p.movies.get(k)
 const {kept,lost,gained}=h.split(k)
 const top=[...new Set([...a.order.slice(0,6),...b.order.slice(0,6)])]
 const max=Math.max(a.groups.get(a.order[0]).length,b.groups.get(b.order[0]).length,1)
 const order=[...top].sort((u,v)=>panel.order.indexOf(u)-panel.order.indexOf(v))
 const counts=(board,f)=>board.groups.get(f).length
 const winner=origin(p.movies.get(panel.order[0]))
 const candidates=[...gained,...lost,...kept]
 const sample=candidates.find(s=>s.id==='f19-f74')||candidates[0]
 const sampleLine=(r)=>{
   if(!r)return '<p>두 조건에서 모두 혼자 잇는 영화 쌍이 없어요.</p>'
   const m=x=>origin(p.movies.get(x))
   return `<div class="example-line"><p>${m(r.a)} × ${m(r.b)}</p>${r.bridges.map(c=>`<p class="${Math.min(c.x,c.y)<limit?'strike':''}"><span>${m(c.k)}</span><span>${c.x}회 · ${c.y}회</span><b>${Math.min(c.x,c.y)<limit?'제외':'남음'}</b></p>`).join('')}</div>
    <p>첫 숫자는 ${esc(p.movies.get(r.a).title)}, 둘째는 ${esc(p.movies.get(r.b).title)}와 각각 같이 나온 답변 수예요.
    ${gained.includes(r)?'2회 기준에서는 다른 후보가 빠져 딱 한 편만 남아요.':lost.includes(r)?'2회 기준에서는 이 한 편도 빠져요.':'양쪽에 적어도 두 번 등장해 두 기준 모두에서 하나뿐입니다.'}</p>
    <button class="small-action" data-study="${r.id}">두 편으로 표 뽑기 ${ico('right',16)}</button>`
 }
 return `<div class="lab-header"><div><div class="eyebrow">REEL 02 &nbsp; / &nbsp; 조건 실험실</div><h2>한 번뿐인 연결을 빼면<br><em>${a.order[0]===b.order[0]?'몇 쌍이 남을까?':'1위가 바뀝니다.'}</em></h2></div>
 <div class="knobs"><p>양쪽과 각각 몇 번 이상 나와야 이을까요?</p><div class="modes" role="group" aria-label="중간 영화 기준">${[1,2].map(i=>`<button data-limit="${i}" aria-pressed="${limit===i}">${i}회 이상</button>`).join('')}</div>
 <p class="caption">좌석과 아래 분석에만 적용 · 개인 추천과 빈칸 퀴즈는 그대로</p></div></div>
 <div class="lab-body"><div class="graph">
 <h3>${winner} · 혼자 잇는 영화 쌍 <strong>${counts(panel,panel.order[0])}개</strong></h3>
 <p>영화 이름을 눌러 계산 사례를 바꿔 보세요.</p>
 <div class="line graph-key"><span>중간 영화</span><span>1회 기준　 2회 기준</span></div>
 ${order.map(u=>`<button data-studyfilm="${u}" aria-pressed="${u===k}" class="barItem"><span>${esc(p.movies.get(u).title)}</span><span class="track"><i style="width:${(100*counts(panel,u)/max).toFixed(2)}%"></i></span><span class="${limit===1?'current':''}">${counts(a,u)}</span><span class="${limit===2?'current':''}">${counts(b,u)}</span></button>`).join('')}
 <p>어느 한 기준에서라도 상위 6편에 든 영화를 표시합니다. 동률이면 편성 번호 순입니다.</p>
 </div><div class="lab-example"><div class="serial">CLOSE-UP &nbsp; / &nbsp; ${k.toUpperCase()}</div>
 <h3>${origin(t)} <b>${counts(a,k)} → ${counts(b,k)}쌍</b></h3>
 <p>딱 한 편으로 잇던 ${counts(a,k)}쌍 중 ${lost.length}쌍이 빠지고 ${kept.length}쌍은 남아요. 여러 편이 경쟁하던 ${gained.length}쌍이 새로 들어와요.</p>
 ${sampleLine(sample)}</div></div>
 <p class="totals" role="status">중간 한 편으로 못 잇는 ${fmt(panel.none)}쌍 &nbsp;＋&nbsp; 딱 한 편인 <b>${fmt(panel.seats.length)}쌍</b> &nbsp;＋&nbsp; 여러 편인 ${fmt(panel.many)}쌍 &nbsp;＝&nbsp; 같이 안 나온 ${fmt(h.zero.size)}쌍</p>
 <p class="by">${stamp(data)} · ${hint} 영화 이름의 밑줄은 GenRank에서 해당 영화로 연결됩니다.</p>
 <details class="methods"><summary>분모를 고정하는 이유와 집계의 한계</summary>
 <p>고른 ${data.films.length}편으로 만들 수 있는 순서 없는 ${fmt(h.total)}쌍에서 같은 답변에 함께 등장한 ${fmt(data.links.length)}쌍을 빼면 ${fmt(h.zero.size)}쌍입니다. 이 목록은 두 실험에서 같습니다. 처음부터 한 번 같이 나온 조합은 기준을 바꿔도 목록에 넣지 않습니다.</p>
 <p>예컨대 A와 C, B와 C가 각각 기준 이상이면 C를 두 영화의 중간 후보로 셉니다. 그 후보가 한 편인 쌍을 좌석 하나로 그렸습니다. 기존 좌석에서 중간 작품 하나만 가려 볼 때는 출발 영화가 같은 다른 좌석을 지우거나 여러 후보가 있던 쌍을 새로 그리지 않습니다.</p>
 <p>이 숫자는 사이표가 계산했습니다. GenRank의 공식 순위, 관객의 선택이나 취향을 나타내지 않습니다. 80편 밖의 작품과 미집계 질문도 있습니다. 두 편의 관계는 영화의 소재나 분위기와 다를 수 있습니다. 4주 합계와 마지막 주 질문 예시는 시점도 범위도 다릅니다.</p>
 <p>${ext(ref('c',data.category),'한국 영화·시네마 지수 ↗')} · ${ext('https://www.genrank.com/data/api','공식 데이터 설명 ↗')} · <a href="program/#questions">마지막 주 질문 ${data.prompts.length}개</a> · <a href="credits/">제작과 출처</a></p></details>`
}

export function home(data,p,h,values,examples){
 const [a,b]=values,r=p.select(a,b)[0]
 const first=h.show(1).byId.get(pairId(a,b))?.k||h.show(1).order[0]
 const star=h.show(1).order[0],popular=[...data.films].sort((a,b)=>b.n-a.n)[0]
 return `<div id="chooseView"><p hidden id="fetchStatus" class="note" role="status"></p>
 <section class="foyer" aria-labelledby="h"><div class="lobby">
 <div class="lead-in"><p class="eyebrow"><i></i> ADMIT TWO &nbsp; / &nbsp; 두 사람의 영화관</p>
 <h1 id="h">${heading}</h1><p>밤 9시, 소파에서 “그건 봤어”만 반복하는 두 사람.<br>두 영화 사이의 한 편을 찾아 퀴즈 초대장으로 건네세요.</p></div>
 <article class="paper"><div class="pair-choices" id="choices">${ticketInner(p.movies.get(a),p.movies.get(b))}</div>
 <div class="perforation"></div>
 <div id="quick" aria-live="polite" aria-atomic="true">${instant(data,p,h,values,r)}</div>
 <div class="primary-acts"><button id="dateNow" class="solid">${ico('cal',17)} 같이 볼 시간 잡기</button><button id="excludeNow" class="outline">${ico('reset',16)} 봤어요, 빼기</button></div>
 <div class="strip"><button class="small-action" id="askPair">${ico('share',15)} 정답 가리고 초대</button><button id="invite" class="small-action">${ico('share',15)} 옆자리 초대</button><button class="small-action" id="print">표와 근거 보기 ${ico('right',15)}</button></div>
 </article>
 <div class="smalls"><p id="inlineSource">${stamp(data,true)}</p><button data-shelf>${tag} 다음엔 저장한 표부터</button></div>
 </div>
 <div class="house" id="house" aria-label="영화 두 편을 잇는 좌석도">${hall(data,p,h,first,values)}</div>
 </section>
 <div class="editorial"><div class="noteart"><img width="640" height="438" src="assets/duet.svg" alt="팝콘을 나눠 먹는 고양이와 토끼"></div>
 <div class="column"><span class="eyebrow">PROGRAM NOTE &nbsp; / &nbsp; ${data.films.length}편</span><h2>많이 불린 영화가<br>더 많은 사이를 이을까요?</h2>
 <p>네 주 동안 가장 많이 나온 ${origin(popular)}는 ${popular.n}개 답변에 등장하고, 혼자 잇는 쌍은 ${h.show().groups.get(popular.key).length}개입니다. ${origin(p.movies.get(star))}는 ${p.movies.get(star).n}개 답변에 나왔지만 혼자 잇는 쌍은 <b>${h.show().groups.get(star).length}개</b>예요.</p>
 <p class="by">${stamp(data)} · 여기서 ‘혼자’는 ${data.films.length}편 중 중간 후보가 이 영화 한 편뿐이라는 뜻입니다.</p></div></div>
 <section id="lab" aria-label="한 번뿐인 연결을 뺀 결과 비교">${lab(data,p,h)}</section>
 <section class="listing"><div class="line"><h2>또 다른 두 영화로 시작하기</h2><a class="small-action" href="program/">${data.films.length}편 목록 ${ico('right',15)}</a></div><div class="chips">${examples}</div>
 <p class="fine">AI가 한 답변에서 함께 언급한 기록을 참고합니다. 실제 시청처와 관람 등급은 따로 확인하세요.</p></section></div>
 <dialog id="shelf" aria-labelledby="shelfTitle"><div class="dhead line"><h2 id="shelfTitle">두 사람의 보관함</h2><button data-close class="close" aria-label="닫기">${ico('close')}</button></div><div class="modalbody" id="shelfBody"></div></dialog>`
}
