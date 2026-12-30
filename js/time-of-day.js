// Daylight for the real site in Bishkek: the sun direction comes from the astronomical
// solar position (js/sun.js) for the chosen date and local hour, and the sky, light colours,
// street lamps and window lights follow the sun's elevation (not the clock), so sunrise and
// sunset happen at the right time for every season.
import * as THREE from 'three';
import {solarPosition,sunDirection} from './sun.js';
import {setSeason} from './season.js';

const P={
 dawn:  {sky:'#2d4566',sun:'#f29b6c',fog:'#6b7785',power:.50,hemi:.65,fill:.3,exposure:.98,ground:'#5c6964',road:'#57616a',lamps:2.2},
 morning:{sky:'#6e9dc9',sun:'#fff0d4',fog:'#b8c8d4',power:3.45,hemi:.50,fill:.16,exposure:.72,ground:'#8a977f',road:'#747c78',lamps:.1},
 noon:  {sky:'#5f95c9',sun:'#fff3e0',fog:'#c2d1dd',power:4.2,hemi:.47,fill:.10,exposure:.66,ground:'#8d987d',road:'#777d7c',lamps:.05},
 golden:{sky:'#5d84b0',sun:'#ffb274',fog:'#e4cbb6',power:4.5,hemi:.42,fill:.10,exposure:.78,ground:'#8c947d',road:'#7a7972',lamps:.55},
 dusk:  {sky:'#2b4170',sun:'#f4a079',fog:'#8493a5',power:.75,hemi:.68,fill:.25,exposure:.98,ground:'#657568',road:'#626b70',lamps:2.1},
 // Blue hour, 5–8° under the horizon: a deep clear sky, cool even light on the stone, every lamp already on.
 blue:  {sky:'#1d4384',sun:'#a8c1f0',fog:'#5f7ba6',power:.30,hemi:.62,fill:.26,exposure:1.02,ground:'#53665f',road:'#5a6672',lamps:3.2},
 night: {sky:'#0f2038',sun:'#90b2dc',fog:'#4e617b',power:.08,hemi:.42,fill:.20,exposure:.95,ground:'#43544d',road:'#4c5961',lamps:3.4}
};
// Palette stops by solar elevation (degrees). Morning and evening light differ in colour.
const MORNING=[[-14,P.night],[-4,P.dawn],[6,P.morning],[25,P.noon]];
const EVENING=[[-14,P.night],[-6.5,P.blue],[-2.5,P.dusk],[3,P.golden],[20,P.noon]];

const colorLerp=(a,b,k)=>new THREE.Color(a).lerp(new THREE.Color(b),k);
const lerp=(a,b,k)=>a+(b-a)*k;

export const MIN_HOUR=6,MAX_HOUR=22;

export function createDaylight({stage,landscape,mountains,nightWindows,sky,host}){
 const {scene,renderer,sun,hemi,fill}=stage;
 const nightListeners=[];
 let last=null,lastShadow=-Infinity,tween=null,shownHour=17;
 function apply(hour,date,{throttleShadow=false,skyEvery=0}={}){
  shownHour=hour;setSeason(date);
  stage.setShadowThrottle(throttleShadow?150:0);
  const {elevation,azimuth}=solarPosition(date,hour);
  const afternoon=solarPosition(date,hour+.05).elevation<elevation;
  const stops=afternoon?EVENING:MORNING;
  let i=0;while(i<stops.length-2&&elevation>stops[i+1][0])i++;
  const [ea,a]=stops[i],[eb,b]=stops[i+1],k=THREE.MathUtils.clamp((elevation-ea)/(eb-ea),0,1);
  const p=key=>lerp(a[key],b[key],k), c=key=>colorLerp(a[key],b[key],k);
  sun.color.copy(c('sun'));sun.intensity=p('power');hemi.intensity=p('hemi');fill.intensity=p('fill');renderer.toneMappingExposure=p('exposure');
  landscape.groundMaterial.color.copy(c('ground'));landscape.roadMat.color.copy(c('road'));scene.fog.color.copy(c('fog'));
  for(const mat of landscape.lampBulbs)mat.emissiveIntensity=p('lamps');
  // Street and courtyard lights switch on through civil twilight.
  const nightStrength=1-THREE.MathUtils.smoothstep(elevation,-6,2);
  for(const lamp of landscape.eveningLights)lamp.intensity=38*nightStrength;
  for(const accent of landscape.facadeLights)accent.intensity=175*nightStrength;
  for(const fn of nightListeners)fn(nightStrength,shownHour,elevation);
  // Apartment windows light up one by one from just before sunset; all that will be lit are on by the blue hour.
  nightWindows.setDarkness(THREE.MathUtils.clamp((2.5-elevation)/8.5,0,1));
  mountains.update(c('fog'),date,{dir:sunDirection(elevation,azimuth),color:c('sun'),power:p('power')});

  // Real sun direction. Below the horizon the (now moonlight-weak) light is held just above it.
  const dir=sunDirection(Math.max(elevation,4),azimuth);
  sun.position.set(dir.x*160,20+dir.y*160,dir.z*160);
  const skyColor=c('sky').getStyle(),fogColor=c('fog').getStyle(),sunColor=c('sun').getStyle();
  host.style.background=elevation<-4?`linear-gradient(${skyColor}, ${fogColor} 95%)`:`linear-gradient(${skyColor} 0%, ${fogColor} 100%)`;
  scene.background=null;
  const dateKey=date.toDateString();
  sky.render(dateKey,hour,elevation,skyColor,fogColor);
  stage.updateEnvironment(dateKey,hour,sunDirection(elevation,azimuth),skyColor,fogColor,sunColor,skyEvery);
  const now=performance.now();
  if(!throttleShadow||now-lastShadow>=150){renderer.shadowMap.needsUpdate=true;lastShadow=now}
  last={elevation,azimuth};
 }
 function cancelTween(){stage.holdShadows(false);if(tween){cancelAnimationFrame(tween.frame);tween.resolve({status:'cancel'});tween=null;stage.setShadowThrottle(0);renderer.shadowMap.needsUpdate=true}}
 function tweenTo(hour,date,onStep=()=>{},duration=1200){
  cancelTween();
  const from=shownHour,to=THREE.MathUtils.clamp(Number(hour),MIN_HOUR,MAX_HOUR);
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){apply(to,date);onStep(to);return Promise.resolve({status:'end'})}
  return new Promise(resolve=>{
   const job={frame:0,resolve};tween=job;
   const start=performance.now();
   function tick(now){
    if(tween!==job){resolve({status:'cancel'});return}
    const t=THREE.MathUtils.clamp((now-start)/duration,0,1),e=t*t*(3-2*t),h=THREE.MathUtils.lerp(from,to,e);
    apply(h,date,{throttleShadow:t<1});onStep(h);
    if(t<1)job.frame=requestAnimationFrame(tick);
    else{tween=null;resolve({status:'end'})}
   }
   job.frame=requestAnimationFrame(tick);
  });
 }
 // Late-built scene parts (e.g. the courtyard after the model loads) subscribe here.
 return {apply,tweenTo,cancelTween,onNight(fn){nightListeners.push(fn)},get sun(){return last},get hour(){return shownHour}};
}
