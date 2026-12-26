import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {seasons} from '../assets/season.mjs'
import {readPack} from '../assets/house.mjs'
import {validateSnapshot,loadEdition} from '../assets/loader.mjs'
import {club,suggest,validSlot,weeks,guestWeek,pass,readPass,bulletin,conversation,parseList,findFilms} from '../assets/club.mjs'
import {release,stability} from '../assets/recheck.mjs'
import {mainStage,showPanel} from '../assets/booth-view.mjs'

const doc=file=>readFileSync(new URL('../docs/'+file,import.meta.url),'utf8')
const data=JSON.parse(doc('assets/edition.json'))
const c=club(data),{h,slate,examples}=c, rows=examples.options
const sampled=rows[0].choices[0].result
const slot='2027-01-09T19:30'
const byName=v=>h.ids.find(k=>h.name(k)===v)
const star=byName('노팅힐'),pin=byName('살인의 추억')
const adjacent=(a,b,n=1)=>a===b||data.links.some(e=>e.n>=n&&(e.a===a&&e.b===b||e.b===a&&e.a===b))
const near=Object.fromEntries(h.ids.map(k=>[k,h.ids.filter(x=>adjacent(k,x))]))
// Independent finite-cover decision. No mask, dominance, memoized solver or
// preset solutions. For a fixed set of retained titles, use at most the
// available number of extra slots. Always branch on the least flexible seat.
function canFill(kept,allowed,len){
 const remain=h.ids.filter(k=>!kept.some(j=>near[k].includes(j)))
 const choices=remain.map(k=>near[k].filter(j=>allowed.has(j))).sort((a,b)=>a.length-b.length)
 function branch(groups,left){
  if(!groups.length)return true
  if(left<=0||!groups[0].length)return false
  const used=new Set()
  let need=0
  for(const a of groups){
   if(a.some(z=>used.has(z)))continue
   if(++need>left)return false
   for(const k of a)used.add(k)
  }
  for(const v of groups[0])if(branch(groups.filter(r=>!r.includes(v)),left-1))return true
  return false
 }
 return branch(choices,len-kept.length)
}
function independentFrontier(titles,locked,ban){
 const pool=new Set(h.ids.filter(k=>k!==ban&&!titles.includes(k)))
 let best=-1
 const result=[]
 for(let len=10;len<=21;len++){
  const choices=[]
  let maxKeep=-1
  for(let i=1023;i>=0;i--){
   const kept=titles.filter((_,j)=>i&(1<<j))
   if(kept.length<=best||kept.length<maxKeep||kept.includes(ban)||locked.some(k=>!kept.includes(k)))continue
   if(!canFill(kept,pool,len))continue
   if(maxKeep<kept.length)choices.length=0
   maxKeep=kept.length;choices.push(kept.join(''))
  }
  if(choices.length){best=maxKeep;result.push([len,best,choices.sort()])}
  if(best===10-Number(titles.includes(ban)))break
 }
 return result
}
function inspect(titles,fixed,ban,answer){
 return answer.map(({length,kept,choices})=>{
  const signatures=choices.map(({result,swaps,extra})=>{
   assert.equal(new Set(result).size,length)
   assert.equal(result.length,length)
   assert.ok(h.ids.every(x=>result.some(j=>near[x].includes(j))))
   assert.ok(!result.includes(ban)&&fixed.every(k=>result.includes(k)))
   const keep=titles.filter(k=>result.includes(k))
   assert.equal(keep.length,kept)
   assert.equal(swaps.length,10-kept)
   assert.deepEqual(extra,result.slice(10))
   for(const z of keep)assert.equal(result.indexOf(z),titles.indexOf(z))
   for(const s of swaps){assert.equal(titles[s.at],s.old);assert.equal(result[s.at],s.replacement)}
   return keep.join('')
  })
  assert.equal(signatures.length,new Set(signatures).size)
  return [length,kept,signatures.sort()]
 })
}

test('기본, 상영 제외, 고정, 교체된 추천작의 기간별 최대 보존 묶음을 독립 해와 대조한다',()=>{
 assert.deepEqual(rows.map(r=>[r.length,r.kept,r.choices.length]),[[10,7,4],[11,8,8],[12,9,5],[13,10,1]])
 const alt=slate.slice();alt[2]=star
 const long=[35,63,19,20,73,32,47,70,53,45].map(i=>'f'+i)
 for(const [titles,fixed,ban] of [[slate,[],null],[slate,[pin],star],[slate,[pin],slate[2]],[alt,[star],null],[long,[],null]]){
  const solved=seasons(h,titles,fixed,ban).options
  assert.deepEqual(inspect(titles,fixed,ban,solved),independentFrontier(titles,fixed,ban))
 }
 assert.equal(seasons(h,long).options.length,9)
 assert.throws(()=>seasons(h,slate,[pin],pin))
 assert.throws(()=>seasons(h,slate,[star]))
 assert.throws(()=>seasons(h,slate.slice(0,9)))
 assert.throws(()=>seasons(h,Array(10).fill(star)))
})
test('한 편씩 80가지 제외 후 재편성, 고정한 10편과 모든 선택지 확인',()=>{
 for(const k of h.ids){
  const all=seasons(h,slate,[],k).options
  assert.equal(all[0].length,k===star?11:10)
  inspect(slate,[],k,all)
 }
 const locked=seasons(h,slate,slate).options
 assert.equal(locked.length,1);assert.equal(locked[0].length,13)
 assert.equal(suggest(c,slate,[pin],star).picked.length,12)
 assert.deepEqual(suggest(c,slate,[],null,11,9999).choice,rows[1].choices.at(-1))
})
test('관람자용 링크는 마지막 상영작과 시작 시각, 순서, 주차만 복원한다',()=>{
 for(const r of rows)for(const {result} of r.choices){
  for(let i=0;i<=result.length;i++){
   const path=pass(h,result,slot,i)
   assert.deepEqual(readPass(h,path),{edition:h.week,result,slot,index:i})
   assert.equal(pass(h,result,slot,i),path)
  }
 }
 const p=pass(h,sampled,slot)
 for(const v of [p+'x',p+'/',p+'?tracking=1',p.replace('2027','1999'),p.replace('01091930','02291930'),p.replace('2026-12-20','2026-12-13'),p.replace('4011','1111'),p.replace('4011','9911'),p.slice(0,-1)+'11',p.slice(0,-1)+'00'])assert.equal(readPass(h,v),null)
 assert.throws(()=>pass(h,slate,slot))
 assert.throws(()=>pass(h,sampled,slot,-1))
 assert.throws(()=>pass(h,sampled.concat(sampled),slot))
})
test('한국 시간 자정·심야, 윤년, 마지막 주 연도 넘침과 잘못된 시각',()=>{
 assert.ok(validSlot('2028-02-29T23:59'))
 for(const s of ['2027-02-29T23:59','2027-02-28T30:05','2027-04-31T07:00','2027-11-24T12:60','2027-01-09T19:30:00'])assert.ok(!validSlot(s))
 assert.throws(()=>weeks('2099-12-10T17:00',10))
 const r={slot,result:sampled},kst=s=>Date.parse(s+':00+09:00')
 for(const [day,w] of [['2026-12-25T23:50',1],['2027-01-09T23:59',1],['2027-01-10T00:00',2],['2027-01-16T21:10',2],['2027-05-01T10:00',10]])assert.equal(guestWeek(r,kst(day)),w)
})
test('같은 달력을 다시 받으면 UID가 같고 다른 모임표와 섞이지 않는다',()=>{
 const base='https://example.org/club/'
 const a=bulletin(h,sampled,slot,base,0),b=bulletin(h,sampled,slot,base,20000),other=bulletin(h,rows[0].choices[1].result,slot,base,30000)
 const uids=x=>x.split('\r\n').filter(s=>s.startsWith('UID:'))
 assert.equal(new Set(uids(a)).size,10);assert.deepEqual(uids(a),uids(b))
 assert.ok(uids(other).every(s=>!uids(a).includes(s)))
 assert.ok(a.split('\r\n').every(s=>Buffer.byteLength(s)<=75))
 assert.equal(a.match(/BEGIN:VEVENT/g).length,10)
 assert.equal(a.match(/END:VEVENT/g).length,10)
 assert.match(a,/DTSTART:20270109T103000Z/);assert.match(a,/DTSTART:20270313T103000Z/)
 const raw=a.replaceAll('\r\n ','')
 for(let i=0;i<10;i++)assert.ok(raw.includes(base+pass(h,sampled,slot,i+1)+'\r\n'))
 assert.doesNotMatch(raw,/ATTENDEE|ORGANIZER|VALARM/)
 for(const base of ['javascript:void(1)','https://example.org/#x','https://example.org/\r\nATTENDEE:x','https://user@example.org'])assert.throws(()=>bulletin(h,sampled,slot,base))
})
test('영화 80편 모두에 실제로 한 번 이상 만난 보기 한 개와 다른 보기 두 개가 있다',()=>{
 for(const k of h.ids){
  const quiz=conversation(h,[k],0)
  assert.ok(quiz)
  assert.equal(new Set(quiz.options).size,3)
  assert.ok(!quiz.options.includes(k))
  assert.deepEqual(quiz.options.filter(x=>adjacent(k,x)),[quiz.answer])
  assert.ok(quiz.pair.n>=1)
 }
 assert.deepEqual(findFilms(h,'ㄴㅌㅎ'),[star])
 assert.deepEqual(findFilms(h,'없는 가상 영화'),[])
 const raw=slate.map((k,i)=>(i+1)+'. '+h.name(k)).join('\r\n')
 assert.deepEqual(parseList(h,raw),{keys:slate,bad:[],again:[],ok:true})
 const wrong=parseList(h,raw+'\n대부\n없는 가상 영화')
 assert.equal(wrong.ok,false);assert.deepEqual(wrong.again,['대부']);assert.deepEqual(wrong.bad,['없는 가상 영화'])
})
test('상영표를 바꾸지 않고 동시 언급 두 번 이상 조건에서 누가 빠지는지 검산한다',()=>{
 for(const z of rows.flatMap(r=>r.choices)){
  const check=stability(data,data,z.result)
  const weak=h.ids.filter(k=>!z.result.some(t=>adjacent(k,t,2)))
  assert.deepEqual(check.fragile.map(v=>v.film),weak)
  assert.equal(check.once,80);assert.equal(check.twice,80-weak.length)
  for(const f of check.fragile)assert.deepEqual(z.result.filter(m=>adjacent(f.film,m)),f.shown)
 }
 const check=stability(data,data,sampled)
 assert.equal(check.twice,75)
 assert.deepEqual(check.fragile.map(z=>h.name(z.film)),['곤지암','그 시절 우리가 좋아했던 소녀','네 멋대로 해라','장화, 홍련','터미네이터 2: 심판의 날'])
})
test('다음 측정 주 가상 자료로 갱신과 이전 모임표의 분리, 사라진 영화 예외를 확인한다',()=>{
 const copy=structuredClone(data),earlier=pass(h,sampled,slot)
 copy.week='2026-12-27';copy.from='2026-12-06'
 const fresh=release(data,null,copy)
 assert.equal(fresh.week,copy.week);assert.ok(!fresh.window.prompts)
 assert.deepEqual(release(data,fresh.window,data),fresh)
 assert.deepEqual(release(data,null,data),{week:data.week})
 assert.equal(pass(h,sampled,slot),earlier)
 const missing=sampled[0]
 copy.films=copy.films.filter(k=>k.key!==missing)
 copy.links=copy.links.filter(z=>z.a!==missing&&z.b!==missing)
 const gap=stability(data,copy,sampled)
 assert.deepEqual(gap.unknown,[missing]);assert.equal(gap.once,undefined)
 assert.throws(()=>release(data,null,{...copy,links:[]}))
 assert.throws(()=>release(data,null,{...copy,week:'2027-02-02'}))
})

test('빈 결과, 네트워크와 HTTP, 주차 불일치, 누락, 내부 오류, 정상 회복을 분리한다',async()=>{
 const issue=data.week
 assert.equal(validateSnapshot(data,issue),null)
 const call=async(fetcher,ready=()=>{})=>{
  const messages=[]
  const ok=await loadEdition({issue,fetcher,notice:a=>messages.push(a),ready})
  assert.equal(ok,messages.at(-1)==='ready')
  return messages
 }
 const as=doc=>async()=>({ok:true,json:async()=>doc})
 assert.deepEqual(await call(as(data)),['ready'])
 assert.deepEqual(await call(as({...data,films:[]})),['empty'])
 assert.deepEqual(await call(as({...data,links:[]})),['empty'])
 assert.deepEqual(await call(async()=>{throw Error()}),['error'])
 assert.deepEqual(await call(async()=>({ok:false,status:503})),['error'])
 assert.deepEqual(await call(async()=>({ok:true,json(){throw Error()}})),['damaged'])
 assert.deepEqual(await call(as({...data,week:'2026-12-13'})),['stale'])
 assert.deepEqual(await call(as({...data,films:data.films.slice(1)})),['damaged'])
 assert.deepEqual(await call(as({...data,links:data.links.slice(1)})),['damaged'])
 assert.deepEqual(await call(as({...data,prompts:[]})),['damaged'])
 assert.deepEqual(await call(as(data),()=>{throw Error()}),['code'])
 let loaded
 assert.deepEqual(await call(as(data),x=>loaded=x.week),['ready'])
 assert.equal(loaded,issue)
})
test('느린 정상 응답과 10초 제한을 넘기는 응답의 동작을 단축한 시간으로 검증한다',async()=>{
 for(const stuck of [true,false]){
  const seq=[]
  const ok=await loadEdition({issue:data.week,notice:m=>seq.push(m),slow:4,deadline:stuck?25:1200,
    fetcher:(url,{signal})=>new Promise((resolve,reject)=>{
     signal.addEventListener('abort',()=>reject(Error()))
     if(!stuck)setTimeout(()=>resolve({ok:true,json:async()=>data}),20)
    }),ready:()=>seq.push('init')})
  assert.deepEqual(seq,stuck?['slow','timeout']:['slow','init','ready']);assert.equal(ok,!stuck)
 }
})
test('공개한 첫 6일 복원, 366가지 선택지, 이후 6일 이내 같은 정답과 같은 빈자리 없음',()=>{
 const rows=JSON.parse(doc('play.html').match(/id="houseData">([^<]+)/)[1]).days
 assert.deepEqual(rows.slice(0,6),['181529366822403574.041137.04','181504295980476073.110706.11','181504483680222674.130324.13','180529426872532611.154538.15','181505415968544011.356279.35','181578293668544049.281946.19'])
 const parsed=rows.map(p=>readPack(h,p))
 assert.equal(new Set(parsed.map(v=>v.options.slice().sort().join(':'))).size,366)
 assert.deepEqual([0,1,2].map(i=>parsed.filter(x=>x.options[i]===x.answer).length),[122,122,122])
 for(let i=6;i<parsed.length;i++){
   const previous=parsed.slice(i-6,i),v=parsed[i]
   assert.ok(previous.every(x=>x.answer!==v.answer&&x.off.join()!==v.off.join()))
   assert.ok(v.options.filter(k=>near[v.off[0]].includes(k)).length>=2)
 }
})
test('정적 첫 화면과 관람 입장권에 입력별 원문·주차·핵심 후속 행동이 있다',()=>{
 const html=doc('index.html')
 const render=mainStage(c,{draft:slate,locked:[],ban:null,slot,peek:false},suggest(c,slate,[],null))
 for(const value of [html,render]){
  assert.match(value,/10주로 잡으면/)
  assert.match(value,/영화 모임/)
  assert.match(value,/달력에 담기/)
  assert.match(value,/모임표 보내기/)
  assert.match(value,/종이 입장권 인쇄/)
  assert.match(value,/출처 GenRank.com/)
  assert.match(value,/2026.11.29~12.20/)
  assert.equal(value.match(/GenRank 원문 열기/g).length,10)
 }
 assert.match(html,/disabled data-wait/)
 assert.match(html,/assets\/doors.js/)
 const result=sampled
 const answer=conversation(h,result,0).answer
 const panel=showPanel(c,{slot,result},0,true,answer)
 assert.match(panel,/맞았어요/)
 assert.match(panel,/GenRank.com/)
 assert.match(panel,/ko-kr\/q\//)
 assert.ok(panel.includes('/e/'+encodeURIComponent(h.films.get(answer).slug)))
 const sitemap=doc('sitemap.xml').match(/<loc>[^<]+<\/loc>/g)
 assert.ok(sitemap.includes('<loc>https://parksuwan1234.github.io/saipyo/cut/</loc>'))
 assert.equal(sitemap.length,127)
 assert.equal(new Set(sitemap).size,127)
 assert.match(doc('play.html'),/<link rel="canonical" href="https:\/\/parksuwan1234.github.io\/saipyo\/play.html">/)
})
