import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {boxOffice} from '../assets/two-windows.mjs'
import {panel} from '../assets/filmcut-view.mjs'
import {scarceChoice,singleDoors,comparison,scarcityEvidence} from '../assets/rare-pair.mjs'
const read=path=>JSON.parse(fs.readFileSync(new URL('../'+path,import.meta.url),'utf8'))
const e=read('docs/assets/edition.json'),w=read('assets/week-'+e.week+'.json')
const box=boxOffice(e,w)
const state={a:'f02',b:'f07',k:'f74',range:4,off:[],incoming:false}
const ordered=xs=>[...xs].sort((a,b)=>a.k.localeCompare(b.k))
function enumerate(range){
 // Deliberately count individual appearances. Do not use the degree formula
 // or the site's candidate lookup in the reference implementation.
 const rows=range===4?e.links.map(x=>[x.a,x.b,x.n]):w.rows.map(([ab,obs])=>[...ab.split('-'),obs.reduce((acc,x)=>acc+x[1],0)])
 const links=new Map()
 for(const [a,b,n] of rows){links.set(a+b,n);links.set(b+a,n)}
 const keys=e.films.map(f=>f.key).sort()
 const count=new Map(keys.map(k=>[k,0]))
 const grids=[]
 for(const a of keys)for(const b of keys)if(a<b){
  const candidates=keys.filter(k=>links.has(a+k)&&links.has(b+k))
  const min=k=>Math.min(links.get(a+k),links.get(b+k)),sum=k=>links.get(a+k)+links.get(b+k)
  candidates.sort((x,y)=>min(y)-min(x)||sum(y)-sum(x)||x.localeCompare(y))
  for(const k of candidates)count.set(k,count.get(k)+1)
  grids.push({a,b,candidates})
 }
 return {count,grids}
}
for(const range of [4,1])test(range+'주 · 모든 입력 쌍과 영화에서 노출 횟수, 저빈도 선택, 동점과 복귀를 직접 검산',()=>{
 const {count,grids}=enumerate(range)
 const singles=[]
 let changes=0,steps=0,unchanged=0,firstIsRare=0,hasFilms=0,otherThanSecond=0,half=0
 for(const {a,b,candidates:xs} of grids){
  if(!xs.length){assert.equal(scarceChoice(box,{range,a,b,k:box.ids[0]}),null);continue}
  hasFilms++
  const [first]=xs,sorted=[...xs].sort((p,q)=>count.get(p)-count.get(q)),rare=sorted[0],most=xs.find(i=>count.get(i)===count.get(sorted.at(-1)))
  if(first!==rare){
   changes++
   if(xs[1]!==rare)otherThanSecond++
   if(count.get(rare)*2<=count.get(first))half++
  }
  if(count.get(first)===count.get(rare)&&count.get(most)!==count.get(rare))firstIsRare++
  if(count.get(most)===count.get(rare))unchanged++
  for(const k of xs){
   steps++
   const d=scarceChoice(box,{range,a,b,k})
   assert.deepEqual(scarceChoice(box,{range,a:b,b:a,k}),d)
   assert.deepEqual([d.total,d.size,d.current.pairs,d.first.k,d.rare.k,d.common.k],[grids.length,xs.length,count.get(k),first,rare,most])
   if(count.get(k)===1)singles.push({a,b,k})
   if(count.get(most)===count.get(rare)){assert.equal(d.target,null);continue}
   const target=count.get(k)>count.get(rare)?rare:most
   assert.equal(d.target.k,target)
   const back=scarceChoice(box,{range,a,b,k:target,comparisonFrom:k})
   assert.equal(back.returning,true)
   assert.equal(back.target.k,k)
   assert.equal(scarceChoice(box,{range,a,b,k,off:[k]}),null)
   const without=scarceChoice(box,{range,a,b,k,off:[target],comparisonFrom:target})
   assert.equal(without.returning,false)
   assert.equal(without.current.pairs,d.current.pairs)
   assert.notEqual(without.target?.k,target)
  }
 }
 assert.deepEqual(ordered(singleDoors(box,range)),ordered(singles))
 assert.equal(grids.length,3160)
 if(e.week==='2026-12-20'){
  if(range===4)assert.deepEqual([hasFilms,steps,changes,otherThanSecond,half,firstIsRare,unchanged,singles.length],[1553,7213,925,653,602,157,471,3])
  else assert.deepEqual([hasFilms,steps,changes,firstIsRare,unchanged,singles.length],[874,2520,412,92,370,9])
 }
})
test('공통 후보를 바꾼 뒤 바로 돌아가며 첫 번째가 아닌 영화도 복구한다',()=>{
 const d=scarceChoice(box,state)
 assert.deepEqual([d.current.pairs,d.target.pairs],[91,78])
 const title=k=>box.films.get(k).title
 assert.equal(title(d.target.k),'신과함께: 죄와 벌')
 const {main,facts}=panel(box,state)
 assert.match(main,/3,160쌍 중 91쌍/)
 assert.match(main,/78쌍/)
 assert.match(facts,/14 × 13 ÷ 2 = 91쌍/)
 assert.match(facts,/인기도/)
 assert.match(facts,/GenRank.com 영화 자료/)
 assert.match(facts,/11월 29일~12월 20일/)
 assert.match(facts,/딱 한 쌍에서만 나오는 영화 3편/)
 assert.match(facts,/메멘토 × 식스 센스/)
 const k=box.resolve(state.a,state.b).long[1].k
 const other=scarceChoice(box,{...state,k})
 assert.notEqual(other.first.k,k)
 const after=panel(box,{...state,k:other.target.k,comparisonFrom:k})
 assert.match(after.main,/이전 선택으로 돌아가기/)
 assert.ok(after.main.includes('data-act="rare" data-key="'+k+'"'))
 const weekly=panel(box,{...state,range:1})
 assert.match(weekly.main,/data-act="shift"/)
 assert.doesNotMatch(weekly.main,/data-act="rare"/)
 assert.match(weekly.facts,/딱 한 쌍에서만 나오는 영화 9편/)
})
test('공유받은 표나 이미 본 영화까지 임의로 바꾸지 않는다',()=>{
 const incoming={...state,incoming:true,off:[state.k]}
 assert.equal(scarceChoice(box,incoming).target,null)
 assert.equal(comparison(box,incoming),'')
 assert.doesNotMatch(scarcityEvidence(box,incoming,'주간'),/data-act="rare-pair"/)
 for(const {a,b,k} of singleDoors(box,4)){
  const text=scarcityEvidence(box,{...state,off:[k]},'4주')
  assert.ok(!text.includes('data-act="rare-pair" data-key="'+k+'"'))
  const face=panel(box,{...state,a,b,k})
  assert.equal(face.row.k,k)
  assert.match(face.main,/이 두 편을 골라야만 나오는 후보/)
 }
 for(const change of [{k:null},{a:state.b},{range:2},{b:'zzz'},{off:[state.k]}])assert.equal(scarceChoice(box,{...state,...change}),null)
})
test('숫자의 근거를 보고 돌아갈 곳이 화면에 존재하고 받은 표에는 교체 버튼이 없다',()=>{
 const own=panel(box,state)
 assert.match(own.main,/aria-controls="rare-proof" data-act="distribution"/)
 assert.match(own.facts,/id="rare-proof"/)
 assert.match(own.facts,/data-act="back-from-proof"/)
 const shared=panel(box,{...state,incoming:true})
 assert.doesNotMatch(shared.main,/data-act="(rare|distribution)"/)
 assert.doesNotMatch(shared.facts,/data-act="(back-from-proof|rare-pair)"/)
})
