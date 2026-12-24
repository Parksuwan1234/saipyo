import {pairId} from './pair.mjs'
import {esc,ext,ref,ico,stamp} from './common.mjs'
import {evidence} from './cinema.mjs'

export const koreanDay=(t=Date.now())=>new Date(t+9*3600000).toISOString().slice(0,10)
export function daily(h,t=Date.now()){
 const seats=h.show(1).seats
 if(!seats.length)return
 const day=Math.floor((t+9*3600000)/86400000)
 // Interleave different films across evenings, without replacement.
 // Walk the sorted blocks with a step co-prime to the number of seats.
 // A step wider than the largest block avoids adjacent repeats in this edition.
 const n=seats.length
 const gcd=(a,b)=>b?gcd(b,a%b):a
 let step=Math.max(1,Math.floor(n*.382))
 while(gcd(n,step)!==1)step++
 return seats[((day*step)%n+n)%n]
}
export function riddle(h,p,a,b){
 const row=h.show(1).byId.get(pairId(a,b))
 if(!row)return
 const {k}=row
 ;({a,b}=row)
 const pool=[...p.movies.keys()].filter(f=>f!==k&&f!==a&&f!==b)
 const near=(a,b)=>pool.filter(f=>p.link(f,a)&&!p.link(f,b)).sort((u,v)=>p.link(a,v).n-p.link(a,u).n||u.localeCompare(v))[0]
 const choices=[...new Set([k,near(a,b),near(b,a)].filter(Boolean))]
 for(const f of pool)if(choices.length<3&&!choices.includes(f))choices.push(f)
 // Stable order across both devices, with the correct answer in varying positions.
 let seed=Array.from(row.id).reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,31)
 for(let i=choices.length-1;i>0;i--){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   const j=seed%(i+1)
   ;[choices[i],choices[j]]=[choices[j],choices[i]]
 }
 return {a,b,k,choices}
}
export const puzzleId=(r,week)=>'#quiz/'+r.a+'/'+r.b+'/'+week
export function game(data,p,h,row,tries=[],hint=false,remembered=null){
 const {a,b,k,choices}=row, m=f=>p.movies.get(f)
 const label=f=>esc(m(f).title),src=f=>ext(ref('e',m(f).slug),m(f).title+' ↗')
 const solved=tries.includes(k)
 const isToday=daily(h)?.id===pairId(a,b)
 const x=f=>p.link(a,f)?.n??0,y=f=>p.link(b,f)?.n??0
 const fail=tries.at(-1)
 const proof=`${evidence(data,p,a,k)}${evidence(data,p,b,k)}`
 return `<div class="minihead"><button class="reissue" data-quit>${ico('left')} 극장으로</button>
 <span class="serial">BLANK &nbsp; / &nbsp; ${isToday?koreanDay():'두 사람의 문제'}</span></div>
 <div class="game-wrap"><div class="intro"><div class="eyebrow"><i></i> ${isToday?'오늘의 빈칸':'도착한 빈칸 초대장'}</div>
 <h1>${solved?'맞혔어요.<br><em>'+label(k)+'</em>':'두 영화 사이,<br><em>어느 한 편?</em>'}</h1>
 <p>${solved?`${tries.length===1?'단번에':'총 '+tries.length+'번 만에'} 빈칸을 채웠어요. 이제 함께 볼 시간을 정해 보세요.`:`두 편은 네 주 동안 한 답변에 같이 나온 적이 없어요. ${data.films.length}편 중 양쪽 영화와 각각 같은 AI 답변에 나온 <b>단 한 편</b>을 찾으세요.`}</p>
 <img src="assets/duet.svg" width="640" height="438" alt="답을 기다리는 고양이와 토끼"></div>
 <div class="playbill">
 <div class="stub-h"><span>사이표 &nbsp; / &nbsp; 빈칸 상영회</span><span class="serial">${a.slice(1)} · ? · ${b.slice(1)}</span></div>
 <div class="ticket-game"><div class="game-titles"><span>${src(a)}</span><b>${solved?label(k):'?'}</b><span>${src(b)}</span></div>
 ${solved?`<div class="game-proof"><h2>다시 켜진 한 자리</h2><p>영화 쌍은 4주 합계, 질문은 ${data.week.slice(5).replace('-','.')} 시작 한 주입니다.</p>${proof}
 <p>같은 답변에 나온 기록은 시청자 평점이나 실제 장르와 다를 수 있어요.</p></div>
 <div class="game-acts"><button data-plan class="solid">${ico('cal',18)} 이 영화로 시간 잡기</button><button class="outline" data-game-save>표 저장</button></div>`:
 `<div class="quiz-options">${choices.map((f,i)=>`<button data-guess="${f}" ${tries.includes(f)?'disabled':''}><span>${String.fromCharCode(65+i)}</span> ${label(f)}${tries.includes(f)?'<small>한쪽 이상 0회</small>':''}</button>`).join('')}</div>
 <div class="quiz-result" role="status">${fail?`${src(fail)} · 왼쪽 ${x(fail)}회, 오른쪽 ${y(fail)}회. 양쪽 모두 한 번 이상이어야 해요.`:hint?`중간 영화는 왼쪽과 ${x(k)}회, 오른쪽과 ${y(k)}회 함께 나왔어요.`:'한쪽과만 많이 나온 영화에 주의하세요.'}</div>
 ${!hint&&!fail?'<button class="small-action" data-hint>횟수 힌트 보기</button>':''}`}
 <div class="game-small"><button class="small-action" data-game-send>${ico('share',15)} 정답 숨기고 보내기</button><button class="small-action" data-game-next>다음 문제 ${ico('right',15)}</button></div>
 <p class="by">${stamp(data)} · 같은 AI 답변에 작품이 함께 나온 횟수입니다.</p>
 <p class="fine">${remembered?`오늘의 빈칸 기록은 ${remembered.attempts}번 만에 성공. `:''}매일 자정(한국 시간)에 오늘의 문제가 바뀌어요.</p>
 </div></div></div>`
}
