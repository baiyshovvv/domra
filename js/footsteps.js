// The sound of steps while one walks through a flat (js/walk.js): soft soles on parquet, on bathroom and loggia tiles, on a rug;
// outside (js/outdoor-walk.js) on paving, decking and the rubber of the playground.
// Drawn by this file itself, no recordings. A step falls every 0.75 m of the way (longer strides when one hurries), left and
// right in turn, never twice the same. Quiet; the button [data-steps] turns it off and the browser remembers it.
const KEY='domra.steps',VARIANTS=6,LENGTH=.42,RATE=48000;
// heel and toe of one step: body [Hz, strength], knock of the floor [Hz, width, strength], how fast it dies [s], room around it
const FLOORS={
 parquet:{body:[118,.2],knock:[340,1,1.5],tap:[1250,.8,.42],die:.034,room:.1},
 tile:{body:[128,.13],knock:[560,1,1.1],tap:[1700,1,.24],die:.024,room:.18},
 paving:{body:[122,.15],knock:[480,1,1.25],tap:[1500,.9,.34],die:.028,room:.015},   // outside: no walls to answer
 deck:{body:[104,.24],knock:[270,1.1,1.6],tap:[980,.8,.3],die:.042,room:.03},
 rubber:{body:[88,.22],knock:[190,.8,1.4],tap:[560,.6,.12],die:.045,room:.01},
 rug:{body:[92,.2],knock:[210,.8,1.5],tap:[650,.6,.16],die:.045,room:.02},
};
function drawStep(rate,{body,knock,tap,die,room},seed){
 let s=seed*7919+17;const rnd=()=>(s=(s*16807)%2147483647)/2147483647*2-1,out=new Float32Array(Math.round(rate*LENGTH));
 const band=(hz,q)=>{let lo=0,bd=0;const f=2*Math.sin(Math.PI*hz/rate);return x=>{lo+=f*bd;const hi=x-lo-bd/q;bd+=f*hi;return bd}};   // state-variable filter
 const vary=k=>1+k*rnd(),toe=.075+.02*rnd();
 for(const [at,k] of [[.004,1],[toe,.42*vary(.3)]]){
  const a=band(knock[0]*vary(.14),knock[1]),b=band(tap[0]*vary(.18),tap[1]),hz=body[0]*vary(.1),from=Math.round(at*rate);
  for(let i=from;i<out.length;i++){
   const t=(i-from)/rate,rise=1-Math.exp(-t/.0016),x=rnd();
   out[i]+=k*rise*(body[1]*Math.sin(2*Math.PI*hz*t*(1-.9*Math.min(t,.15)))*Math.exp(-t/(die*.9))+a(x)*knock[2]*Math.exp(-t/die)+b(x)*tap[2]*Math.exp(-t/(die*.35)));
  }
 }
 // The room answers: a few early reflections from the walls, each duller than the last.
 const dry=out.slice();let dull=0;
 for(const [ms,g] of [[11,1],[19,.8],[31,.62],[47,.46],[71,.3],[103,.18]]){const d=Math.round(ms/1000*rate);dull=0;for(let i=d;i<out.length;i++){dull+=(dry[i-d]-dull)*.35;out[i]+=dull*room*g*3}}
 const tail=Math.round(rate*.06);for(let i=0;i<tail;i++)out[out.length-1-i]*=i/tail;
 return out;
}

const drawings=new Map(),drawing=(name,i)=>{const key=name+i;if(!drawings.has(key))drawings.set(key,drawStep(RATE,FLOORS[name],Object.keys(FLOORS).indexOf(name)*20+i+1));return drawings.get(key)};

export function createFootsteps(){
 let ctx=null,sounds=null,gain=null,on=true,left=false,way=0,still=0,last=-1;
 try{on=localStorage.getItem(KEY)!=='off'}catch{}
 const show=()=>document.querySelectorAll('[data-steps]').forEach(b=>{b.setAttribute('aria-pressed',on);b.title=b.ariaLabel=on?'Выключить звук шагов':'Включить звук шагов'});
 /** Browsers let sound start only from a touch, a click or a key. */
 function wake(){
  if(!on)return;
  if(!ctx){
   const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
   ctx=new Audio();gain=ctx.createGain();gain.gain.value=.34;gain.connect(ctx.destination);
   sounds=Object.fromEntries(Object.keys(FLOORS).map(name=>[name,Array.from({length:VARIANTS},(_,i)=>{const d=drawing(name,i),b=ctx.createBuffer(1,d.length,RATE);b.copyToChannel(d,0);return b})]));
  }
  if(ctx.state!=='running')ctx.resume().catch(()=>{});
 }
 /** Draws the sounds ahead, a few at a time: all at once on entering stopped the page for 0.1 s. */
 async function prime(){if(on&&!ctx)for(const name in FLOORS)for(let i=0;i<VARIANTS;i++){drawing(name,i);if(i%2)await new Promise(r=>setTimeout(r,8))}}
 function play(floor,strength){
  if(!on||ctx?.state!=='running')return;
  let i;do i=Math.random()*VARIANTS|0;while(i===last);last=i;left=!left;
  const src=ctx.createBufferSource(),g=ctx.createGain();src.buffer=(sounds[floor]||sounds.parquet)[i];src.playbackRate.value=.95+Math.random()*.1;g.gain.value=strength*(.85+Math.random()*.3);
  const pan=ctx.createStereoPanner?.();src.connect(g);if(pan){pan.pan.value=left?-.13:.13;g.connect(pan);pan.connect(gain)}else g.connect(gain);src.start();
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
