import {readNights,optionsForTwo,nightsHash,inOrder,twoDates,afterSkip} from './two-nights.mjs'
import {nightsView,noNights} from './nights-view.mjs'
import {startAt,slotKo} from './pair.mjs'
import {isoKST,addDay} from './house.mjs'
const key='saipyo-next-night-v1'
const $=id=>document.getElementById(id)
function localRow(box){
 try{return readNights(box,localStorage.getItem(key)||'')}catch{return null}
}
export function nextNightButton(box) {
 const saved=localRow(box),target=$('tw-return')
 if(!target)return
 target.replaceChildren()
 if(!saved)return
 const button=document.createElement('button')
 button.type='button';button.dataset.nights='resume'
 button.textContent='두 번째 밤 · 〈'+box.films.get(inOrder(saved)[1]).title+'〉 이어 보기 →'
 target.append(button)
}
const address=(box,row)=>{
 const u=new URL(location.href)
 u.search='';u.hash=nightsHash(box,row)
 return u.href
}
export function nightDesk(box,{dialog,open,local,current}) {
 let live=null
 const say=text=>{if($('tw-message'))$('tw-message').textContent=text}
 const show=(focus='subtitle')=>{
  const {row,rows,index,slots,viewing,fromLink,skips}=live
  open('두 밤 상영표',nightsView(box,{row,rows,index,slots,viewing,fromLink,local,skips,
   saved:!!localRow(box),canShare:!local&&typeof navigator.share==='function'}),focus)
  ;[0,1].forEach(i=>$('tw-'+i).addEventListener('input',e=>{live.slots[i]=e.target.value;$('tw-days').textContent=''}))
 }
 function begin(row,rows=[row],opts={}){
  if(!row)return false
  const first=startAt(),second=addDay(first.slice(0,10),1)+first.slice(10)
  live={row,rows,original:rows,index:Math.max(0,rows.findIndex(r=>r.x===row.x&&r.y===row.y)),skips:[],slots:[first,second,isoKST()],viewing:false,fromLink:false,...opts}
  show()
  return true
 }
 function fromHash(hash){
  const row=readNights(box,hash)
  return row&&begin(row,optionsForTwo(box,row.a,row.b),{fromLink:true})
 }
 function fromPick(){
  const s=current(),rows=optionsForTwo(box,s.a,s.b,s.incoming?[]:s.off)
  if(rows.length)begin(rows[0],rows)
 }
 function skipOne(k) {
  if(!inOrder(live.row).includes(k))return
  const rows=afterSkip(live.rows,[k])
  if(!rows.length){
   open('한 편을 빼면',noNights(box,live.rows,k),'tw-undo')
   return
  }
  live.skips.push(k)
  resetRows(rows)
 }
 function resetRows(rows){
  live.rows=rows;live.index=0
  live.row={...rows[0],reverse:live.row.reverse}
  show()
 }
 function remember(clear){
  try{
   const before=localRow(box)
   if(clear){
    if(!before||nightsHash(box,before)!==nightsHash(box,live.row)){
     nextNightButton(box);say('다른 창에서 표시가 바뀌었어요. 첫 화면에서 확인하세요.');return
    }
    localStorage.removeItem(key)
   }else{
    localStorage.setItem(key,nightsHash(box,live.row))
   }
  }catch{say('저장 공간을 쓸 수 없어요. 표 주소를 따로 보관하세요.');return}
  nextNightButton(box)
  live.viewing=!clear
  // When the bookmark is gone, let the visitor explore the other
  // combinations again, without changing the chosen film order or dates.
  if(clear&&live.fromLink==='saved'){
   const {row}=live
   live.rows=live.original=optionsForTwo(box,row.a,row.b)
   live.index=live.rows.findIndex(r=>r.x===row.x&&r.y===row.y)
   live.fromLink=true
  }
  show()
  say(clear?'이어 보기 표시를 지웠어요.':'첫 화면에 두 번째 밤을 남겼어요. 본 영화 목록은 그대로예요.')
 }
 async function copy(){
  const url=address(box,live.row),field=$('tw-url')
  try{
   await navigator.clipboard.writeText(url)
   if(field.isConnected)say(local?'이 기기용 주소를 복사했어요.':'두 편의 순서를 담은 표를 복사했어요.')
  }catch{
   if(!field.isConnected)return
   field.hidden=false;field.value=url;field.select();say('아래 주소를 직접 복사하세요.')
  }
 }
 function dates(){
  const note=$('tw-days'),slots=live.slots.slice(0,2)
  for(let i=0;i<2;i++){
   const field=$('tw-'+i)
   if(!field.checkValidity()){note.textContent='두 날짜와 시각을 모두 고르세요.';field.focus();return}
  }
  try{
   const file=twoDates(box,live.row,slots,local?'':address(box,live.row))
   const link=document.createElement('a')
   const handle=URL.createObjectURL(new Blob([file],{type:'text/calendar;charset=utf-8'}))
   link.download='saipyo-two-'+slots[0].slice(0,10)+'.ics';link.href=handle
   document.body.append(link);link.click();link.remove()
   setTimeout(()=>URL.revokeObjectURL(handle),12000)
   note.textContent=slots.map(slotKo).join(' · ')+' 두 일정을 달력 앱에서 여세요.'
  }catch{note.textContent='첫날은 지금 이후로, 두 번째 밤은 첫날보다 뒤의 날짜로 잡아 주세요.'}
 }
 document.addEventListener('click',async e=>{
  const sample=e.target.closest('a.two-tease,a.two-open')
  if(sample&&e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.shiftKey){
   const row=readNights(box,sample.hash)
   if(row){e.preventDefault();begin(row,optionsForTwo(box,row.a,row.b),{fromLink:'example'})}
   return
  }
  const button=e.target.closest('button[data-nights]')
  if(!button)return
  const act=button.dataset.nights
  if(act==='resume'){
   const saved=localRow(box)
   if(saved)begin(saved,[saved],{viewing:true,fromLink:'saved'})
   else nextNightButton(box)
   return
  }
  if(act==='open'){fromPick();return}
  if(!live||!dialog.open||!button.closest('.tw-book'))return
  switch(act){
   case 'drop':skipOne(button.dataset.key);break
   case 'undo':show();break
   case 'reset':live.skips=[];resetRows(live.original);break
   case 'flip':
    live.row={...live.row,reverse:!live.row.reverse}
    show('tw-flip');break
   case 'other':
    live.index=(live.index+1)%live.rows.length
    live.row={...live.rows[live.index],reverse:live.row.reverse}
    show('tw-next');break
   case 'keep':remember(false);break
   case 'forget':remember(true);break
   case 'copy':await copy();break
   case 'share':{
    const view=live
    try{await navigator.share({title:'사이표 · 두 밤',text:inOrder(view.row).map(k=>box.films.get(k).title).join(' → '),url:address(box,view.row)})}
    catch(err){if(err.name!=='AbortError'&&view===live)say('표 주소 복사를 이용해 주세요.')}
    break
   }
   case 'dates':dates();break
  }
 })
 dialog.addEventListener('close',()=>{
  if(dialog.open||!live)return
  live=null
  if(location.hash.startsWith('#two/'))history.replaceState(null,'',location.pathname+location.search)
 })
 window.addEventListener('storage',e=>{if(e.key===key||e.key===null)nextNightButton(box)})
 return {fromHash}
}
