// Renderer, camera, controls, reflection environment and the three main lights.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {createSkyDome} from './sky.js';
import {createCityShadow} from './city-light.js';
import {createLamps} from './lamps.js';
import {createGlow} from './glow.js';
import './lite-shaders.js';

export function createStage(canvas,lite=false){   // lite: js/lite-shaders.js and no MSAA, for the whole visit
 const scene=new THREE.Scene();scene.background=null;
 // MSAA: without it the thin facade edges (copper frames on stone, slab edges) stair-step and shimmer while the view
 // turns, worst at the ≤1.15 pixel ratio used on Retina. Measured on Iris Plus 655, apartment view: 66 → 67 ms per frame.
 const renderer=new THREE.WebGLRenderer({canvas,antialias:!lite,alpha:true,powerPreference:'high-performance'});renderer.setPixelRatio(1);renderer.setClearAlpha(1);renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.type=lite?THREE.BasicShadowMap:THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.20;
 renderer.debug.checkShaderErrors=/[?&]shaders\b/.test(location.search);   // asking the card for errors stops the page 0.1 s at every new floor and flat; `?shaders` turns it on
 const camera=new THREE.PerspectiveCamera(38,1,1,750);const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.065;controls.enablePan=false;controls.minPolarAngle=.08;controls.maxPolarAngle=1.52;controls.minDistance=73;controls.maxDistance=245;controls.autoRotate=false;controls.autoRotateSpeed=.50;
 // OrbitControls turns a drag with Shift, Ctrl or Cmd into panning, which is off here: running (Shift) one could not look around.
 // With the button set to PAN the same keys make it rotate.
 renderer.domElement.addEventListener('pointerdown',e=>{controls.mouseButtons.LEFT=e.shiftKey||e.ctrlKey||e.metaKey?THREE.MOUSE.PAN:THREE.MOUSE.ROTATE},{capture:true});
 const visualGroup=new THREE.Group();scene.add(visualGroup);

 // Build an outdoor panoramic reflection environment locally (no heavy HDR download).
 const envCanvas=document.createElement('canvas');envCanvas.width=1024;envCanvas.height=512;
 const ctx=envCanvas.getContext('2d');
 const sky=ctx.createLinearGradient(0,0,0,512);
 sky.addColorStop(0,'#375c82');sky.addColorStop(.30,'#85b2d4');sky.addColorStop(.49,'#dfebeb');sky.addColorStop(.54,'#e6dbca');sky.addColorStop(.65,'#b2aaa1');sky.addColorStop(1,'#797971');
 ctx.fillStyle=sky;ctx.fillRect(0,0,1024,512);
 const sunGlow=ctx.createRadialGradient(760,260,4,760,260,185);
 sunGlow.addColorStop(0,'rgba(255,255,243,1)');sunGlow.addColorStop(.13,'rgba(255,244,209,.92)');sunGlow.addColorStop(.35,'rgba(255,217,157,.44)');sunGlow.addColorStop(1,'rgba(255,212,167,0)');
 ctx.fillStyle=sunGlow;ctx.fillRect(0,0,1024,512);
 const skyTexture=new THREE.CanvasTexture(envCanvas);skyTexture.mapping=THREE.EquirectangularReflectionMapping;skyTexture.colorSpace=THREE.SRGBColorSpace;
 // Rebuild a small filtered sky when the time moves on by two minutes or the date changes (half an hour showed as jumps of the
 // whole picture's brightness while the day turns into evening).
 // sunDir is the real sun direction in scene axes; its glow is placed at the matching
 // equirectangular position so glass reflections show the sun where it really is.
 const pmrem=new THREE.PMREMGenerator(renderer);let environmentTarget=null,lastEnvironmentBucket='';
 let environmentAt=0;
 function updateEnvironment(dateKey,hour,sunDir,skyColor,horizonColor,sunColor,every=0){   // every — at most once in so many ms
  skyDome.update(sunDir,skyColor,horizonColor,sunColor);   // cheap: uniforms only
  const bucket=dateKey+'|'+Math.floor(hour*30);if(bucket===lastEnvironmentBucket)return;
  const now=performance.now();if(now-environmentAt<every)return;environmentAt=now;lastEnvironmentBucket=bucket;
  // Sky-like and bright: the upper half is a light version of the sky (glass reflects a pale
  // blue-white sky as on the renders), soft cloud patches break it up, and the ground half
  // is a darker, warmer copy of the horizon colour so it follows the time of day.
  const skyC=new THREE.Color(skyColor),horC=new THREE.Color(horizonColor),white=new THREE.Color(1,1,1);
  const lum=horC.r*.3+horC.g*.59+horC.b*.11,day=THREE.MathUtils.smoothstep(lum,.25,.6);
  const zen=skyC.clone().lerp(white,.18*day),mid=skyC.clone().lerp(horC,.55).lerp(white,.28*day),hor=horC.clone().lerp(white,.30*day);
  const ground=horC.clone().multiply(new THREE.Color(.66,.63,.57)),groundFar=horC.clone().multiply(new THREE.Color(.42,.42,.40));
  const gradient=ctx.createLinearGradient(0,0,0,512);
  gradient.addColorStop(0,zen.getStyle());gradient.addColorStop(.30,mid.getStyle());gradient.addColorStop(.485,hor.getStyle());
  gradient.addColorStop(.515,ground.getStyle());gradient.addColorStop(1,groundFar.getStyle());
  ctx.fillStyle=gradient;ctx.fillRect(0,0,1024,512);
  const cloudA=(.10+.22*day).toFixed(3);
  for(let i=0;i<14;i++){
   const x=(i*211+57)%1024,y=70+(i*67)%150,rx=70+(i*53)%110,ry=12+(i*29)%18;
   for(const ox of [x-1024,x,x+1024]){const g=ctx.createRadialGradient(ox,y,0,ox,y,rx);g.addColorStop(0,`rgba(255,255,255,${cloudA})`);g.addColorStop(1,'rgba(255,255,255,0)');
    ctx.save();ctx.translate(ox,y);ctx.scale(1,ry/rx);ctx.translate(-ox,-y);ctx.fillStyle=g;ctx.beginPath();ctx.arc(ox,y,rx,0,Math.PI*2);ctx.fill();ctx.restore();}
  }
  if(sunDir.y>-.05){
   const u=Math.atan2(sunDir.z,sunDir.x)/(2*Math.PI)+.5,v=Math.asin(THREE.MathUtils.clamp(sunDir.y,-1,1))/Math.PI+.5;
   const x=u*1024,y=(1-v)*512;
   for(const ox of [x-1024,x,x+1024]){const glow=ctx.createRadialGradient(ox,y,0,ox,y,110);glow.addColorStop(0,'#ffffff');glow.addColorStop(.08,sunColor);glow.addColorStop(1,'rgba(255,210,160,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,1024,512);}
  }
  skyTexture.needsUpdate=true;environmentTarget=pmrem.fromEquirectangular(skyTexture,environmentTarget);scene.environment=environmentTarget.texture;
 }

 scene.fog=new THREE.Fog(0xb8c9cb,230,1500);
 // Sky sphere drawn first; its horizon is the fog colour (see js/sky.js).
 const skyDome=createSkyDome(scene.fog.color);scene.add(skyDome.mesh);
 const hemi=new THREE.HemisphereLight(0xe7f5ff,0x8a7867,1.05);scene.add(hemi);const sun=new THREE.DirectionalLight(0xffefda,3.1);sun.position.set(-80,135,75);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-110;sun.shadow.camera.right=110;sun.shadow.camera.top=110;sun.shadow.camera.bottom=-110;sun.shadow.camera.near=1;sun.shadow.camera.far=350;sun.shadow.bias=-.0004;sun.shadow.normalBias=.06;sun.target.position.set(0,20,0);scene.add(sun,sun.target);const cityShadow=createCityShadow(scene,sun);
 const fill=new THREE.DirectionalLight(0xd1e4ff,.65);fill.position.set(65,45,-45);scene.add(fill);

 // Adapt clipping and orbit limits to the loaded model size; the shadow frustum is fitted
 // to the model (plus the courtyard and pavement around it) as seen from the sun.
 let shadowPad=14;const modelBounds=new THREE.Box3();   // the 4096 map reaches the neighbours as well (setShadowMapSize)
 const shadowBox=new THREE.Box3(),shadowCorners=Array.from({length:16},()=>new THREE.Vector3()),lightView=new THREE.Matrix4(),lastSunPosition=new THREE.Vector3();
 let shadowThrottle=0,lastShadowFit=-Infinity;
 function setShadowThrottle(ms){shadowThrottle=ms}
 function fitToModel(size,modelBox){
  const span=size.length();camera.near=camera.userData.nearBase=Math.max(1,span/120);camera.far=Math.max(7000,span*30);camera.updateProjectionMatrix();
  controls.minDistance=span*.35;controls.maxDistance=span*12;
  if(modelBox){shadowBox.copy(modelBox).expandByVector(new THREE.Vector3(shadowPad,0,shadowPad));modelBounds.copy(modelBox);shadowBox.min.y=Math.min(shadowBox.min.y,-1);}
  else shadowBox.setFromCenterAndSize(new THREE.Vector3(0,size.y/2,0),size.clone().multiplyScalar(1.2));
  lastSunPosition.set(NaN,0,0);fitShadow();cityShadow.refresh();
 }
 // Held shadows: both maps stay as drawn while the clock runs (the opening flight, js/main.js). Redrawn in steps along with
 // the sun, the shadows of the whole district trembled on the lawns.
 let shadowsHeld=false,heldDrawn=false;
 function updateShadows(){
  if(shadowsHeld&&heldDrawn){renderer.shadowMap.needsUpdate=false;return}
  heldDrawn=shadowsHeld;cityShadow.follow(renderer);fitShadow();
 }
 // Tight orthographic frustum around shadowBox in light space: ~6 cm texels instead of ~23 cm.
 function fitShadow(){
  if(shadowBox.isEmpty()||lastSunPosition.equals(sun.position))return;
  // A map that is about to be drawn is always fitted first: drawn with the sun already moved but the old frame, it lost
  // its shadows for a moment, and they flickered.
  const now=performance.now();if(shadowThrottle&&now-lastShadowFit<shadowThrottle&&!renderer.shadowMap.needsUpdate)return;
  lastShadowFit=now;
  lastSunPosition.copy(sun.position);
  // Keep the direction set by time-of-day (position relative to the target), but move the
  // light far enough out that the whole box sits in front of it.
  const target=sun.target.position,radius=shadowBox.getSize(new THREE.Vector3()).length()/2+shadowBox.getCenter(new THREE.Vector3()).distanceTo(target);
  const dir=sun.position.clone().sub(target).normalize();
  sun.position.copy(target).addScaledVector(dir,radius+20);sun.updateMatrixWorld();sun.target.updateMatrixWorld();lastSunPosition.copy(sun.position);
  lightView.lookAt(sun.position,target,new THREE.Vector3(0,1,0)).setPosition(sun.position).invert();
  // The 8 box corners, plus where the top corners' shadows land on the ground, so long
  // evening shadows of the towers are not cut off (this only deepens the frustum).
  const {min,max}=shadowBox;let i=0;
  for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z]){
   shadowCorners[i].set(x,y,z);
   if(y===max.y)shadowCorners[i+8].set(x,y,z).addScaledVector(dir,-Math.min(400,(max.y-min.y)/Math.max(dir.y,.05))).applyMatrix4(lightView);
   else shadowCorners[i+8].set(x,y,z).applyMatrix4(lightView);
   shadowCorners[i++].applyMatrix4(lightView);
  }
  const ls=new THREE.Box3().setFromPoints(shadowCorners),cam=sun.shadow.camera;
  cam.left=ls.min.x-1;cam.right=ls.max.x+1;cam.bottom=ls.min.y-1;cam.top=ls.max.y+1;cam.near=Math.max(.5,-ls.max.z-5);cam.far=-ls.min.z+5;cam.updateProjectionMatrix();
  renderer.shadowMap.needsUpdate=true;
 }

 // Ambient occlusion: GTAO at half resolution, reusing the scene depth buffer (normals are
 // rebuilt from depth), so the 2.6M-triangle scene is drawn only once per frame.
 // Off by default: on this model GTAO also darkens the glass and stone into dirty-looking
 // streaks (review 2026-11-17). ?ao=1 turns it on for testing; the render loop still switches
 // it off when frames are too slow.
 const aoParam=new URLSearchParams(location.search).get('ao'),aoAllowed=aoParam==='1',aoForced=aoParam==='1';
 let post=null,aoEnabled=aoAllowed;
 function createPost(){
  const target=new THREE.WebGLRenderTarget(2,2,{type:THREE.HalfFloatType,depthTexture:new THREE.DepthTexture(2,2)});
  const composer=new EffectComposer(renderer,target);
  const gtao=new GTAOPass(scene,camera,2,2);
  // Use the composer's own depth instead of a second normal/depth pass of the whole scene.
  gtao.setGBuffer(target.depthTexture,undefined);
  gtao.updateGtaoMaterial({radius:5,distanceExponent:1.5,thickness:5,distanceFallOff:0,scale:1.5,samples:16});
  gtao.updatePdMaterial({lumaPhi:10,depthPhi:2,normalPhi:3,radius:6,rings:2,samples:12});
  gtao.blendIntensity=1;
  const fullSize=gtao.setSize.bind(gtao);gtao.setSize=(w,h)=>fullSize(Math.max(1,Math.ceil(w/2)),Math.max(1,Math.ceil(h/2)));
  composer.addPass(new RenderPass(scene,camera));composer.addPass(gtao);composer.addPass(new OutputPass());
  return {composer,gtao};
 }
 function setAOClipBox(box){if(post&&box)post.gtao.setSceneClipBox(box.clone().expandByScalar(25));}
 function setSize(w,h){
  if(!post)return;
  post.composer.setPixelRatio(renderer.getPixelRatio());post.composer.setSize(w,h);
 }
 let override=null;   // a pass that draws the frame itself (the Explorer's focus mode, js/focus.js); returns false when off
 function setRenderOverride(f){override=f;}
 const glow=createGlow(renderer);
 const fillLamps=createLamps(scene,renderer);   // the same number of lamps at any hour and in any flat (js/lamps.js)
 async function warmLights(){
  fillLamps();try{await renderer.compileAsync(scene,camera)}catch{}
 }
 // The graphics card finishes a material only at its first draw (≈0.1 s each on a first visit, seconds for the scene). A few
 // materials at a time, waiting for the card in between, so the page and the loading sign keep moving. It draws one pixel
 // of the real frame, which is why the Explorer covers the view with a snapshot meanwhile. Unseen work (`behind`) needs no
 // cover: each piece is drawn right before a real frame, which goes over it.
 const beforeFrame=[],inFrame=f=>new Promise(r=>beforeFrame.push(()=>{f();r()}));
 async function firstDraws(goal,wanted,list,all,{behind,eye,on,off,rest}){
  const gl=renderer.getContext(),sm=renderer.shadowMap,pause=ms=>new Promise(r=>setTimeout(r,ms)),go=()=>(behind||held)&&wanted();
  const clip=(target,on)=>{if(target){target.scissorTest=on;on?target.scissor.set(0,0,1,1):target.scissor.set(0,0,target.width,target.height)}else{renderer.setScissorTest(on);if(on)renderer.setScissor(0,0,1,1)}};
  for(let i=0,n=1;i<list.length&&go();){
   const part=new Set(list.slice(i,i+=n));let t=0,f=null;
   const draw=()=>{
    if(!go())return;t=performance.now();on();
    const target=goal(),auto=sm.autoUpdate,due=sm.needsUpdate,shown=all.filter(m=>m.visible);
    sm.autoUpdate=sm.needsUpdate=false;for(const m of shown)m.visible=part.has(m);
    try{clip(target,true);renderer.setRenderTarget(target);renderer.render(scene,eye)}
    finally{renderer.setRenderTarget(null);clip(target,false);for(const m of shown)m.visible=true;sm.autoUpdate=auto;sm.needsUpdate=due;off()}
    f=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();
   };
   if(!behind)draw();else if(await rest())await inFrame(draw);
   if(!f)return;
   do await pause(4);while((behind||held)&&gl.clientWaitSync(f,0,0)===gl.TIMEOUT_EXPIRED&&performance.now()-t<5000);
   gl.deleteSync(f);n=performance.now()-t<(behind?50:30)?n*2:1;
  }
 }
 // New lamps change every lit shader: drawn straight away they froze the page for seconds. The Explorer holds the last
 // picture while an apartment arrives and builds the shaders in the background. `target` — the buffer the frame will be
 // drawn to (its colour space is part of the shaders).
 let held=false;
 const dot=new THREE.WebGLRenderTarget(1,1),probe=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial()),probeScene=new THREE.Scene();
 probe.frustumCulled=false;probeScene.add(probe);
 // three.js throws a program away with the last material that uses it, so every flat and floor built the same shaders again.
 // Here they stay for the visit (some 200 small ones).
 const keptPrograms=new WeakSet(),keepPrograms=()=>renderer.info.programs.filter(p=>{if(keptPrograms.has(p))return false;keptPrograms.add(p);p.usedTimes++;return true});
 const undrawn=new Set(),seen=new WeakSet();   // programs the card has not drawn with yet; geometries it has
 /** `wanted`: asked again and again, false stops the rest (what is built stays built). `target`: the buffer or a function giving it.
  *  `fresh`: only what is new to the card is drawn first. `dress(on)`: puts the scene for a moment into a state
  *  nobody sees yet (the next floor, flat, room) and back, within one task; the work then goes on unseen, while `resting()` (the
  *  camera stands still). `eye`: the camera of that view. */
 async function prepare(target=null,wanted=()=>true,{fresh=false,dress=null,resting=null,eye=camera}={}){
  const goal=typeof target==='function'?target:()=>target,sm=renderer.shadowMap;let due=false;
  const on=()=>{if(dress){due=sm.needsUpdate;dress(true)}fillLamps()},off=()=>{if(dress){dress(false);fillLamps();sm.needsUpdate=due}};
  const rest=async()=>{while(wanted()&&resting&&!resting())await new Promise(r=>setTimeout(r,100));return wanted()};
  try{
   const programs=new Set(),list=new Set(),known=new Set(),first=new Set(),all=new Set(),marks=[];
   keepPrograms();on();
   try{
    // compile() does not know a material's clipping planes: it takes the count left by the last drawn object, and built the
    // wrong shaders for the whole building. So: one group per kind of clipping, each after a one-triangle draw that sets it.
    const groups=new Map(),target=goal();
    scene.traverseVisible(o=>{if(o.material)for(const m of [].concat(o.material)){const k=(m.clippingPlanes?.length||0)+'|'+m.clipIntersection;if(!groups.has(k))groups.set(k,{m,objects:new Set()});groups.get(k).objects.add(o)}});
    const setClip=m=>{probe.material.clippingPlanes=m.clippingPlanes;probe.material.clipIntersection=m.clipIntersection;renderer.setRenderTarget(dot);renderer.render(probeScene,camera);renderer.setRenderTarget(target)};
    for(const {m} of groups.values())setClip(m);   // the probe's own shaders first: later they would wait behind all the others
    for(const {m,objects} of groups.values()){setClip(m);renderer.compile({traverse:f=>objects.forEach(f),traverseVisible(){}},eye,scene)}
    for(const p of keepPrograms()){undrawn.add(p);programs.add(p)}
    scene.traverseVisible(o=>{for(const m of [].concat(o.material||[])){
     if(!m.visible)continue;all.add(m);const p=renderer.properties.get(m).currentProgram;if(p)programs.add(p);
     if(undrawn.has(p)&&!first.has(p)){first.add(p);list.add(m)}else if(!fresh||undrawn.has(p)||!seen.has(o.geometry))known.add(m);else continue;
     marks.push([p,o.geometry])}});
   }finally{renderer.setRenderTarget(null);off()}
   for(const m of list)known.delete(m);
   for(const end=performance.now()+15000;wanted()&&performance.now()<end;await new Promise(r=>setTimeout(r,10))){
    for(const p of programs)if(p.isReady())programs.delete(p);
    if(!programs.size)break;
   }
   if(!await rest())return;
   if(dress)for(const m of [...list,...known])for(const t of Object.values(m))if(t?.isTexture&&t.image&&t.version&&!renderer.properties.get(t).__webglInit){   // a drawn picture of a megapixel takes a while: one at a time
    if(!await rest())return;renderer.initTexture(t);await new Promise(r=>setTimeout(r,16))}
   await firstDraws(goal,wanted,[...list,...known],[...all],{behind:!!dress,eye,on,off,rest});
   for(const p of keepPrograms())undrawn.delete(p);if(wanted())for(const [p,g] of marks){undrawn.delete(p);seen.add(g)}
  }catch(e){renderer.setRenderTarget(null);console.warn('shader warm-up',e)}
 }
 function setShadowMapSize(n,city=n){
  heldDrawn=false;
  cityShadow.setSize(city);
  const pad=n>=4096?95:14;
  if(pad!==shadowPad){shadowPad=pad;if(!modelBounds.isEmpty()){shadowBox.copy(modelBounds).expandByVector(new THREE.Vector3(pad,0,pad));shadowBox.min.y=Math.min(shadowBox.min.y,-1);lastSunPosition.set(NaN,0,0)}}
  if(sun.shadow.mapSize.x===n)return;
  sun.shadow.mapSize.set(n,n);sun.shadow.map?.dispose();sun.shadow.map=null;renderer.shadowMap.needsUpdate=true;
 }
 let choose=null;   // picks the detail of the parked cars for this eye (js/real-cars.js)
 function render(keep=false){
  choose?.(camera);
  if(held)return;kept=false;if(!keep)forget();
  beforeFrame.shift()?.();
  updateShadows();fillLamps();
  if(!aoEnabled){const own=!override?.(scene,camera);if(own)renderer.render(scene,camera);glow.draw();closeAlpha();if(keep&&own){glow.keep();kept=true;keptPose.copy(camera.matrixWorld)}return;}
  if(!post){post=createPost();const s=renderer.getSize(new THREE.Vector2());setSize(s.x,s.y);if(!shadowBox.isEmpty())setAOClipBox(shadowBox);}
  const depth=post.composer.readBuffer.depthTexture;
  post.gtao.gtaoMaterial.uniforms.tDepth.value=depth;post.gtao.pdMaterial.uniforms.tDepth.value=depth;
  post.composer.render();closeAlpha();
 }
 // While nothing but the fountain moves (js/main.js), the last whole picture is put back and only the piece `box` (canvas pixels
 // from the top left) is drawn anew: the same picture for a fraction of the graphics card's work. False: a whole one is due.
 // Most of what falls into the piece lies behind the ground and the walls. The first draw asks the graphics card which objects
 // show there at all (occlusion queries); the others are left out until the camera moves.
 let kept=false,asked=null,unseen=null;const keptPose=new THREE.Matrix4();
 function forget(){if(asked)for(const q of asked.values())q.forEach(x=>renderer.getContext().deleteQuery(x));asked=unseen=null}
 function askWhatShows(draw){
  const gl=renderer.getContext(),hooks=[];asked=new Map();
  scene.traverseVisible(o=>{
   if(!o.isMesh||o.children.length)return;const {onBeforeRender:a,onAfterRender:b}=o,own=[Object.hasOwn(o,'onBeforeRender'),Object.hasOwn(o,'onAfterRender')];let q=null;
   o.onBeforeRender=function(...x){a.apply(this,x);q=gl.createQuery();asked.has(o)?asked.get(o).push(q):asked.set(o,[q]);gl.beginQuery(gl.ANY_SAMPLES_PASSED,q)};
   o.onAfterRender=function(...x){gl.endQuery(gl.ANY_SAMPLES_PASSED);b.apply(this,x)};
   hooks.push(()=>{own[0]?o.onBeforeRender=a:delete o.onBeforeRender;own[1]?o.onAfterRender=b:delete o.onAfterRender});
  });
  try{draw()}finally{hooks.forEach(f=>f())}
 }
 function answers(){
  const gl=renderer.getContext(),all=[...asked];
  if(!all.every(([,q])=>q.every(x=>gl.getQueryParameter(x,gl.QUERY_RESULT_AVAILABLE))))return;
  const none=all.filter(([,q])=>!q.some(x=>gl.getQueryParameter(x,gl.QUERY_RESULT))).map(([o])=>o);forget();unseen=none;
 }
 function patch({x,y,w,h}){
  camera.updateMatrixWorld();
  if(!kept||held||beforeFrame.length||renderer.shadowMap.needsUpdate||!keptPose.equals(camera.matrixWorld)){forget();return false}
  const {width:W,height:H}=renderer.domElement,k=renderer.getPixelRatio(),size=renderer.getSize(new THREE.Vector2()),auto=renderer.autoClear;
  glow.putBack();scene.matrixWorldAutoUpdate=false;   // nothing but the water has moved
  if(asked)answers();const aside=(unseen||[]).filter(o=>o.visible),draw=()=>renderer.render(scene,camera);
  const px=[(x+.01)/k,(H-y-h+.01)/k,(w+.01)/k,(h+.01)/k];
  renderer.setScissorTest(true);renderer.setScissor(...px);
  try{
   renderer.setViewport(...px);camera.setViewOffset(W,H,x,y,w,h);for(const o of aside)o.visible=false;asked||unseen?draw():askWhatShows(draw);
   camera.clearViewOffset();renderer.setViewport(0,0,size.x,size.y);renderer.autoClear=false;glow.again();
  }finally{for(const o of aside)o.visible=true;scene.matrixWorldAutoUpdate=true;camera.clearViewOffset();renderer.setViewport(0,0,size.x,size.y);renderer.setScissorTest(false);renderer.autoClear=auto}
  closeAlpha();return true;
 }
 // Soft leaf edges (js/season.js) leave the canvas half see-through there: make its alpha whole, colours untouched.
 function closeAlpha(){const gl=renderer.getContext();gl.colorMask(false,false,false,true);gl.clear(gl.COLOR_BUFFER_BIT);gl.colorMask(true,true,true,true)}
 // Phones take the graphics card away from a page now and then (js/main.js starts it again). three.js then forgets that the canvas
 // is solid — the page's sky shone through the whole picture — and everything drawn on the card itself is empty: draw it again.
 canvas.addEventListener('webglcontextrestored',()=>{
  renderer.setClearAlpha(1);kept=heldDrawn=false;asked=unseen=null;cityShadow.refresh();
  if(environmentTarget)environmentTarget=pmrem.fromEquirectangular(skyTexture,environmentTarget);
 });
 function setAO(on){
  aoEnabled=aoAllowed&&(on||aoForced);
  if(!aoEnabled&&post){post.composer.dispose();post.gtao.dispose();post=null;}   // free the extra buffers
 }
 function setToneMapping(mode){
  renderer.toneMapping=mode==='agx'?THREE.AgXToneMapping:THREE.ACESFilmicToneMapping;
 }

 return {scene,renderer,camera,controls,visualGroup,hemi,sun,fill,updateEnvironment,fitToModel,render,beforeRender:f=>{choose=f},patch,unseen:o=>!!unseen?.includes(o),setSize,setAO,setAOClipBox,setRenderOverride,warmLights,prepare,glow,hold(on){held=on},get held(){return held},get busy(){return beforeFrame.length>0},setShadowMapSize,setShadowThrottle,holdShadows(on){shadowsHeld=on},refreshShadows(city=true){if(city)cityShadow.refresh();renderer.shadowMap.needsUpdate=true},setToneMapping,get aoEnabled(){return aoEnabled},get post(){return post}};
}
