import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {club,weeks} from '../assets/club.mjs'
import {addDay,isoKST} from '../assets/house.mjs'
import {partners,tickets,dayTicket,halfURL,readHalf,savedDays,resumeNight,lastWeek} from '../assets/together.mjs'
import {answer,playHalf,strip,report,firstStudy,shareHalf} from '../assets/split-view.mjs'
import {puzzleTable} from '../assets/half-paper.mjs'
import {issueLine} from '../assets/availability.mjs'
import {ref} from '../assets/common.mjs'

const doc=p=>readFileSync(new URL('../docs/'+p,import.meta.url),'utf8')
const data=JSON.parse(doc('assets/edition.json'))
const c=club(data),{h}=c,set=tickets(h),seq=set.sequence,t0='2026-12-26'
// Derive an undirected adjacency table from the source rows independently
// of the lookup, multiset and sorting code used in the application.
const adj=Object.fromEntries(data.films.map(f=>[f.key,new Map()]))
for(const {a,b,n} of data.links){
 assert(a!==b && Number.isInteger(n) && n>0)
 assert(!adj[a].has(b))
 adj[a].set(b,n); adj[b].set(a,n)
}
const others=k=>[...adj[k].keys()].sort()
const count=(k,v)=>adj[k].get(v)||0
const side=(a,b)=>[a,b].sort().join('/')
const leftRight=new Map()
let pairs=0,common=0,single=0,adjacent=0
const keys=Object.keys(adj).sort()
for(const a of keys)for(const b of keys)if(a<b){
 pairs++
 const shared=keys.filter(k=>count(a,k)>0&&count(b,k)>0)
 if(shared.length!==1)continue
 common++
 if(Math.min(adj[a].size,adj[b].size)===1){single++;continue}
 if(count(a,b)){adjacent++;continue}
 leftRight.set(side(a,b),shared[0])
}
test('독립 집계 · 원자료에서 모든 쌍을 다시 찾고 탈락 사유와 정답을 비교한다',()=>{
 assert.deepEqual([keys.length,data.links.length,pairs,common,single,adjacent,leftRight.size],[80,471,3160,444,5,6,433])
 assert.deepEqual([set.pairs,set.unique,set.rows.length,set.separate,seq.length,set.byId.size],[3160,444,439,433,433,433])
 assert.deepEqual(new Map(seq.map(r=>[side(r.b,r.a),r.answer])),leftRight)
 for(const k of keys)assert.deepEqual(set.byFilm.get(k).slice().sort(),others(k))
 for(const n of [0,1.5,-1,NaN])assert.throws(()=>partners(h,n),RangeError)
})
test('두 사람 · A와 B 중 어느 한 장에도 두 후보가 남아야 한다',()=>{
 for(const r of seq){
  const {a,b,A,B,answer:win,options}=r
  assert.deepEqual(A.slice().sort(),others(a));assert.deepEqual(B.slice().sort(),others(b))
  assert.equal(new Set([a,b,...options]).size,5)
  assert.equal(options.length,3)
  for(const n of [a,b]){
   assert.equal(options.filter(k=>count(n,k)>0).length,2)
  }
  assert.deepEqual(options.filter(v=>count(a,v)&&count(b,v)),[win])
  assert.equal(r.left.n,count(a,win));assert.equal(r.right.n,count(b,win))
  assert.equal(count(a,b),0)
 }
})
test('한 번뿐인 연결을 지워도 같은 정답을 유지하는 기존 쌍만 센다',()=>{
 const keep=seq.filter(r=>count(r.a,r.answer)>1&&count(r.b,r.answer)>1)
 const names=rows=>new Set(rows.map(r=>h.name(r.answer)))
 assert.deepEqual(keep.map(r=>r.id).sort(),set.stable.map(r=>r.id).sort())
 assert.deepEqual([names(seq).size,keep.length,names(keep).size],[20,119,8])
 for(const [title,n,total,remain] of [['화양연화',53,120,70],['센과 치히로의 행방불명',96,24,3]]){
  const k=keys.find(x=>h.name(x)===title)
  assert.equal(h.films.get(k).n,n)
  assert.equal(seq.filter(o=>o.answer===k).length,total)
  assert.equal(keep.filter(o=>o.answer===k).length,remain)
 }
})
test('첫 문제 · 두 단서의 연결과 각각 연결된 실제 질문 예시를 보존한다',()=>{
 const r=seq[0]
 assert.deepEqual([r.id,h.name(r.a),h.name(r.b),h.name(r.answer)],['2074','동경 이야기','파묘','기생충'])
 assert.deepEqual([r.A.length,r.B.length,r.left.n,r.right.n,r.left.example.count,r.right.example.count],[29,14,3,16,1,4])
 const page=answer(c,set,r)
 for(const e of [r.left,r.right]){
  const q=c.prompts.get(e.example.slug)
  assert(q?.text)
  assert(page.includes(ref('q',q.slug)))
 }
 assert(page.includes('세 편이 같은 답변에 나왔는지는 알 수 없어요.'))
})
test('받은 표 · 866개 주소의 방향, 문제와 판이 보존되고 모임 일정과 답은 빠진다',()=>{
 for(const r of seq)for(const view of ['a','b']){
  const url=halfURL(set,r.id,view)
  assert.equal(url,'#half/2026-12-20/'+r.id+'/'+view)
  const opened=readHalf(set,url)
  assert.equal(opened.row,r);assert.equal(opened.side,view)
  assert.equal(opened.row.options,r.options)
 }
 for(const s of ['a','b']){
  const html=shareHalf(c,seq[0],s,'https://example.com/'+halfURL(set,'2074',s))
  assert(!html.includes('2026-12-26T'));assert(!html.includes('#show/'))
  assert(!html.includes(s==='b'?'동경 이야기':'파묘'))
 }
 const id='#half/2026-12-20/2074/a'
 for(const v of [id+'#',id+'?key',id+'/',id+'&x',id+'%0a',id.slice(0,-1)+'c',id.replace('2074','0000'),id.replace('20/','13/'),null])assert.equal(readHalf(set,v),null)
 assert.throws(()=>halfURL(set,'2074','x'),RangeError)
 assert.throws(()=>halfURL(set,'9999','b'),RangeError)
})
test('자정과 순환 · 첫 20일 정답이 모두 다르고 433일 사이에 연달아 같은 답이 나오지 않는다',()=>{
 const before=Date.parse('2026-12-25T14:59:59.999Z')
 assert.equal(dayTicket(set,isoKST(before)),seq.at(-1))
 assert.equal(dayTicket(set,isoKST(before+1)),seq[0])
 assert.equal(dayTicket(set,'2026-02-29'),null)
 assert.equal(new Set(seq.slice(0,20).map(r=>r.answer)).size,20)
 for(const [i,r] of seq.entries()){
  assert.equal(dayTicket(set,addDay(t0,i)),r)
  assert.equal(dayTicket(set,addDay(t0,i+433)),r)
  assert.notEqual(seq[(i+1)%seq.length].answer,r.answer)
 }
})
test('수첩 · 날짜 중복, 미래, 형식 오류를 거르고 기기별 최대 90일만 남긴다',()=>{
 const days=Array.from({length:110},(_,i)=>addDay(t0,i-109))
 const saved=savedDays(set,[t0,'2027-01-01','2026-02-29',null,...days,7,t0],t0)
 assert.deepEqual(saved,days.slice(-90))
 assert.deepEqual(savedDays(set,{day:t0},t0),[])
 const w=lastWeek(set,[t0,addDay(t0,-8)],t0)
 assert.equal(w.length,7)
 assert.equal(w.filter(z=>z.done).length,1)
 assert.equal(w.at(-1).row,seq[0])
})
test('다음 회차 · 한국 시각 당일, 이전 누락 회차, 중복 도장, 시즌 종료',()=>{
 const p={slot:t0+'T20:00',result:keys.slice(0,10)}
 const nights=weeks(p.slot,p.result.length)
 const clock=s=>Date.parse(s+'T23:15:00+09:00')
 const resume=(d,m)=>resumeNight(p,m,clock(d))
 assert.equal(resume(t0,[]).kind,'오늘 볼 영화')
 assert.equal(resume(t0,[1,2,2,0,100]).when,nights[2])
 assert.equal(resume(addDay(t0,1),[]).index,2)
 assert.equal(resume(addDay(t0,14),[1,3]).index,4)
 assert.equal(resume(addDay(t0,70),[1,3]).index,2)
 assert.equal(resume(addDay(t0,70),[1,3]).kind,'놓친 입장권')
 assert.equal(resume(addDay(t0,71),nights.map((_,i)=>i+1)).done,true)
})
test('근거표 · 모든 줄의 실제 출처 세 편과 분류, 강조 여부, 표 식별자 검사',()=>{
 const csv=puzzleTable(c,set)
 assert(csv.startsWith('\uFEFF"판"'))
 const rows=csv.slice(1).trimEnd().split('\r\n')
 assert.equal(rows.length,seq.length+1)
 for(const [i,line] of rows.slice(1).entries()){
  const cols=[...line.matchAll(/"((?:[^"]|"")*)"(?:,|$)/g)].map(m=>m[1].replaceAll('""','"'))
  assert.equal(cols.length,16)
  assert(!cols.some(z=>/^[\s]*[=+@-]/.test(z)))
  const r=seq[i]
  assert.deepEqual(cols.slice(0,5),[String(i+1),'표 '+r.id,h.name(r.a),h.name(r.b),h.name(r.answer)])
  assert.equal(cols[9],r.stable?'예':'아니오')
  assert.deepEqual(cols.slice(12),[...[r.a,r.b,r.answer].map(k=>ref('e',h.films.get(k).slug)),ref('c',data.category)])
 }
})
test('정적 판과 새 창 · 원문, 예외 안내, 한쪽 보기, 대조표가 모두 남는다',()=>{
 const r=seq[0],home=doc('index.html')
 for(const s of [strip(c,set),firstStudy(c,set),report(c,set),answer(c,set,r),playHalf(c,set,r,'a',{opened:true}),issueLine('empty',true)]){
  assert(!/undefined|NaN|\[object Object\]/.test(s))
 }
 for(const txt of ['3,160쌍','433쌍','119쌍','120쌍','센과 치히로의 행방불명','화양연화','두 표의 관찰 기록','자료를 불러오는 중'])assert(home.includes(txt),txt)
 assert(home.includes(halfURL(set,r.id,'a')))
 assert(!playHalf(c,set,r,'a').includes('파묘'))
 assert(!playHalf(c,set,r,'b').includes('동경 이야기'))
 assert(playHalf(c,set,r,'a',{opened:true}).includes('파묘'))
 assert(issueLine('error',true).includes('data-demo="ok"'))
 assert(!issueLine('empty',false).includes('data-demo'))
})

import {pass,readPass,suggest} from '../assets/club.mjs'
import {fromShelf,fromLatest,addBill,myBookings} from '../assets/shelf.mjs'
const programme=suggest(c,c.slate,[],null).choice.result
const ticket=(k,mark=0)=>pass(h,programme,addDay(t0,k)+'T21:00',mark)
test('보관함 · 검증된 상영표 여덟 개만 남기고 다시 보관하면 앞으로 옮긴다',()=>{
 const saved=new Map()
 for(let i=0;i<10;i++)addBill(saved,ticket(i),[1])
 assert.equal(saved.size,8)
 assert(!saved.has(ticket(1)))
 addBill(saved,ticket(2),[1,2])
 assert.equal(saved.size,8)
 const rows=fromLatest(h,saved,Date.parse(t0))
 assert.equal(rows[0].key,ticket(2))
 assert.equal(rows[0].next.index,3)
 assert.equal(readPass(h,rows[0].link).index,3)
 assert.equal(rows[1].key,ticket(9))
 assert.equal(rows[0].link,ticket(2,3))
 assert.equal(rows[1].link,ticket(9,2))
 const page=myBookings(c,saved,false)
 assert.equal((page.match(/<li>/g)||[]).length,8)
 assert(!/undefined|NaN/.test(page))
 assert(!page.includes('marks'))
})
test('보관함 · 외부 주소나 파손된 관람 기록은 렌더링하지 않는다',()=>{
 const rows=[{key:ticket(0,2),marks:[]},{key:ticket(0)+'?a',marks:[2]},{key:'https://example.com/',marks:[]},
  {key:ticket(1),marks:[0,1,11,1,null,'3',-1,2.1,2]},{key:ticket(3),marks:'3'},null]
 for(const pack of [{edition:'2026-01-01',bills:rows},null,0,{edition:h.week,bills:true}]){
  assert.equal(fromShelf(h,pack).size,0)
 }
 const saved=fromShelf(h,{edition:h.week,bills:rows})
 assert.deepEqual([...saved.entries()],[[ticket(1),[1,2]]])
 assert(!myBookings(c,saved,true).includes('https://example.com/'))
 const done=new Map([[ticket(9),programme.map((_,i)=>i+1)]])
 assert.equal(fromLatest(h,done)[0].next.done,true)
 assert(!myBookings(c,done,true).includes('undefined'))
})
