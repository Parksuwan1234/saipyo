import {house,isDay,addDay,isoKST} from './house.mjs'
import {calendar,startAt} from './pair.mjs'
import {seasons} from './season.mjs'

export const two=n=>String(n).padStart(2,'0')
export const serial=ids=>ids.map(k=>k.slice(1)).join('')
export const monthDay=d=>Number(d.slice(5,7))+'월 '+Number(d.slice(8,10))+'일'
export const weekday=d=>'일월화수목금토'[new Date(d.slice(0,10)+'T00:00:00Z').getUTCDay()]
export const firstNight=(t=Date.now())=>startAt(t)
export function validSlot(d){
 return typeof d==='string'&&/^20\d\d-\d\d-\d\dT([01]\d|2[0-3]):[0-5]\d$/.test(d)&&isDay(d.slice(0,10))
}
export function weeks(first,n){
 if(!validSlot(first)||n<1||n>20||!Number.isInteger(n))throw Error('날짜와 시각을 확인하세요.')
 const slots=Array.from({length:n},(_,i)=>addDay(first.slice(0,10),i*7)+first.slice(10))
 if(!isDay(slots.at(-1).slice(0,10)))throw Error('마지막 주를 2099년 안으로 맞춰 주세요.')
 return slots
}
// A guest can still open tonight's quiz after the film ends. This is
// different from choosing the next available 21:00 slot for a new host.
export function guestWeek(r,now=Date.now()){
 const day=isoKST(now),slots=weeks(r.slot,r.result.length)
 const p=slots.findIndex(x=>x.slice(0,10)>=day)
 return p<0?slots.length:p+1
}
// Each film represents one seat. The public link contains only the final
// order, the first meeting time in KST, and the weekly programme number.
function billOK(h,arr){
 return Array.isArray(arr)&&arr.length>=10&&arr.length<=20&&new Set(arr).size===arr.length&&arr.every(k=>h.pos.has(k))&&h.floor(arr).count===h.N
}
export function pass(h,arr,slot,index=0){
 if(!billOK(h,arr)||!Number.isInteger(index)||index<0||index>arr.length)throw Error('모임표를 읽지 못했습니다.')
 weeks(slot,arr.length)
 return '#show/'+h.week+'/'+serial(arr)+'/'+slot.replace(/[-T:]/g,'')+'/'+index
}
export function readPass(h,path){
 const match=String(path).match(/^#show\/(20\d\d-\d\d-\d\d)\/((?:\d\d){10,20})\/(20\d\d)(\d\d)(\d\d)(\d\d)(\d\d)\/(0|[1-9]\d?)$/)
 if(!match||match[1]!==h.week)return null
 const [,edition,code,y,m,d,hh,mm,i]=match
 const result=code.match(/../g).map(x=>'f'+x),slot=y+'-'+m+'-'+d+'T'+hh+':'+mm
 try{if(pass(h,result,slot,+i)!==path)return null}catch{return null}
 return {edition,result,slot,index:+i}
}
export function bulletin(h,result,slot,base,now=Date.now()){
 const slots=weeks(slot,result.length)
 const where=new URL(base)
 if(!/^https?:$/.test(where.protocol)||where.username||where.password||/[\r\n#?]/.test(base))throw Error('모임표 주소를 확인해 주세요.')
 const items=slots.map((time,i)=>{
  const url=base+pass(h,result,slot,i+1)
  const raw=calendar(h.name(result[i]),time,url,now,'사이표 '+(i+1)+'주')
  // The same slot, position and full programme keep the same UID when
  // the same programme is downloaded twice.
  const lines=raw.split('\r\n')
  // Same meeting number, time and film may belong to another club. Include
  // the complete slate to avoid carrying a different calendar's quiz link.
  const at=lines.findIndex(s=>s.startsWith('UID:'))
  lines[at]='UID:'+time.replace(/[-T:]/g,'')+'-'+two(i+1)+'-'+serial(result)+'@saipyo.local'
  return lines.slice(lines.indexOf('BEGIN:VEVENT'),lines.indexOf('END:VEVENT')+1).join('\r\n')
 })
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Saipyo//FilmClub//KO','CALSCALE:GREGORIAN',...items,'END:VCALENDAR',''].join('\r\n')
}
// A quiz is tied to the selected programme's week, entirely local. Never
// interpret an unobserved pair as dislike, or a shared answer as a rating.
export function conversation(h,result,i){
 const topic=result[i]
 if(!topic||!h.films.has(topic))return null
 const linked=h.ids.filter(k=>h.link(topic,k))
 const others=h.ids.filter(k=>!h.near.get(topic).has(k))
 if(!linked.length||others.length<2)return null
 const score=k=>h.link(topic,k)
 linked.sort((a,b)=>Number(!!score(b).example)-Number(!!score(a).example)||score(b).n-score(a).n||a.localeCompare(b))
 let seed=0
 for(const c of serial(result))seed=(seed*71+Number(c)+1)%65521
 seed+=i*301+Number(topic.slice(1))
 const examples=linked.filter(k=>score(k).example)
 const pool=examples.length?examples:linked
 const answer=pool[seed%pool.length],one=others.splice((seed*19)%others.length,1)[0],two=others[seed%others.length]
 const options=[one,two]
 options.splice(Math.floor(seed/7)%3,0,answer)
 return {topic,options,answer,pair:score(answer)}
}
export function club(data){
 const h=house(data),slate=h.byCount.slice(0,10)
 const examples=seasons(h,slate)
 const base=h.floor(slate)
 const prompts=new Map(data.prompts.map(row=>[row.slug,row]))
 return {h,data,prompts,slate,base,examples}
}
export function suggest({h,slate,examples},draft,locked,ban,prefer=0,variant=0){
 const options=locked.length||ban||serial(slate)!==serial(draft)?seasons(h,draft,locked,ban).options:examples.options
 const picked=options.find(o=>o.length>=prefer)||options.at(-1)
 const index=Math.max(0,Math.min(variant,picked.choices.length-1))
 const choice=picked.choices[index]
 const tracks=h.floor(choice.result)
 // Identify the seats for which only this showing supplies a link.
 const only=choice.result.map(k=>[...h.near.get(k)].filter(z=>!choice.result.some(j=>j!==k&&h.near.get(j).has(z))))
 return {options,picked,index,choice,tracks,only}
}
export const normalize=s=>s.normalize('NFC').toLowerCase().replace(/[\s:,.()·_\-]/g,'')
export const onset=s=>Array.from(normalize(s),c=>/[가-힣]/.test(c)?'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((c.charCodeAt(0)-44032)/588)]:c).join('')
export function findFilms(h,query){
 const input=normalize(query.trim())
 return h.ids.filter(k=>normalize(h.name(k)).includes(input)||onset(h.name(k)).includes(input))
}
export function parseList(h,text){
 const keys=[],bad=[],again=[]
 const lines=text.split(/\n/).map(s=>s.replace(/^\s*\d{1,2}[.)]\s+/,'').trim()).filter(Boolean)
 for(const line of lines){
  const id=h.ids.find(k=>normalize(h.name(k))===normalize(line))
  if(!id)bad.push(line)
  else if(keys.includes(id))again.push(line)
  else keys.push(id)
 }
 return {keys,bad,again,ok:keys.length===10&&bad.length===0&&again.length===0}
}
