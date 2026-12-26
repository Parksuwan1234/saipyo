// One seat is one film. A and B contribute one light each, never a score.
const opposite=side=>side==='a'?'b':'a'
const allOff=()=>({a:false,b:false})
const layer=(box,s)=>s.range===1?box.week:box.all

export function tableStart(box,pick){
 const {a,b,range}=pick
 if(![1,4].includes(range)||!box.films.has(a)||!box.films.has(b)||a===b)throw RangeError('서로 다른 두 편이 필요해요.')
 const off=pick.incoming?[]:[...new Set(pick.off||[])].filter(k=>box.films.has(k))
 return {a,b,range,off,lit:allOff(),yes:allOff(),key:pick.k||null}
}
export function tableView(box,s){
 const links=layer(box,s),rows=links.both(s.a,s.b),hidden=new Set(s.off)
 const visible=rows.filter(r=>!hidden.has(r.k))
 const ready=s.lit.a&&s.lit.b
 const row=ready?(visible.find(r=>r.k===s.key)||visible[0]||null):null
 const seats=box.ids.map(k=>{
  const left=!!(s.lit.a&&links.link(s.a,k)),right=!!(s.lit.b&&links.link(s.b,k))
  return {k,left,right,shared:left&&right&&!hidden.has(k),skipped:left&&right&&hidden.has(k),selected:row?.k===k}
 })
 return {ready,row,seats,visible,skipped:rows.length-visible.length,
         agreed:Boolean(row&&s.yes.a&&s.yes.b)}
}
export function tableTurn(box,s,action,side,value){
 const reset=change=>({...s,...change,lit:allOff(),yes:allOff(),key:null})
 if(action==='period')return {...s,range:s.range===4?1:4,key:null,yes:allOff()}
 if(action==='reset')return reset({})
 if(!['a','b'].includes(side))return s
 if(action==='choose'){
  if(!box.films.has(value)||s[opposite(side)]===value||s[side]===value)return s
  return reset({[side]:value})
 }
 const {ready,row,visible}=tableView(box,s)
 if(action==='light'&&!ready){
  return {...s,lit:{...s.lit,[side]:!s.lit[side]},yes:allOff()}
 }
 if(!row)return s
 if(action==='next'&&visible.length>1){
  const ix=visible.findIndex(o=>o.k===row.k)
  return {...s,key:visible[(ix+1)%visible.length].k,yes:allOff()}
 }
 if(action==='yes')return {...s,key:row.k,yes:{...s.yes,[side]:!s.yes[side]}}
 return s
}
export function tableTip(box,s,side){
 const fixed=s[opposite(side)]
 const choices=box.options(fixed,s.off).filter(r=>r.other!==s[side])
 const count=r=>s.range===4?r.long:r.short
 return (choices.find(r=>count(r)===1)||choices.find(r=>count(r)>0))?.other||null
}
