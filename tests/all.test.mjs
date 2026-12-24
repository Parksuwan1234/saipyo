import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync,readdirSync,mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {booth,pairId,calendar,slotKo,startAt} from '../assets/pair.mjs'
import {latestComplete,refresh} from '../lib/update.mjs'
import {project} from '../lib/project.mjs'
const root=fileURLToPath(new URL('../docs/',import.meta.url))
const load=p=>readFileSync(p,'utf8')
const d=JSON.parse(load(join(root,'assets/edition.json')))
const {select,link,affinity,movies}=booth(d)
test('집계 결과와 원본은 분리한다',()=>{
 assert.ok(d.films.length<=80)
 assert.ok(d.links.length>0)
 assert.equal(Date.parse(d.week)-Date.parse(d.from),21*86400000)
 assert.ok(!JSON.stringify(d).match(/https?:|response_text|rank"|score"|model_id|api_key|authorization|grk_/i))
 assert.equal(new Set(d.links.map(e=>pairId(e.a,e.b))).size,d.links.length)
 for(const l of d.links){
  assert.ok(l.n>=1&&l.n<=Math.min(movies.get(l.a).n,movies.get(l.b).n))
  if(l.example){
   assert.ok(l.example.count>0&&l.example.count<=l.n)
   const page=load(join(root,'q',l.example.slug,'index.html'))
   assert.ok(page.includes('id="pair-'+pairId(l.a,l.b)+'"'))
  }
 }
})
test('12월 20일 확정 주차 실측 예시 검산',t=>{
 if(d.week!=='2026-12-20')return t.skip('다른 편성')
 assert.equal(movies.get('f40').n,96)
 assert.equal(link('f40','f13').n,49)
 assert.equal(link('f21','f13').n,19)
 const r=select('f40','f21')[0]
 assert.deepEqual(r.mid,['f13'])
 assert.equal(affinity('f40','f13'),49/120)
 assert.equal(r.low,19/99)
 assert.equal(select('f17','f25')[0].kind,'swap')
 assert.equal(select('f21','f68')[0].kind,'relay')
 assert.equal(select('f15','f77')[0].kind,'duo')
})
test('전체 좌석 조합·순서 반전·본 영화 제외·링크 일치',()=>{
 const counts={}
 for(const a of movies.keys())for(const b of movies.keys())if(b>=a){
  const r=select(a,b)[0], back=select(b,a)[0]
  if(!r){assert.equal(back,undefined);continue}
  counts[r.kind]=(counts[r.kind]||0)+1
  assert.deepEqual([...r.mid].reverse(),back.mid)
  assert.equal(r.low,back.low)
  assert.ok(r.low>0&&Number.isFinite(r.low)&&r.low<=1)
  if(r.kind!=='duo')for(const k of r.mid)assert.ok(k!==a&&k!==b)
  const [x,y]=r.mid
  const needed=r.kind==='one'?[link(a,x),link(b,x)]:r.kind==='same'?[link(a,x)]:r.kind==='duo'?[link(a,b)]:r.kind==='relay'?[link(a,x),link(x,y),link(y,b)]:[link(a,x),link(y,b)]
  assert.ok(needed.every(Boolean))
  assert.deepEqual(r.joins,needed)
  if(r.kind==='swap')assert.ok(!link(x,y))
  const avoid=new Set(r.mid),next=select(a,b,avoid)[0]
  assert.ok(!next||next.mid.every(k=>!avoid.has(k)))
 }
 console.log(counts)
 if(d.week==='2026-12-20')assert.deepEqual(counts,{one:1553,same:80,relay:1148,swap:457,duo:2})
 assert.deepEqual(select('undefined','f10'),[])
 assert.deepEqual(select('f40','f21',new Set(movies.keys())),[])
})
test('한국 시간 약속, 개행 주입 방지, 긴 한글은 75바이트 미만으로 접기',()=>{
 const x=calendar('다음 주에, 같이 봐요?'.repeat(6)+'\nATTENDEE:other','2026-12-27T21:30','https://example.org/#pick/f40/f21',0)
 assert.match(x,/DTSTART:20261227T123000Z/)
 assert.ok(!x.includes('\r\nATTENDEE:'))
 assert.ok(x.split('\r\n').every(s=>Buffer.byteLength(s)<=75))
 assert.throws(()=>calendar('','2027-02-29T20:00',''))
 assert.equal(startAt(Date.parse('2026-12-31T23:50:00+09:00')),'2027-01-01T21:00')
 assert.equal(slotKo('2027-01-01T21:00'),'1월 1일 21:00 (한국 시간)')
})
test('공개 HTML 경로·링크·메타데이터·이미지 검사',()=>{
 const files=readdirSync(root,{recursive:true}).filter(f=>f.endsWith('index.html'))
 assert.equal(files.length,d.films.length+d.prompts.length+(d.week==='2026-12-20'&&d.films.length===80?4:3))
 const unique=new Set()
 for(const f of files){
  const page=load(join(root,f))
  const title=page.match(/<title>([^<]+)<\/title>/)?.[1]
  assert.ok(title&&!unique.has(title));unique.add(title)
  assert.ok(page.includes('출처 GenRank.com')&&!page.includes('noindex')&&!page.includes('undefined')&&!page.includes('localhost'))
  assert.match(page,/<meta name="description" content="[^"]+"/)
  assert.ok(page.includes('property="og:image"'))
  const img=readFileSync(join(root,dirname(f),'share.png'))
  assert.equal(img.readUInt32BE(16),1200);assert.equal(img.readUInt32BE(20),630)
  for(const [,raw] of page.matchAll(/(?:href|src)="([^"]+)"/g)){
   if(raw.startsWith('https://')||raw.startsWith('#'))continue
   const target=resolve(root,dirname(f),raw.split('#')[0])
   const file=target.endsWith('.js')||/\.[a-z0-9]{2,5}$/i.test(target)?target:join(target,'index.html')
   assert.ok(file.startsWith(root)&&existsSync(file),f+' → '+raw)
  }
 }
})
test('유효하지 않은 인증과 중간 측정, 과다 호출, 빈 응답에서 안전하게 종료',async()=>{
 assert.equal(latestComplete({runs:[{week_start:'2026-11-29',status:'completed'},{week_start:'2026-12-06',status:'running'}]}),'2026-11-29')
 const dir=mkdtempSync(join(tmpdir(),'saipyo-units-'))
 const key=['grk','x'.repeat(24)].join('_')
 let count=0
 await assert.rejects(refresh({dir,key:'',fetcher:async()=>count++}),/KEY_REQUIRED/)
 assert.equal(count,0)
 await assert.rejects(refresh({dir,key,fetcher:async(url,init)=>{
  assert.equal(new URL(url).host,'www.genrank.com');assert.equal(init.redirect,'error');count++;return {status:429,ok:false}}}),/API_429/)
 assert.equal(count,1)
 await assert.rejects(refresh({dir,key,fetcher:async()=>({ok:true,json:async()=>({runs:[]})})}),/NO_COMPLETE_WEEK/)
 await assert.rejects(refresh({dir,key,fetcher:async()=>({ok:true,json:async()=>({echo:key})})}),/BAD_RESPONSE/)
 assert.ok(!existsSync(join(dir,'ready.json')))
})
test('동일 확정 주차 재생성은 원본 대조와 1회 발행 상태 조회로 충분',async t=>{
 if(!process.env.SAIPYO_CACHE)return t.skip('기존 공개본만으로 검사')
 const dir=resolve(process.env.SAIPYO_CACHE)
 const projected=project(dir)
 const recent=JSON.parse(load(join(root,'assets/recent.json')))
 if(projected.week===d.week)assert.deepEqual(projected,d)
 else{
  assert.equal(projected.week,recent.week)
  assert.deepEqual(projected.links.map(({a,b,n})=>({a,b,n})),recent.window.links)
 }
 const runs=JSON.parse(load(join(dir,'runs.json')))
 let count=0
 const s=await refresh({dir,key:['grk','x'.repeat(24)].join('_'),pace:0,fetcher:async u=>{
  assert.ok(u.pathname.endsWith('/runs'));count++;return {ok:true,json:async()=>runs}
 }})
 assert.equal(count,1);assert.equal(s.called,1);assert.equal(s.week,projected.week)
})
