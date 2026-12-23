// Render gallery: category tabs and a fullscreen lightbox (keyboard and swipe).
(function(){
 const lb=document.getElementById('lightbox'),img=document.getElementById('lightbox-img'),cap=document.getElementById('lightbox-caption'),counter=document.getElementById('lightbox-counter');
 const grid=document.querySelector('.gallery-grid');
 let items=[],idx=0,lastActive=null;
 function visible(){items=[...grid.querySelectorAll('figure:not([hidden])')]}
 function preload(i){if(items[i]){const p=new Image();p.src=items[i].querySelector('img').src}}
 function open(i){
  visible();
  if(!items.length)return;
  idx=Math.max(0,Math.min(i,items.length-1));
  const f=items[idx],im=f.querySelector('img'),fc=f.querySelector('figcaption');
  img.classList.add('switching');
  setTimeout(()=>{
   img.src=im.src;
   img.alt=im.alt;
   cap.innerHTML=fc?fc.innerHTML:'';
   counter.textContent=(idx+1)+' / '+items.length;
   img.classList.remove('switching');
   preload((idx+1)%items.length);
   preload((idx-1+items.length)%items.length);
  },80);
  if(lb.hidden){
   lastActive=document.activeElement;
   lb.hidden=false;
   document.body.style.overflow='hidden';
   lb.focus();
  }
 }
 function close(){
  lb.hidden=true;
  document.body.style.overflow='';
  if(lastActive&&lastActive.focus)lastActive.focus();
 }
 function go(d){if(!items.length)return;open(idx+d<0?items.length-1:idx+d>=items.length?0:idx+d)}
 grid.addEventListener('click',e=>{const f=e.target.closest('figure');if(!f)return;visible();const i=items.indexOf(f);if(i>=0)open(i)});
 grid.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){const f=e.target.closest('figure');if(!f)return;e.preventDefault();visible();const i=items.indexOf(f);if(i>=0)open(i)}});
 lb.querySelector('.lightbox-close').addEventListener('click',close);
 lb.querySelector('.lightbox-prev').addEventListener('click',()=>go(-1));
 lb.querySelector('.lightbox-next').addEventListener('click',()=>go(1));
 lb.addEventListener('click',e=>{if(e.target===lb||e.target.classList.contains('lightbox-figure'))close()});
 document.addEventListener('keydown',e=>{
  if(lb.hidden)return;
  if(e.key==='Escape')close();
  else if(e.key==='ArrowLeft')go(-1);
  else if(e.key==='ArrowRight')go(1);
  else if(e.key==='Home')open(0);
  else if(e.key==='End')open(items.length-1);
 });
 // Touch swipe support for mobile devices
 let tx=0,ty=0;
 lb.addEventListener('touchstart',e=>{tx=e.changedTouches[0].clientX;ty=e.changedTouches[0].clientY},{passive:true});
 lb.addEventListener('touchend',e=>{
  const dx=e.changedTouches[0].clientX-tx,dy=e.changedTouches[0].clientY-ty;
  if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.4)go(dx<0?1:-1);
 },{passive:true});
 // Gallery tab filtering
 document.querySelector('.gallery-tabs').addEventListener('click',e=>{
  const btn=e.target.closest('.gallery-tab');
  if(!btn)return;
  document.querySelectorAll('.gallery-tab').forEach(b=>{b.classList.remove('active');b.setAttribute('aria-selected','false')});
  btn.classList.add('active');
  btn.setAttribute('aria-selected','true');
  const f=btn.dataset.filter;
  grid.querySelectorAll('figure').forEach(fig=>{fig.hidden=f!=='all'&&fig.dataset.category!==f});
 });
})();
