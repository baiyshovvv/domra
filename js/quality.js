// Quality tiers: Desktop / Tablet / Mobile (docs/PERF-AUDIT.md).
// The frame is limited by the graphics card's pixel work (fill rate), so the tiers mostly set how many pixels are drawn,
// the shadow map size, the frame cap and whether the Explorer's focus blur is used. The look of the scene, its geometry
// and the wall-top lines of the chosen apartment are the same on every tier.
// - Auto choice: touch screen with the short side under 600 px → mobile; other touch screens (iPad included, it reports a
//   Mac with touch points) → tablet; everything else → desktop,
//   a Windows or Chrome OS laptop with a touch screen included when its main pointer is a mouse or touchpad.
// - Manual: `?quality=desktop|tablet|mobile|auto`, remembered in localStorage; an element `[data-quality]` (buttons or a
//   <select>) in the page is bound when present; `?debug` → `domra.quality.set('mobile')`.
// - A still picture is always drawn at the tier's full sharpness (`still`), whatever happened before; a weak graphics card
//   only redraws it less often. Until 2026-12-22 the picture could stay soft: the resolution sank under load, and Auto even
//   moved to a lighter tier for the rest of the visit (owner: «со временем теряется чёткость»).
// - Dynamic resolution is for phones and tablets and works only while the camera moves: slow frames for two 1 s windows in a row step the pixel ratio down
//   by 15 % (not below `minRatio`), frames that keep up step it back up to the tier's `move` ratio, not above: an even 60
//   frames a second matters more in motion, the still picture is sharp anyway. Every step down that follows a step up
//   doubles the wait before the next step up, so it settles instead of oscillating.
// - Phones and tablets turn at 60 frames a second; one that cannot (or is in low-power mode) goes to a steady `steadyFps`:
//   an even 30 looks smoother than an uneven 40. 60 is tried again after 20 s of turning, then 40 s, 80 s… Until 2026-12-23
//   one slow moment, such as the opening flight while shaders were still compiling, meant 30 for the whole visit.
// - About half of a frame does not depend on the resolution (docs/PERF-AUDIT.md), so lowering it far blurs more than it helps.
// Pixel limits keep the framebuffer (4× MSAA) within phone memory: 2.2 M pixels are about 2.5 per point on an iPhone.
export const TIERS={
 // Computers and laptops draw the full picture: the same sharpness still and turning (`fixed`; owner, 2026-12-26). Only one that
 // falls under 20 pictures a second turns with fewer points (`ease` in watch()). «Для показа» is the same picture, to be chosen by hand on any other device.
 show:{label:'Для показа',fixed:true,still:{ratio:3,pixels:8.3e6},shadowMap:4096,cityShadow:4096,fps:60,focusBlur:false,vignette:true,contactShadow:true},
 desktop:{label:'Компьютер',fixed:true,still:{ratio:3,pixels:8.3e6},shadowMap:4096,cityShadow:4096,fps:60,focusBlur:false,vignette:true,contactShadow:true},
 tablet:{label:'Планшет',still:{ratio:2,pixels:4e6},move:{ratio:2,pixels:2.4e6},minRatio:1.35,shadowMap:4096,cityShadow:2048,fps:60,slowMs:1000/50,steadyFps:30,focusBlur:false,vignette:true,contactShadow:true},
 // Weak phones (js/lite-shaders.js): simple light, simpler trees, an even 30 frames a second. Without MSAA (startTier) twice the
 // points cost the same, so edges are smoothed by the density itself.
 lite:{label:'Лёгкий',still:{ratio:2,pixels:1.1e6},move:{ratio:1.5,pixels:6.5e5},minRatio:.9,shadowMap:2048,cityShadow:1024,fps:30,slowMs:1000/26,focusBlur:false,vignette:false,contactShadow:true},
 mobile:{label:'Телефон',still:{ratio:2.5,pixels:2.2e6},move:{ratio:1.8,pixels:1.2e6},minRatio:1.5,shadowMap:2048,cityShadow:1024,fps:60,slowMs:1000/50,steadyFps:30,focusBlur:false,vignette:true,contactShadow:true}
};
const KEY='domra.quality';
const store={get(){try{return localStorage.getItem(KEY)}catch{return null}},set(v){try{localStorage.setItem(KEY,v)}catch{}}};

// Graphics chips of budget and older phones; anything else that cannot keep up is moved to «Лёгкий» by watch().
const WEAK=/Mali-(4|T|G3|G5|G68|G7[126]\b)|Adreno \(TM\) ([345]\d\d|6[0-3]\d|70\d|71\d)|PowerVR|SwiftShader|llvmpipe/i;
let gpu=null;
const android=()=>/Android/i.test(navigator.userAgent);   // only these ever go to «Лёгкий» by themselves: iPhone and iPad keep their picture
function weakPhone(){
 if(gpu===null){
  gpu='';
  try{const gl=document.createElement('canvas').getContext('webgl'),info=gl.getExtension('WEBGL_debug_renderer_info');gpu=String(gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER));gl.getExtension('WEBGL_lose_context')?.loseContext()}catch{}
 }
 return android()&&(WEAK.test(gpu)||navigator.deviceMemory<=4);
}
// Android turns at an even 30 from the first second (2026-12-30): even the chips of a Galaxy Z Fold or S need some 35 ms for a
// frame of this scene and lose half of their speed when hot. Trying 60 first meant jerks and heat. The still picture is as sharp as ever.
if(android())for(const t of [TIERS.mobile,TIERS.tablet])Object.assign(t,{fps:30,slowMs:1000/26,minRatio:1.2});
// iPhone (owner's 14 Pro glitched after long viewing, 2027-01-01): one picture size, still or turning. Two sizes meant new buffers of 60 MB and more
// at every stop, and the sharper one nearly doubled the memory. The eye sees no difference at two points per point with 4× MSAA.
else if(/iPhone|iPod/.test(navigator.userAgent))Object.assign(TIERS.mobile,{still:{ratio:2.15,pixels:1.35e6},move:{ratio:2.15,pixels:1.35e6},coolMs:60000});
const SLOW='domra.slow',WEEK=6048e5;   // when this device failed to keep up: it starts light for a week, then is tried again
export function detectTier(){
 const touch=navigator.maxTouchPoints>1||matchMedia('(pointer:coarse)').matches;
 const laptop=/Windows|CrOS|X11/.test(navigator.userAgent)&&matchMedia('(pointer:fine)').matches;   // a touch screen, but worked with a touchpad
 if(!touch||laptop)return'desktop';
 let slow=false;try{slow=Date.now()-Number(localStorage.getItem(SLOW))<WEEK}catch{}
 if(slow&&android()||weakPhone())return'lite';
 const short=Math.min(screen.width,screen.height),fold=android()&&short<800&&Math.max(screen.width,screen.height)<short*1.35;   // an unfolded phone: nearly square, the chip of a phone
 return short<600||fold?'mobile':'tablet';
}

function startChoice(){
 const asked=new URLSearchParams(location.search).get('quality');
 if(asked&&(asked in TIERS||asked==='auto'))store.set(asked);
 const c=store.get();return c in TIERS?c:'auto';
}
// The tier the page opens with, known before the renderer: its edge smoothing (MSAA) and light shaders stay for the visit.
let opened='';
export function startTier(){if(!opened){const c=startChoice();opened=c==='auto'?detectTier():c}return opened}

export function createQuality({onChange}){
 let choice=startChoice();
 let name=choice==='auto'?detectTier():choice,scale=1,steady=false;
 let since=0,sum=0,count=0,slow=0,fast=0,upWait=3,lastMove='',steadyLeft=0,steadyWait=20,crawl=0,ease=1;
 let warm=0,lastFrame=0;   // ms of turning at full speed lately: a phone that never rests gets hot and is slowed down by the system

 let w0=1,h0=1;
 const cap=(l,w,h)=>Math.min(devicePixelRatio,l.ratio,Math.sqrt(l.pixels/(w*h)));
 function ratio(w,h,still=false){
  w0=w;h0=h;const t=TIERS[name],full=cap(t.still,w,h);
  if(t.fixed)return still||ease===1?full:Math.max(Math.min(full,full>1?1:.8),full*ease);
  return still?full:Math.min(full,Math.max(t.minRatio,cap(t.move,w,h)*scale));
 }
 const fps=()=>steady?TIERS[name].steadyFps:TIERS[name].fps;
 // Called with the interval between drawn frames of a moving picture (not during the opening flight), after a 3 s warm-up; hitches over 250 ms (loads, shader compiles)
 // and hidden pages are ignored.
 function watch(now,dt){
  const own=TIERS[name].fixed;if(own&&(name!=='desktop'||choice!=='auto'))return;
  if(!since)since=now+3000;
  if(now<since||dt>(own?1500:250)||document.hidden)return;
  if(TIERS[name].coolMs){   // after a minute of turning an even 30, which is half of the work, until it has rested as long
   warm=Math.max(0,warm-Math.max(0,now-lastFrame-dt-500))+(steady?0:dt);lastFrame=now;
   if(warm>TIERS[name].coolMs&&!steady){warm=TIERS[name].coolMs/2;steady=true;steadyLeft=45;scale=1;sum=count=slow=fast=0;onChange?.(api);return}
  }
  sum+=dt;count++;if(sum<1000)return;
  const t=TIERS[name],avg=sum/count;sum=count=0;
  // A computer that cannot even draw 20 pictures a second for three seconds in a row turns with fewer points, for this visit
  // (owner, 2026-12-31: no lags on any device). The still picture stays full, and a computer that keeps up never gets here.
  if(own){
   slow=avg>50?slow+1:0;if(slow<3||ratio(w0,h0)<=Math.min(ratio(w0,h0,true),ratio(w0,h0,true)>1?1:.8))return;
   slow=0;ease*=avg>90?.6:.8;console.info(`DOMRA: turning at ×${ease.toFixed(2)} (${avg.toFixed(0)} ms/frame, ${name})`);onChange?.(api);return;
  }
  if(steady&&--steadyLeft<=0){steady=false;steadyWait=Math.min(320,steadyWait*2);slow=fast=0;return}   // one more try at 60
  slow=avg>(steady?1000/26:t.slowMs)?slow+1:0;
  // Keeping up: the frames come at the tier's cap (within 10 %), so there is headroom to try a sharper picture.
  fast=avg<=1000/fps()*1.1?fast+1:0;
  if(fast>=upWait&&scale<.99){
   fast=0;scale=Math.min(1,scale/.85);lastMove='up';
   console.info(`DOMRA: resolution back up ×${scale.toFixed(2)} (${avg.toFixed(0)} ms/frame, ${name})`);onChange?.(api);return;
  }
  // Six seconds in a row without even an even 30, after the steps below did not help: fewer pixels and simpler trees at once,
  // the light shaders from the next visit on (they need a fresh start). A short hiccup never gets here.
  crawl=avg>38?crawl+1:0;
  if(crawl>=6&&choice==='auto'&&android()&&(name==='mobile'||name==='tablet')){
   try{localStorage.setItem(SLOW,Date.now())}catch{}
   console.info(`DOMRA: light tier (${avg.toFixed(0)} ms/frame, ${name})`);
   name='lite';scale=1;steady=false;since=slow=fast=crawl=0;onChange?.(api);return;
  }
  if(slow<2)return;slow=0;fast=0;
  const before=ratio(w0,h0);scale*=.85;
  const atMinimum=ratio(w0,h0)>=before;
  if(t.steadyFps&&!steady&&(atMinimum||avg>28)){steady=true;steadyLeft=steadyWait;scale=1;console.info(`DOMRA: steady ${t.steadyFps} fps (${avg.toFixed(0)} ms/frame, ${name})`);onChange?.(api);return}
  if(atMinimum){scale/=.85;return}
  if(lastMove==='up')upWait=Math.min(48,upWait*2);lastMove='down';
  console.info(`DOMRA: resolution ×${scale.toFixed(2)} (${avg.toFixed(0)} ms/frame, ${name})`);onChange?.(api);
 }
 function set(v){
  if(!(v in TIERS)&&v!=='auto')return;
  try{localStorage.removeItem(SLOW)}catch{}   // chosen by hand: judge the device afresh
  choice=v;store.set(v);name=v==='auto'?detectTier():v;scale=ease=1;steady=false;steadyWait=20;since=0;sum=count=slow=fast=0;upWait=3;lastMove='';
  syncUi();
  if((name==='lite')!==(startTier()==='lite')){location.reload();return}   // chosen by hand: other shaders, open again
  onChange?.(api);
 }
 function syncUi(){
  document.querySelectorAll('[data-quality]').forEach(el=>{
   if(el.tagName==='SELECT')el.value=choice;else el.classList.toggle('is-active',el.dataset.quality===choice);
  });
 }
 document.querySelectorAll('[data-quality]').forEach(el=>{
  if(el.tagName==='SELECT')el.addEventListener('change',()=>set(el.value));else el.addEventListener('click',()=>set(el.dataset.quality));
 });
 syncUi();
 const api={ratio,watch,set,get name(){return name},get choice(){return choice},get tier(){return TIERS[name]},get phone(){return name==='mobile'||name==='lite'},get touch(){return name!=='desktop'&&name!=='show'},get scale(){return scale},get fps(){return fps()}};
 return api;
}
