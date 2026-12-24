import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {booth,pairId} from '../assets/pair.mjs'
import {theatre,bookmark,readShelf,setAside} from '../assets/theatre.mjs'
import {daily,riddle,puzzleId,koreanDay} from '../assets/riddle.mjs'
import {hall,instant,lab} from '../assets/cinema.mjs'

const d=JSON.parse(readFileSync(new URL('../docs/assets/edition.json',import.meta.url)))
const h=theatre(d),p=booth(d),ids=[...p.movies.keys()]
const table=ids.map(()=>ids.map(()=>0))
for(const e of d.links){
 const i=ids.indexOf(e.a),j=ids.indexOf(e.b)
 table[i][j]=table[j][i]=e.n
}

test('독립 행렬로 모든 두 영화의 중간 후보를 다시 계산한다',()=>{
 for(const t of [1,2]){
  let zero=0,none=0,many=0
  const independent=new Map(ids.map(k=>[k,[]]))
  for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
   if(table[i][j])continue
   zero++
   const matches=ids.filter((_,m)=>table[i][m]>=t&&table[j][m]>=t)
   if(!matches.length)none++
   else if(matches.length===1)independent.get(matches[0]).push(pairId(ids[i],ids[j]))
   else many++
  }
  const s=h.show(t)
  assert.equal(zero,h.zero.size)
  assert.equal(h.total-h.zero.size,d.links.length)
  assert.equal(none,s.none);assert.equal(many,s.many)
  assert.equal(s.seats.length+s.none+s.many,zero)
  assert.equal(new Set(s.seats.map(r=>r.id)).size,s.seats.length)
  for(const [k,list] of independent)assert.deepEqual(list.sort(),s.groups.get(k).map(r=>r.id).sort())
  const html=hall(d,p,h,s.order[0],ids.slice(0,2),false,t)
  assert.equal((html.match(/<use href="#chair"/g)||[]).length,s.seats.length)
  assert.equal((html.match(/<option /g)||[]).length,s.seats.length)
 }
 assert.throws(()=>h.show(0))
 for(const k of ids){
   const q=h.split(k)
   assert.equal(q.lost.length+q.kept.length,h.show().groups.get(k).length)
   assert.equal(q.gained.length+q.kept.length,h.show(2).groups.get(k).length)
   assert.ok(q.gained.every(r=>r.bridges.length>1))
 }
})
test('대표 사례와 기준 차이를 원자료에서 재현한다',t=>{
 if(d.week!=='2026-12-20')return t.skip('편성이 바뀜')
 assert.equal(h.zero.size,2689)
 assert.deepEqual([1,2].map(n=>h.show(n).seats.length),[438,326])
 assert.deepEqual([1,2].map(n=>h.show(n).order[0]),['f80','f11'])
 const focus=h.show().byId.get('f20-f68')
 assert.deepEqual([focus.k,focus.x,focus.y],['f80',6,31])
 assert.equal(h.show().groups.get('f80').length,120)
 assert.deepEqual(h.zero.get('f19-f74').bridges,[{k:'f11',x:12,y:16},{k:'f30',x:1,y:17}])
 assert.equal(h.show(2).byId.get('f19-f74').k,'f11')
 const s=h.split('f11')
 assert.deepEqual([s.kept.length,s.gained.length,s.lost.length],[14,75,43])
 assert.ok(lab(d,p,h,2).includes('89개'))
})
test('모든 빈칸에 선택지는 3개, 정답은 1개이고 두 영화의 순서와 무관',()=>{
 const answerPositions=new Set()
 for(const r of h.show().seats){
  const q=riddle(h,p,r.a,r.b)
  assert.deepEqual(q,riddle(h,p,r.b,r.a))
  assert.equal(new Set(q.choices).size,3)
  assert.ok(q.choices.every(c=>c!==r.a&&c!==r.b&&p.movies.has(c)))
  assert.deepEqual(q.choices.filter(f=>p.link(f,r.a)&&p.link(f,r.b)),[r.k])
  assert.equal(p.select(q.a,q.b)[0].mid[0],q.k)
  assert.ok(!puzzleId(q,d.week).split('/').includes(q.k))
  answerPositions.add(q.choices.indexOf(q.k))
 }
 assert.equal(answerPositions.size,3)
 assert.equal(riddle(h,p,'unknown','unknown'),undefined)
 const time=Date.parse('2026-12-24T14:59:59.999Z')
 assert.equal(koreanDay(time),'2026-12-24');assert.equal(koreanDay(time+1),'2026-12-25')
 const sequence=new Set(Array.from({length:h.show().seats.length},(_,i)=>daily(h,time+i*86400000).id))
 assert.equal(sequence.size,h.show().seats.length)
 assert.equal(daily(h,time).id,daily(h,time+1-86400000).id)
 assert.notEqual(daily(h,time).id,daily(h,time+1).id)
})
test('3,240가지 입력의 첫 결과에서 출처와 재방문 표를 검증한다',()=>{
 let count=0
 for(let i=0;i<ids.length;i++)for(const b of ids.slice(i)){
  const a=ids[i],r=p.select(a,b)[0]
  if(!r)continue
  const page=instant(d,p,h,[a,b],r)
  assert.ok(!page.includes('undefined'))
  assert.ok(page.includes('/ko-kr/c/')&&page.includes('/ko-kr/e/'))
  for(const join of r.joins)if(join.example)assert.ok(page.includes('/ko-kr/q/'+join.example.slug))
  const input={week:d.week,a,b,mid:r.mid}
  assert.deepEqual(readShelf(JSON.stringify({tickets:[input]}),p,d.week).tickets,[input])
  count++
 }
 assert.equal(count,ids.length*(ids.length+1)/2)
})
test('보관함은 중복, 잘못된 값, 과거 편성을 안전하게 걸러 낸다',()=>{
 const none={tickets:[],movies:[]}
 assert.deepEqual(readShelf('bad',p,d.week),none)
 assert.deepEqual(readShelf(JSON.stringify({tickets:[{},null,{a:[],b:'_'},{a:'<p>'}],movies:[null,'f81','false','family']}),p,d.week),none)
 let s=none
 for(const r of h.show().seats.slice(0,32)){
   const t={a:r.a,b:r.b,mid:[r.k],week:d.week}
   s=bookmark(bookmark(s,t),t)
 }
 assert.equal(s.tickets.length,24)
 s=setAside(s,[ids[0],ids[0]])
 assert.deepEqual(readShelf(JSON.stringify(s),p,d.week),s)
 assert.deepEqual(readShelf(JSON.stringify(s),p,'next'),{movies:[ids[0]],tickets:[]})
})
