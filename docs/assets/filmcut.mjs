import {programme,questionHash,readQuestion,questionView,teaser} from './double-bill.mjs'
import {scarceChoice,singleDoors} from './rare-pair.mjs'
import {nextDate,keepsakeKey,keepNext,decodeKeepsake,nextView,keepLine} from './next-date.mjs'
import {oneReport,lensHash,lensState} from './one-question.mjs'
import {trialButton,trialView,watchLinks} from './question-view.mjs'
import {boxOffice,filterKeys,pickUrl,sharedState,matchTitle} from './two-windows.mjs'
import {ico,selectors,panel} from './filmcut-view.mjs'
import {isoKST} from './house.mjs'
import {startAt,calendar,slotKo} from './pair.mjs'
import {esc} from './common.mjs'
import {followTicket} from './return-window.mjs'
import {meet} from './table-talk.mjs'
import {nightDesk,nextNightButton} from './nights-desk.mjs'
import {optionsForTwo,readNights} from './two-nights.mjs'
let updateComparison,nights
const $=id=>document.getElementById(id)
const message=$('announce'),dialog=$('booth'),area=$('bodycut'),title=$('subtitle')
const notice=$('notice'),storename='saipyo-screened-v1'
let box,selected,state,lastMessage,returnTo,day,dealNo,slot,locally=true
const safeLocal=(e,alt)=>{
 try{return e()}catch{locally=false;return alt}
}
function say(t,hold=false){
 clearTimeout(lastMessage);message.textContent=t
 if(!hold)lastMessage=setTimeout(()=>{message.textContent=''},5100)
}
const localFilms=()=>filterKeys(safeLocal(()=>JSON.parse(localStorage.getItem(storename)||'[]'),[]),box.films)
const saveSeen=()=>{
 locally=true
 safeLocal(()=>localStorage.setItem(storename,JSON.stringify(state.off)),false)
}
function open(name,html,focus='subtitle'){
 if(!dialog.open)returnTo=document.activeElement
 title.textContent=name;area.innerHTML=html
 if(!dialog.open)dialog.showModal()
 area.scrollTop=0
 $(focus)?.focus({preventScroll:true})
}
function close(){
 if(dialog.open)dialog.close()
}
dialog.addEventListener('close',()=>{
 if(!dialog.open)area.replaceChildren()
 if(returnTo?.isConnected)returnTo.focus({preventScroll:true})
})
const label=k=>esc(box.films.get(k).title)
function dateCheck(){
 const next=isoKST()
 if(next===day)return
 day=next
 if(state){say('오늘의 두 편이 바뀌었어요. 고른 영화는 그대로예요.');refreshShelf()}
}
let proposal,temporaryPick=null,dirty=false
function keptValue(){
 if(temporaryPick!==null)return temporaryPick
 try{return localStorage.getItem(keepsakeKey)||''}catch{return ''}
}
function keptPair(){
 return decodeKeepsake(box,keptValue(),state.off)
}
function keepDisplay(){
 $('saved-pair').innerHTML=keepLine(box,keptPair(),temporaryPick!==null)
}
function discardPick(){
 try{localStorage.removeItem(keepsakeKey);temporaryPick=null;return true}
 catch{temporaryPick='';return false}
}
function planNext(k,wasSeen=false){
 proposal=nextDate(box,{...state,k})
 if(!proposal)return false
 open('〈'+box.films.get(k).title+'〉 다음엔?',nextView(box,proposal,wasSeen,keptPair()))
 return true
}
function rememberForTwo(k){
 const result=keepNext(box,proposal,k,state.off,value=>localStorage.setItem(keepsakeKey,value))
 if(!result){say('본 영화가 바뀌었어요. 다음 영화를 다시 골라 주세요.',true);close();return}
 temporaryPick=result.saved?null:result.value
 returnTo=null
 close()
 keepDisplay()
 const button=$('saved-pair').querySelector('button')
 if(button){
  button.focus({preventScroll:true});button.scrollIntoView({block:'nearest'})
 }
 const note=result.saved?'다음에 여기서 입장권을 열면 돼요.':'저장 공간이 닫혀 이 창에서만 볼 수 있어요.'
 say('〈'+box.films.get(k).title+'〉 한 편을 남겼어요. '+note)
}
function openNext(){
 const pick=keptPair()
 if(!pick){keepDisplay();say('남겨 둔 영화가 바뀌었어요. 다시 골라 주세요.');return}
 cleanLocation()
 nextDeal(pick,4);state.k=pick.k
 paint('[data-act="invite"]')
 if(selected===pick.k)ticket()
}
function refreshShelf(){
 keepDisplay()
 nextNightButton(box)
 $('savedCount').textContent=String(state.off.length)
 const k=state.off[0]
 $('return').innerHTML=(k?`<button data-act="continue" data-key="${k}">지난번 〈${label(k)}〉에서 이어가기 ${ico('arrow',15)}</button>`:'')+
   (!locally?' 이 창에만 저장돼요.':'')
}
// A reversible comparison lasts for one choice. It never travels in a ticket.
let pairedWith=null
function paint(focus='',comparisonFrom=null){
 pairedWith=comparisonFrom
 const prompt=$('one-question')
 if(prompt){const mark=teaser(box,state);if(prompt.dataset.film!==mark){prompt.innerHTML=mark;prompt.dataset.film=mark}}
 $('picks').innerHTML=selectors(box,state)
 const {main,facts,row,n}=panel(box,{...state,comparisonFrom})
 $('right').innerHTML=main;$('dataProofs').innerHTML=facts
 if($('tryLens'))$('tryLens').innerHTML=trialButton(box,state)
 selected=row?.k||null
 updateComparison??=followTicket(box,$('new-issue'),$('issue-note'))
 updateComparison({a:state.a,b:state.b,k:selected})
 refreshShelf()
 $('inbox').hidden=!state.incoming
 $('inbox').innerHTML=state.incoming?'받은 표 그대로예요. 내가 본 영화도 보여요. <button data-act="mine">내 목록 적용</button>':''
 const q=focus?document.querySelector(focus):null
 if(q){
  q.focus({preventScroll:true})
  const list=q.closest('.clist')
  if(list && list.scrollHeight>list.clientHeight){
   const t=q.getBoundingClientRect(),p=list.getBoundingClientRect()
   if(t.top<p.top || t.bottom>p.bottom)list.scrollTop+=t.top-p.top-(p.height-t.height)/2
  }
 }
 return n
}
const tiny=(key)=>key==='a'?'b':'a'
const nextDeal=(r,range=4)=>{
 Object.assign(state,{a:r.a,b:r.b,k:null,range,incoming:false})
 dealNo=box.reels.findIndex(d=>d.a===r.a&&d.b===r.b)
}
function cleanLocation(){
 if(location.hash)history.replaceState(null,'',location.pathname+location.search)
}
function showDaily(today=true){
 day=isoKST()
 const current=box.daily(day)
 const idx=dealNo<0?box.reels.indexOf(current):dealNo
 nextDeal(today?current:box.reels[(idx+1)%box.reels.length])
 paint()
 say((today?'오늘의 두 편. ':'다른 두 편. ')+box.films.get(state.a).title+' · '+box.films.get(state.b).title)
}
function studioChoices(side){
 const fixed=state[tiny(side)]
 // Picking a new title leaves a shared invitation and restores the local shelf.
 const choices=box.options(fixed,state.off).map(r=>({...r,nights:r.long?0:optionsForTwo(box,fixed,r.other,state.off).length}))
 const labelA=side.toUpperCase()
 open(labelA+' 영화 고르기',`<div class="search-panel">
 <label for="find">먼저 고른 영화 · 〈${label(fixed)}〉</label>
 <input type="search" id="find" autocomplete="off" autocapitalize="off" aria-label="${labelA}에 넣을 영화 제목이나 초성" placeholder="영화 제목이나 초성 입력" maxlength="60">
 <div class="filter"><label><input type="checkbox" id="alone"> 1주 딱 한 편</label><label><input type="checkbox" id="duo"> 두 밤만</label><span id="qty" role="status"></span></div></div>
 <div id="results" class="results"></div>
 <p class="howmany">1주와 4주는 두 영화에 공통으로 나온 다른 영화 수예요. ‘두 밤’은 하루에 한 편씩 이틀에 걸쳐 볼 수 있는 조합 수예요.</p>`,'find')
 function list(){
  const term=$('find').value
  const duplicate=term.trim()&&matchTitle(box.films.get(fixed).title,term)
  const rows=choices.filter(r=>matchTitle(box.films.get(r.other).title,term)&&(!$('alone').checked||r.short===1)&&(!$('duo').checked||r.nights>0))
  $('qty').textContent=rows.length+'편'
  $('results').innerHTML=rows.map(({other:k,short:one,long:many,nights})=>`<button type="button" data-act="choose" data-side="${side}" data-key="${k}" aria-pressed="${state[side]===k}"><b>${label(k)}</b><small>${nights?'두 밤 · '+nights+'가지':'1주 '+one+' · 4주 '+many}</small></button>`).join('')||
    `<p class="nothing">${duplicate?'다른 쪽에서 고른 영화예요. 〈'+label(fixed)+'〉 말고 한 편 더 골라 주세요.':$('duo').checked?'두 밤으로 이어지는 영화가 없어요. 두 밤만 체크를 풀어 보세요.':$('alone').checked?'조건에 맞는 영화가 없어요. 1주 딱 한 편 체크를 풀어 보세요.':'80편 중 일치하는 영화가 없어요. 제목 일부나 초성으로 찾아보세요.'}</p><button type="button" data-act="clear">목록 다시 보기</button>`
 }
 $('find').addEventListener('input',list)
 for(const [id,other] of [['alone','duo'],['duo','alone']])$(id).addEventListener('change',()=>{
  if($(id).checked)$(other).checked=false
  list()
 })
 list()
}
function changeFilm(side,k){
 if(!['a','b'].includes(side)||!box.films.has(k)||state[tiny(side)]===k)return
 close();cleanLocation()
 const former=state[tiny(side)]
 const z=box.resolve(former,k,state.off)
 Object.assign(state,{[side]:k,k:null,incoming:false,range:4})
 dealNo=box.reels.findIndex(t=>t.a===state.a&&t.b===state.b)
 paint('[data-side="'+side+'"]')
 if(!z.long.length&&optionsForTwo(box,state.a,state.b,state.off).length){
  $('cut-status').textContent='공통 후보가 없어 두 밤 상영표를 준비했어요.'
  if(innerWidth<=750)$('desk').scrollIntoView({block:'center'})
 }else say(z.visibleLong.length?(state.off.length?'본 영화 제외 · ':'')+'4주 '+z.visibleLong.length+'편, 한 주 '+z.visibleShort.length+'편이 남아요.':'지금 조건에 함께 볼 한 편이 없어요.')
}
function showShelf(){
 const html=state.off.map(k=>`<li><b>${label(k)}</b><div><button data-act="continue" data-key="${k}">여기서 이어 보기</button><button data-act="restore" data-key="${k}">표시 해제</button></div></li>`).join('')
 open('본 영화 '+state.off.length+'편',`<div class="record"><p>${locally?'이 브라우저에만 저장해요.':'저장 공간이 꺼져 이 창에만 남아요.'} 상대에게 보내는 링크에 들어가지 않아요. ‘여기서 이어 보기’를 누르면 본 영화를 첫 단서로 두고 새로운 후보가 있는 두 번째 단서를 골라 드려요.</p>
 <ul>${html||'<li>아직 본 영화가 없어요.</li>'}</ul>
 <button type="button" class="primary" data-act="close">현재 표로 돌아가기</button></div>`)
}
function resume(k){
 const alt=box.options(k,state.off).find(r=>r.short===1&&r.other!==state.b&&!state.off.includes(r.other))
         ||box.options(k,state.off).find(r=>r.long>0)
 if(!alt){say('이 영화와 이어지는 다른 후보가 없어요. 다른 작품에서 시작해 주세요.');if(dialog.open)$('subtitle').textContent='이 작품에서 더 이을 영화가 없어요';return}
 close();cleanLocation();nextDeal({a:k,b:alt.other},alt.short===1?1:4);paint('[data-act="shift"]')
 say('지난번에 본 영화를 A에 두었어요. B는 바꿀 수 있어요.')
}
function stamp(){
 if(!selected)return
 const key=selected,undo=state.off.includes(key)
 state.off=undo?state.off.filter(k=>k!==key):[key,...state.off]
 state.incoming=false;state.k=null
 cleanLocation()
 if(!undo&&decodeKeepsake(box,keptValue())?.k===key)discardPick()
 saveSeen()
 paint('[data-act="shift"]')
 if(!undo&&locally&&planNext(key,true))return
 say((undo?'본 표시를 풀었어요. ':'후보에서 뺐어요. ')+box.films.get(key).title+(locally?'':' · 창을 닫으면 사라져요.'))
}
const privatePreview=()=>['localhost','127.0.0.1',''].includes(location.hostname)
function ticket(){
 if(!selected)return
 const url=new URL(location.href)
 url.search='';url.hash=pickUrl(box,state.a,state.b,state.range,selected)
 const local=privatePreview()
 const row=box.films.get(selected)
 const msg='우리 둘 사이에 〈'+row.title+'〉가 남았어요. 같이 볼까요?'
 const qr=typeof window.qrcode==='function'?window.qrcode(0,'M'):null
 let graphic=''
 if(qr&&!local){
  qr.addData(url.href);qr.make()
  graphic=qr.createSvgTag({cellSize:3,margin:12,scalable:true})
 }
 slot=slot||startAt()
 open('우리의 입장권',`<div class="pass-view"><section class="pass-stub">
 <div><span>사이표 · 2인</span><span>${box.edition.week} 기록</span></div>
 <p>${label(state.a)} <i>×</i> ${label(state.b)}</p>
 <h3>${label(selected)}</h3><p>${state.range===4?'네 주':'마지막 한 주'}에서 함께 고른 영화</p>
 ${graphic?'<div class="qr" aria-label="같은 표를 여는 QR">'+graphic+'</div>':''}</section>
 <p class="note">${local?'기기 안에서 시험하는 표예요. 이 주소는 다른 기기에서 열리지 않아요.':'주소에는 고른 세 작품 번호와 집계 기간만 담겨요. 보내기 전에 주소를 받을 사람을 확인하세요.'} 관람권과 예매 기능은 제공하지 않아요.</p>
 <div class="send-actions"><button class="primary" data-act="copy">${ico('share')} ${local?'이 기기용 주소 복사':'표 주소 복사'}</button>${!local&&typeof navigator.share==='function'?'<button class="outline" data-act="send">공유</button>':''}
 <button type="button" class="outline" data-act="print">인쇄</button></div>
 <p id="copied" role="status"></p>
 <input id="address" readonly aria-label="이 입장권 주소" value="${esc(url.href)}" hidden>
 <label class="date" for="night">달력에 넣을 시각 · 한국 시간</label>
 <input id="night" type="datetime-local" step="60" min="${isoKST()}T00:00" max="2099-12-31T23:59" value="${esc(slot)}">
 <p class="note">시각은 내 달력 파일에만 담겨요. 관람 전 실제 제공 여부를 확인하세요.</p>
 ${watchLinks(row.title)}
 <button class="outline wider" data-act="date">${ico('download')} 달력 파일 받기</button>
 <p role="status" id="timing"></p></div>`)
 $('night').addEventListener('change',e=>{slot=e.target.value})
 dialog.querySelector('[data-act="copy"]').onclick=async()=>{
  const note=$('copied')
  try{
   if(!navigator.clipboard?.writeText)throw Error()
   await navigator.clipboard.writeText(url.href)
   note.textContent='표 주소를 복사했어요.'
  }catch{
   if($('address')){$('address').hidden=false;$('address').select();note.textContent='위 주소를 직접 복사해 주세요.'}
  }
 }
 const send=dialog.querySelector('[data-act="send"]')
 if(send)send.onclick=async()=>{try{await navigator.share({title:'사이표',text:msg,url:url.href})}catch(e){if(e.name!=='AbortError'&&$('copied'))$('copied').textContent='공유 대신 주소 복사를 이용해 주세요.'}}
 dialog.querySelector('[data-act="date"]').onclick=()=>{
  try{
   const at=$('night').value
   const ics=calendar(row.title,at,local?'':url.href)
   if(!$('night').checkValidity()||Date.parse(at+':00+09:00')<=Date.now())throw Error()
   const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar;charset=utf-8'}));a.download='saipyo-'+at.slice(0,10)+'.ics'
   const handle=a.href
   document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(handle),12000)
   $('timing').textContent=slotKo(at)+' · 파일을 달력 앱에서 여세요.'
  }catch{$('timing').textContent='한국 시간으로 지금 이후의 날짜와 시각을 골라 주세요.';$('night').focus()}
 }
}
let trial
function experiment(row,omit=null,focus='subtitle') {
 if(!row)return
 trial={row,omit}
 open('질문 한 장 빼기',trialView(box,row,omit),focus)
}
function resetLensURL(){
 if(location.hash.startsWith('#lens/'))cleanLocation()
}
dialog.addEventListener('close',()=>{if(!dialog.open){trial=null;resetLensURL()}})
async function saveExperiment(){
 if(!trial)return
 const field=$('lens-status')
 const url=new URL(location.href)
 url.search=''
 url.hash=lensHash(box,trial.row,trial.omit)
 try{
  await navigator.clipboard.writeText(url.href)
  field.textContent=privatePreview()?'이 기기에서만 열리는 주소를 복사했어요.':'같은 두 영화와 질문을 여는 주소를 복사했어요.'
 }catch{
  const input=document.createElement('input')
  input.readOnly=true;input.setAttribute('aria-label','이 실험 주소')
  input.value=url.href;field.replaceChildren('아래 주소를 직접 복사하세요.',input);input.select()
 }
}
let activeCard=null,answered=null
function showCard(card,pick=null){
 if(!card)return
 const content=questionView(box,card,pick)
 if(!content)return
 activeCard=card;answered=pick
 open(content.heading,content.body)
}
function revealPair(){
 paint('#picks')
 // On a long page, the sticky left column can already be in sight
 // with the actual result far above it. Align to the start of the row.
 const top=document.querySelector('.stage').getBoundingClientRect().top
 if(top<0)window.scrollTo({top:Math.max(0,window.scrollY+top-4),behavior:'instant'})
}
function chooseAnswer(k){
 if(!activeCard||!answered||!activeCard.sides.some(x=>x.k===k))return
 const next=activeCard
 const eligible=box.resolve(next.a,next.b,localFilms()).visibleLong
 if(!eligible.some(x=>x.k===k)||state.off.includes(k)){
  $('fq-note').textContent='본 영화에 있어요. 다른 작품을 고르거나 창을 닫고 본 영화에서 표시를 해제하세요.'
  return
 }
 close();cleanLocation();nextDeal(next,4);state.k=k
 revealPair()
 $('cut-status').textContent=box.films.get(k).title+' 선택. 입장권을 만들거나 영화를 바꿀 수 있어요.'
}
async function copyCard(){
 const note=$('fq-note'),value=questionHash(box,activeCard)
 if(!value||!note)return
 const url=new URL(location.href)
 url.search=''
 url.hash=value
 try{
  await navigator.clipboard.writeText(url.href)
  note.textContent=privatePreview()?'이 기기에서만 열리는 문제 주소를 복사했어요.':'내가 고른 답은 담지 않고 문제 주소만 복사했어요.'
 }catch{
  if(!note.isConnected)return
  const input=document.createElement('input')
  input.value=url.href;input.readOnly=true
  input.setAttribute('aria-label','같은 영화 문제 주소')
  note.replaceChildren('문제 주소를 직접 복사하세요.',input)
  input.select()
 }
}
dialog.addEventListener('close',()=>{
 if(!dialog.open&&activeCard){
  activeCard=null;answered=null
  if(location.hash.startsWith('#film/'))cleanLocation()
 }
})

function restoreRoute(){
 if(location.hash.startsWith('#film/')){
  const challenge=readQuestion(box,location.hash)
  nextDeal({a:'f02',b:'f07'});paint()
  if(challenge)showCard(challenge)
  else say('자료 주가 다르거나 이 문제를 열 수 없어요. 화면의 맞혀 보기를 눌러 새 문제를 열어 주세요.',true)
  return
 }
 const pair=readNights(box,location.hash)
 if(pair){
  nextDeal(pair,4);paint()
  nights.fromHash(location.hash)
  return
 }
 const exp=lensState(box,location.hash)
 if(exp){
  nextDeal(exp.row,1)
  paint()
  experiment(exp.row,exp.omit)
  return
 }
 if(location.hash==='#picks' && state.a)return
 const token=sharedState(box,location.hash)
 if(token)Object.assign(state,token,{incoming:true})
 else if(location.hash&&location.hash!=='#picks')say('이 표의 작품이나 날짜를 찾을 수 없어 기본 두 편을 보여 드려요.',true)
 if(!token){nextDeal({a:'f02',b:'f07'})}
 paint()
}
function run(e){
 const el=e.target.closest('button[data-act]')
 if(!el||!box)return
 const {act,side,key}=el.dataset
 switch(act){
  case 'ask-film':showCard(programme(box).byId.get(key));break
  case 'guess-film':
   if(activeCard&&!answered&&activeCard.sides.some(x=>x.k===key))showCard(activeCard,key)
   break
  case 'more-film':if(activeCard)showCard(programme(box).after(activeCard));break
  case 'watch-film':chooseAnswer(key);break
  case 'copy-film':copyCard();break
  case 'lens':experiment(oneReport(box).find(state.a,state.b));break
  case 'survivors':experiment(oneReport(box).stable[0]);break
  case 'lens-switch':{
   if(!trial)return
   const {stable}=oneReport(box)
   const i=stable.findIndex(p=>p.a===trial.row.a&&p.b===trial.row.b||p.a===trial.row.b&&p.b===trial.row.a)
   experiment(stable[(i+1)%stable.length])
   break
  }
  case 'omit':{
   if(!trial)return
   const q=trial.row.prompts[Number(el.dataset.idx)]
   if(q)experiment(trial.row,q===trial.omit?null:q,'remove-'+el.dataset.idx)
   break
  }
  case 'lens-use':{
   if(!trial)return
   const row=trial.row
   cleanLocation();close();nextDeal(row,1)
   returnTo=$('picks')
   paint('#picks');$('picks').scrollIntoView({block:'center'})
   break
  }
  case 'lens-copy':saveExperiment();break
  case 'shift':case 'wide':{
   state.range=act==='wide'||state.range===1?4:1;state.k=null;cleanLocation()
   const count=paint('[data-act="shift"]')
   const live=$('cut-status')
   live.textContent=state.range+'주에 '+count+'편.'+(selected?box.films.get(selected).title:'')
   if(innerWidth<=750&&$('desk').getBoundingClientRect().top<0)$('desk').scrollIntoView({block:'start'})
   break
  }
  case 'table':{
   meet(box,{...state,k:selected},result=>{
    cleanLocation()
    Object.assign(state,result)
    paint('[data-act="invite"]')
    if(selected===result.k)ticket()
    else say('영화 목록이 바뀌었어요. 두 편을 다시 확인해 주세요.',true)
   })
   break
  }
  case 'pick':studioChoices(side);break
  case 'clear':$('find').value='';$('duo').checked=$('alone').checked=false;$('find').dispatchEvent(new Event('input'));$('find').focus();break
  case 'choose':changeFilm(side,key);break
  case 'unfold':{
   const expanded=el.getAttribute('aria-expanded')==='true'
   el.setAttribute('aria-expanded',String(!expanded))
   const list=$('cut-choices')
   list.classList.toggle('unfolded',!expanded)
   el.textContent=expanded?'후보 '+list.childElementCount+'편 펼치기':'목록 접기'
   break
  }
  case 'rare':{
   const liveChoice=scarceChoice(box,{...state,k:selected,comparisonFrom:pairedWith})
   if(!liveChoice?.target||key!==liveChoice.target.k)break
   state.k=key;cleanLocation()
   paint('[data-act="rare"]',liveChoice.returning?null:selected)
   if(!document.querySelector('[data-act="rare"]'))$('right').querySelector('[data-act="invite"]')?.focus({preventScroll:true})
   $('cut-status').textContent=box.films.get(key).title+' 선택. 전체 '+liveChoice.total+'쌍 중 '+liveChoice.target.pairs+'쌍의 공통 후보.'
   if($('desk').getBoundingClientRect().top<0)$('desk').scrollIntoView({block:'start'})
   break
  }
  case 'rare-pair':{
   const found=singleDoors(box,state.range).find(x=>x.k===key)
   if(!found||state.incoming||state.off.includes(key))break
   cleanLocation();nextDeal(found,state.range);state.k=found.k
   revealPair()
   $('cut-status').textContent=box.films.get(found.a).title+'와 '+box.films.get(found.b).title+' 선택. 이 조합에서만 나오는 영화 '+box.films.get(found.k).title
   break
  }
  case 'movie':{
   const mobile=window.matchMedia('(max-width:750px)').matches
   state.k=key;cleanLocation()
   paint(mobile?'[data-act="unfold"]':'[data-act="movie"][data-key="'+key+'"]')
   $('cut-status').textContent=box.films.get(key).title+' 선택'
   if(mobile&&$('desk').getBoundingClientRect().top<0)$('desk').scrollIntoView({block:'start'})
   break
  }
  case 'mine':cleanLocation();state.incoming=false;paint();break
  case 'next':case 'daily':cleanLocation();showDaily(act==='daily');break
  case 'match':{const o=box.options(state.a,state.incoming?[]:state.off).find(x=>x.long>0);if(o)changeFilm('b',o.other);break}
  case 'distribution':case 'back-from-proof':{
   const forward=act==='distribution'
   const target=forward?$('rare-proof'):$('right').querySelector('[data-act="distribution"]')
   if(!target)break
   target.focus({preventScroll:true})
   ;(forward?target:$('desk')).scrollIntoView({block:'start'})
   break
  }
  case 'sources':{
   const proof=$('dataProofs')
   proof.focus({preventScroll:true});proof.scrollIntoView({block:'start'})
   break
  }
  case 'continue':resume(key);break
  case 'restore':state.off=state.off.filter(k=>k!==key);saveSeen();paint();showShelf();break
  case 'seen':stamp();break
  case 'shelf':showShelf();break
  case 'preview':if(!planNext(selected))say('남은 영화가 없어요. 다른 두 편을 고르세요.');break
  case 'pin':rememberForTwo(key);break
  case 'reopen':openNext();break
  case 'forget':{
   const done=discardPick()
   keepDisplay()
   $('picks').querySelector('button')?.focus({preventScroll:true})
   say(done?'다음 영화 한 편을 지웠어요. 본 영화는 그대로예요.':'이 창에서만 숨겼어요. 다음에 다시 보일 수 있어요.',!done)
   break
  }
  case 'invite':ticket();break
  case 'print':window.print();break
  case 'close':close();break
 }
}
function launch(){
 try{
  const payload=JSON.parse($('cut-data').textContent)
  box=boxOffice(payload.edition,payload.facts)
  day=isoKST()
  state={off:localFilms(),incoming:false}
  nights=nightDesk(box,{dialog,open,local:privatePreview(),current:()=>state})
  restoreRoute()
  clearTimeout(window.cutLag)
  notice.hidden=true
  document.documentElement.classList.add('ready')
  for(const b of document.querySelectorAll('[data-wait]'))b.disabled=false
  document.addEventListener('click',run)
  window.addEventListener('hashchange',()=>{close();restoreRoute()})
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)dateCheck()})
  setInterval(dateCheck,60000)
  const sync=()=>{
   dirty=false
   state.off=localFilms();paint()
  }
  dialog.addEventListener('close',()=>{if(dirty&&!dialog.open)sync()})
  window.addEventListener('storage',e=>{
   if(e.key!==null&&e.key!==keepsakeKey&&e.key!==storename)return
   if(e.key===null||e.key===keepsakeKey)temporaryPick=null
   if(dialog.open){
    dirty=true
    if(proposal&&$('bodycut').querySelector('.encore')){
     area.innerHTML='<p role="status">다른 창에서 목록을 바꿨어요. 창을 닫고 다시 골라 주세요.</p><button type="button" class="primary" data-act="close">돌아가기</button>'
     $('subtitle').focus()
    }
   }else sync()
  })
 }catch{
  clearTimeout(window.cutLag)
  notice.hidden=false;notice.textContent='영화 목록과 질문의 집계가 맞지 않아 조작을 멈췄어요. 새로고침하거나 아래에 인쇄된 예시를 읽어 주세요.'
 }
}
launch()
