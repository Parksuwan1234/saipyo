import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {boxOffice,pickUrl,sharedState} from '../assets/two-windows.mjs'
import {panel,ticketFace,buildFront} from '../assets/filmcut-view.mjs'
import {calendar} from '../assets/pair.mjs'
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8')
const e=JSON.parse(read('docs/assets/edition.json'))
const w=JSON.parse(read('assets/week-'+e.week+'.json'))
const box=boxOffice(e,w)
const s={a:'f02',b:'f07',range:4,k:'f74',off:[],incoming:false}
const plain=html=>html.replaceAll(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim()
const refs=html=>[...html.matchAll(/href="([^"]+)"/g)].map(m=>new URL(m[1]))
test('네 주에서 한 주로 바꾸면 입장권과 근거의 숫자가 함께 바뀐다',()=>{
 const four=panel(box,s),last=panel(box,{...s,range:1})
 for(const [v,c,a,b] of [[four,9,14,15],[last,1,3,2]]){
  assert.equal(v.n,c)
  assert.equal(v.row.k,'f74')
  assert.ok(plain(v.main).includes('A와 '+a+'회 · B와 '+b+'회'))
  const rows=plain(v.facts.split('</ol>')[0])
  assert.ok(rows.includes('7번방의 선물 × 파묘'))
  assert.ok(rows.includes('곤지암 × 파묘'))
  assert.deepEqual([...rows.matchAll(/같은 답변 (\d+)회/g)].map(m=>Number(m[1])),[a,b])
  assert.ok(plain(v.facts).includes('세 편이 한 답변에 나왔다는 뜻은 아니에요'))
  assert.ok(refs(v.facts).every(u=>u.origin==='https://www.genrank.com'&&u.pathname.startsWith('/ko-kr/')&&!u.search))
 }
 const questions=v=>refs(v.facts.split('</ol>')[0]).filter(u=>u.pathname.startsWith('/ko-kr/q/')).map(q=>q.pathname)
 assert.deepEqual(questions(four),[])
 assert.deepEqual(questions(last),['/ko-kr/q/film-korean-best-general','/ko-kr/q/film-korean-best-general-4'])
 assert.match(plain(last.facts),/천만 관객 넘은 한국 영화 뭐 있어\? · 3회/)
 assert.match(plain(last.facts),/무서운 한국 공포 영화 추천해 줘 · 2회/)
})
test('후보가 없는 두 경우를 다르게 안내하고 빈 입장권은 내주지 않는다',()=>{
 const none=panel(box,{...s,k:null,b:'f18'}),hidden=panel(box,{...s,range:1,off:['f74']})
 assert.match(none.main,/사이에 놓을 한 편이 없어요/)
 assert.match(none.main,/data-act="next"/)
 assert.doesNotMatch(none.main,/data-act="shift"/)
 assert.match(none.main,/data-act="match"/)
 assert.match(hidden.main,/후보를 모두 봤어요/)
 assert.match(hidden.main,/data-act="shelf"/)
 assert.match(hidden.main,/4주 공통 9편, 마지막 한 주 공통 1편/)
 for(const v of [none,hidden]) {
  assert.equal(v.row,null)
  assert.doesNotMatch(v.main,/data-act="(invite|seen)"/)
 }
 const reroll=box.ids.find(b=>b!==s.a&&box.resolve(s.a,b).long.length>0&&!box.resolve(s.a,b).short.length)
 const noWeek=panel(box,{...s,b:reroll,k:null,range:1})
 assert.match(noWeek.main,/data-act="wide"/)
 assert.match(noWeek.main,/한 주엔 겹치지 않아요/)
})
test('자기 기기에서 본 영화라도 받은 표를 그대로 열고 필터를 적용하면 제외한다',()=>{
 for (const r of box.reels) {
  const hash=pickUrl(box,r.a,r.b,1,r.k)
  const opened={...sharedState(box,hash),incoming:true,off:[r.k]}
  const remote=ticketFace(box,opened),mine=ticketFace(box,{...opened,incoming:false})
  assert.equal(remote.row.k,r.k)
  assert.equal(remote.n,1)
  assert.equal(mine.n,0)
  assert.equal(mine.raw,remote.raw)
  assert.equal(mine.row,null)
 }
})
test('입장권·달력에는 선택한 영화와 기준 주만 남는다',()=>{
 const hash=pickUrl(box,s.a,s.b,1,s.k)
 const href=new URL(hash,'https://parksuwan1234.github.io/saipyo/cut/').href
 assert.equal(hash,'#pick/2026-12-20/0207/1/74')
 const out=calendar(box.films.get(s.k).title,'2026-12-26T21:00',href).replaceAll('\r\n ','')
 assert.ok(out.includes(href)&&out.includes('파묘')&&out.includes('20261226T120000Z'))
 assert.doesNotMatch(out,/saipyo-screened|ATTENDEE|ORGANIZER/i)
})
test('첫 화면의 정적 대체 본문과 동작 시작 상태가 일치한다',()=>{
 const fresh=buildFront(box,{...s,k:null})
 const file=read('docs/cut/index.html')
 assert.ok(file.includes(fresh.replaceAll('<button ','<button disabled data-wait ').replace('id="dataProofs"','id="dataProofs" tabindex="-1"')))
 assert.ok(file.includes('role="status"')&&file.includes('id="picks"'))
 for(const i of ['파묘','4주 공통 9편','마지막 한 주 공통 1편','입장권 만들기','출처 GenRank.com'])assert.ok(file.includes(i))
})
