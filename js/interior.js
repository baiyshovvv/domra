// Furnished interior of one apartment — a design concept, not the developer's approved finish (docs/TASKS-interior.md).
// Loaded only when the apartment is chosen: the layout (data/interiors/<id>.json, mm of the source OBJ: X east,
// Y north) and the item sizes (data/interiors/types.json). The furniture itself comes from a kit of
// js/interior-furniture.js (Codex's file; the layout's `kit`, default 'classic'); when the kit's folder has a ready
// model for a type in its manifest.json, that model is used instead, scaled to the item's size. Built pieces are merged
// per material. This file places them and owns the light; docs/TASKS-interior-furniture.md has the split.
// Evening: warm lights under the ceiling and glowing lamp shades follow the site's night strength (time-of-day.js).
import {nextFrame} from './walk.js';
import * as THREE from 'three';
import {kits} from './interior-furniture.js';
import './interior-walnut.js';   // registers kits.walnut
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {peopleInFlat} from './people.js';

// Which layout an apartment uses is named by its `interior` field in data/floors/<T-FF>.json (identical apartments share one).

function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

// Materials with drawn textures, one set for the page. Drawing them takes a third of a second: done while the building is on its way.
const kitMats=new Map();let walnutMat=null;
export function drawMaterials(){if(!kitMats.has(kits.walnut))kitMats.set(kits.walnut,kits.walnut.materials());walnutMat??=walnutHerringbone()}

function walnutHerringbone(){
 const SZ=1024,N=16,S=SZ/N,L=4,rnd=mulberry(31);
 const c=document.createElement('canvas');c.width=c.height=SZ;const g=c.getContext('2d');
 const b=document.createElement('canvas');b.width=b.height=SZ;const bg=b.getContext('2d');
 const r=document.createElement('canvas');r.width=r.height=512;const rg=r.getContext('2d');
 g.fillStyle='#3b271a';g.fillRect(0,0,SZ,SZ);
 bg.fillStyle='#404040';bg.fillRect(0,0,SZ,SZ);
 rg.fillStyle='#e8e8e8';rg.fillRect(0,0,512,512);
 const drawPlank=(cx,cy,horiz)=>{
  const w=horiz?L*S:S,h=horiz?S:L*S,tone=.78+rnd()*.34,warm=rnd()*12-4;
  const cr=Math.round(Math.min(144,Math.max(58,100*tone+warm)));
  const cg=Math.round(Math.min(104,Math.max(38,68*tone+warm*.45)));
  const cb=Math.round(Math.min(74,Math.max(24,46*tone)));
  const roughVal=Math.round(202+rnd()*38);   // × 0.54 → 0.43–0.51 silky satin sheen
  const bumpVal=Math.round(172+rnd()*24);
  const strokes=[];
  for(let i=0;i<16;i++)strokes.push([rnd(),rnd()*.16+.06,1+rnd()*2.2,rnd()*10-5,rnd()*10-5,rnd()<.45]);
  const stamp=(x0,y0)=>{
   const grad=horiz?g.createLinearGradient(x0,y0,x0+w,y0+h*.3):g.createLinearGradient(x0,y0,x0+w*.3,y0+h);
   grad.addColorStop(0,`rgb(${cr},${cg},${cb})`);
   grad.addColorStop(.5,`rgb(${Math.min(255,cr+8)},${Math.min(255,cg+6)},${Math.min(255,cb+4)})`);
   grad.addColorStop(1,`rgb(${Math.max(0,cr-7)},${Math.max(0,cg-5)},${Math.max(0,cb-4)})`);
   g.fillStyle=grad;g.fillRect(x0+2,y0+2,w-4,h-4);
   bg.fillStyle=`rgb(${bumpVal},${bumpVal},${bumpVal})`;bg.fillRect(x0+2,y0+2,w-4,h-4);
   rg.fillStyle=`rgb(${roughVal},${roughVal},${roughVal})`;rg.fillRect((x0+2)/2,(y0+2)/2,(w-4)/2,(h-4)/2);
   for(const [pos,alpha,lw,d1,d2,dark] of strokes){
    g.strokeStyle=dark?`rgba(32,18,10,${alpha})`:`rgba(155,112,76,${alpha*.75})`;g.lineWidth=lw;
    bg.strokeStyle=dark?'rgba(120,120,120,0.35)':'rgba(210,210,210,0.22)';bg.lineWidth=lw;
    g.beginPath();bg.beginPath();
    if(horiz){const y=y0+3+pos*(h-6);g.moveTo(x0+2,y);g.bezierCurveTo(x0+w*.33,y+d1,x0+w*.66,y+d2,x0+w-2,y);
     bg.moveTo(x0+2,y);bg.bezierCurveTo(x0+w*.33,y+d1,x0+w*.66,y+d2,x0+w-2,y)}
    else{const x=x0+3+pos*(w-6);g.moveTo(x,y0+2);g.bezierCurveTo(x+d1,y0+h*.33,x+d2,y0+h*.66,x,y0+h-2);
     bg.moveTo(x,y0+2);bg.bezierCurveTo(x+d1,y0+h*.33,x+d2,y0+h*.66,x,y0+h-2)}
    g.stroke();bg.stroke();
   }
   g.strokeStyle='rgba(24,14,8,0.68)';g.lineWidth=3;g.strokeRect(x0+1,y0+1,w-2,h-2);
   bg.strokeStyle='rgb(48,48,48)';bg.lineWidth=4;bg.strokeRect(x0+1,y0+1,w-2,h-2);
  };
  const x=cx*S,y=cy*S;
  for(const ox of [0,-SZ,SZ])for(const oy of [0,-SZ,SZ])if(x+ox+w>0&&x+ox<SZ&&y+oy+h>0&&y+oy<SZ)stamp(x+ox,y+oy);
 };
 for(let u=0;u<N;u++)for(let v=0;v<2;v++){
  const ox=(u+L*v)%N,oy=(u-L*v+N*2)%N;
  drawPlank(ox,oy,true);
  drawPlank(ox,(oy+1)%N,false);
 }
 const setup=(canvas,srgb)=>{const t=new THREE.CanvasTexture(canvas);if(srgb)t.colorSpace=THREE.SRGBColorSpace;
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.repeat.set(.62,.62);t.rotation=Math.PI/4;return t};
 return new THREE.MeshStandardMaterial({
  map:setup(c,true),bumpMap:setup(b,false),bumpScale:.014,roughnessMap:setup(r,false),roughness:.54,metalness:.03,envMapIntensity:.55
 });
}

export function createInterior({group,modelOffset,renderer,daylight,smallPictures=()=>false}){
 const root=new THREE.Group();root.name='interior';root.visible=false;group.add(root);
 let mats=null,lights=[],glow=[],removed=[],cleared=[],tiles=[],rugs=[],outdoor=null,current=null,token=0,night=0,curHour=null,finish=null,evening=0;
 const loader=new GLTFLoader(),manifests=new Map();
 const toScene=([X,Y],y)=>new THREE.Vector3(modelOffset.x-X/1000,y,modelOffset.z+Y/1000);
 // Facing: OBJ north (+Y) is scene +z, OBJ east (+X) is scene −x; the item's front is its local +Z.
 const FACE={N:0,S:Math.PI,E:-Math.PI/2,W:Math.PI/2};

 let loaded=Promise.resolve();   // the ready-made models of the current layout, all in place
 async function show(id,floorY,clearMm=Infinity){   // clearMm: the building's clear height on this floor (lamps stay under it)
  if(current===id){root.visible=true;return}
  clear();if(!id)return;const my=++token;
  const [layout,types]=await Promise.all([fetch(`data/interiors/${id}.json`).then(r=>r.json()),fetch('data/interiors/types.json').then(r=>r.json())]);
  const kit=kits[layout.kit||'classic']||kits.classic,dir=kit.models;
  if(dir&&!manifests.has(dir))manifests.set(dir,await fetch(dir+'manifest.json').then(r=>r.ok?r.json():{}).catch(()=>({})));
  // Lighting is the lead's: a separate file when the layout names one (the reference apartment), else the layout's own.
  const lightDoc=layout.lightsFile?await fetch(layout.lightsFile).then(r=>r.json()):{lights:layout.lights||[]},lightList=lightDoc.lights;
  if(my!==token)return;
  rugs=layout.items.filter(i=>i.type==='rug').map(({at:[x,y],face,size:[w,,d]})=>{const [a,b]=/[EW]/.test(face)?[d/2,w/2]:[w/2,d/2];return [x-a,y-b,x+a,y+b]});
  removed=layout.remove||[];cleared=layout.clear||[];tiles=[...(layout.tiles||[]),...(layout.outdoor?.floor||[])];outdoor=layout.outdoor;   // boxes of the flat's model to leave out (the explorer does it)
  finish=lightDoc.finish||null;if(finish?.baked?.low&&clearMm<finish.ceilingHeight)finish.baked.id=finish.baked.low;   // floors with a low ceiling have light of their own
     // walls, ceiling and floor of the reference apartment (applied by the explorer)
  const manifest=dir?manifests.get(dir):{};
  if(!kitMats.has(kit))kitMats.set(kit,kit.materials());mats=kitMats.get(kit);
  glow=Object.values(mats).filter(m=>m.userData?.glow!=null||m===mats.shade);   // lamp shades: emissive, lit at night
  const buckets=new Map(),models=[];
  let slice=performance.now()+12;const rest=async()=>{if(performance.now()>slice){await nextFrame();slice=performance.now()+12}return my===token};   // in pieces: the page goes on moving
  for(const it of layout.items){
   if(!await rest())return;
   const [w,h0,d]=(it.size||types.types[it.type]).map(v=>v/1000),h=Math.min(h0,(Math.min(finish?.ceilingHeight??Infinity,clearMm-40)-40-(it.h0||0))/1000);   // tall panels and curtains stop at a low ceiling
   const p=toScene(it.at,floorY+(it.type==='spotlight'?Math.min(it.h0,clearMm-40):it.h0||0)/1000);
   const m=new THREE.Matrix4().compose(p,new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),FACE[it.face]||0),new THREE.Vector3(1,1,1));
   if(manifest[it.type]){models.push({it,m,w,h,d});continue}
   for(const [g,key] of (kit.builders[it.type]?.(w,h,d,it)||[])){g.applyMatrix4(m);if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(g.index?g.toNonIndexed():g)}
  }
  if(finish?.baked){   // a soft glow around the lamps, as an eye or a camera sees them
   const at=[];for(const it of layout.items){const h=(it.size||types.types[it.type])[1],up={table_lamp:h*.78,floor_lamp:h-150,wall_sconce:h/2,pendant:-560}[it.type];if(up!=null){const p=toScene(it.at,floorY+((it.h0||0)+up)/1000);at.push(p.x,p.y,p.z)}}
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(at,3));
   const o=new THREE.Points(g,haloMat??=haloMaterial());o.name='interior-halo';o.renderOrder=5;o.raycast=()=>{};root.add(o);glow.push(haloMat);
  }
  for(const [key,list] of buckets){
   if(!await rest())return;
   const geo=mergeGeometries(list.map(g=>{for(const a of Object.keys(g.attributes))if(!['position','normal','uv'].includes(a))g.deleteAttribute(a);return g}),false);
   list.forEach(g=>g.dispose());
   const noCast=/^(rug|rugEdge|shadowAO|curtainTulle|tvLed|tvGlow|sconceGlow|coveWash|glass)$/.test(key);
   const noRecv=/^(glass|shadowAO|tvLed|tvGlow|sconceGlow|coveWash)$/.test(key);
   const mesh=new THREE.Mesh(geo,mats[key]);mesh.castShadow=!noCast;mesh.receiveShadow=!noRecv;
   if(key==='shadowAO')mesh.renderOrder=2;
   else if(key==='tvGlow'||key==='sconceGlow'||key==='coveWash')mesh.renderOrder=3;
   else if(key==='curtainTulle'||key==='glass')mesh.renderOrder=4;
   mesh.name='interior-'+key;root.add(mesh);
  }
  if(tiles.length&&mats.floorTile){   // bathroom floors: tiles laid 2 mm over the parquet; rectangles from tools/interiors/plumbing.py
   const pos=[],uv=[],nor=[],ix=[];
   for(const [x0,y0,x1,y1] of tiles){
    const k=pos.length/3;for(const c of [[x0,y0],[x1,y0],[x1,y1],[x0,y1]]){const p=toScene(c,floorY+.002);pos.push(p.x,p.y,p.z);uv.push(p.x/1.2,p.z/1.2);nor.push(0,1,0)}
    ix.push(k,k+1,k+2,k,k+2,k+3);
   }
   const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));geo.setIndex(ix);
   const mesh=new THREE.Mesh(geo,mats.floorTile);mesh.name='interior-floorTile';mesh.receiveShadow=true;mesh.raycast=()=>{};root.add(mesh);   // a click goes through to the floor
  }
  loaded=Promise.all(models.map(({it,m,w,h,d})=>new Promise(done=>loadModel(dir,manifest[it.type],m,w,h,d,my,done))));
  const people=peopleInFlat({layout,seed:id+Math.round(floorY),floorY,half:smallPictures(),place:it=>({p:toScene(it.at,floorY),turn:FACE[it.face]||0})}).then(list=>{if(my===token)root.add(...list)}).catch(e=>console.error('people',e));
  loaded=Promise.all([loaded,people]);
  // Evening light: warm point lights, no shadows (cheap); intensity follows twilight and evening hours (after 18:00).
  const lightColor=finish?.ambientScale?0xffcf94:0xffd9a8,lightDist=finish?.ambientScale?8.5:7.5,lightDecay=finish?.ambientScale?1.8:2;
  for(const L of lightList){const l=new THREE.PointLight(lightColor,0,lightDist,lightDecay);l.position.copy(toScene(L.at,floorY+Math.min(L.h,clearMm-250)/1000));l.userData.power=L.power;root.add(l);lights.push(l)}
  current=id;root.visible=true;setNight(night,curHour);if(renderer.shadowMap)renderer.shadowMap.needsUpdate=true;
 }
 let haloMat=null;
 function haloMaterial(){
  const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),q=g.createRadialGradient(64,64,0,64,64,64);
  q.addColorStop(0,'rgba(255,214,160,1)');q.addColorStop(.25,'rgba(255,204,142,.42)');q.addColorStop(.6,'rgba(255,196,130,.09)');q.addColorStop(1,'rgba(255,190,120,0)');g.fillStyle=q;g.fillRect(0,0,128,128);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  return new THREE.PointsMaterial({map:t,size:1.1,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,userData:{glowBase:0,glow:.2}});
 }
 function loadModel(dir,e,m,w,h,d,my,done){
  loader.load(dir+e.file,gltf=>{
   done();if(my!==token)return;const s=gltf.scene,b=new THREE.Box3().setFromObject(s),sz=b.getSize(new THREE.Vector3());
   s.scale.set(w/sz.x,h/sz.y,d/sz.z);s.position.set(-(b.min.x+b.max.x)/2*s.scale.x,-b.min.y*s.scale.y,-(b.min.z+b.max.z)/2*s.scale.z);
   const holder=new THREE.Group();holder.add(s);holder.applyMatrix4(m);
   s.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}});root.add(holder);if(renderer.shadowMap)renderer.shadowMap.needsUpdate=true;
  },undefined,done);   // a missing model leaves the gap; the procedural item is not built twice
 }
 // Walls, ceiling, baseboard and ceiling cove of a finished apartment (created here so evening can tone them).
 // Lightweight world-Y AO on walls grounds the room at the baseboard and ceiling edges without extra geometry or passes.
 let finishMats=null;
 const wallAO={floorY:{value:0},ceilY:{value:3},strength:{value:0}};
 function coveWashTexture(){
  const c=document.createElement('canvas');c.width=16;c.height=128;const g=c.getContext('2d');
  const gr=g.createLinearGradient(0,0,0,128);
  gr.addColorStop(0,'rgba(255,212,155,0.92)');gr.addColorStop(.26,'rgba(255,204,142,0.44)');
  gr.addColorStop(.64,'rgba(255,196,128,0.11)');gr.addColorStop(1,'rgba(255,190,120,0)');
  g.fillStyle=gr;g.fillRect(0,0,16,128);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
 }
 // Seamless Venetian / silk decorative lime plaster (512² color + bump + 256² matte-silk roughness, fast <10 ms, zero external files).
 function silkPlaster(){
  const SZ=512,rnd=mulberry(149);
  const c=document.createElement('canvas');c.width=c.height=SZ;const g=c.getContext('2d');
  const b=document.createElement('canvas');b.width=b.height=SZ;const bg=b.getContext('2d');
  const r=document.createElement('canvas');r.width=r.height=256;const rg=r.getContext('2d');
  g.fillStyle='#f9f8f6';g.fillRect(0,0,SZ,SZ);
  bg.fillStyle='#808080';bg.fillRect(0,0,SZ,SZ);
  rg.fillStyle='#dadada';rg.fillRect(0,0,256,256);
  // Broad hand-troweled mineral pearl clouds (tiled seamlessly across edges)
  for(let i=0;i<54;i++){
   const x=rnd()*SZ,y=rnd()*SZ,rx=38+rnd()*82,ry=22+rnd()*52,ang=rnd()*Math.PI;
   const shade=rnd()<.54,a=.085+rnd()*.095,bA=.12+rnd()*.12;
   const col=shade?`rgba(222,221,218,${a})`:`rgba(255,255,255,${a*1.2})`;
   const bCol=shade?`rgba(98,98,98,${bA})`:`rgba(168,168,168,${bA})`;
   const rCol=shade?'rgba(236,236,236,0.24)':'rgba(194,194,194,0.24)';
   for(const ox of [-SZ,0,SZ])for(const oy of [-SZ,0,SZ]){
    if(x+ox+rx<0||x+ox-rx>SZ||y+oy+rx<0||y+oy-rx>SZ)continue;
    g.save();g.translate(x+ox,y+oy);g.rotate(ang);
    const gr=g.createRadialGradient(0,0,rx*.08,0,0,rx);gr.addColorStop(0,col);gr.addColorStop(1,'rgba(249,248,246,0)');
    g.scale(1,ry/rx);g.fillStyle=gr;g.beginPath();g.arc(0,0,rx,0,Math.PI*2);g.fill();g.restore();
    bg.save();bg.translate(x+ox,y+oy);bg.rotate(ang);bg.scale(1,ry/rx);bg.fillStyle=bCol;bg.beginPath();bg.arc(0,0,rx*.85,0,Math.PI*2);bg.fill();bg.restore();
    rg.save();rg.translate((x+ox)/2,(y+oy)/2);rg.rotate(ang);rg.scale(1,ry/rx);rg.fillStyle=rCol;rg.beginPath();rg.arc(0,0,rx*.42,0,Math.PI*2);rg.fill();rg.restore();
   }
  }
  // Fine sweeping trowel strokes and subtle mineral plaster grain
  for(let i=0;i<110;i++){
   const x=rnd()*SZ,y=rnd()*SZ,len=20+rnd()*55,ang=(rnd()-.5)*.7,dx=Math.cos(ang)*len,dy=Math.sin(ang)*len;
   const dark=rnd()<.5;
   g.strokeStyle=dark?'rgba(204,203,200,0.14)':'rgba(255,255,255,0.18)';g.lineWidth=.8+rnd()*1.6;
   bg.strokeStyle=dark?'rgba(88,88,88,0.26)':'rgba(180,180,180,0.26)';bg.lineWidth=1+rnd()*1.5;
   for(const ox of [-SZ,0,SZ])for(const oy of [-SZ,0,SZ]){
    if(x+ox+len<0||x+ox-len>SZ||y+oy+len<0||y+oy-len>SZ)continue;
    g.beginPath();g.moveTo(x+ox,y+oy);g.quadraticCurveTo(x+ox+dx*.5,y+oy+dy*.5,x+ox+dx,y+oy+dy);g.stroke();
    bg.beginPath();bg.moveTo(x+ox,y+oy);bg.quadraticCurveTo(x+ox+dx*.5,y+oy+dy*.5,x+ox+dx,y+oy+dy);bg.stroke();
   }
  }
  for(let i=0;i<600;i++){
   const x=rnd()*SZ,y=rnd()*SZ,rad=.6+rnd()*1.1;
   bg.fillStyle=rnd()<.5?'rgba(104,104,104,0.22)':'rgba(158,158,158,0.22)';
   bg.fillRect(x,y,rad,rad);
  }
  const wrap=(canvas,srgb)=>{const t=new THREE.CanvasTexture(canvas);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t};
  return {map:wrap(c,true),bump:wrap(b,false),rough:wrap(r,false)};
 }
 function attachWallAO(mat,key){
  mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{domraWallFloorY:wallAO.floorY,domraWallCeilY:wallAO.ceilY,domraWallAO:wallAO.strength});
   s.vertexShader='varying float vDomraWallY;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvDomraWallY=(modelMatrix*vec4(transformed,1.)).y;');
   s.fragmentShader='varying float vDomraWallY;uniform float domraWallFloorY,domraWallCeilY,domraWallAO;\n'+s.fragmentShader.replace('#include <dithering_fragment>',
    `#include <dithering_fragment>
    if(domraWallAO>0.001){
     float bot=smoothstep(0.0,0.34,vDomraWallY-domraWallFloorY);
     float top=smoothstep(0.0,0.22,domraWallCeilY-vDomraWallY);
     gl_FragColor.rgb*=mix(1.0,0.82+0.18*bot,domraWallAO)*mix(1.0,0.91+0.09*top,domraWallAO);
    }`);
  };
  mat.customProgramCacheKey=()=>key;
 }
 function finishMaterials(floorY,ceilY){
  if(!finish)return null;
  if(!finishMats){
   // The same depth offset as the apartment model (js/explorer.js): it cancels out, and the finish wins by its real gap of 2.5–5 mm.
   const LIKE_MODEL={polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4};
   const wallsPlain=new THREE.MeshStandardMaterial({roughness:.92,...LIKE_MODEL});
   attachWallAO(wallsPlain,'finish-wall-ao');
   finishMats={
    wallsPlain,
    wallsPlaster:null,
    walls:wallsPlain,
    ceiling:new THREE.MeshStandardMaterial({roughness:.95,side:THREE.BackSide}),
    baseboard:new THREE.MeshStandardMaterial({color:'#2c2019',roughness:.52,metalness:.05}),
    doors:new THREE.MeshStandardMaterial({color:'#2c2019',roughness:.48,metalness:.06,...LIKE_MODEL}),
    molding:new THREE.MeshStandardMaterial({color:'#fbfaf8',roughness:.74,metalness:0,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-10}),
    coveLed:new THREE.MeshStandardMaterial({color:'#fff3df',roughness:.35,emissive:new THREE.Color('#ffbe74'),emissiveIntensity:0,side:THREE.DoubleSide}),
    coveWash:new THREE.MeshBasicMaterial({map:coveWashTexture(),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-10}),
   };
  }
  if(finish.wallFinish==='silk-plaster'){
   if(!finishMats.wallsPlaster){
    const pl=silkPlaster();
    const wp=new THREE.MeshStandardMaterial({color:'#ffffff',map:pl.map,bumpMap:pl.bump,bumpScale:.009,roughnessMap:pl.rough,roughness:.88,metalness:0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4});
    attachWallAO(wp,'finish-wall-plaster-ao');
    finishMats.wallsPlaster=wp;
   }
   finishMats.walls=finishMats.wallsPlaster;
   finishMats.walls.color.set(finish.walls);
   finishMats.walls.emissive.set(finish.walls);
  }else{
   finishMats.walls=finishMats.wallsPlain;
   finishMats.walls.color.set(finish.walls);
   finishMats.walls.emissive.set(finish.walls);
  }
  if(floorY!=null)wallAO.floorY.value=floorY;
  if(ceilY!=null)wallAO.ceilY.value=ceilY;
  wallAO.strength.value=finish.ambientScale?1:0;
  finishMats.ceiling.color.set(finish.ceiling);finishMats.ceiling.emissive.set(finish.ceiling);
  if(finish.baseboard)finishMats.baseboard.color.set(finish.baseboard);
  if(finish.doors)finishMats.doors.color.set(finish.doors);
  setNight(night,curHour);return finishMats;
 }
 const DAY_LIGHT=new THREE.Color(0xfff9f1),EVE_LIGHT=new THREE.Color(0xffcc8c);
 function setNight(k,hour=curHour){
  night=k;if(hour!=null)curHour=hour;
  // Interior evening lighting turns on at sunset/twilight (k) AND smoothly after 18:00 so sunset views glow warmly.
  const byClock=curHour!=null?THREE.MathUtils.smoothstep(curHour,17.75,19.25):0;
  const ev=finish?.ambientScale?Math.max(k,byClock):k;
  const baked=finish?.baked?1:0;   // light computed ahead (js/baked-light.js): the stand-ins for soft light and shadow go
  evening=ev;if(mats?.shadowAO)mats.shadowAO.opacity=baked?0:.42;if(baked)wallAO.strength.value=0;
  for(const l of lights){
   l.intensity=(baked?.4:1)*(finish?.lampPower??7)*(finish?Math.max(ev,finish.dayFill??0):k)*l.userData.power;
   if(finish?.wallFinish)l.color.lerpColors(DAY_LIGHT,EVE_LIGHT,ev);
  }
  if(finishMats){
   const amb=finish?.ambientScale??1;
   finishMats.walls.envMapIntensity=(.5-.3*ev)*amb;finishMats.ceiling.envMapIntensity=(.5-.3*ev)*amb*.85;
   finishMats.walls.emissiveIntensity=baked?0:(.07-.04*ev)*amb;finishMats.ceiling.emissiveIntensity=baked?0:(.2-.12*ev)*amb*.75;
   finishMats.molding.envMapIntensity=(.42-.22*ev)*amb;
   finishMats.coveLed.emissiveIntensity=finish?.cove?(.12+1.45*ev):0;
   finishMats.coveWash.opacity=finish?.cove&&!baked?(.05+.38*ev):0;
  }
  for(const g of glow){
   const base=g.userData?.glowBase??0,amp=g.userData?.glow??.5;
   if(g.isPointsMaterial)g.opacity=amp*ev;
   else if(g.isMeshBasicMaterial)g.opacity=(base+amp*ev)*(baked?g.userData.real??.25:1);
   else g.emissiveIntensity=base+amp*ev;
  }
 }
 function clear(){
  token++;current=null;lights=[];finish=null;
  root.traverse(o=>{if(o.isPoints)o.geometry.dispose();if(o.isMesh){o.geometry.dispose();if(![...kitMats.values()].some(ms=>Object.values(ms).includes(o.material)))[].concat(o.material).forEach(x=>{x.map?.dispose();x.dispose()})}});
  root.clear();root.visible=false;
 }
 daylight?.onNight(setNight);
 {const e=daylight?.sun?.elevation;if(e!=null)night=1-THREE.MathUtils.smoothstep(e,-6,2);if(daylight?.hour!=null)curHour=daylight.hour}   // until the clock moves
 // The same parquet and tiles for a whole open floor (js/explorer.js), in materials of their own: the flat's take its computed light.
 // In the evening they glow a little, as floors under lit lamps.
 let bare=null;
 function bareFloors(){
  if(!bare){
   drawMaterials();
   const own=(map,bright)=>new THREE.MeshStandardMaterial({map,color:new THREE.Color(bright,bright,bright),roughness:.6,envMapIntensity:.6,emissive:0xffc58a,emissiveMap:map,emissiveIntensity:0});
   bare={wood:own(walnutMat.map,1.75),tile:own(kitMats.get(kits.walnut).floorTile.map,1.1)};   // lighter than in the rooms: seen from far above, dark walnut turned black
   daylight?.onNight(k=>{bare.wood.emissiveIntensity=.38*k;bare.tile.emissiveIntensity=.3*k});
  }
  return bare;
 }
 // Floor of a furnished apartment: light oak planks 1.2 × 0.15 m (UVs are metres / 1.2, set by the explorer).
 let floorMat=null,plankMat=null;
 function floorMaterial(a){
  if(!a.interior)return null;
  if(finish?.floor==='walnut-herringbone'&&a.interior===current)return walnutMat??=walnutHerringbone();
  if(finish?.floor==='wideplank'&&a.interior===current)return plankMat??=widePlank();
  if(floorMat)return floorMat;
  const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d'),rnd=mulberry(7),rows=8,ph=1024/rows;
  for(let r=0;r<rows;r++){const off=rnd()*1024;for(let k=0;k<2;k++){const tone=.9+rnd()*.12,x0=(off+k*512)%1024;
   g.fillStyle=`rgb(${Math.round(216*tone)},${Math.round(190*tone)},${Math.round(156*tone)})`;g.fillRect(x0,r*ph,512,ph);if(x0+512>1024)g.fillRect(x0-1024,r*ph,512,ph);
   for(let i=0;i<18;i++){g.strokeStyle='rgba(150,110,70,'+(.05+rnd()*.08)+')';g.lineWidth=1+rnd()*2;const y=r*ph+rnd()*ph;g.beginPath();g.moveTo(x0,y);g.bezierCurveTo(x0+170,y+rnd()*8-4,x0+340,y+rnd()*8-4,x0+512,y);g.stroke()}
   g.fillStyle='rgba(90,65,45,.35)';g.fillRect(x0,r*ph,2,ph)}
   g.fillStyle='rgba(90,65,45,.35)';g.fillRect(0,r*ph,1024,2)}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;
  floorMat=new THREE.MeshStandardMaterial({map:t,roughness:.62});return floorMat;
 }
 // Seamless dark walnut / smoked oak herringbone parquet (1024² map + bump + 512² roughness, silky satin roughness ~0.48).

 // Wide light-oak boards, 200 mm × 2.4 / 1.2 m, staggered, soft bevels; the texture covers 2.4 m (UVs are metres / 1.2).
 function widePlank(){
  const c=document.createElement('canvas');c.width=c.height=2048;const g=c.getContext('2d'),rnd=mulberry(11),rows=12,ph=2048/rows;
  for(let r=0;r<rows;r++){let x=-rnd()*1024;
   while(x<2048){const len=(rnd()<.5?1024:2048)*(rnd()<.3?.75:1),tone=.94+rnd()*.08,warm=rnd()*6;
    g.fillStyle=`rgb(${Math.round(222*tone+warm)},${Math.round(201*tone+warm/2)},${Math.round(170*tone)})`;g.fillRect(x,r*ph,len,ph);
    for(let i=0;i<26;i++){g.strokeStyle='rgba(150,112,72,'+(.03+rnd()*.06)+')';g.lineWidth=1+rnd()*2.5;const y=r*ph+rnd()*ph;g.beginPath();g.moveTo(x,y);
     g.bezierCurveTo(x+len/3,y+rnd()*10-5,x+len*2/3,y+rnd()*10-5,x+len,y+rnd()*6-3);g.stroke()}
    if(rnd()<.35){g.fillStyle='rgba(140,100,65,.18)';g.beginPath();g.ellipse(x+rnd()*len,r*ph+ph*(.3+rnd()*.4),6+rnd()*8,3+rnd()*3,0,0,7);g.fill()}   // a knot now and then
    g.fillStyle='rgba(95,70,48,.28)';g.fillRect(x,r*ph,2,ph);x+=len}
   g.fillStyle='rgba(95,70,48,.3)';g.fillRect(0,r*ph,2048,2)}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;t.repeat.set(.5,.5);
  return new THREE.MeshStandardMaterial({map:t,roughness:.5});
 }
 return {show,clear,setNight,floorMaterial,bareFloors,finishMaterials,/** What stands in the flat, for walking around it (js/walk.js); rugs, shadows and curtains are walked through. */
  meshes(){const l=[];if(current)root.traverse(o=>{if(o.isMesh&&!/^person|rug|shadowAO|curtain|tvLed|tvGlow|sconceGlow|coveWash|floorTile/.test(o.name))l.push(o)});return l},get parts(){return current?root.children.length:0},get loaded(){return loaded},get finish(){return finish},get evening(){return evening},get removed(){return removed},get cleared(){return cleared},get tiles(){return current?outdoor?.walk?[...tiles.slice(0,tiles.length-outdoor.floor.length),...outdoor.walk]:tiles:[]},get rugs(){return current?rugs:[]},get outdoor(){return current&&outdoor||null},get current(){return current},get visible(){return root.visible},set visible(v){root.visible=v&&!!current}};
}
