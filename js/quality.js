// Quality tiers: Desktop / Tablet / Mobile (docs/PERF-AUDIT.md).
// The frame is limited by the graphics card's pixel work (fill rate), so the tiers mostly set how many pixels are drawn,
// the shadow map size, the frame cap and whether the Explorer's focus blur is used. The look of the scene, its geometry
// and the wall-top lines of the chosen apartment are the same on every tier.
// - Auto choice: touch screen with the short side under 600 px → mobile; other touch screens (iPad included, it reports a
//   Mac with touch points) → tablet; everything else → desktop.
// - Manual: `?quality=desktop|tablet|mobile|auto`, remembered in localStorage; an element `[data-quality]` (buttons or a
//   <select>) in the page is bound when present; `?debug` → `domra.quality.set('mobile')`.
// - A still picture is always drawn at the tier's full sharpness (`still`), whatever happened before; a weak graphics card
//   only redraws it less often. Until 2026-12-22 the picture could stay soft: the resolution sank under load, and Auto even
//   moved to a lighter tier for the rest of the visit (owner: «со временем теряется чёткость»).
// - Dynamic resolution works only while the camera moves: slow frames for two 1 s windows in a row step the pixel ratio down
//   by 15 % (not below `minRatio`), frames that keep up step it back up to the tier's `move` ratio, not above: an even 60
//   frames a second matters more in motion, the still picture is sharp anyway. Every step down that follows a step up
//   doubles the wait before the next step up, so it settles instead of oscillating.
// - Phones and tablets turn at 60 frames a second; one that cannot (or is in low-power mode) goes to a steady `steadyFps`:
//   an even 30 looks smoother than an uneven 40. 60 is tried again after 20 s of turning, then 40 s, 80 s… Until 2026-12-23
//   one slow moment, such as the opening flight while shaders were still compiling, meant 30 for the whole visit.
// - About half of a frame does not depend on the resolution (docs/PERF-AUDIT.md), so lowering it far blurs more than it helps.
// Pixel limits keep the framebuffer (4× MSAA) within phone memory: 2.2 M pixels are about 2.5 per point on an iPhone.
export const TIERS={
 // Manual only, for showing the site on a big screen from a strong computer: never goes below about a Full HD picture in motion.
 show:{label:'Для показа',still:{ratio:3,pixels:8.3e6},move:{ratio:2,pixels:4e6},minRatio:1.25,shadowMap:4096,cityShadow:4096,fps:60,slowMs:1000/22,focusBlur:false,vignette:true,contactShadow:true},
 desktop:{label:'Компьютер',still:{ratio:2,pixels:6e6},move:{ratio:1.5,pixels:2.6e6},minRatio:1.15,shadowMap:4096,cityShadow:4096,fps:60,slowMs:1000/54,focusBlur:false,vignette:true,contactShadow:true},
 tablet:{label:'Планшет',still:{ratio:2,pixels:4e6},move:{ratio:2,pixels:2.4e6},minRatio:1.35,shadowMap:4096,cityShadow:2048,fps:60,slowMs:1000/50,steadyFps:30,focusBlur:false,vignette:true,contactShadow:true},
 mobile:{label:'Телефон',still:{ratio:2.5,pixels:2.2e6},move:{ratio:1.8,pixels:1.2e6},minRatio:1.5,shadowMap:2048,cityShadow:1024,fps:60,slowMs:1000/50,steadyFps:30,focusBlur:false,vignette:true,contactShadow:true}
};
const KEY='domra.quality';
const store={get(){try{return localStorage.getItem(KEY)}catch{return null}},set(v){try{localStorage.setItem(KEY,v)}catch{}}};

export function detectTier(){
 const touch=navigator.maxTouchPoints>1||matchMedia('(pointer:coarse)').matches;
 if(!touch)return'desktop';
 return Math.min(screen.width,screen.height)<600?'mobile':'tablet';
}

export function createQuality({onChange}){
 const asked=new URLSearchParams(location.search).get('quality');
 if(asked&&(asked in TIERS||asked==='auto'))store.set(asked);
 let choice=store.get();if(!(choice in TIERS))choice='auto';
 let name=choice==='auto'?detectTier():choice,scale=1,steady=false;
 let since=0,sum=0,count=0,slow=0,fast=0,upWait=3,lastMove='',steadyLeft=0,steadyWait=20;

 let w0=1,h0=1;
 const cap=(l,w,h)=>Math.min(devicePixelRatio,l.ratio,Math.sqrt(l.pixels/(w*h)));
 function ratio(w,h,still=false){
  w0=w;h0=h;const t=TIERS[name],full=cap(t.still,w,h);
  return still?full:Math.min(full,Math.max(t.minRatio,cap(t.move,w,h)*scale));
 }
 const fps=()=>steady?TIERS[name].steadyFps:TIERS[name].fps;
 // Called with the interval between drawn frames of a moving picture (not during the opening flight), after a 3 s warm-up; hitches over 250 ms (loads, shader compiles)
 // and hidden pages are ignored.
 function watch(now,dt){
  if(!since)since=now+3000;
  if(now<since||dt>250||document.hidden)return;
  sum+=dt;count++;if(sum<1000)return;
  const t=TIERS[name],avg=sum/count;sum=count=0;
  if(steady&&--steadyLeft<=0){steady=false;steadyWait=Math.min(320,steadyWait*2);slow=fast=0;return}   // one more try at 60
  slow=avg>(steady?1000/26:t.slowMs)?slow+1:0;
  // Keeping up: the frames come at the tier's cap (within 10 %), so there is headroom to try a sharper picture.
  fast=avg<=1000/fps()*1.1?fast+1:0;
  if(fast>=upWait&&scale<.99){
   fast=0;scale=Math.min(1,scale/.85);lastMove='up';
   console.info(`DOMRA: resolution back up ×${scale.toFixed(2)} (${avg.toFixed(0)} ms/frame, ${name})`);onChange?.(api);return;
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
  choice=v;store.set(v);name=v==='auto'?detectTier():v;scale=1;steady=false;steadyWait=20;since=0;sum=count=slow=fast=0;upWait=3;lastMove='';
  syncUi();onChange?.(api);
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
 const api={ratio,watch,set,get name(){return name},get choice(){return choice},get tier(){return TIERS[name]},get scale(){return scale},get fps(){return fps()}};
 return api;
}
