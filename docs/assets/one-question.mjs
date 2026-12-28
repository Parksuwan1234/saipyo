// Only the last week has per-question evidence. A prompt is removed
// everywhere at once, never just on one side or in the pooled four weeks.
const reports = new WeakMap()
const first = (a,b) => a < b ? a + b : b + a
const byCount = ([a,x],[b,y]) => y-x || (a<b?-1:a>b?1:0)
function counts(rows) {
 const n = new Map()
 for (const id of rows) n.set(id, (n.get(id)||0)+1)
 return [...n].sort(byCount)
}
export function withoutOne(box,a,b,k,omit=null) {
 if(a===b || a===k || b===k) return null
 const left=box.week.link(a,k)?.questions
 const right=box.week.link(b,k)?.questions
 if(!left || !right) return null
 const remain = rows => rows.reduce((n,[q,c])=>n+(q===omit?0:c),0)
 const l=remain(left), r=remain(right)
 const prompts=[...new Set([...left,...right].map(t=>t[0]))]
 const critical=[...new Set([left,right].filter(rows=>rows.length===1).map(rows=>rows[0][0]))]
 return {a,b,k,left,right,prompts,critical,l,r,kept:l>0&&r>0}
}
export function oneReport(box) {
 if(reports.has(box))return reports.get(box)
 const sole=[],index=new Map()
 for(const [i,a] of box.ids.entries()) for(const b of box.ids.slice(i+1)) {
  const candidates=box.week.both(a,b)
  if(candidates.length!==1)continue
  const entry=withoutOne(box,a,b,candidates[0].k)
  index.set(first(a,b),entry)
  sole.push(entry)
 }
 const stable=sole.filter(x=>x.critical.length===0)
 const fragile=sole.filter(x=>x.critical.length>0)
 const grouped=counts(stable.map(x=>x.k))
 const impacts=counts(sole.flatMap(x=>x.critical))
 const study={sole,stable,fragile,grouped,impacts,find(a,b){
  const r=index.get(first(a,b))
  return !r||a===r.a?r:withoutOne(box,a,b,r.k)
 }}
 reports.set(box,study)
 return study
}
// A shared test carries only the pair, snapshot week and removed-question
// position. It never includes the visitor's seen list, name or plans.
export function lensHash(box,row,omit) {
 const r=oneReport(box).find(row.a,row.b)
 if(!r || r.k!==row.k || (omit!=null&&!r.prompts.includes(omit)))throw Error('질문과 연결을 확인해 주세요.')
 return '#lens/'+box.edition.week+'/'+r.a.slice(1)+r.b.slice(1)+'/'+(r.prompts.indexOf(omit)+1)
}
export function lensState(box,hash) {
 const m=/^#lens\/(\d{4}-\d{2}-\d{2})\/(\d\d)(\d\d)\/(0|[1-9]\d?)$/.exec(hash)
 if(!m||box.edition.week!==m[1])return null
 const row=oneReport(box).find('f'+m[2],'f'+m[3])
 return row && +m[4]<=row.prompts.length?{row,omit:row.prompts[+m[4]-1]||null}:null
}
