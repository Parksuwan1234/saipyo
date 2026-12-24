// Keep every previously issued QR, invite and daily-game URL usable.
// Only route known fragments, to our own static sibling.
;(function(){
 const isPlay=/^#(?:lights|today|night|relay|pick|join|quiz|show\/f\d\d)(?:\/|$)/
 function oldAddress(){
   if(isPlay.test(location.hash)){
     const u=new URL('play.html',location.href)
     u.hash=location.hash
     location.replace(u)
   }
 }
 window.addEventListener('hashchange',oldAddress)
 oldAddress()
 window.addEventListener('DOMContentLoaded',()=>{
  function notice(text,slow=false){
   const root=document.getElementById('pcStatus')
   if(!root||root.dataset.live)return
   root.replaceChildren(document.createTextNode(text+' '))
   const reload=document.createElement('button')
   reload.textContent='다시 불러오기'
   reload.onclick=()=>location.reload()
   const list=document.createElement('a')
   list.href='program/';list.textContent='저장된 영화 목록'
   root.append(reload,' · ',list)
   root.hidden=false
   if(!slow){
    document.getElementById('front').setAttribute('aria-busy','false')
    document.querySelector('[data-do="health"]').textContent='자료 연결 실패 · 다시 불러오기'
   }
  }
  setTimeout(()=>notice('편성실을 열고 있어요. 먼저 예시 상영표를 읽어 보세요.',true),1600)
  setTimeout(()=>notice('편성 도구를 열 수 없습니다. 아래 표는 저장된 예시입니다.'),11500)
 })
})()
