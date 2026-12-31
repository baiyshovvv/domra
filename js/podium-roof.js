// Roof terrace on the 3-storey podium after the scale model of the company and render-06, 09 (owner, 2026-12-31): the middle is a flat
// grey roof with low ventilation boxes; the garden goes round it — teak strips with pergolas along both towers behind a dark
// trough of burgundy shrubs and flowers, and beds of trees and cypress spires along both street parapets. Evening: warm lights.
// The roof outline and its finish zones are read from the model at runtime, so placements stay on the roof. The model has a small
// pavilion in the middle; the scale model and the renders do not: its triangles are switched off here, the GLB is untouched.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {contactShadowTexture} from './detail-noise.js';
import {createShrubGeometry,shrubMaterial} from './shrub-geometry.js';
import {createTerraceKit,PAINT} from './terrace-furniture.js';
import {createTerracePlants} from './terrace-plants.js';
import {createTrees} from './trees.js';

const FINISH=/DEREVO_OBSIVKA|POVERH_-BETON/;
const EDGE=1.7;            // clearance from the parapet line (stone posts are ~1.4 m deep)
const LIFT=.04;            // new surfaces start this far above the roof finish (no z-fighting)
// js/materials.js pulls the finish layers toward the camera with polygonOffset (up to -3/-12),
// which at a distance beats a 4 cm lift; the overlays pull harder so they always win.
const OVER={polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-24};

// Roof finish triangles (flat ones at the lowest level) and the raised skylight box.
function readRoof(root){
 root.updateMatrixWorld(true);
 const flat=[],high=[],a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
 root.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||Array.isArray(o.material)||!FINISH.test(o.material.name||''))return;
  const kind=/DEREVO/.test(o.material.name)?'wood':'concrete';
  const pos=o.geometry.attributes.position,idx=o.geometry.index,n=idx?idx.count:pos.count;
  for(let i=0;i<n;i+=3){
   const at=k=>idx?idx.getX(i+k):i+k;
   a.fromBufferAttribute(pos,at(0)).applyMatrix4(o.matrixWorld);b.fromBufferAttribute(pos,at(1)).applyMatrix4(o.matrixWorld);c.fromBufferAttribute(pos,at(2)).applyMatrix4(o.matrixWorld);
   const t={kind,y:Math.max(a.y,b.y,c.y),p:[a.x,a.z,b.x,b.z,c.x,c.z],ys:[a.y,b.y,c.y]};
   (t.y-Math.min(a.y,b.y,c.y)<.02?flat:high).push(t);
  }
 });
 if(!flat.length)return null;
 const y=Math.min(...flat.map(t=>t.y));
 const tris=flat.filter(t=>t.y<y+.1),raised=new THREE.Box3();
 // Any part of the finish standing more than 0.5 m above the roof is the skylight box.
 for(const t of [...flat,...high])for(let k=0;k<3;k++)if(t.ys[k]>y+.5)raised.expandByPoint(new THREE.Vector3(t.p[2*k],y,t.p[2*k+1]));
 const box=new THREE.Box3();for(const t of tris)for(let k=0;k<6;k+=2)box.expandByPoint(new THREE.Vector3(t.p[k],y,t.p[k+1]));
 // Which finish lies under a point (null = off the roof: tower, courtyard void or street).
 const finishAt=(x,z)=>{
  for(const {p,kind} of tris){
   const d=(p[3]-p[5])*(p[0]-p[4])+(p[4]-p[2])*(p[1]-p[5]);if(Math.abs(d)<1e-9)continue;
   const l1=((p[3]-p[5])*(x-p[4])+(p[4]-p[2])*(z-p[5]))/d,l2=((p[5]-p[1])*(x-p[4])+(p[0]-p[4])*(z-p[5]))/d;
   if(l1>=-1e-4&&l2>=-1e-4&&l1+l2<=1+1e-4)return kind;
  }
  return null;
 };
 return {y,box,raised,finishAt,tris};
}

function canvasTexture(size,draw,repeat=true){
 const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
 if(repeat)tex.wrapS=tex.wrapT=THREE.RepeatWrapping;return tex;
}
const rng=seed=>()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};

// 2 m repeat of 145 mm teak-tone terrace planks with crisp seams, grain, bump & roughnessMap (512x512).
function deckTextures(){
 const r=rng(4242),S=512,rows=14,h=S/rows;
 const mc=document.createElement('canvas');mc.width=mc.height=S;const mg=mc.getContext('2d');
 const bc=document.createElement('canvas');bc.width=bc.height=S;const bg=bc.getContext('2d');
 const rc=document.createElement('canvas');rc.width=rc.height=S;const rg=rc.getContext('2d');
 mg.fillStyle='#3d291a';mg.fillRect(0,0,S,S);
 bg.fillStyle='#262626';bg.fillRect(0,0,S,S);
 rg.fillStyle='#e8e8e8';rg.fillRect(0,0,S,S);
 for(let i=0;i<rows;i++){
  let x=-r()*S*.6;
  while(x<S){
   const len=S*(.45+r()*.5),t=r(),rv=162+Math.floor(r()*42);
   mg.fillStyle=`rgb(${156+t*36|0},${106+t*28|0},${68+t*20|0})`;mg.fillRect(x+1,i*h+1.6,len-2.2,h-3.2);
   bg.fillStyle=`rgb(${170+t*35|0},${170+t*35|0},${170+t*35|0})`;bg.fillRect(x+1,i*h+1.6,len-2.2,h-3.2);
   rg.fillStyle=`rgb(${rv},${rv},${rv})`;rg.fillRect(x+1,i*h+1.6,len-2.2,h-3.2);
   mg.strokeStyle='rgba(78,46,24,.20)';mg.lineWidth=1.1;
   bg.strokeStyle='rgba(120,120,120,.28)';bg.lineWidth=1;
   for(let k=0;k<4;k++){
    const yy=i*h+3+r()*(h-6),d1=r()*3-1.5,d2=r()*3-1.5;
    mg.beginPath();mg.moveTo(x+1,yy);mg.bezierCurveTo(x+len*.3,yy+d1,x+len*.6,yy+d2,x+len-2,yy);mg.stroke();
    bg.beginPath();bg.moveTo(x+1,yy);bg.bezierCurveTo(x+len*.3,yy+d1,x+len*.6,yy+d2,x+len-2,yy);bg.stroke();
   }
   x+=len;
  }
 }
 const map=new THREE.CanvasTexture(mc);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=4;
 const bumpMap=new THREE.CanvasTexture(bc);bumpMap.wrapS=bumpMap.wrapT=THREE.RepeatWrapping;bumpMap.anisotropy=4;
 const roughnessMap=new THREE.CanvasTexture(rc);roughnessMap.wrapS=roughnessMap.wrapT=THREE.RepeatWrapping;roughnessMap.anisotropy=4;
 return {map,bumpMap,roughnessMap};
}
// Light grey roofing membrane, 4 m repeat: welded seams every 2 m, faint dust.
function membraneTexture(){
 const r=rng(777);
 return canvasTexture(512,(g,S)=>{
  g.fillStyle='#b9bcc1';g.fillRect(0,0,S,S);
  for(let i=0;i<60;i++){const x=r()*S,y=r()*S,k=30+r()*80,c=r()<.5?'255,255,255':'90,94,102',gr=g.createRadialGradient(x,y,0,x,y,k);gr.addColorStop(0,`rgba(${c},.05)`);gr.addColorStop(1,`rgba(${c},0)`);g.fillStyle=gr;g.fillRect(x-k,y-k,2*k,2*k)}
  for(let i=0;i<9000;i++){g.fillStyle=r()<.5?'rgba(255,255,255,.07)':'rgba(40,42,48,.07)';g.fillRect(r()*S,r()*S,1.6,1.6)}
  for(const x of [0,S/2]){g.fillStyle='rgba(70,74,82,.28)';g.fillRect(x,0,1.6,S);g.fillStyle='rgba(255,255,255,.16)';g.fillRect(x+2,0,5,S)}
 });
}
function glowTexture(){
 return canvasTexture(64,(g,S)=>{const gr=g.createRadialGradient(S/2,S/2,0,S/2,S/2,S/2);
  gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.35,'rgba(255,255,255,.5)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,S,S)},false);
}

// One merged geometry for many textured slabs; UVs in metres / repeat so the texture keeps scale.
function slabGeometry(slabs,repeat){
 const geos=slabs.map(([x,y,z,w,h,d])=>{
  const g=new THREE.BoxGeometry(w,h,d),uv=g.attributes.uv,n=g.attributes.normal;
  for(let i=0;i<uv.count;i++){
   const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i));
   const su=ax>.5?d:w,sv=ay>.5?d:h;uv.setXY(i,uv.getX(i)*su/repeat,uv.getY(i)*sv/repeat);
  }
  g.translate(x,y,z);return g;
 });
 return mergeGeometries(geos);
}

/** light: simpler shapes of the furniture and plants (phones, tablets). */
export function createPodiumRoof(group,modelBox,{light=false}={}){
 const roof=readRoof(group);
 if(!roof||!modelBox.containsBox(roof.box)){console.warn('podium-roof: roof finish not found');return {setNight(){}}}
 const {y:Y,box,raised,finishAt,tris}=roof;
 const rand=rng(20261117),dummy=new THREE.Object3D(),col=new THREE.Color();
 const add=(mesh,cast=true)=>{mesh.castShadow=cast;mesh.receiveShadow=true;group.add(mesh);return mesh};

 // The pavilion of the model with its walls and posts: everything that stands wholly on the middle of the roof; a triangle of one point draws nothing.
 function clearMiddle(x0,z0,x1,z1){
  const gone=new THREE.Box3(new THREE.Vector3(x0,Y-.03,z0),new THREE.Vector3(x1,Y+6,z1)),v=new THREE.Vector3();
  group.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh||!o.geometry.index)return;
   const g=o.geometry,p=g.attributes.position,I=g.index.array,b=gone.clone().applyMatrix4(o.matrixWorld.clone().invert());if(!g.boundingBox)g.computeBoundingBox();if(!b.intersectsBox(g.boundingBox))return;
   let n=0,top=0;const inside=i=>{const hit=gone.containsPoint(v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld));top=Math.max(top,v.y);return hit};   // the finish itself, flat at Y, stays
   for(let i=0;i<I.length;i+=3){top=0;if(inside(I[i])&&inside(I[i+1])&&inside(I[i+2])&&top>Y+.05){I[i+1]=I[i+2]=I[i];n++}}
   if(n)g.index.needsUpdate=true;
  });
 }
 // Is a disc of radius r fully on the roof finish?
 const underPavilion=(x,z)=>!raised.isEmpty()&&x>raised.min.x-.5&&x<raised.max.x+.5&&z>raised.min.z-.5&&z<raised.max.z+.5;
 const free=(x,z,r)=>{
  if(underPavilion(x,z))return true;
  if(!finishAt(x,z))return false;
  for(let k=0;k<8;k++){const a=k*Math.PI/4;if(!finishAt(x+Math.cos(a)*r,z+Math.sin(a)*r))return false}
  return true;
 };

 // The concrete core between the street parapets and the two wood strips along the towers.
 const X0=box.min.x,Z0=box.min.z;
 let X1=X0+3;while(X1<box.max.x&&finishAt(X1+.25,Z0+10)==='concrete')X1+=.25;
 let Z1=Z0+3;while(Z1<box.max.z&&finishAt(X0+6,Z1+.25)==='concrete')Z1+=.25;
 let XA=X1;while(XA<box.max.x&&finishAt(XA+.25,Z0+10)==='wood')XA+=.25;
 let ZB=Z1;while(ZB<box.max.z&&finishAt(X0+6,ZB+.25)==='wood')ZB+=.25;
 // The flat roof [RX0…RX1, RZ0…RZ1] inside the garden: the strip along tower Б is as deep as the one along tower А.
 const BED=1.5,TROUGH=1.1,RX0=X0+EDGE+BED,RZ0=Z0+EDGE+BED,RX1=X1-.7,RZ1=ZB-(XA-RX1);
 let ZA=Z0+10;while(ZA<box.max.z&&finishAt((X1+XA)/2,ZA+.25))ZA+=.25;   // the strip along tower А ends at the parapet of the yard
 clearMiddle(X0+1.9,Z0+1.9,X1+1.4,Z1-.4);

 // ── Surfaces: grey membrane over the concrete finish (its own outline, rounded corners included),
 //    teak along the towers.
 const P=Y+LIFT;                      // top of the new paving / decking over the finish
 // A copy of one finish zone lifted by LIFT, wound to face up, UVs in metres / repeat.
 function finishPlane(kind,repeat){
  const pos=[],uv=[],nrm=[];
  for(const {p,kind:k} of tris){if(k!==kind)continue;
   const flip=(p[3]-p[1])*(p[4]-p[0])-(p[2]-p[0])*(p[5]-p[1])<0;
   for(const i of flip?[0,4,2]:[0,2,4]){pos.push(p[i],P,p[i+1]);uv.push(p[i]/repeat,-p[i+1]/repeat);nrm.push(0,1,0)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(nrm,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));return g;
 }
 // The membrane writes no depth and draw before the teak strip, so where the two finish zones overlap the
 // teak always covers them, whatever the GPU's depth precision (Safari still striped with offsets alone).
 const quad=(x0,z0,x1,z1,y,repeat)=>{const g=new THREE.PlaneGeometry(x1-x0,z1-z0).rotateX(-Math.PI/2).translate((x0+x1)/2,y,(z0+z1)/2).toNonIndexed(),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,p.getX(i)/repeat,-p.getZ(i)/repeat);return g};
 const plain=finishPlane('concrete',4);
 const pavers=add(new THREE.Mesh(raised.isEmpty()?plain:mergeGeometries([plain,quad(raised.min.x-.4,raised.min.z-.4,raised.max.x+.4,raised.max.z+.4,P-.002,4)]),new THREE.MeshStandardMaterial({map:membraneTexture(),roughness:.9,depthWrite:false,...OVER})),false);
 pavers.renderOrder=1;
 const deckTex=deckTextures();
 // The model's wood strips along the towers overlap the concrete zone, so the teak copy sits on its
 // own layer above the pavers (higher and pulled harder), otherwise the two stripe through each other.
 const stripMat=new THREE.MeshStandardMaterial({map:deckTex.map,bumpMap:deckTex.bumpMap,bumpScale:.018,roughnessMap:deckTex.roughnessMap,roughness:.78,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-32});
 const F=P+.015,wood=finishPlane('wood',2);wood.translate(0,.015,0);   // F — the top of the teak
 const strip=mergeGeometries([wood,quad(RX1,RZ0,X1+.3,RZ1,F,2),quad(RX0,RZ1,X1+.3,Z1+.3,F,2)]);
 add(new THREE.Mesh(strip,stripMat),false).renderOrder=2;

 // ── Instanced boxes: the machinery of the roof.
 const MAX_BOX=96,boxes=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.76,metalness:.08}),MAX_BOX);
 let bn=0;const frame=new THREE.Object3D(),part=new THREE.Object3D(),m4=new THREE.Matrix4();
 // Box in a local frame: centre (x,y,z) relative to frame, size, colour, optional tilt about x.
 const putBox=(x,y,z,sx,sy,sz,color,tilt=0)=>{if(bn>=MAX_BOX)return;
  part.position.set(x,y,z);part.rotation.set(tilt,0,0);part.scale.set(sx,sy,sz);part.updateMatrix();
  boxes.setMatrixAt(bn,m4.multiplyMatrices(frame.matrix,part.matrix));boxes.setColorAt(bn++,col.set(color));};
 const setFrame=(x,y,z,yaw=0)=>{frame.position.set(x,y,z);frame.rotation.set(0,yaw,0);frame.scale.set(1,1,1);frame.updateMatrix()};

 // Lights (emissive strips #ffcf87), warm floor pools, and soft baked contact shadows.
 const lightBoxes=[],pools=[],shadows=[];
 const lamp=(x,y,z,sx,sy,sz)=>lightBoxes.push([x,y,z,sx,sy,sz]);
 const putShadow=(x,y,z,sx,sz,yaw=0)=>shadows.push([x,y+.014,z,sx,sz,yaw]);

 // ── Furniture (js/terrace-furniture.js) and plants (js/terrace-plants.js)
 const kit=createTerraceKit({light}),{plant,finish:finishPlants}=createTerracePlants({light}),cypresses=[],trees=[];
 const {charcoal:CHARCOAL}=PAINT;

 // A trough and what grows in it along its length. low — kinds of the low planting in turn; trees and spires — places along it, m.
 const HUES=[0xf3ece6,0xd9a3bd,0xb79ad0];
 function planter(x,z,len,wid,yaw,base,{h=.55,low=['hedge','box','hedge','grass'],trees:tall=[],spires=[],kind='deciduous',height=3.9,lights=true}={}){
  const top=kit.trough(x,base,z,len,wid,yaw,h,CHARCOAL),c=Math.cos(yaw),s=Math.sin(yaw),world=(l,w)=>[x+l*c+w*s,z-l*s+w*c];
  const put=(kind,l,w,...size)=>{const [px,pz]=world(l,w);plant(kind,px,top,pz,...size)};
  const n=Math.max(2,Math.round(len/.62)),deep=(wid-.36)/2;
  for(let i=0;i<n;i++){
   const l=-len/2+.34+i*(len-.68)/(n-1),k=low[i%low.length],w=(rand()-.5)*deep*.8;
   if([...tall,...spires].some(t=>Math.abs(t-l)<.4))continue;
   if(k==='grass')put('grass',l,w,.95+rand()*.3,.85+rand()*.3);
   else if(k==='box')put('box',l,w,.62+rand()*.14,.60+rand()*.12);
   else put('hedge',l,w,.72+rand()*.16,.80+rand()*.2);
  }
  // Flowers along both edges, two or three of a colour together.
  if(wid>.8)for(const side of [-1,1]){const f=Math.round(len/.5);let hue=rand()*3|0;
   for(let i=0;i<f;i++){if(i%3===0)hue=(hue+1)%3;if(rand()<.12)continue;const l=-len/2+.26+i*(len-.52)/(f-1),w=side*(deep-.02),sz=.36+rand()*.12;put('box',l,w,sz*.95,sz*.62);put('bloom',l,w,sz,sz*.72,HUES[hue])}}
  for(const l of spires){const [wx,wz]=world(l,0);cypresses.push([wx,top,wz,1.45+rand()*.3]);pools.push([wx,top+.03,wz,1.3])}
  for(const l of tall){const [tx,tz]=world(l,0);trees.push({x:tx,y:top-.02,z:tz,height:height+rand()*.7,kind,rotation:rand()*6.28});pools.push([tx,top+.03,tz,1.5])}
  putShadow(x,base,z,len+.35,wid+.35,yaw);
  // A continuous warm strip along the foot of the trough on the side of the garden.
  if(lights){
   const [lx,lz]=world(0,wid/2+.02);
   lamp(lx,base+.06,lz,(len-.2)*Math.abs(c)+.035*Math.abs(s),.038,(len-.2)*Math.abs(s)+.035*Math.abs(c));
   for(let l=-len/2+1;l<len/2;l+=2){const [px,pz]=world(l,wid/2+.5);pools.push([px,base,pz,2.0])}
  }
 }

 // ── Beds along the two street parapets: a tree, two cypress spires, a tree… (the render of the roof from the street).
 const STREET=['box','grass','box','hedge','box'],SEG=7.2;
 function bed(ax,az,bx,bz,yaw){
  const len=Math.hypot(bx-ax,bz-az),n=Math.round(len/SEG),seg=len/n;
  for(let i=0;i<n;i++){
   const t=(i+.5)/n,x=ax+(bx-ax)*t,z=az+(bz-az)*t;
   planter(x,z,seg-.02,BED,yaw,P,{low:STREET,trees:[-seg/3],spires:[0,seg/3],height:4.3,lights:false});
  }
 }
 bed(RX0+.6,RZ0-BED/2,XA-1,RZ0-BED/2,0);
 bed(RX0-BED/2,ZB-1.4,RX0-BED/2,RZ0+.2,Math.PI/2);
 // Dark troughs of burgundy shrubs and flowers between the roof and the strips, small trees among them (scale model).
 const runA=RZ1-RZ0,runB=RX1-RX0;
 for(let i=0;i<4;i++)planter(RX1+TROUGH/2,RZ0+runA*(i+.5)/4,runA/4-.02,TROUGH,Math.PI/2,P,{trees:i===1||i===3?[runA/8-1]:[]});
 for(let i=0;i<3;i++)planter(RX0+runB*(i+.5)/3,RZ1+TROUGH/2,runB/3-.02,TROUGH,0,P,{});
 planter(RX1+TROUGH/2,RZ1+TROUGH/2,TROUGH+.3,TROUGH+.3,0,P,{trees:[0],lights:false});

 // ── The flat roof: low ventilation boxes, the cooling unit on its plinth, a duct (places — the photo of the scale model).
 {
  const WHITE=0xe3e5e6,GREY=0xaeb3b8,DARK=0x4c5157,spot=(u,v)=>[RX0+u*runB,RZ0+v*runA];
  setFrame(0,0,0);if(!raised.isEmpty())putBox((raised.min.x+raised.max.x)/2,Y-.03,(raised.min.z+raised.max.z)/2,raised.max.x-raised.min.x+.8,.06,raised.max.z-raised.min.z+.8,GREY);
  for(const [u,v,along] of [[.79,.79,1],[.55,.86,0],[.76,.44,1],[.53,.33,0],[.2,.82,1],[.23,.33,1],[.24,.09,0],[.09,.14,1],[.9,.62,1]]){
   const [x,z]=spot(u,v);setFrame(x,P,z,along?Math.PI/2:0);
   putBox(0,.08,0,1.9,.16,.9,GREY);putBox(0,.36,0,1.75,.4,.76,DARK);putBox(0,.6,0,2.1,.1,1.08,WHITE);for(const s of [-1,1])putBox(0,.36,s*.385,1.6,.05,.03,WHITE);
   putShadow(x,P,z,2.5,1.5,along?Math.PI/2:0);
  }
  const [ux,uz]=spot(.46,.6);setFrame(ux,P,uz);
  putBox(0,.12,0,3.6,.24,2.5,WHITE);putBox(0,.95,0,2.3,1.42,1.6,0xf0f1f1);putBox(0,.95,.81,2.0,1.1,.03,DARK);putBox(0,.95,-.81,2.0,1.1,.03,DARK);for(let i=0;i<6;i++)for(const s of [-1,1])putBox(0,.5+i*.18,s*.835,2.0,.05,.03,WHITE);
  for(const s of [-.55,.55]){const fan=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.12,24),new THREE.MeshStandardMaterial({color:DARK,roughness:.6,metalness:.3}));fan.position.set(ux+s,P+1.71,uz);add(fan)}
  putShadow(ux,P,uz,4.2,3.1);
  const [dx,dz]=spot(.76,.09);setFrame(dx,P,dz);
  putBox(0,.6,0,1.5,1.2,1.5,WHITE);putBox(-1.9,.32,.1,2.4,.42,.5,GREY);putBox(-3.1,.32,.95,.5,.42,2.2,GREY);for(const x of [-1.2,-2.5])putBox(x,.06,.1,.12,.12,.6,DARK);putShadow(dx,P,dz,2,2);
 }

 // ── Pergolas: aluminium with a timber soffit (render-09), warm LED strips round the inside.
 function pergola(cx,cz,lx,lz,h=2.8){
  kit.pergola(cx,F,cz,lx,lz,h);const hx=lx/2,hz=lz/2,p=.15;
  for(const sz of [-1,1])lamp(cx,F+h-.02,cz+sz*(hz-p-.03),lx-2*p,.04,.045);
  for(const sx of [-1,1])lamp(cx+sx*(hx-p-.03),F+h-.02,cz,.045,.04,lz-2*p);
  pools.push([cx,F,cz,Math.min(lx,lz)*1.2]);
 }
 // ── Furniture after render-09. The back of a sofa stands at its +z, the head of a lounger at −z.
 const sofa=(x,z,yaw,len,...pillows)=>{kit.sofa(x,F,z,yaw,len,pillows.length?pillows:undefined);putShadow(x,F,z,len+.35,1.25,yaw)};
 const table=(x,z,yaw,lx,lz)=>{const {top}=kit.coffeeTable(x,F,z,yaw,lx,lz);plant('succulent',x+.06*Math.cos(yaw),top+.085,z-.06*Math.sin(yaw),1,1);putShadow(x,F,z,lx+.3,lz+.3,yaw)};
 const TOWELS=[PAINT.green,PAINT.terra,PAINT.slate];let nth=0;
 const lounger=(x,z,yaw)=>{nth++;kit.lounger(x,F,z,yaw,nth%2?TOWELS[(nth>>1)%3]:0,nth);putShadow(x,F,z,1.0,2.25,yaw)};
 const fern=(x,z)=>{plant('fern',x,kit.stand(x,F,z),z,1.05,1);putShadow(x,F,z,.7,.7)};
 const potted=(kind,x,z,k=1)=>{plant(kind,x,kit.pot(x,F,z,.27*k,.46*k),z,1.05*k,1.05*k);putShadow(x,F,z,.85*k,.85*k)};
 const cocoon=(x,z,yaw)=>{kit.cocoon(x,F,z,yaw);putShadow(x,F,z,1.3,1.3)};
 // A lounge corner and a dining table; `wall` — the direction (0 or π/2 turn) of the tower behind them.
 const lounge=(x,z,turn,a,b)=>{const w=(l,d)=>[x+l*Math.cos(turn)+d*Math.sin(turn),z-l*Math.sin(turn)+d*Math.cos(turn)];
  sofa(...w(0,1.2),turn,2.4,a,b);for(const o of [-.55,.42])sofa(...w(-1.62,-.3+o),turn-Math.PI/2,.86,o>0?b:a);table(...w(.1,-.1),turn,1.4,.9);fern(...w(1.6,-1.3));potted('paddle',...w(1.65,1.35),.9)};
 const dining=(x,z,turn)=>{const {lamps,bowl}=kit.dining(x,F,z,turn,3);for(const [lx,y,lz] of lamps)lamp(lx,y+.085,lz,.022,.045,.022);plant('succulent',x,bowl+.07,z,.74,.9);putShadow(x,F,z,turn?2.4:3.7,turn?3.7:2.4)};

 // Along tower А four pergolas in a row, along tower Б two; a flowering tree and white parasols between them.
 const ax=(RX1+TROUGH+XA)/2+.55,LX=4.2,LZ=4.3,bz=(RZ1+TROUGH+ZB)/2+.55,quarter=(ZA-.6-RZ0)/4,rowA=[0,1,2,3].map(i=>RZ0+quarter*(i+.5));
 rowA.forEach((z,i)=>{pergola(ax,z,LX,LZ);if(i%2)dining(ax,z,Math.PI/2);else lounge(ax,z,Math.PI/2,PAINT.slate,PAINT.green)});
 const rowB=[RX0+runB*.24,RX0+runB*.74];
 pergola(rowB[0],bz,LZ,LX-.4);lounge(rowB[0],bz-.1,0,PAINT.green,PAINT.terra);
 pergola(rowB[1],bz,LZ,LX-.4);dining(rowB[1],bz,0);
 const gap=(i,k=.5)=>rowA[i]+(rowA[i+1]-rowA[i])*k;
 planter(ax+.9,gap(1),2.2,1.3,0,F-.005,{trees:[0],kind:'blossom',height:4.1});
 planter((rowB[0]+rowB[1])/2,bz+.7,2.2,1.3,0,F-.005,{trees:[0],kind:'blossom',height:4.1});
 for(const [i,x] of [[0,ax],[2,ax]]){lounger(x-.7,gap(i),Math.PI/2);cocoon(x+1.3,gap(i),i?-1.2:-1.9)}
 // White square parasols with a sun lounger or two beneath.
 const parasols=[[rowB[0]-3.9,bz+.35],[rowB[1]+4.1,bz+.35]].filter(([x,z])=>free(x,z,1.1)),cloth=new THREE.MeshStandardMaterial({color:0xf1ede4,roughness:.9,side:THREE.DoubleSide});
 if(parasols.length){
  const top=new THREE.ConeGeometry(1.85,.5,4,1,true).rotateY(Math.PI/4),pole=new THREE.CylinderGeometry(.035,.035,2.55,10),foot=new THREE.CylinderGeometry(.34,.36,.09,20),metal=new THREE.MeshStandardMaterial({color:0x5a5f63,metalness:.5,roughness:.45});
  for(const [g,material,y] of [[top,cloth,2.62],[pole,metal,1.28],[foot,metal,.05]]){const mesh=new THREE.InstancedMesh(g,material,parasols.length);parasols.forEach(([x,z],i)=>{dummy.position.set(x,F+y,z);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)});add(mesh)}
  for(const [x,z] of parasols){for(const o of [-.75,.75])if(free(x+o,z,.9))lounger(x+o,z,0);putShadow(x,F,z,2.6,2.6)}
 }

 const shrubGeo=createShrubGeometry();
 // Layered organic thujas / cypresses (multi-lobe InstancedMesh with scale, rotation & colour variation).
 const cyMesh=new THREE.InstancedMesh(shrubGeo,shrubMaterial({}),Math.max(1,cypresses.length*3));
 let cyi=0;
 cypresses.forEach(([x,y,z,s])=>{
  for(const [dy,rx,ry] of [[.55,.36,.68],[1.22,.28,.64],[1.80,.19,.52]]){
   dummy.position.set(x+(rand()-.5)*.05,y+dy*s,z+(rand()-.5)*.05);
   dummy.rotation.set((rand()-.5)*.14,rand()*6.28,(rand()-.5)*.14);
   dummy.scale.set(rx*s,ry*s,rx*s);dummy.updateMatrix();
   cyMesh.setMatrixAt(cyi,dummy.matrix);
   cyMesh.setColorAt(cyi++,col.set(0x2e5237).multiplyScalar(.84+rand()*.32));
  }
 });
 cyMesh.count=cyi;add(cyMesh,true);

 const {meshes:crowns}=createTrees(group,trees,{spread:1.05});
 for(const mesh of crowns)if(mesh.userData.treeKind==='blossom'){for(let i=0;i<mesh.count;i++)mesh.setColorAt(i,col.setRGB(1.35,.5,.98));mesh.instanceColor.needsUpdate=true}   // raspberry pink, as in the yard
 finishPlants(add);kit.finish(add);

 boxes.count=bn;add(boxes);

 // Soft baked contact shadows under terrace sofas, tables, loungers & planters (1 instanced draw call).
 if(shadows.length){
  const shMat=new THREE.MeshBasicMaterial({map:contactShadowTexture(),transparent:true,opacity:.46,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-7,polygonOffsetUnits:-36});
  const shMesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),shMat,shadows.length);
  shadows.forEach(([x,y,z,sx,sz,yaw],i)=>{dummy.position.set(x,y,z);dummy.rotation.set(0,yaw,0);dummy.scale.set(sx,1,sz);dummy.updateMatrix();shMesh.setMatrixAt(i,dummy.matrix)});
  shMesh.renderOrder=2;add(shMesh,false);
 }

 // ── Evening light: warm #ffcf87 emissive LED strips and additive light pools (0 real PointLights).
 const lightMat=new THREE.MeshStandardMaterial({color:0xfff3de,emissive:0xffcf87,emissiveIntensity:0});
 const lights=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),lightMat,Math.max(1,lightBoxes.length));
 lightBoxes.forEach(([x,y,z,sx,sy,sz],i)=>{dummy.position.set(x,y,z);dummy.rotation.set(0,0,0);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();lights.setMatrixAt(i,dummy.matrix)});
 lights.count=lightBoxes.length;add(lights,false);
 const poolMat=new THREE.MeshBasicMaterial({map:glowTexture(),color:0xffcf87,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-40});  // above the overlays
 const poolMesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),poolMat,Math.max(1,pools.length));
 pools.forEach(([x,y,z,s],i)=>{dummy.position.set(x,y+.012,z);dummy.rotation.set(-Math.PI/2,0,0);dummy.scale.set(s,s,1);dummy.updateMatrix();poolMesh.setMatrixAt(i,dummy.matrix)});
 poolMesh.count=pools.length;poolMesh.renderOrder=2;add(poolMesh,false);
 poolMesh.visible=false;

 function setNight(s){
  lightMat.emissiveIntensity=.08+3.6*s;
  poolMat.opacity=.72*s;poolMesh.visible=s>.01;
 }
 return {setNight};
}
