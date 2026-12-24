import {cuttingRoom} from './splice.mjs'
import {isoKST,addDay,isDay,house,readPack,challenge,relayHash,readRelay,restore,stamps} from './house.mjs'
import {filmLink,curtain,weekly,recap,night} from './screen.mjs'
import {ico,esc,ext,stamp,ref} from './common.mjs'
import {slotKo,startAt} from './pair.mjs'
import {ticket,takeFile,schedule} from './souvenir.mjs'
const $=s=>document.getElementById(s),storeName='saipyo:marquee:1'
const clean=s=>s.normalize('NFC').toLowerCase().replace(/[\s:,.()-]/g,'')
const sounds=s=>Array.from(s,c=>/[가-힣]/.test(c)?'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((c.charCodeAt(0)-44032)/588)]:c).join('')
const index=(d)=>d.replaceAll('-','.')
const empty=()=>({picks:[],hint:false})

export function installLights(data,m,notify){
 const h=house(data),intro=readPack(h,m.first),desk=$('marquee'),modal=$('lmDialog'),content=$('lmPanel')
 if(!intro||m.week!==data.week)throw Error('새 관람권이 필요합니다.')
 let cutter=null,paths=null,variant=0,swap=null
 const refHere=location.href.split(/[?#]/)[0]
 const list=new Map(data.prompts.map(p=>[p.slug,p]))
 let mode='open',turn=[],d='',q,round=empty(),lesson=empty(),day=isoKST(),log={},lost=false,temp={},focusBefore,openDate=''
 const title=document.title,stash=()=>h.week
 function read(){
  try{log=restore(h,m,localStorage.getItem(storeName),day)}
  catch{lost=true}
 }
 function write(){
  if(mode!=='today'||d!==day)return
  const entry={day,picks:round.picks.slice(),hint:round.hint,used:round.used||round.hint,walk:round.walk||0}
  try{
   const current=restore(h,m,localStorage.getItem(storeName),day)
   if(current[day]?.picks.includes(q.answer))round=current[day]
   else{
    current[day]=entry
    const rows=Object.values(current).sort((a,b)=>a.day.localeCompare(b.day))
    localStorage.setItem(storeName,JSON.stringify({week:stash(),rounds:rows.slice(-366)}))
   }
   log=current;lost=false
  }catch{log[day]=entry;lost=true}
 }
 read()
 function seq(){
  if(mode==='relay')return turn
  const choice=round.picks.at(-1)
  return choice?[...q.start,choice]:q.start
 }
 function redraw(focus=false){
  const open=mode==='open',daily=mode==='today',archive=mode==='archive',isRelay=mode==='relay'
  document.title=open?title:isRelay?'열 편 릴레이 · 사이표':index(d)+' 오늘의 한 편 · 사이표'
  const score=stamps(h,m,log,day)
  const won=lesson.picks.includes(intro.answer)
  const badge=score.won(day)
  for(const el of document.querySelectorAll('.lm-tabs [data-mode]')){
   if(el.dataset.mode===mode||(archive&&el.dataset.mode==='today'))el.setAttribute('aria-current','page')
   else el.removeAttribute('aria-current')
   if(el.dataset.mode==='today')el.textContent=badge?'오늘 성공 ✓':'오늘의 한 편'
  }
  const notice=lost?'이 창에서만 기록할 수 있어요.':''
  desk.innerHTML=(isRelay?night(h,m,turn,paths,swap?.prev):curtain(h,m,q,round,{today:day,day:d,daily,archived:archive,notice}))+
    weekly(h,m,log,score,day)+recap(h,m,won)
  if(focus){$('lm-title')?.focus({preventScroll:true});window.scrollTo(0,0)}
 }
 function route(scroll=true){
  const hsh=location.hash,action=hsh.slice(1).split('/')[0]
  if(swap?.target!==hsh)swap=null
  const inside=['','lights','today','night','relay'].includes(action)
  $('legacy').hidden=inside;desk.hidden=!inside
  document.body.classList.toggle('lm-page',inside)
  $('howText').textContent=inside?'게임 방법':'고르는 법'
  if(!inside)return false
  day=isoKST();d=day;turn=[];mode='open';q=intro;round=lesson
  if(action==='relay'){
   const restore=readRelay(h,hsh)
   if(!restore)notify('이 이어보기 표는 열 수 없어 첫 문제로 돌아왔어요.')
   else{
    mode='relay';turn=restore;variant=0
    if(!cutter)cutter=cuttingRoom(h,m.one)
    paths=cutter.analyse(turn)
   }
  }else if(action==='night'||action==='today'){
   const parts=hsh.split('/'),isToday=hsh==='#today'
   const valid=isToday||(parts.length===3&&parts[0]==='#night'&&parts[1]===h.week&&isDay(parts[2])&&parts[2]<=day&&parts[2]>=h.week)
   if(valid){
    d=isToday?day:parts[2];mode=d===day?'today':'archive'
    q=challenge(h,m,d)
    round=mode==='today'?(log[day]||empty()):(temp[d]||empty())
   }else notify('날짜와 편성을 확인할 수 없어 첫 문제를 열었어요.')
  }
  redraw(scroll)
  return true
 }
 function go(url){
  if(location.hash===url){route();return}
  location.hash=url
 }
 function pop(title,html,remember=true){
  if(!modal.open&&remember)focusBefore=document.activeElement
  $('lmCaption').textContent=title;content.innerHTML=html
  if(!modal.open)modal.showModal()
  content.scrollTop=0;modal.scrollTop=0
  $('lmCaption').focus({preventScroll:true})
 }
 const dismiss=()=>{if(modal.open)modal.close()}
 const film=k=>filmLink(h,k)
 const mapK=(k)=>'ABCDEFGH'[Math.floor(h.pos.get(k)/10)]+(h.pos.get(k)%10+1)
 const back=`<button class="lm-outline" data-action="map">${ico('left',14)} 좌석표</button>`
 function onMap(onlyOff){
  const chosen=seq(),{on,dark,count}=h.floor(chosen)
  const rows=(onlyOff?dark:h.ids).map(k=>`<button class="lm-cell ${on.has(k)?'active':''}" data-evidence="${k}"><b>${mapK(k)}</b><span>${esc(h.name(k))}</span><small>${chosen.includes(k)?'선택':on.has(k)?'켜짐':'꺼짐'}</small></button>`).join('')
  pop(count+' / 80석 · 영화별 근거',`<p class="lm-copy">불이 켜진 이유가 궁금한 자리를 누르세요. 직접 이어진 영화 제목과 함께 등장한 횟수를 볼 수 있어요.</p>
   <div class="lm-switch"><button aria-pressed="${!onlyOff}" data-action="all">전체 80석</button><button aria-pressed="${onlyOff}" data-action="off" ${dark.length?'':'disabled'}>남은 ${dark.length}석</button></div>
   <div class="lm-cells">${rows}</div><p class="lm-fine">${stamp(data)}</p>`)
 }
 function showLight(k){
  if(!h.films.has(k))return
  const picks=seq(),on=h.floor(picks).on.has(k),own=picks.includes(k)
  const matches=picks.filter(x=>x!==k&&h.near.get(k).has(x))
  const others=[...h.near.get(k)].filter(x=>x!==k&&!matches.includes(x)).sort((a,b)=>h.link(k,b).n-h.link(k,a).n)
  const row=(x)=>{
   const a=h.link(k,x),ex=a.example,question=ex?list.get(ex.slug):null
   return `<li class="lm-match"><div><b>${film(x)}</b><span>함께 ${a.n}회</span></div>
    ${question?`<p>마지막 주 사례 · ${ext(ref('q',question.slug),question.text)} (${ex.count}회)</p>`:''}</li>`
  }
  pop(mapK(k)+' · '+(on?'켜진 자리':'아직 꺼진 자리'),`<h3 class="lm-film-title">${film(k)}</h3>
   <p class="lm-copy">${own?'직접 선택한 영화입니다.':on?'아래 상영작과 함께 언급돼 불이 켜졌어요.':'현재 편성에 이 영화도, 함께 언급된 영화도 없어요.'}</p>
   ${matches.length?`<ul class="lm-matches">${matches.map(row).join('')}</ul>`:''}
   <details class="lm-rest" ${!on?'open':''}><summary>${matches.length?'다른 ':''}이웃 영화 ${others.length}편</summary><ul class="lm-matches">${others.map(row).join('')}</ul></details>
   <p class="lm-fine">동시 언급은 4주 합계입니다. 질문은 마지막 한 주에서 찾은 한 가지 사례예요. 제목을 누르면 원 출처가 열립니다.<br>${stamp(data)}</p>
   <div class="lm-acts">${back}<a class="lm-main" href="film/${k}/">이 영화의 편성표 ${ico('right',16)}</a></div>`)
 }
 function bill(selections=seq()){
  const {gains}=h.floor(selections)
  return selections.map((k,i)=>`<button data-evidence="${k}" class="lm-slip"><i>${i+1}</i><span>${esc(h.name(k))}</span><b>+${gains[i].length}석</b></button>`).join('')
 }
 function answer(){
  const k=q.answer,side=q.off.filter(z=>z!==k)
  pop(h.name(k)+' 한 편으로',`<p class="lm-copy">열 번째 영화와 함께 켜진 자리입니다. 각 행은 같은 답변에서 함께 나온 횟수입니다.</p>
   <h3 class="lm-film-title">${film(k)}</h3><ul class="lm-matches">
   ${q.off.includes(k)?`<li class="lm-match"><div><b>${film(k)}</b><span>선택한 영화</span></div></li>`:''}
   ${side.map(z=>`<li class="lm-match"><div><b>${film(z)}</b><span>${h.link(z,k).n}회</span></div><button class="lm-text" data-evidence="${z}">질문과 근거 보기 ${ico('right',14)}</button></li>`).join('')}</ul>
   <p class="lm-fine">${stamp(data)}</p><button data-action="schedule" class="lm-main">열 편을 일정으로 만들기</button>`)
 }
 function handoff(){
  const relay=mode==='relay'
  const address=refHere+(relay?relayHash(h,turn):mode==='open'?'#lights':'#night/'+h.week+'/'+d)
  const label=relay?(turn.length===10?'완성한 열 편 공유':'다음 사람의 차례'):'답을 가린 문제 보내기'
  const note=relay?`링크를 열면 지금까지 고른 영화 ${turn.length}편과 순서가 이어집니다. ${turn.length===10?'':'다음 사람이 고른 뒤 새 링크를 돌려받으세요.'} 실시간으로 함께 편집하는 방식은 아닙니다.`:'보기에 표시한 답이나 시도 횟수는 보내지 않아요. 받는 사람은 자기 기기에서 풀 수 있어요.'
  pop(label,`<p class="lm-copy">${note}</p><div id="lmQR" class="lm-qr"></div>
    <label class="lm-fine" for="lmURL">초대 링크</label><input id="lmURL" class="share-field" value="${esc(address)}" readonly>
    <div class="lm-acts"><button data-action="copy" class="lm-main">링크 복사</button>
    ${navigator.share?'<button class="lm-outline" data-action="send">공유 앱 열기</button>':''}</div><p id="lmShareStatus" role="status" class="lm-fine"></p>`)
  if(window.qrcode){
   const qrc=window.qrcode(0,'Q')
   qrc.addData(address);qrc.make();$('lmQR').innerHTML=qrc.createSvgTag(5,20,label,'사이표')
  }
 }
 function loadProgram(){
  const y=seq()
  const intro='첫 상영 날짜와 시각을 정하면 한 주에 한 편씩 시작 시각을 담은 캘린더 파일을 만들어요. 실제 예매나 일정을 자동 등록하지 않습니다.'
  pop('우리만의 '+y.length+'주 영화제',`<p class="lm-copy">${intro}</p>
   <label class="lm-dt">첫날 · 한국 시간<input id="lmSlot" type="datetime-local" min="${isoKST()}T00:00" max="2099-08-31T23:59" value="${startAt()}"></label>
   <div id="lmPlan" class="lm-plan"></div><div class="lm-acts"><button data-action="get" class="lm-main">일정 파일 받기</button></div>
   <p class="lm-fine" role="status" id="lmDateNote">재생 시간·이용 가능 여부·관람 등급은 별도 확인해 주세요.</p>`)
  const show=()=>{
   const w=$('lmSlot'),v=w.value,ok=w.validity.valid&&v.length===16&&isDay(v.slice(0,10))
   $('lmPlan').innerHTML=ok?y.map((k,i)=>`<p><time>${slotKo(addDay(v.slice(0,10),i*7)+v.slice(10)).replace(' (한국 시간)','')}</time><b>${esc(h.name(k))}</b></p>`).join(''):'유효한 날짜와 시각을 골라 주세요.'
   content.querySelector('[data-action="get"]').disabled=!ok
  }
  $('lmSlot').oninput=show;show()
 }
 function filmSearch(){
  if(turn.length===10)return
  const available=h.extras(turn)
  pop('제'+(turn.length+1)+'회 상영작 고르기',`<p class="lm-copy">보고 싶은 한 편을 고르세요. 처음 켠 자리만 더합니다. 자리가 겹쳐도 마음에 드는 영화라면 걸 수 있어요.</p>
   <label for="lmFilter" class="sr">영화 제목이나 초성</label>
   <input class="share-field" id="lmFilter" type="search" maxlength="68" autocomplete="off" placeholder="제목이나 초성으로 찾기">
   <div class="lm-switch"><button data-order="title" aria-pressed="true">제목순</button><button data-order="plus" aria-pressed="false">새로 켤 자리순</button></div>
   <div id="lmList" class="lm-cells"></div>`)
  let order='title'
  function show(){
   const query=clean($('lmFilter').value),alpha=order==='title'
   for(const b of content.querySelectorAll('[data-order]'))b.setAttribute('aria-pressed',b.dataset.order===order?'true':'false')
   const filtered=available.filter(({k})=>[clean(h.name(k)),sounds(clean(h.name(k)))].some(x=>x.includes(query)))
   if(alpha)filtered.sort((a,b)=>a.k.localeCompare(b.k))
   $('lmList').innerHTML=filtered.map(({k,add})=>`<button class="lm-cell" data-add="${k}"><span>${esc(h.name(k))}</span><b>${alpha?'＋':'+'+add.length+'석'}</b></button>`).join('')||'<p>찾는 제목이 없다면 짧게 입력해 보세요.</p>'
  }
  for(const b of content.querySelectorAll('[data-order]'))b.onclick=()=>{order=b.dataset.order;show()}
  $('lmFilter').oninput=show;show()
 }
 function worktable(){
  const helper=paths.fix(variant)
  const changing=!paths.ways
  const picks=changing?helper.swaps.map(({i,old,replacement})=>`<li><b>${i+1}회</b><del>${esc(h.name(old))}</del>${ico('right',15)}<strong>${esc(h.name(replacement))}</strong></li>`).join(''):''
  const options=h.extras(turn).filter(v=>paths.next[v.k]>0).sort((a,b)=>paths.next[b.k]-paths.next[a.k]||a.k.localeCompare(b.k))
  const rows=options.map(({k,add})=>`<button class="lm-cell" data-add="${k}"><span>${esc(h.name(k))}</span><b>${paths.next[k].toLocaleString('ko-KR')}가지</b></button>`).join('')
  const unique=turn.length===0?'영화 한 편을 먼저 넣었을 때':'지금 편성에 한 편을 더 넣었을 때'
  pop(changing?'최소 교체안':'만석으로 가는 다음 한 편',changing?
   `<p class="lm-copy">고른 영화를 전부 남겨서는 열 편으로 전석을 켤 수 없어요. 만석 조합 ${m.one.wins.toLocaleString('ko-KR')}가지를 대조해 가장 많이 남기는 편성을 찾았습니다.</p>
   <div class="lm-change"><b>${paths.best}편 유지 · ${paths.changes}편 교체</b><span>후보 ${variant+1} / ${paths.variants.toLocaleString('ko-KR')}</span></div>
   <ul class="lm-repairs">${picks}</ul>
   <p class="lm-copy">${turn.length===10?`지금 ${h.floor(turn).count}석에서 80석으로 바뀝니다.`:`이렇게 바꾸고 나면, 나머지 ${10-turn.length}편은 다시 고를 수 있어요.`} 남길 영화의 차례는 그대로예요. 아래 버튼을 누르면 적용됩니다.</p>
   <div class="lm-acts"><button class="lm-main" data-action="fix">${paths.changes}편 바꿔 보기</button>
   ${paths.variants>1?'<button class="lm-outline" data-action="alternate">다른 교체안</button>':''}</div>
   <p class="lm-fine">같은 영화 열 편은 순서와 관계없이 한 가지로 셌어요. ‘교체 전 표로’를 누르면 원래 표로 돌아갑니다.</p>`:
   `<p class="lm-copy">${unique} 완성할 수 있는 열 편 조합의 수입니다. 마음에 드는 제목을 누르면 이어집니다.</p>
    <p class="lm-fine">후보별 조합은 서로 겹칠 수 있어요. 전석을 켤 수 있는 후보 ${options.length}편만 보입니다.</p>
    <div class="lm-cells">${rows}</div>`)
 }
 function report(){
  const score=stamps(h,m,log,day)
  const dates=score.dates.slice().reverse().map(z=>`<a class="lm-slip" href="#night/${h.week}/${z}"><i>${z.slice(5).replace('-','/')}</i><span>${esc(h.name(log[z].picks.at(-1)))}</span><b>${log[z].picks.length}번${log[z].hint||log[z].used?' · 힌트':''}</b></a>`).join('')
  pop('영사실 출석부',`<p class="lm-copy">최근 366일 동안 한국 시각 기준으로 푼 ‘오늘의 한 편’입니다. 문제는 366일간 서로 다른 아홉 편으로 열립니다.</p>
   <p class="lm-fine">${lost?'저장 공간을 쓸 수 없어 현재 창에서만 기록합니다.':'이 브라우저에만 날짜, 선택한 보기, 힌트 사용 여부를 남겨요. 이름이나 연락처는 받지 않습니다.'}</p>
   <div class="lm-acts"><a class="lm-main" href="#today">오늘의 한 편 열기</a></div>
   <div class="lm-history">${dates||'<p>첫 도장은 오늘의 한 편을 풀면 찍혀요.</p>'}</div>`)
 }
 function guide(){
  pop('80석 영사실 사용법',`<p class="lm-copy">영화 80편이 한 자리씩 앉아 있어요. 한 편을 고르면 그 자리와, 4주 동안 한 번이라도 그 영화와 같은 AI 답변에 언급된 영화가 켜져요. 두 칸 건너 불이 번지지는 않아요.</p>
   <ol class="lm-how"><li><b>첫 문제</b> 아홉 편을 먼저 골랐습니다. 보기 중 어떤 한 편을 더 틀면 전석이 켜질까요? 틀렸다면 마지막 한 편만 교체하세요.</li>
   <li><b>오늘의 한 편</b> 한국 시간 자정마다 다른 문제를 풀고 관람 도장을 모으세요. 이전 날짜 문제는 초대 링크로도 열립니다.</li>
   <li><b>열 편 릴레이</b> 빈 극장에서 한 편씩 마음대로 고릅니다. 혼자서 계속하거나, 링크로 다른 사람에게 차례를 넘기세요. 만석이 불가능한 표는 교체안을 눌러 최소한의 영화만 바꿀 수 있습니다. 열 번째 상영 뒤에는 우리만의 상영표도 만들 수 있어요.</li>
   <li><b>영화 초대장</b> 두 사람의 영화 사이에서 다른 한 편을 찾는 별도 상영관입니다. 그곳은 한 좌석이 영화 두 편을 뜻해요.</li></ol>
   <p class="lm-fine">${stamp(data)} · 한 편을 고를 때의 불빛은 실제 관객 수나 영화의 품질을 나타내지 않아요.</p>
   <a class="lm-text" href="projection/">열 편이 필요한 이유와 해답 ${ico('right',15)}</a>`)
 }
 const attempts=()=>{
  if(mode==='today')write()
  if(mode==='archive')temp[d]=round
  if(mode==='open')lesson=round
 }
 function rerender(){
  redraw(true)
  const focus=desk.querySelector('[data-choose]:not(:disabled),[data-action="result"]')
  focus?.focus({preventScroll:true})
 }
 async function action(e){
  const a=e.target.closest('a')
  if(a?.getAttribute('href')?.startsWith('#'))dismiss()
  const el=e.target.closest('button')
  if(!el||el.disabled)return
  const {action:op,choose,add,evidence}=el.dataset
  if(evidence){showLight(evidence);return}
  if(choose&&q.options.includes(choose)&&!round.picks.includes(choose)&&!round.picks.includes(q.answer)){
   if(mode==='today'&&day!==isoKST()){route();notify('자정에 새 문제가 열렸어요.');return}
   round.picks.push(choose);attempts();rerender()
   return
  }
  if(add&&mode==='relay'&&turn.length<10&&!turn.includes(add)&&h.films.has(add)){
   dismiss();go(relayHash(h,[...turn,add]));return
  }
  switch(op){
   case 'guide':guide();break
   case 'famous':go(relayHash(h,m.top.firstTen));break
   case 'path':worktable();break
   case 'alternate':variant=(variant+1)%paths.variants;worktable();break
   case 'fix':{
    dismiss()
    const target=relayHash(h,paths.fix(variant).retained)
    swap={target,prev:turn.slice()}
    go(target);break
   }
   case 'prior':if(swap)go(relayHash(h,swap.prev));break
   case 'repeat':lesson=empty();route();break
   case 'clue':round.walk=((round.walk||0)+1)%q.off.length;attempts();redraw();desk.querySelector('[data-action="clue"]')?.focus({preventScroll:true});break
   case 'hint':round.hint=!round.hint;round.used=true;attempts();redraw();desk.querySelector('[data-action="hint"]')?.focus({preventScroll:true});break
   case 'bill':pop('먼저 고른 아홉 편',`<p class="lm-copy">위에서부터 차례대로 골랐을 때 추가로 켜진 자리입니다. 한 편을 누르면 함께 언급된 영화가 보여요.</p><div class="lm-history">${bill(q.start)}</div>`);break
   case 'all':case 'map':onMap(false);break
   case 'off':onMap(true);break
   case 'result':answer();break
   case 'share':handoff();break
   case 'history':report();break
   case 'choose':filmSearch();break
   case 'demo':go(relayHash(h,intro.start));break
   case 'undo':go(relayHash(h,turn.slice(0,-1)));break
   case 'schedule':loadProgram();break
   case 'get':{
    try{
     const slot=$('lmSlot').value
     const v=schedule(h,seq(),slot,refHere)
     takeFile(new Blob([v],{type:'text/calendar;charset=utf-8'}),'saipyo-'+slot.slice(0,10)+'.ics')
     $('lmDateNote').textContent='달력 앱에서 받은 파일을 열어 날짜를 확인한 뒤 저장하세요.'
    }catch{$('lmDateNote').textContent='날짜와 시각을 다시 확인해 주세요.'}
    break
   }
   case 'copy':{
    const field=$('lmURL')
    try{await navigator.clipboard.writeText(field.value);$('lmShareStatus').textContent='복사했어요. 함께할 분에게 붙여 넣어 주세요.'}
    catch{field.focus();field.select();$('lmShareStatus').textContent='선택한 주소를 복사해 주세요.'}
    break
   }
   case 'send':{
    const url=$('lmURL').value
    try{await navigator.share({title:'사이표 · 80석 극장',text:mode==='relay'?'다음 한 편을 골라 주세요.':'마지막에 틀 영화를 맞혀 보세요.',url})}catch(e){if(e.name!=='AbortError')$('lmShareStatus').textContent='아래 주소를 복사해 주세요.'}
    break
   }
   case 'print':{
    const picks=seq()
    try{
     const img=await ticket(h,picks,refHere+relayHash(h,picks),'함께 켠 '+picks.length+'편의 상영표')
     takeFile(img,'saipyo-'+day+'.png')
     notify('상영표 그림을 만들었어요. QR로도 같은 순서가 열려요.')
    }catch{notify('그림을 만들지 못했습니다. 링크로도 이어 볼 수 있어요.')}
    break
   }
  }
 }
 desk.addEventListener('click',action);content.addEventListener('click',action)
 modal.addEventListener('close',()=>{if(focusBefore?.isConnected&&!modal.open)focusBefore.focus({preventScroll:true})})
 $('how').addEventListener('click',e=>{if(!desk.hidden){e.preventDefault();e.stopImmediatePropagation();guide()}},true)
 for(const el of document.querySelectorAll('[data-info]'))el.addEventListener('click',e=>{if(!desk.hidden){e.stopImmediatePropagation();guide()}},true)
 window.addEventListener('storage',e=>{if(e.key===storeName){read();if(!desk.hidden&&!modal.open)route(false)}})
 const rollover=()=>{
   if(day!==isoKST()&&!modal.open){day=isoKST();read();if(!desk.hidden)route(false)}
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)rollover()})
 window.addEventListener('pageshow',rollover)
 setInterval(rollover,30000)
 return route
}
