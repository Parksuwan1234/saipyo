import {tableStart,tableTurn,tableView,tableTip} from './table-light.mjs'
import {esc,ext,ref} from './common.mjs'

const other=a=>a==='a'?'b':'a'
const title=(box,key)=>esc(box.films.get(key).title)
const film=(box,key,text)=>ext(ref('e',box.films.get(key).slug),text||box.films.get(key).title)
const graphic=(v)=>v.seats.map(o=>`<i class="${o.left?'fromA ':''}${o.right?'fromB ':''}${o.shared?'live ':''}${o.skipped?'passed ':''}${o.selected?'hot':''}"></i>`).join('')
const week=(box,s)=>s.range===1?box.edition.week.slice(5).replace('-','.')+' 시작 1주':box.edition.from.slice(5).replace('-','.')+'~'+box.edition.week.slice(5).replace('-','.')+' 시작 4주'
const cmd=(act,t,attrs='')=>`<button type="button" data-table="${act}" ${attrs}>${t}</button>`
const mark=(side,action,label,active)=>cmd(action,label,`class="bulb" aria-pressed="${active}" aria-label="${side.toUpperCase()} · ${label}"`)

function sideView(box,s,v,h){
 const A=h.toUpperCase(),B=other(h).toUpperCase(),mine=s[h],on=s.lit[h]
 const raw=box.films.get(mine).title
 const pick=cmd('pick',`<i>${A}</i><span>${esc(raw)}</span><b>바꾸기</b>`,`class="lead-film" aria-label="${A} 영화 바꾸기 · ${esc(raw)}"`)
 let main,hint,buttons
 if(!v.ready){
  const n=v.seats.filter(t=>h==='a'?t.left:t.right).length
  main=on?film(box,mine,n+'석에 불이 켜졌어요'):'각자 한쪽씩 불을 켜세요'
  hint=on?B+' 쪽이 켜지면 만나는 자리가 보여요.':s.lit[other(h)]?'상대가 기다려요. 내 차례예요.':'한 자리당 영화 한 편. 두 빛이 겹치는 자리를 찾아요.'
  buttons=mark(h,'light',on?'불 끄기':'내 불 켜기',on)
 }else if(v.row){
  const {k,l,r}=v.row
  const count='함께 언급 '+(h==='a'?l:r)+'회 ↗'
  const questions=s.range===1?box.week.link(mine,k)?.questions:null
  const n=questions?.length===1?ext(ref('q',questions[0][0]),count):film(box,mine,count)
  const index=v.visible.indexOf(v.row)+1
  main=film(box,k)
  hint=`${n} · ${v.visible.length===1?'딱 한 편':v.visible.length+'편 중 '+index+'번째'}${v.skipped?' · 본 영화 '+v.skipped+'편 제외':''}`
  buttons=(v.visible.length>1?cmd('next','다른 편',`class="step-seat" aria-label="${A} · 다른 편 보기"`):'')+mark(h,'yes',s.yes[h]?'좋아요 취소':'이 영화 좋아요',s.yes[h])
 }else{
  const replacement=tableTip(box,s,h)
  main=v.skipped?'모두 본 영화예요':'겹치는 자리가 없어요'
  const wide=s.range===1&&box.resolve(s.a,s.b,s.off).visibleLong.length>0
  hint=wide?'네 주로 넓히면 만날 수 있어요.':replacement?'한쪽 영화만 바꿔도 돼요.':'다른 두 편을 골라 보세요.'
  buttons=wide?cmd('period','네 주로 넓히기','class="bulb"'):replacement?cmd('swap','내 쪽을 〈'+title(box,replacement)+'〉로',`class="bulb" data-film="${replacement}"`):cmd('leave','선택 돌아보기','class="bulb"')
 }
 const prompt=v.row?(s.yes[h]?B+'도 고르면 입장권이 열려요.':s.yes[other(h)]?'상대가 골랐어요. 나도 좋다면 눌러요.':'둘 다 좋아요를 누르면 입장권이 열려요.'):''
 return `<section data-half="${h}" aria-label="${A} 자리">
  ${pick}<div class="reply"><strong>${main}</strong><p>${hint}</p></div>
  <div class="pair-actions">${buttons}</div>${prompt?'<p class="epilogue">'+prompt+'</p>':''}
 </section>`
}
export function tablePicture(box,s,parallel=false){
 const v=tableView(box,s)
 const n=v.row?v.visible.length+'편':v.ready?'0편':Number(s.lit.a||s.lit.b)+' / 2'
 const sentence=v.row?(box.films.get(v.row.k).title+(v.visible.length===1?' 한 편.':' 등 '+v.visible.length+'편.')):v.ready?'함께 켜진 자리가 없어요.':(s.lit.a?'A가 켰어요.':s.lit.b?'B가 켰어요.':'A와 B가 불을 켜 주세요.')
 const strip=`<div class="middle">
  <div class="switches">${cmd('leave','닫기')}${cmd('flip',parallel?'마주 보기':'한 방향',`aria-label="${parallel?'서로 마주 보기':'두 자리 모두 같은 방향으로 보기'}"`)}</div>
  <div class="seating"><b>${n}</b><div aria-hidden="true">${graphic(v)}</div><b>${n}</b></div>
  <div class="switches">${cmd('period',s.range===1?'4주로':'1주로',`aria-label="${s.range===1?'네 주 전체로 넓히기':'마지막 한 주로 좁히기'}"`)}${cmd('reset','다시')}</div>
  <small>${ext(ref('c',box.edition.category),'출처 GenRank.com')} · ${week(box,s)} · 한국</small>
  <span class="vis" role="status">${esc(sentence)}</span>
 </div>`
 return `<div class="auditorium${parallel?' lined':''}">${sideView(box,s,v,'a')}${strip}${sideView(box,s,v,'b')}</div>`
}

function chooseHalf(box,s,h,parallel){
 const a=h.toUpperCase(),fixed=s[other(h)]
 const list=box.ids.filter(k=>k!==fixed).map(k=>cmd('choose',title(box,k),`data-film="${k}" aria-pressed="${s[h]===k}"`)).join('')
 return `<section class="programme${h==='a'&&!parallel?' reversed':''}" data-half="${h}">
 <div><h2>${a} 영화 고르기</h2>${cmd('cancel','취소')}</div>
 <p>상대가 고른 〈${title(box,fixed)}〉 외에 한 편을 골라요. 바꾸면 불이 꺼지고 두 선택도 지워요.</p>
 <div class="lineup">${list}</div></section>`
}
export function meet(box,pick,done){
 const screen=document.createElement('dialog')
 screen.id='table-show'
 screen.setAttribute('aria-label','마주 앉아 한 편 고르기')
 const origin=document.activeElement
 let s=tableStart(box,pick),parallel=false,picking=''
 function draw(){
  screen.innerHTML=picking?chooseHalf(box,s,picking,parallel):tablePicture(box,s,parallel)
 }
 draw()
 document.body.append(screen)
 screen.addEventListener('cancel',e=>{
  if(picking){e.preventDefault();const side=picking;picking='';draw();screen.querySelector('[data-half="'+side+'"] button').focus({preventScroll:true})}
 })
 screen.addEventListener('close',()=>{screen.remove();if(origin?.isConnected&&!document.querySelector('dialog[open]'))origin.focus({preventScroll:true})},{once:true})
 screen.showModal()
 screen.addEventListener('click',event=>{
  const b=event.target.closest('button[data-table]')
  if(!b||!screen.contains(b))return
  const h=b.closest('[data-half]')?.dataset.half
  const act=b.dataset.table
  if(act==='leave'){screen.close();return}
  if(act==='pick')picking=h
  else if(act==='cancel')picking=''
  else if(act==='flip')parallel=!parallel
  else{
   s=tableTurn(box,s,act==='swap'?'choose':act,h,b.dataset.film)
   picking=''
   const v=tableView(box,s)
   if(v.agreed){
    screen.close()
    done({a:s.a,b:s.b,k:v.row.k,range:s.range})
    return
   }
  }
  draw()
  const base=h?screen.querySelector('[data-half="'+h+'"]'):screen
  let focus=picking?base.querySelector('[data-table="cancel"]'):base.querySelector('[data-table="'+act+'"]')
  if(!focus)focus=base.querySelector('[data-table="'+(['choose','swap','cancel'].includes(act)?'pick':'yes')+'"]')||base.querySelector('button')
  if(focus)focus.focus({preventScroll:true})
 })
 window.addEventListener('hashchange',()=>{if(screen.open)screen.close()},{once:true,signal:abortOnClose(screen)})
}
function abortOnClose(screen){
 const ctrl=new AbortController()
 screen.addEventListener('close',()=>ctrl.abort(),{once:true})
 return ctrl.signal
}
