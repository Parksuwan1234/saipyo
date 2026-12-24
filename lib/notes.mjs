import {esc,ext,ref,stamp,ico} from '../assets/common.mjs'
import {house,relayHash,enumerate} from '../assets/house.mjs'
import {filmLink} from '../assets/screen.mjs'

const n=v=>v.toLocaleString('ko-KR')
export function feature(data,m){
 const h=house(data),top=m.top,hot=h.floor(top.firstTen),{one,two}=m,star=one.must[0]
 const film=k=>filmLink(h,k),linkNames=ids=>ids.map(film).join(' · ')
 const who=h.name(star),freq=h.films.get(star).n,ratio=100*two.counts[star]/two.wins
 const all=new Set(one.rows.flatMap(row=>row.keys))
 const pinned=h.ids.filter(v=>h.near.get(v).has(star)&&[...h.near.get(v)].filter(x=>all.has(x)).length===1)
 const couple=one.rows.find(r=>r.keys.includes(star))
 const trial=([t,a])=>`<details class="lm-witness"><summary>${t}회 이상 · ${a.rows.length}개 목록과 후보 전부 살펴보기</summary>
  <p>한 줄에 있는 작품만 왼쪽 좌석을 켤 수 있습니다. 한 작품이 여러 줄에 걸쳐 등장하지 않는지 확인해 보세요.</p>
  <ol>${a.rows.map(r=>`<li><span><b>${esc(h.name(r.seat))}</b> ${r.keys.length}편</span><span>${r.keys.map(k=>`<a href="../film/${k}/">${esc(h.name(k))}</a>`).join(' · ')}</span></li>`).join('')}</ol>
  <p>${a.rows.map(r=>r.keys.length).join(' × ')} = <b>${n(a.visited)}</b>가지 중 전석이 켜지는 조합은 <b>${n(a.wins)}</b>가지입니다. 영화 순서를 바꾼 것은 같은 조합으로 셉니다.</p></details>`
 const story=(k)=>{
  const l=h.link(k,star),q=data.prompts.find(p=>p.slug===l.example?.slug)
  return `<li><span>${film(k)} · 함께 <b>${l.n}회</b></span>${q?`<small>마지막 주 사례 · ${ext(ref('q',q.slug),q.text)} (${l.example.count}회)</small>`:''}</li>`
 }
 const empty=h.N-hot.count
 const candidates=h.ids.filter(k=>one.counts[k])
 const ids={};let edges=0
 enumerate(h,marks=>{
  for(const i of marks)for(const j of marks)if(i<j){const str=i+j;if(!ids[str]){ids[str]=0;edges++}ids[str]++}
 })
 const options=(initial)=>candidates.map(k=>`<option value="${k}"${k===initial?' selected':''}>${esc(h.name(k))}</option>`).join('')
 const pair=['f04','f30'],possible=candidates.length*(candidates.length-1)/2
 const forced=one.rows.filter(r=>pair.some(x=>r.keys.includes(x)))
 const left=one.rows.filter(r=>!forced.includes(r)).flatMap(r=>r.keys)
 const stuck=h.floor([...left,...pair]).dark
 if(!stuck.length||!pair.every(k=>one.counts[k])||ids[pair.join('')])throw Error('재검토가 필요한 사례')
 const firstRow=`<div class="lm-table"><div><b>함께 언급</b><b>최소 편수</b><b>전석 조합</b><b>${esc(who)} 포함</b></div>${[one,two].map(a=>`<div><span>${a.t}회 이상</span><span>${a.minimum}편</span><span>${n(a.wins)}가지</span><b>${n(a.counts[star])}가지</b></div>`).join('')}</div>`
 return `<article class="lm-paper">
  <header><div class="lm-eyebrow">영사실 노트 <span></span> 01</div>
  <h1>열 편을 고르는 ${n(one.wins)}가지 방법.<br><em>${esc(who)}</em>은 한 번도 안 빠졌다.</h1>
  <p class="lm-intro">영화 80편을 한 편씩 의자에 앉혔습니다. 영사기에 한 편을 걸면 그 자리와 같은 AI 답변에 등장한 영화의 자리에 불이 들어옵니다. 중복은 한 번만, 두 다리 건너는 영화는 셈에서 뺐습니다. 가장 적은 영화로 전석을 켜려면 어떤 한 편이 꼭 필요할까요?</p>
  <div class="lm-fine">${stamp(data)} · 게임에 고른 80편과 동시 언급 ${n(h.edges.size)}쌍</div></header>
  <section class="lm-part lm-comparison"><div><h2>많이 언급된 순서로<br>고르면 어땠을까?</h2>
  <p>상위 열 편으로는 ${empty}석이 비었습니다. 멈추지 않고 순서대로 넣자 80석이 모두 켜진 건 ${top.earliest}번째나 ${top.latest}번째였습니다. ${top.at}회로 같았던 ${top.tie.length}편을 어떤 순서로 넣는지에 따라 달랐습니다.</p></div>
  <div class="lm-thermo"><b>언급 상위 열 편 <span>${top.lit} / 80</span></b><div><i style="width:${100*top.lit/h.N}%"></i></div><b>전석을 켜는 열 편 <span>80 / 80</span></b><div><i></i></div>
  <a class="lm-text" href="../${relayHash(h,top.firstTen)}">상위 열 편을 극장에 걸어 보기 ${ico('right',15)}</a></div></section>
  <details class="lm-witness"><summary>상위 열 편과 꺼진 ${empty}석을 확인해 보세요</summary>
   <p><b>상영한 열 편</b><br>${top.firstTen.map(k=>film(k)+' '+h.films.get(k).n+'회').join(' · ')}</p>
   <p><b>꺼진 자리</b><br>${linkNames(hot.dark)}</p>
   <p>언급 ${top.at}회보다 많은 작품은 ${top.before}편입니다. 그 다음은 ${linkNames(top.tie)} 순으로 동률입니다. 이 세 편의 순서를 모두 바꿔 확인했습니다.</p></details>
  <section class="lm-part lm-reason"><div><h2>왜 하필 ${film(star)}일까?</h2>
   <p>${who}을 언급한 답변은 네 주 동안 ${freq}개. 단서가 된 영화는 ${film(couple.seat)}입니다. 이 극장에서 그 자리에 불을 켤 수 있는 영화는 딱 두 편, 자기 자신과 ${who}입니다.</p>
   <p>그런데 열 편으로 끝내려면 아래 열 개 목록에서 한 편씩 골라야 합니다. 후보를 이렇게 좁히면 ${pinned.map(k=>'〈'+esc(h.name(k))+'〉').join('·')} 두 자리를 켤 수 있는 영화는 ${who} 하나뿐입니다.</p></div>
   <div class="lm-edges"><b>같은 AI 답변에서 만난 횟수</b><h3>${film(star)}</h3><ul>${[couple.seat,...pinned].map(story).join('')}</ul>
   <small>함께 언급된 횟수는 4주 합계입니다. 질문 링크는 마지막 한 주 사례입니다.</small></div>
  </section>
  <section class="lm-method"><h2>아홉 편으로는 왜 안 될까?</h2>
   <p>80석 중 열 자리를 골라 각 자리를 켤 수 있는 영화 목록을 만들었습니다. 이 열 목록은 영화가 단 한 편도 겹치지 않습니다. 따라서 한 편으로 이 열 자리 중 두 곳을 동시에 켤 수 없습니다. 전석을 켜려면 적어도 열 편이 필요합니다.</p>
   <p>정확히 열 편으로 끝낸다면 각 목록에서 한 편씩 골라야 합니다. 목록 밖 ${h.N-all.size}편 중 하나라도 넣으면 열 자리 중 적어도 한 곳은 비게 됩니다. 그래서 목록마다 한 편을 넣는 모든 조합을 검사하고, 매번 <b>80석 전체</b>를 대조했습니다. 실제로 성공한 조합이 있으니 열 편이면 충분합니다.</p>
   ${trial([1,one])}${trial([2,two])}
  </section>
  <section class="lm-method"><h2>함께 두 번 이상 나왔다면?</h2>
   <p>기준을 올리니 최소 ${two.minimum}편이 필요했고, ${esc(who)}을 빼도 되는 편성이 ${n(two.wins-two.counts[star])}가지 생겼습니다. 이때 모든 최소 편성에 들어간 영화는 ${linkNames(two.must)} 세 편입니다.</p>
   ${firstRow}
   <div class="lm-counter" id="counter" data-key="${star}"><div class="lm-eyebrow">검산실 <span></span> 80편</div><h3>내가 고른 영화도 매번 나올까?</h3>
   <label for="probe">영화 한 편 선택</label>
   <select id="probe">${h.ids.map(k=>`<option value="${k}"${k===star?' selected':''}>${esc(h.name(k))}</option>`).join('')}</select>
   <div class="lm-switch"><button data-check="1" aria-pressed="true">1회 이상</button><button data-check="2" aria-pressed="false">2회 이상</button></div>
   <div id="measured" aria-live="polite"><b>${esc(who)} 포함률 100%</b><p>함께 1회 이상 기준. 2회 이상이면 ${ratio}%입니다.</p></div>
   <div class="lm-acts"><button class="lm-main" id="runBoth">직접 다시 계산하기 ${ico('right',16)}</button>
    <a href="../${relayHash(h,one.example)}" class="lm-outline">성공한 열 편 보기</a></div>
   <p id="calcMessage" role="status">이 기기에서 80편의 공개 편성 자료로 두 기준을 모두 계산할 수 있어요.</p></div>
  </section>
  <section class="lm-method" id="together">
   <h2>각자 가능해도 함께 안 되는 두 편</h2>
   <p>${film(pair[0])}와 ${film(pair[1])}은 같은 AI 답변에 ${h.link(...pair).n}회 등장했습니다. 첫 영화가 들어간 만석 편성은 ${n(one.counts[pair[0]])}가지, 둘째는 ${n(one.counts[pair[1]])}가지. 그런데 열 편에 <b>둘 다 들어간 경우는 0가지</b>였습니다.</p>
   <p>두 편을 동시에 고르면 ${forced.map(r=>'〈'+esc(h.name(r.seat))+'〉').join('과 ')}의 목록에서는 더 고를 수 없습니다. 나머지 여덟 목록의 영화를 전부 써도 ${linkNames(stuck)} 자리는 꺼진 채로 남습니다. 아래에서 다른 두 영화도 골라 보세요.</p>
   <div class="lm-counter lm-dual"><div class="lm-eyebrow">두 자리 실험 <span></span> 1회 이상</div><h3>같이 걸어도 만석일까?</h3>
    <div class="lm-debate"><label>첫 영화<select id="filmA">${options(pair[0])}</select></label><label>두 번째 영화<select id="filmB">${options(pair[1])}</select></label></div>
    <div id="duoResult" aria-live="polite"><b>나란히 0가지</b></div>
    <p>한 편씩은 가능한 ${candidates.length}편에서 두 편을 고르는 ${possible}쌍 중 ${possible-edges}쌍은 함께 전석을 켜는 열 편 조합이 없습니다. 취향을 뜻하는 수치는 아닙니다.</p>
    <div class="lm-acts"><a class="lm-main" id="duoRelay" href="../${relayHash(h,pair)}">둘을 걸고 릴레이 시작 ${ico('right',16)}</a></div>
   </div>
   <script type="application/json" id="pairedAtOne">${JSON.stringify({week:h.week,ids})}</script>
  </section>
  <aside><h2>읽을 때 유의할 점</h2><p>좌석은 이 게임의 규칙입니다. 언급 횟수로 실제 관객 수, 영화의 가치나 흥행을 판단할 수 없습니다. 영화 선정이나 관측 주차, 연결 기준을 바꾸면 답도 바뀝니다. 상영작 자체는 동시 언급 횟수와 관계없이 한 자리로 셉니다.</p>
  <p>${stamp(data)}. GenRank의 영화·시네마 그래프에서 100개 항목을 받고, 영화 제목 80편을 고정했습니다. 좌석을 켜는 규칙을 정하고 점등 수를 계산한 곳은 사이표입니다.</p>
  <p><a href="../credits/">출처와 제작 방법</a> · <a href="../program/">영화 80편 목록</a> · <a href="../">모임 상영표</a> · <a href="../#relay">열 편 릴레이</a></p></aside>
 </article><script type="application/json" id="counts">${JSON.stringify([one,two].map(({t,wins,minimum,visited,counts})=>({t,wins,minimum,visited,counts})))}</script><script type="module" src="../assets/recount.mjs"></script>`
}
