// Lightweight guided tour. All camera motion goes through camera-views; no scene copies.
import * as THREE from 'three';

export function createPresentation({views,explorer,daylight,getDate,startHour=17,duskHour=()=>19.25,onHour=()=>{},onTitle=()=>{},button=null,dissolve=null,pauseMs=4500}){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let running=false,generation=0,pauseTimer=0,pauseResolve=null;
 const titles=['DOMRA','Камень, медь и стекло','Терраса на крыше стилобата','Двор с фонтаном и садом','Синий час','Башня А, 6 этаж','Трёхкомнатная, 108 м²','Две башни на фоне Ала-Тоо'];
 const texts=['Жилой комплекс на Токтоналиева / Ташкумырской','Скруглённые углы, вертикальные пилоны, медные вставки','Перголы, зелень и места для отдыха','Мощёные дорожки, цветущие деревья и детские площадки','Подсветка фасада, фонтан и фонари после заката','Четыре квартиры на этаже','Кухня, гостиная и две спальни. Дизайн-концепция интерьера','Бишкек, Токтоналиева / Ташкумырская'];
 function buttonState(){if(button){button.textContent=running?'■ Остановить':'▶ Презентация';button.setAttribute('aria-pressed',String(running))}}
 function wait(ms){
  if(reduced.matches)ms=Math.min(ms,1000);
  return new Promise(resolve=>{pauseResolve=resolve;pauseTimer=setTimeout(()=>{pauseTimer=0;pauseResolve=null;resolve()},ms)});
 }
 function stop(){
  if(!running)return;
  running=false;generation++;views.cancel();daylight.cancelTween?.();
  clearTimeout(pauseTimer);pauseTimer=0;pauseResolve?.();pauseResolve=null;
  buttonState();onTitle('',-1);
 }
 const userStop=e=>{
  if(!running)return;
  if(e.type==='keydown'&&e.key!=='Escape')return;
  if(button&&e.target===button)return;
  stop();
 };
 for(const type of ['pointerdown','wheel','keydown'])addEventListener(type,userStop,{capture:true,passive:type!=='keydown'});
 async function start(){
  if(running){stop();return}
  running=true;const id=++generation;buttonState();
  const flip=fn=>reduced.matches&&dissolve?dissolve.run(fn,280,true):fn();
  const step=async(i,move,fade=true)=>{
   if(!running||id!==generation)return false;
   onTitle(titles[i],i,texts[i]);
   if(fade&&reduced.matches&&dissolve)await dissolve.run(()=>{move()},280,true);
   else await move();
   if(!running||id!==generation)return false;
   onTitle(titles[i],i,texts[i]);
   await wait(pauseMs);
   return running&&id===generation;
  };
  try{
   explorer.close();daylight.tweenTo(startHour,getDate(),onHour);
   // view:'' — not a preset: a resize or quality change must not snap the camera back to «Фасад».
   const general={target:new THREE.Vector3(0,32,0),phi:1.5,theta:.2,distance:235};
   if(!await step(0,()=>views.flyTo(general,{view:''})))return;
   if(!await step(1,()=>views.select('front')))return;
   if(!await step(2,()=>views.select('terrace')))return;
   if(!await step(3,()=>views.select('courtyard')))return;
   if(!await step(4,()=>daylight.tweenTo(duskHour(),getDate(),onHour)))return;
   if(!await step(5,async()=>{await flip(()=>explorer.open());await wait(1500);await flip(()=>explorer.pickTower('A'));await wait(1500);await flip(()=>explorer.pickFloor(6));await wait(2000)},false))return;
   if(!await step(6,async()=>{await flip(()=>explorer.pickApartment(0));await wait(5000)},false))return;
   if(!await step(7,async()=>{explorer.close();await views.flyTo(general,{view:''})}))return;
  }finally{if(id===generation){running=false;buttonState();onTitle('',-1)}}
 }
 button?.addEventListener('click',()=>{if(running)stop();else start()});
 buttonState();
 return {start,stop,get running(){return running}};
}
