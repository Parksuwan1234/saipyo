// Compare two equally long published windows. An absent film is not a zero.
// The two film codes and the local viewing list never travel with the request.
import {scanWindow} from './recheck.mjs'
import {isDay} from './house.mjs'
import {esc,ext,ref} from './common.mjs'

export function readWindow(fixed,packet){
 if(!packet||typeof packet!=='object'||typeof packet.week!=='string'||!isDay(packet.week))throw Error('damaged')
 if(packet.week<fixed.week)throw Error('stale')
 if(packet.week===fixed.week&&!Object.hasOwn(packet,'window'))return null
 const fresh=packet.window
 if(!fresh||packet.week!==fresh.week||packet.week===fixed.week)throw Error('damaged')
 if(Array.isArray(fresh.films)&&Array.isArray(fresh.links)&&(!fresh.films.length||!fresh.links.length))throw Error('empty')
 return scanWindow(fixed,fresh)
}
export function recompare(box,h,{a,b,k}){
 const original=box.resolve(a,b).long.map(x=>x.k)
 if(!h)return {kind:'same'}
 const missing=[a,b].filter(key=>!h.pos.has(key))
 if(missing.length)return {kind:'unknown',missing}
 const current=h.ids.filter(i=>i!==a&&i!==b&&h.link(a,i)&&h.link(b,i))
 const common=original.filter(j=>h.pos.has(j))
 const old=new Set(common),now=new Set(current)
 const other=original.filter(j=>!h.pos.has(j))
 const focus=k?(h.pos.has(k)?[h.link(a,k)?.n||0,h.link(b,k)?.n||0]:null):undefined
 return {
  kind:'different',current,common,other,focus,measured:h.ids.length,
  entered:current.filter(j=>!old.has(j)),left:common.filter(j=>!now.has(j))
 }
}
const pairLabel=(box,i)=>ext(ref('e',box.films.get(i).slug),'〈'+box.films.get(i).title+'〉')
const showTitles=(box,list)=>list.slice(0,3).map(i=>pairLabel(box,i)).join(' · ')+(list.length>3?' 외 '+(list.length-3)+'편':'')
export function reprint(box,h,pick){
 const v=recompare(box,h,pick)
 const link=ext(ref('c',box.edition.category),'출처 GenRank.com')
 if(v.kind==='same')return `<p>사이표에 담긴 자료는 ${esc(box.edition.week)} 시작 주까지예요. 이 표보다 새 집계가 아직 반영되지 않았어요.</p><p>${ext(ref('c',box.edition.category),'출처 GenRank.com 최신 영화 지수 보기 ↗')}</p><small>새 집계가 반영되면 같은 입장권에서 이전 4주와 비교할 수 있어요.</small>`
 const period=`<small>${link} · 한국 전국<br>${box.edition.from} ~ ${box.edition.week} 시작 4주<br>${h.from} ~ ${h.week} 시작 4주</small>`
 if(v.kind==='unknown')return `<p>새 자료에 ${showTitles(box,v.missing)} 관측이 없어 이번 비교는 건너뜁니다.</p>${period}`
 let detail=''
 if(pick.k){
  const title=pairLabel(box,pick.k)
  detail=v.focus===null?`<p>${title} · 새 자료에 없어 판단을 미뤘어요.</p>`:
   `<p>${title} · ${v.focus.every(Boolean)?'양쪽 모두에 남았어요.':'두 편을 함께 잇지는 못했어요.'}<br>새 4주 동안 A와 ${v.focus[0]}회, B와 ${v.focus[1]}회 함께 나왔어요.</p>`
 }
 const diff=`<p>두 기간 모두 관측된 ${v.measured}편 기준으로, 본 영화를 빼기 전 공통 후보가 ${v.common.length}편에서 ${v.current.length}편으로 바뀌었어요.</p>`
 const equal=`<p>두 기간 모두 관측된 ${v.measured}편 기준으로, 본 영화를 빼기 전 공통 후보는 두 기간 모두 ${v.current.length}편이에요.</p>`
 return [detail,v.common.length===v.current.length?equal:diff,
  v.entered.length?'<p>새로 연결 · '+showTitles(box,v.entered)+'</p>':'',
  v.left.length?'<p>이번에는 끊긴 연결 · '+showTitles(box,v.left)+'</p>':'',
  v.other.length?'<p>새 자료에 없는 원래 후보 '+v.other.length+'편은 양쪽에서 빼고 비교했어요.</p>':'',period].join('')
}
export const checkWords={
 loading:'새로 반영된 집계가 있는지 확인하고 있어요.',
 slow:'확인이 길어지고 있어요. 원래 표는 지금도 쓸 수 있어요.',
 error:'새 자료를 불러오지 못했어요. 원래 표는 그대로예요.',
 damaged:'새 자료의 형식이나 영화 번호가 맞지 않아 비교하지 않았어요.',
 stale:'받은 자료가 이 표보다 오래돼 비교하지 않았어요.',
 empty:'비교할 자료가 비어 있어요. 원래 표는 그대로예요. 나중에 다시 시도해 주세요.',
 timeout:'확인 시간이 지났어요. 연결이 안정되면 다시 눌러 주세요.'
}
export async function inspectEdition(fixed,notify,options={}){
 const {get=fetch,slow=1400,timeout=10000}=options
 const ctrl=new AbortController()
 const late=setTimeout(()=>notify('slow'),slow)
 const halt=setTimeout(()=>ctrl.abort(),timeout)
 notify('loading')
 let code='error'
 try{
  const response=await get(new URL('./recent.json',import.meta.url),{signal:ctrl.signal,cache:'no-cache',credentials:'omit',referrerPolicy:'no-referrer'})
  if(response.status===204)throw Error('empty')
  if(!response.ok)throw Error('error')
  code='damaged'
  const result=readWindow(fixed,await response.json())
  if(ctrl.signal.aborted)throw Error('timeout')
  notify('ready',result)
 }catch(e){
  notify(ctrl.signal.aborted?'timeout':['stale','empty'].includes(e?.message)?e.message:code)
 }finally{clearTimeout(late);clearTimeout(halt)}
}
// Selection can change before a slow download resolves. Paint the film the
// person has open then. Never overwrite a receipt or its hash.
export function followTicket(box,button,area){
 let active,pending=false,last=null,ready=false
 const show=()=>{if(ready&&!pending)area.innerHTML=reprint(box,last,active)}
 const report=(kind,value)=>{
  if(kind==='ready'){ready=true;last=value;return}
  area.textContent=checkWords[kind]
 }
 button.addEventListener('click',async()=>{
  if(pending)return
  pending=true;ready=false;button.setAttribute('aria-disabled','true')
  try{await inspectEdition(box.edition,report)}
  finally{
   pending=false
   button.removeAttribute('aria-disabled')
   button.textContent=ready?'다시 확인':'다시 시도'
   show()
  }
 })
 return pick=>{active=pick;show()}
}
