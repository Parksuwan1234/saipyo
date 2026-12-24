import {booth,calendar,startAt,slotKo} from './pair.mjs'
import {esc,ext,ref,stamp,ico,ticketInner,pairTitles} from './common.mjs'
const $=id=>document.getElementById(id)
const notify=(t)=>{const n=$('announce');n.textContent=t;clearTimeout(notify.t);notify.t=setTimeout(()=>n.textContent='',3100)}
const initial=[$('choices').querySelector('[data-seat="0"] .chosen span').textContent,$('choices').querySelector('[data-seat="1"] .chosen span').textContent]
const base=location.href.split('#')[0].split('?')[0]
const title=document.title
const chosen=(n)=>new URL(n,base).href
const classIndex='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'
const initialText=s=>Array.from(s).map(c=>/[가-힣]/.test(c)?classIndex[Math.floor((c.charCodeAt(0)-44032)/588)]:c).join('')
const compact=s=>s.toLowerCase().normalize('NFC').replace(/[\s_:()·.\-]/g,'')
const fetchStatus=$('fetchStatus')
let data,p,defaults,selected,openSeat=0,slot=startAt(),seen=new Set(),draw,mode='pick',reserved='',latest
function entry(k){return p.movies.get(k)}
function text(k){return entry(k).title}
const grab=async()=>{
  const guard=setTimeout(()=>{fetchStatus.hidden=false;fetchStatus.textContent='영화 자료를 불러오는 중입니다. 기다리기 어렵다면 위의 영화 목록을 먼저 살펴보세요.'},1300)
  try{
    const r=await fetch(new URL('edition.json',import.meta.url),{signal:AbortSignal.timeout(10000)})
    if(!r.ok)throw Error('load')
    data=await r.json()
    if(!data.films?.length||!data.links?.length||!data.week)throw Error('empty')
    p=booth(data)
    defaults=initial.map((t,i)=>data.films.find(m=>m.title===t)?.key||data.films[i]?.key)
    setup()
    fetchStatus.hidden=true
    route(false)
    if(Date.now()-Date.parse(data.week+'T00:00:00+09:00')>8*86400000){fetchStatus.hidden=false;fetchStatus.textContent='저장된 편성으로 열었어요. '+data.week+' 시작 주까지의 자료입니다. 현재 추이는 출처에서 확인하세요.'}
  }catch(e){
    fetchStatus.hidden=false
    fetchStatus.innerHTML=(e.message==='empty'?'이번 편성에 연결 자료가 없습니다.':'영화 자료를 불러올 수 없습니다.')+' <button class="small-action" id="retry">다시 시도</button> <a href="program/">저장된 영화 목록 열기</a>'
    $('retry').onclick=()=>location.reload()
    $('print').disabled=true
  }finally{clearTimeout(guard);fetchStatus.dataset.booted='yes'}
}
function address(action=mode){
 let path='#'+action+'/'+selected.join('/')
 if(action==='show')path+='/'+draw.mid.join('-')+'/'+encodeURIComponent(slot)+'/'+data.week
 return path
}
function saveHash(s,replace=false){
 if(s!==location.hash)history[replace?'replaceState':'pushState'](null,'',s)
}
function route(scroll=true){
 const [action,u,v,ask,when,edition,night]=location.hash.slice(1).split('/')
 const ids=[u,v]
 const allowed=['pick','show','join'].includes(action)&&entry(u)&&(entry(v)||v==='_')
 selected=allowed?ids:defaults.slice()
 if(!allowed && location.hash)notify('편성표에서 두 편을 다시 골라 주세요.')
 seen=new Set();mode='pick'
 reserved=''
 if(action==='show'&&allowed&&entry(v)){
   if(entry(night))reserved=night
   if(when&&/^\d{4}-\d\d-\d\dT[012]\d%3A[0-5]\d$/.test(when)){
     const parsed=decodeURIComponent(when)
     try{calendar('확인',parsed,base);slot=parsed}catch{slot=startAt()}
   }
   if(edition===data.week && /^f\d{2}(?:-f\d{2})?$/.test(ask||'')){
     const found=p.select(u,v).find(t=>t.mid.join('-')===ask)
     if(found){result(found,scroll); return}
     // A shared ticket may have been issued after excluding already-seen films.
     const order=ask.split('-')
     const skip=new Set(data.films.map(m=>m.key).filter(k=>!order.includes(k)))
     const alternative=p.select(u,v,skip).find(t=>t.mid.join('-')===ask)
     if(alternative){result(alternative,scroll);return}
   }
   notify('편성이 바뀌었어요. 새 자료로 두 편을 다시 연결해 주세요.')
 }
 showChoices(scroll,allowed&&action==='join')
}
function showChoices(scroll=true,join=false){
 mode='pick'
 document.title=title
 $('screening').hidden=true;$('chooseView').hidden=false
 $('choices').innerHTML=ticketInner(...selected.map(entry))
 $('print').innerHTML=(entry(selected[1])?'사이표 뽑기':'두 번째 영화 고르기')+' '+ico('right',21)
 $('inlineSource').innerHTML=stamp(data,true)
 $('h').innerHTML=join?'첫 자리가 찼어요.<br><em>내 영화</em>를 더해요.':'한 편씩 고르면,<br><em>우리 영화</em>가 돼요.'
 $('invite').hidden=join
 if(scroll)window.scrollTo(0,0)
}
function showFilms(i){
 openSeat=i;$('search').value=''
 $('pickTitle').textContent=(i?'두 번째':'첫 번째')+' 영화 고르기'
 redraw();$('films').showModal();$('search').focus()
}
function redraw(){
 const q=compact($('search').value)
 const filtered=data.films.filter(f=>!q||[f.title,f.slug,initialText(f.title)].some(v=>compact(v).includes(q)))
 const suggested=openSeat===0?['f11','f40','f72','f68','f21']:['f56','f21','f11','f58','f80']
 if(!q)filtered.sort((a,b)=>(suggested.includes(a.key)?suggested.indexOf(a.key):100)-(suggested.includes(b.key)?suggested.indexOf(b.key):100))
 document.querySelector('.resultCount').textContent=q?'찾은 영화 '+filtered.length+'편':'이번 편성 '+data.films.length+'편 · 한글 제목으로도 검색할 수 있어요'
 $('options').innerHTML=filtered.map(m=>`<button data-film="${m.key}" aria-pressed="${selected[openSeat]===m.key}"><span>${esc(m.title)}</span><small>${selected[openSeat]===m.key?'선택 중':selected[1-openSeat]===m.key?'옆자리 선택':'고르기'}</small></button>`).join('')||
 '<div class="modalbody">이번 편성에는 없는 영화예요.<br>제목을 줄이거나 다른 영화를 골라 주세요.<br><br><button class="outline" id="clearSearch">전체 영화 보기</button></div>'
 $('options').scrollTop=0
}
function selectFilm(k){
 if(!entry(k))return
 selected[openSeat]=k;seen.clear()
 $('films').close()
 saveHash(address('pick'),true)
 showChoices(false)
 document.querySelector('[data-seat="'+openSeat+'"]').focus({preventScroll:true})
}
const byMovie=k=>`<a href="film/${k}/">${esc(text(k))}</a>`
function refPair(edge,i,route){
 const keys=route[i]===edge.a?[edge.a,edge.b]:[edge.b,edge.a]
 const ex=edge.example,question=data.prompts.find(q=>q.slug===ex?.slug)
 return `<div class="proof"><div class="line"><strong>${byMovie(keys[0])}<span class="arrow">×</span>${byMovie(keys[1])}</strong><em>${edge.n}회</em></div>
 ${question?`<p>최근 1주 예시 · <a href="q/${esc(question.slug)}/#pair-${[edge.a,edge.b].sort().join('-')}">${esc(question.text)}</a> · ${ex.count}회</p>`:'<p>최근 한 주 자료에서 두 편이 함께 나온 질문 예시는 찾지 못했어요.</p>'}</div>`
}
function showReasons(){
 const [u,v]=selected,chain=[u,...draw.mid,v]
 const modeExplain={
  same:'같은 영화를 골랐네요. 그 영화와 한 답변에 자주 등장한 다른 한 편을 골랐습니다.',
  one:'두 분이 고른 작품과 각각 얼마나 자주 같은 답변에 나왔는지 살펴봤어요.',
  relay:'두 영화와 모두 연결된 한 편이 없어서, 중간 두 편도 서로 이어지는 경로를 골랐어요. 연결마다 다른 답변일 수 있습니다.',
  swap:'이 편성에서 둘을 한두 편으로 이을 근거가 부족해요. 각자 고른 영화의 이웃을 한 편씩 바꿔 보세요. 두 후보끼리의 연결은 확인되지 않았습니다.',
  duo:'이 쌍에서는 두 선택을 이어 줄 새 영화를 찾지 못했어요. 두 작품 자체가 함께 나온 기록을 보고 한 편씩 바꿔 보세요.'}
 const trail=draw.kind==='swap'?[u,draw.mid[1]]:chain
 const evidence=draw.joins.map((edge,i)=>refPair(edge,i,trail)).join('')
 const scores=draw.joins.map(e=>`<p>${esc(text(e.a))} × ${esc(text(e.b))}<br>${e.n} ÷ (${entry(e.a).n} + ${entry(e.b).n} − ${e.n} + 3) = ${p.affinity(e.a,e.b).toFixed(4)}</p>`).join('')
 return `<div class="explain"><h2>왜 이 영화일까요?</h2><p>${modeExplain[draw.kind]}</p>
 ${draw.weak?'<div class="note">한 번만 함께 나온 연결이 있어요. 약한 단서로만 봐 주세요.</div>':''}
 <p class="by">${stamp(data)}<br>오른쪽 횟수는 각 쌍의 4주 합계입니다. 질문은 ${data.week} 시작 주의 예시입니다.</p>
 ${evidence}<details><summary>계산 과정과 영화별 출처</summary>
 <p>두 영화가 등장한 답변의 합에서 겹치는 답변을 한 번 빼고, 적은 사례의 영향을 줄이기 위해 분모에 3을 더합니다. 3은 사이표에서 정한 값입니다.</p>${scores}
 <p>이 조합에서 가장 낮은 연결 점수는 ${draw.low.toFixed(4)}입니다. 관객의 평점, 취향 일치율 또는 여러 영화를 한꺼번에 추천한 횟수가 아닙니다.</p>
 <p>출처 GenRank.com · ${[...new Set(chain)].map(k=>ext(ref('e',entry(k).slug),text(k))).join(' · ')}</p>
 </details>
 <p class="fine">두 작품의 동시 언급은 영화의 질이나 만족도를 보장하지 않습니다. 실제 시청처와 관람 등급을 먼저 확인하세요.</p></div>`
}
function result(r,scroll=true){
 draw=r;mode='show'
 const [u,v]=selected
 const titles=draw.mid.map(text)
 const label=titles.join(' / ')
 const both=titles.length>1
 const resultBox=$('screening')
 document.title=label+' · 오늘의 사이표'
 $('chooseView').hidden=true;resultBox.hidden=false
 const labelFor=k=>`<a href="film/${k}/">${esc(text(k))}</a>`
 const num=[u.slice(1),...draw.mid.map(k=>k.slice(1)),v.slice(1)].join('·')
 if(!draw.mid.includes(reserved))reserved=''
 const buttonShow=k=>ext('https://search.naver.com/search.naver?query='+encodeURIComponent('영화 '+text(k)+' OTT 보러가기'),(both?text(k)+' · ':'')+'시청처 찾기 ↗','watch')
 resultBox.innerHTML=`<div class="minihead"><button class="reissue" id="backPick">${ico('left')} 영화 다시 고르기</button>
 <span class="serial">TICKET &nbsp; N° ${num}</span></div>
 ${reserved?'<p class="appointment"><b>'+esc(text(reserved))+'</b> · '+slotKo(slot)+'에 함께 봐요. <button id="saveDate">일정 보기</button></p>':''}
 <div class="folder"><div><article class="stub"><div class="stub-h"><span>사이표 &nbsp;/&nbsp; 2인 관람 제안</span><span class="serial">A01 · A02</span></div>
 <div class="stub-body"><p>${pairTitles[draw.kind]}</p><h2 class="${both||label.length>11?'smallish':''}">${draw.mid.map(labelFor).join('<small>＋</small>')}</h2>
 <div>${draw.mid.map(buttonShow).join('<br>')}</div></div>
 <div class="stub-foot"><div><span class="mini">A01 · FIRST PICK</span><b>${esc(text(u))}</b></div><div><span class="mini">A02 · SECOND PICK</span><b>${esc(text(v))}</b></div></div></article>
 <div id="ticketActions" class="actions">
 <button class="solid" id="ask">${ico('share',17)} 초대장 만들기</button>
 ${draw.kind!=='duo'?'<button class="outline" id="again">'+ico('reset',17)+' 봤어요, 다른 영화</button>':''}</div>
 <p id="reshow" role="status" class="fine">${seen.size?'이번에 본 영화로 표시한 '+seen.size+'편을 제외했어요.':''}</p>
 <p class="by">${stamp(data,true)}</p>
 </div>${showReasons()}</div>`
 $('backPick').onclick=()=>{saveHash(address('pick'));route()}
 $('ask').onclick=()=>share(false)
 if($('saveDate'))$('saveDate').onclick=()=>share(false)
 if($('again'))$('again').onclick=()=>{
   const tmp=new Set([...seen,...draw.mid])
   const r=p.select(...selected,tmp)[0]
   if(!r){$('reshow').innerHTML='같은 조건에서 더 추천할 영화가 없어요. <button id="unsee" class="small-action">본 영화 표시 초기화</button>'
    $('unsee').onclick=()=>{seen.clear();result(p.select(...selected)[0]);saveHash(address('show'),true)}
    return}
   seen=tmp;reserved='';result(r,false);saveHash(address(),true)
 }
 if(scroll){resultBox.focus({preventScroll:true});window.scrollTo(0,0)}
}
function share(invite){
 const panel=$('shareBox')
 $('shareHeading').textContent=invite?'두 번째 자리로 초대하기':'우리 둘의 상영 약속'
 const choices=invite?[]:draw.mid
 panel.innerHTML=`<p>${invite?`내가 고른 영화는 <b>${esc(text(selected[0]))}</b>. 링크나 QR을 받은 분이 두 번째 영화를 고르면 사이표가 나옵니다.`:'보내기 전에 시간과 영화를 정하세요. 실제 예매나 자동 발송은 없습니다.'}</p>
 ${!invite?`<div class="slot">${choices.length>1?`<label for="night">먼저 볼 영화</label><select id="night">${choices.map(k=>`<option value="${k}">${esc(text(k))}</option>`).join('')}</select>`:`<h3>${esc(text(choices[0]))}</h3>`}
 <label for="when">함께 볼 시간 · 한국 시간</label><input type="datetime-local" id="when" value="${esc(slot)}" required></div>`:''}
 <div id="qr" class="qr"></div>
 <label for="copyBox" class="sr">공유 링크</label><input id="copyBox" class="share-field" readonly>
 <div class="actions"><button id="copyBtn" class="solid">링크 복사</button>${invite?'':`<button id="download" class="outline">${ico('cal',17)}일정 파일</button>`}${navigator.share?'<button id="send" class="outline">공유</button>':''}</div><div role="status" id="shareNote"></div>
 <p class="fine">${invite?'내가 고른 첫 영화만 링크에 담깁니다. 상대방의 선택은 자동으로 회신되지 않아요.':'영화 선택과 약속 시간은 링크를 받은 사람에게 보입니다. 일정 파일은 선택한 한 편의 시작 시간만 저장합니다.'}</p>`
 const update=()=>{
  const ok=invite||($('when').validity.valid&&$('when').value.length===16)
  for(const action of ['copyBtn','download','send'])if($(action))$(action).disabled=!ok
  if(!ok){$('shareNote').textContent='유효한 날짜와 시간을 선택하세요.';$('qr').replaceChildren();$('copyBox').value='';return}
  if(!invite){slot=$('when').value; if(!reserved)saveHash(address(),true)}
  const href=invite?'#join/'+selected[0]+'/_':address()+'/'+($('night')?.value||choices[0])
  latest=chosen(href);$('copyBox').value=latest
  $('shareNote').textContent=invite?'':slotKo(slot)
  if(window.qrcode){
   const code=window.qrcode(0,'M');code.addData(latest);code.make()
   $('qr').innerHTML=code.createSvgTag(4,16,'함께 고르기 QR','사이표')
  }else $('qr').textContent='QR 대신 아래 링크를 복사해 주세요.'
 }
 if(!invite){
   $('when').oninput=update
   $('when').onchange=update
   if($('night')){$('night').value=choices.includes(reserved)?reserved:choices[0];$('night').onchange=update}
   $('download').onclick=()=>{
    update()
    if($('download').disabled)return
    const title=text($('night')?.value||choices[0])
    const ics=calendar(title,slot,latest)
    const url=URL.createObjectURL(new Blob([ics],{type:'text/calendar;charset=utf-8'}))
    const a=document.createElement('a');a.href=url;a.download='saipyo-'+slot.slice(0,10)+'.ics'
    document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),25000)
    $('shareNote').textContent='일정 앱에서 내려받은 파일을 열어 등록하세요.'
   }
 }
 $('copyBtn').onclick=async()=>{
  update();if($('copyBtn').disabled)return
  try{await navigator.clipboard.writeText(latest);$('shareNote').textContent='복사했어요. 채팅방에 붙여 넣어 주세요.'}
  catch{$('copyBox').select();$('shareNote').textContent='선택한 링크를 복사해 주세요.'}
 }
 if($('send'))$('send').onclick=async()=>{
  update();if($('send').disabled)return
  try{await navigator.share({title:'사이표',text:invite?'난 '+text(selected[0])+'! 너도 하나만 골라줘.':slotKo(slot)+'에 '+text($('night')?.value||choices[0])+' 같이 볼래?',url:latest})}
  catch(e){if(e.name!=='AbortError')$('shareNote').textContent='링크를 복사해 공유해 주세요.'}
 }
 update();$('sharing').showModal()
}
function setup(){
 $('choices').onclick=e=>{const t=e.target.closest('[data-seat]');if(t)showFilms(+t.dataset.seat)}
 $('search').oninput=redraw
 $('search').onkeydown=e=>{if(!e.isComposing&&e.key==='Enter'){const first=$('options').querySelector('[data-film]');if(first)selectFilm(first.dataset.film)}}
 $('options').onclick=e=>{
  const t=e.target.closest('[data-film]')
  if(t)selectFilm(t.dataset.film)
  if(e.target.id==='clearSearch'){$('search').value='';redraw();$('search').focus()}
 }
 $('print').onclick=()=>{
   if(!entry(selected[1])){showFilms(1);return}
   const r=p.select(...selected)[0]
   if(!r){notify('연결을 찾지 못했어요. 다른 영화를 한 편 골라 주세요.');return}
   reserved='';result(r);saveHash(address())
 }
 $('invite').onclick=()=>share(true)
 window.addEventListener('hashchange',()=>route())
}
grab()
