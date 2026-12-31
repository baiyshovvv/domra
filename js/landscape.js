// Demonstrative site: ground, road, courtyard, trees, shrubs, flowers, benches and lamps.
// Placed OUTSIDE the supplied building footprint. Not an exact master plan.
import * as THREE from 'three';
import {createTrees} from './trees.js';
import {createShrubGeometry,shrubMaterial} from './shrub-geometry.js';
import {streetEdgeClearance} from './surroundings.js';
import {STREET_EXITS} from './streetscape.js';
import {groundDetail,groundLayer} from './detail-noise.js';
import {onSeason,snowOn} from './season.js';

// Layby exits of js/streetscape.js cut through the street planting beds.
const inExit=(x,z,pad=0)=>STREET_EXITS.some(([x0,x1,z0,z1])=>x>x0-pad&&x<x1+pad&&z>z0-pad&&z<z1+pad);
// The south side and most of the east side are lawns of js/street-green.js.
const onLawn=(x,z)=>z<-49||x<-41&&z<35;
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
 let s=104729;const r=()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296};
 return canvasTexture(512,(context,size)=>{
  context.fillStyle='#9e998e';context.fillRect(0,0,size,size);
  const tileW=64,tileH=32;
  for(let row=0;row<size/tileH;row++)for(let column=-1;column<size/tileW+1;column++){
   const x=column*tileW+(row%2?tileW/2:0),y=row*tileH;
   const light=172+Math.floor(r()*28),warm=Math.floor((r()-.5)*10);
   context.fillStyle=`rgb(${light+warm},${light-3+Math.floor(warm*.5)},${light-11})`;context.fillRect(x+1.5,y+1.5,tileW-3,tileH-3);
   context.fillStyle='rgba(255,252,246,.07)';context.fillRect(x+2,y+2,tileW-4,1.5);
  }
  for(let i=0;i<1500;i++){context.fillStyle=r()<.5?'rgba(255,255,255,.04)':'rgba(25,22,18,.045)';context.fillRect(r()*size,r()*size,2,2)}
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
 // A centimetre or three short of the exits: their ends in one plane with the drive's edge flickered.
 for(const x of [-42.5,42.5]){const from=x<0?35:-60;for(const [a,b] of openSpans(-51,51,x,false))if(a>=from)planeBox(x,(a+b)/2,2.5,b-a-.02,stone,0.01);for(const [a,b] of openSpans(-48,48,x,false))if(a>=from)planeBox(x,(a+b)/2,1.65,b-a-.06,soil,0.08)}
 for(const z of [51.5]){for(const [a,b] of openSpans(-40.5,40.5,z,true))planeBox((a+b)/2,z,b-a-.02,2.5,stone,0.01);for(const [a,b] of openSpans(-38.5,38.5,z,true))planeBox((a+b)/2,z,b-a-.06,1.65,soil,0.08)}

 // Deterministic random: the call order below defines the layout, keep it stable.
 let seed=123456;function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 const shrubsMat=shrubMaterial({cover:.8,dry:.5,scale:3});
 // Street trees belong in the existing perimeter planting beds, beyond the
 // OSM carriageway and its estimated sidewalk. Skip tight junction corners.
 // Courtyard planting is owned by courtyard.js and remains untouched.
 const treeCandidates=[];
 for(const z of [-40,-24,-8,8,24,40])treeCandidates.push({x:-42.5,z,kind:'deciduous'});
 for(const [i,x] of [-34,-17,0,17,34].entries())treeCandidates.push({x,z:-51.5,kind:i===2?'blossom':'deciduous'});
 for(const z of [-38,-16,14])treeCandidates.push({x:42.5,z,kind:'deciduous'});
 for(const [i,x] of [-35,-18,0,18].entries())treeCandidates.push({x,z:51.5,kind:i===0?'conifer':'deciduous'});
 const treePositions=treeCandidates.filter(p=>streetEdgeClearance(p.x,p.z)>=2&&!inExit(p.x,p.z,1.5)&&!onLawn(p.x,p.z)).map(p=>({
  ...p,height:7.5+rand()*1.6
 }));
 const treeStats=createTrees(visualGroup,treePositions);
 visualGroup.userData.streetTreeStats=treeStats;
 visualGroup.userData.streetTreePositions=treePositions;
 const dummy=new THREE.Object3D();
 const palette=[0x496c48,0x678254,0x75925f,0x496851,0x879c68,0x607850];

 // Low clipped hedges and patches of flowers without thousands of draw calls.
 const bushGeo=createShrubGeometry();
 const bushes=new THREE.InstancedMesh(bushGeo,shrubsMat,450);let bushIdx=0;
 for(let i=0;i<100;i++){
  const side=i%4;let x,z;
  if(side<2){x=side===0?-42.5:42.5;z=-48+rand()*96;}
  else{x=-40+rand()*80;z=side===2?-51.5:51.5;}
  const size=.35+rand()*.4;dummy.position.set(x+(rand()-.5)*1.2,size*.85,z+(rand()-.5)*1.2);dummy.scale.set(size*1.45,size,size*1.45);dummy.rotation.set(0,rand()*6.28,0);dummy.updateMatrix();
  const color=new THREE.Color(palette[Math.floor(rand()*palette.length)]);   // rand() order kept: the layout of the other bushes stays
  if(inExit(dummy.position.x,dummy.position.z,.6)||onLawn(dummy.position.x,dummy.position.z))continue;
  bushes.setMatrixAt(bushIdx,dummy.matrix);bushes.setColorAt(bushIdx,color);bushIdx++;
 }
 bushes.count=bushIdx;bushes.instanceMatrix.needsUpdate=true;bushes.receiveShadow=true;visualGroup.add(bushes);
 const flowerGeo=new THREE.DodecahedronGeometry(.13,0),flowerMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.85});
 const flowers=new THREE.InstancedMesh(flowerGeo,flowerMat,220);
 const petals=[0xe3c1c3,0xf0dfd0,0xcd9fbc,0xe9d8a0,0xd89ba0,0xbac4dc];
 for(let i=0;i<220;i++){
  const side=i%4;let x,z;
  if(side<2){x=(side===0?-42.5:42.5)+(rand()-.5)*1.2;z=-47+rand()*94;}
  else{x=-39+rand()*78;z=(side===2?-51.5:51.5)+(rand()-.5)*1.2;}
  dummy.position.set(x,.25+rand()*.38,z);let t=.65+rand()*.9;if(inExit(x,z,.4)||onLawn(x,z))t=0;dummy.scale.set(t,t,t);dummy.rotation.set(rand(),rand()*6.28,0);dummy.updateMatrix();flowers.setMatrixAt(i,dummy.matrix);flowers.setColorAt(i,new THREE.Color(petals[Math.floor(rand()*petals.length)]));
 }
 flowers.instanceMatrix.needsUpdate=true;visualGroup.add(flowers);onSeason(s=>{flowers.visible=s.leaf.value>.5});

 // Instanced benches & perimeter street lamps (saves ~15 draw calls vs individual meshes).
 const blackMetal=new THREE.MeshStandardMaterial({color:0x343e3a,metalness:.6,roughness:.4});
 const warmWood=new THREE.MeshStandardMaterial({color:0xa9855e,roughness:.76});
 const benchSpots=[[-14,-42.6,0],[-32,45,0]];
 const bSeats=new THREE.InstancedMesh(new THREE.BoxGeometry(2.4,.05,.105),warmWood,benchSpots.length*4);
 const bBacks=new THREE.InstancedMesh(new THREE.BoxGeometry(2.4,.105,.045),warmWood,benchSpots.length*3);
 const bLegs=new THREE.InstancedMesh(new THREE.BoxGeometry(.06,.46,.46),blackMetal,benchSpots.length*4);
 const bp=new THREE.Object3D(),bl=new THREE.Object3D(),bm=new THREE.Matrix4();
 benchSpots.forEach(([x,z,rot],i)=>{
  bp.position.set(x,0,z);bp.rotation.set(0,rot,0);bp.scale.set(1,1,1);bp.updateMatrix();
  const putB=(m,idx,lx,ly,lz,deep=1)=>{bl.position.set(lx,ly,lz);bl.rotation.set(0,0,0);bl.scale.set(1,1,deep);bl.updateMatrix();m.setMatrixAt(idx,bm.multiplyMatrices(bp.matrix,bl.matrix))};
  for(let q=0;q<4;q++)putB(bSeats,i*4+q,0,.46,.19-q*.125);for(let q=0;q<3;q++)putB(bBacks,i*3+q,0,.60+q*.135,-.265-q*.02);
  for(const [q,lx] of [-1,1].entries()){putB(bLegs,i*4+q,lx,.205,0);putB(bLegs,i*4+2+q,lx,.69,-.32,.1)}   // the upper pieces stand behind the back
 });
 bSeats.castShadow=bBacks.castShadow=true;visualGroup.add(bSeats,bBacks,bLegs);

 const lampMetal=new THREE.MeshStandardMaterial({color:0x49545a,metalness:.7,roughness:.3});
 const lampGlass=new THREE.MeshStandardMaterial({color:0xffefc7,emissive:0xffca73,emissiveIntensity:.65});
 const lampBulbs=[lampGlass];
 const lampZ=[-35,0,35];
 const lPoles=new THREE.InstancedMesh(new THREE.CylinderGeometry(.075,.13,5.5,8),lampMetal,lampZ.length);
 const lHeads=new THREE.InstancedMesh(new THREE.BoxGeometry(.75,.13,.36),lampMetal,lampZ.length);
 const lBulbs=new THREE.InstancedMesh(new THREE.BoxGeometry(.5,.055,.25),lampGlass,lampZ.length);
 lampZ.forEach((z,i)=>{
  dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);
  dummy.position.set(37,2.75,z);dummy.updateMatrix();lPoles.setMatrixAt(i,dummy.matrix);
  dummy.position.set(37.29,5.5,z);dummy.updateMatrix();lHeads.setMatrixAt(i,dummy.matrix);
  dummy.position.set(37.31,5.42,z);dummy.updateMatrix();lBulbs.setMatrixAt(i,dummy.matrix);
 });
 lPoles.castShadow=true;visualGroup.add(lPoles,lHeads,lBulbs);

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
 // They stand in the scene from the start: the number of spotlights is part of every shader, and those are built while the building loads.
 const facadeLights=[0,1].map(()=>{const lamp=new THREE.SpotLight(0xffd3a1,0,36,Math.PI/7,.85,2);lamp.castShadow=false;visualGroup.add(lamp,lamp.target);return lamp});
 function createFacadeLights(box){
  const size=box.getSize(new THREE.Vector3());
  const faceZ=box.min.z-4;
  [.27,.73].forEach((fraction,i)=>{
   const x=box.min.x+size.x*fraction;
   const lamp=facadeLights[i];
   lamp.position.set(x,.7,faceZ);
   lamp.target.position.set(x,Math.min(size.y*.22,14),box.min.z+1);
  });
 }

 return {pavementMat,lamps:lampZ.map(z=>[37.31,5.38,z,1]),groundMaterial,roadMat,lampBulbs,eveningLights,facadeLights,createFacadeLights};
}
