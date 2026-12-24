import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {pairId} from '../assets/pair.mjs'
import {latestComplete} from './update.mjs'
const program=JSON.parse(readFileSync(new URL('./program.json',import.meta.url)))
const unique=xs=>new Set(xs).size===xs.length
function check(condition,part){if(!condition)throw Error('자료 대조 실패 · '+part)}
function id(slug){check(/^[a-zA-Z0-9_-]{1,200}$/.test(slug),'잘못된 경로');return slug}
export function project(dir){
 const read=f=>JSON.parse(readFileSync(join(dir,f+'.json'),'utf-8'))
 const {week,questions,category}=read('ready')
 const runs=read('runs')
 check(week===latestComplete(runs)&&category==='content-film','확정 주차')
 const g=read('links-'+week)
 check(g.window?.to_week===week && g.window.weeks===4&&g.category.key===category,'집계 기간')
 check((Date.parse(week)-Date.parse(g.window.from_week))===21*86400000,'4주 시작일')
 check(unique(questions)&&unique(g.nodes.map(n=>n.id))&&unique(program.map(m=>m.key))&&unique(program.map(m=>m.slug)),'중복')
 const slots=new Map(program.map(p=>[p.slug,p]))
 const films=[], links=[], map=new Map(), pairs=new Map()
 for(const n of g.nodes){
   const m=slots.get(n.slug); if(!m)continue
   check(Number.isSafeInteger(n.answers)&&n.answers>0,'영화별 언급 수')
   const movie={key:m.key,title:m.title,slug:n.slug,n:n.answers}
   films.push(movie);map.set(n.id,movie)
 }
 for(const raw of g.edges){
   const a=map.get(raw.a),b=map.get(raw.b)
   if(!a||!b)continue
   const k=pairId(a.key,b.key)
   check(a!==b && !pairs.has(k)&&Number.isSafeInteger(raw.answers)&&raw.answers>0&&raw.answers<=Math.min(a.n,b.n),'동시 언급 수')
   const e={a:a.key,b:b.key,n:raw.answers}
   pairs.set(k,e);links.push(e)
 }
 const prompts=[]
 for(const slug of questions){
   const t=read('trace-'+week+'-'+id(slug))
   check(t.week===week &&t.slug===slug,'질문별 측정일')
   const co=new Map()
   for(const answer of t.observations) {
     const ids=[...new Set(answer)].map(v=>map.get(v)?.key).filter(Boolean)
     for(let i=0;i<ids.length;i++)for(const b of ids.slice(i+1)){
       const k=pairId(ids[i],b)
       co.set(k,(co.get(k)||0)+1)
     }
   }
   const matches=[]
   for(const [k,n] of co){
     const edge=pairs.get(k)
     if(!edge)continue
     check(edge.n>=n,'답변 수보다 큰 예시')
     if(!edge.example||edge.example.count<n)edge.example={slug,count:n}
     matches.push({pair:k,count:n})
   }
   if(matches.length)prompts.push({slug,text:t.question,pair:matches.sort((x,y)=>y.count-x.count||x.pair.localeCompare(y.pair))[0]})
 }
 check(films.length>=2 && links.length && prompts.length,'빈 편성표')
 return {from:g.window.from_week,week,category,checked:questions.length,
   films:films.sort((a,b)=>a.key.localeCompare(b.key)),
   links:links.sort((a,b)=>pairId(a.a,a.b).localeCompare(pairId(b.a,b.b))),prompts}
}
