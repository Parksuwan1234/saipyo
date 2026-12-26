import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {boxOffice} from '../assets/two-windows.mjs'
import {tableStart,tableView,tableTurn,tableTip} from '../assets/table-light.mjs'
import {tablePicture} from '../assets/table-talk.mjs'
import {panel} from '../assets/filmcut-view.mjs'
const read=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'))
const source=read('docs/assets/edition.json')
const b=boxOffice(source,read('assets/week-'+source.week+'.json'))
const pick={a:'f02',b:'f07',range:4,k:'f74',off:[]}
const act=(s,...args)=>tableTurn(b,s,...args)
const lit=s=>act(act(s,'light','a'),'light','b')
const start=options=>tableStart(b,{...pick,...options})
const view=s=>tableView(b,s)
test('모든 두 편, 두 기간에서 두 빛이 켜진 자리와 실제 공통 영화가 같다',()=>{
 let samples=0
 for(const [i,a] of b.ids.entries())for(const c of b.ids.slice(i+1))for(const range of [1,4]){
   const s=start({a,b:c,k:null,range})
   const edges=range===1?b.week:b.all
   const expected=b.ids.filter(k=>edges.near.get(a).has(k)&&edges.near.get(c).has(k))
   const v=view(lit(s))
   assert.deepEqual(v.seats.filter(p=>p.shared).map(p=>p.k),expected)
   assert.equal(v.row?.k,edges.both(a,c)[0]?.k)
   assert.equal(v.seats.filter(p=>p.selected).length,Number(expected.length>0))
   assert.equal(v.seats.length,b.films.size)
   assert.equal(v.agreed,false)
   samples++
 }
 assert.equal(samples,b.stats.pairs*2)
})
test('한쪽만 켠 경우 결과와 합의가 없고 양쪽에서 같은 작품을 수락한 뒤만 합의한다',()=>{
 const s=start(),a=act(s,'light','a')
 assert.equal(view(a).row,null)
 assert.equal(view(a).seats.filter(p=>p.left).length,b.all.near.get('f02').size)
 assert.equal(view(a).seats.some(p=>p.right),false)
 assert.equal(act(a,'yes','b'),a)
 assert.equal(view(act(a,'light','a')).seats.some(p=>p.left),false)
 const together=act(a,'light','b'),first=act(together,'yes','a')
 assert.equal(view(first).agreed,false)
 assert.equal(view(first).visible.length,9)
 assert.equal(view(act(first,'yes','b')).agreed,true)
 assert.equal(view(act(act(first,'yes','a'),'yes','b')).agreed,false)
 assert.equal(view(act(first,'next','b')).agreed,false)
 assert.equal(view(act(act(first,'next','b'),'yes','b')).agreed,false)
 assert.notEqual(view(act(first,'next','b')).row.k,view(first).row.k)
 const last=act(first,'period')
 assert.equal(view(last).ready,true)
 assert.equal(view(last).agreed,false)
 assert.deepEqual(view(last).visible.map(x=>x.k),['f74'])
 assert.equal(view(act(last,'yes','b')).agreed,false)
 assert.deepEqual([view(last).row.l,view(last).row.r],[3,2])
})
test('선택 변경, 본 영화, 받은 표와 후보가 없는 경우를 분리한다',()=>{
 const x=act(lit(start()),'yes','b')
 assert.equal(act(x,'choose','a','f07'),x)
 assert.equal(act(x,'choose','a','f96'),x)
 const y=act(x,'choose','b','f18')
 assert.deepEqual(y.yes,{a:false,b:false})
 assert.deepEqual(y.lit,y.yes)
 assert.equal(view(lit(y)).row,null)
 const tip=tableTip(b,y,'b')
 assert.ok(tip&&b.all.both(y.a,tip).length>0)
 assert.equal(view(lit(start({range:1,off:['f74']}))).skipped,1)
 assert.equal(view(lit(start({range:1,off:['f74']}))).row,null)
 assert.equal(view(lit(start({range:1,off:['f74'],incoming:true}))).row.k,'f74')
 assert.throws(()=>start({a:'f07'}))
})
test('두 방향 좌석에 같은 작품·시기·출처를 표기하고 후보마다 GenRank 원문을 둔다',()=>{
 const t=tablePicture(b,lit(start({range:1})))
 assert.equal(t.match(/>파묘<\/a>/g)?.length,2)
 assert.match(t,/12\.20 시작 1주/)
 assert.match(t,/출처 GenRank.com/)
 assert.match(t,/함께 언급 3회/)
 assert.match(t,/딱 한 편/)
 assert.equal(t.match(/genrank\.com\/ko-kr\/q\//g)?.length,2)
 assert.match(t,/함께 언급 2회/)
 const p=panel(b,pick)
 for(const {k} of p.z.visibleLong)assert.ok(p.main.includes('aria-label="'+b.films.get(k).title+' · GenRank 원문"'))
 assert.equal(p.main.match(/class="split-card"/g)?.length,9)
})
