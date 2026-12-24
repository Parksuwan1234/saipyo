// Share the same, readable first scene between the static page and the running app.
import {esc,ext,ref,stamp,ico} from './common.mjs'
import {clue} from './splice.mjs'
import {relayHash,house,readPack} from './house.mjs'
const num=v=>v.toLocaleString('ko-KR')
export const filmLink=(h,k,label=h.name(k))=>ext(ref('e',h.films.get(k).slug),label,'lm-source')
const words=['영','한','두','세','네','다섯','여섯','일곱','여덟','아홉','열','열한','열두','열세']
const ko=n=>words[n]||n
const cut=s=>s.replace(/^(\d{4})-0?(\d+)-0?(\d+)$/,'$2월 $3일')
const playSign=`<svg width="21" height="21" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="10" fill="currentColor"/><path d="m9 6 7 5-7 5Z" fill="var(--lm-icon,#fff3cc)"/></svg>`
export function crewbar(){
 return `<nav class="lm-tabs" aria-label="상영관"><a href="#lights" data-mode="open">첫 문제</a><a href="#today" data-mode="today">오늘의 한 편</a><a href="#relay" data-mode="relay">열 편 릴레이</a><a href="#pick/f20/f68">영화 초대장 ${ico('out',14)}</a></nav>`
}
export function board(h,bill,mode,prev=[],cycle=0){
 const {on,dark,count}=h.floor(bill),before=h.floor(prev).on,newOn=prev.length?[...on].filter(k=>!before.has(k)):[]
 const lit=count===h.N
 const cells=h.ids.map((k,i)=>{
  const state=on.has(k)?newOn.includes(k)?'new':'on':'out'
  const add=bill.includes(k)?' lm-selected':''
  return `<span class="lm-seat ${state}${add}" style="--delay:${(i*17+cycle*3)%19*22}ms" data-lamp="${k}" title="${esc(h.name(k))}"><i></i></span>`
 }).join('')
 const short=mode==='relay'?`${bill.length} / 10 편`:bill.length+'편 상영'
 return `<div class="lm-hall${lit?' bright':''}" data-floor>
    <div class="lm-lights"><b class="lm-housemark">SAIPYO <span>✦</span> 80</b><b>${short}</b></div>
    <div class="lm-projection"><div><div class="lm-ticks" aria-hidden="true"></div><strong>${count}<small> / 80석</small></strong>
    <span class="lm-left">${lit?'모든 좌석이 켜졌어요':dark.length+'석 남음'}${newOn.length?' · +'+newOn.length+'석':''}</span></div>
    <img src="assets/projectionist.svg" width="260" height="158" alt="두루마리 필름을 돌리는 고양이 영사 기사"></div>
    <div class="lm-arc" aria-hidden="true"><span>SCREEN</span></div>
    <button class="lm-stage" data-action="map" aria-label="${count}석 점등, ${dark.length}석 꺼짐. 좌석별 영화와 점등 근거 보기"><span class="lm-grid" aria-hidden="true">${cells}</span></button>
    <div class="lm-legend"><span><i></i>${newOn.length?'먼저 켠 자리':'켠 자리'}</span>${newOn.length?'<span><i class="mint"></i>새로 켠 자리</span>':'<span><i class="ring"></i>빈자리</span>'}<button data-action="map">좌석표 열기 ${ico('out',15)}</button></div>
  </div>`
}
const resetLink=`<a href="#lights" class="lm-minor">첫 문제로</a>`
function missing(h,arr){
 if(!arr.length)return ''
 return `<div class="lm-who"><div><b>불이 꺼진 영화 ${arr.length}편</b><button data-action="map">전부 보기</button></div><p>${arr.slice(0,5).map(k=>esc(h.name(k))).join(' <i>·</i> ')}${arr.length>5?' 외 '+(arr.length-5)+'편':''}</p></div>`
}
export function weekly(h,m,log,stats,today){
 const tickets=stats.days.map(k=>{
  const active=k>=h.week
  const link=k===today?'#today':'#night/'+h.week+'/'+k
  return `<${active?'a href="'+link+'"':'span'} class="lm-mark ${stats.won(k)?'done':''} ${k===today?'now':''}" aria-label="${k} ${stats.won(k)?'점등 완료':active?k===today?'오늘 문제':'지난 문제 보기':'첫 편성 전'}"><i>${stats.won(k)?'✦':k===today?'오늘':'·'}</i><small>${k.slice(-5).replace('-','/')}</small></${active?'a':'span'}>`}).join('')
 return `<section class="lm-strip"><div><b>나의 7일 필름</b><p>${stats.dates.length?`${stats.run}일 연속 · 최근 366일 ${stats.dates.length}장`:'오늘은 도장, 지난 날짜는 연습으로.'}</p></div><div class="lm-marks">${tickets}</div>
  <button class="lm-outline" data-action="history">기록 보기 ${ico('right',16)}</button></section>`
}
export function curtain(h,m,q,round,options={}){
 const {today='',day='',holder=false,daily=false,archived=false,saved=0,notice=''}=options
 const guesses=round.picks,attempt=guesses.at(-1),success=q.answer===attempt
 const preview=attempt?[...q.start,attempt]:q.start
 const shown=h.floor(preview),gain=shown.count-(h.N-q.off.length)
 const intro=!daily&&!archived
 const id=intro?'첫 상영':archived?cut(day)+' 연습 상영':cut(day)+' 오늘의 한 편'
 const opts=q.options.map((k,i)=>{
  const tried=guesses.includes(k)
  const count=h.near.get(k).size-1
  const add=q.off.filter(v=>h.near.get(k).has(v)).length
  return `<button data-choose="${k}" class="lm-option${tried?' tried':''}" ${tried?'disabled':''}><i>${'ABC'[i]}</i><strong>${esc(h.name(k))}</strong>
  <span>${tried?'+'+add+'석':round.hint?'이웃 '+count+'편':playSign}</span></button>`
 }).join('')
 const highlight=intro&&success?`<p class="lm-insight">열 편으로 전석을 켜는 <b>${num(m.one.wins)}가지</b> 편성에 모두 등장한 영화. 딱 이 한 편이었어요.</p>`:''
 const tip=attempt&&!success?`<div class="lm-notice miss" role="status"><strong>${esc(h.name(attempt))} +${gain}석.</strong> ${esc(h.name(shown.dark[0]))}${shown.dark.length>1?' 등 '+shown.dark.length+'석':' 한 자리'}에 불이 안 들어와요. 다른 한 편으로 바꿔 볼까요?</div>`:''
 const focusHint=()=>{
  const idx=round.walk||0
  const {seat,options}=clue(h,q,idx)
  const marks=options.map(({k,n})=>`<span><b>${'ABC'[q.options.indexOf(k)]}</b> ${esc(h.name(k))} · ${n?'함께 '+n+'회':'자기 자리'}</span>`).join('')
  return `<div class="lm-hint"><div><b>〈${esc(h.name(seat))}〉에 불을 켜는 보기</b> <small>${idx+1} / ${q.off.length}</small></div>
    <div class="lm-shortlist">${marks}</div>
    <div><small>모든 자리에 해당하는 한 편을 찾으세요.</small>
    <button data-action="clue">다른 자리 ${ico('right',14)}</button></div></div>`
 }
 const title=intro?'마지막 한 편으로<br><em>'+ko(q.off.length)+' 자리</em>를 켜세요.':`<em>${ko(q.off.length)+' 자리'}</em>가 어두워요.<br>어떤 영화를 틀까요?`
 const blurb='영화 한 편이 한 자리예요. 한 편을 고르면 그 영화와 같은 AI 답변에 나온 영화까지 불이 켜져요.'
 return `<div class="lm-hero ${success?'won':''}" data-scene="${intro?'intro':'daily'}">
    <div class="lm-head"><div class="lm-eyebrow"><i></i>${id}<span></span>${success?'상영 준비 완료':attempt?'마지막 한 편 교체':'9편 상영 중'}</div>
    <h1 tabindex="-1" id="lm-title">${success?`80석, 다 켰어요!<br><em>${esc(h.name(attempt))}</em>`:title}</h1>
    ${success?'':`<p class="lm-lead">${blurb}</p>`}</div>
    ${board(h,preview,success?'win':'one',q.start,guesses.length)}
    <div class="lm-action">
     ${success?`<div class="lm-done" role="status"><b>+${gain}석</b> ${guesses.length===1?'한 번에 성공':guesses.length+'번째에 성공'}${round.used||round.hint?' · 힌트 사용':''}${daily&&day===today?' · 오늘 도장 완료':''}</div>
      ${highlight}
      <div class="lm-reveal"><button data-action="result" class="lm-text">켜진 ${gain}석의 근거 보기 ${ico('out',15)}</button>
      ${intro?`<a href="projection/">왜 이 한 편만? ${ico('right',15)}</a>`:''}</div>
      <div class="lm-acts">${intro?' <a href="#today" class="lm-main">오늘의 한 편 풀기 '+ico('right',17)+'</a>':'<a class="lm-main" href="#relay">열 편 릴레이 시작 '+ico('right',17)+'</a>'}<button data-action="share" class="lm-outline">${ico('share',16)} 문제 보내기</button></div>
      <div class="lm-subrow"><button data-action="print">열 편 상영표 저장</button>${intro?'<button data-action="repeat">다시 풀기</button>':''}<button data-action="schedule">상영 일정 만들기</button></div>
      ${intro?'':`<p class="lm-after">${archived?'지난 문제는 내 기록에 남기지 않아요.':'다음 문제는 한국 시각 자정에 열려요.'} ${notice?esc(notice):''}</p>`}`:
      `${tip}${missing(h,shown.dark)}
       <div class="lm-order"><b>${attempt?'다시 넣을 한 편':'마지막에 틀 한 편을 고르세요'}</b><button data-action="hint" aria-pressed="${round.hint}">${round.hint?'힌트 닫기':'힌트'}</button></div>
       ${round.hint?focusHint():''}
       <div class="lm-options">${opts}</div>
       <div class="lm-subrow"><button data-action="bill">앞서 고른 9편</button><button data-action="share">${ico('share',15)} 문제 보내기</button></div>`}
     </div>
   </div>
   <div class="lm-credit">${stamp({from:h.from,week:h.week,category:'content-film'})}<span>가상 좌석 · 실관객 수와 무관</span></div>`
}
export function recap(h,m,won=false){
 const k=m.one.must[0]
 return `<section class="lm-lab">
 <div class="lm-case"><div class="lm-eyebrow">영사실 노트 <span></span> 01</div>
 <h2>언급이 많았던 열 편은<br><em>${m.top.lit}석</em>에서 멈췄어요.</h2>
 <p>80편 중 열 편으로 모든 불을 켜는 조합은 ${num(m.one.wins)}가지. 그 안에 매번 들어간 영화는 ${won?filmLink(h,k):'단 한 편'}입니다. 기준을 두 번 이상으로 바꾸면 그 자리는 어떻게 될까요?</p>
 <div class="lm-acts"><a href="${relayHash(h,m.top.firstTen)}" class="lm-outline">이 열 편에서 바꿔 보기</a><a href="projection/" class="lm-text">계산과 정답 보러 가기 ${ico('right',16)}</a></div></div>
 <div class="lm-pair"><img src="assets/duet.svg" width="640" height="438" alt=""><div><h2>다음 상영은<br>둘이서.</h2><p>내가 고른 영화와 친구의 영화 사이에 숨은 한 편으로 퀴즈 초대장을 보내세요.</p><a href="#pick/f20/f68" class="lm-text">영화 초대장 만들기 ${ico('right',16)}</a></div></div>
 </section>`
}

export function night(h,m,seq,paths,swap=null){
 const {count,dark,gains}=h.floor(seq),last=seq.at(-1),complete=seq.length===10
 const todayScore=h.floor(m.top.firstTen).count
 const repair=paths&&!paths.ways
 const score=paths?`<div class="lm-paths">
  <div>${repair?`<b>최소 ${paths.changes}편을 바꾸면 만석!</b><small>고른 ${seq.length}편 중 ${paths.best}편까지 유지 가능</small>`:
    `<b>${num(paths.ways)}가지</b><small>${seq.length?'지금 선택을 살리는 만석 조합':'열 편으로 가능한 만석 조합'}</small>`}</div>
  <button class="lm-outline" data-action="path">${repair?'교체안 보기':'이어질 영화 보기'} ${ico('right',15)}</button>
  </div>`:''
 const top=seq.join(',')===m.top.firstTen.join(',')
 const before=swap?h.floor(swap).count:null
 const tip=swap&&complete?`${swap.filter((v,i)=>v===seq[i]).length}편을 남겼어요. 불이 켜진 자리가 ${before}석에서 ${count}석으로 늘었습니다.`:
  swap?'교체를 마쳤어요. 다음 한 편을 고르거나 이 순서로 다른 사람에게 넘겨 보세요.':
  top?`언급 횟수 순서로 열 편을 걸었어요. ${ko(dark.length)} 자리는 아직 어두워요. 몇 편만 바꾸면 될까요?`:
  !last?'영화 동아리, 둘이서, 혹은 혼자. 각자 한 편씩 걸어 80석에 불을 켜세요. 고른 영화와 한 AI 답변에 같이 나온 영화가 켜집니다.':`마지막 상영작은 〈${esc(h.name(last))}〉. 새로 켠 자리는 ${gains.at(-1).length}석이에요. ${complete?'': '이 표를 다음 사람에게 넘기거나 한 편 더 골라 보세요.'}`
 const items=seq.map((k,i)=>`<button class="lm-slip" data-evidence="${k}"><i>${String(i+1).padStart(2,'0')}</i><span>${esc(h.name(k))}</span><b>+${gains[i].length}</b></button>`).join('')
 return `<div class="lm-hero lm-relay" data-scene="relay">
 <div class="lm-head"><div class="lm-eyebrow"><i></i>열 편 릴레이<span></span>${seq.length} / 10</div>
 <h1 tabindex="-1" id="lm-title">${complete?count===80?'우리 극장, <em>만석!</em>':`열 편으로 <em>${count}석.</em>`:!last?'한 사람 한 편씩,<br><em>열 편</em>으로 만석 도전.':`다음은 <em>${seq.length+1}번째</em> 상영.`}</h1>
 <p class="lm-lead">${tip}</p></div>
 ${board(h,seq,'relay',swap&&complete?swap:top||swap?[]:seq.slice(0,-1))}
 <div class="lm-action">
 ${complete&&count===80?'':score}
 ${top?`<p class="lm-still">가장 적게 바꾸는 방법은 ${num(paths.variants)}가지입니다. 바뀌는 세 작품과 차례를 살펴보고, 가장 보고 싶은 편성을 골라 보세요.</p>`:complete?`<p class="lm-still">언급 횟수 상위 열 편은 ${todayScore}석. 우리 편성은 ${count===todayScore?'같아요.':Math.abs(count-todayScore)+'석 '+(count>todayScore?'더 켰어요.':'덜 켰어요.')} ${dark.length?'좋아하는 영화는 최대한 그대로 두고 바꿔 보세요.':'이 열 편은 최소 편성 중 하나예요.'}</p>`:''}
 <div class="lm-acts">${complete?'':`<button class="lm-main" data-action="choose">한 편 고르기 ${ico('right',17)}</button>`}
 ${last?`<button class="lm-outline" data-action="share">${ico('share',16)} ${complete?'결과 보내기':'다음 사람에게 넘기기'}</button>`:''}
 ${complete?'<button data-action="schedule" class="lm-main">10주 상영 일정</button>':''}</div>
 <div class="lm-subrow">
 ${last?`${swap?'<button data-action="prior">교체 전 표로</button>':'<button data-action="undo">'+ico('left',15)+' 한 편 취소</button>'}<button data-action="print">우리 상영표 저장</button>`:'<button data-action="demo">첫 문제처럼 9편 채우기</button><button data-action="famous">언급 상위 열 편 불러오기</button>'}<button data-action="guide">게임 방법</button></div>
 ${last?`<div class="lm-bill">${items}</div>`:''}
 <p class="lm-after">링크에는 고른 영화와 순서만 담겨요. 다른 기기에서 고친 내용은 원래 창에 자동 반영되지 않아요.</p>
 </div></div>
 <div class="lm-credit">${stamp({from:h.from,week:h.week,category:'content-film'})}<span><a href="projection/">만석 조합을 세는 방법</a> · 순서만 다른 편성은 한 번만 셉니다.</span></div>`
}
export function staticLobby(data,m){
 const h=house(data),q=readPack(h,m.first)
 return curtain(h,m,q,{picks:[],hint:false})+recap(h,m,false)
}
