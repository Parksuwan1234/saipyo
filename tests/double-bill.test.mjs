import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {boxOffice} from '../assets/two-windows.mjs'
import {addDay} from '../assets/house.mjs'
import {programme,readQuestion,questionHash,questionView,teaser} from '../assets/double-bill.mjs'
import {buildFront} from '../assets/filmcut-view.mjs'
const read=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'))
const e=read('docs/assets/edition.json'),w=read('assets/week-'+e.week+'.json'),box=boxOffice(e,w)
const deck=programme(box),card=deck.first
test('서로 다른 후보가 같은 쌍에 나온 횟수를 원자료에서 세어 모든 문제와 대조한다',()=>{
 const seen=new Set(e.links.flatMap(({a,b})=>[a+b,b+a]))
 const counts=new Map(box.ids.map(k=>[k,0]))
 const pairs=[]
 for(const [i,a] of box.ids.entries())for(const b of box.ids.slice(i+1)){
  const xs=box.ids.filter(x=>seen.has(x+a)&&seen.has(x+b))
  for(const k of xs)counts.set(k,counts.get(k)+1)
  pairs.push({a,b,xs})
 }
 assert.equal(pairs.length,deck.total)
 let active=0,left=0
 for(const {a,b,xs} of pairs){
  const row=deck.byPair.get(a+b)
  assert.equal(row,deck.byPair.get(b+a))
  const weights=xs.map(x=>counts.get(x))
  if(xs.length<2||new Set(weights).size<2){assert.equal(row,undefined);continue}
  active++
  assert.equal(row.lo.count,Math.min(...weights))
  assert.equal(row.hi.count,Math.max(...weights))
  assert.deepEqual(new Set(row.sides),new Set([row.lo,row.hi]))
  for(const o of row.sides){
   assert.ok(xs.includes(o.k))
   assert.equal(o.count,counts.get(o.k))
  }
  if(row.sides[0]===row.lo)left++
  assert.equal(readQuestion(box,questionHash(box,row)),row)
 }
 assert.equal(deck.byId.size,active)
 assert.ok(left/active>.42&&left/active<.58)
 if(e.week==='2026-12-20'){assert.equal(active,1082);assert.equal(left,538)}
})
test('첫 문제, 자료의 범위와 오답·정답 공개 순서',()=>{
 const q=questionView(box,card)
 assert.equal(q.heading,'영화 한 문제')
 assert.equal((q.body.match(/data-act="guess-film"/g)||[]).length,2)
 assert.doesNotMatch(q.body,/fq-result|data-act="watch-film"|정답은|내 선택/)
 assert.equal(questionView(box,card,'f99').body,q.body)
 const hit=questionView(box,card,card.lo.k),miss=questionView(box,card,card.hi.k)
 assert.equal(hit.heading,'맞혔어요');assert.equal(miss.heading,'아쉬워요')
 assert.deepEqual([...hit.body.matchAll(/data-act="watch-film" data-key="(f\d{2})"/g)].map(m=>m[1]),[card.lo.k,card.hi.k])
 assert.match(hit.body,/https:\/\/www.genrank.com\/ko-kr\/e\//)
 assert.match(hit.body,/시작 4주/)
 assert.match(hit.body,/실제 인기도와는 달라요/)
 if(e.week==='2026-12-20'){
  assert.equal(questionHash(box,card),'#film/2026-12-20/0478')
  for(const title of ['8월의 크리스마스','헤어질 결심','건축학개론','기생충'])assert.ok(q.body.includes(title))
  assert.match(hit.body,/2 × 1 ÷ 2 = 1쌍/)
  assert.match(miss.body,/33 × 32 ÷ 2 = 528쌍/)
 }
})
test('공유 주소의 유효 주, 영화 순서, 뒤에 붙은 값과 잘못된 번호를 확인한다',()=>{
 const link=questionHash(box,card)
 assert.match(link,/^#film\/20\d\d-\d\d-\d\d\/\d{4}$/)
 for(const x of [link+'\n',link+'?seen=f02',link.slice(0,-4)+'9999',link.slice(0,-4)+'0101',link.replace(e.week,'2001-01-01'),{},'',null])assert.equal(readQuestion(box,x),null)
 assert.equal(questionHash(box,{...card}),null)
 assert.equal(questionView(box,{}),'')
 assert.equal(questionHash(box,card),link)
})
test('연속으로 한 바퀴 돌 동안 매일 다른 문제를 주고 공유한 문제는 날짜와 무관하다',()=>{
 const set=new Set(deck.series.map(row=>row.id))
 assert.ok(!set.has(card.id)&&set.size+1===deck.byId.size)
 const actual=new Set(deck.series.map((row,i)=>deck.daily(addDay(e.week,i)).id))
 assert.deepEqual(actual,set)
 assert.equal(deck.daily(addDay(e.week,-1)),deck.series.at(-1))
 assert.equal(deck.daily('2026-02-30'),null)
 assert.equal(deck.after(deck.series.at(-1)),deck.series[0])
 const t=readQuestion(box,questionHash(box,card))
 assert.deepEqual(t.sides,card.sides)
})
test('받은 표를 가리지 않고 본 영화 표시를 문제 주소로 전달하지 않는다',()=>{
 const base={a:'f02',b:'f07',range:4,k:null,off:[],incoming:false}
 assert.match(buildFront(box,base),/data-act="ask-film"/)
 assert.equal(teaser(box,{...base,incoming:true}),'')
 assert.equal(teaser(box,{...base,off:[card.lo.k]}),teaser(box,base))
 const copy=questionHash(box,card)
 assert.equal(readQuestion(box,copy),card)
 assert.doesNotMatch(copy,/seen|vote|answer|f\d\d/)
 const q=box.resolve(card.a,card.b,[card.lo.k])
 assert.ok(q.visibleLong.every(x=>x.k!==card.lo.k))
 assert.ok(q.visibleLong.some(x=>x.k===card.hi.k))
})
