import {home,shelfTag} from '../assets/cinema.mjs'
import {theatre} from '../assets/theatre.mjs'
import {readFileSync as read,writeFileSync as write,existsSync,cpSync,mkdirSync} from 'node:fs'
import {resolve,join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {Resvg} from '@resvg/resvg-js'
import {project} from './project.mjs'
import {booth} from '../assets/pair.mjs'
import {esc,ext,ref,stamp,ico,paired,ticketInner,legend} from '../assets/common.mjs'
const base=resolve(dirname(fileURLToPath(import.meta.url)),'..')
const dest=join(base,'docs')
const cache=process.env.SAIPYO_CACHE?resolve(process.env.SAIPYO_CACHE):join(base,'.private-cache')
const src=p=>join(base,p)
const txt=p=>read(src(p),'utf8')
const save=(p,body)=>{const file=join(dest,p);mkdirSync(dirname(file),{recursive:true});write(file,body)}
const site=new URL(process.env.SITE_URL||'https://parksuwan1234.github.io/saipyo/')
if(site.protocol!=='https:'||site.username||site.password||site.search||site.hash||!site.href.endsWith('/'))throw Error('SITE_URL에 /로 끝나는 HTTPS 주소가 필요합니다.')
const paths=[]
const oldData=()=>JSON.parse(txt('docs/assets/edition.json'))
const data=existsSync(join(cache,'ready.json'))?project(cache):oldData()
if(data.films.length===0||!data.links.length||!data.week)throw Error('확정 자료를 찾지 못했습니다.')
const {movies,select,link}=booth(data)
const chart=theatre(data)
const ids=[...movies.keys()]
const name=x=>movies.get(x).title
const def=['f20','f68'].map((x,i)=>movies.has(x)?x:ids[i])
const supplied=[def,['f19','f74'],['f40','f22'],['f46','f74']].filter(ab=>ab.every(k=>movies.has(k)))
const art=txt('assets/duet.svg').replace(/<style>[\s\S]*?<\/style>/,'').replace(/^<svg[^>]*>|<\/svg>\s*$/g,'')
const relative=path=>'../'.repeat(path.split('/').filter(Boolean).length)||'./'
const ogFonts={loadSystemFonts:false,fontFiles:[src('assets/type/bill.ttf')],defaultFontFamily:'Black Han Sans'}
function poster(path,title,sub){
 const lines=[]
 for(let s of title.split('\n')){
   while(s.length>13){let pos=s.lastIndexOf(' ',13);if(pos<6)pos=13;lines.push(s.slice(0,pos));s=s.slice(pos).trim()}
   if(s)lines.push(s)
 }
 let labels=lines.slice(0,4)
 if(lines.length>4)labels[3]+='…'
 const font=labels.length>=3?49:57
 const titleY=299-(labels.length-1)*font/2
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="630">
 <rect width="1200" height="630" fill="#f7f2df"/><rect x="20" y="20" width="1160" height="590" fill="none" stroke="#24231e" stroke-width="3"/>
 <g fill="#1c211d" font-family="Black Han Sans">
 <text x="70" y="115" font-size="45" fill="#c03921">사이표</text>
 ${labels.map((s,i)=>`<text x="68" y="${titleY+i*font*1.19}" font-size="${font}" letter-spacing="-1.6">${esc(s)}</text>`).join('')}
 <text x="70" y="510" font-size="25" fill="#20564e">${esc(sub)}</text><text x="70" y="553" font-size="19">출처 GenRank.com · ${data.week} 시작 주 기준</text>
 </g><g transform="translate(615 137) scale(.85)">${art}</g></svg>`
 const out=new Resvg(svg,{font:ogFonts}).render().asPng()
 save(path+'share.png',out)
}
function head(path,title,desc){
 const root=relative(path)
 const url=new URL(path,site).href
 paths.push(url)
 return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="referrer" content="no-referrer">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><meta name="theme-color" content="#f7f2df">
<link rel="canonical" href="${url}"><meta property="og:locale" content="ko_KR"><meta property="og:type" content="website"><meta property="og:site_name" content="사이표"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${url}share.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:url" content="${url}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${root}assets/mark.svg" type="image/svg+xml"><link rel="preload" as="font" type="font/woff2" href="${root}assets/type/bill.woff2" crossorigin>
<link href="${root}assets/style.css" rel="stylesheet"><link href="${root}assets/cinema.css" rel="stylesheet"></head><body>
<header class="bar"><div class="bar-left"><a class="word" href="${root}"><img src="${root}assets/mark.svg" alt="" width="46" height="37"><span>사이표</span></a><span class="brand-en" lang="en">SAIPYO<br>CINEMA FOR TWO</span></div><nav class="nav" aria-label="바로 가기">${path===''?'<button id="daily">오늘의 빈칸</button><button data-shelf aria-haspopup="dialog">'+shelfTag+' 보관함 <b id="savedN">0</b></button>':''}<a href="${root}program/">영화 목록</a><button id="how" aria-haspopup="dialog">${ico('help',17)}고르는 법</button></nav></header>`
}
function foot(path){
 const r=relative(path)
 return `<footer><div class="foot-top"><span>사이표 · 두 사람을 위한 작은 영화관</span><span><button class="foot-help" data-info>고르는 법</button><a href="${r}program/#questions">질문별 영화</a><a href="${r}credits/">제작과 출처</a></span></div></footer>
 <dialog id="about" aria-labelledby="aboutTitle"><div class="dhead line"><h2 id="aboutTitle">사이표는 어떻게 고르나요?</h2><button class="close" data-close aria-label="닫기">${ico('close')}</button></div><div class="modalbody">${legend(data)}</div></dialog>
 <script src="${r}assets/nav.js" defer></script></body></html>`
}
function page(p,title,desc,h,sub,main){
 save(p+'index.html',head(p,title,desc)+'<main>'+main+'</main>'+foot(p))
 poster(p,h,sub)
}
const seatHref=(aa,bb)=>'#pick/'+aa+'/'+bb
const examples=supplied.slice(1).map(([a,b])=>`<a href="${seatHref(a,b)}">${paired(movies.get(a),movies.get(b))} ${ico('right',16)}</a>`).join('')
const start=home(data,booth(data),chart,def,examples)+`
 <section id="quiz" tabindex="-1" aria-label="사이표 빈칸 상영회" hidden></section>
 <section id="screening" tabindex="-1" hidden aria-label="오늘의 사이표"></section>
 <noscript><p>영화를 바꿔 보려면 자바스크립트가 필요합니다. <a href="program/">영화별 연결과 질문은 편성표에서 읽을 수 있습니다.</a></p></noscript>
 <dialog id="films" aria-labelledby="pickTitle"><div class="dhead"><div class="line"><h2 id="pickTitle">영화 고르기</h2><button data-close class="close" aria-label="닫기">${ico('close')}</button></div><input type="search" id="search" autocomplete="off" aria-label="영화 제목 검색" placeholder="제목이나 초성으로 찾기" maxlength="60"><p class="resultCount" aria-live="polite"></p></div><div id="options"></div></dialog>
 <dialog id="sharing" aria-labelledby="shareHeading"><div class="dhead line"><h2 id="shareHeading">초대장</h2><button data-close class="close" aria-label="닫기">${ico('close')}</button></div><div class="modalbody" id="shareBox"></div></dialog>
 <div id="announce" role="status"></div>
 <script src="assets/qr.js" defer></script><script src="assets/failsafe.js" defer></script><script type="module" src="assets/app.mjs"></script>`
page('','사이표 · 두 영화 사이의 빈칸 퀴즈와 영화 초대장','두 영화 사이를 잇는 한 편을 퀴즈 초대장으로 건네세요. GenRank 영화 80편의 동시 언급으로 만든 좌석도에서 한 편을 가려 보고, 약속을 정하고, 다음 주 표를 저장하세요.','우리 사이, 빈칸 하나.\\n어떤 영화일까?'.replace('\\n','\n'),'둘이서 고르는 오늘의 영화 퀴즈',start)
const index=(choices)=>`<ul class="indexlist">${choices.map(([url,title])=>`<li><a href="${url}">${esc(title)}<span>↗</span></a></li>`).join('')}</ul>`
const programTitle=`둘이서 고를 수 있는 영화 ${data.films.length}편`
const program=`<section class="index-heading"><div class="eyebrow">SAIPYO &nbsp; / &nbsp; PROGRAM</div><h1>${programTitle}</h1>
 <p>오늘은 어떤 영화를 좋아한다고 말하고 싶나요? 제목을 누르면 함께 언급된 영화와 연결된 질문을 볼 수 있습니다.</p><div class="by">${stamp(data)}</div></section>
 ${index(data.films.map(f=>['../film/'+f.key+'/',f.title]))}
 <section class="listing" id="questions"><h2>영화를 꺼내는 질문</h2>
 <p class="fine">${data.week} 시작 주에 확인한 ${data.checked}개 질문 중 이 극장의 영화가 한 답변에 두 편 이상 등장한 ${data.prompts.length}개입니다. ${ext(ref('c',data.category),'출처 GenRank.com')}</p>
 ${index(data.prompts.map(q=>['../q/'+q.slug+'/',q.text]))}</section>`
page('program/','영화 및 시네마 · 사이표 편성표',programTitle+'과 AI 서비스에 물어본 영화 질문을 고릅니다.',programTitle,'영화별 · 질문별 편성표',program)
for(const film of data.films){
 const p='film/'+film.key+'/'
 const next=select(film.key,film.key).slice(0,3)
 const near=next.map(r=>name(r.mid[0])).join(', ')
 const amount=chart.show().groups.get(film.key)
 const strongCount=chart.show(2).groups.get(film.key).length
 const example=amount[0]
 const impact=`<section class="listing dossier"><div class="eyebrow">SCREEN 01 &nbsp; / &nbsp; 한 편만 지운다면</div>
 <h2>${esc(film.title)}의 자리</h2><p>네 주 동안 이 영화가 언급된 답변은 <b>${film.n}개</b>입니다. 서로 같은 답변에 한 번도 나오지 않은 ${chart.zero.size.toLocaleString('ko-KR')}쌍 중 이 한 편만이 각각과 함께 등장한 쌍은 <b>${amount.length}개</b>입니다. 두 작품과 각각 두 번 이상 나와야 한다면 이 영화만 기준을 충족하는 쌍은 <b>${strongCount}개</b>입니다.</p>
 ${example?`<p>예를 들어 ${ext(ref('e',movies.get(example.a).slug),name(example.a))}와 ${ext(ref('e',movies.get(example.b).slug),name(example.b))}는 함께 나온 적이 없지만, 이 영화와는 각각 ${example.x}회, ${example.y}회 나왔습니다.</p>
 <a class="outline" href="../../#quiz/${example.a}/${example.b}/${data.week}">두 작품 사이 빈칸 열기 ${ico('right',15)}</a>`:'<p>이 영화로 이어지는 다른 조합은 있을 수 있습니다. 다른 중간 영화가 한 편이라도 더 있으면 이 숫자에서 빠집니다.</p>'}
 <div class="by">${stamp(data)} · ${ext(ref('e',film.slug),'GenRank 영화 원문 ↗')} · 고른 ${data.films.length}편 안에서 계산한 사이표의 지표입니다.</div></section>`
 const related=next.map(r=>{const k=r.mid[0],e=r.joins[0];return `<div class="proof"><div class="line"><strong><a href="../../film/${k}/">${esc(name(k))}</a></strong><em>함께 ${e.n}회</em></div><p>출처 GenRank.com · ${ext(ref('e',movies.get(k).slug),name(k)+' ↗')}${e.example?' · '+ext(ref('q',e.example.slug),'해당 질문 ↗'):''}</p><p><a href="../../${seatHref(film.key,k)}">두 영화 사이표 뽑기</a>${e.example?` · <a href="../../q/${e.example.slug}/">최근 한 주의 사례 보기</a>`:''}</p></div>`}).join('')
 const content=`<section class="index-heading"><div class="eyebrow">SAIPYO &nbsp; / &nbsp; ${film.key.toUpperCase()}</div><h1>${esc(film.title)}</h1>
 <p>이 영화를 고른 사람과 함께 볼 다음 작품을 찾아보세요. 네 주 동안 ${esc(film.title)} 언급이 있는 답변을 기준으로 다른 영화와의 관계를 살폈습니다.</p>
 <div class="by">${stamp(data)} · ${ext(ref('e',film.slug),'영화별 원문')}</div><a class="solid" href="../../#pick/${film.key}/_">첫 번째 자리로 고르기 ${ico('right')}</a></section>
 <section class="listing"><h2>같은 답변에 나온 영화</h2><p class="fine">각 영화와 한 답변에 함께 등장한 건수입니다. 사이표의 보정 점수로 고른 세 편까지 표시합니다.</p><br>${related||'이 기간에 연결된 작품이 없습니다.'}<p class="by">${stamp(data)}</p></section>${impact}`
 page(p,film.title+'과 함께 볼 다음 영화 · 사이표',film.title+'을 좋아한다면 '+near+' 등 같이 언급된 영화에서 오늘의 후보를 고르세요.',film.title,'이 영화를 좋아한다면?',content)
}
for(const q of data.prompts){
 let [a,b]=q.pair.pair.split('-')
 const label=name(a)+' × '+name(b)
 const noted=data.links.filter(e=>e.example?.slug===q.slug)
 const examplesOf=noted.map(e=>`<div class="proof" id="pair-${[e.a,e.b].sort().join('-')}"><div class="line"><strong><a href="../../${seatHref(e.a,e.b)}">${esc(name(e.a))} × ${esc(name(e.b))}</a></strong><em>${e.example.count}회</em></div></div>`).join('')
 const content=`<section class="index-heading"><div class="eyebrow">SAIPYO &nbsp; / &nbsp; QUESTION</div><h1>${esc(q.text)}</h1>
 <p>${data.week} 시작 주의 AI 답변 중 <a href="../../film/${a}/">${esc(name(a))}</a>과 <a href="../../film/${b}/">${esc(name(b))}</a> 두 작품이 함께 나온 답변은 ${q.pair.count}개입니다.</p>
 <div class="by">${ext(ref('q',q.slug),'출처 GenRank.com')} · 최근 한 주의 질문 사례 · ${ext(ref('e',movies.get(a).slug),name(a))} · ${ext(ref('e',movies.get(b).slug),name(b))}</div>
 <a class="solid" href="../../${seatHref(a,b)}">두 편으로 사이표 뽑기 ${ico('right')}</a></section>
 <section class="listing"><h2>서로 다른 두 수치</h2><p>이 질문을 포함해 영화 분류의 전체 질문을 네 주에 걸쳐 집계하면 두 작품은 한 답변에서 총 ${link(a,b).n}회 함께 등장했습니다. 위 숫자는 그중 한 주의 특정 질문에만 해당합니다.</p><div class="by">${stamp(data)}</div></section>
 ${examplesOf?'<section class="listing"><h2>이 질문에서 만난 두 편</h2><p class="fine">'+data.week+' 시작 주에 한해 예시로 고른 영화 쌍입니다. 아래 횟수는 최근 한 주의 이 질문만 집계합니다. '+ext(ref('q',q.slug),'출처 GenRank.com')+'</p><br>'+examplesOf+'</section>':''}`
 page('q/'+q.slug+'/',q.text+' · 사이표',label+' — 이 질문에 두 영화가 함께 언급된 횟수와 또 하나의 작품을 찾아보세요.',q.text,'이번 주의 질문으로 사이표 뽑기',content)
}
page('credits/','제작과 출처 · 사이표','사이표의 영화 선정 방법, AI 사용 범위, 데이터와 글꼴의 출처를 확인하세요.','사이표를 만든 방법','두 사람을 위한 작은 영화관',
`<section class="index-heading"><h1>제작과 출처</h1><p>각자 한 편씩 골라, 본 영화는 빼고 오늘 볼 영화를 찾는 작은 영화관입니다. 자료는 GenRank.com 한국 영화·시네마에서 선택한 80편으로 고정한 공개 편성입니다. 좌석도는 직접 함께 언급된 적이 없는 쌍 가운데 두 영화와 각각 같이 등장한 후보가 오직 한 편인 경우를 셉니다. 실제 입장권과는 무관합니다.</p><p>${stamp(data)} · ${ext('https://www.genrank.com/data/api','공식 API')}<br>제목과 상표의 권리는 각 권리자에게 있습니다. GenRank의 공식 서비스가 아닙니다.</p>
 <p>ChatGPT와 Codex를 기획·개발·문구·벡터 그림·검수에 사용했습니다. Gemini 웹으로 공개 수치의 계산식과 해석을 교차 검토했습니다. 화면에는 영화 포스터나 장면을 사용하지 않았습니다.</p>
 <p>글꼴은 <a href="../assets/type/blackhansans-OFL.txt">Black Han Sans</a>와 <a href="../assets/type/gowunbatang-OFL.txt">고운바탕</a>을 썼습니다. 초대장 QR은 <a href="../assets/qr-license.txt">Kazuhiko Arase의 qrcode-generator</a>, 공유 그림 변환은 ${ext('https://github.com/yisibl/resvg-js','resvg-js')}를 사용했습니다.</p><a class="solid" href="../">영화 고르러 가기 ${ico('right')}</a></section>`)
cpSync(src('assets'),join(dest,'assets'),{recursive:true,filter:f=>!/\.ttf$/.test(f)})
save('assets/qr.js',read(src('node_modules/qrcode-generator/qrcode.js')))
save('assets/edition.json',JSON.stringify(data))
save('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+paths.map(p=>'<url><loc>'+esc(p)+'</loc></url>').join('\n')+'</urlset>')
save('robots.txt','User-agent: *\nAllow: /\nSitemap: '+site.href+'sitemap.xml\n')
save('.nojekyll','')
console.log('정적 페이지',paths.length,'개, 영화',data.films.length,'편, 질문 사례',data.prompts.length,'개 ·',data.week)
