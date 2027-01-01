// Preset views and one cancellable camera flight controller for outdoor navigation.
import * as THREE from 'three';

const EASE = t => { // cubic-bezier(.22,.61,.36,1), solved for the x coordinate
 let x=t;
 for(let i=0;i<5;i++){
  const f=3*.22*(1-x)**2*x+3*.36*(1-x)*x*x+x*x*x-t;
  const d=3*.22*(1-x)**2+6*(.36-.22)*(1-x)*x+3*(1-.36)*x*x;
  x=THREE.MathUtils.clamp(x-f/Math.max(d,1e-5),0,1);
 }
 return 3*.61*(1-x)**2*x+3*(1-x)*x*x+x*x*x;
};
const INTRO_MS=10000,EASE_FLIGHT=t=>t*t*(3-2*t);   // the opening flight: slow start and slow stop
const smooth=t=>{t=THREE.MathUtils.clamp(t,0,1);return t*t*(3-2*t)};
const nearBoxXZ=(p,b)=>{
 const dx=Math.max(b.min.x-p.x,0,p.x-b.max.x),dz=Math.max(b.min.z-p.z,0,p.z-b.max.z);
 return Math.hypot(dx,dz);
};

export function createCameraViews(camera,controls,onViewChange=()=>{},onTransition=()=>{}){
 let modelBox=null,activeView='front',transition=null,fittedAspect=0;
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 function setViewState(view){activeView=view;onViewChange(view)}
 // «Терраса» is looked at from its open corner, between the south and the east: turned further, the towers stood in the way, and the camera
 // could not come nearer than 40 m (owner, 2027-01-01). The limits hold while this view is on; anything that leads the camera elsewhere lifts them.
 const LIMITS={terrace:{minDistance:15,maxDistance:80,minPolarAngle:.5,maxPolarAngle:1.36,minAzimuthAngle:-Math.PI+.04,maxAzimuthAngle:-Math.PI/2-.04}};
 let free=null;
 function limit(view){
  if(free){Object.assign(controls,free);free=null}
  const l=LIMITS[view];if(!l||view!==activeView)return;
  free={};for(const k in l)free[k]=controls[k];Object.assign(controls,l);
 }
 function finish(state){
  const t=transition;if(!t)return;
  transition=null;controls.enableDamping=true;
  onTransition(state);
  if(state==='end'){limit(activeView);t.onDone?.()}
  t.resolve({status:state});
 }
 function cancel(){limit(null);finish('cancel')}

 function fittedPose(view){
  if(!modelBox)return null;
  const size=modelBox.getSize(new THREE.Vector3()),target=modelBox.getCenter(new THREE.Vector3());
  const angles={front:[1.5,Math.PI*1.235],courtyard:[1.05,Math.PI/4],terrace:[1.2,Math.PI*1.23]};
  if(!angles[view])return null;
  const [phi,theta]=angles[view];
  const direction=new THREE.Vector3().setFromSpherical(new THREE.Spherical(1,phi,theta));
  const right=new THREE.Vector3().crossVectors(camera.up,direction).normalize();
  const up=new THREE.Vector3().crossVectors(direction,right).normalize();
  const tanV=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)),tanH=tanV*camera.aspect;
  let distance=0;
  for(const x of [modelBox.min.x,modelBox.max.x])for(const y of [modelBox.min.y,modelBox.max.y])for(const z of [modelBox.min.z,modelBox.max.z]){
   const p=new THREE.Vector3(x,y,z).sub(target),depth=p.dot(direction);
   distance=Math.max(distance,depth+Math.abs(p.dot(right))/(tanH*.86),depth+Math.abs(p.dot(up))/(tanV*.76));
  }
  if(view==='courtyard')return {target:new THREE.Vector3(target.x+9,4,target.z+11),phi,theta,distance:controls.minDistance};
  if(view==='terrace'){   // the corner where both rows of pergolas meet; on an upright phone it lies in the middle, or the grey roof took half the picture
   const narrow=camera.aspect<.75,back=narrow?2:4;
   return {target:new THREE.Vector3(target.x-back,11.5,target.z-back),phi,theta,distance:narrow?42:camera.aspect>1.2?33:36};
  }
  // Low, near eye level with the upper floors, from the terrace side: the podium garden between the towers (owner, 2026-12-22).
  // On wide screens the pair sits right of centre, which leaves the lower left corner for the title.
  if(camera.aspect>1.2)target.addScaledVector(right,-size.length()*.07);
  return {target,phi,theta,distance:Math.max(distance,size.length()*.55)*(camera.aspect>1.2?.94:1)};
 }
 function currentPose(){
  const s=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
  return {target:controls.target.clone(),phi:s.phi,theta:s.theta,distance:s.radius};
 }
 function normalizedPose(p){return {...p,target:p.target.clone(),phi:p.phi,theta:p.theta,distance:p.distance}}
 function position(p){return new THREE.Vector3().setFromSpherical(new THREE.Spherical(p.distance,p.phi,p.theta)).add(p.target)}
 function sample(from,to,u,arc=false,guard=false,level=false){
  const target=from.target.clone().lerp(to.target,u);
  const a=position(from).sub(from.target),b=position(to).sub(to.target);
  const ra=a.length(),rb=b.length(),na=a.normalize(),nb=b.normalize();
  let dir=na.clone().lerp(nb,u);
  if(dir.lengthSq()<1e-8)dir=na.clone().applyAxisAngle(new THREE.Vector3(0,1,0),Math.PI*u);
  dir.normalize();
  // Spherical interpolation around a moving target; a larger radius gives the camera room to orbit.
  const thetaA=Math.atan2(na.x,na.z),thetaB=Math.atan2(nb.x,nb.z);
  const delta=Math.atan2(Math.sin(thetaB-thetaA),Math.cos(thetaB-thetaA));
  const theta=thetaA+delta*u,phi=level?THREE.MathUtils.lerp(Math.acos(na.y),Math.acos(nb.y),u):Math.acos(THREE.MathUtils.clamp(dir.y,-1,1));   // level: half a turn around, not over the top
  const radius=THREE.MathUtils.lerp(ra,rb,u);
  const p=new THREE.Vector3().setFromSpherical(new THREE.Spherical(radius,phi,theta)).add(target);
  if(arc)p.y+=Math.sin(Math.PI*u)*arc;
  if(guard&&modelBox&&u>0&&u<1){
   const b=modelBox.clone().expandByScalar(4),d=nearBoxXZ(p,b);
   // The lift is fully in place before the horizontal path enters the footprint.
   const lift=1-smooth(d/18);
   p.y=Math.max(p.y,THREE.MathUtils.lerp(p.y,b.max.y+1,lift));
  }
  return {position:p,target};
 }
 function pathHits(from,to,arc,level=false){
  if(!modelBox)return false;
  const b=modelBox.clone().expandByScalar(4);
  for(let i=1;i<80;i++)if(b.containsPoint(sample(from,to,i/80,arc,false,level).position))return true;
  return false;
 }
 function flightDuration(from,to){
  const a=position(from),b=position(to);
  const aa=a.clone().sub(from.target).normalize(),bb=b.clone().sub(to.target).normalize();
  const angle=aa.angleTo(bb),metres=a.distanceTo(b);
  return THREE.MathUtils.clamp(1200+angle*380+metres*2.2,1200,2400);
 }
 function flyTo(pose,options='explorer'){
  if(!pose)return Promise.resolve({status:'cancel'});
  fittedAspect=camera.aspect;
  // Old callers pass a view string; new callers pass {duration,arc,onDone,view,guard}.
  const opts=typeof options==='string'?{view:options}:options||{};
  cancel();setViewState(opts.view??'explorer');
  controls.update();
  const from=currentPose(),to=normalizedPose(pose),arc=opts.arc===true?20:Math.max(0,Number(opts.arc)||0);
  // Views on opposite sides (front and courtyard): go around the towers, not over the top.
  const level=opts.level??Math.abs(Math.atan2(Math.sin(to.theta-from.theta),Math.cos(to.theta-from.theta)))>2;
  const guard=opts.guard!==false&&pathHits(from,to,arc,level);
  const duration=reducedMotion.matches?0:(opts.duration??flightDuration(from,to));
  return new Promise(resolve=>{
   transition={ease:opts.ease??EASE,level,start:performance.now(),duration,from,to,arc,guard,resolve,onDone:opts.onDone,step:opts.step};
   controls.enableDamping=false;onTransition('start');
   if(!duration)update(performance.now());
  });
 }
 function select(view,animate=true){return flyTo(fittedPose(view),{view,duration:animate?undefined:0})}
 // The window changed its shape: fit the preset again. A running flight goes on to the new end point, and a change of
 // resolution alone (js/quality.js lowers it under load) must not move the camera at all.
 function refit(){
  const same=Math.abs(camera.aspect-fittedAspect)<1e-3;fittedAspect=camera.aspect;
  if(same)return;
  const pose=fittedPose(activeView);if(!pose)return;
  if(transition)transition.to=normalizedPose(pose);else select(activeView,false);
 }
 function update(now){
  if(!transition)return;
  const t=transition,k=t.duration?THREE.MathUtils.clamp((now-t.start)/t.duration,0,1):1;
  const p=sample(t.from,t.to,t.ease(k),t.arc,t.guard,t.level);
  camera.position.copy(p.position);controls.target.copy(p.target);controls.update();t.step?.(k);
  if(k===1)finish('end');
 }
 // The camera led from outside, frame by frame (js/scroll-tour.js).
 function drive(position,target){
  if(transition)cancel();else limit(null);if(activeView!==null)setViewState(null);
  camera.position.copy(position);controls.target.copy(target);controls.update();
 }
 // step(k) follows the flight from 0 to 1 (the sunset in js/main.js).
 function intro(step){
  const end=fittedPose('front');if(!end)return Promise.resolve({status:'cancel'});
  if(reducedMotion.matches)return select('front',false);
  const start=normalizedPose(end);start.phi=1.5;start.theta=-.3;start.distance*=1.5;start.target.y+=10;
  // Opening: from the north side, the towers against the Ala-Too, round the west where the sun sets, to the main view
  // (owner, 2026-12-26). The main view itself looks north, away from the mountains.
  cancel();controls.target.copy(start.target);camera.position.copy(position(start));controls.update();
  return flyTo(end,{view:'front',duration:INTRO_MS,ease:EASE_FLIGHT,level:true,guard:false,step});
 }
 // Any direct manipulation wins, including keyboard and wheel before OrbitControls emits "start".
 controls.addEventListener('start',()=>{if(transition){cancel();setViewState(null)}});
 const input=()=>{if(transition){cancel();setViewState(null)}};
 controls.domElement?.addEventListener('wheel',input,{passive:true});
 controls.domElement?.addEventListener('pointerdown',input,{passive:true});
 addEventListener('keydown',e=>{if(e.target?.closest?.('input,textarea,select,[contenteditable]'))return;input()});
 return {limit,setModelBox(box){modelBox=box.clone()},select,refit,flyTo,drive,cancel,intro,update,fittedPose,
  samplePath(from,to,n=80){const guard=pathHits(from,to,0);return Array.from({length:n+1},(_,i)=>sample(from,to,i/n,0,guard).position)},
  get activeView(){return activeView}};
}
