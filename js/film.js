// «Смотреть ролик»: the film about the complex in a window over the page. Nothing of it is loaded before the button is pressed.
// While it is open the 3D scene stands still (`body.film-on`, js/main.js), so the film gets the whole graphics card.
(function(){
 const box=document.getElementById('film'),video=document.getElementById('film-video'),note=box.querySelector('.film-note');
 const touch=document.documentElement.classList.contains('is-touch');
 // 4K for the sharp screens of computers whose browser plays HEVC, 1440p for other sharp screens, 1080p for the rest.
 const V='?v=4',PIECE=4,PIECES=21,LONG=81.533,TYPE='video/mp4; codecs="hvc1.1.6.L156.B0, mp4a.40.2"';
 let run=0;   // a new number stops whatever the film before was loading
 const load=size=>{run++;video.src=`assets/film/domra-${size}.mp4${V}`};
 const best=()=>{const dots=Math.max(innerWidth,innerHeight)*devicePixelRatio;return dots<=1920?1080:!touch&&dots>2560&&window.MediaSource?.isTypeSupported(TYPE)?2160:1440};
 /** The 4K film comes in pieces of 4 s (assets/film/4k), some 20 s ahead. A connection too slow for it goes on in 1440p. */
 function stream(){
  const mine=++run,media=new MediaSource(),url=URL.createObjectURL(media);let buffer,busy=false,slow=0;
  const lighter=()=>{if(mine!==run)return;const t=video.currentTime;load(1440);video.currentTime=t;video.play().catch(()=>{})};
  const get=async(name,wait)=>{const r=await fetch(`assets/film/4k/${name}${V}`,{signal:wait?AbortSignal.timeout?.(wait):undefined});if(!r.ok)throw Error(name);return r.arrayBuffer()};
  const add=data=>new Promise((ok,no)=>{buffer.onupdateend=ok;buffer.onerror=no;buffer.appendBuffer(data)});
  const has=n=>{const from=n*PIECE+.3,to=Math.min(LONG,(n+1)*PIECE)-.3;for(let i=0;i<buffer.buffered.length;i++)if(buffer.buffered.start(i)<=from&&buffer.buffered.end(i)>=to)return true;return false};
  async function fill(){
   if(busy||mine!==run||media.readyState==='closed')return;busy=true;
   try{
    for(;;){
     const at=Math.min(PIECES-1,Math.floor(video.currentTime/PIECE));let n=at;while(n<PIECES&&n<at+6&&has(n))n++;
     if(n===PIECES&&media.readyState==='open')media.endOfStream();
     if(n===PIECES||n===at+6)break;
     const asked=performance.now(),data=await get(String(n+1).padStart(2,'0')+'.m4s',n===at?3000:0);if(mine!==run)return;   // the piece on the screen may not take longer
     slow=performance.now()-asked>PIECE*800?slow+1:0;if(slow&&!has(at+2))return lighter();
     try{await add(data)}catch(e){   // the browser keeps only so much: what has been seen goes first
      if(e.name!=='QuotaExceededError')throw e;const seen=video.currentTime-PIECE;if(seen<=0)break;
      await new Promise(ok=>{buffer.onupdateend=ok;buffer.remove(0,seen)});await add(data)}
     if(mine!==run)return;over();
    }
   }catch{lighter()}finally{busy=false}
  }
  media.addEventListener('sourceopen',async()=>{
   URL.revokeObjectURL(url);if(mine!==run)return;
   try{buffer=media.addSourceBuffer(TYPE);media.duration=LONG;await add(await get('00.mp4'));fill()}catch{lighter()}
  },{once:true});
  // Between two pieces loaded out of turn there may be a gap of a few hundredths of a second: step over it.
  const over=()=>{if(!buffer||mine!==run||video.seeking&&video.readyState>1)return;const t=video.currentTime,b=video.buffered;let next=1/0;
   for(let i=0;i<b.length;i++){if(b.start(i)<=t&&b.end(i)>t+.05)return;if(b.start(i)>=t-.001)next=Math.min(next,b.start(i))}if(next<t+.5)video.currentTime=next+.02};
  video.ontimeupdate=video.onseeking=()=>{if(buffer)fill()};video.onwaiting=over;video.src=url;
 }
 function open(){
  note.hidden=true;video.poster='assets/film/poster.jpg?v=4';
  const size=best();if(size===2160)stream();else load(size);
  document.body.classList.add('film-on');box.showModal();
  video.play().catch(()=>{});   // refused by the browser: its own play button is there
  if(touch)video.requestFullscreen?.().catch(()=>{});   // Android; the iPhone goes full screen by itself (no `playsinline`)
 }
 const close=()=>{if(box.open)box.close()};
 box.addEventListener('close',()=>{run++;video.pause();video.removeAttribute('src');video.load();document.body.classList.remove('film-on');if(touch)document.activeElement?.blur()});
 box.addEventListener('click',e=>{if(e.target===box)close()});
 box.addEventListener('keydown',e=>e.stopPropagation());   // Esc, P and the arrows belong to the film, not to the scene
 box.querySelector('.film-close').addEventListener('click',close);
 video.addEventListener('error',()=>{if(!video.hasAttribute('src'))return;if(video.src.startsWith('blob:')){load(1440);video.play().catch(()=>{})}else note.hidden=false});
 video.addEventListener('ended',()=>{if(document.fullscreenElement)document.exitFullscreen();else video.webkitExitFullscreen?.();close()});
 document.getElementById('film-start').addEventListener('click',open);
})();
