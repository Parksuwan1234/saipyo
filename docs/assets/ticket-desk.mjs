import {isoKST} from './house.mjs'
import {tickets,halfURL,readHalf,savedDays,dayTicket} from './together.mjs'
import {strip,answer,playHalf,pocket,shareHalf,report} from './split-view.mjs'
import {renderHalf,puzzleTable} from './half-paper.mjs'
import {takeFile} from './souvenir.mjs'

const get=id=>document.getElementById(id)
export function ticketDesk(c,{base,pop,note,bring,resume}) {
 const set=tickets(c.h),target=get('dailyHalf'),key='saipyo:daily:'+set.week
 let day=isoKST(),today=dayTicket(set,day),days=[],local=true
 let row=today,side='a',open=false,won=false
 function read(){
  try{
   const fromDisk=savedDays(set,JSON.parse(localStorage.getItem(key)||'[]'),day)
   days=savedDays(set,[...days,...fromDisk],day)
  }
  catch{local=false;days=savedDays(set,days,day)}
 }
 function refresh(){
  day=isoKST()
  today=dayTicket(set,day)
  read()
  target.innerHTML=strip(c,set,{day,solved:days,local})
 }
 function show(wrong=''){
  if(!row)return
  const isToday=today?.id===row.id
  const solved=isToday&&days.includes(day)
  const title=won?'두 장이 겹친 자리':'반쪽 티켓 · '+side.toUpperCase()+'표'
  if(won)pop(title,answer(c,set,row,{saved:solved,local,isToday}))
  else pop(title,playHalf(c,set,row,side,{opened:open,wrong,isToday}))
 }
 function enter(next,s='a',reveal=false){
  if(!next)return
  row=next;side=s;open=false;won=reveal
  show()
 }
 function route(hash,away){
  target.hidden=!!away
  if(away)return
  refresh()
  if(hash.startsWith('#half/')){
   const half=readHalf(set,hash)
   if(half)enter(half.row,half.side)
   else note('잘린 반쪽 티켓이에요. 오늘의 티켓을 열어 보세요.')
  }
 }
 function remember(){
  const originalDay=day
  refresh()
  if(originalDay!==day||row?.id!==today?.id)return
  days=savedDays(set,[...days,day],day)
  try{localStorage.setItem(key,JSON.stringify(days));local=true}catch{local=false}
  refresh()
 }
 async function action(d){
  if(d.guess){
   if(!row?.options.includes(d.guess))return true
   won=d.guess===row.answer
   if(won)remember()
   else open=true
   show(won?'':d.guess)
   return true
  }
  if(d.old){
   const old=set.byId.get(d.old)
   if(old&&days.some(date=>dayTicket(set,date).id===d.old))enter(old,'a',true)
   return true
  }
  const partner=side==='a'?'b':'a'
  switch(d.do){
   case 'daily':refresh();enter(today,'a',days.includes(day));return true
   case 'unfold':open=!open;show();return true
   case 'mine':open=false;show();return true
   case 'mineagain':open=false;won=false;show();return true
   case 'partner':{
    const link=base+halfURL(set,row.id,partner)
    pop(partner.toUpperCase()+'표 나누기',shareHalf(c,row,partner,link));return true
   }
   case 'unmask':
    pop('반쪽 티켓을 고른 방법',report(c,set));return true
   case 'auditCsv':{
    takeFile(new Blob([puzzleTable(c,set)],{type:'text/csv;charset=utf-8'}),'사이표-반쪽티켓-'+set.week+'.csv')
    note('정답과 영화별 출처가 들어 있는 표예요.');return true
   }
   case 'pocket':refresh();pop('내 티켓 수첩 · '+days.length+'일',pocket(c,set,days,day,local));return true
   case 'bring':bring(row.answer);return true
   case 'imageHalf':{
    const n=get('shareNote')
    try{
     const copy=row
     const blob=await renderHalf(c,copy,partner,base+halfURL(set,copy.id,partner))
     if(get('shareNote')!==n||!n?.isConnected)return true
     takeFile(blob,'사이표-'+copy.id+'-'+partner.toUpperCase()+'.png')
     n.textContent='그림표에 상대방이 열 수 있는 QR이 들어 있습니다.'
    }catch{if(n)n.textContent='그림표를 만들지 못했어요. 위에서 주소만 복사해 주세요.'}
    return true
   }
  }
  return false
 }
 // Refresh a date only while visible. Do not interrupt an existing
 // invitation or replace a film in the middle of a game.
 let wake
 const plan=()=>{
  clearTimeout(wake)
  if(document.hidden)return
  const now=Date.now()
  if(isoKST(now)!==day){refresh();resume()}
  wake=setTimeout(plan,86400000-((now+32400000)%86400000)+300)
 }
 plan()
 document.addEventListener('visibilitychange',plan)
 window.addEventListener('storage',e=>{if(e.key===key)refresh()})
 return {action,route}
}
