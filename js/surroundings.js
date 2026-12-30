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
import {createVelodrome,inVelodrome} from './velodrome.js';

const SITE={minX:-48,maxX:48,minZ:-55,maxZ:55};
const WIDTH={primary:18,secondary:14,tertiary:10,residential:7,living_street:5,service:4,footway:2,path:1.5,pedestrian:4,cycleway:2};
const PATH_TYPES=new Set(['footway','path','pedestrian','cycleway']);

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
  roadSegments.push([a,b,half,Math.min(a[0],b[0]),Math.max(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[1],b[1])]);
 }
}
export function streetEdgeClearance(x,z){
 let nearest=Infinity;
 for(const [a,b,half,x0,x1,z0,z1] of roadSegments){
  const reach=nearest+half;if(x<x0-reach||x>x1+reach||z<z0-reach||z>z1+reach)continue;   // cannot be nearer than the best so far
  const dx=b[0]-a[0],dz=b[1]-a[1],length2=dx*dx+dz*dz;
  const t=length2?THREE.MathUtils.clamp(((x-a[0])*dx+(z-a[1])*dz)/length2,0,1):0;
  nearest=Math.min(nearest,Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)-half);
 }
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
function addStrip(target,a,b,width,y){
 const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
 if(length<.1)return;
 const ox=-dz/length*width/2,oz=dx/length*width/2;
 const corners=[[a[0]-ox,y,a[1]-oz],[a[0]+ox,y,a[1]+oz],
  [b[0]+ox,y,b[1]+oz],[b[0]-ox,y,b[1]-oz]];
 for(const index of [0,1,2,0,2,3]){target.position.push(...corners[index]);target.normal.push(0,1,0);}
}
// Round patch at a bend or crossing of a street, so strips meet without notches.
function addDisc(target,c,radius,y){
 for(let i=0;i<14;i++){const a=i/14*Math.PI*2,b=(i+1)/14*Math.PI*2;
  target.position.push(c[0],y,c[1],c[0]+Math.cos(b)*radius,y,c[1]+Math.sin(b)*radius,c[0]+Math.cos(a)*radius,y,c[1]+Math.sin(a)*radius);
  for(let k=0;k<3;k++)target.normal.push(0,1,0)}
}
// Lane lines: a double solid line and dashes on the avenues, dashes on the streets.
function markRoad(target,type,a,b,width){
 if(!['primary','secondary','tertiary','residential'].includes(type))return;
 const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<12)return;
 const ux=dx/L,uz=dz/L,at=(t,o)=>[a[0]+ux*t-uz*o,a[1]+uz*t+ux*o],end=width/2+1;
 const dashes=o=>{for(let t=end;t+3<L-end;t+=8)addStrip(target,at(t,o),at(t+3,o),.14,-.008)};
 if(type==='primary'||type==='secondary'){
  for(const o of [-.15,.15])addStrip(target,at(end,o),at(L-end,o),.12,-.008);
  for(const s of [-1,1]){dashes(s*width/4);addStrip(target,at(end,s*(width/2-.35)),at(L-end,s*(width/2-.35)),.12,-.008)}
 }else dashes(0);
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
export function createSurroundings(group,{light=false}={}){
 const meshes=[];
 let skippedForSite=0;const list=[],real=[],close=[],gone=new Set();
 for(const b of data.buildings)if(MOVED[b.id])b.p=b.p.map(([x,z])=>[x+MOVED[b.id][0],z+MOVED[b.id][1]]);
 for(const building of data.buildings){
  const p=building.p,t=building.t;
  if(t['addr:housenumber']==='113'||intersects(bounds(p),SITE)&&!MOVED[building.id]){skippedForSite++;gone.add(building);continue;}
  if(isRealHouse(building.id)){real.push(building);continue}
  const h=heightFor(t,building.id),detailed=h<10&&Math.hypot(...[0,1].map(i=>p.reduce((s,q)=>s+q[i],0)/p.length))<(light?CLOSE_LIGHT:CLOSE);
  if(detailed)close.push(building);
  list.push({p,h,seed:building.id>>>0,detailed});
 }
 const inPoly=(x,z,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [xi,zi]=p[i],[xj,zj]=p[j];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c}return c};
 const boxes=data.buildings.filter(b=>!gone.has(b)).map(b=>[bounds(b.p),b.p]);
 const inSite=(x,z,m)=>x>SITE.minX-m&&x<SITE.maxX+m&&z>SITE.minZ-m&&z<SITE.maxZ+m;
 const nearHouse=(x,z,m)=>boxes.some(([b,p])=>x>b.minX-m&&x<b.maxX+m&&z>b.minZ-m&&z<b.maxZ+m&&inPoly(x,z,p));
 const city=createBuildings(group,list,(x,z)=>inSite(x,z,6)||streetEdgeClearance(x,z)<.4||nearHouse(x,z,.5));
 meshes.push(...city.meshes);
 const brick=createRealHouses(real);group.add(brick);meshes.push(brick);
 const homes=createNeighbours(close,(x,z)=>inSite(x,z,2)||inVelodrome(x,z)||streetEdgeClearance(x,z)<.6||nearHouse(x,z,0),streetEdgeClearance);group.add(homes);meshes.push(homes);
 const park=createVelodrome(group);meshes.push(...park.meshes);

 // Road shoulders are physical sidewalk strips under the road surfaces. The
 // courtyard pavement and its drive stay untouched inside the site boundary.
 const shoulder={position:[],normal:[]},carriage={position:[],normal:[]},paths={position:[],normal:[]},marks={position:[],normal:[]},cars=[];
 for(const road of data.roads){
  const type=road.t.highway,width=WIDTH[type]??3;
  for(let i=1;i<road.p.length;i++){
   const a=road.p[i-1],b=road.p[i],mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
   if(mid[0]>SITE.minX&&mid[0]<SITE.maxX&&mid[1]>SITE.minZ&&mid[1]<SITE.maxZ)continue;
   if(PATH_TYPES.has(type))addStrip(paths,a,b,width,-.012);
   else{
    addStrip(shoulder,a,b,width+(type==='primary'||type==='secondary'?6:3),-.027);
    addStrip(carriage,a,b,width,-.017);
    if(i<road.p.length-1){addDisc(shoulder,b,width/2+(type==='primary'||type==='secondary'?3:1.5),-.027);addDisc(carriage,b,width/2,-.017)}
    markRoad(marks,type,a,b,width);
    parkCars(cars,type,a,b,width);
   }
  }
 }
 // OSM ways share coordinates at the two main junctions. Bridge the seams
 // between their strip segments with small, square surface patches.
 const joints=new Map();
 for(const road of data.roads){
  if(!['primary','secondary','residential'].includes(road.t.highway))continue;
  for(const p of road.p){
   const key=`${p[0]},${p[1]}`,joint=joints.get(key)||{p,types:new Set()};
   joint.types.add(road.t.highway);joints.set(key,joint);
  }
 }
 for(const joint of joints.values()){
  if(joint.types.size<2||!joint.types.has('primary')&&!joint.types.has('secondary'))continue;
  const radius=joint.types.has('primary')?9:7.5;
  addStrip(shoulder,[joint.p[0]-radius-2,joint.p[1]],[joint.p[0]+radius+2,joint.p[1]],2*(radius+2),-.023);
  addStrip(carriage,[joint.p[0]-radius,joint.p[1]],[joint.p[0]+radius,joint.p[1]],2*radius,-.005);
 }
 const roadSpecs=[[shoulder,0xa8a397,'OSM sidewalks',2],[carriage,0x595753,'OSM streets',3],[paths,0xa9a193,'OSM footpaths',1],[marks,0xc8c4ba,'street markings',4]];
 for(const [buffer,color,name,layer] of roadSpecs){
  if(!buffer.position.length)continue;
  const surface=worn(new THREE.MeshStandardMaterial({color,roughness:.96,side:THREE.DoubleSide}));if(buffer===carriage)wetGround(surface);
  const mesh=meshFrom(buffer,groundLayer(surface,layer));
  mesh.name=name;group.add(mesh);meshes.push(mesh);
 }
 // Trees from the map: scattered inside the OSM woods and Atatürk park (data.greens, tools/surroundings/build.py) and in
 // rows along the streets, as on Bishkek's tree-lined avenues (the rows are an assumption: OSM has no single trees here).
 // Detailed trees up to 360 m; beyond, the same positions get the light crowns of js/outskirts.js.
 const treeList=[],farTrees=[];const plant=t=>(Math.hypot(t.x,t.z)<=360?treeList:farTrees).push(t);let ts=777;const tr=()=>{ts=(1664525*ts+1013904223)>>>0;return ts/4294967296};
 const blocked=(x,z,clear)=>inSite(x,z,4)||inVelodrome(x,z)||Math.hypot(x,z)>595||
  streetEdgeClearance(x,z)<clear||nearHouse(x,z,1.5);
 for(const g of data.greens??[]){
  const b=bounds(g.p);
  for(let x=b.minX;x<b.maxX;x+=10)for(let z=b.minZ;z<b.maxZ;z+=10){
   const px=x+(tr()-.5)*7,pz=z+(tr()-.5)*7;
   if(!inPoly(px,pz,g.p)||blocked(px,pz,1.5))continue;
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
    plant({x,z,kind:'deciduous',height:9+tr()*5});
   }
  }
 }
 // Yard trees between the houses (scattered, not mapped): the district is green, the empty lots between the blocks are not lawns.
 for(let k=0;k<4200;k++){
  const x=(tr()-.5)*700,z=(tr()-.5)*700;if(Math.hypot(x,z)>345||blocked(x,z,2))continue;
  if(Math.sin(x/47+1.3)*Math.sin(z/53+.4)+Math.sin(x/21)*Math.sin(z/19)*.5<-.05)continue;   // groves and gaps
  if(tr()<.62)plant({x,z,kind:tr()<.1?'conifer':'deciduous',height:6+tr()*6});
 }
 for(let k=0;k<4200;k++){
  const x=(tr()-.5)*1190,z=(tr()-.5)*1190,d=Math.hypot(x,z);if(d<345||d>595||blocked(x,z,2))continue;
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
 treeList.push(...park.trees);cars.push(...park.cars);
 const treeStats=createTrees(group,treeList);meshes.push(...treeStats.meshes);
 if(cars.length)meshes.push(...createCars(group,cars,4711));
 const triangles=meshes.reduce((n,m)=>n+m.geometry.getAttribute('position').count/3,0);
 const stats={meshes,farTrees,lamps,drawCalls:meshes.length,triangles,
  buildings:data.buildings.length-skippedForSite,skippedForSite,
  setNight(strength){cityNight.value=Math.max(0,Math.min(1,strength))}};
 stats.setNight(0);
 return stats;
}
