// «Квартиры и цены» (owner, 2026-12-31): plans by the number of rooms, the chessboard of both towers, the price by months, the
// instalment calculator, the request. Prices and statuses — data/sales.json only; areas — data/apartment-types.json (sheets АР); drawn
// plans — tools/sales/plans.py; the page for a client — js/flat-pdf.js. The address ?flat=A-07-1 opens one flat. Nothing is sent anywhere: a request is a text to copy, share or open in WhatsApp of data/sales.json.
const $=(s,r=document)=>r.querySelector(s),el=(tag,cls,html='')=>{const e=document.createElement(tag);if(cls)e.className=cls;e.innerHTML=html;return e};
const num=(v,d=0)=>v.toLocaleString('ru-RU',{maximumFractionDigits:d,minimumFractionDigits:0}),usd=v=>'$'+num(Math.round(v));
const MONTHS=['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'];
const STATUS={free:'Свободна',reserved:'Забронирована',sold:'Продана',closed:'Не в продаже'};
const HEART='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z"/></svg>';
const tr=s=>window.domraT?.(s)??s,stat=name=>dispatchEvent(new CustomEvent('domra-stat',{detail:name}));   // js/i18n.js, js/stats.js
const KEY='domra.liked';let liked=new Set();try{liked=new Set(JSON.parse(localStorage.getItem(KEY))||[])}catch{}

import {planLabels,houseDrawing} from './plan-labels.js';
/** open3D(tower, floor, type: `id` of data/apartment-types.json, `variant` in data/floors) shows the flat in the 3D view. */
export async function createSales({open3D}){
 const root=$('#flats');if(!root)return;
 let S,T;try{[S,T]=await Promise.all(['data/sales.json','data/apartment-types.json'].map(u=>fetch(u).then(r=>{if(!r.ok)throw Error(u);return r.json()})))}
 catch(e){console.warn('sales',e);root.hidden=true;const p=$('#prices');if(p)p.hidden=true;return}
 const {firstShare,months}=S.installment;
 // Every flat of both towers and every type of plan.
 const types=[],flats=[];
 for(const v of T.variants)v.apartments.forEach((a,i)=>{
  const rooms=a.label[0],[,part]=a.id.split('-'),base={A1:'A-06',A2:'A-07-16',A3:'A-17',B1:'B-06',B2:'B-07-16',B3:'B-17'}[v.id];
  const type={id:a.id,tower:v.tower,rooms,area:a.area,floors:v.floors,index:i,list:a.rooms,name:`${rooms}-комнатная «${a.label.match(/"(.)"/)?.[1]||''}»`,plan:`assets/plans/flats/${base}-${part}.svg`,priced:S.showPrices&&!S.onRequest.includes(rooms)};
  types.push(type);for(const f of v.floors){const id=`${v.tower}-${String(f).padStart(2,'0')}-${i+1}`;flats.push({id,type,floor:f,status:S.statuses[id]||S.defaultStatus})}
 });
 const price=t=>t.area*S.pricePerM2,som=v=>num(Math.round(v*S.somPerUsd))+' сом',date=S.updated.split('-').reverse().join('.');
 const block=t=>`Башня ${t.tower==='A'?'А':'Б'}`,floorsOf=t=>t.floors.length>1?`${t.floors[0]}–${t.floors.at(-1)} этажи`:`${t.floors[0]} этаж`;
 root.querySelectorAll('[data-updated]').forEach(e=>e.textContent=date);document.querySelectorAll('#prices [data-updated]').forEach(e=>e.textContent=date);

 // Prices are hidden until the company confirms them (owner, 2027-01-01): `showPrices` in data/sales.json brings all of it back.
 if(S.showPrices){$('#prices').hidden=false;$('[data-price]',root).hidden=false;$('[data-stock]',root).firstChild.data='Цены и наличие — на ';$('.gallery .eyebrow').textContent='07 / ПРОСТРАНСТВО ДЛЯ ЖИЗНИ'}

 // ── The window of one flat, also the request.
 const dialog=el('dialog','flat-dialog');dialog.setAttribute('aria-label','Квартира');document.body.append(dialog);
 dialog.addEventListener('click',e=>{if(e.target===dialog||e.target.closest('.flat-close'))dialog.close()});
 const terms=t=>t.priced?`<p class="flat-price">${usd(price(t))}<small>${som(price(t))}</small></p>
<dl class="flat-terms"><div><dt>Первый взнос, ${firstShare*100} %</dt><dd>${usd(price(t)*firstShare)}</dd></div><div><dt>Рассрочка</dt><dd>${months} мес.</dd></div><div><dt>В месяц</dt><dd>${usd(price(t)*(1-firstShare)/months)}</dd></div></dl>`:'<p class="flat-price">Цена по запросу</p>';
 function showFlat(t,flat){
  const where=flat?`${block(t)}, ${flat.floor} этаж`:`${block(t)}, ${floorsOf(t)}`,free=!flat||flat.status==='free';
  const text=tr(`Здравствуйте! Интересует квартира в комплексе DOMRA: ${t.name}, ${num(t.area,2)} м², ${where}.${t.priced?` Цена на сайте: ${usd(price(t))}.`:''}`),key=flat?.id||t.id;stat('flat-'+key);
  const {whatsapp,phone}=S.contact;
  dialog.innerHTML=`<button type="button" class="flat-close" aria-label="Закрыть" title="Esc">×</button><div class="flat-plan"><div class="flat-draw" role="img" aria-label="Планировка: ${t.name}"></div></div>
<div class="flat-info"><span class="story-eyebrow">${where}</span><h3>${t.name}, ${num(t.area,2)} м²</h3>${flat?`<p class="flat-status" data-status="${flat.status}">${STATUS[flat.status]}</p>`:''}${terms(t)}
<div class="flat-actions"><button type="button" class="sale-button" data-do="3d">Посмотреть в 3D</button>${free?'<button type="button" class="sale-button is-quiet" data-do="ask">Оставить заявку</button>':''}<button type="button" class="sale-button is-quiet" data-do="pdf">Скачать PDF</button></div>
<div class="flat-tower"><div aria-hidden="true">${houseDrawing(t.tower,flat?[flat.floor]:t.floors)}</div><p><b>${flat?`${flat.floor} этаж`:floorsOf(t)}</b>${block(t)}, 17 этажей</p></div>
<div class="flat-ask" hidden><p>${text}</p><div class="flat-actions">${whatsapp?`<a class="sale-button" target="_blank" rel="noopener" href="https://wa.me/${whatsapp.replace(/\D/g,'')}?text=${encodeURIComponent(text)}">Написать в WhatsApp</a>`:''}${phone?`<a class="sale-button is-quiet" href="tel:${phone.replace(/[^\d+]/g,'')}">Позвонить: ${phone}</a>`:''}<button type="button" class="sale-button is-quiet" data-do="copy">Скопировать текст</button>${navigator.share?'<button type="button" class="sale-button is-quiet" data-do="share">Поделиться</button>':''}</div></div></div>
<div class="flat-list"><ul class="flat-rooms">${t.list.map((r,i)=>`<li data-n="${i+1}"><i>${i+1}</i><span>${r[1]}</span><span>${num(r[2],2)} м²</span></li>`).join('')}</ul><p>Площади — по проекту. Мебель показана для примера.</p></div>`;
  dialog.onclick=async e=>{const b=e.target.closest('[data-do]');if(!b)return;const act=b.dataset.do;
   if(act==='3d'){dialog.close();open3D(t.tower,flat?.floor??t.floors[0],t.id)}
   else if(act==='pdf')makePdf(t,flat,where,b);
   else if(act==='ask'){stat('request-'+key);const a=$('.flat-ask',dialog);a.hidden=false;b.hidden=true;a.scrollIntoView({block:'nearest'})}
   else if(act==='copy'){try{await navigator.clipboard.writeText(text);b.textContent='Скопировано'}catch{b.textContent='Выделите текст выше'}}
   else if(act==='share')navigator.share({text}).catch(()=>{})};
  dialog.showModal();dialog.scrollTop=0;drawPlan(t);
 }
 /** The plan with the names written on it; a room and its line in the list light up together. */
 let planSize;
 async function drawPlan(t){
  const box=$('.flat-draw',dialog);planSize?.disconnect();
  try{
   const [svg,L]=await Promise.all([fetch(t.plan).then(r=>{if(!r.ok)throw Error(t.plan);return r.text()}),planLabels(t.plan,t.list.map((r,i)=>[i+1,r[1],num(r[2],1)+' м²']),tr)]);if(!box.isConnected)return;
   box.innerHTML=svg;box.style.setProperty('--w',L.w);box.style.setProperty('--h',L.h);const names=el('div','plan-names');box.append(names);let places=[];
   planSize=new ResizeObserver(()=>{const w=box.clientWidth,f=Math.max(11,Math.min(15,w/56));names.style.fontSize=f+'px';places=L.place(w/L.w,f);
    names.replaceChildren(...places.map(q=>{const e=el('span',q.door?'is-door':q.full?'':'is-number');e.style.left=q.x+'px';e.style.top=q.y+'px';if(q.n)e.dataset.n=q.n;
     if(q.full)q.lines.forEach((s,i)=>{const b=document.createElement(i===q.lines.length-1&&!q.door?'small':'b');b.textContent=s;e.append(b)});else e.textContent=q.n;return e}))});planSize.observe(box);
   const light=n=>{const p=places.find(q=>q.n===n);box.querySelectorAll('.room').forEach(e=>e.classList.toggle('is-on',e.dataset.room===p?.room));dialog.querySelectorAll('[data-n]').forEach(e=>e.classList.toggle('is-on',+e.dataset.n===n))};
   const of=e=>{const q=e.target.closest('[data-n]');if(q)return +q.dataset.n;const r=e.target.closest('.room');if(!r)return;
    const b=box.getBoundingClientRect(),near=places.filter(p=>p.room===r.dataset.room);return near.sort((a,c)=>Math.hypot(a.x-e.clientX+b.left,a.y-e.clientY+b.top)-Math.hypot(c.x-e.clientX+b.left,c.y-e.clientY+b.top))[0]?.n};
   for(const zone of [box,$('.flat-list',dialog)]){zone.onpointerover=zone.onclick=e=>light(of(e));zone.onpointerleave=e=>{if(e.pointerType==='mouse')light()}}
  }catch(e){console.warn('plan',e);if(box.isConnected)box.innerHTML=`<img src="${t.plan}" alt="">`}
 }
 /** The PDF of a flat: shared from a phone (WhatsApp is in its list), saved to the disk on a computer. */
 async function makePdf(t,flat,where,button){
  const label=button.textContent;button.disabled=true;button.textContent='Готовим PDF…';
  try{
   const {flatPdf}=await import('./flat-pdf.js'),key=flat?.id||`${t.tower}-${String(t.floors[0]).padStart(2,'0')}-${t.index+1}`,page=new URL(location.pathname,location.href),lang=document.documentElement.lang;
   page.searchParams.set('flat',key);if(lang!=='ru')page.searchParams.set('lang',lang);
   const on=flat?[flat.floor]:t.floors,blob=await flatPdf({plan:t.plan,name:tr(t.name),area:tr(num(t.area,2)+' м²'),where:tr(where),status:flat?tr(STATUS[flat.status]):'',house:houseDrawing(t.tower,on),floorLines:[flat?tr(`${flat.floor} этаж`):tr(floorsOf(t)),tr(block(t)),tr('17 этажей')],
    price:tr(t.priced?usd(price(t)):'Цена по запросу'),som:t.priced?tr(som(price(t))):'',terms:t.priced?[[`Первый взнос, ${firstShare*100} %`,usd(price(t)*firstShare)],['Рассрочка',`${months} мес.`],['В месяц',usd(price(t)*(1-firstShare)/months)],['Цена за м²',usd(S.pricePerM2)]].map(q=>q.map(tr)):[],
    labels:await planLabels(t.plan,t.list.map((q,i)=>[i+1,q[1],num(q[2],1)+' м²']),tr),rooms:t.list.map((q,i)=>[i+1,tr(q[1]),tr(num(q[2],2)+' м²')]),notes:[tr(`${S.showPrices?'Цена и наличие':'Наличие'} на ${date}, источник: ${S.source}.`),tr('Не является публичной офертой, условия уточняйте у застройщика. Мебель на плане — дизайн-концепция.')],contact:S.contact.phone||S.contact.whatsapp,url:page.href,photos:await roomPhotos(t)},tr);
   const name=`DOMRA-${key}${flat?'':'-plan'}.pdf`,file=new File([blob],name,{type:'application/pdf'});stat('pdf-'+(flat?.id||t.id));
   if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[file]}))await navigator.share({files:[file]}).catch(e=>{if(e.name!=='AbortError')save(blob,name)});else save(blob,name);
   button.textContent=label;
  }catch(e){console.error('pdf',e);button.textContent='Не получилось, нажмите ещё раз'}
  button.disabled=false;
 }
 /** The photographs of a layout (assets/plans/photos, the same for floors 4–6 and 7–16): the living room first, the halls and the view last. */
 let photoList;
 async function roomPhotos(t){
  photoList??=fetch('assets/plans/photos/index.json').then(r=>r.ok?r.json():{}).catch(()=>({}));
  const at=q=>/Гостиная/.test(q)?0:/Кухня|Столовая/.test(q)?1:/спальня|Кабинет|Терраса/i.test(q)?2:/Прихожая|Коридор|Кладовая|Гардероб/.test(q)?4:3,key=t.plan.match(/([^/]+)\.svg/)[1].replace('-06-','-07-16-');
  const list=t.list.map((q,i)=>[i+1,q[1],q[2],at(q[1])]).sort((a,b)=>a[3]-b[3]).map(([n,name,area])=>[n,`${tr(name)}, ${tr(num(area,2)+' м²')}`]);
  list.splice(Math.min(5,list.length),0,[90,tr('Вид из окна, 12 этаж')]);if(t.floors[0]===17)list.find(q=>q[0]===90)[1]=tr('Вид из окна, 17 этаж');
  const have=(await photoList)[key]??[];   // assets/plans/photos/index.json: pictures that are ready to be shown
 return list.filter(([n])=>have.includes(n)).map(([n,label])=>[`assets/plans/photos/${key}_${String(n).padStart(2,'0')}.jpg`,label]);
 }
 function save(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}

 // ── Plans: tabs by rooms, cards, hearts.
 const tabs=$('.sale-tabs',root),cards=$('.sale-cards',root),summary=$('.sale-summary',root);let tab='3';
 const free=t=>flats.filter(f=>f.type===t&&f.status==='free').length;
 function showCards(){
  const list=tab==='liked'?types.filter(t=>liked.has(t.id)):types.filter(t=>t.rooms===tab);
  tabs.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tab===tab));$('[data-tab=liked] b',tabs).textContent=liked.size||'';
  const areas=list.map(t=>t.area),low=list.filter(t=>t.priced).map(price);
  summary.textContent=list.length?`${num(Math.min(...areas),1)}–${num(Math.max(...areas),1)} м²${low.length?` · от ${usd(Math.min(...low))}`:''} · ${list.reduce((s,t)=>s+free(t),0)} свободных`:'Отметьте сердечком квартиры, которые понравились, — они соберутся здесь.';
  cards.replaceChildren(...list.map(t=>{
   const c=el('article','sale-card',`<button type="button" class="sale-like" aria-pressed="${liked.has(t.id)}" aria-label="В избранное">${HEART}</button><button type="button" class="sale-open"><span class="sale-plan"><img src="${t.plan}" loading="lazy" decoding="async" alt="Планировка: ${t.name}, ${num(t.area,1)} м²"></span>
<span class="sale-name">${num(t.area,2)} м²</span><span class="sale-where">${block(t)}, ${floorsOf(t)}</span>${S.showPrices?`<span class="sale-price">${t.priced?usd(price(t)):'Цена по запросу'}</span>`:''}<span class="sale-month">${t.priced?`от ${usd(price(t)*(1-firstShare)/months)} в месяц`:t.rooms==='5'?'Пентхаус с террасой':''}</span></button>`);
   $('.sale-open',c).onclick=()=>showFlat(t);
   $('.sale-like',c).onclick=()=>{liked.has(t.id)?liked.delete(t.id):liked.add(t.id);try{localStorage.setItem(KEY,JSON.stringify([...liked]))}catch{}
    if(tab==='liked')showCards();else{$('.sale-like',c).setAttribute('aria-pressed',liked.has(t.id));$('[data-tab=liked] b',tabs).textContent=liked.size||''}};
   return c}));
 }
 tabs.addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b){tab=b.dataset.tab;showCards()}});showCards();

 // ── Chessboard: floors down the side, the flats of the sheet across.
 const board=$('.sale-board',root);let tower='A';
 function showBoard(){
  root.querySelectorAll('[data-tower]').forEach(b=>{const own=flats.filter(f=>f.type.tower===b.dataset.tower);b.setAttribute('aria-pressed',b.dataset.tower===tower);$('small',b).textContent=`${own.filter(f=>f.status==='free').length} своб. из ${own.length}`});
  board.style.setProperty('--flats',tower==='A'?4:6);board.replaceChildren();
  for(let f=17;f>=4;f--){board.append(el('span','board-floor',String(f)));const row=flats.filter(q=>q.type.tower===tower&&q.floor===f);
   for(const q of row){const b=el('button','board-flat',`<b>${q.type.rooms}к</b><span>${num(q.type.area,0)} м²</span>`);b.type='button';b.dataset.status=q.status;if(row.length===2)b.style.gridColumn=`span ${tower==='A'?2:3}`;
    b.setAttribute('aria-label',`${f} этаж, ${q.type.name}, ${num(q.type.area,1)} м², ${STATUS[q.status]}`);b.onclick=()=>showFlat(q.type,q);board.append(b)}}
 }
 $('.board-towers',root).addEventListener('click',e=>{const b=e.target.closest('[data-tower]');if(b){tower=b.dataset.tower;showBoard()}});showBoard();
 $('.board-legend',root).innerHTML=Object.entries(STATUS).map(([k,v])=>`<li data-status="${k}">${v}</li>`).join('');

 if(S.showPrices)showMoney();
 const asked=flats.find(f=>f.id===new URLSearchParams(location.search).get('flat'));if(asked)showFlat(asked.type,asked);   // the link of the PDF
 function showMoney(){
 // ── Price of a square metre by months: one line, so no legend.
 const chart=$('.price-chart'),H=S.history.map(([m,v])=>({m,v,label:`${MONTHS[+m.slice(5)-1]} ${m.slice(0,4)}`})),now=H.at(-1),first=H[0];
 $('.price-now').innerHTML=`<div><dt>Сейчас за м²</dt><dd>${usd(S.pricePerM2)}</dd><small>${som(S.pricePerM2)}</small></div><div><dt>В среднем</dt><dd>${usd(H.reduce((s,h)=>s+h.v,0)/H.length)}</dd><small>за ${H.length} месяца</small></div><div><dt>С начала продаж</dt><dd>+${num((now.v/first.v-1)*100,1)} %</dd><small>+${usd(now.v-first.v)} за м²</small></div>`;
 function drawChart(){
  const W=Math.max(280,chart.clientWidth),HH=260,L=54,R=24,T0=26,B=34,lo=Math.floor((Math.min(...H.map(h=>h.v))-100)/100)*100,hi=Math.ceil((Math.max(...H.map(h=>h.v))+50)/100)*100;
  const X=i=>L+(W-L-R)*(H.length>1?i/(H.length-1):.5),Y=v=>T0+(HH-T0-B)*(1-(v-lo)/(hi-lo)),ticks=[];for(let v=lo;v<=hi;v+=100)ticks.push(v);
  const line=H.map((h,i)=>`${i?'L':'M'}${X(i).toFixed(1)} ${Y(h.v).toFixed(1)}`).join('');
  chart.innerHTML=`<svg width="${W}" height="${HH}" viewBox="0 0 ${W} ${HH}" role="img" aria-label="Цена квадратного метра: ${H.map(h=>`${h.label} — ${usd(h.v)}`).join(', ')}">${ticks.map(v=>`<line class="grid" x1="${L}" x2="${W-R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L-10}" y="${Y(v)+4}" text-anchor="end">${usd(v)}</text>`).join('')}
${H.map((h,i)=>`<text x="${X(i)}" y="${HH-10}" text-anchor="${i===0?'start':i===H.length-1?'end':'middle'}">${MONTHS[+h.m.slice(5)-1]}</text>`).join('')}<path class="line" d="${line}"/><line class="cross" y1="${T0}" y2="${HH-B}" hidden/>${H.map((h,i)=>`<circle cx="${X(i)}" cy="${Y(h.v)}" r="5"/>`).join('')}<text class="last" x="${X(H.length-1)}" y="${Y(now.v)-14}" text-anchor="end">${usd(now.v)}</text></svg><div class="chart-tip" hidden></div>`;
  const tip=$('.chart-tip',chart),cross=$('.cross',chart);
  chart.onpointermove=e=>{const x=e.clientX-chart.getBoundingClientRect().left,i=H.reduce((b,_,j)=>Math.abs(X(j)-x)<Math.abs(X(b)-x)?j:b,0);cross.removeAttribute('hidden');cross.setAttribute('x1',X(i));cross.setAttribute('x2',X(i));tip.hidden=false;tip.innerHTML=`<b>${usd(H[i].v)}</b> за м²<br>${H[i].label}`;tip.style.left=Math.min(W-150,Math.max(0,X(i)-70))+'px';tip.style.top=Y(H[i].v)+16+'px'};
  chart.onpointerleave=()=>{cross.setAttribute('hidden','');tip.hidden=true};
 }
 new ResizeObserver(drawChart).observe(chart);

 // ── Instalments.
 const calc=$('.sale-calc'),pick=$('select',calc),share=$('[name=share]',calc),term=$('[name=term]',calc);
 term.max=months;term.value=months;share.min=firstShare*100;share.value=firstShare*100;
 pick.innerHTML=types.filter(t=>t.priced).sort((a,b)=>a.area-b.area).map(t=>`<option value="${t.id}">${t.rooms}-комнатная, ${num(t.area,1)} м², ${block(t).replace('Б','б').replace(/б$/,'Б')}</option>`).join('');
 const plural=n=>n%10===1&&n%100!==11?'месяц':n%10>1&&n%10<5&&(n%100<10||n%100>20)?'месяца':'месяцев';
 function count(){const t=types.find(q=>q.id===pick.value),p=price(t),f=p*share.value/100,rest=(p-f)/term.value;
  $('[data-out=share]',calc).textContent=`${share.value} %`;$('[data-out=term]',calc).textContent=`${term.value} ${plural(+term.value)}`;
  $('.calc-result').innerHTML=`<p class="calc-month"><small>Платёж в месяц</small>${usd(rest)}<span>${som(rest)}</span></p><dl class="flat-terms"><div><dt>Стоимость</dt><dd>${usd(p)}</dd></div><div><dt>Первый взнос</dt><dd>${usd(f)}</dd></div><div><dt>Остаток</dt><dd>${usd(p-f)}</dd></div></dl>`}
 calc.addEventListener('input',count);count();$('.calc-open').onclick=()=>showFlat(types.find(q=>q.id===pick.value));
 }
}
