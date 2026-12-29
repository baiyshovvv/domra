// The walk: a mode of its own, switched on by «Прогулка» → «Обзор комплекса» and off by «Выйти из прогулки» or Esc (owner, 2026-12-26). While it
// is on, the page holds only the 3D picture, which stays in place, and the steps over it; the scroll leads the camera — facade,
// terrace, courtyard, then a real flat and the view from its window. While it is off, the page knows nothing of it.
// Markup: #walk in index.html, look: css/story.css.
import * as THREE from 'three';

// 3-К «А» on the 7th floor (owner, 2026-12-26). The view is the owner's own shot of the living room with the Ala-Too in its window; source OBJ metres, `down` — radians.
const FLAT={tower:'A',floor:7,apartment:0,view:{eye:[.25,-623.85],look:[-3.89,-626.65],down:.063}};
const FLAT_AT=3.9,WINDOW_AT=4.75;   // where the camera has to be for the flat from above and for the view from its window
// The camera follows the page softly: it gathers speed, slows down and never hurries, however sharp the scroll. Steps a second;
// far behind the page it may go faster.
const PACE=.4,CATCH_UP=.3;

export function createScrollTour({views,camera,controls,explorer,quality,makeReady=async()=>true,onStart=()=>{},onFlat=()=>{},onEnd=()=>{},onLeave=()=>{}}){
 const root=document.getElementById('walk');if(!root)return null;
 const exit=root.querySelector('.walk-exit'),hint=root.querySelector('.walk-hint'),canvas=controls.domElement;
 const steps=[...root.querySelectorAll('.walk-step')],reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let on=false,touring=false,at=0,speed=0,poses=null,legs=[],aspect=0,limits=null;
 // The flat: `have` is what stands on the screen, `want` what the scroll asks for.
 let have='none',want='none',since=0,mine=false,rehearsed=false,starting=false;

 // Stops of the scroll: 0 — the top of the page, n — step n in the middle of the window. Between them a fraction.
 function progress(){
  const y=scrollY,h=innerHeight;let last=0;
  for(let i=0;i<steps.length;i++){
   const s=steps[i],c=s.offsetTop+root.offsetTop+s.offsetHeight/2-h/2;
   if(y<c)return i+Math.max(0,(y-last)/(c-last));
   last=c;
  }
  return steps.length;
 }
 function build(){
  aspect=camera.aspect;
  const low=aspect<1?5:0,side=aspect<1?0:5;   // the card lies at the bottom of an upright screen, else at the side: the subject makes room
  const back=Math.min(1.7,Math.max(1,1.15/aspect)),v=(x,y,z)=>new THREE.Vector3(x,y,z);
  poses=[views.fittedPose('front'),
   {target:v(-6,20,-10),phi:1.52,theta:Math.PI*1.33,distance:62*back},      // facade: stone and copper
   {target:v(-12,12-low,-16),phi:1.2,theta:Math.PI*1.2,distance:36*back},       // roof garden
   {target:v(9-side*.74,3.5-low,10+side*.67),phi:1.3,theta:Math.PI*.235,distance:33*back},        // courtyard
   {target:v(15.7,26.6,-18),phi:1.32,theta:Math.PI*.46,distance:60*back},     // up to the 7th floor of tower A
   {target:v(0,44,0),phi:1.5,theta:-.25,distance:150*back}];                // mountains: only where the flat is not shown
  legs=poses.slice(1).map((p,i)=>views.leg(poses[i],p));
 }
 const withFlat=()=>quality.name!=='lite';   // a weak phone sees the outside poses instead
 // The scroll may come closer than the hand; the Explorer keeps and restores the usual limits itself, so it must find them.
 const free=on=>{[controls.minDistance,controls.maxDistance]=on?[1,1e4]:limits};
 function begin(){
  // The picture gives the wheel and the finger to the page: where no card lies over it, it caught them and the page stuck.
  controls.enabled=false;canvas.style.touchAction='auto';
  touring=true;at=speed=0;mine=false;document.body.classList.add('is-touring');onStart();views.cancel();
  if(explorer.state.state!=='off')explorer.close();
  limits=[controls.minDistance,controls.maxDistance];free(true);
 }
 function end(){
  controls.enabled=true;canvas.style.touchAction='none';
  touring=false;document.body.classList.remove('is-touring');
  if(mine)return;
  free(false);views.select('front',false);onEnd();
 }
 // Everything the walk shows is built before it starts, usually while the page stands still after the opening (js/main.js
 // prepareWalk): every stop is drawn once, the flat is loaded, furnished and put away. Nothing is loaded on the way.
 const ready=()=>!withFlat()||rehearsed&&explorer.kept;
 async function rehearse({alive,prepare,frame,light,indoor}){
  build();limits=[controls.minDistance,controls.maxDistance];
  try{
   if(!rehearsed)for(const p of poses.slice(1,-1)){
    free(true);controls.target.copy(p.target);camera.position.setFromSpherical(new THREE.Spherical(p.distance,p.phi,p.theta)).add(p.target);controls.update();camera.updateMatrixWorld();
    await prepare();if(!alive())return false;frame();
   }
   free(false);
   return rehearsed=await explorer.stock(FLAT,{alive,frame,light,indoor})||rehearsed;
  }finally{if(!explorer.kept){explorer.unstock();free(false)}}
 }
 // Pressed before all is ready: the sign stays until it is. A touch elsewhere or a key calls it off.
 const sign=document.createElement('div');sign.className='apt-loader';sign.setAttribute('role','status');sign.innerHTML='<b></b><i></i><span>Готовим прогулку</span>';canvas.parentElement.append(sign);
 async function start(){
  if(on||touring||starting||!views.fittedPose('front'))return;
  if(!ready()){starting=true;sign.classList.add('is-on');const ok=await makeReady();sign.classList.remove('is-on');starting=false;if(!ok)return}
  on=true;history.scrollRestoration='manual';   // a reload in the walk opens the page at the top, not among the stories
  document.body.classList.add('walk-on');scrollTo({top:0,behavior:'instant'});begin();
  steps[0].scrollIntoView({block:'center',behavior:reduced.matches?'instant':'smooth'});   // the first step comes by itself
 }
 // The page is itself again at once; update() closes the flat and gives the controls back.
 function stop(){
  if(!on)return;
  on=false;document.body.classList.remove('walk-on');scrollTo({top:0,behavior:'instant'});history.scrollRestoration='auto';
 }
 function syncFlat(){
  if(want==='none'&&have!=='none'){explorer.putAway();onFlat('none');have='none';if(touring)free(true)}
  if(want!=='none'&&have==='none'&&explorer.kept){free(false);explorer.showKept();onFlat('above');have='above'}
  if(want==='inside'&&have==='above'){explorer.stepIn();explorer.walker.enable(false);have='inside';onFlat('inside')}   // arrow keys go on scrolling the page
  if(want==='above'&&have==='inside'){explorer.stepOut();have='above';onFlat('above')}
 }
 function follow(goal,s){
  const most=Math.max(PACE,CATCH_UP*Math.abs(goal-at));
  for(const n=Math.ceil(s/.02),h=s/n;s>1e-6;s-=h){speed+=(Math.max(-most,Math.min(most,goal-at))-speed)*(1-Math.exp(-h/.25));at+=speed*h}
  if(Math.abs(goal-at)<.0005&&Math.abs(speed)<.005){at=goal;speed=0}
 }
 function update(now,dt){
  if(!on){if(touring){want='none';if(!mine)syncFlat();end()}
   else if(mine&&!explorer.state.inside){mine=false;onLeave()}   // the visitor has left the flat the walk brought them to
   return}
  const p=progress();hint.classList.toggle('is-last',p>steps.length-.6);
  if(!poses||Math.abs(camera.aspect-aspect)>1e-3)build();
  if(reduced.matches)at=Math.round(p);else follow(p,Math.min(dt,100)/1000);
  const next=!withFlat()||at<FLAT_AT?'none':at<WINDOW_AT?'above':'inside';
  if(next!==want){want=next;since=now}
  if(want!==have&&(want==='none'||now-since>200))syncFlat();   // not on a quick scroll past it
  if(have==='none'){const i=Math.min(legs.length-1,Math.floor(at));legs[i](at-i)}
 }
 if(!withFlat()){
  const last=steps.at(-1);last.querySelector('.story-title').textContent='Вершины Ала‑Тоо';
  last.querySelector('.story-lead').textContent='Снежный хребет стоит прямо за башнями, на юге города.';
  last.querySelector('.walk-enter').textContent='Выбрать квартиру';
 }
 document.getElementById('walk-tour')?.addEventListener('click',start);exit.addEventListener('click',stop);
 addEventListener('keydown',e=>{if(on&&e.key==='Escape'){e.stopImmediatePropagation();stop()}},{capture:true});
 // «Осмотреться самому»: the visitor stays in the flat, the walk is over.
 root.querySelector('.walk-enter')?.addEventListener('click',()=>{
  if(withFlat()&&have!=='inside'){want='inside';syncFlat()}   // pressed while the camera is still on its way
  if(have!=='inside'){stop();explorer.close();update();explorer.open();return}
  mine=true;have=want='none';explorer.walker.enable(true);stop();
 });
 return {update,start,stop,rehearse,get ready(){return ready()},get starting(){return starting},get touring(){return touring},get moving(){return touring&&speed!==0},get state(){return {at,have,want,p:on?progress():0}}};
}
