// Lightweight OSM urban context. Source and transform: data/osm/README.md.
// © OpenStreetMap contributors, ODbL 1.0.
import * as THREE from 'three';
import data from './surroundings-data.js';
import {createTrees} from './trees.js';
import {createCars} from './cars.js';
import {groundLayer} from './detail-noise.js';
import {wetGround} from './evening.js';
import {createBuildings,cityNight} from './city-buildings.js';
import {createRealHouses,isRealHouse} from './real-houses.js';
import {createNeighbours} from './neighbours.js';
import {streetSurfaces,lineMaterial,WIDTH,PATHS} from './streets.js';
import {createGardens} from './gardens.js';
import {STREET_EXITS} from './streetscape.js';
import {createDistrict,realLook,toBlock,toField,inPark,HALL_PLOT} from './district.js';
import {createUnfinishedHouse,createLandmarks,createStreetHouses,createOffice,UNFINISHED,LANDMARKS,REPLACED,ADDED,STREET_PLOTS,STREET_CARS} from './photo-houses.js';
import {createVelodrome,inVelodrome} from './velodrome.js';
import {createNear} from './near.js';

const SITE={minX:-48,maxX:48,minZ:-55,maxZ:55};
const PATH_TYPES=PATHS;

// Tree trunks are placed beyond the OSM carriageway and its estimated sidewalk.
// Footways inside the DOMRA plot are older OSM geometry; the designed planting
// beds in landscape.js take precedence there.
const roadSegments=[];
for(const road of data.roads){
 const type=road.t.highway;if(PATH_TYPES.has(type))continue;
 const half=(WIDTH[type]??3)/2+(type==='primary'||type==='secondary'?3:1.5);
 for(let i=1;i<road.p.length;i++){
  const a=road.p[i-1],b=road.p[i];
  const midX=(a[0]+b[0])/2,midZ=(a[1]+b[1])/2;
  if(midX>SITE.minX&&midX<SITE.maxX&&midZ>SITE.minZ&&midZ<SITE.maxZ)continue;
  roadSegments.push([a,b,half]);
 }
}
const toEdge=([a,b,half],x,z)=>{
 const dx=b[0]-a[0],dz=b[1]-a[1],length2=dx*dx+dz*dz;
 const t=length2?THREE.MathUtils.clamp(((x-a[0])*dx+(z-a[1])*dz)/length2,0,1):0;
 return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)-half;
};
const nearSegments=createNear(roadSegments,toEdge);
export function streetEdgeClearance(x,z){
 let nearest=Infinity;for(const s of nearSegments(x,z))nearest=Math.min(nearest,toEdge(s,x,z));
 return nearest;
}

function heightFor(tags,id){
 const height=parseFloat(tags.height);
 if(Number.isFinite(height)&&height>1&&height<200)return height;
 const levels=parseFloat(tags['building:levels']);
 if(Number.isFinite(levels)&&levels>0&&levels<60)return levels*3;
 // No measured height: gentle, deterministic massing variation by OSM type.
 // These values are visual estimates, not observed storey heights.
 const offset=(id%5)*.35;
 if(tags.building==='apartments')return 12+offset;
 if(tags.building==='garage')return 2.8+offset*.3;
 if(['school','university','commercial','retail'].includes(tags.building))return 7+offset;
 return 4.5+offset;
}
function bounds(points){
 return {minX:Math.min(...points.map(p=>p[0])),maxX:Math.max(...points.map(p=>p[0])),
  minZ:Math.min(...points.map(p=>p[1])),maxZ:Math.max(...points.map(p=>p[1]))};
}
function intersects(a,b){return a.minX<b.maxX&&a.maxX>b.minX&&a.minZ<b.maxZ&&a.maxZ>b.minZ;}
function meshFrom(target,material){
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(target.position,3));
 if(target.normal.length)geometry.setAttribute('normal',new THREE.Float32BufferAttribute(target.normal,3));
 else geometry.computeVertexNormals();
 if(target.color)geometry.setAttribute('color',new THREE.Float32BufferAttribute(target.color,3));
 const mesh=new THREE.Mesh(geometry,material);mesh.castShadow=false;mesh.receiveShadow=true;
 return mesh;
}
// Parked cars along the kerb of the smaller streets (invented, fixed pattern).
let cs=99;const cr=()=>{cs=(1664525*cs+1013904223)>>>0;return cs/4294967296};
function parkCars(list,type,a,b,width){
 if(!['residential','service','secondary'].includes(type))return;
 const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L;
 for(let t=9;t<L-9;t+=6.5)for(const s of [-1,1]){
  if(cr()>(type==='service'?.1:.24))continue;
  const o=s*(type==='service'?width/2+.6:width/2-1.1),x=a[0]+ux*t-uz*o,z=a[1]+uz*t+ux*o;
  if(x>SITE.minX-22&&x<SITE.maxX+22&&z>SITE.minZ-22&&z<SITE.maxZ+22||Math.hypot(x,z)>420)continue;
  list.push([x,z,-Math.atan2(uz,ux)+(s>0?0:Math.PI)]);
 }
}
// Patched, dusty surface instead of one flat tone.
function worn(m){
 m.customProgramCacheKey=()=>'city-ground-1';
 m.onBeforeCompile=sh=>{
  sh.vertexShader='varying vec2 vG;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vG=(modelMatrix*vec4(transformed,1.)).xz;');
  sh.fragmentShader=`varying vec2 vG;
float gH(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float gN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gH(i),gH(i+vec2(1,0)),f.x),mix(gH(i+vec2(0,1)),gH(i+vec2(1,1)),f.x),f.y);}
`+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=.84+.2*gN(vG*.16)+.12*gN(vG*.9);');
 };
 return m;
}

// Houses nearer than this are real geometry (js/neighbours.js), farther ones — walls with drawn windows.
// The map and the general plan differ by a few metres: the nearest houses stand on our paving. They are moved just outside the plot, metres.
const MOVED={106669114:[3.5,0],106669064:[5.5,0],106655440:[0,24]};
const CLOSE=240,CLOSE_LIGHT=135;
export function createSurroundings(group,{light=false,phone=false,ground}={}){
 const meshes=[];
 // The street north of the complex by the 2026 map: old houses out, the new one in.
 data.buildings=data.buildings.filter(b=>!REPLACED.has(b.id)).concat(ADDED);
 let skippedForSite=0;const list=[],real=[],close=[],gone=new Set();
 for(const b of data.buildings)if(MOVED[b.id])b.p=b.p.map(([x,z])=>[x+MOVED[b.id][0],z+MOVED[b.id][1]]);
 for(const building of data.buildings){
  const p=building.p,t=building.t;
  if(t['addr:housenumber']==='113'||intersects(bounds(p),SITE)&&!MOVED[building.id]){skippedForSite++;gone.add(building);continue;}
  if(isRealHouse(building.id)){real.push(building);continue}
  if(LANDMARKS.has(building.id))continue;
  const h=heightFor(t,building.id),detailed=h<10&&Math.hypot(...[0,1].map(i=>p.reduce((s,q)=>s+q[i],0)/p.length))<(light?CLOSE_LIGHT:CLOSE);
  if(detailed)close.push(building);
  list.push({id:building.id,p,h,seed:building.id>>>0,detailed});
 }
 const inPoly=(x,z,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [xi,zi]=p[i],[xj,zj]=p[j];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c}return c};
 const boxes=data.buildings.filter(b=>!gone.has(b)).map(b=>[bounds(b.p),b.p]);for(const p of [UNFINISHED,...STREET_PLOTS])boxes.push([bounds(p),p]);
 const inSite=(x,z,m)=>x>SITE.minX-m&&x<SITE.maxX+m&&z>SITE.minZ-m&&z<SITE.maxZ+m;
 const boxesAt=createNear(boxes,([b],x,z)=>Math.hypot(Math.max(b.minX-x,0,x-b.maxX),Math.max(b.minZ-z,0,z-b.maxZ)),0);
 const nearHouse=(x,z,m)=>boxesAt(x,z).some(([b,p])=>x>b.minX-m&&x<b.maxX+m&&z>b.minZ-m&&z<b.maxZ+m&&inPoly(x,z,p));
 const city=createBuildings(group,realLook(list),(x,z)=>inSite(x,z,6)||streetEdgeClearance(x,z)<.4||nearHouse(x,z,.5));
 meshes.push(...city.meshes);
 const brick=createRealHouses(real);group.add(brick);meshes.push(brick);
 const homes=createNeighbours(close,(x,z)=>inSite(x,z,2)||inVelodrome(x,z)||streetEdgeClearance(x,z)<.6||nearHouse(x,z,0),streetEdgeClearance);group.add(homes);meshes.push(homes);
 meshes.push(...createDistrict(group),...createUnfinishedHouse(group),...createLandmarks(group),...createStreetHouses(group),...createOffice(group,{light}));
 const park=createVelodrome(group);meshes.push(...park.meshes);

 // Road shoulders are physical sidewalk strips under the road surfaces. The
 // courtyard pavement and its drive stay untouched inside the site boundary.
 const cars=[];
 // Where the drives of the complex meet the streets: no kerb, no grass.
 const atExit=(x,z)=>STREET_EXITS.some(([x0,x1,z0,z1])=>x>x0-1&&x<x1+1&&z>z0-1&&z<z1+1)||x>29&&x<43&&z<-50&&z>-61;
 const {shoulder,carriage,paths,marks,amber,kerb}=streetSurfaces(data.roads,(x,z)=>inSite(x,z,0),atExit);
 for(const road of data.roads)for(let i=1;i<road.p.length;i++){
  const type=road.t.highway,a=road.p[i-1],b=road.p[i];
  if(!PATH_TYPES.has(type)&&!inSite((a[0]+b[0])/2,(a[1]+b[1])/2,0))parkCars(cars,type,a,b,WIDTH[type]??3);
 }
 const roadSpecs=[[shoulder,0xa8a397,'OSM sidewalks',2],[carriage,0x595753,'OSM streets',3],[paths,0xa9a193,'OSM footpaths',1],[marks,0xc8c4ba,'street markings',4],[amber,0xd9a226,'yellow markings',4],[kerb,0xb9b5aa,'kerbs',5]];
 for(const [buffer,color,name,layer] of roadSpecs){
  if(!buffer.position.length)continue;
  const surface=worn(new THREE.MeshStandardMaterial({color,roughness:.96,side:THREE.DoubleSide}));if(buffer===carriage)wetGround(surface);
  const mesh=meshFrom(buffer,groundLayer(surface,layer));
  if(buffer.across){mesh.geometry.setAttribute('across',new THREE.Float32BufferAttribute(buffer.across,2));lineMaterial(surface).watch(mesh)}
  mesh.name=name;group.add(mesh);meshes.push(mesh);
 }
 // Trees from the map: scattered inside the OSM woods and Atatürk park (data.greens, tools/surroundings/build.py) and in
 // rows along the streets, as on Bishkek's tree-lined avenues (the rows are an assumption: OSM has no single trees here).
 // Detailed trees up to 360 m (phones: 170 m, their strength goes to the building); beyond, the same positions get the light crowns of js/outskirts.js.
 const treeList=[],farTrees=[];const plant=t=>{const d=Math.hypot(t.x,t.z);t.slim=d>190;(d<=(phone?170:360)?treeList:farTrees).push(t)};let ts=777;const tr=()=>{ts=(1664525*ts+1013904223)>>>0;return ts/4294967296};
 const onHall=(x,z)=>x>HALL_PLOT[0]&&x<HALL_PLOT[1]&&z>HALL_PLOT[2]&&z<HALL_PLOT[3];
 // Alleys of the park stay open (the park was rebuilt in 2025–26).
 const alleys=data.roads.filter(r=>PATH_TYPES.has(r.t.highway)).flatMap(r=>r.p.slice(1).map((b,i)=>[r.p[i],b])).filter(([a])=>inPark(...a));
 const onAlley=(x,z)=>alleys.some(([a,b])=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=THREE.MathUtils.clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)<4.5});
 const blocked=(x,z,clear)=>inSite(x,z,4)||inVelodrome(x,z)||onHall(x,z)||Math.hypot(x,z)>695||
  streetEdgeClearance(x,z)<clear||nearHouse(x,z,1.5);
 for(const g of data.greens??[]){
  const b=bounds(g.p);
  for(let x=b.minX;x<b.maxX;x+=10)for(let z=b.minZ;z<b.maxZ;z+=10){
   const px=x+(tr()-.5)*7,pz=z+(tr()-.5)*7;
   if(!inPoly(px,pz,g.p)||blocked(px,pz,1.5)||onAlley(px,pz))continue;
   plant({x:px,z:pz,kind:tr()<.15?'conifer':'deciduous',height:8+tr()*5});
  }
 }
 for(const road of data.roads){
  const type=road.t.highway;if(!['primary','secondary','tertiary','residential'].includes(type))continue;
  const off=(WIDTH[type]??7)/2+(type==='primary'||type==='secondary'?4.5:2.5);
  for(let i=1;i<road.p.length;i++){
   const [ax,az]=road.p[i-1],[bx,bz]=road.p[i],L=Math.hypot(bx-ax,bz-az);if(L<1)continue;
   const ux=(bx-ax)/L,uz=(bz-az)/L;
   for(let t=6;t<L;t+=13)for(const side of [-1,1]){
    const x=ax+ux*t-uz*off*side,z=az+uz*t+ux*off*side;
    if(blocked(x,z,.8))continue;
    const tall=Math.sin(i*2.1+road.p[0][0])>.55;   // some rows are poplars
    plant(tall?{x,z,kind:'deciduous',height:12+tr()*4,spread:.6}:{x,z,kind:'deciduous',height:9+tr()*5});
   }
  }
 }
 // Yard trees between the houses (scattered, not mapped): the district is green, the empty lots between the blocks are not lawns.
 // Yards of the four-storey blocks: crowns nearly touch (satellite pictures); lower trees by the walls, a few clearings.
 const step=light?11.5:9;
 for(let gx=-695;gx<695;gx+=step)for(let gz=-695;gz<695;gz+=step){
  const x=gx+(tr()-.5)*5,z=gz+(tr()-.5)*5,d=toBlock(x,z),h=tr(),own=tr();
  if(d<3.5||d>30||own<.1||inPark(x,z)||toField(x,z)<1||blocked(x,z,1.5)||Math.sin(x/31+2)*Math.sin(z/27+1)>.72)continue;
  plant({x,z,kind:own>.96?'conifer':'deciduous',height:d<9?5+h*2.5:7.5+h*5});
 }
 for(let k=0;k<4200;k++){
  const x=(tr()-.5)*700,z=(tr()-.5)*700;if(Math.hypot(x,z)>345||blocked(x,z,2)||toBlock(x,z)<30)continue;
  if(toField(x,z)<6){if(tr()<.16)plant({x,z,kind:'deciduous',height:3+tr()*4});continue}
  if(Math.sin(x/47+1.3)*Math.sin(z/53+.4)+Math.sin(x/21)*Math.sin(z/19)*.5<-.05)continue;   // groves and gaps
  if(tr()<.62)plant({x,z,kind:tr()<.1?'conifer':'deciduous',height:6+tr()*6});
 }
 for(let k=0;k<5700;k++){
  const x=(tr()-.5)*1390,z=(tr()-.5)*1390,d=Math.hypot(x,z);if(d<345||d>695||blocked(x,z,2)||toBlock(x,z)<30)continue;
  if(toField(x,z)<6){if(tr()<.12)plant({x,z,kind:'deciduous',height:3+tr()*4});continue}
  if(Math.sin(x/47+1.3)*Math.sin(z/53+.4)+Math.sin(x/21)*Math.sin(z/19)*.5<-.05)continue;
  if(tr()<.6)plant({x,z,kind:'deciduous',height:6+tr()*6});
 }
 // Street lamps every 32 m, on one side of small streets and in turn on both sides of the avenues (js/evening.js).
 const lamps=[];
 for(const road of data.roads){
  const type=road.t.highway;if(!['primary','secondary','tertiary','residential'].includes(type))continue;
  const half=(WIDTH[type]??7)/2,walk=type==='primary'||type==='secondary'?3:1.5;let left=10,n=0;
  for(let i=1;i<road.p.length;i++){
   const [ax,az]=road.p[i-1],[bx,bz]=road.p[i],L=Math.hypot(bx-ax,bz-az);if(L<1)continue;const ux=(bx-ax)/L,uz=(bz-az)/L;
   for(;left<L;left+=32,n++){
    const side=type!=='residential'&&n%2?-1:1,x=ax+ux*left-uz*(half+.8)*side,z=az+uz*left+ux*(half+.8)*side;
    if(inSite(x,z,0)||streetEdgeClearance(x,z)<.8-walk-.2||nearHouse(x,z,.5)||lamps.some(l=>Math.hypot(l.x-x,l.z-z)<16))continue;
    lamps.push({x,z,dx:uz*side,dz:-ux*side});
   }
   left-=L;
  }
 }
 treeList.push(...park.trees);cars.push(...park.cars,...STREET_CARS);
 meshes.push(...createGardens(group,{plots:city.plots,trees:treeList,light,ground,houses:data.buildings.filter(b=>!gone.has(b)).map(b=>b.p),
  taken:(x,z,m)=>inSite(x,z,2+m)||atExit(x,z)||inVelodrome(x,z)||streetEdgeClearance(x,z)<m||nearHouse(x,z,m)||m>0&&[[m,0],[-m,0],[0,m],[0,-m]].some(([a,b])=>nearHouse(x+a,z+b,m))}).meshes);
 const treeStats=createTrees(group,treeList);meshes.push(...treeStats.meshes);
 if(cars.length)meshes.push(...createCars(group,cars,4711));
 const triangles=meshes.reduce((n,m)=>n+m.geometry.getAttribute('position').count/3,0);
 const stats={meshes,farTrees,lamps,drawCalls:meshes.length,triangles,
  buildings:data.buildings.length-skippedForSite,skippedForSite,
  setNight(strength){cityNight.value=Math.max(0,Math.min(1,strength))}};
 stats.setNight(0);
 return stats;
}
