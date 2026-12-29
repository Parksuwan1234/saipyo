import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {boxOffice,pickUrl} from '../assets/two-windows.mjs'
import {panel} from '../assets/filmcut-view.mjs'
import {nextDate,decodeKeepsake,keepNext,nextView,keepLine,keepsakeKey} from '../assets/next-date.mjs'
const read=f=>JSON.parse(fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'))
const data=read('docs/assets/edition.json')
const box=boxOffice(data,read('assets/week-'+data.week+'.json'))
const sample={a:'f02',b:'f07',k:'f74',off:[],incoming:false,range:4}
const view=nextDate(box,sample)
test('7번방과 곤지암을 고른 두 사람, 파묘 다음에 같이 볼 두 방향',()=>{
 assert.deepEqual(view.picks.map(x=>[box.films.get(x.k).title,x.n,x.l,x.r]),[['부산행',18,16,2],['살인의 추억',0,1,1]])
 const html=nextView(box,view,false,null)
 assert.match(html,/18회/);assert.match(html,/0회/)
 assert.match(html,/이 기간/);assert.match(html,/GenRank.com/)
 assert.equal((html.match(/data-act="pin"/g)||[]).length,2)
 assert.match(panel(box,sample).main,/다음 영화 고르기/)
 assert.doesNotMatch(panel(box,{...sample,incoming:true}).main,/data-act="preview"/)
})
test('80편 중 두 편을 고르고 매 후보에서 한 번 더 고른 결과를 독립 집계와 대조',()=>{
 const edge=new Map()
 for(const {a,b,n} of data.links){edge.set(a+b,n);edge.set(b+a,n)}
 const raw=(a,b)=>edge.get(a+b)??0
 const counts={pairs:0,one:0,tied:0,different:0,zero:0,newLast:0,steps:0,choices:0}
 for(const a of box.ids)for(const b of box.ids)if(a<b){
  const keys=box.ids.filter(k=>raw(a,k)&&raw(b,k))
  const priority=k=>Math.min(raw(a,k),raw(b,k)),sum=k=>raw(a,k)+raw(b,k)
  keys.sort((x,y)=>priority(y)-priority(x)||sum(y)-sum(x)||(x<y?-1:x>y?1:0))
  if(keys.length>=2)counts.pairs++
  for(const k of keys){
   counts.steps++
   const p=nextDate(box,{a,b,k}),rest=keys.filter(x=>x!==k)
   if(rest.length===0){assert.equal(p,null);continue}
   counts.choices++
   const values=rest.map(x=>raw(k,x))
   const max=Math.max(...values),min=Math.min(...values)
   const wanted=min===max?rest.slice(0,2):[rest[values.indexOf(max)],rest[values.indexOf(min)]]
   assert.equal(p.count,rest.length)
   assert.deepEqual(p.picks.map(v=>v.k),wanted)
   assert.deepEqual(p.picks.map(v=>v.n),wanted.map(x=>raw(k,x)))
   assert.deepEqual(nextDate(box,{a:b,b:a,k}).picks.map(v=>v.k),wanted)
   if(k!==keys[0])continue
   if(rest.length===1)counts.one++
   else if(min===max)counts.tied++
   else {counts.different++;if(!min)counts.zero++;if(wanted[1]!==rest[0])counts.newLast++}
  }
 }
 assert.deepEqual(counts,{pairs:1109,one:184,tied:32,different:893,zero:189,newLast:789,steps:7213,choices:6769})
})
test('보지 않은 후보가 없거나 하나면 두 영화가 있는 척하지 않는다',()=>{
 const keys=box.resolve(sample.a,sample.b).long.map(v=>v.k)
 const off=keys.filter(x=>x!=='f37')
 const single=nextDate(box,{...sample,off})
 assert.equal(single.count,1)
 assert.equal(single.picks.length,1)
 assert.match(nextView(box,single,true),/남은 한 편/)
 assert.equal(nextDate(box,{...sample,off:keys}),null)
 assert.equal(nextDate(box,{...sample,k:'f02'}),null)
 assert.equal(nextDate(box,{...sample,b:'f99'}),null)
 const ties=nextDate(box,{...sample,off:keys.filter(x=>!['f38','f74',keys.at(-1)].includes(x))})
 assert.equal(ties.equal,true)
 assert.match(nextView(box,ties,false),/모두 같은 횟수/)
 assert.doesNotMatch(nextView(box,ties,false),/자주 함께 나온 쪽/)
})
test('재방문은 두 출발점과 다음 한 편만 복구한다. 주소에 본 영화와 이전 후보를 싣지 않는다',()=>{
 let value=null
 const write=x=>{value=x}
 assert.equal(keepNext(box,view,'f74',[],write),null)
 assert.equal(keepNext(box,view,'f38',['f38'],write),null)
 assert.equal(value,null)
 const saved=keepNext(box,view,'f38',['f74','f37'],write)
 assert.equal(saved.saved,true)
 assert.equal(value,'#pick/2026-12-20/0207/4/38')
 const restored=decodeKeepsake(box,value,['f74','f37'])
 assert.deepEqual(restored,{a:'f02',b:'f07',k:'f38',range:4})
 assert.equal(panel(box,{...restored,off:['f74','f37']}).row.k,'f38')
 assert.match(keepLine(box,restored),/살인의 추억 입장권 열기/)
 assert.equal(decodeKeepsake(box,value,['f38']),null)
 for(const broken of [null,'',value+'x',value.replace('20/02','27/02'),value.slice(0,-3),value.replace('/38','/00'),pickUrl(box,'f02','f07',1,'f74')])assert.equal(decodeKeepsake(box,broken),null)
 assert.equal(keepLine(box,null),'')
 assert.notEqual(keepsakeKey,'saipyo-screened-v1')
 assert.doesNotMatch(value,/74|37|date|seen|time|email/)
})
test('저장 권한이 없으면 열린 창 안에서만 사용한다고 표시한다',()=>{
 const saved=keepNext(box,view,'f37',[],()=>{throw Error('denied')})
 assert.equal(saved.saved,false)
 assert.match(keepLine(box,decodeKeepsake(box,saved.value),true),/이 창에/)
})
test('새 자료 비교 안내는 다시 그리는 후보 영역 밖의 같은 위치에서 유지된다',()=>{
 const page=fs.readFileSync(new URL('../docs/cut/index.html',import.meta.url),'utf8')
 assert.equal((page.match(/id="issue-note"/g)||[]).length,1)
 assert.equal((page.match(/id="new-issue"/g)||[]).length,1)
 const first=page.indexOf('id="right"')
 const status=page.indexOf('id="issue-note"')
 assert.ok(first>0&&first<status&&status<page.indexOf('id="tryLens"'))
 assert.match(page,/id="issue-note" role="status" aria-live="polite"/)
 assert.doesNotMatch(panel(box,sample).main,/id="issue-note"/)
})
test('같은 배포판만 있으면 실제 공식 지수의 최신 날짜라고 단정하지 않는다',async()=>{
 const {reprint}=await import('../assets/return-window.mjs')
 const msg=reprint(box,null,sample)
 assert.match(msg,/사이표에 담긴 자료는 2026-12-20/)
 assert.match(msg,/GenRank.com 최신 영화 지수 보기/)
 assert.match(msg,/https:\/\/www.genrank.com\/ko-kr\/c\/content-film/)
 assert.doesNotMatch(msg,/파묘|7번방|\/0207\/|최신 자료는 2026/)
})
