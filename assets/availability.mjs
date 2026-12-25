import {esc} from './common.mjs'
import {loadEdition,statusMessages} from './loader.mjs'

export function issueLine(kind,demo=false){
 const arrival=kind==='slow',retry=arrival?'':`<button ${demo?'data-demo="ok"':'data-reload'}>다시 불러오기</button> · `
 return `<b>${esc(statusMessages[kind])}</b> ${retry}<a href="program/">저장된 영화 목록</a>${arrival?'':'<p>'+(demo?'복구 연습 중입니다. 실제 상영표는 그대로예요.':'아래는 저장된 예시입니다. 자료를 확인한 뒤 상영표를 만들 수 있어요.')+'</p>'}`
}
export function traceHTML(){
 return `<section class="try-issue"><h3>자료를 못 읽는 날에는?</h3>
 <p>영화관에서 연결을 잃었을 때도 저장된 목록으로 갈 수 있어요. 아래는 실제 편성을 바꾸지 않는 연습입니다.</p>
 <div class="try-chips"><button data-demo="empty">빈 목록</button><button data-demo="slow">느린 응답</button><button data-demo="error">연결 오류</button></div>
 <div id="noticeDemo" role="status">위에서 상황을 고르면 안내와 복구 방법을 볼 수 있어요.</div>
 <p class="pc-source">동일한 자료 판독기에 빈 응답, 2.6초 지연, 일시적인 전송 실패를 넣습니다. GenRank.com을 직접 호출하지 않습니다.</p></section>`
}
// Isolate the demo's request, timers and DOM. Any pending result belongs
// only to this run; it can never replace the real club data or selections.
export function previewService(data){
 let round=0
 return async function run(kind){
  if(!['ok','slow','empty','error'].includes(kind))return
  const target=document.getElementById('noticeDemo')
  if(!target)return
  const attempt=++round
  const valid=()=>round===attempt&&target.isConnected
  const scope=target.closest('section')
  for(const t of scope.querySelectorAll('.try-chips button'))t.setAttribute('aria-pressed',String(t.dataset.demo===kind))
  target.innerHTML='<b>연습 · 자료를 확인하고 있습니다.</b>'
  const fetcher=async()=>{
   if(kind==='slow')await new Promise(resolve=>setTimeout(resolve,2600))
   if(kind==='error')return {ok:false,status:503}
   return {ok:true,json:async()=>kind==='empty'?{...data,films:[]}:data}
  }
  await loadEdition({issue:data.week,fetcher,ready:()=>{},notice:k=>{
   if(!valid())return
   if(k==='ready')target.innerHTML=`<b>연습 · ${kind==='slow'?'늦게 도착했어요. ':''}영화 ${data.films.length}편을 다시 읽었습니다.</b><p>상영표와 도장은 그대로예요.</p>`
   else target.innerHTML='<small>연습 화면</small>'+issueLine(k,true)
  }})
 }
}
