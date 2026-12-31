// A single-frame dissolve hides the discontinuity when the eye moves through a wall.
// The captured frame is a DOM canvas, not another WebGL render pass.
export function createDissolve(host,source,render){
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let active=null;
 function cancel(){
  if(!active)return;
  clearTimeout(active.timer);active.overlay.remove();active.resolve({status:'cancel'});active=null;
 }
 function run(change,duration=280,force=false,push=0){   // push: the old picture goes on growing by this share, as the camera did
  cancel();
  if(reduce.matches&&!force){change();return Promise.resolve({status:'end'})}
  const overlay=document.createElement('canvas'),r=source.getBoundingClientRect();
  overlay.width=source.width;overlay.height=source.height;
  overlay.style.cssText=`position:absolute;left:${r.left-host.getBoundingClientRect().left}px;top:${r.top-host.getBoundingClientRect().top}px;width:${r.width}px;height:${r.height}px;pointer-events:none;z-index:20;opacity:1;transition:opacity ${duration}ms ${push?'ease-in-out':'cubic-bezier(.22,.61,.36,1)'},transform ${duration}ms ease-out`;
  try{
   // WebGL clears its drawing buffer after presenting unless preserveDrawingBuffer is enabled.
   // Render and copy in the same task; no extra persistent framebuffer or GPU pass.
   render();
   overlay.getContext('2d').drawImage(source,0,0);
  }catch{overlay.style.background='#1b2830'}
  host.append(overlay);
  return new Promise(resolve=>{
   const token={overlay,resolve,timer:null};active=token;
   change();requestAnimationFrame(()=>requestAnimationFrame(()=>{if(active===token){overlay.style.opacity='0';if(push)overlay.style.transform=`scale(${1+push})`}}));
   token.timer=setTimeout(()=>{if(active===token){active=null;overlay.remove();resolve({status:'end'})}},duration+40);
  });
 }
 return {run,cancel};
}
