import {fromShelf,addBill,myBookings} from './shelf.mjs'
import {ticketDesk} from './ticket-desk.mjs'
import {issueLine,traceHTML,previewService} from './availability.mjs'
import {resumeNight} from './together.mjs'
import {loadEdition} from './loader.mjs'
import {club,suggest,firstNight,weeks,guestWeek,validSlot,pass,readPass,bulletin,two,findFilms,parseList} from './club.mjs'
import {mainStage,billList,stage,pin,sourceLine,chair,when,showPanel,tag,dataRow,qr} from './booth-view.mjs'
import {esc,ico,stamp} from './common.mjs'
import {isoKST} from './house.mjs'
import {stability} from './recheck.mjs'
import {takeFile} from './souvenir.mjs'
const $=id=>document.getElementById(id)
const front=$('front'),root=$('pcStatus'),modal=$('pcDialog'),body=$('pcBody')
const base=location.href.split(/[?#]/)[0]
const started=performance.now(),health=document.querySelector('[data-do="health"]')
let elapsed=0
const status=(kind)=>{
 root.dataset.live='yes'
 if(kind==='ready'){
  elapsed=Math.round(performance.now()-started)
  for(const b of document.querySelectorAll('button[data-wait]')){
   b.disabled=false
   delete b.dataset.wait
  }
  document.body.dataset.ready='yes'
  health.textContent='자료 확인 완료 · 80편 · 불러오기 상태와 출처'
  root.hidden=true;front.setAttribute('aria-busy','false')
  return
 }
 root.hidden=false
 root.innerHTML=issueLine(kind)
 if(kind!=='slow'){
  front.setAttribute('aria-busy','false')
  document.body.dataset.failed=kind
  health.textContent='편성 도구 일시 중지 · 위 안내에서 다시 불러오기'
 }
 root.querySelector('[data-reload]')?.addEventListener('click',()=>location.reload())
}
let ticker
function note(text){
 const el=$('pcNote');el.textContent=text
 clearTimeout(ticker);ticker=setTimeout(()=>el.textContent='',4400)
}
function fillQR(where=document){
 for(const el of where.querySelectorAll('[data-qr]')){
  if(!window.qrcode){el.innerHTML='<small>주소 링크를 사용하세요.</small>';continue}
  try{
   const q=window.qrcode(0,'M')
   q.addData(el.dataset.qr);q.make();el.innerHTML=q.createSvgTag(5,20,el.getAttribute('aria-label')||'상영표','사이표')
  }catch{el.innerHTML='<small>주소 링크를 사용하세요.</small>'}
 }
}
function pop(title,html){
 $('pcHead').textContent=title;body.innerHTML=html
 if(!modal.open)modal.showModal()
 body.scrollTop=0;modal.scrollTop=0
 $('pcHead').focus({preventScroll:true})
 fillQR(body)
}
function init(data){
 const c=club(data),{h}=c,star=document.body.dataset.star
 if(!h.pos.has(star))throw Error('다른 편성')
 const storeKey='saipyo:programme:1'
 let saved=new Map(),last='',privateOnly=false
 function loadShelf(){
  try{
   saved=fromShelf(h,JSON.parse(localStorage.getItem(storeKey)||'null'))
   last=[...saved.keys()].at(-1)||''
  }catch{privateOnly=true}
 }
 loadShelf()
 const remember=(key,marks)=>{
  addBill(saved,key,marks)
  last=key
  try{
   localStorage.setItem(storeKey,JSON.stringify({edition:h.week,bills:[...saved].map(([key,marks])=>({key,marks}))}));privateOnly=false
  }catch{privateOnly=true}
  resume()
 }
 const resume=()=>{
  const el=$('resume'),p=readPass(h,last)
  el.hidden=!p||!!guest
  if(el.hidden){el.replaceChildren();return}
  const next=resumeNight(p,saved.get(last)),k=p.result[next.index-1]
  const link=pass(h,p.result,p.slot,next.index)
  const status=next.done?'마지막 도장까지 모두 모았어요':next.kind+' · '+when(next.when)+' '+next.when.slice(11)+' · '+next.index+'주차'
  el.innerHTML=`<span class="continue-caption">${status}</span><b>${k?tag(h,k):'완주'} · 도장 ${next.seen}/${p.result.length}</b>
   <a class="open-night" href="${link}">${next.done?'다시 보기':'입장권 이어 보기'} ${ico('right',16)}</a>
   ${next.done?'':`<a href="${last}">전체 상영표</a>`}
   ${saved.size>1?`<button class="shelf-open" data-do="shelf">보관함 ${saved.size} ${ico('right',14)}</button>`:''}`
 }
 const defaults=()=>({draft:c.slate.slice(),locked:[],ban:null,span:0,variant:0,slot:firstNight(),peek:false})
 let s=defaults(),o,guest=null,order=null,index=0,edit=null,questions=new Map()

 const focusTop=()=>{document.querySelector('main h1')?.focus({preventScroll:true});window.scrollTo(0,0)}
 function draw(focus=''){
  s.peek=false
  o=suggest(c,s.draft,s.locked,s.ban,s.span,s.variant)
  try{weeks(s.slot,o.picked.length)}catch{s.slot=firstNight();note('날짜 범위를 넘어서 첫 모임 날짜를 초기화했어요. 새 날짜를 확인해 주세요.')}
  s.span=o.picked.length;s.variant=o.index
  front.innerHTML=mainStage(c,s,o)
  const run=document.querySelector('[data-do="experiment"]')
  if(run)run.textContent=s.ban===star?'노팅힐 제외 결과 보기':'노팅힐 빼고 편성해 보기'
  if(focus)front.querySelector(focus)?.focus({preventScroll:true})
 }
 function chosen(){
  return guest||{slot:s.slot,result:o.choice.result}
 }
 const keyOf=r=>pass(h,r.result,r.slot)
 const clicked=(r,i)=>base+pass(h,r.result,r.slot,i)
 const checked=r=>saved.get(keyOf(r))||[]
 const demo=previewService(data)
 function bring(k){
  if(!h.pos.has(k))return
  edit={draft:s.draft.slice(),locked:s.locked.slice(),ban:s.ban}
  if(edit.ban===k){
   pop('제외한 영화예요',`<p class="pc-copy">이번에 뺀 작품은 ${tag(h,k)}입니다. 제외 설정을 바꾸려면 먼저 편성실에서 확인하세요.</p><button data-do="ban" class="pc-fill">제외 영화 확인</button>`);return
  }
  if(edit.draft.includes(k)){
   if(!edit.locked.includes(k))edit.locked.push(k)
   drawPick(edit.draft.indexOf(k));note('고정할 작품을 확인하고 편성해 주세요.');return
  }
  const list=edit.draft.map((old,i)=>`<li><button ${edit.locked.includes(old)?'disabled':''} data-bring="${k}" data-replace-at="${i}">${two(i+1)}　${esc(h.name(old))}<span>${edit.locked.includes(old)?'고정 중':'바꾸기 →'}</span></button></li>`).join('')
  pop('추천작 한 자리 바꾸기',`<p class="pc-copy">추가할 영화는 ${tag(h,k)}. 어느 작품과 자리를 바꿀까요? 다음 화면에서 편성을 확정하기 전까지는 원래 상영표가 유지돼요.</p><ol class="bring-list">${list}</ol><button data-do="pick" class="pc-text">열 편 편집에서 고정 풀기</button>`)
 }
 const desk=ticketDesk(c,{base,pop,note,bring,resume})
 let observed=null
 async function stress(){
  const view=chosen().result
  const latest=document.body.dataset.current
  pop('한 번만 만난 연결을 빼면?',`<p class="pc-copy" id="compareProgress" role="status">저장된 ${esc(latest)} 시작 주까지의 자료를 확인합니다.</p>`)
  const notice=$('compareProgress'),abort=new AbortController()
  const timer=setTimeout(()=>abort.abort(),10000)
  const slow=setTimeout(()=>{notice.textContent='비교 자료 응답이 늦어지고 있습니다. 기존 상영표는 그대로입니다.'},1400)
  try{
   if(!observed&&latest!==data.week){
    const res=await fetch(new URL('recent.json',import.meta.url),{signal:abort.signal})
    if(!res.ok)throw Error()
    const reading=(await res.json()).window
    if(reading?.week!==latest)throw Error()
    stability(data,reading,view)
    observed=reading
   }
   const current=observed||data
   const a=stability(data,current,view)
   const handle=ids=>ids.map(k=>tag(h,k)).join(' · ')
   const top=`${sourceLine(h,current)}
    <p class="pc-copy">지금 상영표 ${view.length}편의 순서는 그대로 두고, 두 작품이 한 답변에 나온 횟수만 바꿔 셉니다. 영화 자신의 자리는 언제나 켜져요.</p>
    ${a.missing.length?`<p class="pc-copy">새 표본에 없는 ${a.missing.length}편은 0회로 보지 않고 비교에서 뺐어요. ${handle(a.missing)}</p>`:''}`
   if(!modal.open||notice!==$('compareProgress'))return
   if(a.unknown.length){
    pop('두 기간을 견주기 어려워요',top+`<p class="pc-copy">상영작 중 ${handle(a.unknown)}의 자료가 모자라 자리를 세지 않았습니다.</p>`)
    return
   }
   const items=a.fragile.map(({film,shown})=>`<li>${tag(h,film)}<strong>각 한 번</strong><p>같이 나온 상영작　${handle(shown)}</p></li>`)
   pop('한 번만 만난 연결을 빼면?',`${top}
    <div class="pc-twin"><p>한 번 이상<b>${a.once}석</b></p><span>→</span><p>두 번 이상<b>${a.twice}석</b></p></div>
    <p class="pc-copy">이번 자료에서 확인한 ${h.N-a.missing.length}편 중 두 번 이상을 기준으로 바꾸면 ${items.length?'아래 '+items.length+'편이 더 빠져요.':'더 빠지는 작품이 없습니다.'}</p>
    <ul class="data-list">${items.join('')}</ul>
    ${a.unlit.length?`<p class="pc-copy">이번 자료에서 한 번 이상으로도 닿지 않은 작품　${handle(a.unlit)}</p>`:''}
    <p class="pc-source">최근 배포 자료로 다시 세었어요. 이미 건넨 모임표와 퀴즈는 처음 묶은 측정 주를 따라갑니다.</p>
    <div class="pc-links"><button data-do="proof">처음 상영표 근거</button><a href="projection/">두 번 이상일 때의 최소 편성</a></div>`)
  }catch{
   observed=null
   if(modal.open&&notice===$('compareProgress'))pop('비교 자료 확인이 필요해요',`<p class="pc-copy">${abort.signal.aborted?'비교 시간이 길어졌어요.':'비교 자료를 불러오지 못했거나 자료가 불완전합니다.'} 처음 상영표는 그대로예요.</p>
    <button class="pc-outline" data-do="stress">다시 확인</button>`)
  }finally{clearTimeout(timer);clearTimeout(slow)}
 }
 function healthDialog(){
  const count=h.edges.size
  pop('상영표에 쓴 자료',`<p class="pc-copy"><b>자료 확인 완료</b> · 이 기기에서 읽고 검증하는 데 ${elapsed.toLocaleString('ko-KR')}ms 걸렸어요.</p>
    <h3>영화 ${h.N}편 · 같은 답변에 나온 ${count}쌍</h3>
    <p class="pc-copy">네 주의 동시 언급을 사용합니다. 마지막 주의 질문 ${data.checked}개를 확인했습니다. 그중 이 목록의 두 작품 이상이 한 답변에 나온 질문은 ${data.prompts.length}개예요.</p>
    ${sourceLine(h,data)}
    ${traceHTML()}
   <div class="pc-links"><a href="program/">영화와 질문별 기록</a><a href="projection/">왜 열 주일까?</a></div>
    <section class="pc-healthsection"><h3>상영표가 안 바뀐다면</h3>
     <ol><li><b>느린 응답</b>　1.4초가 지나면 먼저 읽을 수 있는 예시를 안내합니다.</li>
     <li><b>빈 결과</b>　영화나 연결이 하나도 없으면 영화 목록을 따로 열 수 있습니다.</li>
     <li><b>오류 및 시간 초과</b>　연결 실패, 10초 초과, 자료 손상은 구분해서 알립니다. 첫 화면의 ‘다시 불러오기’로 다시 확인하세요.</li></ol>
     <p class="pc-source">GenRank.com API에서 미리 받아 검증한 공개 자료를 읽습니다. 개인 입력은 서버로 보내지 않습니다.</p>
    </section>`)
 }
 function renderGuest(){
  const {slot,result}=guest,marks=checked(guest),times=weeks(slot,result.length)
  const thisWeek=guest.index||guestWeek(guest)
  front.innerHTML=`<div class="pc-spread guest"><section class="pc-left"><div class="pc-slug"><i></i>모임 초대장<span></span>${result.length}주</div>
   <h1 tabindex="-1">이번엔<br><em>${esc(h.name(result[thisWeek-1]))}</em></h1>
   <p class="pc-lede">${when(times[thisWeek-1],true)} · ${slot.slice(11)} 한국 시각<br>${thisWeek}주차 상영 뒤, 같이 퀴즈 한 문제 풀어요.</p>
   <img class="guest-cat" src="assets/duet.svg" width="420" height="288" alt="팝콘을 나눠 먹는 고양이와 토끼">
   <button class="pc-fill" data-show="${thisWeek}">이번 입장권 열기 ${ico('right',17)}</button>
   <p class="pc-copy">관람 도장 ${marks.length} / ${result.length}장 · ${privateOnly?'이 창에만 표시':'이 기기에만 저장'}<br>시간과 관람 가능 여부는 모임에서 확인해 주세요.</p>
   ${sourceLine(h,data,result[thisWeek-1])}
   <button class="pc-text" data-do="home">내 편성실로 가기 ${ico('right',16)}</button></section>
   <section class="pc-paper" id="bill"><div class="pc-paperhead"><div><span class="pc-mono">SAIPYO　/　ADMIT ONE</span><h2>우리 모임 상영표</h2></div><b>${result.length}주</b></div>
   <p class="pc-minidate">${when(times[0],true)} ~ ${when(times.at(-1),true)} · ${slot.slice(11)}</p>
   ${billList(h,result,slot,{guest:true,showWeek:thisWeek,marked:marks})}
   <div class="pc-rip"></div><div class="pc-actions"><button data-do="share" class="pc-fill">모임표 보내기</button><button data-do="get" class="pc-outline">달력 파일 받기</button></div>
   <div class="pc-links"><button data-do="save">이 기기에 보관</button><button data-do="print">종이 입장권 인쇄</button></div>
   </section></div>`
 }
 function router(){
  if(modal.open)modal.close()
  const req=location.hash
  guest=readPass(h,req)
  if(req.startsWith('#show/')&&!guest&&!/^#show\/f\d\d\//.test(req)){
   note('다른 판이거나 손상된 모임표예요. 보내신 분에게 새 주소를 요청해 주세요.')
  }
  $('study').hidden=!!guest
  desk.route(req,guest)
  resume()
  if(guest){
   renderGuest()
   if(guest.index)show(guest.index)
  }else{
   if(!o||!$('plan'))draw()
   if(req==='#data')healthDialog()
  }
 }
 function update({reset=false,focus='',top=false}={}){
  if(modal.open)modal.close()
  if(reset){s.variant=0;s.span=0}
  if(guest){history.replaceState(null,'',base);guest=null;$('study').hidden=false;desk.route('',false)}
  draw(focus)
  if(top)focusTop()
  resume()
 }
 function editPicks(){
  edit={draft:s.draft.slice(),locked:s.locked.slice(),ban:s.ban}
  drawPick()
 }
 function drawPick(at=-1){
  const {draft,locked,ban}=edit
  const list=draft.map((k,i)=>`<li><button class="pc-editone" data-replace="${i}"><i>${two(i+1)}</i><span>${esc(h.name(k))}${k===ban?' · 제외':''}</span>${ico('right',15)}</button><button class="keep" data-pin="${i}" aria-pressed="${locked.includes(k)}" aria-label="${esc(h.name(k))} 고정" ${ban===k?'disabled':''}>${pin(locked.includes(k))} ${locked.includes(k)?'고정됨':'고정'}</button></li>`).join('')
  pop('열 편 고르기',`<p class="pc-copy">제목을 눌러 바꾸세요. <b>고정</b>한 작품은 편성할 때 빠지지 않아요. 최대한 짧은 일정부터 찾습니다.</p>
    <div class="pc-links"><button data-do="pasteList">제목 열 줄 붙여넣기</button><button data-do="example">예시로 되돌리기</button></div>
    <ol class="pc-editor">${list}</ol><div class="pc-sticky"><button data-do="apply" class="pc-fill">${locked.length?'고정 '+locked.length+'편 포함해 ':''}상영표 계산하기 ${ico('right',18)}</button></div>`)
  if(at>=0)body.querySelector('[data-pin="'+at+'"]')?.focus()
 }
 function pasteBox(){
  pop('추천작 열 편 붙여넣기',`<p class="pc-copy">한 줄에 한 제목씩, 목록의 영화 80편 중에서 골라 주세요. 이 창에서 제목만 대조하며 이전 고정은 해제돼요.</p>
  <textarea id="rawTitles" rows="11" class="pc-entry" maxlength="950" aria-label="열 줄의 영화 제목"></textarea>
  <p class="pc-copy" id="titleNote" aria-live="polite"></p><div class="pc-actions"><button data-do="pickBack" class="pc-outline">돌아가기</button><button data-do="useTitles" class="pc-fill">열 편 확인</button></div>`)
  $('rawTitles').focus()
 }
 function filmOptions(i){
  const omit=i===-1
  pop(omit?'이번에 못 보는 한 편':'추천작 '+two(i+1)+'번 바꾸기',`<p class="pc-copy">${omit?'고른 한 편을 상영 후보에서 뺍니다. 이 작품의 가상 좌석은 계속 켜야 해요. 고정작을 빼려면 먼저 고정을 풀어 주세요.':'이미 고른 영화는 표시하지 않습니다. 교체하면 이 자리의 고정만 해제돼요.'}</p>
   <div class="pc-links"><button data-do="${omit?'unban':'pickBack'}">${omit?'제외 없이 다시 계산':'목록으로 돌아가기'}</button>
   ${omit?'<span>상영 불가 설정 1편</span>':'<span>한 자리씩 교체</span>'}</div>
   <input class="pc-entry" id="findMovie" maxlength="60" autocomplete="off" type="search" aria-label="영화 제목이나 초성 검색" placeholder="영화 제목이나 초성">
   <div id="found" class="pc-found"></div>`)
  function find(){
   const keys=findFilms(h,$('findMovie').value).filter(k=>omit||(!edit.draft.includes(k)&&k!==edit.ban))
   const rows=keys.map(k=>`<button data-movie="${k}" data-at="${i}" ${omit&&s.locked.includes(k)?'disabled':''}>${esc(h.name(k))}<small>${omit&&s.locked.includes(k)?'고정 중':omit&&k===s.ban?'제외 중':omit?'제외':'선택'}</small></button>`)
   $('found').innerHTML=rows.join('')||'<p class="pc-copy" role="status">더 고를 제목이 없어요. 다른 제목이나 초성을 입력해 주세요.</p>'
  }
  $('findMovie').oninput=find;find();$('findMovie').focus()
 }
 function dateDialog(next){
  const {slot}=s
  const proceed=next==='share'?'모임표 만들기':next==='print'?'인쇄 미리보기':'달력 파일 받기'
  pop('첫 모임은 언제인가요?',`<p class="pc-copy">첫날을 정하면 한국 시각으로 매주 같은 요일과 시각에 한 편씩 배치합니다. 시작 시각만 등록하며, 상영 시간·시청처·등급은 따로 확인하세요.</p>
   <label class="pc-field">첫 상영일<input class="pc-entry" id="pStart" type="date" value="${slot.slice(0,10)}" min="2000-01-01" max="2099-12-31"></label>
   <label class="pc-field">시각 (한국)<input class="pc-entry" id="pTime" type="time" step="60" value="${slot.slice(11)}"></label>
   <p id="dateNote" class="pc-copy" role="status"></p><div class="pc-actions">
    <button data-apply-date="stay" class="pc-outline">날짜만 적용</button><button data-apply-date="${next}" class="pc-fill">${proceed}</button></div>
    <p class="pc-source">달력 파일(.ics)은 직접 여는 방식입니다. 모임 공지가 자동 발송되거나 일정이 자동 등록되지 않습니다.</p>`)
  function preview(){
   const value=$('pStart').value+'T'+$('pTime').value
   try{
    const dates=weeks(value,o.picked.length)
    $('dateNote').textContent=dates.length+'회 · '+when(value,true)+' ~ '+when(dates.at(-1),true)+(value<isoKST()+'T00:00'?' · 지난 날짜인지 확인하세요.':'')
   }catch{$('dateNote').textContent='달력에서 날짜와 시각을 확인해 주세요.'}
  }
  $('pStart').oninput=preview;$('pTime').oninput=preview;preview()
 }
 function download(){
  const r=chosen(),ics=bulletin(h,r.result,r.slot,base)
  takeFile(new Blob([ics],{type:'text/calendar;charset=utf-8'}),'사이표-'+r.slot.slice(0,10)+'-'+r.result.length+'주.ics')
  if(modal.open)modal.close()
  note('받은 달력 파일에서 날짜를 확인한 뒤 저장하세요. 주마다 퀴즈 주소가 있어요.')
 }
 function show(j){
  order=chosen()
  if(!Number.isInteger(j)||!order.result[j-1])return
  index=j-1
  const mark=checked(order).includes(j)
  pop('이번 주 입장권',showPanel(c,order,index,mark,questions.get(keyOf(order)+'-'+index)))
 }
 function share(r,j=0){
  const href=clicked(r,j),n=r.result.length
  const msg=j?`${when(weeks(r.slot,n)[j-1],true)} ${r.slot.slice(11)} · ${j}주차 〈${h.name(r.result[j-1])}〉를 보고 같이 퀴즈 풀어요.`:
    `${when(r.slot,true)} ${r.slot.slice(11)}부터 한 주 한 편씩, ${n}주 동안 함께 봐요. 첫 영화는 〈${h.name(r.result[0])}〉입니다.`
  pop(j?'이번 주 입장권 보내기':'우리 모임표 보내기',`<div class="pc-qrrow">${qr(href)}<div><p class="pc-copy">${esc(msg)}</p>
   <p class="pc-source">주소에는 상영작 순서와 첫날·시각, 회차가 포함돼요. 고정·제외 설정과 내 도장은 빠집니다.</p></div></div>
   <label class="pc-field">함께 열 주소<input class="pc-entry" id="passURL" readonly value="${esc(href)}"></label>
   <div class="pc-actions"><button data-do="copy" class="pc-fill">링크 복사</button>
   <button data-do="copyText" class="pc-outline">문구도 복사</button></div>
   <p id="shareNote" role="status" class="pc-copy"></p>
   <div class="pc-links"><a href="${esc(href)}" target="_blank" rel="noopener">받은 화면 보기</a>${navigator.share?'<button data-do="send">공유 앱 열기</button>':''}<button data-do="save">이 기기에 보관</button></div>
   <p class="pc-source">${stamp(data,true)} · 개인 보관은 최근 8개 모임표까지 이 기기의 브라우저에 저장합니다.</p>`)
  $('passURL').dataset.msg=msg
 }
 function printTickets(){
  const r=chosen(),times=weeks(r.slot,r.result.length),items=[]
  for(let i=0;i<times.length;i+=4){
   const sheet=r.result.slice(i,i+4).map((k,j)=>{
    const pos=i+j
    return `<div class="pc-slip"><div><span class="pc-mono">사이표　/　WEEK ${two(pos+1)}　·　${when(times[pos],true)}　${r.slot.slice(11)} KST</span>
      <h2>${esc(h.name(k))}</h2>
      <p>이번 영화와 함께 언급된 한 편은? 관람 후 QR을 열어 각자의 답을 맞혀 보세요.</p>
      <small>출처 GenRank.com · ${data.from} ~ ${data.week} 시작 4주 · 한국</small></div>
      <div>${qr(clicked(r,pos+1))}<strong>ADMIT ONE</strong></div></div>`
   })
   items.push(`<div class="pc-sheet"><header><span>사이표 / 영화 모임 입장권</span> <small>점선을 따라 잘라 주세요. 모임용이며 예매 효력은 없습니다.</small></header>${sheet.join('')}</div>`)
  }
  $('printCuts').innerHTML=items.join('')
  fillQR($('printCuts'))
  const alive=$('printCuts').querySelectorAll('svg').length
  if(alive!==times.length){
   share(r)
   $('shareNote').textContent='입장권 QR을 만들 수 없어 모임표 주소를 준비했어요. 위 주소를 복사해 주세요.'
   return
  }
  pop('한 주에 한 장, 종이 입장권',`<p class="pc-copy">A4 용지 한 면에 최대 네 장씩, 총 ${items.length}쪽입니다. QR을 찍으면 그 주의 영화와 퀴즈가 열립니다. 종이나 PDF로 받을 수 있어요.</p>
    <div class="pc-printview">${$('printCuts').querySelector('.pc-sheet').outerHTML}</div>
    <button class="pc-fill" data-do="printReady">인쇄 창 열기</button>
    <p class="pc-source">영화 순서와 모임 시각이 들어갑니다. 프린터, 용지, PDF 저장은 다음 창에서 선택하세요.</p>`)
 }
 function proof(){
  const {picked,choice,options}=o
  const original=h.floor(s.draft),add=original.dark
  const which=(z)=>choice.result.filter(x=>h.near.get(x).has(z))
  const held=s.locked.map(k=>tag(h,k)).join(', ')||'없음'
  const swapBlock=choice.swaps.map(({old,replacement})=>`<li><span><del>${tag(h,old)}</del> → ${tag(h,replacement)}</span><strong>교체</strong></li>`).join('')
  pop('이 편성이 나온 이유',`<p class="pc-copy">고정작 ${held} · 상영 제외 ${s.ban?tag(h,s.ban):'없음'}. 이 조건에서 80석을 켤 수 있는 가장 짧은 일정은 <b>${options[0].length}주</b>입니다.</p>
  <p class="pc-copy">추천 열 편에서 남길 조합을 최대 1,024개까지 살핍니다. 각 조합으로 켜지지 않는 자리를 덮는 데 필요한 최소 추가 편수를 계산합니다. 같은 기간이면 추천작을 제일 많이 남겨요.</p>
  <div class="pc-table"><div><b>모임 기간</b><b>유지</b><b>교체</b><b>추가</b></div>${options.map(v=>`<div class="${v===picked?'on':''}"><b>${v.length}주</b><span>${v.kept}편</span><span>${10-v.kept}편</span><span>${v.length-10}편</span></div>`).join('')}</div>
  <p class="pc-copy">현재 ${picked.length}주에서 ${picked.kept}편까지 남길 수 있습니다. 이때 남기는 제목의 묶음은 ${picked.choices.length}가지입니다. 각 묶음에 새로 붙이는 작품은 한 가지 예시입니다.</p>
  <button class="pc-text pc-test" data-do="stress">이 상영표에서 한 번뿐인 연결을 빼면? ${ico('right',16)}</button>
  <ul class="data-list">${swapBlock}${choice.extra.map(k=>`<li>${tag(h,k)}<strong>추가</strong></li>`).join('')}</ul>
  <h3>처음에 꺼진 ${add.length}석</h3>
  <ul class="data-list">${add.map(z=>`<li>${tag(h,z)}<p>${which(z).map(k=>tag(h,k)+(k===z?' 직접 상영':' 같이 '+h.link(k,z).n+'회')).join(' · ')}</p></li>`).join('')}</ul>
  ${sourceLine(h,data)}<div class="pc-links"><button data-do="seats">80석 모두 보기</button><a href="projection/">계산 근거 보러 가기</a></div>`)
 }
 function seatMap(){
  const on=h.floor(s.draft).on
  pop('80석에 앉은 영화들',`<p class="pc-copy">주황색은 편성하면서 새로 켠 자리입니다. 좌석을 눌러 어느 상영작 덕분인지 확인하세요. 같은 답변에서 함께 등장한 직접 연결만 셉니다.</p>
   ${sourceLine(h,data)}
   <div class="pc-map">${h.ids.slice().sort((a,b)=>Number(on.has(a))-Number(on.has(b))).map(k=>`<button data-seat="${k}" class="${on.has(k)?'':'lit'}"><i>${chair(h,k)}</i>${esc(h.name(k))}</button>`).join('')}</div>
   <button class="pc-outline" data-do="proof">교체 내역과 계산 원리</button>`)
 }
 function seat(k){
  const titles=o.choice.result.filter(v=>h.near.get(v).has(k))
  pop(chair(h,k)+' 좌석 · '+h.name(k),`<p class="pc-copy">이 자리를 켠 상영작 ${titles.length}편입니다. 함께 나온 수는 4주 합계이고, 질문은 마지막 한 주에서 찾은 사례만 표시합니다.</p>
   <ul class="data-list">${titles.map(v=>dataRow(c,v,k,true)).join('')}</ul>
   ${sourceLine(h,data,k)}<div class="pc-actions"><button class="pc-outline" data-do="seats">좌석표로</button><a class="pc-fill" href="film/${k}/">영화별 기록</a></div>`)
 }
 function guide(){
  pop('영화 모임 편성실',`<p class="pc-copy">열 명이 한 편씩 추천한 뒤, 다음 모임 날짜를 정하기 전에 쓰는 상영 달력입니다. 표 두 장으로 오늘의 영화를 먼저 찾아보거나 바로 모임 기간을 정하세요. 상영표를 보관하면 다음 주에는 아직 도장을 찍지 않은 입장권부터 열립니다.</p>
   <ol class="pc-steps"><li><b>우리 열 편</b>을 눌러 예시를 바꾸세요. 꼭 지킬 추천작은 고정하고, 볼 수 없는 작품 하나를 상영 후보에서 뺄 수 있습니다.</li><li><b>80편이 한 자리씩</b> 차지합니다. 고른 영화와 한 AI 답변에 함께 나온 영화의 자리까지 켜집니다. 한 칸만 건너가며, 횟수가 많아도 한 자리입니다.</li>
   <li><b>한 주에 한 편</b>입니다. 더 늘려도 남기는 추천작 수가 늘지 않는 기간은 생략합니다. 원래 선택 중 유지할 묶음을 바꿔 보세요.</li>
   <li><b>달력 파일 또는 모임표 주소</b>를 건네세요. 매주 입장권에 퀴즈가 한 문제씩 있습니다. 관람 도장과 보관한 표는 이 기기에서만 보입니다.</li></ol>
   <p class="pc-copy">선정한 80편과 네 주의 동시 언급으로 만든 모임 놀이입니다. 불이 켜진 수는 실제 관객이나 관람 가능 여부를 뜻하지 않아요. 모임에서 시청처, 비용, 길이, 연령 등급을 확인하세요.</p>
   ${sourceLine(h,data)}<a class="pc-text" href="projection/">영사실 노트 · 검산하기</a>`)
 }
 async function dispatch(e){
  const el=e.target.closest('button')
  if(!el||el.disabled)return
  const d=el.dataset
  if(d.demo){await demo(d.demo);return}
  if(d.bring){
   const i=Number(d.replaceAt)
   if(!edit||!h.pos.has(d.bring)||!edit.draft[i]||edit.draft.includes(d.bring)||edit.locked.includes(edit.draft[i])||d.bring===edit.ban)return
   edit.draft[i]=d.bring;edit.locked.push(d.bring);drawPick(i)
   note('새 작품을 고정했어요. 편성 버튼으로 확정해 주세요.');return
  }
  if(await desk.action(d))return
  if(d.span){
    s.span=+d.span;s.variant=0
    draw('[data-span="'+s.span+'"]')
    return
  }
  if(d.replace){filmOptions(+d.replace);return}
  if(d.pin){
   const k=edit.draft[+d.pin]
   edit.locked=edit.locked.includes(k)?edit.locked.filter(x=>x!==k):edit.locked.concat(k)
   drawPick(+d.pin);return
  }
  if(d.movie){
   const k=d.movie,i=+d.at
   if(i===-1){
    s.ban=k;update({reset:true,top:true});note('〈'+h.name(k)+'〉 제외 · 가장 짧은 '+o.picked.length+'주로 계산했어요.')
   }else{
    edit.locked=edit.locked.filter(v=>v!==edit.draft[i])
    edit.draft[i]=k;drawPick(i)
   }
   return
  }
  if(d.seat){seat(d.seat);return}
  if(d.show){show(+d.show);return}
  if(d.answer){
   questions.set(keyOf(order)+'-'+index,d.answer)
   show(index+1)
   const option=body.querySelector('[data-answer="'+d.answer+'"]')
   if(option&&!option.disabled)option.focus()
   return
  }
  if(d.applyDate){
   const stamp=$('pStart').value+'T'+$('pTime').value
   if(!validSlot(stamp)){$('dateNote').textContent='날짜와 시각을 빠짐없이 입력해 주세요.';return}
   try{weeks(stamp,o.picked.length)}catch{$('dateNote').textContent='마지막 모임 날짜까지 2099년 안으로 맞춰 주세요.';return}
   s.slot=stamp
   draw()
   if(d.applyDate==='get')download()
   else if(d.applyDate==='share')share(chosen())
   else if(d.applyDate==='print')printTickets()
   else{modal.close();note('첫 모임부터 매주 '+stamp.slice(11)+'로 맞췄어요.')}
   return
  }
  switch(d.do){
   case 'close':modal.close();break
   case 'guide':guide();break
   case 'trace':case 'health':healthDialog();break
   case 'stress':await stress();break
   case 'pick':editPicks();break
   case 'pickBack':drawPick();break
   case 'pasteList':pasteBox();break
   case 'useTitles':{
    const parsed=parseList(h,$('rawTitles').value)
    if(!parsed.ok){
      const {keys,bad,again}=parsed
      $('titleNote').textContent='확인한 작품 '+keys.length+'/10편. '+(bad.length?'목록에 없는 제목 · '+bad.join(' / ')+'. ':'')+(again.length?'중복 · '+again.join(' / '):'')
      return
    }
    edit={draft:parsed.keys,locked:[],ban:edit.ban};drawPick();break
   }
   case 'example':edit={draft:c.slate.slice(),locked:[],ban:null};drawPick();break
   case 'apply':{
     Object.assign(s,edit);edit=null;update({reset:true,top:true});note('고정 '+s.locked.length+'편 · 가장 짧은 일정은 '+o.picked.length+'주예요.');break
   }
   case 'unban':s.ban=null;update({reset:true,top:true});break
   case 'experiment':{
    if(s.ban===star){focusTop();note('이미 이 영화를 제외했어요.');break}
    if(s.locked.includes(star)){note('고정한 제목이에요. 열 편 편집에서 고정을 풀어 주세요.');return}
    s.ban=star;update({reset:true,top:true})
    note('〈'+h.name(star)+'〉을 빼고 다시 계산했어요. 가장 짧은 일정은 '+o.picked.length+'주입니다.')
    break
   }
   case 'ban':filmOptions(-1);break
   case 'before':{
     s.peek=!s.peek
     front.querySelector('.balcony').outerHTML=stage(h,s.draft,o.choice.result,s.peek)
     el.setAttribute('aria-pressed',s.peek)
     el.textContent=s.peek?'편성한 80석 켜기':'원안 '+h.floor(s.draft).count+'석 보기'
     break
   }
   case 'variant':
    s.variant=(s.variant+1)%o.picked.choices.length;draw('[data-do="variant"]')
    note('남길 작품 묶음 '+(s.variant+1)+' / '+o.picked.choices.length)
    break
   case 'proof':proof();break
   case 'seats':seatMap();break
   case 'open':show(guestWeek(chosen()));break
   case 'mark':{
    const key=keyOf(order),v=checked(order)
    remember(key,v.includes(index+1)?v.filter(j=>j!==index+1):[...v,index+1])
    if(guest)renderGuest()
    show(index+1)
    body.querySelector('[data-do="mark"]').focus()
    break
   }
   case 'next':show((index+1)%order.result.length+1);break
   case 'return':modal.close();$('bill').scrollIntoView({block:'start'});break
   case 'home':history.replaceState(null,'',base);router();focusTop();break
   case 'date':dateDialog('get');break
   case 'get':download();break
   case 'share':guest?share(guest):dateDialog('share');break
   case 'shareNight':share(order,index+1);break
   case 'print':guest?printTickets():dateDialog('print');break
   case 'printReady':modal.close();document.body.classList.add('printing')
    window.addEventListener('afterprint',()=>document.body.classList.remove('printing'),{once:true})
    window.print()
    break
   case 'shelf':pop('내 영화 모임 보관함',myBookings(c,saved,privateOnly));break
   case 'save':{
    const r=chosen();remember(keyOf(r),checked(r))
    const message=privateOnly?'기기 저장이 꺼져 있어 이 창에만 보관했어요.':'이 기기에 보관했어요. 첫 화면에서 다시 열 수 있어요.'
    if(modal.open&&$('shareNote'))$('shareNote').textContent=message
    else{note(message);if(!guest){$('resume').scrollIntoView({block:'start'});$('resume').querySelector('a.open-night')?.focus({preventScroll:true})}}
    break
   }
   case 'copy':case 'copyText':{
    const field=$('passURL'),raw=(d.do==='copyText'?field.dataset.msg+'\n':'')+field.value
    try{await navigator.clipboard.writeText(raw);$('shareNote').textContent='복사했어요. 모임에 붙여 넣어 주세요.'}
    catch{field.select();$('shareNote').textContent='선택한 주소를 직접 복사해 주세요.'}
    break
   }
   case 'send':{
    const field=$('passURL')
    try{await navigator.share({url:field.value,text:field.dataset.msg,title:'사이표 영화 모임'})}
    catch(err){if(err.name!=='AbortError')$('shareNote').textContent='아래 버튼으로 복사해 공유할 수 있습니다.'}
    break
   }
  }
 }
 document.addEventListener('click',e=>{dispatch(e).catch(()=>{
  if(modal.open)pop('이어서 할 수 있어요','<p class="pc-copy">요청을 마치지 못했어요. 창을 닫고 다른 선택을 해 주세요. 상영표는 유지됩니다.</p>')
  else note('요청을 마치지 못했어요. 다른 조건으로 시도해 주세요.')
 })})
 window.addEventListener('storage',e=>{
  if(e.key!==storeKey&&e.key!==null)return
  if(privateOnly)return
  loadShelf()
  resume()
  if(guest&&!modal.open)renderGuest()
 })
 window.addEventListener('hashchange',router)
 modal.addEventListener('close',()=>{
  if(!modal.open && (location.hash.startsWith('#half/') || location.hash==='#data')){
   history.replaceState(null,'',base)
  }
 })
 modal.addEventListener('click',e=>{
   if(e.target!==modal)return
   const box=modal.getBoundingClientRect()
   if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)modal.close()
 })
 router()
}
loadEdition({issue:document.body.dataset.edition,notice:status,ready:init})
