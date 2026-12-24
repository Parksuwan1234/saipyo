const fail=document.getElementById('fetchStatus')
setTimeout(()=>{if(!fail.dataset.booted){
 fail.hidden=false
 fail.textContent='화면을 여는 데 시간이 걸리고 있어요. 영화 목록은 위 메뉴에서 바로 볼 수 있습니다.'
}},2400)
