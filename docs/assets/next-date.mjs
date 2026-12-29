import {pickUrl,sharedState} from './two-windows.mjs'
import {esc,ref,ext} from './common.mjs'

// Two people keep their two choices. Use ONLY real common neighbours.
// Within the full four-week collection, ask which third title often (or
// rarely) shared an answer with the film they're leaving the cinema for.
// Preserve the regular ranking on ties. "Zero" is no edge in this window.
export function nextDate(box,{a,b,k,off=[]}){
 if(a===b||!box.films.has(a)||!box.films.has(b)||!box.films.has(k))return null
 const {long,visibleLong}=box.resolve(a,b,off)
 if(!long.some(x=>x.k===k))return null
 const candidates=visibleLong.filter(x=>x.k!==k).map(x=>({...x,n:box.all.link(k,x.k)?.n||0}))
 if(!candidates.length)return null
 let high=candidates[0],low=high
 for(const x of candidates){
  if(x.n>high.n)high=x
  if(x.n<low.n)low=x
 }
 const equal=high.n===low.n
 const picks=equal?candidates.slice(0,2):[high,low]
 return {a,b,k,count:candidates.length,equal,picks}
}

export const keepsakeKey='saipyo-next-date-v1'
// Store just the next pick. No vote, earlier result, date, contact or token.
export function decodeKeepsake(box,value,off=[]){
 const s=sharedState(box,value)
 return s&&s.range===4&&s.k&&!off.includes(s.k)?s:null
}
export function keepNext(box,plan,key,off,store){
 if(!plan||!plan.picks.some(r=>r.k===key)||off.includes(key))return null
 const value=pickUrl(box,plan.a,plan.b,4,key)
 try{store(value);return {value,saved:true}}catch{return {value,saved:false}}
}
const name=(box,k)=>esc(box.films.get(k).title)
const film=(box,k)=>ext(ref('e',box.films.get(k).slug),box.films.get(k).title)
export function keepLine(box,saved,inMemory=false){
 if(!saved)return ''
 return `<div class="kept-line">
 <button type="button" data-act="reopen" aria-label="다음 영화 ${name(box,saved.k)} 입장권 열기"><small>${inMemory?'이 창에 남긴 영화':'다음에 같이 볼 영화'}</small>
 <b>${name(box,saved.k)}</b><strong>입장권 열기 →</strong></button>
 <button type="button" data-act="forget" aria-label="다음 영화 보관 취소">지우기</button></div>`
}

export function encoreButton(box,p){
 if(!p)return ''
 return `<button type="button" class="next-pair" data-act="preview" aria-haspopup="dialog">
 <span><b>〈${name(box,p.k)}〉 다음엔?</b><small>두 사람의 선택은 그대로</small></span>
 <strong>다음 영화 고르기 →</strong></button>`
}
export function nextView(box,p,wasSeen,kept){
 const {a,b,k,picks,count,equal}=p
 const intro=wasSeen?'본 영화에 담았어요. ':''
 const note=count===1?'남은 영화가 이 한 편이에요.':equal?'모두 같은 횟수예요. 기존 순서의 두 편을 보여드려요.':'함께 나온 횟수가 가장 많은 쪽과 가장 적은 쪽이에요. 동률이면 후보 목록에서 먼저 나온 영화를 보여드려요.'
 const label=i=>count===1?'남은 한 편':equal?'후보 '+(i+1):i===0?'자주 함께 나온 쪽':picks[i].n===0?'함께 나온 기록이 없는 쪽':'덜 함께 나온 쪽'
 const rows=picks.map((x,i)=>`<li>
 <div class="np-gauge"><span>${label(i)}</span><b>${x.n}회</b></div>
 <h3>${film(box,x.k)}</h3>
 <div class="np-measure" aria-hidden="true"><span style="width:${Math.round(x.n*100/Math.max(1,picks[0].n))}%"></span></div>
 <p class="np-links">A와 ${x.l}회 · B와 ${x.r}회 함께 등장</p>
 <button type="button" data-act="pin" data-key="${x.k}" aria-label="${name(box,x.k)} 다음 영화로 남기기">${kept?.k===x.k&&kept.a===a&&kept.b===b?'이 영화 유지하기':'이 영화 남기기'} <span>→</span></button></li>`).join('')
 return `<div class="encore"><p class="np-begin">${intro}둘이 고른 두 편에 모두 연결된 영화가 <strong>${count}편</strong> 남았어요.</p>
 <p class="np-pair"><b>A</b> ${film(box,a)}　<b>B</b> ${film(box,b)}</p>
 <section><h3>〈${film(box,k)}〉와 같은 AI 답변에 몇 번 나왔을까?</h3>
 <ul>${rows}</ul><p>${note}</p></section>
 <p class="np-save">${kept?'선택하면 남겨 둔 〈'+name(box,kept.k)+'〉 한 편을 교체해요.':'한 편을 남기면 다음에 첫 화면에서 바로 입장권을 열 수 있어요.'} 이 브라우저에만 저장돼요.</p>
 <p class="np-foot">${ext(ref('c',box.edition.category),'GenRank.com')} · ${esc(box.edition.from)}~${esc(box.edition.week)} 시작 4주. 각 두 편이 함께 언급된 횟수예요. 0회는 이 기간의 집계에 두 편이 함께 나온 기록이 없다는 뜻이에요. 취향이나 실제 관람은 알 수 없어요.</p>
 </div>`
}
