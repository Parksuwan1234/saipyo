import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {isoKST,addDay,isDay,house,witnesses,enumerate,readPack,challenge,relayHash,readRelay,restore,stamps} from '../assets/house.mjs'
import {playbill} from '../lib/book.mjs'
import {cuttingRoom,clue} from '../assets/splice.mjs'
import {schedule} from '../assets/souvenir.mjs'

const read=file=>readFileSync(new URL('../docs/'+file,import.meta.url),'utf8')
const data=JSON.parse(read('assets/edition.json'))
const h=house(data),m=playbill(data),room=cuttingRoom(h,m.one)
const flags=list=>new Set(list.flatMap(k=>[...h.near.get(k)]))
const count=k=>h.films.get(k).n
const name=t=>h.ids.find(i=>h.name(i)===t)

// A separate branch-and-bound reference from raw edge counts. All 80 candidates
// start eligible. No fixed lists, edition map, solution or masks from the client.
function independent(t,cap){
 const films=data.films.map(f=>f.key)
 const adj=films.map((_,i)=>new Set([i]))
 for(const e of data.links)if(e.n>=t){
  const i=films.indexOf(e.a),j=films.indexOf(e.b)
  adj[i].add(j);adj[j].add(i)
 }
 const totals=Object.fromEntries(films.map(k=>[k,0]))
 let ways=0
 const path=[]
 function branch(off,allowed){
  if(!off.length){
   assert.equal(path.length,cap)
   ways++
   for(const i of path)totals[films[i]]++
   return
  }
  if(path.length===cap)return
  // At this node, get the remaining lighters of each still-dark seat.
  const now=off.map(v=>Array.from(adj[v]).filter(i=>allowed[i])).sort((a,b)=>a.length-b.length)
  if(!now[0].length)return
  const used=new Set()
  let need=0
  for(const targets of now){
   if(targets.some(x=>used.has(x)))continue
   if(++need+path.length>cap)return
   for(const x of targets)used.add(x)
  }
  // Partition solutions by the first candidate in this branch. Earlier
  // alternatives remain excluded only for this subtree, avoiding repeats.
  const left=allowed.slice()
  for(const i of now[0]){
   left[i]=false;path.push(i)
   branch(off.filter(x=>!adj[i].has(x)),left)
   path.pop()
  }
 }
 branch(films.map((_,i)=>i),films.map(()=>true))
 return {ways,totals}
}

test('80편 전부에서 새로 분기해 각 영화가 들어가는 횟수까지 대조',()=>{
 for(const a of [m.one,m.two]){
  const ref=independent(a.t,a.minimum)
  assert.equal(ref.ways,a.wins);assert.deepEqual(ref.totals,a.counts)
 }
})
test('한 자리당 한 칸만 사용한다. 최소 편성의 하한과 상한을 각각 증명',()=>{
 for(const [t,a,span,wins,min] of [[1,m.one,1814400,38788,10],[2,m.two,2211840,2880,11]]){
  const tHouse=house(data,t),rows=witnesses(tHouse)
  const all=rows.flatMap(r=>r.keys)
  assert.equal(all.length,new Set(all).size)
  for(const row of rows){
   const expected=data.links.filter(e=>e.n>=t&&(e.a===row.seat||e.b===row.seat)).map(e=>e.a===row.seat?e.b:e.a)
   assert.deepEqual([row.seat,...expected].sort(),row.keys)
  }
  assert.equal(a.visited,span);assert.equal(a.wins,wins);assert.equal(a.minimum,min)
  assert.equal(rows.length,min);assert.equal(a.example.length,min)
  assert.equal(tHouse.floor(a.example).count,h.N)
  assert.equal(Object.values(a.counts).reduce((s,v)=>s+v,0),min*wins)
 }
 assert.deepEqual(m.one.must.map(h.name),['노팅힐'])
 assert.equal(m.two.counts[name('노팅힐')],2304)
 assert.deepEqual(m.two.must.map(h.name),['센과 치히로의 행방불명','중경삼림','헤어질 결심'])
 assert.deepEqual(h.floor([name('해리가 샐리를 만났을 때')]).count,2)
 assert.throws(()=>house(data,3));assert.throws(()=>house({...data,links:[...data.links,data.links[0]]}))
})
test('주요 발견, 동률을 고려한 언급순과 서로 만날 수 없는 두 영화',()=>{
 assert.deepEqual([m.top.lit,m.top.before,m.top.at,m.top.earliest,m.top.latest],[72,55,25,57,58])
 assert.ok(Math.min(...m.top.firstTen.map(count))>count(h.byCount[10]))
 const allowed=h.ids.filter(k=>m.one.counts[k])
 const pairs=new Set()
 enumerate(h,seq=>{for(const x of seq)for(const y of seq)if(x<y)pairs.add(x+y)})
 assert.equal(allowed.length,38);assert.equal(allowed.length*(allowed.length-1)/2-pairs.size,88)
 const x=name('8월의 크리스마스'),y=name('명량')
 assert.equal(h.link(x,y).n,1);assert.equal(m.one.counts[x],8184);assert.equal(m.one.counts[y],3320)
 assert.equal(room.analyse([x,y]).ways,0)
 const rowList=m.one.rows.filter(r=>!r.keys.includes(x)&&!r.keys.includes(y)).flatMap(r=>r.keys)
 assert.deepEqual(h.floor([x,y,...rowList]).dark.map(h.name),['곡성','추격자'])
 const doc=read('projection/index.html')
 const widget=JSON.parse(doc.split('id="pairedAtOne">')[1].split('</script>')[0])
 assert.deepEqual(new Set(Object.keys(widget.ids)),pairs)
 assert.equal(Object.values(widget.ids).reduce((s,v)=>s+v),38788*45)
})
test('언급 상위 열 편에서 3편만 바꾸는 최선의 편성 36가지 모두 실현',()=>{
 const p=room.analyse(m.top.firstTen)
 assert.equal(p.changes,3);assert.equal(p.variants,36);assert.equal(p.ways,0)
 const seen=new Set()
 for(let i=0;i<p.variants;i++){
  const op=p.fix(i)
  assert.equal(op.swaps.length,3)
  assert.equal(op.retained.filter((k,j)=>m.top.firstTen[j]===k).length,7)
  assert.equal(flags(op.retained).size,80)
  assert.equal(new Set(op.retained).size,10)
  seen.add(op.retained.slice().sort().join(','))
 }
 assert.equal(seen.size,p.variants)
 assert.throws(()=>room.analyse(['f15','f15']))
 assert.throws(()=>room.analyse(['f00']))
 assert.throws(()=>p.fix(-1))
})
test('아무 한 편으로 시작했을 때 이어질 조합 수와 교체안이 일치한다',()=>{
 const empty=room.analyse([])
 assert.deepEqual(empty.next,m.one.counts);assert.equal(empty.ways,38788)
 assert.equal(empty.variants,m.one.wins)
 for(const k of h.ids){
  const plan=room.analyse([k])
  assert.equal(plan.ways,m.one.counts[k])
  assert.equal(plan.changes,plan.ways?0:1)
  assert.equal(Object.values(plan.next).reduce((a,b)=>a+b,0),9*plan.ways)
  assert.equal(h.floor(plan.fix().full).count,80)
  assert.equal(plan.fix().retained.length,1)
 }
})
test('366일의 서로 다른 아홉 편 · 매일 단일 정답 · 단서와 추정 점등 수 일치',()=>{
 const seen=new Set(),positions=[0,0,0]
 for(let i=0;i<366;i++){
  const d=addDay(h.week,i)
  const q=challenge(h,m,d)
  assert.ok(q&&q.off.length>1);assert.equal(flags(q.start).size,80-q.off.length)
  assert.equal(flags(q.start.concat(q.answer)).size,80)
  const valid=q.options.filter(k=>flags(q.start.concat(k)).size===80)
  assert.deepEqual(valid,[q.answer]);positions[q.options.indexOf(q.answer)]++
  seen.add(q.start.slice().sort().join('.'))
  const hints=q.off.map((k,j)=>clue(h,q,j))
  assert.deepEqual(q.options.filter(k=>hints.every(row=>row.options.some(it=>it.k===k))),valid)
  for(const r of hints)for(const it of r.options)assert.equal(it.n,r.seat===it.k?0:h.link(r.seat,it.k).n)
 }
 assert.equal(seen.size,366);assert.ok(Math.min(...positions)>110)
 assert.equal(isoKST(Date.parse('2026-12-24T14:59:59Z')),'2026-12-24')
 assert.equal(isoKST(Date.parse('2026-12-24T15:00:00Z')),'2026-12-25')
 assert.equal(isDay('2027-02-29'),false)
 assert.equal(isDay('2028-02-29'),true)
 assert.equal(challenge(h,m,'bad'),null)
 const z=readPack(h,m.first)
 assert.deepEqual(z.options.map(k=>h.floor(z.start.concat(k)).count),[79,80,77])
 assert.equal(h.name(z.answer),'노팅힐')
})
test('가짜 출석, 미래·오염된 기록, 답을 섞은 주소를 복구하지 않는다',()=>{
 const today='2026-12-24',rows=[-2,-1,0,1].map(offset=>{
  const day=addDay(today,offset)
  return {day,picks:[challenge(h,m,day).answer],walk:150}
 })
 const z=restore(h,m,JSON.stringify({week:h.week,rounds:rows}),today)
 assert.equal(stamps(h,m,z,today).run,3)
 assert.equal(Object.keys(z).length,3);assert.equal(z[today].walk,0)
 assert.deepEqual(restore(h,m,'{',today),{})
 const blend=q=>restore(h,m,JSON.stringify({week:h.week,rounds:[{day:today,picks:q}]}),today)
 assert.deepEqual(blend(['f99']),{})
 assert.deepEqual(blend(z[today].picks.concat(z[today].picks)),{})
 const seq=m.one.example
 for(let n=0;n<=seq.length;n++)assert.deepEqual(readRelay(h,relayHash(h,seq.slice(0,n))),seq.slice(0,n))
 for(const hash of ['','2026-12-20/01','#relay/2026-12-20/0101','#relay/2026-12-20/00','#relay/2026-12-20/9999','#relay/2026-12-20/0102030405060708091011','#relay/2026-12-21/01','#relay/2026-12-20/01/%','<script>'])assert.equal(readRelay(h,hash),null)
})
test('연말을 넘는 열 번의 일정을 UTF-8 75바이트 이내로 접고 한국 시각·순서를 보존',()=>{
 const seq=m.one.example
 const address='https://parksuwan1234.github.io/saipyo/'
 const ics=schedule(h,seq,'2026-12-24T21:00',address,1798105300123)
 assert.ok(ics.split('\r\n').every(x=>Buffer.byteLength(x)<=75))
 const unfolded=ics.replaceAll('\r\n ','')
 const rows=unfolded.split('BEGIN:VEVENT\r\n').slice(1)
 assert.equal(rows.length,10)
 assert.equal(new Set(rows.map(x=>x.split('\r\n')[0])).size,10)
 rows.forEach((row,i)=>{
  assert.ok(row.includes('DTSTART:'+addDay('2026-12-24',7*i).replaceAll('-','')+'T120000Z'))
  assert.ok(row.includes('SUMMARY:사이표 '+(i+1)+'회 · '+h.name(seq[i])))
  assert.ok(row.includes(address+relayHash(h,seq)))
 })
 for(const date of ['2026-02-29T21:00','2026-12-26T24:00','2026-12-26T23:60'])assert.throws(()=>schedule(h,seq,date,address))
})
