import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {boxOffice} from '../assets/two-windows.mjs'
import {oneReport,withoutOne,lensHash,lensState} from '../assets/one-question.mjs'
import {trialView,headline,watchLinks,sampleLinks} from '../assets/question-view.mjs'
const data=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'))
const e=data('docs/assets/edition.json')
const w=data('assets/week-'+e.week+'.json')
const box=boxOffice(e,w), report=oneReport(box)
test('원자료에서 질문 단위로 모든 변을 다시 만들어 공통 후보 수를 전수 대조한다',()=>{
 const ids=box.ids
 function rebuild(omit) {
  const graph=new Map(ids.map(id=>[id,new Map()]))
  for (const [pair,links] of w.rows) {
   const [a,b]=pair.split('-')
   for(const [q,n] of links)if(q!==omit){
    graph.get(a).set(b,(graph.get(a).get(b)||0)+n)
    graph.get(b).set(a,(graph.get(b).get(a)||0)+n)
   }
  }
  return graph
 }
 const full=rebuild(null), pairs=[]
 for (const [i,a] of ids.entries())for(const b of ids.slice(i+1)) {
  const common=ids.filter(k=>full.get(a).has(k)&&full.get(b).has(k))
  assert.equal(report.find(a,b)?.k,common.length===1?common[0]:undefined)
  if(common.length===1)pairs.push([a,b,common[0]])
 }
 assert.equal(pairs.length,345)
 const unchanged=new Set(pairs.map(([a,b])=>a+b))
 // Eight other checked questions contained no co-mention for any pair.
 const checks=[...new Set(w.rows.flatMap(([,rows])=>rows.map(([q])=>q)))]
 assert.equal(checks.length,41)
 for (const q of [...checks,null]) {
  const g=rebuild(q);let gone=0
  for(const [a,b,k] of pairs){
   const l=g.get(a).get(k)||0,r=g.get(b).get(k)||0
   const x=withoutOne(box,a,b,k,q)
   assert.deepEqual([x.l,x.r,x.kept],[l,r,!!(l&&r)])
   if(!l||!r){unchanged.delete(a+b);gone++}
  }
  assert.equal(report.impacts.find(([id])=>q===id)?.[1]||0,gone)
 }
 assert.deepEqual(report.stable.map(x=>x.a+x.b),[...unchanged])
 assert.deepEqual([w.checked,report.fragile.length,unchanged.size],[49,334,11])
 assert.deepEqual([box.prompts.get(report.impacts[0][0]),report.impacts[0][1]],['역대 최고의 영화는?',159])
 assert.deepEqual(report.grouped[0],['f11',8])
 assert.equal(new Set(report.stable.map(x=>x.k)).size,4)
})
test('양쪽이 한 질문에 의존할 때 양쪽을 동시에 빼고 한 쌍만 센다',()=>{
 const toy={week:{link:()=>({questions:[['q1',2]]})}}
 const v=withoutOne(toy,'a','b','c','q1')
 assert.deepEqual([v.l,v.r,v.kept,v.critical],[0,0,false,['q1']])
 assert.equal(withoutOne(box,'f01','f01','f03'),null)
})
test('모든 사례에서 질문 한 개를 빼고 공유해도 같은 표가 열린다',()=>{
 for(const direct of report.sole)for(const r of [direct,report.find(direct.b,direct.a)])for(const q of [null,...r.prompts]){
  const hash=lensHash(box,r,q)
  assert.match(hash,/^#lens\/2026-12-20\/\d{4}\/\d+$/)
  const share=lensState(box,hash)
  assert.deepEqual([share.row.a,share.row.b,share.row.k],[r.a,r.b,r.k])
  assert.deepEqual(share.row.left,box.week.link(r.a,r.k).questions)
  assert.equal(share.omit,q)
  const view=trialView(box,share.row,q)
  assert.equal(view.includes('공통 후보 없음'),r.critical.includes(q))
  assert.equal((view.match(/aria-pressed="true"/g)||[]).length,q?1:0)
  assert.ok(!view.includes('undefined'))
  assert.ok(view.includes('출처 GenRank.com'))
 }
 for (const bad of ['#lens/2026-12-20/0202/0','#lens/2026-12-20/0207/3','#lens/2026-12-27/0207/0','#lens/2026-12-20/0207/1?x=1','#pick/2026-12-20/0207/1/74'])assert.equal(lensState(box,bad),null)
})
test('주간 질문 두 개가 직접 열리고 검색 주소는 제목만 담는다',()=>{
 const r=report.find('f02','f07')
 const proof=sampleLinks(box,r,r)
 assert.deepEqual([...proof.matchAll(/ko-kr\/q\/([^"]+)/g)].map(m=>m[1]),r.prompts)
 assert.ok(proof.includes('3회')&&proof.includes('2회'))
 const html=headline(box)
 assert.ok(['334쌍','345쌍','11쌍','기생충','159쌍','8쌍'].every(v=>html.includes(v)))
 const movie='빛 & 그림자 #2'
 const watch=watchLinks(movie)
 const [ott,cinema]=[...watch.matchAll(/href="([^"]+)"/g)].map(m=>new URL(m[1]))
 assert.equal(ott.searchParams.get('q'),movie)
 assert.equal(cinema.searchParams.get('query'),movie+' 영화 상영시간표')
 assert.equal(ott.hostname,'www.justwatch.com')
 assert.equal(cinema.hostname,'search.naver.com')
 assert.equal(watch.match(/referrerpolicy="no-referrer"/g).length,2)
})
