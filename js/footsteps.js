// The sound of steps while one walks: a man in leather shoes (owner, 2026-12-30). A step is a hard heel, the softer sole a moment
// later and the faint rub of the leather between them. Each floor rings in its own way: parquet answers with a warm hollow knock,
// tiles sharply, decking like boards over joists, paving short and dry, rubber and a rug hardly at all. The space answers too:
// a furnished room in a flat, a bright bathroom, and outside only a faint echo from the façade.
// Drawn by this file itself, no recordings. A step falls every 0.75 m of the way (longer strides when one hurries), left and
// right in turn, never twice the same. Quiet; the button [data-steps] turns it off and the browser remembers it.
const KEY='domra.steps',VARIANTS=6,LENGTH=.42,RATE=48000;
// modes: how the floor rings under the heel [Hz, how fast it dies s, strength]; hit — how long the heel presses, ms (short is hard);
// click — the leather itself; grit — rub and sand under the sole; toe — the sole after the heel; level; space — what answers.
const FLOORS={
 parquet:{modes:[[92,.040,.9],[168,.046,1.25],[247,.040,1.2],[392,.030,1.1],[575,.022,.95],[860,.015,.8],[1290,.010,.62],[2050,.006,.5],[3300,.0035,.4]],hit:.75,click:.16,grit:.012,toe:.42,level:.80,space:'room'},
 tile:{modes:[[118,.020,.7],[285,.018,.8],[640,.016,.9],[1180,.013,1.05],[1870,.010,1],[2700,.007,.8],[4100,.0045,.6]],hit:.42,click:.24,grit:.014,toe:.38,level:.62,space:'bath'},
 rug:{modes:[[78,.034,1.2],[140,.028,1],[260,.018,.5],[480,.010,.2]],hit:4.2,click:.012,grit:.020,toe:.5,level:.42,space:'room'},
 deck:{modes:[[84,.052,1.1],[134,.060,1.5],[205,.050,1.35],[318,.036,1.1],[490,.024,.8],[770,.015,.55],[1250,.009,.4],[2200,.005,.3]],hit:.95,click:.12,grit:.022,toe:.46,level:.84,space:'open'},
 paving:{modes:[[105,.018,.9],[215,.016,1],[430,.013,1],[830,.010,.95],[1500,.007,.8],[2500,.0045,.62],[3900,.003,.45]],hit:.6,click:.2,grit:.050,toe:.4,level:.66,space:'open'},
 rubber:{modes:[[72,.030,1.3],[128,.024,1],[230,.016,.5],[420,.010,.2]],hit:5,click:.008,grit:.016,toe:.5,level:.40,space:'open'},
};
function drawStep(rate,{modes,hit,click,grit,toe,level},seed){
 let s=seed*7919+17;const rnd=()=>(s=(s*16807)%2147483647)/2147483647*2-1,vary=k=>1+k*rnd();
 for(let i=0;i<5;i++)rnd();
 const n=Math.round(rate*LENGTH),force=new Float32Array(n),out=new Float32Array(n),wide=vary(.05);
 const press=(at,k,ms)=>{const from=Math.round(at*rate),m=Math.max(4,Math.round(ms/1000*rate));for(let i=0;i<m;i++)force[from+i]+=k*Math.sin(Math.PI*(i+.5)/m)*Math.PI/2/m};
 const fall=.112+.022*rnd();                     // from the heel to the sole
 press(.003,1,hit);press(.003+hit/1000*1.6+.0035*vary(.4),.24,hit*1.3);   // the heel comes down on its back edge, then flat
 press(fall,toe*vary(.2),hit*2.1);press(fall+.011*vary(.3),toe*.5*vary(.3),hit*2.6);press(fall+.024*vary(.3),toe*.22,hit*3);
 for(const [hz,dies,k] of modes){                // each way the floor rings: a resonance struck by the shoe
  const w=2*Math.PI*hz*wide*vary(.03)/rate,r=Math.exp(-1/(dies*vary(.12)*rate)),a=2*r*Math.cos(w),b=-r*r,g=k*Math.pow(hz/400,.55)*vary(.18)*Math.sin(w);let y1=0,y2=0;
  for(let i=0;i<n;i++){const y=a*y1+b*y2+force[i]*g;y2=y1;y1=y;out[i]+=y}
 }
 let top=0;for(const x of out)top=Math.max(top,Math.abs(x));
 let low=0,lower=0;
 for(let i=0;i<n;i++){
  const t=i/rate,x=rnd();low+=(x-low)*.55;lower+=(x-lower)*.16;const hiss=low-lower,h=t-.003,q=t-fall;   // leather: noise between 1.5 and 6 kHz
  let e=h>0?click*Math.exp(-h/.0022):0;if(q>0)e+=click*toe*.5*Math.exp(-q/.004);
  if(h>.02&&t<fall+.07)e+=grit*Math.sin(Math.PI*(h-.02)/(fall+.047))**2*(.6+.4*Math.sin(t*410+seed));
  out[i]=(out[i]/top+hiss*e*2.2)*level;
 }
 const tail=Math.round(rate*.05);for(let i=0;i<tail;i++)out[n-1-i]*=i/tail;
 return out;
}
// What the space sends back [seconds it lasts, brightness, share, first echoes [ms, strength]].
const SPACES={room:[.34,.30,.30,[[7,.8],[12,.7],[19,.5],[27,.35]]],bath:[.46,.62,.42,[[4,1],[7,.8],[11,.7],[17,.5]]],open:[.16,.14,.085,[[38,1],[61,.5]]]};
function answer(ctx,[last,bright,,echoes]){
 const rate=ctx.sampleRate,n=Math.round(rate*(last+.03)),b=ctx.createBuffer(2,n,rate);
 for(let c=0;c<2;c++){
  const d=b.getChannelData(c);let s=c?9001:1234,dull=0;const rnd=()=>(s=(s*16807)%2147483647)/2147483647*2-1;
  for(let i=0;i<n;i++){const t=i/rate;dull+=(rnd()-dull)*(.05+bright*Math.exp(-t*7/last));d[i]=dull*.5*Math.min(1,t/.012)*Math.exp(-6.9*t/last)}
  for(const [ms,k] of echoes){const at=Math.round((ms+c*1.3)/1000*rate);for(let i=0;i<14;i++)d[at+i]+=k*bright*Math.exp(-i*bright)}
 }
 return b;
}

const drawings=new Map(),drawing=(name,i)=>{const key=name+i;if(!drawings.has(key))drawings.set(key,drawStep(RATE,FLOORS[name],Object.keys(FLOORS).indexOf(name)*20+i+1));return drawings.get(key)};

export function createFootsteps(){
 let ctx=null,sounds=null,gain=null,spaces=null,on=true,left=false,way=0,still=0,last=-1;
 try{on=localStorage.getItem(KEY)!=='off'}catch{}
 const show=()=>document.querySelectorAll('[data-steps]').forEach(b=>{b.setAttribute('aria-pressed',on);b.title=b.ariaLabel=on?'Выключить звук шагов':'Включить звук шагов'});
 /** Browsers let sound start only from a touch, a click or a key. */
 function wake(){
  if(!on)return;
  if(!ctx){
   const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
   ctx=new Audio();gain=ctx.createGain();gain.gain.value=.34;gain.connect(ctx.destination);
   spaces={};sounds={};fill();
  }
  if(ctx.state!=='running')ctx.resume().catch(()=>{});
 }
 /** The sound may start only within the click; the rooms and the steps follow in small pieces. */
 async function fill(){
  const pause=()=>new Promise(r=>setTimeout(r,4));await pause();
  for(const [name,space] of Object.entries(SPACES)){const c=ctx.createConvolver(),wet=ctx.createGain();c.buffer=answer(ctx,space);wet.gain.value=space[2]*2.4;c.connect(wet);wet.connect(gain);spaces[name]=c;await pause()}
  for(const name in FLOORS)for(let i=0;i<VARIANTS;i++){const d=drawing(name,i),b=ctx.createBuffer(1,d.length,RATE);b.copyToChannel(d,0);(sounds[name]??=[]).push(b);if(i%2)await pause()}
 }
 /** Draws the sounds ahead, a few at a time: all at once on entering stopped the page for 0.1 s. */
 async function prime(){if(on&&!ctx)for(const name in FLOORS)for(let i=0;i<VARIANTS;i++){drawing(name,i);if(i%2)await new Promise(r=>setTimeout(r,8))}}
 function play(floor,strength){
  if(!on||ctx?.state!=='running')return;
  const space=spaces[(FLOORS[floor]||FLOORS.parquet).space],made=sounds[floor]?.length===VARIANTS?sounds[floor]:sounds.parquet;if(!space||made?.length!==VARIANTS)return;
  let i;do i=Math.random()*VARIANTS|0;while(i===last);last=i;left=!left;
  const src=ctx.createBufferSource(),g=ctx.createGain();src.buffer=made[i];src.playbackRate.value=.97+Math.random()*.06;g.gain.value=strength*(.85+Math.random()*.3);
  const pan=ctx.createStereoPanner?.();src.connect(g);g.connect(space);if(pan){pan.pan.value=left?-.13:.13;g.connect(pan);pan.connect(gain)}else g.connect(gain);src.start();
 }
 document.addEventListener('click',e=>{if(!e.target.closest?.('[data-steps]'))return;on=!on;try{localStorage.setItem(KEY,on?'on':'off')}catch{}if(on)wake();else ctx?.suspend();show()});
 return {wake,prime,show,
  /** Metres walked since the last frame, ms, and what is underfoot (asked only when a foot comes down). */
  walked(d,dt,floor){
   if(d>1e-4&&d<.6){
    if(!way&&still>250)way=.4;   // the first step comes soon after setting off
    still=0;way+=d;const pace=d/Math.max(dt,1)*1000,stride=.5+.16*Math.min(pace,3);
    if(way>=stride){way=1e-6;play(floor(),Math.min(1.15,.7+.16*pace))}
   }else if((still+=dt)>140&&way){if(way>.3)play(floor(),.5);way=0}   // the other foot beside the first
  },
  /** Out of the flat. */
  rest(){way=0;still=1e3;ctx?.suspend()},
  get on(){return on},get state(){return ctx?.state??'none'}};
}
