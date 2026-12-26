import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {boxOffice,sharedState,matchTitle,pickUrl,filterKeys,validateWeek} from '../assets/two-windows.mjs'
import {addDay} from '../assets/house.mjs'
import {collectWeek} from '../lib/week-proof.mjs'
const read=name=>JSON.parse(fs.readFileSync(new URL('../'+name,import.meta.url)))
const e=read('docs/assets/edition.json'),w=read('assets/week-2026-12-20.json')
const box=boxOffice(e,w)
const titles=keys=>keys.map(k=>box.films.get(k).title)
test('현재 측정본은 비공개 캐시에서 재현된다', {skip:!process.env.SAIPYO_TEST_FIXED},()=>{
 assert.deepEqual(collectWeek(process.env.SAIPYO_TEST_FIXED,e),w)
})
test('질문별 답변을 중복 없이 합쳐 시기별 두 집합을 만든다',()=>{
 assert.equal(w.checked,49);assert.equal(w.questions,41);assert.equal(w.answers,179)
 assert.equal(box.all.entries.size,471);assert.equal(box.week.entries.size,279)
 assert.equal([...box.week.entries.values()].reduce((n,c)=>n+c.n,0),791)
 for(const [key,c] of box.week.entries){
  assert.ok(c.n<=box.all.entries.get(key).n)
  assert.equal(new Set(c.questions.map(v=>v[0])).size,c.questions.length)
 }
})
test('기존 4주 집계와 마지막 주를 별도로 세어 3,160개 조합에서 검산한다',()=>{
 // This verification uses a dense row lookup, independent of the two sets.
 const a={},b={}
 for(const k of box.ids){a[k]={};b[k]={}}
 for(const v of e.links){a[v.a][v.b]=a[v.b][v.a]=v.n}
 for(const [k,counts] of w.rows){
  const [x,y]=k.split('-')
  b[x][y]=b[y][x]=counts.map(c=>c[1]).reduce((m,n)=>m+n)
 }
 let full=0,late=0,both=0,many=0,extra=0,lost=0,empty=0,one=0,pairs=0
 const get=(data,x,y)=>box.ids.filter(z=>data[x][z]&&data[y][z])
 const eligible=(data,x,y,list)=>!data[x][y]&&Object.keys(data[x]).length>1&&Object.keys(data[y]).length>1&&list.length===1
 for(const x of box.ids)for(const y of box.ids){
  if(y<=x)continue
  const all=get(a,x,y),last=get(b,x,y),before=eligible(a,x,y,all),after=eligible(b,x,y,last)
  const {short,long}=box.resolve(x,y),rev=box.resolve(y,x)
  assert.deepEqual(short.map(r=>r.k).sort(),last)
  assert.deepEqual(long.map(r=>r.k).sort(),all)
  assert.deepEqual(short.map(r=>r.k),rev.short.map(r=>r.k))
  assert.deepEqual(long.map(r=>r.k),rev.long.map(r=>r.k))
  assert.ok(last.every(k=>all.includes(k)))
  pairs++;empty+=+(all.length===0);one+=+(all.length===1)
  full+=+before;late+=+after
  if(before&&after){both++;assert.deepEqual(all,last)}
  if(before&&!after){lost++;assert.deepEqual(last,[])}
  if(after&&!before){if(a[x][y])extra++;else{many++;assert.ok(all.length>=2)}}
 }
 assert.deepEqual(box.stats,{pairs,full,late,overlap:both,extraEdge:extra,multiple:many,emptyAfter:lost,empty,one})
 assert.deepEqual([pairs,full,late,both,extra,many,lost,empty,one],[3160,433,324,108,43,173,325,1607,444])
})
test('7번방의 선물과 곤지암의 교집합 9편 가운데 한 편만 두 기간에 남는다',()=>{
 const {short,long}=box.resolve('f02','f07')
 assert.equal(long.length,9);assert.deepEqual(titles(short.map(v=>v.k)),['파묘'])
 assert.ok(long.some(v=>v.k===short[0].k))
 assert.equal(short[0].l,3);assert.equal(short[0].r,2)
 assert.equal(box.week.link('f02','f74').questions[0][0],'film-korean-best-general')
 assert.equal(box.week.link('f07','f74').questions[0][0],'film-korean-best-general-4')
 assert.equal(box.all.link('f02','f74').n,14);assert.equal(box.all.link('f07','f74').n,15)
})
test('한 주에 안 보이는 작품과 고립된 두 영화에 가짜 연결을 추가하지 않는다',()=>{
 assert.equal(box.week.near.get('f24').size,0)
 for(const k of ['f18','f39'])assert.ok(box.options(k).every(o=>o.long===0))
 assert.throws(()=>box.resolve('f19','f19'))
 assert.throws(()=>box.resolve('f00','f19'))
 for(const k of box.ids)assert.equal(box.options(k).length,79)
})
test('두 영화의 위치와 범위와 선택을 손실 없이 전하고 그 외의 데이터를 받지 않는다',()=>{
 for(const r of box.reels)for(const range of [1,4])for(const k of [null,r.k]){
  const hash=pickUrl(box,r.a,r.b,range,k)
  assert.deepEqual(sharedState(box,hash),{a:r.a,b:r.b,range,k})
 }
 for(const hash of ['#pick/2026-12-20/0202/1','#pick/1999-12-20/0207/1','#pick/2026-12-20/0207/1/02','#pick/2026-12-20/0207/4/74?private=1','#pick/2026-12-20/9801/1/01','#pick/2026-12-20/0207/1/74\n','#abc'])assert.equal(sharedState(box,hash),null)
 assert.throws(()=>pickUrl(box,'f02','f07',1,'f11'))
 assert.throws(()=>pickUrl(box,'f02','f07',5))
})
test('본 영화 제외는 내 기기에서만 적용되고 원래 후보 수와 공유 결과를 바꾸지 않는다',()=>{
 const rows=box.resolve('f02','f07',['f74'])
 assert.equal(rows.visibleLong.length,8);assert.equal(rows.long.length,9)
 assert.equal(rows.visibleShort.length,0);assert.equal(rows.short.length,1)
 assert.deepEqual(filterKeys(['f74','f74',42,'f81','__proto__','f02'],box.films),['f74','f02'])
 assert.deepEqual(filterKeys(null,box.films),[])
 assert.equal(box.resolve('f02','f07').visibleShort.length,1)
})
test('두 집계가 섞이거나 원문이 훼손되면 통과시키지 않는다',()=>{
 for(const corrupt of [z=>z.rows.pop()&&z.rows.push(z.rows[0]),z=>z.week='2026-12-27',z=>z.checked=100,z=>z.answers=0,z=>z.rows=[],z=>z.rows[0][1][0][1]=900,z=>z.rows[0][1][0][0]='bad-link',z=>z.rows[0][1].push(z.rows[0][1][0])]){
  const b=structuredClone(w)
  corrupt(b);assert.throws(()=>validateWeek(e,b))
 }
})
test('한글 초성·기호·일반 검색',()=>{
 assert.equal(matchTitle('파묘','ㅍㅁ'),true)
 assert.equal(matchTitle('7번방의 선물','7ㅂㅂ'),true)
 assert.equal(matchTitle('7번방의 선물','번방의선물'),true)
 assert.equal(matchTitle('2001: 스페이스 오디세이','2001 ㅅㅍ'),true)
 assert.equal(matchTitle('시민 케인','시대'),false)
})
test('173가지 문제의 한 바퀴, 첫 16편과 주기 경계 검증',()=>{
 const R=box.reels
 assert.equal(new Set(R.map(r=>r.a+r.b)).size,173)
 assert.equal(new Set(R.slice(0,16).map(x=>x.k)).size,16)
 for(let i=0;i<R.length;i++){
  const d=addDay('2026-12-26',i)
  assert.deepEqual(box.daily(d),box.daily(addDay(d,173)))
  assert.notEqual(box.daily(d).k,box.daily(addDay(d,1)).k,'연속 같은 영화 '+d)
 }
 assert.equal(box.daily('2027-02-31'),null)
})
