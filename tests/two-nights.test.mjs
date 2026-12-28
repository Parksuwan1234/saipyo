import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {boxOffice} from '../assets/two-windows.mjs'
import {panel} from '../assets/filmcut-view.mjs'
import {nightsView,noNights,nightsExample} from '../assets/nights-view.mjs'
import {afterSkip,inOrder,nightsCensus,nightsHash,optionsForTwo,readNights,requiredTitle,twoDates} from '../assets/two-nights.mjs'
const read=name=>JSON.parse(fs.readFileSync(new URL('../'+name,import.meta.url)))
const e=read('docs/assets/edition.json')
const box=boxOffice(e,read('assets/week-'+e.week+'.json'))
const keys=box.ids
const table=nightsCensus(box)
const pick=(a,b)=>optionsForTwo(box,a,b)
const triple=r=>r.x+':'+r.y
const title=k=>box.films.get(k).title
const slots=['2027-01-01T20:40','2027-01-02T19:10']
const now=Date.parse('2026-12-28T14:00:00Z')
// Independent of the booth rate, neighbour Set and witness calculation.
// An A-X-Y-B crosses a middle edge in exactly one orientation because
// we require A and B to have NO shared neighbour.
test('모든 두 영화에 대해 가운데 간선을 양방향으로 훑어 가능한 길과 필수작을 전수 대조한다',()=>{
 const matrix=new Map(keys.map(k=>[k,new Set()]))
 const across=[]
 for(const {a,b} of e.links){
  matrix.get(a).add(b);matrix.get(b).add(a)
  across.push([a,b],[b,a])
 }
 let blank=0,both=0,unique=0,paths=0,forced=0
 const titles=new Map()
 for(let i=0;i<keys.length;i++)for(const b of keys.slice(i+1)){
  const a=keys[i],A=matrix.get(a),B=matrix.get(b)
  const rows=pick(a,b)
  if(keys.some(k=>A.has(k)&&B.has(k))){assert.equal(rows.length,0);continue}
  blank++
  const routes=across.filter(([x,y])=>A.has(x)&&B.has(y)&&x!==b&&y!==a)
  assert.equal(rows.length,routes.length)
  assert.deepEqual(rows.map(triple).sort(),routes.map(p=>p.join(':')).sort())
  if(!routes.length)continue
  both++;paths+=routes.length
  if(routes.length===1){unique++;assert.equal(requiredTitle(rows),null)}
  if(routes.length>1){
   const counts=keys.filter(k=>routes.every(path=>path.includes(k)))
   assert.ok(counts.length<=1)
   assert.equal(requiredTitle(rows),counts[0]??null)
   if(counts.length){
    forced++
    titles.set(counts[0],(titles.get(counts[0])||0)+1)
    assert.deepEqual(afterSkip(rows,counts),[])
   }
  }
  assert.deepEqual(rows.map(triple),pick(b,a).map(p=>p.y+':'+p.x))
  for(const row of rows)assert.deepEqual(readNights(box,nightsHash(box,row)),row)
 }
 assert.deepEqual([blank,both,unique,paths,forced],[table.blank,table.both,table.unique,table.paths,table.forced])
 assert.equal(blank,box.stats.empty)
 if(table.focus)assert.equal(titles.get(table.focus.must),table.focus.hits)
})
test('12월 20일판의 모수와 필수작, 첫 조합의 세 독립 근거를 확인한다',()=>{
 assert.equal(e.week,'2026-12-20')
 assert.deepEqual([table.pairs,table.blank,table.both,table.unique,table.other,table.paths,table.forced],[3160,1607,1148,136,459,7781,556])
 assert.deepEqual([table.focus.count,table.focus.hits],[12,288])
 const {a,x,y,b}=table.focus.r
 assert.deepEqual([a,x,y,b].map(title),['매트릭스','대부','화양연화','무간도'])
 assert.deepEqual([[a,x],[x,y],[y,b]].map(([u,v])=>box.all.link(u,v).n),[5,5,30])
 assert.deepEqual([[a,x],[x,y],[y,b]].map(([u,v])=>box.week.link(u,v).n),[2,1,8])
 const {lead,story}=nightsExample(box)
 assert.match(lead,/12가지 모두/)
 for(const s of ['화양연화','1,148쌍','1,607쌍','1,012쌍','136쌍','459쌍','556쌍','288쌍','2026-11-29','2026-12-20'])assert.ok(story.includes(s))
})
test('바꿀 수 있는 첫날을 빼면 11가지, 필수작을 빼면 0. 본 영화 하나 때문에 거짓 빈칸을 만들지 않는다',()=>{
 const r=table.focus.r,rows=pick(r.a,r.b)
 assert.equal(afterSkip(rows,[r.x]).length,11)
 assert.deepEqual(afterSkip(rows,[r.x]),optionsForTwo(box,r.a,r.b,[r.x]))
 assert.equal(afterSkip(rows,[r.y]).length,0)
 assert.deepEqual(optionsForTwo(box,r.a,r.b,[r.y]),[])
 assert.equal(optionsForTwo(box,'f02','f07',box.ids).length,0)
 assert.equal(optionsForTwo(box,'f02','f02').length,0)
 assert.equal(optionsForTwo(box,'f02','f99').length,0)
 const stop=noNights(box,rows,r.y)
 assert.equal(stop.match(/<li>/g).length,12)
 assert.match(stop,/0가지/)
 assert.doesNotMatch(stop,/data-nights="(dates|share|copy|keep)"/)
})
test('직접 선택한 무간도와 파묘는 선택을 취소하지 않고 두 밤으로 이어진다',()=>{
 const state={a:'f32',b:'f74',off:[],range:4,incoming:false}
 const v=panel(box,state)
 assert.equal(v.row,null);assert.equal(v.n,0)
 for(const x of ['화양연화','기생충','data-nights="open"','무간도','파묘','2026-12-20'])assert.ok(v.main.includes(x))
 assert.doesNotMatch(v.main,/4주 공통 0편|B에 〈|data-act="invite"/)
 assert.match(panel(box,{...state,off:['f80']}).main,/본 영화 관리/)
 assert.doesNotMatch(panel(box,{...state,off:['f80']}).main,/data-nights="open"/)
 assert.doesNotMatch(panel(box,{...state,a:'f02',b:'f18'}).main,/data-nights="open"/)
})
test('공유한 표의 좌우·날짜 분리, 역순 복원, 잘못된 판과 끊어진 링크 거부',()=>{
 const r={...table.focus.r,reverse:true,unknown:'secret',off:['f07'],slot:slots[0]}
 const key=nightsHash(box,r)
 const parsed=readNights(box,key)
 assert.deepEqual(inOrder(parsed),[r.y,r.x])
 assert.deepEqual(Object.keys(parsed).sort(),['a','b','reverse','x','y'])
 assert.doesNotMatch(key,/secret|f07|2027|slot|@/)
 for(const k of ['#two/','',key+'foo',key.replace(e.week,'2026-12-13'),key.slice(0,-1)+'2',key.replace('26198032','26268032'),key.replace('26198032','26998032'),key.replace('26198032','26070132'),key+'?x=1'])assert.equal(readNights(box,k),null)
 assert.throws(()=>nightsHash(box,{...r,b:r.a}))
 assert.equal(readNights(box,'#two/2026-12-20/02070707/0'),null)
})
test('두 약속을 달력 하나에 담고 같은 날·지나간 날짜·존재하지 않는 시각은 거절한다',()=>{
 const r={...table.focus.r,reverse:true}
 const href='https://parksuwan1234.github.io/saipyo/cut/'+nightsHash(box,r)
 const s=twoDates(box,r,slots,href,now)
 assert.equal(s.match(/BEGIN:VCALENDAR/g).length,1);assert.equal(s.match(/END:VCALENDAR/g).length,1)
 assert.equal(s.match(/BEGIN:VEVENT/g).length,2);assert.equal(s.match(/END:VEVENT/g).length,2)
 assert.equal(new Set(s.match(/^UID:.+/gm)).size,2)
 assert.deepEqual(s.match(/^DTSTART:.+/gm),['DTSTART:20270101T114000Z','DTSTART:20270102T101000Z'])
 assert.ok(s.indexOf('화양연화')<s.indexOf('대부'))
 assert.equal(s.replaceAll('\r\n ','').split(href).length,3)
 assert.ok(s.split('\r\n').every(l=>Buffer.byteLength(l)<=75))
 assert.doesNotMatch(s,/ATTENDEE|ORGANIZER|VALARM|mailto:|Authorization/)
 for(const ts of [[],slots.slice().reverse(),[slots[0],'2027-01-01T23:00'],[slots[0],'2027-02-30T21:00'],['2024-02-01T19:00',slots[1]],[slots[0],'2027-01-02T24:00']])assert.throws(()=>twoDates(box,r,ts,'',now))
})
test('실제 표에는 각 영화의 두 시청 경로와 세 근거가 함께 있으며 원격 제공처에 날짜·입장권 정보를 흘리지 않는다',()=>{
 const r=table.focus.r,rows=pick(r.a,r.b)
 const html=nightsView(box,{row:r,rows,index:0,slots:slots.concat('2026-12-29'),viewing:false,fromLink:false,canShare:true})
 const hrefs=Array.from(html.matchAll(/href="([^"]+)"/g),m=>new URL(m[1]))
 const watch=hrefs.filter(u=>u.hostname!=='www.genrank.com')
 assert.equal(watch.length,4)
 assert.ok(watch.every(u=>['www.justwatch.com','search.naver.com'].includes(u.hostname)&&!u.hash&&!/202[67]|two\/|@/.test(u.href)))
 assert.ok(hrefs.every(u=>u.protocol==='https:'))
 assert.equal(html.match(/<li>/g).length,3)
 assert.ok(hrefs.filter(u=>u.pathname.startsWith('/ko-kr/q/')).length>=3)
 assert.equal(html.match(/data-nights="drop"/g).length,2)
})

test('노팅힐 예시와 이어 보기 상태가 같은 번호·다음 작품을 안내한다',()=>{
 const r=readNights(box,'#two/2026-12-20/02386415/0')
 assert.ok(r)
 assert.deepEqual([r.a,r.x,r.y,r.b].map(title),['7번방의 선물','살인의 추억','자전거 도둑','노팅힐'])
 assert.deepEqual(pick(r.a,r.b),[r])
 const args={row:r,rows:[r],index:0,slots:slots.concat('2026-12-29'),viewing:true,fromLink:'saved',saved:true}
 const html=nightsView(box,args)
 assert.match(html,/다음에 볼 영화 · 자전거 도둑/)
 assert.match(html,/이 기기에 남겨 둔 상영표/)
 assert.match(html,/data-nights="forget"/)
 assert.doesNotMatch(html,/data-nights="(keep|drop|other|flip)"|본 영화도 포함한 표/)
 const open=nightsView(box,{...args,viewing:false,fromLink:true,saved:false})
 assert.match(open,/data-nights="drop"/)
 assert.match(open,/data-nights="flip"/)
 assert.doesNotMatch(open,/이 기기에 남겨 둔 상영표/)
 const flipped=nightsView(box,{...args,row:{...r,reverse:true}})
 assert.match(flipped,/다음에 볼 영화 · 살인의 추억/)
})
