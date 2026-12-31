// The walk: a mode of its own, switched on by «Прогулка» → «Обзор комплекса» and off by «Выйти из прогулки» or Esc (owner, 2026-12-26). While it
// is on, the page holds only the 3D picture, which stays in place, and the steps over it; the scroll leads the camera — facade,
// terrace, courtyard, then a real flat and the view from its window. While it is off, the page knows nothing of it.
// Markup: #walk in index.html, look: css/story.css.
import * as THREE from 'three';

// 3-К «А» on the 7th floor (owner, 2026-12-26). The view is the owner's own shot of the living room with the Ala-Too in its window; source OBJ metres, `down` — radians.
const FLAT={tower:'A',floor:7,apartment:0,view:{eye:[.25,-623.85],look:[-3.89,-626.65],down:.063}};
const FLAT_AT=3.9,WINDOW_AT=4.75;   // where the camera has to be for the flat from above and for the view from its window
// The camera follows the page softly: it gathers speed, slows down and never hurries, however sharp the scroll. Steps a second;
// far behind the page it may go faster. The picture never turns quicker than TURN degrees a second.
const PACE=.4,CATCH_UP=.3,TURN=30;
// The way is one curve through all the stops: the camera slows down at a stop to this share of its speed, but does not stand still
// (owner, 2026-12-31: it froze at every step and leapt over the podium).
const SLOW=.3;
const soft=k=>{k=Math.max(0,Math.min(1,k));return k*k*k*(k*(k*6-15)+10)};

export function createScrollTour({views,camera,controls,explorer,quality,makeReady=async()=>true,onStart=()=>{},onFlat=()=>{},onEnd=()=>{},onLeave=()=>{}}){
 const root=document.getElementById('walk');if(!root)return null;
 const exit=root.querySelector('.walk-exit'),hint=root.querySelector('.walk-hint'),canvas=controls.domElement;
 const steps=[...root.querySelectorAll('.walk-step')],reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let on=false,touring=false,at=0,speed=0,track=null,aspect=0,limits=null;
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
  const stop=(n,p)=>({n,p:new THREE.Vector3().setFromSpherical(new THREE.Spherical(p.distance,p.phi,p.theta)).add(p.target),l:p.target}),by=(p,l)=>({p:v(...p),l:v(...l)});
  const knots=[stop(0,views.fittedPose('front')),
   stop(1,{target:v(-6,20,-10),phi:1.52,theta:Math.PI*1.33,distance:62*back}),      // facade: stone and copper
   stop(2,{target:v(-12,12-low,-16),phi:1.2,theta:Math.PI*1.2,distance:36*back}),       // roof garden
   by([-13,22.5,-20],[-1,9,2]),by([.8,20,.2],[8,4,14]),by([16,17,6.5],[7,2.5,13]),   // over the garden, between the towers and round the fountain
   stop(3,{target:v(9-side*.74,3.5-low,10+side*.67),phi:1.3,theta:Math.PI*.235,distance:33*back}),        // courtyard
   by([aspect<1?70:56,25,29],[11,13,-2]),
   stop(4,{target:v(15.7,26.6,-18),phi:1.32,theta:Math.PI*.46,distance:60*back})];     // up to the 7th floor of tower A
  if(!withFlat())knots.push(by([78,48,70],[8,36,-6]),stop(5,{target:v(0,44,0),phi:1.5,theta:-.25,distance:150*back}));   // mountains: only where the flat is not shown
  track=lay(knots);
 }
 // Place and gaze run along the same curve; its length gives the speed, eased between the stops.
 function lay(knots){
  const N=60,m=knots.length-1,place=new THREE.CatmullRomCurve3(knots.map(k=>k.p),false,'catmullrom',.5),gaze=new THREE.CatmullRomCurve3(knots.map(k=>k.l),false,'catmullrom',.5);
  place.arcLengthDivisions=m*N;const len=place.getLengths(),stops=knots.flatMap((k,i)=>k.n===undefined?[]:[len[i*N]]),last=stops.length-1;
  const slope=stops.map((s,i)=>i===0||i===last?0:SLOW*Math.min(s-stops[i-1],stops[i+1]-s));
  const pose=a=>{
   a=Math.max(0,Math.min(last,a));const i=Math.min(last-1,Math.floor(a)),k=a-i,d=stops[i+1]-stops[i],q=k*k,c=q*k;
   const s=stops[i]+(3*q-2*c)*d+(c-2*q+k)*slope[i]+(c-q)*slope[i+1],t=place.getUtoTmapping(0,Math.max(0,Math.min(len.at(-1),s)));
   return {p:place.getPoint(t),l:gaze.getPoint(t)};
  };
  // How fast each part of the way may be taken.
  const turns=[],dir=a=>{const {p,l}=pose(a);return l.sub(p).normalize()};
  for(let i=0;i<last*50;i++)turns.push(dir(i/50).angleTo(dir((i+1)/50))*THREE.MathUtils.RAD2DEG*50);
  const pace=a=>{const i=Math.max(0,Math.min(turns.length-1,Math.floor(a*50)));let most=1;for(let j=Math.max(0,i-4);j<=Math.min(turns.length-1,i+4);j++)most=Math.max(most,turns[j]);return TURN/most};
  return {pose,pace,last,knots};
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
   if(!rehearsed)for(const {p,l} of track.knots.slice(1)){
    free(true);controls.target.copy(l);camera.position.copy(p);controls.update();camera.updateMatrixWorld();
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
  if(want!=='none'&&have==='none'&&explorer.kept){free(false);room=explorer.showKept();fromAbove(1);onFlat('above');have='above'}
  if(want==='inside'&&have==='above'){explorer.stepIn();entered=performance.now();have='inside';onFlat('inside')}
  if(want==='above'&&have==='inside'){explorer.stepOut();fromAbove(0);have='above';onFlat('above')}
 }
 // In the flat the walk leads the camera too. From above: it glides over from where it was, then sinks towards the living room
 // as the page is scrolled. Inside: a few slow seconds of coming in and turning to the window.
 let room=null,entered=0,since0=0,from=null;const IN=7500,OVER=2600,q0=new THREE.Vector3(),q1=new THREE.Vector3();
 function fromAbove(glide){since0=glide?performance.now():-1e9;from={p:camera.position.clone(),l:controls.target.clone()}}
 function leadFlat(now){
  if(!room)return;
  if(have==='above'){
   const {top,eye}=room,k=soft((at-4)/(WINDOW_AT-4))*.42,w=soft((now-since0)/OVER);
   q1.copy(top.target).lerp(eye,k);q0.setFromSpherical(new THREE.Spherical(top.distance,top.phi,top.theta)).add(top.target).lerp(eye,k);
   views.drive(q0.lerpVectors(from.p,q0,w),q1.lerpVectors(from.l,q1,w));
  }else if(have==='inside'&&now-entered<IN+100){
   const {eye,look,down}=room,w=1-Math.pow(1-Math.min(1,(now-entered)/IN),3);
   q1.copy(look).sub(eye).setY(0).normalize();q0.copy(eye).addScaledVector(q1,-.35*(1-w));
   q1.applyAxisAngle(camera.up,-.3*(1-w)).multiplyScalar(Math.cos(down)).setY(-Math.sin(down)).multiplyScalar(.05).add(q0);
   views.drive(q0,q1);
  }
 }
 function follow(goal,s){
  const calm=have==='none'?track.pace(at):1,most=Math.min(Math.max(PACE,CATCH_UP*Math.abs(goal-at)),calm);
  for(const n=Math.ceil(s/.02),h=s/n;s>1e-6;s-=h){speed+=(Math.max(-most,Math.min(most,goal-at))-speed)*(1-Math.exp(-h/.25));at+=speed*h}
  if(Math.abs(goal-at)<.0005&&Math.abs(speed)<.005){at=goal;speed=0}
 }
 function update(now,dt){
  if(!on){if(touring){want='none';if(!mine)syncFlat();end()}
   else if(mine&&!explorer.state.inside){mine=false;onLeave()}   // the visitor has left the flat the walk brought them to
   return}
  const p=progress();hint.classList.toggle('is-last',p>steps.length-.6);
  if(!track||Math.abs(camera.aspect-aspect)>1e-3)build();
  if(reduced.matches)at=Math.round(p);else follow(p,Math.min(dt,100)/1000);
  const next=!withFlat()||at<FLAT_AT?'none':at<WINDOW_AT?'above':'inside';
  if(next!==want){want=next;since=now}
  if(want!==have&&(want==='none'||now-since>200))syncFlat();   // not on a quick scroll past it
  if(have==='none'){const {p,l}=track.pose(at);views.drive(p,l)}else leadFlat(now);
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
  mine=true;have=want='none';explorer.stayInside();stop();
 });
 return {update,start,stop,rehearse,get ready(){return ready()},get starting(){return starting},get touring(){return touring},get moving(){return touring&&speed!==0},get state(){return {at,have,want,p:on?progress():0}}};
}
