import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {boxOffice} from '../assets/two-windows.mjs'
import {buildFront,lead,ico} from '../assets/filmcut-view.mjs'
import {twoFilmsPoster} from './cut-poster.mjs'
import {esc} from '../assets/common.mjs'
const root=fileURLToPath(new URL('../',import.meta.url))
const base=resolve(root,'docs')
const read=f=>JSON.parse(readFileSync(resolve(root,f),'utf8'))
const fixed=read('docs/assets/edition.json')
const facts=read('assets/week-'+fixed.week+'.json')
const view=boxOffice(fixed,facts)
const site=new URL(process.env.SITE_URL||'https://parksuwan1234.github.io/saipyo/')
if(site.protocol!=='https:'||site.username||site.password||site.search||site.hash||!site.href.endsWith('/'))throw Error('배포 경로 확인')
const title='사이표 · 둘이 볼 한 편, 안 겹치면 두 밤으로'
const description='영화를 한 편씩 고르면 같이 볼 한 편을 찾아요. 공통 후보가 없을 땐 두 밤으로 이어 보세요. 시청처 검색과 함께 열리는 상영표, 두 번의 달력 일정을 한 번에.'
const url=new URL('cut/',site).href
const printed=(lead()+buildFront(view,{a:'f02',b:'f07',range:4,off:[],incoming:false})).replaceAll('<button ','<button disabled data-wait ').replace('id="dataProofs"','id="dataProofs" tabindex="-1"')
const html=`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
 <title>${title}</title><meta name="description" content="${description}">
 <meta name="theme-color" content="#fbf4dc"><meta name="referrer" content="no-referrer">
 <link rel="canonical" href="${esc(url)}"><link rel="icon" href="../assets/mark.svg">
 <meta property="og:locale" content="ko_KR"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:url" content="${esc(url)}">
 <meta property="og:type" content="website"><meta property="og:image" content="${esc(url)}share.png">
 <meta property="og:image:alt" content="서로 다른 영화 두 편을 고르면 겹치는 영화가 남는 사이표 상영실"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
 <link rel="preload" href="../assets/type/bill.woff2" as="font" crossorigin><link rel="stylesheet" href="../assets/filmcut.css"><link rel="stylesheet" href="../assets/table.css"><link rel="stylesheet" href="../assets/question.css"><link rel="stylesheet" href="../assets/nights.css">
 </head><body><a class="skipper" href="#picks">두 영화 선택으로 건너뛰기</a>
 <main>
 <p id="notice" role="alert" hidden></p><noscript><p>읽기용으로 인쇄한 예시 두 편입니다. 영화를 바꾸려면 브라우저에서 자바스크립트를 켜 주세요.</p></noscript>
 ${printed}
 <footer><span>사이표 · 영화를 고르는 두 사람</span><a href="../credits/">제작과 출처</a><a href="../#data">자료가 열리지 않을 때</a></footer>
 </main>
 <div class="vis" aria-live="polite" id="cut-status"></div>
 <dialog id="booth" aria-labelledby="subtitle"><div class="bar"><h2 tabindex="-1" id="subtitle"></h2><button type="button" data-act="close" aria-label="닫기">${ico('close',23)}</button></div><div id="bodycut"></div></dialog>
 <script>window.cutLag=setTimeout(function(){var n=document.getElementById('notice');n.hidden=false;n.textContent='준비가 길어지고 있어요. 인쇄한 두 영화의 예시는 읽을 수 있어요. 계속 지연되면 새로고침해 주세요.'},2400)</script>
 <script id="cut-data" type="application/json">${JSON.stringify({edition:fixed,facts}).replaceAll('<','\\u003c')}</script>
 <script defer src="../assets/qr.js"></script><script type="module" src="../assets/filmcut.mjs"></script>
 </body></html>`
const path=resolve(base,'cut')
mkdirSync(path,{recursive:true})
const card=twoFilmsPoster(view,root,'f02','f07')
writeFileSync(resolve(path,'index.html'),html)
writeFileSync(resolve(path,'share.png'),card)
console.log('두 영화',view.stats.pairs,'조합과',view.reels.length,'일분 검산 완료')
