// Walk by scrolling (owner, 2026-12-26): the 3D picture stays in place while the page moves, and the scroll leads the camera —
// facade, terrace, courtyard, then a real flat and the view from its window. Markup: #walk in index.html, look: css/story.css.
// At the very top nothing changes: the picture turns by hand as before. Above the picture lie the steps, so a wheel or a
// finger scrolls the page there and never turns the camera.
import * as THREE from 'three';

const FLAT={tower:'A',floor:6,apartment:0};   // 3-К «А», the reference flat
const FLAT_AT=4,WINDOW_AT=5;                  // steps that show it
const wait=ms=>new Promise(r=>setTimeout(r,ms));

export function createScrollTour({views,camera,controls,explorer,quality,onStart=()=>{},onEvening=()=>{},onEnd=()=>{}}){
 const root=document.getElementById('walk');if(!root)return null;
 const steps=[...root.querySelectorAll('.walk-step')],reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let touring=false,at=0,poses=null,legs=[],aspect=0,limits=null;
 // The flat: `have` is what stands on the screen, `want` what the scroll asks for; syncFlat() works one towards the other.
 let have='none',want='none',busy=false,since=0,mine=false;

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
   {target:v(15.7,23,-18),phi:1.32,theta:Math.PI*.46,distance:60*back},     // up to the 6th floor of tower A
   {target:v(0,44,0),phi:1.5,theta:-.25,distance:150*back}];                // mountains: only where the flat is not shown
  legs=poses.slice(1).map((p,i)=>views.leg(poses[i],p));
 }
 const withFlat=()=>quality.name!=='lite';   // a weak phone sees the outside poses instead
 // The scroll may come closer than the hand; the Explorer keeps and restores the usual limits itself, so it must find them.
 const free=on=>{[controls.minDistance,controls.maxDistance]=on?[1,1e4]:limits};
 function begin(){
  touring=true;at=0;mine=false;document.body.classList.add('is-touring');onStart();views.cancel();
  if(explorer.state.state!=='off')explorer.close();
  limits=[controls.minDistance,controls.maxDistance];free(true);
 }
 function end(){
  touring=false;document.body.classList.remove('is-touring');
  if(mine)return;
  free(false);  views.select('front',false);onEnd();
 }
 async function syncFlat(){
  if(busy)return;busy=true;
  try{while(have!==want&&(touring||have!=='none')){
   if(want==='none'){if(have==='inside'){explorer.setInside(false,false);onEvening(false)}explorer.close();have='none';if(touring)free(true)}
   else if(have==='none'){
    have='opening';free(false);
    explorer.open();explorer.pickTower(FLAT.tower);explorer.pickFloor(FLAT.floor);
    for(let i=0;i<100&&want!=='none'&&explorer.state.state!=='apartment';i++){await wait(i?120:700);if(want!=='none')explorer.pickApartment(FLAT.apartment)}
   }else if(have==='opening')have='above';
   else if(want==='inside'){
    for(let i=0;i<200&&want==='inside'&&!explorer.state.inside;i++){explorer.setInside(true);if(!explorer.state.inside)await wait(120)}
    if(explorer.state.inside){have='inside';explorer.walker.enable(false);onEvening(true)}   // arrow keys go on scrolling the page
   }else{explorer.setInside(false);have='above';onEvening(false)}
  }}finally{busy=false}
 }
 function update(now,dt){
  const p=progress();
  if(!touring){if(p<=.04||!views.fittedPose('front'))return;begin()}
  else if(p<=.004){want='none';if(!mine)syncFlat();if(have==='none'||mine)end();return}
  if(!poses||Math.abs(camera.aspect-aspect)>1e-3)build();
  at=reduced.matches?Math.round(p):at+(p-at)*(1-Math.exp(-Math.min(dt,100)/260));
  if(Math.abs(p-at)<.0005)at=p;
  const next=!withFlat()||p<FLAT_AT-.4?'none':p<WINDOW_AT-.45?'above':'inside';
  if(next!==want){want=next;since=now}
  // A quick scroll past the flat does not load it.
  if(want!==have&&(want==='none'||now-since>450))syncFlat();
  if(have==='none'){const i=Math.min(legs.length-1,Math.floor(at));legs[i](at-i)}
 }
 if(!withFlat()){
  const last=steps.at(-1);last.querySelector('.story-title').textContent='Вершины Ала‑Тоо';
  last.querySelector('.story-lead').textContent='Снежный хребет стоит прямо за башнями, на юге города.';
  last.querySelector('.walk-enter').textContent='Выбрать квартиру';
 }
 // «Осмотреться самому»: the visitor stays in the flat, the page returns to the top.
 root.querySelector('.walk-enter')?.addEventListener('click',()=>{
  if(have!=='inside'){if(busy)return;mine=true;scrollTo({top:0,behavior:'instant'});free(false);explorer.open();return}
  mine=true;have=want='none';explorer.walker.enable(true);scrollTo({top:0,behavior:'instant'});
 });
 return {update,get touring(){return touring},get state(){return {at,have,want,p:progress()}}};
}
