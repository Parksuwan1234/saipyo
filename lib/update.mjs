/** GenRank read-only client. Run in a non-public working directory. No dependencies. */
import {existsSync, readFileSync, writeFileSync, renameSync, mkdirSync} from 'node:fs'
import {setTimeout as delay} from 'node:timers/promises'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
const home = 'https://www.genrank.com/api/v2/'
const dateRE=/^\d{4}-\d{2}-\d{2}$/
export const latestComplete=(body)=>body.runs.filter(r=>r.status==='completed' && (!r.scope||r.scope==='national') && (!r.language||r.language==='ko') && dateRE.test(r.week_start)).map(r=>r.week_start).sort().at(-1)
const pathKey=k=>{if(typeof k!=='string'||!k||k.length>260||/[\x00-\x1f.\/\\]/.test(k))throw Error('BAD_ID');return encodeURIComponent(k)}
export async function refresh({key,dir,fetcher=fetch,pace=6250,report=()=>{}}) {
 if(!/^grk_[a-zA-Z0-9_-]{16,200}$/.test(key))throw Error('KEY_REQUIRED')
 let called=0, last=0
 const api=async (endpoint,params={})=>{
  if(called>=64)throw Error('FETCH_LIMIT')
  if(last)await delay(Math.max(0,pace-(Date.now()-last)))
  const url=new URL(endpoint,home)
  if(!url.href.startsWith(home))throw Error('BAD_ENDPOINT')
  url.search=new URLSearchParams({language:'ko',...params})
  last=Date.now()
  ++called
  report({phase:'download',called,endpoint})
  const r=await fetcher(url,{method:'GET',signal:AbortSignal.timeout(25000),redirect:'error',
      headers:{'Authorization':'Bearer '+key,'Accept':'application/json'}})
  if(!r.ok)throw Error('API_'+r.status)
  const data=await r.json()
  if(typeof data!=='object'||data===null||JSON.stringify(data).includes(key))throw Error('BAD_RESPONSE')
  return data
 }
 mkdirSync(dir,{recursive:true,mode:0o700})
 const save=(name,data)=>{let fn=join(dir,name+'.json');writeFileSync(fn+'.tmp',JSON.stringify(data)+'\n',{mode:0o600});renameSync(fn+'.tmp',fn)}
 const get=async (name,endpoint,params,check)=>{
  const path=join(dir,name+'.json')
  if(existsSync(path)){const item=JSON.parse(readFileSync(path));if(check(item))return item}
  const doc=await api(endpoint,params)
  if(!check(doc))throw Error('INVALID_'+name.toUpperCase())
  save(name,doc)
  return doc
 }
 const runs=await api('runs',{weeks:5})
 const week=latestComplete(runs)
 if(!week)throw Error('NO_COMPLETE_WEEK')
 save('runs',runs)
 const tree=await get('cinema-'+week,'categories',{q:'영화',limit:100},r=>Array.isArray(r.categories))
 const root=tree.categories.find(c=>c.key==='content-film')
 if(!root)throw Error('NO_FILM')
 const catalog=await get('questions-'+week,'categories/'+pathKey(root.key)+'/questions',{limit:100},r=>Array.isArray(r.questions))
 const qs=catalog.questions.filter(q=>q.status==='active'&&!q.region_id)
 const graph=await get('links-'+week,'categories/'+pathKey(root.key)+'/graph',{nodes:100,min_answers:1,domains:1},r=>r.window?.to_week===week&&Array.isArray(r.nodes)&&Array.isArray(r.edges))
 // Keep only pairs, not the generated prose, author metadata, or raw answers.
 const selected=new Set(graph.nodes.map(n=>n.id))
 if(qs.length>60)throw Error('LIMIT_CATALOG')
 const proofs=[]
 for(const q of qs){
  const tag='trace-'+week+'-'+pathKey(q.slug)
  const filename=join(dir,tag+'.json')
  let trace
  if(existsSync(filename))trace=JSON.parse(readFileSync(filename))
  else{
   const r=await api('questions/'+pathKey(q.slug)+'/results',{week})
   if(r.week_start!==week||r.question?.slug!==q.slug||!Array.isArray(r.responses))throw Error('INCONSISTENT_TRACE')
   const observations=r.responses.filter(a=>a.status==='ok'&&a.week_start===week).map(a=>[...new Set(a.entities.filter(e=>e.role==='answer'&&selected.has(e.id)).map(e=>e.id))]).filter(a=>a.length>=2)
   trace={week,slug:q.slug,question:q.text,observations}
   save(tag,trace)
  }
  if(trace.week!==week||trace.slug!==q.slug)throw Error('STALE_CACHE')
  proofs.push(trace)
 }
 save('ready',{week,questions:proofs.map(r=>r.slug),category:root.key})
 return {called,week,films:graph.nodes.length,pairs:graph.edges.length,questions:qs.length}
}
const entry=process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url
if(entry) {
 process.umask(0o077)
 const pipe=process.argv.includes('--pipe')
 const dir=pipe?process.cwd():resolve('.private-cache')
 mkdirSync(dir,{recursive:true,mode:0o700})
 const report=data=>writeFileSync(join(dir,'result.json'),JSON.stringify({at:new Date().toISOString(),...data})+'\n',{mode:0o600})
 try{
  const key=pipe?readFileSync(0,'utf8').trim():process.env.GENRANK_API_KEY
  const out=await refresh({key,dir,report,pace:6250})
  report({phase:'ready',...out})
  console.log('측정 자료 확인 완료',out.week,out.called)
 }catch(e){
  const safe=/^(API_\d+|[A-Z][A-Z0-9_]{2,50})$/.test(e.message)?e.message:e.name==='TimeoutError'?'TIMEOUT':'NETWORK_OR_FORMAT'
  report({phase:'stopped',error:safe})
  console.error('안전하게 중단했습니다.',safe)
  process.exitCode=1
 }
}
