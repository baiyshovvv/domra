// Entry point: wires the scene modules to the page controls and runs the render loop.
import {createClean} from './clean.js';
import * as THREE from 'three';
import {createLoader,dequantize,BUILDING_OPT} from './gltf.js';
import {kits} from './interior-furniture.js';
import {createNightWindows} from './night-windows.js';
import {createSky} from './sky.js';
import {createStage} from './scene.js';
import {districtTreeCells,setTreeShape} from './trees.js';
import {createLandscape} from './landscape.js';
import {createSurroundings} from './surroundings.js';
import {createMountains} from './mountains.js';
import {createOutskirts} from './outskirts.js';
import {createStreetscape} from './streetscape.js';
import {createEveningLights} from './evening.js';
import {createNewYear} from './winter.js';
import {createCourtyard} from './courtyard.js';
import {createPeople} from './people.js';
import {createRealCars} from './real-cars.js';
import {drawMaterials} from './interior.js';
import {createFacadeLights} from './facade-lights.js';
import {createPodiumRoof} from './podium-roof.js';
import {createCrownPlants} from './crown-plants.js';
import {createMaterials} from './materials.js';
import {createCameraViews} from './camera-views.js';
import {createDaylight,MIN_HOUR,MAX_HOUR} from './time-of-day.js';
import {sunTimes} from './sun.js';
import {createExplorer} from './explorer.js';
import {createQuality,startTier} from './quality.js';
import {createDissolve} from './transitions.js';
import {createScrollTour} from './scroll-tour.js';
import {BASE_DROP,createLowerSteps,seatPlanters} from './building-base.js';
import {loadBuildingShade,shadeMaterials,showBuildingShade} from './building-shade.js';
import {createContactShadows,createCarShadows,createVignette} from './contact-shadows.js';
import {createPresentation} from './presentation.js';

// ?model=<file>.glb loads another copy of the model from this folder (checks of the cleaned copy, docs/APARTMENT-FIX.md C4).
const modelParam=new URLSearchParams(location.search).get('model');
const MODEL_URL=/^[\w.-]+\.glb$/.test(modelParam||'')?'./'+modelParam:BUILDING_OPT?'./Domra-final-v2.opt.glb':'./Domra-final-v2.glb';   // js/gltf.js

const host=document.querySelector('#viewer');
const status=document.querySelector('#status');
const overlay=document.querySelector('#load-overlay');
const loadingText=document.querySelector('#loading-text');
const progress=document.querySelector('#load-progress');
// The house on the loading screen grows floor by floor with the download (css/clean.css), then its windows light up.
const built=k=>{progress.style.width=k*100+'%';overlay.style.setProperty('--built',k);overlay.classList.toggle('is-lit',k>=1)};
const glassButton=document.getElementById('glass');
const viewButtons=document.querySelectorAll('[data-view]');
const timeSlider=document.getElementById('time-slider');
const timeLabel=document.getElementById('time-label');
const timePlay=document.getElementById('time-play');
const dateInput=document.getElementById('date-input'),seasonButtons=document.querySelectorAll('#time-seasons button');
const sunTimesLabel=document.getElementById('sun-times');

const nightWindows=createNightWindows(THREE);
const sky=createSky(document.querySelector('#sky-canvas'));
const stage=createStage(document.querySelector('#three-canvas'),startTier()==='lite');
const {scene,renderer,camera,controls,visualGroup}=stage;
// The world is made in pieces, with a breath between them: the loading screen keeps moving and the page answers.
const breathe=()=>new Promise(r=>setTimeout(r));
await breathe();
const landscape=createLandscape(visualGroup);await breathe();
const quality=createQuality({onChange:applyQuality});
const mountains=createMountains(scene,quality.touch);
const outskirts=createOutskirts(visualGroup,landscape.groundMaterial);await breathe();
const street=createStreetscape(visualGroup,landscape);
const materials=createMaterials(nightWindows);
const daylight=createDaylight({stage,landscape,mountains,nightWindows,sky,host});
// Neighbouring buildings and streets from OpenStreetMap (docs/SURROUNDINGS.md), always on; windows glow after sunset.
const surroundings=createSurroundings(visualGroup,{light:quality.touch,phone:quality.phone,ground:landscape.groundMaterial.color});outskirts.addDistrictTrees(surroundings.farTrees);daylight.onNight(surroundings.setNight);await breathe();
// Evening and winter around the house (js/evening.js, js/winter.js) and the glow over the picture (js/glow.js).
const evening=createEveningLights(visualGroup,renderer,surroundings.lamps,[...street.lamps,...landscape.lamps]);daylight.onNight(evening.setNight);
const newYear=createNewYear(visualGroup,renderer);
let dusk=0;daylight.onNight(k=>{dusk=k});
const setTreeCells=districtTreeCells(surroundings.meshes);
// ── Title of the current view (left bottom). Facts come from data/apartment-types.json (sheets of ГП.АР.pdf).
const caption=document.getElementById('caption'),captionTitle=document.getElementById('caption-title'),captionFacts=document.getElementById('caption-facts');
const CAPTIONS={
 front:['Две башни с садом на террасе','Светлый камень, медь и панорамное остекление'],
 courtyard:['Двор с фонтаном и садом','Мощёные дорожки, цветущие деревья и детские площадки'],
 terrace:['Терраса на крыше стилобата','Перголы, зелень и места для отдыха'],
 explorer:['Выбор квартиры','Башня, этаж и планировка в 3D']
};
let captionTimer=0,captionKey='front',loaded=false,courtyard=null,columnLights=null,presentation=null;
function showCaption(key,[title,text],facts=false){
 if(key===captionKey&&captionTitle.textContent===title){status.textContent=text;return}
 captionKey=key;clearTimeout(captionTimer);caption.classList.add('is-changing');
 captionTimer=setTimeout(()=>{captionTitle.textContent=title;status.textContent=text;captionFacts.hidden=!facts;captionFacts.style.display=facts?'':'none';caption.classList.remove('is-changing')},300);
}
const viewCaption=view=>{if(CAPTIONS[view])showCaption(view,CAPTIONS[view],view==='front')};
// «Двор» and «Терраса»: a button to walk there on foot at once. It stays while one turns the view (`view` is null then).
const walkHere=document.getElementById('walk-here'),WALKS={courtyard:['playground','Пройтись по двору'],terrace:['terrace','Пройтись по террасе']};
function offerWalk(view){
 if(view===null)return;const w=WALKS[view];walkHere.hidden=!w;
 if(w){walkHere.dataset.stroll=w[0];walkHere.innerHTML=`<span aria-hidden="true">▶&#xFE0E;</span> ${w[1]}`}
}
const views=createCameraViews(camera,controls,view=>{
 offerWalk(view);
 if(loaded&&!presentation?.running)viewCaption(view);
 viewButtons.forEach(b=>{const on=b.dataset.view===view;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});
});

// ── Original / enhanced materials toggle
function setMaterials(on){
 materials.setEnhanced(on);
 glassButton.classList.toggle('active',on);glassButton.setAttribute('aria-pressed',String(on));glassButton.textContent=on?'Как на рендерах':'Исходные цвета';
}
glassButton.addEventListener('click',()=>setMaterials(!materials.enhanced));

// ── Time of day and date (real sun for Bishkek; ?date=YYYY-MM-DD overrides today)
const pad2=n=>String(n).padStart(2,'0');
const fmtHour=h=>{let hh=Math.floor(h),mm=Math.round((h-hh)*60);if(mm===60){hh++;mm=0}return pad2(hh)+':'+pad2(mm)};
const isoDate=d=>d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate());
function parseDate(value){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value||'');return m?new Date(+m[1],+m[2]-1,+m[3],12):null}
let currentDate=parseDate(new URLSearchParams(location.search).get('date'))||parseDate(isoDate(new Date()));   // the visitor's own day, always at START_HOUR (owner, 2026-12-23)
// The sun, the sky, the trees, the snow (js/season.js) and the snow line of the mountains follow it.
// Any other date: the panel or ?date=.
const START_HOUR=16.5;
let currentHour=START_HOUR,timeAuto=false;
// showHour: only the slider and the clock (the presentation's time tween reports each step here);
// setHour: also the light, at once — the slider and the «Авто» cycle; it stops a running tween.
function showHour(hour){
 currentHour=Math.max(MIN_HOUR,Math.min(MAX_HOUR,Number(hour)));
 timeSlider.value=String(currentHour);
 timeLabel.textContent=fmtHour(currentHour);
}
function setHour(hour){
 endOpening();home=null;daylight.cancelTween();showHour(hour);
 daylight.apply(currentHour,currentDate);
}
// ── Opening (owner, 2026-12-26): the camera comes round from the mountains while the day turns into the blue hour and the
// windows light up; a few seconds later the clock returns to START_HOUR. Any touch or control ends it at once.
const blueHour=()=>Math.min(MAX_HOUR,(sunTimes(currentDate).sunset??18.7)+.55);
let scrollTour=null,stroll=null,strollLoading=null,showIndoor=()=>{};
let construction=null,buildLoading=null,buildOpening=false,hourBuild=16.5;const BUILD_HOUR=13;
const buildSign=document.createElement('div');buildSign.className='apt-loader';buildSign.setAttribute('role','status');buildSign.innerHTML='<b></b><i></i><span>Готовим стройку</span>';host.append(buildSign);
let opening=null,home=null;   // home: the hour the clock is about to return to
function endOpening(){
 if(!opening)return false;
 clearTimeout(opening.timer);opening=null;
 document.body.classList.remove('is-opening');introEnd=performance.now()+3000;return true;
}
// The shaders of the first view, built behind the loading screen. The lamps need no others at dusk (js/lamps.js).
let dayReady=false;
async function prepareLights(){stage.hold(true);await stage.prepare();stage.hold(false);dayReady=true}
// Building draws single pixels into the picture and leaves the rest of it empty: a copy of the last frame lies over it meanwhile
// (z-index as the 3D canvas has: without it the copy lay underneath, and the page jumped between the stops of the walk).
let cover=null;
function coverPicture(){
 cover?.remove();stage.render();
 const from=renderer.domElement;cover=document.createElement('canvas');cover.width=from.width;cover.height=from.height;
 cover.style.cssText='position:absolute;inset:0;z-index:1;width:100%;height:100%;pointer-events:none';
 cover.getContext('2d').drawImage(from,0,0);from.after(cover);
}
function uncoverPicture(){
 const old=cover;cover=null;if(!old)return;
 stage.render();requestAnimationFrame(()=>requestAnimationFrame(()=>old.remove()));   // once the live picture is on the screen
}
// ── The walk ahead of time (js/scroll-tour.js rehearse): once the page has stood still after the opening, its stops, the flat
// and its evening are drawn behind a copy of the picture, so the walk itself never waits. A touch, the wheel or a key puts it
// off until the next quiet moment. Asked for by the button (`now`), it starts at once.
let preparing=null,stagesAhead=false;
function prepareWalk(now=false){
 if(preparing)return preparing.done;
 if(now){setHour(home??currentHour);if(views.activeView==='front')views.select('front',false)}
 const job=preparing={done:null,restore:null},alive=()=>preparing===job,position=camera.position.clone(),target=controls.target.clone();
 views.limit(null);coverPicture();daylight.apply(START_HOUR,currentDate);stage.hold(true);
 job.restore=()=>{
  preparing=null;explorer.unstock();daylight.apply(currentHour,currentDate);
  camera.position.copy(position);controls.target.copy(target);views.limit(views.activeView);controls.update();camera.updateMatrixWorld();showIndoor(false);
  lastSunUpdate=performance.now();stage.hold(false);uncoverPicture();
 };
 const frame=()=>{stage.hold(false);stage.render();stage.hold(true)};
 return job.done=scrollTour.rehearse({alive,frame,prepare:()=>stage.prepare(),
  light:step=>{daylight.apply(step==='inside'?blueHour():START_HOUR,currentDate)},indoor:()=>showIndoor(true)})
  .catch(e=>{console.error('walk',e);return false}).then(ok=>{if(alive())job.restore();else ok=false;return ok});
}
for(const type of ['pointerdown','wheel','keydown','resize'])addEventListener(type,e=>{if(!e.target.closest?.('#walk-tour'))preparing?.restore()},{capture:true,passive:true});
const free=()=>loaded&&dayReady&&!preparing&&!opening&&!scrollTour?.touring&&!scrollTour?.starting&&!construction?.on&&!buildOpening&&!stroll?.on&&!strollLoading&&!presentation?.running;
setInterval(()=>{
 if(free()&&!document.hidden&&performance.now()-lastMotion>250)explorer?.readyFloor();
 if(!loaded||!dayReady||!scrollTour||scrollTour.ready||scrollTour.touring||preparing||opening||home!==null||timeAuto||held||document.hidden||document.body.classList.contains('film-on')||construction?.on||buildOpening||stroll?.on||strollLoading)return;
 if(quality.phone){if(!stagesAhead&&performance.now()-lastActive>2500){stagesAhead=true;import('./construction.js').catch(()=>{stagesAhead=false})}return}   // a phone keeps its strength for the building, the flats and the stages: the walk gets ready when asked for
 if(presentation.running||explorer.state.state!=='off'||performance.now()-lastActive<2500||sceneVisible&&!still)return;
 prepareWalk();
},500);
function playOpening(){
 const job=opening={timer:0,at:-1,back:null},from=home=currentHour,to=blueHour();
 document.body.classList.add('is-opening');introEnd=Infinity;stage.holdShadows(true);
 const back=job.back=()=>{if(endOpening()){daylight.tweenTo(from,currentDate,h=>{showHour(h);if(h===from){home=null;stage.holdShadows(false)}lastMotion=performance.now()},4000);if(home!==null)stage.holdShadows(true)}};
 views.intro(k=>{
  if(opening!==job)return;
  const t=THREE.MathUtils.smootherstep(k,.12,.86);if(t===job.at)return;job.at=t;
  showHour(from+(to-from)*t);daylight.apply(currentHour,currentDate,{throttleShadow:k<1});
 }).then(({status})=>{
  if(opening!==job)return;
  document.body.classList.remove('is-opening');
  if(status!=='end'||job.at!==1){back();return}
  job.timer=setTimeout(back,4000);
 });
}
renderer.domElement.addEventListener('pointerdown',()=>opening?.back());
function setDate(date){
 currentDate=date;dateInput.value=isoDate(date);
 const {sunrise,sunset}=sunTimes(date);
 sunTimesLabel.textContent=sunrise&&sunset?`☀\uFE0E ${fmtHour(sunrise)} – ${fmtHour(sunset)}`:'';
 const now=['winter','spring','summer','autumn'][Math.floor((date.getMonth()+1)%12/3)];
 for(const b of seasonButtons)b.setAttribute('aria-pressed',String(b.dataset.season===now));
 setHour(home??currentHour);
}
// Seasons: a typical day of each in the chosen year; the hour stays.
for(const b of seasonButtons)b.addEventListener('click',()=>setDate(parseDate(currentDate.getFullYear()+'-'+b.dataset.day)));
dateInput.addEventListener('change',()=>{const d=parseDate(dateInput.value);if(d)setDate(d)});
// Back to the visitor's current day, the one the page opens on.
document.getElementById('date-today').addEventListener('click',()=>setDate(parseDate(isoDate(new Date()))));
const playText=on=>(on?'Ⅱ':'▶\uFE0E')+(document.documentElement.classList.contains('is-touch')?'':on?' Стоп':' Авто');timePlay.textContent=playText(false);
function chooseTime(hour){timeAuto=false;timePlay.textContent=playText(false);timePlay.setAttribute('aria-pressed','false');inFlat()?slideHour(hour):setHour(hour)}
// The clock moving inside a flat: the shadows of the whole district and the sky in the reflections were drawn anew at every step
// of the slider, and the picture stuttered. The shadows wait until the clock stands still («Авто» — once a second).
const inFlat=()=>(document.body.dataset.explorer||'off')!=='off'&&!scrollTour?.touring;
let slideTimer=0,shadowsAt=0;
function slideHour(hour){
 const now=performance.now();if(!slideTimer)shadowsAt=now;
 endOpening();home=null;daylight.cancelTween();showHour(hour);daylight.apply(currentHour,currentDate,{skyEvery:120});
 if(timeAuto&&now-shadowsAt>1000)shadowsAt=now;else stage.holdShadows(true);
 clearTimeout(slideTimer);slideTimer=setTimeout(()=>{slideTimer=0;stage.holdShadows(false);if(!opening&&home===null)daylight.apply(currentHour,currentDate)},200);
}
timeSlider.addEventListener('input',()=>chooseTime(timeSlider.value));
timePlay.addEventListener('click',()=>{timeAuto=!timeAuto;timePlay.textContent=playText(timeAuto);timePlay.setAttribute('aria-pressed',String(timeAuto));});

// ── Views and resizing
let explorer=null;
viewButtons.forEach(b=>b.addEventListener('click',()=>{
 const view=b.dataset.view;
 if(view==='explorer'){explorer?.open();return}
 explorer?.close();views.select(view);
}));
// Quality tier (js/quality.js): pixel ratio, shadow map, frame cap and the focus blur.
let contactFX=null,carFX=null,vignette=null,still=false;
function applyQuality(){
 mountains.setMobile(quality.touch);
 setTreeShape(scene,false);setTreeCells(true);setTreeShape(scene,quality.name==='lite');   // the cells copy the full shape
 kits.premium.lite=quality.phone;   // lighter furniture geometry (Codex P4), applied to the next apartment shown
stage.glow.setOn(quality.name!=='lite');
stage.setShadowMapSize(quality.tier.shadowMap,quality.tier.cityShadow);outskirts.setDensity({lite:.2,mobile:.45,tablet:.7}[quality.name]||1);contactFX?.update();carFX?.update();vignette?.update();explorer?.focus.setBlur(quality.tier.focusBlur);resize();
}
function resize(){
 const w=host.clientWidth,h=host.clientHeight;
 if(!w||!h)return;   // hidden or collapsed window: a 0×0 size would make the camera aspect NaN for good
 // Full sharpness while the picture is still, a bounded one while it moves (js/quality.js). One call: each resize reallocates.
 renderer.setDrawingBufferSize(w,h,quality.ratio(w,h,still));stage.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();
 if(loaded&&views.activeView&&views.activeView!=='explorer')views.refit();else if(loaded)explorer?.refit();
 stroll?.refit();
}
// A new size clears the canvas after this frame's drawing: draw at once, or an empty sky flashes until the next frame.
new ResizeObserver(()=>{resize();stage.hold(false);if(loaded)stage.render()}).observe(host);vignette=createVignette(host,quality);applyQuality();
// Graphics restart: phones (iOS Safari above all) drop the WebGL context under memory pressure or after a long time in
// the background, leaving a frozen or black picture. Keep the context restorable, redraw when it comes back, and reload
// the page if it does not come back within a few seconds.
{
 let reloadTimer=0;
 renderer.domElement.addEventListener('webglcontextlost',e=>{
  e.preventDefault();status.textContent='Перезапуск графики…';console.warn('DOMRA: WebGL context lost');
  reloadTimer=setTimeout(()=>location.reload(),4000);
 });
 renderer.domElement.addEventListener('webglcontextrestored',()=>{
  clearTimeout(reloadTimer);console.info('DOMRA: WebGL context restored');
  renderer.shadowMap.needsUpdate=true;applyQuality();status.textContent=(CAPTIONS[captionKey]||CAPTIONS.front)[1];
 });
 // Back from the background with a lost context and no restore event (seen on iOS): reload.
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&renderer.getContext().isContextLost?.()&&!reloadTimer)location.reload()});
}

// ── Model loading
const collectInto=set=>o=>{if(o.isMesh)[].concat(o.material).forEach(m=>set.add(m))};
// The packed copy (an exact copy of the .opt.glb) is asked for by index.html, before this code arrives: it used to start 1–3 s
// later. Local servers may serve gzip as a file or decode Content-Encoding themselves.
function loadBuilding(built,progress,failed){
 const ready=gltf=>{arrived=true;callPeople();callCars();early.then(()=>built(gltf)).catch(failed)};   // not both at once
 const loader=createLoader(),started=window.domraBuilding;
 const original=()=>loader.load(MODEL_URL,ready,progress,failed);
 if(!started){original();return}
 (async()=>{
  const r=await started;if(!r?.ok)throw 0;
  const total=+r.headers.get('content-length')||0,parts=[],reader=r.body.getReader();
  for(let loaded=0;;){const {done,value}=await reader.read();if(done)break;parts.push(value);loaded+=value.length;progress({loaded,total})}
  const file=new Blob(parts),packed=new Uint8Array(await file.slice(0,1).arrayBuffer())[0]===0x1f;
  const bytes=await (packed?new Response(file.stream().pipeThrough(new DecompressionStream('gzip'))):file).arrayBuffer();
  return loader.parseAsync(bytes,'./');
 })().then(ready,original);
}
// People outside (js/people.js): 4 MB of figures and pictures. They start after the building, not beside it: on a slow line they took
// nearly half of its speed. The site opens without waiting for them: whoever is late walks in after the picture is there.
const callPeople=()=>startTier()==='lite'?Promise.resolve():createPeople(visualGroup,quality.touch,()=>dayReady).then(()=>{renderer.shadowMap.needsUpdate=true;lastMotion=performance.now()}).catch(e=>console.error('people',e));
// Real cars instead of the drawn ones near the complex (js/real-cars.js), also after the building.
const callCars=()=>startTier()==='lite'?Promise.resolve():createRealCars({...quality.touch?{fine:false,far:quality.phone?90:140}:{},warm:meshes=>{const g=new THREE.Group();g.children=meshes;return renderer.compileAsync(g,camera,scene)}})
 .then(cars=>{stage.beforeRender(cars.update);renderer.shadowMap.needsUpdate=true;lastMotion=performance.now()}).catch(e=>console.error('cars',e));
function shadeNear(){const near=new Set();for(const o of visualGroup.children)if(!/^(outskirts|fences|yards|OSM)/.test(o.name)||/^OSM s/.test(o.name))o.traverse(collectInto(near));shadeMaterials(near)}
// Streets, houses, trees and mountains get their shaders while the building is on its way: on a usual line that costs no time
// at all, afterwards it was half of the wait.
let arrived=false;
const early=startTier()==='lite'?Promise.resolve():(async()=>{
 shadeNear();camera.position.set(-111,46,-134);camera.far=7000;camera.lookAt(0,30,0);camera.updateProjectionMatrix();
 await new Promise(r=>setTimeout(r,30));stage.hold(true);drawMaterials();
 // The lamps and the glow of the evening too: first drawn in the middle of the opening flight, they stopped it for 0.1–0.2 s.
 evening.setNight(Math.max(dusk,.02));try{await stage.prepare(null,()=>!arrived);stage.glow.warm()}finally{evening.setNight(dusk)}
})();
loadBuilding(gltf=>{
 const building=gltf.scene;building.name='domra-building';dequantize(building);
 const bbox=new THREE.Box3().setFromObject(building);const center=bbox.getCenter(new THREE.Vector3());const size=bbox.getSize(new THREE.Vector3());
 building.position.set(-center.x,-bbox.min.y-BASE_DROP,-center.z);createLowerSteps(visualGroup);seatPlanters(building);
 building.traverse(obj=>{if(obj.isMesh){obj.castShadow=true;obj.receiveShadow=true;}});
 // Every material the building can show (original and enhanced), for the Explorer's section cut.
 const buildingMaterials=new Set(),collect=o=>{if(o.isMesh)[].concat(o.material).forEach(m=>buildingMaterials.add(m))};
 building.traverse(collect);materials.improve(building);building.traverse(collect);visualGroup.add(building);
 shadeMaterials([...buildingMaterials].filter(m=>/KRASKA-(13|01)|METALL-MED/.test(m.name||'')),1.7);   // stone and copper: the depth of the facade (owner, 2026-12-31)
 const modelBox=new THREE.Box3().setFromObject(building);
 // Taps, sanitary ware and upholstery inside the flats: half a million triangles that nobody sees from outside (checked by
 // pixels from the facade, courtyard, terrace and street). Drawn only once a floor is open.
 const indoorParts=[];building.traverse(o=>{if(o.isMesh&&/METALL-HROM|POVERH_-TKAN|POVERH_-FARFOR|METALL-NERZ|METALL-CINK|GDLM/.test([].concat(o.material)[0].name||''))indoorParts.push(o)});
 // From outside the facade paint looks the same one-sided, and the window glass (transparent and two-sided: drawn twice)
 // needs only its outer faces. Together about a tenth of the frame.
 const glass=[...buildingMaterials].filter(m=>/STEKLO_GOLUBOE/.test(m.name||'')&&m.side===THREE.DoubleSide);
 for(const m of buildingMaterials)if(/KRASKA-13/.test(m.name||'')){m.side=THREE.FrontSide;m.shadowSide=THREE.DoubleSide;m.needsUpdate=true}
 let indoor=true;
 // Doors and inner paint: a few hundred points of the picture at most, left out on weak phones.
 const innerParts=[];building.traverse(o=>{if(o.isMesh&&/DEREVO__SOSNA|KRASKA-05/.test([].concat(o.material)[0].name||''))innerParts.push(o)});
 showIndoor=on=>{
  for(const o of innerParts)o.visible=on||quality.name!=='lite';
  if(indoor===on)return;indoor=on;
  for(const o of indoorParts)o.visible=on;
  for(const m of glass){m.side=on?THREE.DoubleSide:THREE.FrontSide;m.needsUpdate=true}
  renderer.shadowMap.needsUpdate=true;
 };
 landscape.createFacadeLights(modelBox);
 const before=visualGroup.children.length;courtyard=createCourtyard(visualGroup,modelBox);daylight.onNight(courtyard.setNight);
 columnLights=createFacadeLights(visualGroup);daylight.onNight(columnLights.setNight);
 daylight.onNight(createPodiumRoof(visualGroup,modelBox,{light:quality.touch}).setNight);newYear.dress([street.root,...visualGroup.children.slice(before)]);
 const crown=createCrownPlants(visualGroup,{light:quality.touch});
 setHour(currentHour);
 stage.fitToModel(size,modelBox);stage.setAOClipBox(modelBox);
 views.setModelBox(modelBox);
 contactFX=createContactShadows(visualGroup,modelBox,quality);carFX=createCarShadows(visualGroup,street.cars,quality);
 explorer=createExplorer({camera,controls,renderer,views,group:visualGroup,host,buildingMaterials,crown,modelOffset:building.position.clone(),daylight,prepare:(...how)=>stage.prepare(...how),free,resting:()=>performance.now()-lastMotion>250,indoor:on=>{showIndoor(on);showBuildingShade(!on)},smallPictures:()=>quality.touch,hold:on=>stage.hold(on),renderFrame:()=>stage.render(),
  onState:({state,tower,floor,apartment})=>{if(state==='apartment')dispatchEvent(new CustomEvent('domra-stat',{detail:`3d-${tower}-${String(floor).padStart(2,'0')}-${apartment+1}`}));const open=state==='floor'||state==='apartment';showIndoor(open);showBuildingShade(!open);columnLights.show(!open);if(state!=='off'&&!presentation?.running)viewCaption('explorer')}});
 stage.setRenderOverride(explorer.render);   // focus mode of a chosen apartment (js/focus.js)
 showIndoor(false);applyQuality();if(quality.name==='lite')stage.warmLights();
 presentation=createPresentation({views,explorer,daylight,getDate:()=>currentDate,onHour:showHour,startHour:START_HOUR,
  duskHour:blueHour,
  onTitle:(title,i,text='')=>{
   if(title){document.body.dataset.presentation=String(i);showCaption('show-'+i,[title,text],i===0||i===7)}
   else{delete document.body.dataset.presentation;viewCaption(explorer.state.state==='off'?views.activeView||'front':'explorer')}
   captionFacts.classList.toggle('keep',i===0||i===7);
  },
  button:document.getElementById('presentation-button'),dissolve:createDissolve(host,renderer.domElement,()=>stage.render())});
 // «Квартиры и цены» under the picture: loaded when the page comes near it; a flat opens in the 3D above.
 const near=new IntersectionObserver(e=>{if(!e.some(q=>q.isIntersecting))return;near.disconnect();
  import('./sales.js').then(m=>m.createSales({open3D(t,n,type){
   if(stroll?.on||construction?.on||scrollTour?.touring||buildOpening||strollLoading)return;
   scrollTo({top:0,behavior:'smooth'});opening?.back();explorer.open();explorer.pickTower(t);explorer.pickFloor(n);
   let tries=0;const pick=()=>{const s=explorer.state;if(s.tower!==t||s.floor!==n||s.apartment||tries++>60)return;explorer.pickApartment(type);if(!explorer.state.apartment)setTimeout(pick,120)};pick();
  }})).catch(e=>console.error('sales',e))},{rootMargin:'1200px'});near.observe(new URLSearchParams(location.search).has('flat')?document.body:document.getElementById('flats'));   // the link of a flat's PDF opens it at once
 // The walk goes from START_HOUR to the blue hour in the flat, whatever the hour was, and gives that hour back.
 let hourBefore=START_HOUR;
 scrollTour=createScrollTour({views,camera,controls,explorer,quality,makeReady:()=>prepareWalk(true),
  onStart:()=>{hourBefore=home??currentHour;if(timeAuto)timePlay.click();setHour(START_HOUR)},
  onFlat:step=>{
   if(step==='inside')daylight.tweenTo(blueHour(),currentDate,h=>{showHour(h);lastMotion=performance.now()},2600);else setHour(START_HOUR);
  },
  onEnd:()=>{setHour(hourBefore)},
  onLeave:()=>{if(Math.abs(currentHour-blueHour())<.01)setHour(hourBefore)}});   // back to the hour before the walk, unless another was chosen
 // «Прогулка» opens a small menu: the guided walk by scrolling, or on foot in three places (js/outdoor-walk.js, loaded by its button).
 const clean=createClean({start:document.getElementById('clean-start'),stop:document.getElementById('clean-stop')});
 const walkStart=document.getElementById('walk-start'),walkMenu=document.getElementById('walk-menu');
 const openMenu=on=>{walkMenu.hidden=!on;walkStart.setAttribute('aria-expanded',String(on))};
 walkStart.addEventListener('click',()=>openMenu(walkMenu.hidden));
 addEventListener('pointerdown',e=>{if(!e.target.closest?.('#walk-menu,#walk-start'))openMenu(false)},true);
 // Esc is one step back everywhere (owner, 2027-01-01): first the window or the menu on top, then the mode (its own file: «Квартиры»,
 // the walks, the stages, the gallery), then from «Двор», «Терраса», «Сверху» to «Фасад».
 addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;const open=document.querySelector('dialog[open]'),menu=document.querySelector('#time-panel[open],#quality-menu[open]');
  if(open)open.close();
  else if(!walkMenu.hidden){openMenu(false);walkStart.focus()}
  else if(menu){menu.open=false;menu.querySelector('summary').focus()}
  else if(clean.on&&explorer.state.state==='off'&&!stroll?.on&&!construction?.on)clean.set(false);
  else if(explorer.state.state==='off'&&!stroll?.on&&!construction?.on&&!scrollTour?.touring&&!scrollTour?.starting&&!presentation.running&&!document.querySelector('.lightbox:not([hidden])')&&views.activeView!=='front')document.querySelector('[data-view=front]').click();
  else return;
  e.preventDefault();e.stopImmediatePropagation();
 },{capture:true});
 walkMenu.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;openMenu(false);goStroll(b.dataset.stroll)});
 walkHere.addEventListener('click',()=>goStroll(walkHere.dataset.stroll));
 async function goStroll(name){
  if(!name||strollLoading||stroll?.on||buildOpening||construction?.on||scrollTour?.touring||scrollTour?.starting||presentation.running)return;
  explorer.steps.wake();   // sound may start only from the press itself
  preparing?.restore();
  try{
   strollLoading=import('./outdoor-walk.js');const {createOutdoorWalk}=await strollLoading;
   stroll??=createOutdoorWalk({stage,views,camera,controls,explorer,host,scene,
    onStart:()=>{preparing?.restore();if(opening){const hour=home??currentHour;endOpening();setHour(hour);stage.holdShadows(false)}},onEnd:()=>{lastMotion=performance.now()}});
   stroll.go(name);
  }catch(e){console.error('stroll',e)}
  finally{strollLoading=null}
 }
 // «Стадии строительства»: a mode of its own, loaded by its button (js/construction.js). Nothing of it exists before that,
 // and leaving it gives back the building, the yard, the hour and the view.
 document.getElementById('build-start').addEventListener('click',async()=>{
  if(buildOpening||construction?.on||stroll?.on||scrollTour?.touring||scrollTour?.starting||presentation.running)return;
  buildOpening=true;buildSign.classList.add('is-on');   // from the press on: the walk must not get ready while the files load
  preparing?.restore();const hour=home??currentHour;endOpening();if(timeAuto)timePlay.click();
  try{
   buildLoading??=import('./construction.js').then(({createConstruction})=>createConstruction({stage,views,camera,controls,host,building,visualGroup,quality,
    makeReady:async show=>{
     coverPicture();stage.hold(true);buildSign.classList.add('is-on');await new Promise(r=>setTimeout(r,60));
     try{setHour(BUILD_HOUR);showBuildingShade(false);columnLights.show(false);await show();await stage.prepare()}
     finally{buildSign.classList.remove('is-on');stage.hold(false);requestAnimationFrame(()=>uncoverPicture())}
    },
    onStart:()=>{hourBuild=hour;newYear.show(false)},
    onEnd:()=>{newYear.show(true);showBuildingShade(true);columnLights.show(true);setHour(hourBuild);views.select('front',false);stage.refreshShadows();lastMotion=performance.now()},
    onShadow:city=>stage.refreshShadows(city)}));
   construction=await buildLoading;if(!scrollTour?.touring&&!scrollTour?.starting&&explorer.state.state==='off'){preparing?.restore();await construction.start()}
  }catch(e){console.error('construction',e);buildLoading=null;showBuildingShade(true);columnLights.show(true);setHour(hour)}
  finally{buildOpening=false;buildSign.classList.remove('is-on')}
 });
 // The guided tour has no button (owner, 2026-12-22): the P key starts it, any click or Esc stops it.
 addEventListener('keydown',e=>{if(e.code==='KeyP'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!presentation.running&&!scrollTour?.touring&&!construction?.on&&!stroll?.on&&!e.target.closest?.('input,select,textarea'))presentation.start()});
 shadeNear();
 loadBuildingShade().then(()=>{lastMotion=performance.now()}).catch(e=>console.error('building shade',e));
 loaded=true;
 // A weak phone is still building its shaders: a flight now would only stutter, so it opens on the main view at once.
 const show=()=>{
  renderer.shadowMap.needsUpdate=true;viewButtons.forEach(b=>b.disabled=false);
  status.textContent=CAPTIONS.front[1];
  overlay.classList.add('hidden');setTimeout(()=>overlay.style.display='none',1300);
 };
 views.select('front',false);
 if(quality.name==='lite')show();
 else{built(1);loadingText.textContent='Зажигаем окна…';prepareLights().then(()=>{playOpening();show()})}
},xhr=>{
 if(xhr.total){const value=Math.min(100,Math.round(xhr.loaded/xhr.total*100));built(value/100);loadingText.textContent=value<100?`Этаж ${Math.max(1,Math.ceil(value*.17))} из 17`:'Зажигаем окна…';}
 else{loadingText.textContent='Загрузка модели: '+Math.round(xhr.loaded/1048576)+' МБ';}
},err=>{
 console.error(err);
 loadingText.innerHTML='Не удалось загрузить Domra-final-v2.glb.<br>Скопируй его рядом с index.html и открой сайт через http://localhost:8004.';
 status.textContent='Ошибка загрузки модели';progress.parentElement.style.display='none';
});

setDate(currentDate);

// ── Debug hook for agents and automated checks: open the page with ?debug
if(new URLSearchParams(location.search).has('debug'))window.domra={get tour(){return scrollTour},get construction(){return construction},get stroll(){return stroll},THREE,stage,scene,camera,controls,renderer,views,materials,setHour,setDate,parseDate,daylight,setMaterials,get explorer(){return explorer},renderFrame:()=>stage.render(),quality,nightWindows,post:{state:()=>({ao:stage.aoEnabled,avgFrameMs:+avgFrameMs.toFixed(1)}),setAO:stage.setAO}};

// ── Render loop, capped at 60 FPS (js/quality.js) and paused when the viewer is off-screen.
let introEnd=0;   // the opening flight runs while shaders still compile: its slow frames say nothing about the device
let lastFrame=0,lastSunUpdate=0,sceneVisible=true;
// Adaptive ambient occlusion: after the model is shown, average the interval between rendered
// frames over 2 s windows; if it stays above 40 ms (below ~25 FPS against the 30 FPS cap),
// AO is switched off for the rest of the visit. Pauses and hitches over 250 ms are ignored.
let avgFrameMs=0,perfStart=0,perfSum=0,perfCount=0;
function watchFrameTime(now,dt){
 if(!loaded||!stage.aoEnabled)return;
 if(!perfStart){perfStart=now+2000;return}            // skip warm-up after loading
 if(now<perfStart||dt>250)return;
 perfSum+=dt;perfCount++;
 if(now-perfStart>=2000){
  avgFrameMs=perfSum/perfCount;
  if(avgFrameMs>40){stage.setAO(false);console.info(`DOMRA: ambient occlusion off (${avgFrameMs.toFixed(0)} ms/frame)`)}
  perfStart=now;perfSum=0;perfCount=0;
 }
}
new IntersectionObserver(entries=>{sceneVisible=entries[0].isIntersecting;lastSunUpdate=performance.now()}).observe(host);
// Still picture: 0.25 s after the last camera or light change it is drawn at full sharpness 8 times a second, later (10 s on a
// computer, 2.5 s on phones and tablets) 4 and 3 times: only clouds and mist far away drift. The fountain goes on smoothly by
// itself (`stage.patch`, 30 a second, 15 on phones and after 20 s): only its piece of the picture is drawn. Until 2026-12-30 an unchanged picture was drawn whole 30 times
// a second, and in the courtyard for as long as the page was open: more than half of a MacBook's graphics card, and it got hot.
// Any touch, key, slider or camera motion (flights, damping, tours) restores the full rate at once.
let lastActive=0,lastMotion=0,wasStill=false,late=0,held=false,lastTouch=0,lastPatch=0,water=null;const camWas=new THREE.Matrix4();
for(const type of ['pointerdown','pointermove','wheel','touchstart','touchmove','scroll','keydown','input','change'])
 addEventListener(type,e=>{lastActive=performance.now();
  if(type!=='pointermove'||e.buttons||explorer?.state.state!=='off')lastTouch=lastActive;   // the mouse merely passing over the picture changes nothing in it
  if(type==='input'&&e.target.type==='range')lastMotion=lastActive},{passive:true,capture:true});
// A finger or button held on the picture: keep the moving picture's size through short stops, no re-allocation mid-turn.
renderer.domElement.addEventListener('pointerdown',()=>{held=true});
for(const type of ['pointerup','pointercancel','blur'])addEventListener(type,()=>{held=false},{capture:true});
// OrbitControls eases by a fixed share per frame, so at 30 frames a second the turn lagged twice as long as at 60 and every
// uneven frame showed as a jerk. The share follows the real time between frames instead.
const EASE=controls.dampingFactor;
// Where the fountain is on the canvas, in its pixels; the whole canvas when one stands at it; null when it is out of sight or far away.
// On phones a piece larger than 40 % of the picture is not worth it.
const corner=new THREE.Vector3();
function waterPiece(){
 if(!courtyard||explorer?.state.state!=='off'||construction?.on||scrollTour?.touring)return null;
 const b=courtyard.fountain,{width:W,height:H}=renderer.domElement;let x0=1,y0=1,x1=-1,y1=-1,behind=0;
 if(b.distanceToPoint(camera.position)>90)return null;
 for(let i=0;i<8;i++){
  corner.set(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z).applyMatrix4(camera.matrixWorldInverse);if(corner.z>-camera.near){behind++;continue}
  corner.applyMatrix4(camera.projectionMatrix);x0=Math.min(x0,corner.x);x1=Math.max(x1,corner.x);y0=Math.min(y0,corner.y);y1=Math.max(y1,corner.y);
 }
 if(behind===8)return null;if(behind)x0=y0=-1,x1=y1=1;
 const x=Math.floor((Math.max(x0,-1)+1)/2*W),y=Math.floor((1-Math.min(y1,1))/2*H),w=Math.ceil((Math.min(x1,1)+1)/2*W)-x,h=Math.ceil((1-Math.max(y0,-1))/2*H)-y;
 return w<4||h<4||quality.touch&&w*h>W*H*.4?null:{x,y,w,h};
}
function tick(now){
 requestAnimationFrame(tick);
 if(!loaded||document.hidden||!sceneVisible||document.body.classList.contains('film-on'))return;   // before the building is in, the loading screen covers all: drawing under it stopped the page for 2 s while shaders were built
 if(stage.held){lastFrame=now;return}   // an apartment is being prepared behind a snapshot: not a slow frame
 const touch=quality.touch,rest=now-lastTouch,indoors=explorer&&explorer.state.state!=='off';
 const pause=stage.busy||still&&construction?.working?33:!still||rest<250?1000/quality.fps:Math.max(indoors&&rest<2500?33:water||rest>(touch?2500:10000)?(quality.phone&&rest>15000?1000:touch?333:250):125,late>40?250:0);
 if(now-lastFrame<(pause<17?pause*.65:pause-1)){
  if(water&&still&&late<=40&&!stage.unseen(courtyard.jet)&&now-lastPatch>=(quality.phone&&rest>15000?125:touch||rest>20000?65:32)){lastPatch=now;courtyard.update(now/1000);if(!stage.patch(water))water=null}
  return;
 }   // .65: 75 and 90 Hz screens draw every refresh, 120 Hz every second one
 // Frame-time watchers see only full-rate frames (an idle gap is not a slow frame).
 const dt=now-lastFrame;
 if(!still&&!wasStill){watchFrameTime(now,dt);if(loaded&&now>introEnd)quality.watch(now,dt)}
 else if(still&&wasStill&&pause<=125&&dt<1000)late=late*.8+Math.min(dt-pause,100)*.2;   // a slow card redraws the sharp still picture less often
 wasStill=still;lastFrame=now;
 if(timeAuto&&now-lastSunUpdate>100){let h=currentHour+(now-lastSunUpdate)/1000*.32;if(h>MAX_HOUR)h=MIN_HOUR;inFlat()?slideHour(h):setHour(h);lastSunUpdate=now}
 else if(!timeAuto)lastSunUpdate=now;
 if(courtyard)courtyard.update(now/1000);
 {const inside=!!explorer?.state.inside;stage.glow.set(inside?Math.max(dusk,explorer.evening):dusk,inside);}
 mountains.tick(now/1000);   // drifting cloud shadows and mist (js/mountains.js)
 scrollTour?.update(now,dt);if(scrollTour?.moving)lastMotion=now;   // full rate from the first step of the camera
 construction?.update(now,dt);if(construction?.moving)lastMotion=now;
 views.update(now);controls.dampingFactor=1-Math.pow(1-EASE,Math.min(dt,100)*.06);explorer?.update(dt);stroll?.update(dt);controls.update();followNear();followFog();
 camera.updateMatrixWorld();
 if(!camWas.equals(camera.matrixWorld)){
  // The long tail of the damping moves the picture by less than half a pixel a frame: already still enough to be sharp.
  const a=camWas.elements,b=camera.matrixWorld.elements,d=camera.position.distanceTo(controls.target)||1;
  if(a.some((v,i)=>Math.abs(v-b[i])>(i<12?4e-4:4e-4*d)))lastMotion=now;
  camWas.copy(camera.matrixWorld);lastActive=lastTouch=now;
 }
 const calm=loaded&&!timeAuto&&now-lastMotion>(held?1500:250);
 if(calm!==still){still=calm;late=0;resize()}
 water=still?waterPiece():null;stage.render(!!water);lastPatch=now;
}
// Haze starts beyond the towers however far the camera stands: from high over the city they must not fade to grey.
const fogNear=stage.scene.fog.near,fogFar=stage.scene.fog.far;
function followFog(){
 const back=Math.max(0,camera.position.distanceTo(controls.target)-250),fog=stage.scene.fog;fog.near=fogNear+back;fog.far=fogFar+back;
}
// Near plane follows the orbit distance: from far away the ground, roads and paving (layers 1–3 cm apart) fought in the
// depth buffer with near = 1 m — about 20 % of the frame flickered on phones. Inside views set their own smaller near
// (js/explorer.js) and are left alone.
function followNear(){
 const b=camera.userData.nearBase;if(!b||camera.near<b)return;
 const n=Math.min(20,Math.max(b,camera.position.distanceTo(controls.target)/60));
 if(Math.abs(n-camera.near)>b*.05){camera.near=n;camera.updateProjectionMatrix()}
}
requestAnimationFrame(tick);
document.addEventListener('visibilitychange',()=>{lastSunUpdate=performance.now()});
