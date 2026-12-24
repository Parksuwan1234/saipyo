import {calendar} from './pair.mjs'
import {isDay,addDay,relayHash} from './house.mjs'

export function schedule(h,seq,first,base,now=Date.now()){
 if(!/^20\d{2}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d$/.test(first)||!isDay(first.slice(0,10)))throw Error('일정을 확인해 주세요.')
 if(seq.length<1||seq.length>10)throw Error('한 편부터 열 편까지 선택하세요.')
 const url=base+relayHash(h,seq)
 const events=seq.map((k,i)=>{
  const slot=addDay(first.slice(0,10),i*7)+first.slice(10)
  const content=calendar(h.name(k),slot,url,now,'사이표 '+(i+1)+'회')
  const fields=content.split('\r\n')
  return fields.slice(fields.indexOf('BEGIN:VEVENT'),fields.indexOf('END:VEVENT')+1).join('\r\n')
 })
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Saipyo//Night//KO','CALSCALE:GREGORIAN',...events,'END:VCALENDAR',''].join('\r\n')
}
export function takeFile(blob,name){
 const url=URL.createObjectURL(blob),a=document.createElement('a')
 a.href=url;a.download=name
 document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}
const pad=n=>String(n).padStart(2,'0')
// A personal, anonymous poster. The QR encodes the film sequence, never a person
// or the date chosen for a calendar. The drawing is built from the live selection.
export async function ticket(h,bill,url,tag){
 await document.fonts.ready
 const c=document.createElement('canvas')
 c.width=1080;c.height=1530
 const p=c.getContext('2d'),ink='#1e2925',paper='#fff3d0',red='#bf3a22',sea='#10372e'
 const rect=(x,y,w,b,colour)=>{p.fillStyle=colour;p.fillRect(x,y,w,b)}
 function words(s,x,y,size,font,fill,where='left',width=975){
  p.fillStyle=fill;p.textAlign=where
  for(let z=size;z>=20;z-=2){
   p.font=(font==='Marquee'?'400 ':'700 ')+z+'px '+font+', sans-serif'
   if(p.measureText(s).width<=width)break
  }
  p.fillText(s,x,y,width)
 }
 const f=h.floor(bill)
 rect(0,0,1080,1530,sea)
 for(let ix=0;ix<36;ix++)for(const x of [16,1042])rect(x,13+42*ix,22,23,'#2c5649')
 rect(58,38,964,1454,paper);rect(75,56,930,1418,ink);rect(78,59,924,1412,paper)
 words('사이표',110,157,74,'Marquee',red)
 words('S A I P Y O    /    C I N E M A    8 0',970,143,24,'monospace',sea,'right')
 rect(112,190,856,5,ink)
 words(tag,110,258,34,'Book',ink)
 words(String(f.count)+' / 80석',110,388,112,'Marquee',sea)
 for(let i=0;i<h.ids.length;i++){
  const x=665+(i%10)*30+(i%10>=5?15:0),y=221+Math.floor(i/10)*22
  p.beginPath();p.roundRect(x,y,23,16,[5,5,1,1]);p.fillStyle=f.on.has(h.ids[i])?red:'#cfbfa0';p.fill()
 }
 rect(112,434,856,3,ink)
 bill.forEach((k,i)=>{
  const y=495+65*i
  words(pad(i+1),112,y,30,'monospace',red)
  words(h.name(k),190,y,38,'Book',ink,'left',630)
  words('+'+f.gains[i].length+'석',960,y,29,'Book',sea,'right')
 })
 for(let x=110;x<966;x+=22)rect(x,1135,12,3,'#9d8764')
 words('한 편을 고르면 그 영화와',112,1223,37,'Marquee',ink,'left',554)
 words('AI가 함께 부른 영화가 켜져요.',112,1273,37,'Marquee',ink,'left',554)
 words('영화 한 편이 한 자리인 가상 극장',112,1339,28,'Book',ink)
 words('출처 GenRank.com · '+h.week+' 시작 주까지 4주',112,1394,23,'Book',sea)
 if(window.qrcode){
  const qr=window.qrcode(0,'M');qr.addData(url);qr.make()
  const n=qr.getModuleCount(),z=Math.floor(246/(n+8)),left=835-Math.floor(n*z/2),top=1301-Math.floor(n*z/2)
  rect(left-4*z,top-4*z,z*(n+8),z*(n+8),'#ffffff')
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(qr.isDark(i,j))rect(left+j*z,top+i*z,z,z,'#0b1812')
 }
 return new Promise((ok,err)=>c.toBlob(b=>b?ok(b):err(Error('그림 저장 실패')),'image/png'))
}
