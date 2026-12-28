import {esc,ext,ref} from './common.mjs'
import {inOrder,nightsHash,nightsCensus,requiredTitle} from './two-nights.mjs'
import {watchLinks} from './question-view.mjs'
const name=(b,k)=>b.films.get(k).title
const title=(b,k)=>esc(name(b,k))
const film=(b,k)=>ext(ref('e',b.films.get(k).slug),name(b,k))
const n=k=>k.toLocaleString('ko-KR')
const windowSource=b=>ext(ref('c',b.edition.category),'GenRank.com 원문')+' · '+b.edition.from+'부터 4주 ('+b.edition.week+' 주 포함)'
const button=(key,label,extra='')=>'<button type="button" data-nights="'+key+'" '+extra+'>'+label+'</button>'
function strip(b,row) {
 const [x,y]=inOrder(row)
 return '<div class="tw-strip">'+[x,y].map((k,i)=>'<span><small>'+(i?'두 번째 밤':'첫 번째 밤')+'</small><b>'+film(b,k)+'</b></span>').join('<i aria-hidden="true">↝</i>')+'</div>'
}
// Only shown in the unfiltered four-week empty state.
export function doubleFace(b,rows,total) {
 const r=rows[0]
 const label=rows.length===total?(rows.length===1?'이 두 편으로만 이어져요':n(total)+'가지 중 첫 번째'):'본 영화를 빼고 '+rows.length+'가지'
 return '<section class="two-result"><p>한 편은 안 겹쳐도 <b>두 편이면 이어져요.</b></p>'+
  strip(b,r)+'<small>'+label+' · '+windowSource(b)+'</small></section>'
}
function nightsLead(b,c) {
 if(!c.example)return ''
 const r=c.focus?.r||c.example
 const line=c.focus?n(c.focus.count)+'가지 모두에 나오는 한 편은?':'겹치는 한 편이 없을 때'
 return '<a href="'+nightsHash(b,r)+'" class="two-tease" aria-haspopup="dialog"><span><b>'+line+'</b> '+title(b,r.a)+' × '+title(b,r.b)+'</span><strong>두 밤 보기 ↗</strong></a>'
}
function nightsStory(b,c) {
 if(!c.example)return ''
 const r=c.focus?.r||c.example
 const titleLine=c.focus?n(c.focus.count)+'가지나 있는데,<br>한 편을 빼면 끝.':'한 편이 안 나오면,<br>두 밤으로.'
 const line=c.focus?
  '한 사람은 '+film(b,r.a)+', 다른 사람은 '+film(b,r.b)+'. 공통 후보는 없지만 두 편씩 잇는 길은 '+n(c.focus.count)+'가지예요. 매번 등장하는 영화는 '+film(b,c.focus.must)+'입니다. 아래 표에서 직접 빼 보세요.':
  film(b,r.a)+' × '+film(b,r.b)+'. 첫날은 '+film(b,r.x)+', 다음엔 '+film(b,r.y)+'. 한 편으로 안 이어질 때 두 편으로 만나요.'
 const plot='<svg viewBox="0 0 320 10" preserveAspectRatio="none" aria-hidden="true">'+
  [[0,c.unique,'#a4371b'],[c.unique,c.both-c.unique,'#286457'],[c.both,c.other,'#c8c0a9']].map(([x,w,color])=>
   '<rect x="'+320*x/c.blank+'" width="'+320*w/c.blank+'" height="10" fill="'+color+'"/>').join('')+'</svg>'
 return `<section class="two-study" aria-labelledby="two-title"><div class="two-tale">
 <small>${windowSource(b)}</small>
 <h2 id="two-title">${titleLine}</h2><p>${line}</p>
 <a class="two-open" href="${nightsHash(b,r)}" aria-haspopup="dialog">두 밤 상영표 열기 <span>↗</span></a></div>
 <div class="two-figure"><p>공통 후보가 없는 ${n(c.blank)}쌍 중</p><p><strong>${n(c.both)}쌍</strong>은 두 편으로 이어졌어요.</p>
 ${plot}<dl><div><dt>두 편으로 잇는 길이 하나</dt><dd>${n(c.unique)}쌍</dd></div>
 <div><dt>길이 둘 이상</dt><dd>${n(c.both-c.unique)}쌍</dd></div>
 <div><dt>두 편으로도 이어지지 않음</dt><dd>${n(c.other)}쌍</dd></div></dl>
 ${c.focus?`<p class="tw-insight">길이 여러 개인 ${n(c.both-c.unique)}쌍 중 <strong>${n(c.forced)}쌍</strong>에 꼭 필요한 한 편이 있었어요. 그중 ${n(c.focus.hits)}쌍에서 공통으로 등장한 작품은 ${film(b,c.focus.must)}입니다.</p>`:''}
 <details><summary>어떻게 셌나요?</summary><p>${b.ids.length}편에서 두 편을 고르는 ${n(c.pairs)}쌍 중 양쪽과 각각 함께 언급된 다른 한 편이 없는 쌍만 봤어요. 두 선택 사이에 다른 작품 두 편을 놓고 이웃한 두 편씩 세 번 모두 연결되는지 확인했어요.</p>
 <p>개인별 ‘봤어요’는 적용하지 않았어요. 한 쌍에 길이 여러 개여도 한 번만 셌어요. AI 답변에서 두 작품이 함께 등장했다는 뜻이며, 실제 관객의 선호나 관람 여부는 알 수 없어요.</p></details></div></section>`
}
export function nightsExample(b) {
 const census=nightsCensus(b)
 return {lead:nightsLead(b,census),story:nightsStory(b,census)}
}
function evidence(b,r){
 const path=[r.a,r.x,r.y,r.b]
 return '<details class="tw-evidence"><summary>세 연결의 근거와 원문</summary><p>'+windowSource(b)+'</p><ol>'+
 path.slice(1).map((k,i)=>{
  const prev=path[i],week=b.week.link(prev,k)
  return '<li><b>'+film(b,prev)+' × '+film(b,k)+'</b> · 4주 '+b.all.link(prev,k).n+'회'+
   (week?'<p>'+b.edition.week+' 시작 1주 · '+week.questions.map(([q,m])=>ext(ref('q',q),b.prompts.get(q)+' '+m+'회 ↗')).join(' · ')+'</p>':'<p>마지막 주에 일치하는 질문은 없어요.</p>')+'</li>'
 }).join('')+'</ol><p>이웃한 두 작품씩 따로 센 수예요. 네 편을 한꺼번에 추천한 횟수나 흥행 순위가 아니에요. 마지막 한 주의 질문별 사례는 4주에 포함돼요.</p>'+
 '<p>한 번뿐인 연결이 없는 길을 먼저 봐요. 각 연결 점수는 동시 언급 수를 두 작품의 언급 수 합에서 동시 언급 수를 빼고 3을 더한 값으로 나눠요. 가장 약한 연결이 강한 길, 평균이 높은 길, 작품 번호 순으로 보여 줘요. 누가 먼저 고르든 같은 두 편이에요.</p></details>'
}
export function nightsView(box,{row,rows,index,slots,viewing,fromLink,local,saved,canShare,skips=[]}) {
 const order=inOrder(row)
 const anchor=requiredTitle(rows)
 const canDrop=!viewing&&fromLink!=='saved'
 const tickets=order.map((k,i)=>{
  const owner=k===row.x?'A':'B',pick=k===row.x?row.a:row.b
  return `<article class="tw-seat ${viewing&&i===1?'tw-focus':''}"><div class="tw-stub"><b>0${i+1}</b><span>${i?'둘째 밤':'첫날'}</span></div>
  <div class="tw-movie"><div class="tw-choice"><div><small>${owner}의 선택 · ${film(box,pick)}</small><h3>${film(box,k)}</h3></div>${canDrop?button('drop','빼기','data-key="'+k+'" aria-label="'+title(box,k)+' 빼기"'):''}</div>${watchLinks(name(box,k))}</div></article>`
 }).join('')
 const count=rows.length===1?'한 가지 조합':(index+1)+' / '+rows.length+'가지'
 const note=viewing?'이 기기에 남겨 둔 상영표':(fromLink==='example'?'예시 · ':fromLink?'공유용 표 · ':'')+count
 return `<section class="tw-book">
 <div class="tw-sub"><p>${note}</p>${viewing?'':button('flip','순서 바꾸기 ↕','id="tw-flip"')}</div>
 ${skips.length&&!viewing?'<div class="tw-redo"><span>지금 뺀 영화 '+skips.length+'편</span>'+button('reset','모두 다시 넣기')+'</div>':''}
 <div class="tw-pass">${tickets}</div>
 ${anchor&&!viewing?'<p class="tw-needle"><b>'+n(rows.length)+'가지 모두 '+film(box,anchor)+'</b><span>이 한 편을 빼면 어떻게 될까요?</span></p>':''}
 <p class="tw-credit">${windowSource(box)}<br>두 편이 4주간 <b>${box.all.link(row.x,row.y).n}회</b> 함께 나왔어요. 시청처와 상영 시간은 검색 결과에서 확인하세요.</p>
 <div class="tw-bar">${button('copy',local?'이 기기용 링크 복사':'둘이 볼 표 복사')}${canShare?button('share','공유'):''}${rows.length>1&&!viewing?button('other','다른 조합 →','id="tw-next"'):''}</div>
 <p class="tw-tip">${fromLink&&!viewing?'본 영화도 포함한 표예요. ':''}링크에는 영화 네 편과 순서, 집계 주만 들어가요.</p>
 <p id="tw-message" role="status"></p><input type="text" id="tw-url" aria-label="두 밤 상영표 주소" readonly hidden>
 ${viewing?'<p class="tw-note">다음에 볼 영화 · '+title(box,order[1])+'</p>'+button('forget','이어 보기 표시 지우기','class="tw-bookmark"'):button('keep','다음에 볼 〈'+title(box,order[1])+'〉 남겨 두기','class="tw-bookmark"')}
 <p class="tw-tip">${viewing?'이 기기에만 표시해요. 영화를 본 기록에는 넣지 않아요.':saved?'이전 표 대신 이 표를 기억해요. 본 영화 목록은 그대로예요.':'이 기기에서 다음에 볼 한 편을 기억해요.'}</p>
 <details class="tw-planner"><summary>두 날짜를 한 번에 달력에 넣기</summary>
 <p>한국 시각 기준입니다. 약속은 달력 파일에만 넣어요. 자동 예약이나 전송은 없어요.</p>
 ${order.map((k,i)=>'<label>'+title(box,k)+'<input type="datetime-local" id="tw-'+i+'" value="'+esc(slots[i])+'" min="'+esc(slots[2])+'T00:00" max="2099-12-31T23:59" required></label>').join('')}
 ${button('dates','달력 파일 받기 · 일정 2개')}<p role="status" id="tw-days"></p></details>
 ${evidence(box,row)}
 </section>`
}

export function noNights(box,rows,k) {
 const rest=rows.map(r=>r.x===k?r.y:r.x)
 const owner=rows[0]
 const effect=rows.length===1?'지금 남은 조합이 하나였어요.':'남은 '+n(rows.length)+'가지 길이 모두 이 영화를 지나요.'
 return `<section class="tw-book tw-stopped">
 <p>${film(box,owner.a)} × ${film(box,owner.b)}</p>
 <div class="tw-half"><p>뺀 영화 · ${film(box,k)}</p><b>${n(rows.length)}가지 <i>→</i> 0가지</b></div>
 <p role="status">${effect} 이 한 편을 빼면 두 밤으로 이어 볼 수 없어요.</p>
 ${button('undo','〈'+title(box,k)+'〉 다시 넣기','id="tw-undo" class="tw-bookmark"')}
 <p class="tw-tip">이 표에서만 잠깐 뺐어요. 본 영화 목록과 공유한 표는 그대로예요.</p>
 <h3>함께 빠진 조합 ${n(rows.length)}가지</h3>
 <p class="tw-credit">${windowSource(box)}</p>
 <ul>${rest.map(k2=>'<li>'+film(box,k2)+' <span>×</span> '+film(box,k)+'</li>').join('')}</ul>
 </section>`
}
