// No live API. Changes in a NEW week in this file are test data only.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {readWindow,recompare,reprint,inspectEdition,followTicket} from '../assets/return-window.mjs'
import {boxOffice} from '../assets/two-windows.mjs'
import {release} from '../assets/recheck.mjs'
const read=f=>JSON.parse(fs.readFileSync(new URL('../'+f,import.meta.url)))
const base=read('docs/assets/edition.json')
const box=boxOffice(base,read('assets/week-'+base.week+'.json'))
const pick={a:'f02',b:'f07',k:'f74'}
const fake={...base,from:'2026-12-06',week:'2026-12-27'}
const packet=release(base,null,fake)
const noTail=k=>({...fake,films:fake.films.filter(m=>m.key!==k),links:fake.links.filter(m=>m.a!==k&&m.b!==k)})
const fresh=x=>readWindow(base,release(base,null,x))
test('발행 주가 같으면 두 번 세지 않고 갱신 방법만 안내한다',()=>{
 assert.equal(readWindow(base,{week:base.week}),null)
 assert.deepEqual(recompare(box,null,pick),{kind:'same'})
 const html=reprint(box,null,pick)
 assert.ok(html.includes(base.week)&&html.includes('출처 GenRank.com')&&!html.includes('0회'))
})
test('새 자료가 있다고 가정해 전체 수치와 선택한 영화의 근거를 표시한다',()=>{
 const next=readWindow(base,packet)
 const data=recompare(box,next,pick)
 assert.deepEqual(data.focus,[14,15])
 assert.equal(data.current.length,9)
 assert.equal(data.common.length,9)
 assert.deepEqual(data.entered,[])
 assert.deepEqual(data.left,[])
 const html=reprint(box,next,pick)
 assert.match(html,/두 기간 모두 9편/)
 assert.match(html,/2026-12-06 ~ 2026-12-27/)
 assert.match(html,/출처 GenRank[.]com/)
 assert.match(html,/A와 14회, B와 15회/)
 assert.match(html,/〈파묘〉/)
})
test('선택 작품 미관측과 실제 연결 0회를 구분하며 두 단서의 누락도 밝힌다',()=>{
 const h=fresh(noTail('f74')),v=recompare(box,h,pick)
 assert.equal(v.focus,null);assert.equal(v.measured,79)
 assert.deepEqual(v.other,['f74']);assert.deepEqual(v.left,[])
 assert.equal(v.common.length,8);assert.equal(v.current.length,8)
 assert.doesNotMatch(reprint(box,h,pick),/0회/)
 const less=fresh({...fake,links:fake.links.filter(v=>[v.a,v.b].sort().join('')!=='f02f74')})
 assert.deepEqual(recompare(box,less,pick).focus,[0,15])
 assert.deepEqual(recompare(box,less,pick).left,['f74'])
 const omitted=fresh(noTail('f02'))
 assert.equal(recompare(box,omitted,pick).kind,'unknown')
 assert.match(reprint(box,omitted,pick),/비교는 건너뜁니다/)
})
test('오래되거나 날짜가 어긋나고 훼손된 자료를 구분한다',()=>{
 for(const bad of [null,{week:'a'},{week:base.week,window:fake},{week:fake.week}, {...packet,week:'2027-01-03'},{...packet,window:{...fake,films:[...fake.films,fake.films[0]]}}])assert.throws(()=>readWindow(base,bad))
 assert.throws(()=>readWindow(base,{week:'2026-12-13'}),/stale/)
 assert.throws(()=>readWindow(base,{...packet,window:{...fake,links:[]}}),/empty/)
})
test('같은 두 사람의 새 연결이 늘면 기존 표는 바꾸지 않고 차이만 담는다',()=>{
 const before=box.resolve(pick.a,pick.b).long
 const k=box.ids.find(k=>![pick.a,pick.b].includes(k)&&!box.all.link(pick.a,k)&&!box.all.link(pick.b,k))
 const links=[...fake.links,{a:pick.a,b:k,n:1},{a:pick.b,b:k,n:1}]
 const h=fresh({...fake,links})
 assert.deepEqual(recompare(box,h,pick).entered,[k])
 assert.match(reprint(box,h,pick),/새로 연결/)
 assert.deepEqual(box.resolve(pick.a,pick.b).long,before)
})
test('확인 요청에 선택과 식별자를 넣지 않으며 지연과 실패를 구분한다',async()=>{
 const fetchPacket=x=>async (url,opts)=>{
  assert.ok(url.href.endsWith('/assets/recent.json'));assert.ok(!url.search&&!url.hash)
  assert.equal(opts.credentials,'omit');assert.equal(opts.referrerPolicy,'no-referrer')
  return {ok:true,json:async()=>x}
 }
 const check=async (get,expected)=>{
  const seen=[]
  await inspectEdition(base,k=>seen.push(k),{get,slow:5,timeout:75})
  assert.deepEqual(seen,['loading',...expected])
 }
 await check(fetchPacket({week:base.week}),['ready'])
 await check(async()=>({ok:true,status:204}),['empty'])
 await check(fetchPacket(null),['damaged'])
 await check(fetchPacket({week:'2026-11-29'}),['stale'])
 await check(fetchPacket({...packet,window:{...fake,links:[]}}),['empty'])
 await check(async()=>({ok:false}),['error'])
 await check(async()=>{throw Error('offline')},['error'])
 await check(async(...a)=>{await new Promise(r=>setTimeout(r,18));return fetchPacket(packet)(...a)},['slow','ready'])
 await check(async(_,o)=>new Promise((_,reject)=>o.signal.addEventListener('abort',()=>reject(new Error('aborted')))),['slow','timeout'])
})
test('늦은 응답이 이전 선택으로 돌아가지 않고 재확인 시에도 한 번만 요청한다',async t=>{
 let open,change,requests=0
 const gate=new Promise(r=>{open=r})
 t.mock.method(globalThis,'fetch',async()=>{requests++;return gate})
 const button={addEventListener:(type,fn)=>{if(type==='click')change=fn},setAttribute(){},removeAttribute(){}}
 const result={}
 const show=followTicket(box,button,result)
 show(pick)
 const first=change()
 await change()
 const other={...pick,k:box.resolve('f02','f07').long[1].k}
 show(other)
 open({ok:true,json:async()=>packet})
 await first
 assert.equal(requests,1)
 assert.equal(result.innerHTML,reprint(box,readWindow(base,packet),other))
 show(pick);assert.equal(result.innerHTML,reprint(box,readWindow(base,packet),pick))
})

test('빈 응답과 통신 장애를 거쳐 복구한 뒤에는 지금 선택한 영화로 비교한다',async t=>{
 let retry,calls=0
 const signal=new Set()
 const button={addEventListener:(type,fn)=>{if(type==='click')retry=fn},
  setAttribute:key=>signal.add(key),removeAttribute:key=>signal.delete(key)}
 const area={}
 const queue=[async()=>({ok:true,status:204}),async()=>{throw Error('network')},async()=>({ok:true,json:async()=>packet})]
 t.mock.method(globalThis,'fetch',()=>queue[calls++]())
 const show=followTicket(box,button,area)
 show(pick)
 await retry()
 assert.match(area.textContent,/비어/)
 assert.equal(button.textContent,'다시 시도')
 assert.equal(signal.size,0)
 await retry()
 assert.match(area.textContent,/불러오지 못/)
 assert.equal(button.textContent,'다시 시도')
 const other={...pick,k:box.resolve('f02','f07').long[1].k}
 show(other)
 await retry()
 assert.equal(calls,3)
 assert.equal(signal.size,0)
 assert.equal(button.textContent,'다시 확인')
 assert.equal(area.innerHTML,reprint(box,readWindow(base,packet),other))
})
