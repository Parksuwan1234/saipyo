import {esc,ext,ref,ico,stamp} from './common.mjs'
import {weeks,weekday,two,monthDay,serial,conversation} from './club.mjs'
const nums=['영','한','두','세','네','다섯','여섯','일곱','여덟','아홉','열']
const count=n=>nums[n]||String(n)
export const pin=(on=false)=>`<svg width="18" height="18" viewBox="0 0 24 24" fill="${on?'currentColor':'none'}" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M6.5 3h11l-2 2v5l4 4v1h-15v-1l4-4V5zM12 15v6"/></svg>`
const chevron=ico('right',16)
export const tag=(h,k,opts='')=>ext(ref('e',h.films.get(k).slug),h.name(k),opts)
export const chair=(h,k)=>'ABCDEFGH'[Math.floor(h.pos.get(k)/10)]+(h.pos.get(k)%10+1)
export const when=(d,year=false)=>(year?d.slice(0,4)+'.':'')+d.slice(5,10).replace('-','.')+' '+weekday(d)
export const qr=(href,label='이 상영표를 여는 QR')=>`<div class="pass-qr" data-qr="${esc(href)}" aria-label="${esc(label)}"></div>`
export const ticketLabel=(when,n)=>when?when.slice(5,10).replace('-','.'):'W'+two(n)
export function sourceLine(h,data,k){
 return `<p class="pc-source">${stamp(data,true)}${k?' · '+tag(h,k)+' 원문':''}</p>`
}
export function stage(h,draft,show,peek=false){
 const original=h.floor(draft)
 const w=original.count,lights=peek?w:h.N,delta=h.N-w
 return `<button type="button" class="balcony${peek?' before':''}" data-do="seats" aria-label="원안 ${w}석, 편성 후 ${h.N}석. 좌석별 연결 보기">
 <span class="project"><span class="marq">${peek?'처음 추천한 열 편':'우리 모임 영화관'}</span>
 <strong>${peek||w===lights?'':`<span>${w}</span><i>→</i>`}${lights}<small>석</small></strong>
 <span class="chair-caption">${peek?'불이 꺼진 '+delta+'석':delta?'주황색은 새로 켠 '+delta+'석':'원래부터 전석 점등'}</span></span>
 <span class="bulbs" aria-hidden="true">${h.ids.map((k,i)=>`<i class="${original.on.has(k)?'kept':'spare'}" style="--t:${(i*37)%160}ms"></i>`).join('')}</span>
 <img src="assets/projectionist.svg" width="156" height="95" alt="">
 <span class="lamp-check">좌석별 근거 ${ico('out',14)}</span></button>`
}
function filmstrip(rows,picked){
 return `<div class="pc-frames${rows.length>4?' long-reel':''}" role="group" aria-label="가능한 모임 기간과 추천작 유지 수">${rows.map((r,i)=>`<button type="button" data-span="${r.length}" aria-pressed="${r===picked}" data-focus="span-${r.length}"><strong>${r.length}<small>주</small></strong><span>${r.kept===10?'모두 유지':r.kept+'편 유지'}</span></button>`).join('')}</div>`
}
export function billList(h,result,slot,{draft=[],locked=[],showWeek=0,guest=false,marked=[]}={}){
 const ts=slot?weeks(slot,result.length):null
 return `<ol class="pc-bill">${result.map((k,i)=>{
  const old=draft[i],changed=!!old&&old!==k,append=!old&&!guest,isPinned=locked.includes(k)
  const mark=marked.includes(i+1)
  return `<li class="${changed?'cut-in':append?'encore':guest&&showWeek===i+1?'current-night':''}">
   <button class="stub" data-show="${i+1}" aria-label="${i+1}주차 ${esc(h.name(k))} 모임표와 퀴즈${mark?', 관람 도장 있음':''}"><i>${mark?'✓':two(i+1)}</i>${ts?`<time datetime="${ts[i]}">${ticketLabel(ts[i])}</time>`:''}
   <span>${changed?`<del>${esc(h.name(old))}</del>`:''}<b>${esc(h.name(k))}</b></span>
   ${isPinned?pin(true):changed||append?`<small>${changed?'교체':'추가'}</small>`:''}</button>
   ${tag(h,k,'companion').replace('>'+esc(h.name(k))+'</a>',` aria-label="${esc(h.name(k))} GenRank 원문 열기">원문 ${ico('out',12)}</a>`)}</li>`
 }).join('')}</ol>`
}
export function resultSheet(c,s,o){
 const {h}=c,{picked,index,choice}=o
 const n=picked.length,kept=picked.kept
 const at=s.slot
 return `<section class="pc-paper" id="bill" aria-label="완성한 영화 모임 상영표">
 <div class="pc-paperhead"><div><span class="pc-mono">SAIPYO　/　NO. ${two(n)}</span><h2>우리 모임 상영표</h2></div>
 <button class="pc-round" data-do="pick" aria-label="상영표의 원래 추천작 열 편 편집">열 편<br>편집</button></div>
 <div class="pc-date"><button data-do="date">${ico('cal',16)} ${at?when(at,true)+' · '+at.slice(11)+' 시작':'첫 모임 날짜 선택'} ${chevron}</button>
 <button data-do="proof">유지 ${kept} · 교체 ${10-kept} · 추가 ${n-10}</button></div>
 ${billList(h,choice.result,at,{draft:s.draft,locked:s.locked})}
 <div class="pc-switch">${picked.choices.length>1?`<span>남길 작품 조합 <b>${index+1}/${picked.choices.length}</b></span>
 <button data-do="variant">다른 조합 ${ico('reset',15)}</button>`:'<span>남길 작품 조합 1가지 · 추가작은 대표안</span>'}</div>
 <div class="pc-rip"></div>
 <div class="pc-actions"><button class="pc-fill" data-do="share">${ico('share',17)} 모임표 보내기</button><button class="pc-outline" data-do="date">${ico('cal',17)} 달력에 담기</button></div>
 <div class="pc-links"><button data-do="open">주차별 퀴즈 열기</button><button data-do="print">종이 입장권 인쇄</button></div>
 <button class="plan-keep" data-do="save">${ico('cal',16)} 내 상영표 보관 · 매주 입장권 이어 보기</button>
 <div class="bill-sources">${stamp(c.data,true)} · 제목 옆 원문은 각 영화의 자료예요.</div>
 </section>`
}
export function mainStage(c,s,o){
 const {h,data,slate}=c,{options,picked,choice}=o
 const base=serial(s.draft)===serial(slate)&&!s.locked.length&&!s.ban
 const n=picked.length,drops=10-picked.kept
 const min=options[0],max=options.at(-1)
 const title=drops>=5?(picked.kept?`${n}주로 잡으면<br><em>${count(picked.kept)} 편</em>을 남겨요.`:`${n}주로 잡으면<br><em>열 편</em>이 바뀌어요.`):drops?`${n}주로 잡으면<br><em>${count(drops)} 편</em>만 바꿔요.`:
   n===10?'단 한 편도 안 빼고<br><em>열 주</em>면 돼요.':`<em>${n}주</em>면 열 편을<br>다 지킬 수 있어요.`
 const original=h.floor(s.draft)
 const corner=s.ban?`상영 제외 · ${tag(h,s.ban)}`:s.locked.length?s.locked.length+'편 고정 중':base?'언급 상위 열 편 예시':'우리 추천작 열 편'
 const note=options.length===1?`선택한 조건에서 ${n}주가 가장 짧아요.`:
   picked===max?(picked.kept===10?'추천작 열 편을 전부 남겼어요.':'뺀 작품을 제외한 추천작을 최대로 남겼어요.'):
   max.kept===10?`${max.length}주로 늘리면 열 편을 다 남길 수 있어요.`:`${max.length}주로 늘리면 ${max.kept}편을 남길 수 있어요.`
 return `<div class="pc-spread"><section class="pc-left" id="plan" aria-label="영화 모임 편성">
 <div class="pc-slug"><i></i>영화 모임 편성실<span></span>주 1회</div>
 <h1 tabindex="-1">${title}</h1>
 <p class="pc-lede">열 명의 추천작으로 매주 한 편씩 볼 상영표를 짜세요. ${ext(ref('c',data.category),'GenRank.com 영화 80편')}을 한 자리씩, 같은 AI 답변에 나온 영화까지 켜요.</p>
 <div class="pc-control"><div class="pc-controltop"><b>몇 주 동안 만날까요?</b><button data-do="proof">왜 최소 ${min.length}주? ${ico('out',14)}</button></div>
 ${filmstrip(options,picked)}<div class="pc-nudge" role="status">${note}</div></div>
 <div class="pc-original"><div class="pc-who"><span>${corner}</span><button data-do="pick">우리 열 편 고르기 ${chevron}</button></div>
 ${stage(h,s.draft,choice.result,s.peek)}
 <div class="pc-fade"><button data-do="before" aria-pressed="${s.peek}">${s.peek?'편성한 80석 켜기':'원안 '+original.count+'석 보기'}</button><button data-do="ban">${s.ban?'제외 영화 변경':'한 편 제외하기'}</button></div></div>
 <div class="source-control">${sourceLine(h,data)}<button data-do="trace">자료 상태·복구 ${chevron}</button></div>
 <p class="pc-jump"><a href="#bill">상영표 ${n}편 보기 ${ico('down',17)}</a><button data-do="share">모임표 보내기 ${ico('share',16)}</button></p>
 </section>${resultSheet(c,s,o)}</div>`
}
export function study(c,star){
 const {data,h}=c
 const link=h.ids.find(k=>k!==star&&h.near.get(k).size===2&&h.near.get(k).has(star)),e=h.link(star,link)
 const why=data.prompts.find(p=>p.slug===e.example?.slug)
 return `<section class="pc-stories" id="evidence" aria-label="편성의 근거">
 <article><div class="pc-slug"><i></i>영사실 노트 <span></span>01</div><h2>한 편씩 빼 봤더니,<br>딱 한 번 11주가 됐어요.</h2>
 <p>${tag(h,star)}을 상영할 수 없으면 <strong>10주</strong> 만석이 불가능합니다. 80편을 한 편씩 제외해 본 결과, 이 영화만 그랬어요. 나머지 79번은 열 주로 가능했습니다.</p>
 <p>가령 ${tag(h,link)}의 자리를 켤 수 있는 건 자기 자신과 ${tag(h,star)}뿐입니다. 두 편이 같은 답변에 나온 횟수는 네 주 동안 <b>${e.n}회</b>예요.</p>
 ${why?`<p class="pc-source">마지막 주 질문 · ${ext(ref('q',why.slug),why.text)} · ${e.example.count}회</p>`:''}
 <div class="pc-studyacts"><button class="pc-outline" data-do="experiment">노팅힐 빼고 편성해 보기</button><a href="projection/">계산과 검산 ${chevron}</a></div>
 <button class="pc-text pc-test" data-do="stress">딱 한 번 만난 연결을 빼면? ${chevron}</button>
 <p class="pc-source">${stamp(data)} · 이 80편에서 고정작 없이 비교한 결과입니다. 거래·관객·선호도 통계와는 무관합니다.</p></article>
 <aside><div class="pc-slug"><i></i>다음 모임에서</div><h2>상영표가 퀴즈가<br>되는 순간.</h2>
 <p>이번 주 입장권을 넘기면 오늘 영화와 한 답변에 나온 작품을 맞히는 퀴즈가 열려요. 시청을 마치고 각자의 답을 비교해 보세요.</p>
 <button class="pc-fill" data-show="1">첫 주 퀴즈 열기 ${chevron}</button>
 <a href="play.html#today">혼자 풀 땐 매일 다른 한 편 ${chevron}</a></aside></section>`
}
export function dataRow(c,k,b,reverse=false){
 const {h,prompts}=c
 if(k===b)return `<li>${tag(h,k)}<strong>직접 상영</strong></li>`
 const edge=h.link(k,b)
 if(!edge)return ''
 const q=prompts.get(edge.example?.slug)
 return `<li>${tag(h,reverse?k:b)}<strong>${ext(ref('e',h.films.get(reverse?k:b).slug),'같이 '+edge.n+'회 ↗')}</strong>${q?`<p>${c.data.week.slice(5).replace('-','.')} 시작 주 · ${ext(ref('q',q.slug),q.text)} (${edge.example.count}회)</p>`:''}</li>`
}
export function showPanel(c,order,i,mark,picked=null){
 const {h,data}=c,{result,slot}=order,k=result[i],date=weeks(slot,result.length)[i]
 const a=conversation(h,result,i),won=a&&a.answer===picked
 const action=mark?'도장 지우기':'관람 도장 찍기'
 return `<section class="admit" id="playCard">
 <div class="pc-tops"><b>ADMIT ONE · ${two(i+1)} / ${two(result.length)}</b><span>${monthDay(date)} (${weekday(date)}) ${date.slice(11)}</span></div>
 <h2>${tag(h,k)}</h2><p class="pc-source">한국 시각 · ${ext(ref('e',h.films.get(k).slug),'이 영화의 GenRank 원문 ↗')}</p>
 <div class="pc-rip"></div>
 ${a?`<h3>같은 AI 답변에 이 영화와 함께 나온 한 편은?</h3>
 <div class="after-options">${a.options.map((choice,j)=>`<button data-answer="${choice}" aria-pressed="${choice===picked}" ${won?'disabled':''}><i>${'ABC'[j]}</i>${esc(h.name(choice))}</button>`).join('')}</div>
 <div class="after-msg" role="status">${!picked?'세 보기 중 한 편만 함께 언급됐습니다.':!won?'〈'+esc(h.name(picked))+'〉 선택. 두 영화가 함께 나온 기록은 없어요. 다시 골라 보세요.':
 `<b>맞았어요!</b> 네 주 동안 같은 답변에 ${a.pair.n}번 등장했어요.<ul class="data-list">${dataRow(c,k,a.answer)}</ul><p>이 두 편을 함께 소개한다면, 어떤 장면부터 얘기하고 싶나요?</p>`}</div>`:''}
 ${sourceLine(h,data)}
 ${mark?`<p class="stamp-note">관람 도장을 찍었어요. ${i+1<result.length?when(weeks(slot,result.length)[i+1])+'에 '+tag(h,result[i+1])+' 입장권으로 이어집니다.':'이 상영표의 마지막 주입니다.'}</p>`:''}
 <div class="pc-actions"><button data-do="mark"  class="pc-outline" aria-pressed="${mark}">${action}</button>
 <button class="pc-fill" data-do="next">${i===result.length-1?'첫 주로 돌아가기':'다음 주 입장권'} ${chevron}</button></div>
 <div class="pc-links"><button data-do="shareNight">이 입장권 보내기</button><button data-do="return">상영표 보기</button></div>
 </section>`
}
