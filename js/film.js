// «Смотреть ролик»: the film about the complex in a window over the page. Nothing of it is loaded before the button is pressed.
// While it is open the 3D scene stands still (`body.film-on`, js/main.js), so the film gets the whole graphics card.
(function(){
 const box=document.getElementById('film'),video=document.getElementById('film-video'),note=box.querySelector('.film-note');
 const touch=document.documentElement.classList.contains('is-touch');
 function open(){
  note.hidden=true;video.poster='assets/film/poster.jpg?v=2';
  video.src=`assets/film/domra-${!touch&&innerWidth*devicePixelRatio>1920?1440:1080}.mp4?v=2`;
  document.body.classList.add('film-on');box.showModal();
  video.play().catch(()=>{});   // refused by the browser: its own play button is there
  if(touch)video.requestFullscreen?.().catch(()=>{});   // Android; the iPhone goes full screen by itself (no `playsinline`)
 }
 const close=()=>{if(box.open)box.close()};
 box.addEventListener('close',()=>{video.pause();video.removeAttribute('src');video.load();document.body.classList.remove('film-on');if(touch)document.activeElement?.blur()});
 box.addEventListener('click',e=>{if(e.target===box)close()});
 box.addEventListener('keydown',e=>e.stopPropagation());   // Esc, P and the arrows belong to the film, not to the scene
 box.querySelector('.film-close').addEventListener('click',close);
 video.addEventListener('error',()=>{if(video.hasAttribute('src'))note.hidden=false});
 video.addEventListener('ended',()=>{if(document.fullscreenElement)document.exitFullscreen();else video.webkitExitFullscreen?.();close()});
 document.getElementById('film-start').addEventListener('click',open);
})();
