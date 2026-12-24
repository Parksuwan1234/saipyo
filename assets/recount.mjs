import {enumerate,house} from './house.mjs'

const element=k=>document.getElementById(k)
const probe=element('probe'),measured=element('measured'),result=element('calcMessage')
const saved=JSON.parse(element('counts').textContent)
const duo=JSON.parse(element('pairedAtOne').textContent)
const run=element('runBoth'),buttons=[...document.querySelectorAll('button[data-check]')]
const num=x=>x.toLocaleString('ko-KR')
let index=0
function refresh(){
 const {wins,t,minimum,counts}=saved[index]
 const k=probe.value,n=counts[k],f=probe.options[probe.selectedIndex].textContent
 const ratio=100*n/wins
 const pct=n===0?'0':n===wins?'100':ratio<.01?'< 0.01':ratio>99.99?'> 99.99':String(+ratio.toFixed(2))
 const heading=document.createElement('b'),blurb=document.createElement('p')
 heading.textContent=f+' 포함률 '+pct+'%'
 blurb.textContent=`동시 언급 ${t}회 이상으로 한정한 최소 ${minimum}편 조합 ${num(wins)}가지 중 ${num(n)}가지에 등장합니다. 이 영화 없이도 되는 조합은 ${num(wins-n)}가지입니다.`
 measured.replaceChildren(heading,blurb)
 for(const button of buttons)button.setAttribute('aria-pressed',Number(button.dataset.check)===t?'true':'false')
}
for(const button of buttons)button.onclick=()=>{index=Number(button.dataset.check)-1;refresh()}
probe.onchange=refresh
refresh()
run.onclick=async()=>{
 run.disabled=true
 try{
  result.textContent='영화별 동시 언급 자료를 불러옵니다.'
  const response=await fetch(new URL('edition.json',import.meta.url),{signal:AbortSignal.timeout(12000)})
  if(!response.ok)throw Error()
  const data=await response.json()
  const seen=[]
  for(const expected of saved){
   result.textContent=expected.t+'회 이상 기준으로 가능한 조합을 검사합니다.'
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
   const h=house(data,expected.t),markers=Object.create(null)
   const a=enumerate(h,expected.t===1?bill=>{
    for(const i of bill)for(const j of bill)if(i<j){const key=i+j;markers[key]=(markers[key]||0)+1}
   }:undefined)
   if(expected.t===1&&(Object.keys(markers).length!==Object.keys(duo.ids).length||Object.entries(markers).some(([k,v])=>duo.ids[k]!==v)))throw Error('불일치')
   if(h.N!==80||a.minimum!==expected.minimum||a.wins!==expected.wins||a.visited!==expected.visited||!h.ids.every(k=>a.counts[k]===expected.counts[k]))throw Error('불일치')
   seen.push(num(a.visited)+'개 중 '+num(a.wins)+'개')
  }
  result.textContent='다시 계산해 일치했습니다. 1회 이상 '+seen[0]+', 2회 이상 '+seen[1]+'. 영화별 포함 횟수와 1회 기준의 두 영화 조합 수도 같습니다.'
  refresh()
 }catch(e){
  result.textContent=e.message==='불일치'?'기록된 결과와 다릅니다. 화면을 새로 열고 다른 편성이 섞이지 않았는지 확인하세요.':'자료를 읽을 수 없어요. 연결을 확인한 뒤 다시 시도해 주세요.'
 }finally{run.disabled=false}
}


const a=element('filmA'),b=element('filmB'),start=element('duoRelay'),duoResult=element('duoResult')
function stagePair(){
 const x=a.value,y=b.value
 const heading=document.createElement('b'),blurb=document.createElement('p')
 const qty=duo.ids[[x,y].sort().join('')]||0
 if(x===y){
   start.hidden=true
   heading.textContent='서로 다른 두 편을 골라 주세요.'
   duoResult.replaceChildren(heading)
   return
 }
 start.hidden=false
 heading.textContent='나란히 '+num(qty)+'가지'
 const names=[a,b].map(s=>'〈'+s.selectedOptions[0].textContent+'〉 '+num(saved[0].counts[s.value])+'가지')
 blurb.textContent=names.join(', ')+'. '+(qty?'두 편을 살린 채 여덟 편을 이어 보세요.':'열 편으로 만석을 만들려면 둘 중 한 편은 바꿔야 해요.')
 duoResult.replaceChildren(heading,blurb)
 start.href='../#relay/'+duo.week+'/'+x.slice(1)+y.slice(1)
}
a.onchange=b.onchange=stagePair
stagePair()
