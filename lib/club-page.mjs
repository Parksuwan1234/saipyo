import {strip,firstStudy} from '../assets/split-view.mjs'
import {tickets} from '../assets/together.mjs'
import {club,suggest} from '../assets/club.mjs'
import {ico,esc} from '../assets/common.mjs'
import {mainStage,study} from '../assets/booth-view.mjs'

export function clubPage(site,data,book,current=data.week){
 const c=club(data),star=book.one.must[0]
 const set=tickets(c.h)
 const title='사이표 · 두 장으로 한 편을 찾고, 열 편으로 매주 만나는 영화 모임'
 const desc='하루 한 문제, 친구와 반쪽 티켓 두 장을 맞춰 한 편을 찾으세요. 그 영화를 지키며 열 명의 추천작으로 주간 상영표를 만들고 매주 다음 입장권을 엽니다. 출처 GenRank.com 한국 영화 80편.'
 const pending=html=>html.replaceAll('<button ','<button disabled data-wait ')
 const s={draft:c.slate,locked:[],ban:null,slot:null,peek:false}
 return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="referrer" content="no-referrer">
<title>${title}</title><meta name="description" content="${desc}"><meta name="theme-color" content="#f7f2df">
<link rel="canonical" href="${site.href}">
<meta property="og:locale" content="ko_KR"><meta property="og:type" content="website"><meta property="og:site_name" content="사이표">
<meta property="og:title" content="${title}"><meta property="og:description" content="${desc}">
<meta property="og:image" content="${site.href}share.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:url" content="${site.href}"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="assets/mark.svg" type="image/svg+xml">
<link rel="preload" as="font" type="font/woff2" href="assets/type/bill.woff2" crossorigin>
<link rel="preload" as="font" type="font/woff2" href="assets/type/book.woff2" crossorigin>
<link href="assets/style.css" rel="stylesheet"><link href="assets/stalls.css" rel="stylesheet"><link href="assets/halves.css" rel="stylesheet">
<script src="assets/doors.js"></script></head>
<body class="pc" data-current="${esc(current)}" data-edition="${esc(data.week)}" data-star="${esc(star)}"><a href="#front" class="skip-plan">상영표로 건너뛰기</a>
<header class="bar pc-brand"><div class="bar-left"><a class="word" href="./" aria-label="사이표 첫 화면"><img src="assets/mark.svg" alt="" width="46" height="37"><span>사이표</span></a><span class="brand-en" lang="en">SAIPYO<br>FILM CLUB</span></div>
<nav aria-label="영화관"><a href="cut/">둘이 볼 영화</a><a href="projection/">영사실 노트</a>
<a href="program/">영화 80편</a><button disabled data-wait aria-label="이용법" data-do="guide">${ico('help',17)} <span>이용법</span></button></nav></header>
<div id="pcStatus" role="status" hidden></div>
<noscript><p class="pc-js">예시 상영표입니다. 제목이나 기간을 바꾸려면 자바스크립트가 필요합니다. <a href="program/">영화별 자료 읽기</a></p></noscript>
<main>
<div id="resume" hidden></div>
<div id="dailyHalf">${pending(strip(c,set))}</div>
<div id="front" tabindex="-1" aria-busy="true">
${pending(mainStage(c,s,suggest(c,s.draft,[],null)))}
</div>
<div id="study">${pending(study(c,star)+firstStudy(c,set))}</div>
</main>
<footer><div class="foot-top"><span>사이표 · 80석 작은 영화관</span><span><a href="play.html#today">혼자 푸는 퀴즈</a><a href="play.html#lights">80석 퍼즐</a><a href="program/#questions">질문별 영화</a><a href="credits/">제작과 출처</a></span></div>
<button disabled data-wait class="pc-health" data-do="health" id="pcHealth">자료를 불러오는 중</button></footer>
<dialog id="pcDialog" aria-labelledby="pcHead"><div class="pc-dhead"><h2 tabindex="-1" id="pcHead"></h2><button aria-label="닫기" data-do="close">${ico('close')}</button></div><div id="pcBody"></div></dialog>
<div id="printCuts"></div><div id="pcNote" role="status" aria-live="polite"></div>
<script src="assets/qr.js" defer></script><script type="module" src="assets/office.mjs"></script>
</body></html>`
}
