import {Resvg} from '@resvg/resvg-js'
import {esc} from '../assets/common.mjs'

// Only use the two films and the actual intersection of this edition.
export function twoFilmsPoster(box,root,a,b) {
 const {long,short}=box.resolve(a,b)
 if(short.length!==1||long.length<=1)throw RangeError('첫 상영본의 두 범위를 확인하세요.')
 const film=k=>esc(box.films.get(k).title)
 const holes=Array.from({length:18},(_,i)=>[7,89].map(y=>`<rect x="${i*21+9}" y="${y}" width="12" height="8" rx="1.5" fill="#fff1c9" opacity=".85"/>`).join('')).join('')
 const tape=(k,x,y,angle,color)=>`<g transform="translate(${x} ${y}) rotate(${angle} 189 52)">
 <rect width="380" height="104" rx="4" fill="${color}"/>${holes}
 <rect x="14" y="22" width="352" height="60" rx="3" fill="#fff4d8"/>
 <text x="190" y="68" fill="#16281f" text-anchor="middle" font-size="41">${film(k)}</text></g>`
 const icon=`<g transform="translate(60 56) scale(.97)" fill="#ad3d26"><path d="M1 27V15Q1 5 14 5h2q12 0 12 10v19H8q-7 0-7-7Z"/><path d="M32 34V15Q32 5 44 5h2q13 0 13 10v12q0 7-7 7Z"/><path d="M4 37h52v4H4Z"/></g>`
 const src=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
 <rect width="1200" height="630" fill="#fcf2d7"/><rect x="21" y="21" width="1158" height="588" stroke="#17332b" stroke-width="2" fill="none"/>
 <g font-family="Black Han Sans" fill="#1b2d24">${icon}
 <text x="129" y="101" font-size="45" letter-spacing="-2">사이표</text>
 <text x="60" y="257" font-size="79" letter-spacing="-3.8">너 한 편, 나 한 편.</text>
 <text x="60" y="364" font-size="106" letter-spacing="-4.5" fill="#a2341e">같이 볼 건?</text>
 <text x="62" y="478" font-size="31">두 사람이 고른 영화 사이에 남은 한 편</text>
 <text x="62" y="555" font-size="21" fill="#586450">출처 GenRank.com  ·  ${esc(box.edition.week)} 시작 주 기준</text>
 <rect x="662" y="54" width="479" height="522" rx="20" fill="#183831"/>
 <rect x="674" y="66" width="455" height="498" rx="13" fill="none" stroke="#f9cf7d" stroke-width="2"/>
 <g fill="#ffe19b" text-anchor="middle">
 <text x="818" y="126" font-size="29">4주 ${long.length}편</text>
 <path d="M879 115h42m-11-11 11 11-11 11" fill="none" stroke="#ffe19b" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
 <text x="982" y="126" font-size="29">1주 ${short.length}편</text>
 <path d="M903 268l8 22 20 8-20 8-8 22-8-22-20-8 20-8Z"/>
 <path d="M792 294l4 12 10 5-10 5-4 12-5-12-10-5 10-5ZM1017 282l4 12 10 5-10 5-4 12-5-12-10-5 10-5Z"/>
 <text x="900" y="520" font-size="26" fill="#fff4d8">두 영화의 공통 후보를 찾아보세요</text></g>
 ${tape(a,703,154,-6,'#b24325')}
 ${tape(b,717,350,6,'#417261')}
 </g></svg>`
 return new Resvg(src,{font:{loadSystemFonts:false,fontFiles:[root+'/assets/type/bill.ttf'],defaultFontFamily:'Black Han Sans'}}).render().asPng()
}
