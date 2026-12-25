import {ref} from './common.mjs'

function csvCell(value){
 const s=String(value)
 if(typeof value==='string'&&/^\s*[-+=@]/.test(s))throw Error('문자 표기를 확인해 주세요.')
 return '"'+s.replaceAll('"','""')+'"'
}
// Only the derived problem set, not the downloaded answer text or a
// leaderboard. The two supporting observations are independent.
export function puzzleTable(c,set){
 const {h,data}=c,src=k=>ref('e',h.films.get(k).slug)
 const head=['판','표','A','B','정답','A 후보 수','B 후보 수','A와 정답 동시 언급','B와 정답 동시 언급','두 번 이상 유지','첫 시작 주','마지막 시작 주','A 원문','B 원문','정답 원문','출처 GenRank.com']
 const rows=set.sequence.map(({a,b,A,B,answer,left,right,stable,id},i)=>[
  i+1,'표 '+id,h.name(a),h.name(b),h.name(answer),A.length,B.length,left.n,right.n,stable?'예':'아니오',
  data.from,data.week,src(a),src(b),src(answer),ref('c',data.category)
 ])
 return '\uFEFF'+[head,...rows].map(r=>r.map(csvCell).join(',')).join('\r\n')+'\r\n'
}
export async function renderHalf(c,row,side,url){
 if(!['a','b'].includes(side))throw Error('표가 없어요.')
 await document.fonts.ready
 const can=document.createElement('canvas')
 can.width=1080;can.height=1440
 const p=can.getContext('2d'),ink='#192721',paper='#fff4d5',red='#ac3322',green='#154a41',
  theme=side==='a'?red:green,accent='#ffd87a',warm='#f6d9a8',id=row[side]
 const {h,data}=c
 function rect(x,y,w,H,C,rad=0){p.beginPath();p.roundRect(x,y,w,H,rad);p.fillStyle=C;p.fill()}
 function text(s,x,y,size,face,col,max,align='left'){
  p.textAlign=align;p.fillStyle=col
  for(let n=size;n>=20;n-=2){
   p.font=(face==='Marquee'?'400 ':'700 ')+n+'px '+face+',sans-serif'
   if(p.measureText(s).width<=max)break
  }
  p.fillText(s,x,y,max)
 }
 rect(0,0,1080,1440,theme)
 for(let j=0;j<24;j++)for(const x of [20,1038])rect(x,18+j*60,22,24,paper,4)
 rect(70,40,940,1360,paper,23);rect(93,64,894,1312,ink,9);rect(96,67,888,1306,paper,7)
 text('사이표',132,155,62,'Marquee',theme,275)
 text('HALF TICKET   /   '+row.id,948,150,29,'monospace',ink,540,'right')
 rect(129,190,824,4,ink);rect(128,233,152,152,theme,75)
 text(side.toUpperCase(),204,341,92,'Marquee',paper,106,'center')
 text('나와 함께 나온 한 편을 찾아요',310,269,31,'Book',ink,612)
 text(h.name(id),310,357,64,'Marquee',theme,630)
 const map=row[side.toUpperCase()]
 text(map.length+'편 중 아래에 두 편이 있어요. 반대쪽 표와 겹치는 번호는?',130,456,33,'Book',ink,816)
 for(let j=0;j<3;j++){
  const zy=512+151*j,live=map.includes(row.options[j])
  rect(130,zy,819,131,live?theme:warm,9);rect(158,zy+25,81,81,live?accent:paper,42)
  text('0'+(j+1),198,zy+81,35,'monospace',ink,74,'center')
  text(live?h.name(row.options[j]):'—',280,zy+84,48,'Book',live?paper:'#836f54',637)
 }
 for(let i=0;i<32;i++)rect(106+i*27,1002,13,3,'#a09270')
 for(const x of [69,1011])rect(x-20,982,40,42,theme,21)
 text('두 장이 만나면 한 편만 남아요.',130,1097,40,'Marquee',ink,547)
 text('각자 한 장을 보고 겹치는 칸을 알려 주세요.',130,1160,28,'Book',ink,545)
 text('출처 GenRank.com  ·  한국 영화 80편',130,1241,25,'Book',theme,535)
 text(data.from+' ~ '+data.week+' 시작 4주',130,1288,25,'Book',theme,535)
 if(!window.qrcode)throw Error('주소 복사를 사용하세요.')
 const qr=window.qrcode(0,'M');qr.addData(url);qr.make()
 const n=qr.getModuleCount(),z=Math.floor(268/(n+8)),x=816-Math.floor(n*z/2),y=1180-Math.floor(n*z/2)
 rect(x-4*z,y-4*z,z*(n+8),z*(n+8),'#ffffff')
 for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(qr.isDark(i,j))rect(x+j*z,y+i*z,z,z,'#070707')
 return new Promise((resolve,reject)=>can.toBlob(b=>b?resolve(b):reject(Error('표를 그리지 못했어요.')),'image/png'))
}
