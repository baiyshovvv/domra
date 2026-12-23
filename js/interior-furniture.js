// Furniture kits for js/interior.js: item builders, their materials and an optional folder of ready models.
// Owned by Codex (docs/TASKS-interior-furniture.md). A layout picks its kit by `kit` in data/interiors/<id>.json;
// without it the kit is 'classic', which every furnished apartment except the reference A-06-3kA keeps unchanged.
// Contract: kits[name] = {materials(): {key: THREE.Material}, builders: {type(w,h,d) -> [[BufferGeometry, key], ...]},
//   models?: "assets/interiors/<folder>/"}. Sizes in metres, origin at the footprint centre on the floor, front toward +Z.
// Builder output is merged per material key by js/interior.js, so a kit should keep to a few keys.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// Light beige palette, natural oak and travertine (the owner's brief); colours in sRGB.
function makeMaterials(){
 const m=(color,rough=.8,metal=0,extra={})=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal,...extra});
 return {
  fabric:m('#d9cfc1',.95),fabric2:m('#c7b9a6',.95),linen:m('#f2eee7',.9),cushion:m('#b9a58c',.95),
  oak:m('#ffffff',.55,0,{map:grain('#d2b48f','#b8956c')}),oakDark:m('#7a5a40',.6),cabinet:m('#e3dbcf',.5),
  stone:m('#e6dccb',.45),marble:m('#efe9df',.25),brass:m('#b99760',.32,1),black:m('#2a2826',.5,.4),
  screen:m('#0d0f12',.12,.3),rug:m('#e6ddcf',1),rugEdge:m('#b8a68e',1),leaf:m('#5d7546',.75),pot:m('#cfc2b1',.85),
  ceramic:m('#f6f4f0',.25),mirror:m('#dfe5ea',.04,1),
  shade:m('#f3e9d6',.9,0,{emissive:new THREE.Color('#ffc98a'),emissiveIntensity:0}),
 };
}
// Oak: soft lengthwise grain drawn once on a small canvas (no texture files to load).
function grain(base,dark){
 const c=document.createElement('canvas');c.width=64;c.height=256;const g=c.getContext('2d');g.fillStyle=base;g.fillRect(0,0,64,256);
 for(let i=0;i<70;i++){g.strokeStyle=dark;g.globalAlpha=.06+Math.random()*.12;g.lineWidth=.5+Math.random()*1.5;const x=Math.random()*64;
  g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+Math.random()*6-3,80,x+Math.random()*6-3,170,x+Math.random()*4-2,256);g.stroke()}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}

// ── Item builders: (w, h, d) metres, origin at the footprint centre on the floor, front toward +Z.
// Each returns [[geometry, materialKey], ...].
export let premiumLite=false;
export const rb=(w,h,d,x,y,z,r=.02)=>{const g=new RoundedBoxGeometry(w,h,d,premiumLite?1:2,Math.min(r,w/2-.001,h/2-.001,d/2-.001));g.translate(x,y+h/2,z);return g};
export const cyl=(r0,r1,h,x,y,z,n=20)=>{const g=new THREE.CylinderGeometry(r0,r1,h,premiumLite?Math.max(6,Math.ceil(n/2)):n);g.translate(x,y+h/2,z);return g};
export const legs=(w,d,h,inset,r,mat)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[cyl(r,r,h,a*(w/2-inset),0,b*(d/2-inset),10),mat]);
const B={
 sofa(w,h,d){const arm=.16,seatH=.42,back=.2;return [
  [rb(w,.12,d-.04,0,.04,0,.01),'oakDark'],...legs(w,d-.04,.05,.08,.02,'black').map(([g,m])=>[g,m]),
  [rb(w,seatH-.16,d,0,.16,0,.04),'fabric'],
  ...[0,1,2].map(i=>{const cw=(w-2*arm)/3;return [rb(cw-.015,.16,d-back-.04,-w/2+arm+cw*(i+.5),seatH,back/2-.01,.06),'fabric']}),
  ...[0,1,2].map(i=>{const cw=(w-2*arm)/3;return [rb(cw-.02,h-seatH-.02,.2,-w/2+arm+cw*(i+.5),seatH,-d/2+back/2+.05,.07),'fabric2']}),
  [rb(w,h-.16,back,0,.16,-d/2+back/2,.05),'fabric'],[rb(arm,h-.22,d,-w/2+arm/2,.16,0,.05),'fabric'],[rb(arm,h-.22,d,w/2-arm/2,.16,0,.05),'fabric'],
  [rb(.42,.36,.14,-w/2+arm+.3,seatH+.08,-d/2+back+.12,.07),'cushion'],[rb(.42,.36,.14,w/2-arm-.3,seatH+.08,-d/2+back+.12,.07),'cushion']]},
 armchair(w,h,d){const seatH=.4;return [...legs(w,d,.12,.06,.018,'oak'),[rb(w,seatH-.12,d,0,.12,0,.05),'fabric2'],
  [rb(w-.24,.12,d-.2,0,seatH,.06,.05),'fabric2'],[rb(w,h-.12,.18,0,.12,-d/2+.09,.08),'fabric2'],
  [rb(.12,h*.72-.12,d,-w/2+.06,.12,0,.05),'fabric2'],[rb(.12,h*.72-.12,d,w/2-.06,.12,0,.05),'fabric2']]},
 coffee_table(w,h,d){return [[rb(w,.05,d,0,h-.05,0,.02),'marble'],[rb(w*.55,h-.05,d*.5,0,0,0,.02),'oak']]},
 side_table(w,h,d){return [[cyl(w/2,w/2,.03,0,h-.03,0,28),'marble'],[cyl(.02,.02,h-.03,0,.02,0),'brass'],[cyl(w*.3,w*.3,.02,0,0,0,24),'brass']]},
 tv_unit(w,h,d){return [[rb(w,h-.1,d,0,.1,0,.01),'oak'],...legs(w,d,.1,.1,.015,'black'),
  ...[1,2,3].map(i=>[rb(.006,h-.14,.004,-w/2+w*i/4,.12,d/2,.001),'oakDark'])]},
 tv(w,h,d){return [[rb(w,h,d*.5,0,0,0,.005),'black'],[rb(w-.02,h-.02,.004,0,.01,d*.25,.001),'screen']]},
 rug(w,h,d){return [[rb(w,.008,d,0,0,0,.004),'rugEdge'],[rb(w-.12,.01,d-.12,0,0,0,.004),'rug']]},
 floor_lamp(w,h,d){return [[cyl(w*.4,w*.42,.03,0,0,0,24),'brass'],[cyl(.012,.012,h-.32,0,.03,0),'brass'],[cyl(w*.45,w/2,.32,0,h-.32,0,28),'shade']]},
 table_lamp(w,h,d){return [[cyl(w*.28,w*.33,h*.5,0,0,0,20),'ceramic'],[cyl(.008,.008,h*.12,0,h*.5,0),'brass'],[cyl(w*.42,w/2,h*.38,0,h*.62,0,24),'shade']]},
 pendant(w,h,d){return [[cyl(.004,.004,h*.6,0,-h*.6,0,6),'black'],[cyl(w*.2,w/2,h*.4,0,-h,0,28),'shade']]},
 plant_large(w,h,d){return plant(w,h,.38)},plant_small(w,h,d){return plant(w,h,.4)},
 dining_table(w,h,d){return [[rb(w,.045,d,0,h-.045,0,.012),'oak'],[rb(.08,h-.045,d*.7,-w/2+.25,0,0,.01),'oak'],[rb(.08,h-.045,d*.7,w/2-.25,0,0,.01),'oak'],
  [rb(w-.5,.06,.06,0,.12,0,.01),'oak']]},
 dining_chair(w,h,d){return [...legs(w,d,.45,.04,.016,'oak'),[rb(w,.06,d,0,.42,0,.03),'fabric2'],[rb(w-.04,h-.48,.05,0,.48,-d/2+.04,.03),'fabric2'],
  [rb(.03,.42,.03,-w/2+.04,.45,-d/2+.04,.01),'oak'],[rb(.03,.42,.03,w/2-.04,.45,-d/2+.04,.01),'oak']]},
 desk_chair(w,h,d){return B.dining_chair(w,h,d)},
 kitchen_base(w,h,d){return kitchen(w,h,d)},
 kitchen_sink(w,h,d){return [...kitchen(w,h,d),[rb(w*.62,.02,d*.6,0,h-.03,.02,.01),'black'],[cyl(.012,.012,.28,0,h,-d/2+.08),'brass'],[rb(.03,.03,.16,0,h+.26,-d/2+.14,.01),'brass']]},
 kitchen_hob(w,h,d){return [...kitchen(w,h,d,true),[rb(w*.86,.006,d*.8,0,h,0,.003),'screen'],[rb(w-.06,.48,.01,0,.32,d/2,.004),'screen'],[rb(w-.16,.02,.02,0,.76,d/2+.01,.008),'brass']]},
 kitchen_tall(w,h,d){return [[rb(w,h-.1,d,0,.1,0,.006),'cabinet'],[rb(w,.1,d-.06,0,0,-.03,.004),'oakDark'],[rb(w-.01,.004,.006,0,h*.55,d/2,.001),'oakDark'],
  [rb(.02,.4,.02,w/2-.06,h*.55-.45,d/2+.01,.008),'brass'],[rb(.02,.4,.02,w/2-.06,h*.55+.08,d/2+.01,.008),'brass']]},
 kitchen_wall(w,h,d){return [[rb(w,h,d,0,0,0,.006),'oak'],[rb(w-.01,.004,.004,0,.002,d/2,.001),'oakDark']]},
 bed_double(w,h,d){return [[rb(w,.28,d-.06,0,.06,.03,.02),'oak'],...legs(w,d-.06,.06,.1,.02,'black'),
  [rb(w-.06,.22,d-.16,0,.3,.06,.06),'linen'],[rb(w+.02,.1,d*.62,0,.44,d*.19,.05),'fabric'],[rb(w+.04,.03,.36,0,.5,d/2-.32,.015),'cushion'],
  [rb(.62,.15,.4,-w/4,.52,-d/2+.36,.07),'linen'],[rb(.62,.15,.4,w/4,.52,-d/2+.36,.07),'linen'],
  [rb(.5,.28,.12,-w/4+.05,.52,-d/2+.6,.06),'cushion'],[rb(w+.12,h,.1,0,0,-d/2+.05,.04),'fabric2']]},
 nightstand(w,h,d){return [[rb(w,h-.1,d,0,.1,0,.012),'oak'],...legs(w,d,.1,.04,.012,'black'),[rb(w-.02,.004,.004,0,h*.6,d/2,.001),'oakDark'],[rb(.12,.015,.015,0,h*.75,d/2+.008,.006),'brass']]},
 wardrobe(w,h,d){return [[rb(w,h-.06,d,0,.06,0,.006),'oak'],[rb(w,.06,d-.05,0,0,-.025,.003),'oakDark'],[rb(.004,h-.1,.004,0,.08,d/2,.001),'oakDark'],
  [rb(.015,.5,.02,-.03,h*.45,d/2+.01,.006),'brass'],[rb(.015,.5,.02,.03,h*.45,d/2+.01,.006),'brass']]},
 desk(w,h,d){return [[rb(w,.035,d,0,h-.035,0,.01),'oak'],[rb(.04,h-.035,d-.04,-w/2+.04,0,0,.008),'black'],[rb(.04,h-.035,d-.04,w/2-.04,0,0,.008),'black'],[rb(.4,.12,d-.1,w/2-.3,h-.16,0,.01),'oak']]},
 bench(w,h,d){return [...legs(w,d,h-.12,.06,.02,'oak'),[rb(w,.12,d,0,h-.12,0,.04),'fabric2']]},
 console(w,h,d){return [[rb(w,.04,d,0,h-.04,0,.01),'oak'],[rb(w-.06,.03,d-.06,0,.18,0,.008),'oak'],...legs(w,d,h-.04,.04,.014,'black'),
  [cyl(.07,.09,.16,-w/2+.25,h,0,16),'ceramic'],[rb(.32,.04,.22,w/2-.3,h,0,.01),'oakDark']]},
 mirror(w,h,d){return [[rb(w,h,d,0,0,0,.01),'brass'],[rb(w-.04,h-.04,.004,0,.02,d/2,.001),'mirror']]},
 vanity(w,h,d){return [[rb(w,h-.12,d,0,.12,0,.008),'oak'],[rb(w-.01,.004,.004,0,h*.55,d/2,.001),'oakDark'],[rb(.2,.015,.015,0,h*.7,d/2+.008,.006),'brass']]},
 towel_rail(w,h,d){return [[rb(.02,h,.02,-w/2+.01,0,0,.008),'brass'],[rb(.02,h,.02,w/2-.01,0,0,.008),'brass'],...[.2,.45,.7].map(y=>[rb(w,.018,.018,0,h*y,0,.008),'brass']),
  [rb(w-.06,h*.5,.04,0,h*.3,.02,.015),'linen']]},
 lounge_chair(w,h,d){return [...legs(w,d,.3,.05,.02,'oak'),[rb(w,.1,d,0,.3,0,.04),'cushion'],[rb(w,.4,.1,0,.36,-d/2+.08,.05),'cushion'],
  [rb(.05,.3,d,-w/2+.03,.3,0,.02),'oak'],[rb(.05,.3,d,w/2-.03,.3,0,.02),'oak']]},
 bistro_table(w,h,d){return [[cyl(w/2,w/2,.03,0,h-.03,0,28),'stone'],[cyl(.02,.02,h-.03,0,.02,0),'black'],[cyl(w*.3,w*.3,.02,0,0,0,24),'black']]},
};
function kitchen(w,h,d,oven){   // base module: plinth, carcass, stone worktop, one door split and a thin brass handle
 return [[rb(w,.1,d-.06,0,0,-.03,.004),'oakDark'],[rb(w-.004,h-.14,d-.03,0,.1,-.015,.006),'cabinet'],[rb(w,.04,d,0,h-.04,0,.004),'stone'],
  ...(oven?[]:[[rb(.004,h-.18,.004,0,.12,d/2-.014,.001),'oakDark'],[rb(w-.12,.012,.016,0,h-.1,d/2-.01,.005),'brass']])];
}
function plant(w,h,potShare){
 const ph=h*potShare*.6,out=[[cyl(w*.36,w*.28,ph,0,0,0,20),'pot']];const rnd=mulberry(Math.round(w*1000+h*100));
 for(let i=0;i<9;i++){const a=rnd()*Math.PI*2,r=rnd()*w*.28,y=ph+(h-ph)*(.25+rnd()*.6),s=w*(.22+rnd()*.2);
  const g=new THREE.IcosahedronGeometry(s,1);g.scale(1,.8+rnd()*.5,1);g.translate(Math.cos(a)*r,y,Math.sin(a)*r);out.push([g,'leaf'])}
 out.push([cyl(.01,.012,(h-ph)*.7,0,ph,0,6),'oakDark']);return out;
}
export function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

export const kits={
 classic:{materials:makeMaterials,builders:B,models:'assets/interiors/models/'},
};

// ── Antigravity: Premium Interior Furniture Kit ──────────────────────────────────────────
// Modern warm luxury minimalism (Japandi / Italian modern) with procedural PBR materials,
// procedural canvas textures, and low-draw-call merged geometries.

function premiumOakTexture(){
 const c=document.createElement('canvas');c.width=128;c.height=256;const g=c.getContext('2d'),rnd=mulberry(42);
 g.fillStyle='#e4d8c7';g.fillRect(0,0,128,256);
 for(let i=0;i<85;i++){
  g.strokeStyle='#baa892';g.globalAlpha=.04+rnd()*.09;g.lineWidth=.5+rnd()*1.8;const x=rnd()*128;
  g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+rnd()*6-3,80,x+rnd()*6-3,170,x+rnd()*4-2,256);g.stroke();
 }
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}

function premiumTravertineTexture(){
 const c=document.createElement('canvas');c.width=256;c.height=256;const g=c.getContext('2d'),rnd=mulberry(19);
 g.fillStyle='#ece4d7';g.fillRect(0,0,256,256);
 for(let r=0;r<32;r++){
  const y=r*8+rnd()*3,h=2+rnd()*5;
  g.fillStyle=rnd()<.5?'rgba(223,214,198,0.25)':'rgba(206,194,175,0.18)';
  g.fillRect(0,y,256,h);
 }
 for(let i=0;i<100;i++){
  const x=rnd()*256,y=rnd()*256,len=12+rnd()*45;
  g.strokeStyle='rgba(195,180,160,0.15)';g.lineWidth=.8+rnd()*1.4;
  g.beginPath();g.moveTo(x,y);g.lineTo(x+len,y+rnd()*2-1);g.stroke();
 }
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}

function premiumMarbleTexture(){
 const c=document.createElement('canvas');c.width=256;c.height=256;const g=c.getContext('2d'),rnd=mulberry(77);
 g.fillStyle='#f8f6f1';g.fillRect(0,0,256,256);
 for(let v=0;v<4;v++){
  let x=rnd()*256,y=0;
  g.strokeStyle='rgba(215,205,190,0.20)';g.lineWidth=1.5+rnd()*2.5;
  g.beginPath();g.moveTo(x,y);
  while(y<256){
   const nx=x+(rnd()*30-15),ny=y+(15+rnd()*25);
   g.quadraticCurveTo(x+(rnd()*14-7),y+(rnd()*14),nx,ny);
   x=nx;y=ny;
  }
  g.stroke();
 }
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}

function premiumBoucleTexture(){
 const c=document.createElement('canvas');c.width=128;c.height=128;const g=c.getContext('2d'),rnd=mulberry(53);
 g.fillStyle='#ede6dc';g.fillRect(0,0,128,128);
 for(let i=0;i<110;i++){
  const x=rnd()*128,y=rnd()*128,r=1+rnd()*2;
  g.fillStyle='rgba(216,206,192,0.26)';
  g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
 }
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,3);return t;
}

function premiumRugTexture(){
 const c=document.createElement('canvas');c.width=128;c.height=128;const g=c.getContext('2d'),rnd=mulberry(88);
 g.fillStyle='#e7dfd3';g.fillRect(0,0,128,128);
 for(let y=0;y<128;y+=4){
  g.fillStyle='rgba(208,197,181,0.32)';g.fillRect(0,y,128,1.5);
  for(let x=0;x<128;x+=6){
   if(rnd()<.6){g.fillStyle='rgba(245,240,233,0.28)';g.fillRect(x+rnd(),y,3,2.5)}
  }
 }
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(4,4);return t;
}

let premMatsCache=null;
function premiumMaterials(){
 if(premMatsCache)return premMatsCache;
 const m=(color,rough=.8,metal=0,extra={})=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal,...extra});
 premMatsCache={
  fabric:m('#ede6dc',.96,0,{map:premiumBoucleTexture()}),
  fabric2:m('#d2c4b4',.95),
  linen:m('#f7f4ed',.90),
  cushion:m('#a67c52',.65,.05),  // Italian cognac leather / cashmere accent
  oak:m('#ffffff',.52,0,{map:premiumOakTexture()}),
  oakDark:m('#6c5743',.60),
  cabinet:m('#f2ede4',.45),       // matte warm architectural lacquer
  stone:m('#ffffff',.42,0,{map:premiumTravertineTexture()}),
  marble:m('#ffffff',.22,0,{map:premiumMarbleTexture()}),
  brass:m('#c8a76d',.28,.95),     // brushed champagne brass
  black:m('#22201e',.55,.35),     // architectural matte black
  screen:m('#0b0d10',.10,.30),    // deep OLED glass
  rug:m('#ffffff',1.0,0,{map:premiumRugTexture()}),
  rugEdge:m('#bcae9b',1.0),
  leaf:m('#4e683e',.70),          // natural botanical foliage
  pot:m('#dfd6c8',.82),           // artisan ceramic planter
  ceramic:m('#f7f5f0',.20),       // fine glazed ceramic
  mirror:m('#e2e8ee',.03,1.0),    // silver mirror
  shade:m('#f5ebd9',.90,0,{emissive:new THREE.Color('#ffa850'),emissiveIntensity:0,userData:{glow:.45}}),
 };
 return premMatsCache;
}

function premiumPlant(w,h,d,potShare=.36,isLarge=true){
 const ph=h*potShare*.6,out=[
  [cyl(w*.32,w*.25,ph,0,0,0,24),'pot'],
  [cyl(w*.34,w*.34,.025,0,ph-.025,0,24),'pot'],
  [cyl(w*.30,w*.30,.01,0,ph-.015,0,16),'oakDark']
 ];
 const stemH=(h-ph)*.75,rnd=mulberry(Math.round(w*1000+h*100));
 out.push([cyl(.014,.018,stemH,0,ph,0,8),'oakDark']);
 const count=premiumLite?(isLarge?7:5):(isLarge?14:9);
 for(let i=0;i<count;i++){
  const a=rnd()*Math.PI*2,r=rnd()*w*.28,y=ph+(h-ph)*(.20+rnd()*.68),sw=w*(.20+rnd()*.18);
  const g=new THREE.IcosahedronGeometry(sw,premiumLite?0:1);
  g.scale(1.1,.6+rnd()*.4,1.4);
  g.rotateY(a+Math.PI/4);
  g.translate(Math.cos(a)*r,y,Math.sin(a)*r);
  out.push([g,'leaf']);
 }
 return out;
}

const P={...B,
 sofa(w,h,d){
  // Low-profile modular Italian sofa with rounded cushions, plinth base and tailored accents
  const arm=Math.min(.18,w*.09), inner=w-2*arm, seatH=.42, backD=.20, cushionW=inner/3;
  const out=[
   [rb(w-.06,.10,d-.08,0,.04,0,.025),'oakDark'],
   ...legs(w,d-.06,.06,.12,.02,'black'),
   [rb(w-.02,.24,d-.04,0,.14,0,.07),'fabric'],
   [rb(w,h-.22,backD,0,.22,-d/2+backD/2,.09),'fabric2'],
   [rb(arm,h*.64,d-.06,-w/2+arm/2,.24,.02,.07),'fabric2'],
   [rb(arm,h*.64,d-.06,w/2-arm/2,.24,.02,.07),'fabric2'],
  ];
  for(let i=0;i<3;i++){
   const x=-inner/2+cushionW*(i+.5);
   out.push([rb(cushionW-.022,.15,d-backD-.12,x,seatH,backD*.32,.065),'fabric']);
   out.push([rb(cushionW-.03,h-seatH-.08,.16,x,seatH,-d/2+backD+.05,.07),'fabric']);
   if(!premiumLite){
    out.push([rb(cushionW-.045,.008,d-backD-.16,x,seatH+.148,backD*.32,.003),'linen']);
   }
  }
  out.push([rb(.38,.30,.13,-inner/2+.28,seatH+.10,-d/2+backD+.24,.065),'cushion']);
  out.push([rb(.40,.32,.13,inner/2-.28,seatH+.10,-d/2+backD+.24,.065),'linen']);
  out.push([rb(arm+.02,.06,d*.45,-w/2+arm/2,h*.64+.03,-.05,.025),'linen']);
  return out;
 },
 armchair(w,h,d){
  // Sculptural curved club chair with wrap-around back, tapered oak legs and brass ferrules
  const seatH=.42;
  const out=[
   [rb(w-.08,.12,d-.08,0,.16,0,.04),'oakDark'],
   ...legs(w,d,.16,.08,.022,'oak'),
   [rb(w-.04,.24,d-.04,0,.26,0,.09),'fabric2'],
   [rb(w-.06,h-.26,.18,0,.26,-d/2+.09,.085),'fabric2'],
   [rb(.12,h*.58,d*.68,-w/2+.06,.34,-.03,.06),'fabric2'],
   [rb(.12,h*.58,d*.68,w/2-.06,.34,-.03,.06),'fabric2'],
   [rb(w-.20,.14,d-.20,0,seatH,.03,.065),'fabric'],
   [rb(w-.22,.20,.09,0,.52,-d/2+.20,.045),'cushion'],
  ];
  return out;
 },
 coffee_table(w,h,d){
  // Honed travertine coffee table with generous bullnose edge and curated table styling
  const out=[
   [rb(w-.02,.05,d-.02,0,h-.05,0,.035),'stone'],
   [rb(w*.84,.035,d*.72,0,h-.12,0,.015),'oak'],
   ...legs(w,d,h-.07,.10,.018,'brass'),
   [rb(.24,.025,.17,-w*.18,h+.003,.02,.006),'oakDark'],
   [rb(.23,.021,.16,-w*.18,h+.004,.02,.004),'linen'],
   [cyl(.055,.065,.10,w*.21,h+.003,-.06,16),'ceramic'],
  ];
  if(!premiumLite){
   out.push([cyl(.07,.075,.015,w*.21,h+.003,.12,16),'brass']);
  }
  return out;
 },
 side_table(w,h,d){
  // Monolithic pedestal side table: Calacatta marble disc, brass lip, travertine foot
  return [
   [cyl(w*.48,w*.48,.035,0,h-.035,0,32),'marble'],
   [cyl(w*.49,w*.49,.012,0,h-.047,0,32),'brass'],
   [cyl(.024,.024,h-.07,0,.035,0,16),'brass'],
   [cyl(w*.26,w*.28,.035,0,0,0,24),'stone'],
  ];
 },
 tv_unit(w,h,d){
  // Media console with stone top 3mm proud (no depth fighting), fluted oak tambour, soundbar
  const out=[
   [rb(w,h-.10,d,0,.10,0,.025),'oak'],
   [rb(w-.03,.035,d-.02,0,h-.032,0,.008),'stone'],
   ...legs(w,d,.10,.12,.018,'black'),
   [rb(w*.42,.035,.07,0,h+.003,-.02,.005),'black'],
  ];
  for(let i=1;i<5;i++)out.push([rb(.006,h-.16,.008,-w/2+w*i/5,.12,d/2+.004,.003),'oakDark']);
  for(let i=0;i<4;i++)out.push([rb(w/5-.04,.009,.008,-w/2+w*(i+.5)/5,.18,d/2+.008,.003),'brass']);
  if(!premiumLite){
   out.push([cyl(.045,.055,.12,w/2-.15,h+.003,.04,14),'ceramic']);
  }
  return out;
 },
 tv(w,h,d){
  return [
   [rb(w,h,d*.35,0,0,0,.006),'black'],
   [rb(w,h,.006,0,0,d*.18,.003),'black'],
   [rb(w-.018,h-.018,.004,0,.009,d*.22,.001),'screen'],
  ];
 },
 rug(w,h,d){
  return [
   [rb(w,.006,d,0,0,0,.003),'rugEdge'],
   [rb(w-.08,.009,d-.08,0,0,0,.003),'rug'],
  ];
 },
 floor_lamp(w,h,d){
  return [
   [cyl(w*.33,w*.35,.038,0,0,0,28),'stone'],
   [cyl(.015,.015,h-.30,0,.038,0,16),'brass'],
   [cyl(w*.43,w*.32,.28,0,h-.28,0,32),'shade'],
   [cyl(.018,.018,.025,0,h,0,12),'brass'],
  ];
 },
 table_lamp(w,h,d){
  return [
   [cyl(w*.22,w*.32,h*.38,0,0,0,24),'ceramic'],
   [cyl(.010,.010,h*.18,0,h*.37,0,12),'brass'],
   [cyl(w*.38,w*.47,h*.42,0,h*.58,0,28),'shade'],
   [cyl(.015,.015,.02,0,h,0,10),'brass'],
  ];
 },
 pendant(w,h,d){
  return [
   [cyl(.04,.04,.02,0,0,0,16),'brass'],
   [cyl(.004,.004,h*.65,0,-h*.65,0,8),'black'],
   [cyl(w*.38,w*.48,h*.32,0,-h,0,32),'shade'],
   [cyl(w*.32,w*.32,.015,0,-h*.69,0,24),'brass'],
  ];
 },
 plant_large(w,h,d){return premiumPlant(w,h,d,.36,true)},
 plant_small(w,h,d){return premiumPlant(w,h,d,.40,false)},
};

function premiumKitchen(w,h,d,kind='base'){
 const out=[
  [rb(w-.015,.09,d-.10,0,0,-.035,.008),'oakDark'],
  [rb(w-.018,h-.15,d-.055,0,.09,-.02,.01),'cabinet'],
  [rb(w,.045,d,0,h-.045,0,.012),'stone'],
  [rb(w,.05,.025,0,h,-d/2+.012,.004),'stone'], // rear backsplash upstand
 ];
 const frontZ=d/2-.018, frontH=h-.22;
 if(kind==='hob'){
  out.push([rb(w-.055,.010,d*.68,0,h+.002,.025,.004),'screen']);
  for(const [x,z] of [[-.16,-.12],[.16,-.12],[-.16,.14],[.16,.14]]){
   const g=new THREE.TorusGeometry(.075,.006,4,16);g.rotateX(-Math.PI/2);g.translate(x,h+.012,z);out.push([g,'black']);
  }
  out.push([rb(w-.07,.48,.015,0,.26,frontZ+.005,.004),'black']);
  out.push([rb(w-.16,.014,.02,0,.72,frontZ+.018,.006),'brass']);
 }else{
  const split=w>.65?2:1, fw=(w-.04)/split;
  for(let i=0;i<split;i++){
   const x=-w/2+.02+fw*(i+.5);
   out.push([rb(fw-.009,frontH,.018,x,.105,frontZ,.006),'cabinet']);
   out.push([rb(fw-.09,.008,.013,x,h-.14,frontZ+.014,.004),'brass']);
  }
 }
 if(kind==='sink'){
  out.push([rb(w*.64,.018,d*.59,0,h-.022,.02,.012),'black']);
  out.push([rb(w*.57,.005,d*.50,0,h-.019,.02,.01),'stone']);
  // Architectural gooseneck mixer faucet
  out.push([cyl(.020,.020,.035,0,h,-d/2+.095,16),'brass']);
  out.push([cyl(.012,.012,.27,0,h+.035,-d/2+.095,12),'brass']);
  out.push([rb(.025,.025,.18,0,h+.27,-d/2+.16,.01),'brass']);
  out.push([cyl(.006,.006,.06,.04,h+.08,-d/2+.095,8),'brass']);
 }
 return out;
}

Object.assign(P,{
 kitchen_base(w,h,d){return premiumKitchen(w,h,d)},
 kitchen_sink(w,h,d){return premiumKitchen(w,h,d,'sink')},
 kitchen_hob(w,h,d){return premiumKitchen(w,h,d,'hob')},
 kitchen_tall(w,h,d){
  const out=[
   [rb(w-.018,.09,d-.08,0,0,-.03,.004),'oakDark'],
   [rb(w-.016,h-.10,d-.02,0,.09,0,.01),'cabinet']
  ];
  const front=d/2+.004;
  for(const [y,hh] of [[.12,h*.52-.14],[h*.52+.01,h*.48-.045]]){
   out.push([rb(w-.04,hh,.018,0,y,front,.007),'cabinet']);
   out.push([rb(.013,Math.min(.32,hh*.55),.018,w/2-.08,y+hh*.38,front+.017,.006),'brass']);
  }
  // Integrated built-in appliance niche in middle
  out.push([rb(w-.06,.38,.02,0,h*.52-.20,front-.002,.004),'screen']);
  out.push([rb(w-.14,.012,.015,0,h*.52-.04,front+.014,.004),'brass']);
  return out;
 },
 kitchen_wall(w,h,d){
  return [
   [rb(w-.025,h,d-.02,0,0,-.01,.008),'oak'],
   [rb(w-.04,h-.045,.018,0,.02,d/2-.008,.006),'cabinet'],
   [rb(w-.12,.008,.012,0,.06,d/2+.006,.004),'brass'],
   [rb(w-.08,.01,.03,0,.005,-d/2+.08,.002),'shade'] // under-cabinet task light channel
  ];
 },
 dining_table(w,h,d){
  return [
   [rb(w,.055,d,0,h-.055,0,.025),'stone'],
   [rb(w-.10,.03,d-.10,0,h-.085,0,.015),'oak'],
   [rb(.12,h-.09,d*.65,-w*.32,0,0,.025),'oak'],
   [rb(.12,h-.09,d*.65,w*.32,0,0,.025),'oak'],
   [cyl(.06,.075,.08,0,h+.003,0,16),'ceramic']
  ];
 },
 dining_chair(w,h,d){
  return [
   ...legs(w,d,.38,.045,.016,'oak'),
   [rb(w-.035,.07,d-.08,0,.38,.02,.035),'fabric2'],
   [rb(w-.06,h-.45,.065,0,.45,-d/2+.065,.03),'oak'],
   [rb(w-.10,h-.51,.065,0,.49,-d/2+.11,.03),'fabric']
  ];
 },
 bed_double(w,h,d){
  const out=[
   [rb(w,.22,d-.06,0,.08,.025,.045),'oak'],
   ...legs(w,d,.10,.09,.025,'black'),
   [rb(w+.04,h-.18,.16,0,.18,-d/2+.08,premiumLite?.04:.08),'fabric2'],
   [rb(w-.10,.22,d-.24,0,.30,.07,.06),'linen'],
   [rb(w-.08,.12,d*.60,0,.52,d*.18,.05),'fabric'],
   [rb(w-.11,.018,d*.60,0,.635,d*.18,.005),'linen'],
   [rb(w-.10,.06,.36,0,.64,d/2-.24,.03),'cushion']
  ];
  for(const sign of [-1,1]){
   out.push([rb(w*.38,.14,.42,sign*w*.24,.55,-d/2+.43,.07),'linen']);
   out.push([rb(w*.30,.20,.11,sign*w*.23,.57,-d/2+.66,.055),'cushion']);
  }
  if(!premiumLite){
   for(let i=1;i<6;i++)out.push([rb(.006,h-.42,.006,-w/2+w*i/6,.30,-d/2-.002,.002),'linen']);
  }
  return out;
 },
 bed_single(w,h,d){
  return [
   [rb(w,.22,d-.06,0,.08,0,.04),'oak'],
   ...legs(w,d,.10,.08,.02,'black'),
   [rb(w+.02,h-.20,.13,0,.20,-d/2+.065,.05),'fabric2'],
   [rb(w-.07,.20,d-.17,0,.30,.04,.045),'linen'],
   [rb(w-.08,.10,d*.55,0,.50,d*.20,.04),'fabric'],
   [rb(w-.10,.05,.30,0,.58,d/2-.20,.025),'cushion'],
   [rb(w*.45,.13,.38,0,.53,-d/2+.34,.06),'linen']
  ];
 },
 nightstand(w,h,d){
  return [
   [rb(w-.02,h-.12,d-.02,0,.12,0,.025),'oak'],
   [rb(w,.035,d,0,h-.035,0,.012),'stone'],
   ...legs(w,d,.12,.06,.015,'black'),
   [rb(w-.07,.19,.014,0,h-.31,d/2+.002,.008),'oak'],
   [rb(w-.07,.006,.01,0,h-.31,d/2+.012,.003),'oakDark'],
   [rb(.10,.012,.016,0,h-.21,d/2+.025,.005),'brass']
  ];
 },
 wardrobe(w,h,d){
  const out=[
   [rb(w-.015,h-.07,d-.02,0,.07,0,.012),'oak'],
   [rb(w,.065,d-.04,0,0,-.015,.004),'oakDark']
  ];
  const count=w>.9?2:1, pw=(w-.045)/count;
  for(let i=0;i<count;i++){
   const x=-w/2+.025+pw*(i+.5);
   out.push([rb(pw-.012,h-.14,.019,x,.09,d/2-.01,.008),'cabinet']);
   out.push([rb(pw-.09,.009,.01,x,h-.12,d/2+.008,.003),'oakDark']);
   out.push([rb(.012,.35,.02,x+(i%2?-.28:.28)*pw,.97,d/2+.015,.005),'brass']);
  }
  return out;
 },
 desk(w,h,d){
  return [
   [rb(w,.045,d,0,h-.045,0,.018),'oak'],
   [rb(w-.06,.05,d-.10,0,h-.11,0,.012),'oakDark'],
   [rb(.05,h-.11,d-.07,-w/2+.06,0,0,.012),'black'],
   [rb(.05,h-.11,d-.07,w/2-.06,0,0,.012),'black'],
   [rb(w*.30,.13,d-.08,w*.28,h-.27,0,.015),'cabinet'],
   [rb(.14,.012,.012,w*.28,h-.20,d/2-.028,.005),'brass'],
   [rb(.26,.015,.18,-w*.24,h+.003,-d*.08,.005),'cushion'] // cognac leather desk blotter
  ];
 },
 desk_chair(w,h,d){
  return [
   [cyl(.025,.025,.43,0,0,0,12),'black'],
   [cyl(w*.34,w*.34,.025,0,.015,0,20),'black'],
   [rb(w-.04,.11,d-.08,0,.43,.02,.05),'fabric2'],
   [rb(w-.08,h-.54,.07,0,.54,-d/2+.06,.035),'fabric2']
  ];
 },
 bench(w,h,d){
  return [
   [rb(w,.15,d,0,h-.15,0,.06),'fabric2'],
   [rb(w-.06,.055,d-.06,0,h-.21,0,.012),'oak'],
   ...legs(w,d,h-.20,.07,.018,'black')
  ];
 },
 console(w,h,d){
  return [
   [rb(w,.055,d,0,h-.055,0,.018),'stone'],
   [rb(w-.09,.12,d-.08,0,h-.20,0,.012),'oak'],
   [rb(.036,h-.06,d-.06,-w/2+.05,0,0,.01),'black'],
   [rb(.036,h-.06,d-.06,w/2-.05,0,0,.01),'black'],
   [rb(.15,.012,.012,0,h-.13,d/2-.016,.005),'brass'],
   [cyl(.055,.07,.14,-w*.3,h+.003,0,12),'ceramic'],
   [rb(.18,.02,.12,w*.25,h+.003,0,.005),'oakDark']
  ];
 },
 mirror(w,h,d){
  return [
   [rb(w,h,d,0,0,0,.015),'brass'],
   [rb(w-.035,h-.035,.006,0,.017,d/2+.002,.003),'mirror'],
   [rb(w-.01,h-.01,.004,0,0,-d/2+.002,.005),'shade'] // subtle backlit halo glow
  ];
 },
 vanity(w,h,d){
  return [
   [rb(w-.015,h-.13,d-.015,0,.13,0,.014),'oak'],
   [rb(w,.035,d,0,h-.035,0,.012),'stone'],
   [rb(w-.045,.25,.014,0,h-.40,d/2+.003,.007),'cabinet'],
   [rb(w-.13,.012,.014,0,h-.25,d/2+.016,.004),'brass'],
   [rb(.018,.31,.02,-w*.35,0,-d*.3,.005),'black'],
   [rb(.018,.31,.02,w*.35,0,-d*.3,.005),'black']
  ];
 },
 towel_rail(w,h,d){
  const out=[
   [rb(.018,h,.018,-w/2+.015,0,0,.007),'brass'],
   [rb(.018,h,.018,w/2-.015,0,0,.007),'brass']
  ];
  for(const y of [.18,.40,.62,.84])out.push([rb(w-.025,.015,.015,0,h*y,0,.006),'brass']);
  out.push([rb(w-.12,h*.42,.03,0,h*.25,.018,.01),'linen']);
  out.push([rb(w-.12,.008,.033,0,h*.65,.02,.003),'fabric']);
  return out;
 },
 lounge_chair(w,h,d){
  return [
   [rb(w-.06,.09,d-.09,0,.29,0,.035),'oak'],
   ...legs(w,d,.29,.06,.022,'oak'),
   [rb(w-.07,.11,d-.12,0,.36,.01,.055),'fabric'],
   [rb(w-.08,.38,.11,0,.42,-d/2+.09,.055),'fabric2'],
   [rb(w-.13,.19,.06,0,.48,-d/2+.17,.03),'cushion'],
   [rb(.045,.08,d*.64,-w/2+.03,.48,-.02,.02),'oak'],
   [rb(.045,.08,d*.64,w/2-.03,.48,-.02,.02),'oak']
  ];
 },
 bistro_table(w,h,d){
  return [
   [cyl(w*.48,w*.48,.038,0,h-.038,0,28),'stone'],
   [cyl(.025,.025,h-.06,0,.02,0,16),'black'],
   [cyl(w*.28,w*.28,.025,0,0,0,24),'black']
  ];
 },
});

/** Builders that follow the "lite" switch of the premium kit (phones); also used by js/interior-walnut.js. */
export const withLite=builders=>Object.fromEntries(Object.entries(builders).map(([name,build])=>[name,(...size)=>{
 const previous=premiumLite;premiumLite=!!kits.premium.lite;
 try{return build(...size)}finally{premiumLite=previous}
}]));
kits.premium={materials:premiumMaterials,builders:withLite(P),models:'assets/interiors/premium/',lite:false};
