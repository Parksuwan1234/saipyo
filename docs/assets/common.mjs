export const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
export const ext=(href,label,cl='')=>`<a class="${cl}" href="${esc(href)}" target="_blank" rel="noopener noreferrer" referrerpolicy="no-referrer">${esc(label)}</a>`
export const ref=(kind,slug)=>'https://www.genrank.com/ko-kr/'+kind+'/'+encodeURIComponent(slug)
export const stamp=(data,short=false)=>`${ext(ref('c',data.category),'출처 GenRank.com')} · ${data.from.replaceAll('-','.')}~${data.week.slice(5).replace('-','.')} 시작 4주${short?'':' · 한국 지수'}`
export const ico=(i,size=20)=>`<svg aria-hidden="true" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="${({right:'M3 12h17m-7-7 7 7-7 7',down:'m5 9 7 7 7-7',left:'M21 12H4m7 7-7-7 7-7',close:'M5 5l14 14M19 5 5 19',out:'M6 18 18 6M8 6h10v10',reset:'M4 5v6h6M4 11a8.2 8.2 0 1 1 1 6',share:'M12 15V3m-5 5 5-5 5 5M5 11H4v10h16V11h-1',help:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm-3-13a3.1 3.1 0 1 1 5 2.5c-1.2.9-2 1.1-2 2.5m0 3h.01',cal:'M4 5h16v16H4ZM8 3v4m8-4v4M4 10h16'})[i]}"/></svg>`
export const pairTitles={one:'두 편 사이의 한 편',same:'같은 취향, 그다음 한 편',relay:'두 편으로 잇는 영화 릴레이',swap:'오늘은 서로의 영화 한 편씩',duo:'이미 두 편이 잘 어울려요'}
export const paired=(m1,m2)=>`${esc(m1.title)} <b>×</b> ${esc(m2.title)}`
export function ticketPick(movie,i){
 let owner=i===0?'내':'친구의'
 return `<button class="choose" data-seat="${i}" aria-haspopup="dialog" aria-label="${owner} 영화 고르기${movie?', 현재 '+esc(movie.title):''}"><span class="seat"><em>A0${i+1}</em> <span class="seat-label">${owner} <span class="suffix">영화</span></span></span><span class="chosen"><span class="${movie?'':'empty'}">${movie?esc(movie.title):i?'상대의 영화 고르기':'먼저 한 편 고르기'}</span>${ico('down',19)}</span></button>`
}
export function ticketInner(a,b){return ticketPick(a,0)+'<span class="cross" aria-hidden="true">×</span>'+ticketPick(b,1)}
export function legend(data){
 return `<h3>한 편씩 고르세요</h3><p>각자 좋아하는 영화 한 편을 누르세요. 떨어져 있다면 첫 번째 영화만 고른 뒤 ‘옆자리 초대’를 누르세요. 받은 사람이 두 번째 영화를 고를 수 있습니다.</p>
 <h3>정답을 가리고 초대하세요</h3><p>딱 한 편만 잇는 두 영화라면 버튼 하나로 문제 링크를 만들 수 있습니다. 다른 자리 조합을 골라서 보내도 됩니다. 맞히면 그 작품으로 함께 볼 시간을 정할 수 있습니다. 오늘의 빈칸은 매일 한국 자정에 바뀝니다.</p><h3>두 영화의 공통 이웃을 찾습니다</h3>
 <p>GenRank.com은 여러 AI 서비스에 같은 질문을 던져 답변에 등장한 작품을 집계합니다. 사이표는 영화·시네마에서 엄선한 ${data.films.length}편에 한해 각 영화가 어떤 영화와 한 답변에 나왔는지 확인합니다.</p>
 <p>어떤 후보가 두 사람 모두와 이어지면, 각 쌍의 동시 언급 수를 <b>두 작품 언급 수의 합에서 동시 언급 수를 빼고 3을 더한 값</b>으로 나눕니다. 3은 적은 사례가 지나치게 두드러지지 않도록 사이표가 정한 보정값입니다.</p>
 <p>한 번만 나온 연결이 없는 후보를 우선하고, 두 점수 중 낮은 쪽이 큰 순으로 고릅니다. 동점이면 평균, 다시 같으면 편성 번호 순입니다. 두 영화의 언급량 차이도 고려하며 두 사람의 순서를 바꿔도 같은 후보가 나옵니다.</p>
 <h3>영화 좌석도</h3><p>함께 나온 적이 없지만 각각 같은 중간 영화와 연결된 쌍 중에서, 중간 영화가 딱 한 편인 경우만 한 자리씩 그립니다. 금빛 좌석은 표시한 영화 하나가 잇는 쌍입니다. 좌석도 아래의 조건 실험은 개인 추천에 영향을 주지 않습니다.</p><h3>함께 나온 영화가 없다면</h3><p>중간 두 편도 서로 연결되면 릴레이를, 연결되지 않으면 각자의 선택과 짝을 이루는 교환 상영을 제안합니다. 서로의 선택만 이어지면 두 편을 그대로 남깁니다. 같은 영화를 골랐다면 그 영화와 함께 등장한 다른 한 편을 뽑습니다.</p>
 <h3>숫자는 무엇을 뜻하나요?</h3><p>각 숫자는 해당 두 편이 함께 언급된 답변 수입니다. 세 편을 동시에 추천한 횟수, 관객 평점, 취향 적중률을 뜻하지 않습니다. 실제 관람 등급과 시청 가능 여부는 예매·스트리밍 서비스에서 확인하세요.</p>
 <p class="by">${stamp(data)}. 최신 한 주 사례는 별도로 표시합니다. ${ext('https://www.genrank.com/data/api','데이터 설명')}</p>
 <h3>개인정보와 공유</h3><p>이름이나 로그인을 요구하지 않습니다. 표 저장과 본 영화 표시는 이 브라우저의 저장 공간을 쓰며, 보관함에서 직접 지울 수 있습니다. 표에 약속 시각은 저장하지 않습니다. 오늘의 빈칸을 풀면 날짜와 시도 횟수를 기기에 기록하고 다음 날의 성공 기록으로 대체합니다. 선택한 영화와 설정한 일정은 이 기기에서 계산합니다. 초대 링크를 공유하면 링크를 받은 사람에게 링크 속 영화와 약속 시간이 보입니다. 링크를 열어도 상대방에게 답장이 자동으로 가지 않습니다.</p>`
}
