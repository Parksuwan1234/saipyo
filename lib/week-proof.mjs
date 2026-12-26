// Aggregate only a title pair, public question and observation count.
// No model response, identifier, token or prompt from a participant is shipped.
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {project} from './project.mjs'
import {pairId} from '../assets/pair.mjs'
import {validateWeek} from '../assets/two-windows.mjs'

export function collectWeek(dir, edition){
 const file=k=>JSON.parse(readFileSync(join(dir,k+'.json'),'utf8'))
 const actual=project(dir)
 if(JSON.stringify(actual)!==JSON.stringify(edition))throw Error('두 자료의 집계와 측정 주가 다릅니다.')
 const ready=file('ready')
 const graph=file('links-'+edition.week)
 const catalogue=new Map(edition.films.map(f=>[f.slug,f.key]))
 const keys=new Map(graph.nodes.filter(n=>catalogue.has(n.slug)).map(n=>[n.id,catalogue.get(n.slug)]))
 const tally=new Map()
 let answers=0, questions=0
 for (const slug of ready.questions) {
  if(!/^[a-zA-Z0-9_-]+$/.test(slug))throw Error('질문 주소 오류')
  const one=file('trace-'+edition.week+'-'+slug)
  if(one.slug!==slug||one.week!==edition.week||!Array.isArray(one.observations))throw Error('질문 식별자 오류')
  let hit=false
  for(const row of one.observations){
   const movies=Array.from(new Set(row.map(id=>keys.get(id)).filter(Boolean))).sort()
   if(movies.length<2)continue
   hit=true;answers++
   for(let i=0;i<movies.length-1;i++)for(const b of movies.slice(i+1)){
    const k=pairId(movies[i],b)
    if(!tally.has(k))tally.set(k,new Map())
    const by=tally.get(k)
    by.set(slug,1+(by.get(slug)||0))
   }
  }
  if(hit)questions++
 }
 const rows=[...tally].map(([k,by])=>[k,[...by].sort(([a],[b])=>a<b?-1:a>b?1:0)])
   .sort(([a],[b])=>a<b?-1:a>b?1:0)
 const weekly={week:edition.week,checked:ready.questions.length,questions,answers,rows}
 validateWeek(edition,weekly)
 return weekly
}
