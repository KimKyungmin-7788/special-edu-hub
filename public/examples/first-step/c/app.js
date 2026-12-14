
const $=s=>document.querySelector(s);
const check='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
const sound='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4 5 9H2v6h3l6 5V4Zm4 4a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/></svg>';
const items=[{name:'고체',sub:'얼음',file:'ice',alt:'투명하고 단단한 얼음 조각'},{name:'액체',sub:'물',file:'water',alt:'투명한 유리컵에 담긴 물'},{name:'기체',sub:'수증기',file:'kettle',alt:'흰 김이 올라오는 주전자. 수증기 자체는 눈에 보이지 않아요.'}];
const titles=['얼음도 물일까요?','물은 세 가지 모습이 있어요','얼음을 따뜻한 곳에 두면 어떻게 될까요?','얼음이 녹아 물이 돼요','물을 아주 차갑게 하면 어떻게 될까요?','물을 끓이면 수증기가 돼요','얼음이 녹는 순서대로 눌러요','오늘 배운 내용을 기억해요'];
const stages=['생각 열기','살펴보기','골라 보기','관찰하기','알아보기','알아보기','순서 맞추기','정리하기'];
let page=new URLSearchParams(location.search).has('demo')?2:0;
let answer=page===2?1:null,order=[],orderFeedback='',cold=false;
function photo(item,interactive=false,selected=false,extra=''){return `<${interactive?'button':'article'} class="photo-card ${selected?'selected':''}" ${interactive?`data-answer="${items.indexOf(item)}" aria-pressed="${selected}"`:''}><img src="assets/${item.file}.jpg" alt="${item.alt}"><div class="card-body"><div><div class="card-name">${item.name}</div><div class="card-sub">${item.sub}</div></div>${interactive?`<span class="radio">${check}</span>`:extra}</div></${interactive?'button':'article'}>`}
function feedback(title,detail='',neutral=false,action=''){return `<div class="feedback ${neutral?'neutral':''}" role="status"><span class="feedback-icon">${neutral?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 10v6m0-10v.1"/></svg>':check}</span><div><strong>${title}</strong>${detail?`<p>${detail}</p>`:''}</div>${action}</div>`}
function render(focus=false){
 if('speechSynthesis' in window)speechSynthesis.cancel();
 $('#current').textContent=page+1;
 const instruction=['사진을 보고, 떠오르는 생각을 말해 보세요.','얼음, 물, 수증기를 함께 살펴보세요.','어떤 모습이 될까요? 사진을 하나 눌러 보세요.','따뜻한 곳에 둔 얼음을 자세히 살펴보세요.','아래 버튼을 눌러 변화를 확인해 보세요.','물이 끓을 때 일어나는 변화를 살펴보세요.','처음 모습부터 차례대로 사진을 눌러 보세요.','물은 모습이 달라져도 물이에요.'][page];
 let content='';
 if(page===0)content=`<div class="split"><img src="assets/ice.jpg" alt="얼음 조각"><div><span class="pill">생각해 볼까요?</span><p class="explanation">차가운 얼음과<br>우리가 마시는 물.<br><strong>둘은 어떤 사이일까요?</strong></p><p class="small-note">말로 이야기하거나 사진을 가리켜도 좋아요.</p></div></div>`;
 if(page===1)content=`<div class="cards">${items.map(i=>photo(i)).join('')}</div>${feedback('모습은 달라도 모두 물이에요.','기체인 수증기는 눈에 보이지 않아요. 주전자 사진은 물이 끓는 모습이에요.',true)}`;
 if(page===2)content=`<div class="cards" aria-label="답 고르기">${items.map((i,n)=>photo(i,true,answer===n)).join('')}</div><div id="quiz-feedback">${answer===1?feedback('맞아요. 얼음이 녹아 물이 돼요.','고체인 얼음이 액체인 물로 변했어요.'):answer===null?feedback('사진을 눌러 나의 생각을 골라요.','천천히 생각해도 괜찮아요.',true):feedback('괜찮아요. 한 번 더 생각해 볼까요?','얼음이 녹으면 마실 수 있는 물이 돼요. 물 사진을 찾아보세요.',true)}</div>`;
 if(page===3)content=`<div class="split"><img src="assets/melting.jpg" alt="작아진 얼음 주변으로 물이 고인 모습"><div><span class="pill">고체에서 액체로</span><p class="explanation">따뜻해지면<br>얼음이 조금씩 <strong>녹아요.</strong><br>녹은 얼음은 <strong>물</strong>이 돼요.</p><p class="small-note">사진 속 얼음 주변에 고인 물을 찾아보세요.</p></div></div>`;
 if(page===4)content=`<div class="split"><img src="assets/${cold?'ice':'water'}.jpg" alt="${cold?'물이 얼어 생긴 얼음':'컵에 담긴 물'}"><div><span class="pill">액체에서 고체로</span><p class="explanation">물을 냉동실에 넣고<br>충분히 기다리면<br><strong>${cold?'물이 얼어 얼음이 돼요.':'어떻게 될까요?'}</strong></p><button class="secondary" id="cold" style="margin-top:24px">${cold?'물 다시 보기':'냉동실에 넣은 뒤 보기'}</button></div></div>`;
 if(page===5)content=`<div class="split"><img src="assets/kettle.jpg" alt="물이 끓어 흰 김이 올라오는 주전자"><div><span class="pill">액체에서 기체로</span><p class="explanation">물을 끓이면<br><strong>수증기</strong>가 돼요.<br>수증기는 눈에 보이지 않아요.</p><p class="small-note">사진 속 하얀 김은 작은 물방울이에요.<br>뜨거운 물과 주전자는 만지지 않아요.</p></div></div>`;
 if(page===6){const seq=[{id:2,file:'water',label:'물이 되었어요'},{id:0,file:'ice',label:'단단한 얼음이에요'},{id:1,file:'melting',label:'얼음이 녹고 있어요'}];content=`<div class="cards">${seq.map(i=>`<button class="photo-card ${order.includes(i.id)?'selected':''}" data-order="${i.id}" aria-pressed="${order.includes(i.id)}" ${order.includes(i.id)?'disabled':''}><span class="sequence-number">${order.includes(i.id)?order.indexOf(i.id)+1:'?'}</span><img src="assets/${i.file}.jpg" alt="${i.label}"><div class="card-body"><div class="card-name" style="font-size:18px">${i.label}</div></div></button>`).join('')}</div>${feedback(orderFeedback||(order.length?`${order.length}번째 사진을 골랐어요. 다음 사진을 눌러요.`:'가장 처음 모습을 골라요.'),order.length===3&&order.every((v,i)=>v===i)?'얼음이 녹아 액체인 물이 되었어요.':'따뜻한 곳에 둔 얼음의 변화를 생각해 보세요.',!(order.length===3&&order.every((v,i)=>v===i)),'<button class="secondary" id="reset-order">다시 하기</button>')}`}
 if(page===7)content=`<div class="cards">${items.map((i,n)=>photo({...i,sub:['단단한 얼음','흐르는 물','눈에 보이지 않는 수증기'][n]})).join('')}</div>${feedback('물은 고체, 액체, 기체로 변할 수 있어요.','얼음은 녹으면 물이 되고, 물은 얼면 얼음이 돼요.')}`;
 $('#slide').innerHTML=`<div class="heading-row"><div><div class="eyebrow">${stages[page]}</div><h1 tabindex="-1">${titles[page]}</h1><p class="instruction">${instruction}</p></div>${'speechSynthesis' in window?`<button class="listen" id="listen">${sound}<span>읽어 주기</span></button>`:''}</div>${content}`;
 $('#prev').disabled=page===0;
 $('#next').innerHTML=page===7?'처음으로':`다음<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 6 6 6-6 6"/></svg>`;
 $('#dots').innerHTML=titles.map((t,i)=>`<button class="dot ${i===page?'active':i<page?'past':''}" data-page="${i}" aria-label="${i+1}장: ${t}" ${i===page?'aria-current="step"':''}></button>`).join('');
 if(focus)$('h1').focus({preventScroll:true});
}
function go(n){page=Math.max(0,Math.min(7,n));render(true)}
$('#prev').onclick=()=>go(page-1);$('#next').onclick=()=>go(page===7?0:page+1);
$('#dots').onclick=e=>{const b=e.target.closest('[data-page]');if(b)go(Number(b.dataset.page))};
$('#slide').onclick=e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.answer!==undefined){answer=Number(b.dataset.answer);render();$(`[data-answer="${answer}"]`).focus({preventScroll:true})}
 if(b.dataset.order!==undefined){const id=Number(b.dataset.order);if(!order.includes(id)&&order.length<3)order.push(id);if(order.length===3)orderFeedback=order.every((v,i)=>v===i)?'맞아요. 변화하는 순서를 잘 찾았어요.':'잘 살펴봤어요. 단단한 얼음부터 다시 골라 볼까요?';render();const next=$('[data-order]:not(:disabled)')||$('#reset-order');next.focus({preventScroll:true})}
 if(b.id==='reset-order'){order=[];orderFeedback='';render();$('[data-order]').focus({preventScroll:true})}
 if(b.id==='cold'){cold=!cold;render();$('#cold').focus({preventScroll:true})}
 if(b.id==='listen'){if(speechSynthesis.speaking){speechSynthesis.cancel();b.querySelector('span').textContent='읽어 주기';return}const text=$('#slide').innerText.replace('읽어 주기','');const utterance=new SpeechSynthesisUtterance(text);utterance.lang='ko-KR';utterance.rate=.8;utterance.onend=utterance.onerror=()=>{if(b.isConnected)b.querySelector('span').textContent='읽어 주기'};b.querySelector('span').textContent='읽기 멈추기';speechSynthesis.speak(utterance)}
};
document.addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey)return;if(e.key==='ArrowRight'&&page<7){e.preventDefault();go(page+1)}if(e.key==='ArrowLeft'&&page>0){e.preventDefault();go(page-1)}});
render();
