// «Чистый экран» (owner, 2027-01-01): only the 3D and the buttons that do something. Titles, the logo and links go; the buttons fade after a few
// quiet seconds and come back with any touch or mouse move (that touch presses nothing); while a flat is being chosen they stay. Where the browser can, the page also takes the whole screen (an iPhone cannot).
const QUIET=4000;
export function createClean({start,stop}){
 const body=document.body,page=document.documentElement;let on=false,timer=0,x=0,y=0;
 const wake=()=>{body.classList.remove('is-quiet');clearTimeout(timer);if(on)timer=setTimeout(()=>{const flats=body.dataset.explorer&&body.dataset.explorer!=='off';if(!flats&&!document.querySelector('dialog[open],details[open],#walk-menu:not([hidden])'))body.classList.add('is-quiet')},QUIET)};
 function set(v){
  if(v===on)return;on=v;body.classList.toggle('is-clean',on);start.setAttribute('aria-pressed',String(on));wake();
  if(on){scrollTo({top:0,behavior:'instant'});(page.requestFullscreen||page.webkitRequestFullscreen)?.call(page)?.catch?.(()=>{})}
  else if(document.fullscreenElement||document.webkitFullscreenElement)(document.exitFullscreen||document.webkitExitFullscreen).call(document)?.catch?.(()=>{});
 }
 start.addEventListener('click',()=>set(true));stop.addEventListener('click',()=>set(false));
 for(const t of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(t,()=>{if(!(document.fullscreenElement||document.webkitFullscreenElement))set(false)});
 let woke=0;addEventListener('pointerdown',()=>{woke=body.classList.contains('is-quiet')?performance.now():0},{capture:true});
 addEventListener('click',e=>{if(woke&&performance.now()-woke<700){e.preventDefault();e.stopImmediatePropagation()}woke=0},{capture:true});
 for(const t of ['pointerdown','keydown','wheel','touchmove'])addEventListener(t,()=>on&&wake(),{passive:true,capture:true});
 addEventListener('pointermove',e=>{if(!on||Math.hypot(e.clientX-x,e.clientY-y)<4)return;x=e.clientX;y=e.clientY;wake()},{passive:true});
 return {get on(){return on},set};
}
