// «Пешком»: the visitor walks outside at eye level — in front of the facade, on the playground and in the yard, on the roof
// terrace (owner, 2026-12-29). A mode of its own, chosen in the menu of «Прогулка», loaded by its button; «Выйти» or Esc ends it.
// Walking itself — js/walk.js (the walker of the flats), the sound of steps — js/footsteps.js. The hour and the season stay.
import * as THREE from 'three';
import {createDissolve} from './transitions.js';

const EYE=1.65,TERRACE=10.3;
// box: [minX,maxX,minZ,maxZ] of the ground one may walk on; not: rectangles left out; at/look: where one starts and looks, up — radians.
// The start of the facade is across the street, so that both towers stand in the picture from the ground to the roof.
const PLACES={
 facade:{view:'front',floor:0,box:[-80,32,-88,37],not:[[-26,40,-33.6,40]],cell:.1,pace:1.7,at:[-67,-46],look:[-9,-13],up:.33},
 playground:{view:'courtyard',floor:.05,box:[-3,39,-3,37.2],not:[],cell:.05,at:[12.4,34.8],look:[3,8],up:.2},
 terrace:{view:'terrace',floor:TERRACE,box:[-26,4,-34.6,5.2],not:[],cell:.05,roof:true,at:[-8.6,-4],look:[-13,-30],up:.14}
};

export function createOutdoorWalk({stage,views,camera,controls,explorer,host,scene,onStart=()=>{},onEnd=()=>{}}){
 const {walker,steps}=explorer,canvas=controls.domElement,bar=document.getElementById('stroll'),hint=document.getElementById('stroll-hint');
 const dissolve=createDissolve(host,canvas,()=>stage.render()),maps={};
 let place=null,saved=null,hintTimer=0,down=null;

 // What stands in the way: every solid thing that is seen, trees and benches one by one. Glow, shadows and the ground are not solid
 // (the map takes only what is between shin and head).
 function solids(){
  const list=[];
  scene.updateMatrixWorld(true);
  scene.traverseVisible(o=>{if(o.isMesh&&!o.material.isShaderMaterial&&!o.material.isMeshBasicMaterial&&!o.material.isMeshLambertMaterial)list.push({mesh:o})});
  return list;
 }
 // The roof is an L between the towers: its own finish says where one can stand.
 function roof(){
  const tris=[],v=new THREE.Vector3();
  scene.traverse(o=>{
   if(!o.isMesh||!/DEREVO_OBSIVKA|POVERH_-BETON/.test([].concat(o.material)[0].name||''))return;
   const pos=o.geometry.attributes.position,idx=o.geometry.index,n=idx?idx.count:pos.count;
   for(let i=0;i<n;i+=3){const t=[];let top=-1e9;for(let k=0;k<3;k++){v.fromBufferAttribute(pos,idx?idx.getX(i+k):i+k).applyMatrix4(o.matrixWorld);t.push(v.x,v.z);top=Math.max(top,v.y)}if(top<TERRACE+.15)tris.push(t)}
  });
  const side=(ax,az,bx,bz,x,z)=>(bx-ax)*(z-az)-(bz-az)*(x-ax);
  return (x,z)=>tris.some(([a,b,c,d,e,f])=>{const p=side(a,b,c,d,x,z),q=side(c,d,e,f,x,z),r=side(e,f,a,b,x,z);return p>=0&&q>=0&&r>=0||p<=0&&q<=0&&r<=0});
 }
 function useMap(name){
  if(maps[name]){walker.use(maps[name]);return}
  const {box:[x0,x1,z0,z1],not,floor,cell,roof:onRoof}=PLACES[name],over=onRoof?roof():()=>true;
  maps[name]=walker.build({meshes:solids(),openings:[],floorY:floor,cell,box:new THREE.Box3(new THREE.Vector3(x0,0,z0),new THREE.Vector3(x1,0,z1)),
   inside:(x,z)=>x>x0&&x<x1&&z>z0&&z<z1&&!not.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d)&&over(x,z)});
 }
 const underfoot=()=>place==='terrace'?'deck':place==='playground'&&[[2.1,13,16.2,35.4],[13.4,30.2,2.35,11.5]].some(([a,b,c,d])=>camera.position.x>a&&camera.position.x<b&&camera.position.z>c&&camera.position.z<d)?'rubber':'paving';

 // The lens of the inside view (js/explorer.js): 75° across, at most 90° up.
 function lens(){camera.fov=Math.min(90,Math.max(saved.fov,THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(37.5))/camera.aspect))));camera.updateProjectionMatrix()}
 addEventListener('resize',()=>{if(place)lens()});
 function stand(name){
  const {at,look,up,floor}=PLACES[name],[x,z]=walker.nearestFree(...at,4)||at,turn=Math.atan2(look[0]-x,look[1]-z);
  Object.assign(controls,{minDistance:.01,maxDistance:.2,minPolarAngle:.5,maxPolarAngle:3,enableZoom:false,rotateSpeed:-.35});
  // The orbit target lies 5 cm in front of the eye: turning about it is looking around.
  views.flyTo({target:new THREE.Vector3(x+Math.sin(turn)*Math.cos(up)*.05,floor+EYE+Math.sin(up)*.05,z+Math.cos(turn)*Math.cos(up)*.05),phi:Math.PI/2+up,theta:turn+Math.PI,distance:.05},{view:'explorer',duration:0,guard:false});
 }
 function go(name){
  if(!PLACES[name]||name===place)return;
  const first=!place;if(first){onStart();if(explorer.state.state!=='off')explorer.close()}
  dissolve.run(()=>{
   if(first)saved={fov:camera.fov,near:camera.near,min:controls.minDistance,max:controls.maxDistance,minP:controls.minPolarAngle,maxP:controls.maxPolarAngle,zoom:controls.enableZoom,rot:controls.rotateSpeed};
   place=name;useMap(name);camera.near=.12;lens();stand(name);walker.enable(true);walker.pace=PLACES[name].pace||1.2;
  },500);
  document.body.classList.add('is-walking','is-strolling');steps.wake();
  bar.querySelectorAll('[data-stroll]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.stroll===name)));
  clearTimeout(hintTimer);hint.classList.remove('is-gone');hintTimer=setTimeout(()=>hint.classList.add('is-gone'),7000);
 }
 function stop(){
  if(!place)return;
  const {view}=PLACES[place];place=null;walker.enable(false);walker.pace=1;steps.rest();clearTimeout(hintTimer);
  document.body.classList.remove('is-walking','is-strolling');
  dissolve.run(()=>{
   camera.near=saved.near;camera.fov=saved.fov;camera.updateProjectionMatrix();
   Object.assign(controls,{minDistance:saved.min,maxDistance:saved.max,minPolarAngle:saved.minP,maxPolarAngle:saved.maxP,enableZoom:saved.zoom,rotateSpeed:saved.rot});saved=null;
   views.select(view,false);
  },500);
  onEnd();
 }
 bar.querySelector('.stroll-sound').innerHTML=host.querySelector('.apt-sound').innerHTML;steps.show();
 bar.addEventListener('click',e=>{const b=e.target.closest('[data-stroll]');if(b)go(b.dataset.stroll);else if(e.target.closest('.stroll-exit'))stop()});
 addEventListener('keydown',e=>{if(!place)return;steps.wake();if(e.key==='Escape'){e.stopImmediatePropagation();stop()}},{capture:true});
 for(const type of ['pointerdown','pointerup'])addEventListener(type,()=>{if(place)steps.wake()},true);
 // A click or a tap on the ground walks there.
 canvas.addEventListener('pointerdown',e=>{down=place&&e.isPrimary?[e.clientX,e.clientY,performance.now()]:null});
 canvas.addEventListener('pointerup',e=>{
  if(!down||!place||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6||performance.now()-down[2]>500){down=null;return}
  down=null;const r=canvas.getBoundingClientRect(),ray=new THREE.Raycaster();camera.updateMatrixWorld();
  ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);
  const p=ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-PLACES[place].floor),new THREE.Vector3());
  if(p&&p.distanceTo(camera.position)<60)walker.goTo(p.x,p.z);
 });
 return {go,stop,get on(){return !!place},get place(){return place},
  update(dt){
   if(!place)return;
   const {x,z}=camera.position,went=walker.update(dt);
   steps.walked(went?Math.hypot(camera.position.x-x,camera.position.z-z):0,dt,underfoot);
  }};
}
