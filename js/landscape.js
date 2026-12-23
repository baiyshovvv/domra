// Demonstrative site: ground, road, courtyard, trees, shrubs, flowers, benches and lamps.
// Placed OUTSIDE the supplied building footprint. Not an exact master plan.
import * as THREE from 'three';
import {createTrees} from './trees.js';
import {streetEdgeClearance} from './surroundings.js';
import {STREET_EXITS} from './streetscape.js';
import {groundDetail,groundLayer} from './detail-noise.js';
import {onSeason,snowOn} from './season.js';

// Layby exits of js/streetscape.js cut through the street planting beds.
const inExit=(x,z,pad=0)=>STREET_EXITS.some(([x0,x1,z0,z1])=>x>x0-pad&&x<x1+pad&&z>z0-pad&&z<z1+pad);
// Pieces of [a0,a1] left after removing the exit spans that cross a bed (other axis at c).
function openSpans(a0,a1,c,alongX){
 let spans=[[a0,a1]];
 for(const [x0,x1,z0,z1] of STREET_EXITS){
  const [lo,hi,c0,c1]=alongX?[x0,x1,z0,z1]:[z0,z1,x0,x1];if(c<c0||c>c1)continue;
  spans=spans.flatMap(([a,b])=>hi<=a||lo>=b?[[a,b]]:[[a,lo],[hi,b]].filter(([p,q])=>q-p>.3));
 }
 return spans;
}

function canvasTexture(size,paint,repeatX,repeatY){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 const context=canvas.getContext('2d');paint(context,size);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(repeatX,repeatY);
 texture.anisotropy=4;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;
 return texture;
}

function grassTexture(){
 let seed=7301;const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
 return canvasTexture(256,(context,size)=>{
  context.fillStyle='#f7f9f4';context.fillRect(0,0,size,size);
  for(let i=0;i<1800;i++){
   const tone=215+Math.floor(rand()*10),alpha=.025+rand()*.04;
   context.fillStyle=`rgba(${tone-6},${tone},${tone-9},${alpha})`;
   const x=rand()*size,y=rand()*size;context.fillRect(x,y,.5+rand()*1.2,.5+rand()*2.3);
  }
 },.2,.2);
}

function paverTexture(){
 return canvasTexture(512,(context,size)=>{
  context.fillStyle='#bdb9ad';context.fillRect(0,0,size,size);
  const tileW=64,tileH=32;
  for(let row=0;row<size/tileH;row++)for(let column=-1;column<size/tileW+1;column++){
   const x=column*tileW+(row%2?tileW/2:0),y=row*tileH;
   const light=184+((row*11+column*7)%9);
   context.fillStyle=`rgb(${light},${light-3},${light-10})`;context.fillRect(x+1,y+1,tileW-2,tileH-2);
  }
 },22,26.5);
}

export function createLandscape(visualGroup){
 // ── Ground surfaces use ShapeGeometry with cut-outs so that no two planes overlap.
 // ── This eliminates z-fighting regardless of camera distance or near/far range.

 // Continuous terrain under the OSM street strips from surroundings.js.
 // The old rectangular road ring was an invented street layout.
 const lawnOuter=new THREE.Shape();lawnOuter.moveTo(-3000,-3000);lawnOuter.lineTo(3000,-3000);lawnOuter.lineTo(3000,3000);lawnOuter.lineTo(-3000,3000);lawnOuter.closePath();
 // Inside 1945 m the ground is js/outskirts.js (one surface from the site to the foothills); this plane is only the far rim.
 lawnOuter.holes.push(new THREE.Path().absarc(0,0,1945,0,Math.PI*2,true));
 const groundMaterial=snowOn(groundDetail(new THREE.MeshStandardMaterial({color:0x8b9b78,map:grassTexture(),roughness:.98})),{dry:.6});
 const ground=new THREE.Mesh(new THREE.ShapeGeometry(lawnOuter,96),groundMaterial);ground.rotation.x=-Math.PI/2;ground.position.y=-.05;ground.receiveShadow=true;visualGroup.add(ground);

 // Retain this material in the daylight interface; the lead can pass its
 // changing colour to the OSM street material when integrating the module.
 const roadMat=new THREE.MeshStandardMaterial({color:0x717a78,roughness:.96});
 // Courtyard pavement stays at its established footprint.
 const pavementMat=groundLayer(new THREE.MeshStandardMaterial({color:0xffffff,map:paverTexture(),roughness:.94}),3);
 const pavement=new THREE.Mesh(new THREE.PlaneGeometry(88,106),pavementMat);pavement.rotation.x=-Math.PI/2;pavement.position.y=-.03;pavement.receiveShadow=true;visualGroup.add(pavement);

 // Concrete edges and landscaped planting beds, raised above the pavement (Y=-0.03).
 const stone=new THREE.MeshStandardMaterial({color:0xe0d8c7,roughness:.85});
 const soil=snowOn(new THREE.MeshStandardMaterial({color:0x4a5143,roughness:1}),{cover:.95,scale:3});
 function planeBox(x,z,w,d,material,y=0.01){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,.10,d),material);mesh.position.set(x,y,z);mesh.castShadow=false;mesh.receiveShadow=true;visualGroup.add(mesh);return mesh}
 for(const x of [-42.5,42.5]){for(const [a,b] of openSpans(-51,51,x,false))planeBox(x,(a+b)/2,2.5,b-a,stone,0.01);for(const [a,b] of openSpans(-48,48,x,false))planeBox(x,(a+b)/2,1.65,b-a,soil,0.08)}
 for(const z of [-51.5,51.5]){for(const [a,b] of openSpans(-40.5,40.5,z,true))planeBox((a+b)/2,z,b-a,2.5,stone,0.01);for(const [a,b] of openSpans(-38.5,38.5,z,true))planeBox((a+b)/2,z,b-a,1.65,soil,0.08)}

 // Deterministic random: the call order below defines the layout, keep it stable.
 let seed=123456;function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 const shrubsMat=snowOn(new THREE.MeshStandardMaterial({color:0x496a4b,roughness:.93}),{cover:.8,dry:.5,scale:3});
 // Street trees belong in the existing perimeter planting beds, beyond the
 // OSM carriageway and its estimated sidewalk. Skip tight junction corners.
 // Courtyard planting is owned by courtyard.js and remains untouched.
 const treeCandidates=[];
 for(const z of [-40,-24,-8,8,24,40])treeCandidates.push({x:-42.5,z,kind:'deciduous'});
 for(const [i,x] of [-34,-17,0,17,34].entries())treeCandidates.push({x,z:-51.5,kind:i===2?'blossom':'deciduous'});
 for(const z of [-38,-16,14])treeCandidates.push({x:42.5,z,kind:'deciduous'});
 for(const [i,x] of [-35,-18,0,18].entries())treeCandidates.push({x,z:51.5,kind:i===0?'conifer':'deciduous'});
 const treePositions=treeCandidates.filter(p=>streetEdgeClearance(p.x,p.z)>=2&&!inExit(p.x,p.z,1.5)).map(p=>({
  ...p,height:7.5+rand()*1.6
 }));
 const treeStats=createTrees(visualGroup,treePositions);
 visualGroup.userData.streetTreeStats=treeStats;
 visualGroup.userData.streetTreePositions=treePositions;
 const dummy=new THREE.Object3D();
 const palette=[0x496c48,0x678254,0x75925f,0x496851,0x879c68,0x607850];

 // Low clipped hedges and patches of flowers without thousands of draw calls.
 const bushGeo=new THREE.IcosahedronGeometry(1,1);
 const bushes=new THREE.InstancedMesh(bushGeo,shrubsMat,450);let bushIdx=0;
 for(let i=0;i<100;i++){
  const side=i%4;let x,z;
  if(side<2){x=side===0?-42.5:42.5;z=-48+rand()*96;}
  else{x=-40+rand()*80;z=side===2?-51.5:51.5;}
  const size=.35+rand()*.4;dummy.position.set(x+(rand()-.5)*1.2,size*.85,z+(rand()-.5)*1.2);dummy.scale.set(size*1.45,size,size*1.45);dummy.rotation.set(0,rand()*6.28,0);dummy.updateMatrix();
  const color=new THREE.Color(palette[Math.floor(rand()*palette.length)]);   // rand() order kept: the layout of the other bushes stays
  if(inExit(dummy.position.x,dummy.position.z,.6))continue;
  bushes.setMatrixAt(bushIdx,dummy.matrix);bushes.setColorAt(bushIdx,color);bushIdx++;
 }
 bushes.count=bushIdx;bushes.instanceMatrix.needsUpdate=true;visualGroup.add(bushes);
 const flowerGeo=new THREE.DodecahedronGeometry(.13,0),flowerMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.85});
 const flowers=new THREE.InstancedMesh(flowerGeo,flowerMat,220);
 const petals=[0xe3c1c3,0xf0dfd0,0xcd9fbc,0xe9d8a0,0xd89ba0,0xbac4dc];
 for(let i=0;i<220;i++){
  const side=i%4;let x,z;
  if(side<2){x=(side===0?-42.5:42.5)+(rand()-.5)*1.2;z=-47+rand()*94;}
  else{x=-39+rand()*78;z=(side===2?-51.5:51.5)+(rand()-.5)*1.2;}
  dummy.position.set(x,.25+rand()*.38,z);let t=.65+rand()*.9;if(inExit(x,z,.4))t=0;dummy.scale.set(t,t,t);dummy.rotation.set(rand(),rand()*6.28,0);dummy.updateMatrix();flowers.setMatrixAt(i,dummy.matrix);flowers.setColorAt(i,new THREE.Color(petals[Math.floor(rand()*petals.length)]));
 }
 flowers.instanceMatrix.needsUpdate=true;visualGroup.add(flowers);onSeason(s=>{flowers.visible=s.leaf.value>.5});

 // Benches and slim area lighting create a more human scale.
 const blackMetal=new THREE.MeshStandardMaterial({color:0x343e3a,metalness:.6,roughness:.4});
 const warmWood=new THREE.MeshStandardMaterial({color:0xa9855e,roughness:.76});
 function bench(x,z,r=0){const b=new THREE.Group();b.position.set(x,0,z);b.rotation.y=r;
  const seat=new THREE.Mesh(new THREE.BoxGeometry(2.7,.17,.78),warmWood);seat.position.y=.5;seat.castShadow=true;b.add(seat);
  const back=new THREE.Mesh(new THREE.BoxGeometry(2.7,.70,.12),warmWood);back.position.set(0,.89,-.35);back.castShadow=true;b.add(back);
  for(const lx of [-1.07,1.07]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.12,.5,.48),blackMetal);leg.position.set(lx,.27,0);b.add(leg)}visualGroup.add(b)}
 bench(-36,-44,1.57);bench(35,44,-1.57);bench(-32,45,0);
 const lampMetal=new THREE.MeshStandardMaterial({color:0x49545a,metalness:.7,roughness:.3});
 const lampGlass=new THREE.MeshStandardMaterial({color:0xffefc7,emissive:0xffca73,emissiveIntensity:.65});
 const lampBulbs=[];
 function lamppost(x,z){const pole=new THREE.Mesh(new THREE.CylinderGeometry(.075,.13,5.5,8),lampMetal);pole.position.set(x,2.75,z);pole.castShadow=true;visualGroup.add(pole);
  const head=new THREE.Mesh(new THREE.BoxGeometry(.75,.13,.36),lampMetal);head.position.set(x+.29,5.5,z);visualGroup.add(head);
  const bulb=new THREE.Mesh(new THREE.BoxGeometry(.5,.055,.25),lampGlass.clone());bulb.position.set(x+.31,5.42,z);visualGroup.add(bulb);lampBulbs.push(bulb.material)}
 for(const z of [-35,0,35])lamppost(37,z);   // the east row gave way to the layby lamps of js/streetscape.js

 // Four warm, shadow-free practical lights for evening atmosphere.
 // Intentionally limited for Intel integrated graphics.
 const eveningLights=[];
 for(const [x,z] of [[-37,-35],[37,-35],[-37,35],[37,35]]){
  const light=new THREE.PointLight(0xffce94,0,24,2);
  light.position.set(x,4.6,z);
  light.castShadow=false;
  visualGroup.add(light);
  eveningLights.push(light);
 }

 // Two architectural accent lights, positioned from actual loaded building bounds.
 const facadeLights=[];
 function createFacadeLights(box){
  const size=box.getSize(new THREE.Vector3());
  const faceZ=box.min.z-4;
  for(const fraction of [.27,.73]){
   const x=box.min.x+size.x*fraction;
   const lamp=new THREE.SpotLight(0xffd3a1,0,36,Math.PI/7,.85,2);
   lamp.position.set(x,.7,faceZ);
   lamp.target.position.set(x,Math.min(size.y*.22,14),box.min.z+1);
   lamp.castShadow=false;
   visualGroup.add(lamp,lamp.target);
   facadeLights.push(lamp);
  }
 }

 return {groundMaterial,roadMat,lampBulbs,eveningLights,facadeLights,createFacadeLights};
}
