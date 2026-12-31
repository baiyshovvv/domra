// Street frontage: at the east facade (Токтоналиева) storefront planting, a paved walk, a row of perpendicular parking bays with a one-way lane,
// tall black lamps with a flat head (render-14); the lane joins the street at both ends. The south side (Таш-Кумырская) has no parking: lawns and
// a pavement as on the scale model of the company (js/street-green.js, owner, 2026-12-31), the drive to the car park (js/ramp.js) and to the yard.
// The cross-section of the parking is an assumption (bays 2.5 × 5 m, lane 5.5 m).
// North is +Z, east −X (js/sun.js). Facade lines measured on the GLB at 1.5 m: south z −33.8, east x −26.3.
import {createShrubGeometry,shrubMaterial} from './shrub-geometry.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createTrees} from './trees.js';
import {groundLayer,asphaltTextures} from './detail-noise.js';
import {onSeason,snowOn} from './season.js';
import {createCars} from './cars.js';
import {wetGround} from './evening.js';
import {onSteps,PLANTERS} from './building-base.js';
import {createRamp,RAMP,LEAVING} from './ramp.js';
import {createStreetGreen} from './street-green.js';

// u runs along the facade, v away from it. Cross-section (m from the facade line).
const RUNS=[
 {name:'east',P:(u,v)=>[-26.3-v,u],yaw:-Math.PI/2,u0:-35,u1:35,bay:[-27.5,27.5],bed:[.5,1.4],walk:3.2,bays:8.2,kerb:13.7,road:22.1}
];
const EXIT=6;
// The way down to the car park and the drive to the yard, both from Таш-Кумырская.
const DRIVES=[[27.2,34.7,-60.6,RAMP.start],[37.9,41.2,-60.6,2]];
// Openings where the drives meet the streets: [minX,maxX,minZ,maxZ].
export const STREET_EXITS=[...DRIVES.map(([a,b,c])=>[a,b,c,-48.6]),...RUNS.flatMap(R=>[[R.u0,R.u0+EXIT],[R.u1-EXIT,R.u1]].map(([a,b])=>{
 const p=R.P(a,R.kerb),q=R.P(b,R.road);return [Math.min(p[0],q[0]),Math.max(p[0],q[0]),Math.min(p[1],q[1]),Math.max(p[1],q[1])]}))];

export function createStreetscape(group,landscape){
 const root=new THREE.Group();root.name='streetscape';group.add(root);
 let s=6061;const r=()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296};
 const parts={asphalt:[],kerb:[],soil:[],paint:[]};
 // Box spanning u0..u1, v0..v1, y0..y1 in a run's frame.
 function box(R,list,u0,u1,v0,v1,y0,y1){
  const [x,z]=R.P((u0+u1)/2,(v0+v1)/2);
  list.push(new THREE.BoxGeometry(u1-u0,y1-y0,v1-v0).rotateY(R.yaw).translate(x,(y0+y1)/2,z));
 }
 const flowers=[],shrubs=[],trees=[],lamps=[],cars=[];
 for(const R of RUNS){
  // Layby: bays + lane, and the two exits through the hedge and the street bed to the carriageway.
  box(R,parts.asphalt,R.u0,R.u1,R.walk,R.kerb,-.02,.02);
  for(const [a,b] of [[R.u0,R.u0+EXIT],[R.u1-EXIT,R.u1]])box(R,parts.asphalt,a,b,R.kerb,R.road,-.02,.02);
  // Kerbs: walk edge (low, cars nose up to it) and the outer kerb between the exits.
  box(R,parts.kerb,R.u0,R.u1,R.walk-.15,R.walk,0,.12);
  box(R,parts.kerb,R.u0+EXIT,R.u1-EXIT,R.kerb,R.kerb+.15,0,.16);
  for(const [a,b] of [[R.u0-.15,R.u0],[R.u1,R.u1+.15]])box(R,parts.kerb,a,b,R.walk-.15,R.road,0,.14);
  // Bay lines every 2.5 m and the line at the back of the bays.
  for(let u=R.bay[0];u<=R.bay[1]+1e-6;u+=2.5)box(R,parts.paint,u-.05,u+.05,R.walk+.15,R.bays,.02,.032);
  box(R,parts.paint,R.bay[0],R.bay[1],R.bays-.05,R.bays+.05,.02,.032);
  // Cars: ~50% of bays occupied for realism & lower GPU load, subtle natural yaw/position jitter.
  for(let u=R.bay[0];u+2.5<=R.bay[1]+1e-6;u+=2.5)if(r()<.50){
   const [x,z]=R.P(u+1.25+(r()-.5)*.22,R.walk+2.6+(r()-.5)*.24),[fx,fz]=R.P(0,-1),[ox,oz]=R.P(0,0);
   cars.push([x,z,Math.atan2(-(fz-oz),fx-ox)+(r()-.5)*.08]);
  }
  // Storefront bed: soil strips between entrance gaps, white flowers, round shrubs, a young tree in every other bed.
  let k=0;
  for(let u=R.u0+3;u+7<=R.u1-2;u+=9.4,k++){
   // The bed is cut where the entrance steps come out of the facade.
   const taken=a=>onSteps(...R.P(a,R.bed[0]+.2),.3);
   for(let a=u,b;a<u+7;a=b+.1){for(b=a;b<u+7&&!taken(b);)b=Math.min(u+7,b+.1);
    if(b-a>1){box(R,parts.soil,a,b,R.bed[0],R.bed[1],0,.14);box(R,parts.kerb,a-.08,b+.08,R.bed[1],R.bed[1]+.08,0,.18)}}
   for(let f=0;f<44;f++)flowers.push([...R.P(u+.2+r()*6.6,R.bed[0]+.15+r()*(R.bed[1]-R.bed[0]-.3)),.16+r()*.08]);
   for(let q=0;q<3;q++)shrubs.push([...R.P(u+1+q*2.5+r()*.6,(R.bed[0]+R.bed[1])/2),.42+r()*.15]);
   if(k%2===0){const [x,z]=R.P(u+3.5,(R.bed[0]+R.bed[1])/2);trees.push({x,z,kind:'deciduous',height:5.4+r()*1.2})}
  }
  for(const list of [flowers,shrubs])for(let i=list.length;i--;)if(onSteps(list[i][0],list[i][1],list===shrubs?.75:.4))list.splice(i,1);
  for(let i=trees.length;i--;)if(onSteps(trees[i].x,trees[i].z,.7))trees.splice(i,1);
  // Lamps on the lawn behind the outer kerb, head reaching over the bays.
  for(let u=R.u0+EXIT+8;u<R.u1-EXIT-2;u+=13){const [x,z]=R.P(u,R.kerb+.6),[hx,hz]=R.P(u,R.kerb-.1);lamps.push([x,z,hx-x,hz-z])}
 }
 // The two drives, kerbs on both sides; a car on its way to the car park. Lamps along the south pavement.
 for(const [a,b,c,d] of DRIVES){
  parts.asphalt.push(new THREE.BoxGeometry(b-a,.04,d-c).translate((a+b)/2,0,(c+d)/2));
  for(const x of [a-.07,b+.07])parts.kerb.push(new THREE.BoxGeometry(.14,.14,d+59).translate(x,.07,(d-59)/2));
 }
 for(let z=-57;z<RAMP.start-1;z+=3)parts.paint.push(new THREE.BoxGeometry(.12,.012,1.6).translate((RAMP.x0+RAMP.x1)/2,.026,z+.8));
 cars.push([29.4,-41.5,-Math.PI/2]);
 for(const x of [-22,-9.5,3,15.5])lamps.push([x,-43.6,0,1]);
 // The model's own planters at the east facade: soil, a kerb at the open end, shrubs.
 for(const [x0,x1,z0,z1,open] of PLANTERS){
  const slab=(list,a,b,h)=>list.push(new THREE.BoxGeometry(x1-x0,h,b-a).translate((x0+x1)/2,h/2,(a+b)/2)),k=open===z0?.2:-.2;
  slab(parts.soil,z0+.1,z1-.1,.5);slab(parts.kerb,Math.min(open,open+k),Math.max(open,open+k),.65);
  for(let i=0;i<4;i++)shrubs.push([-27,z0+.85+i*(z1-z0-1.7)/3,.4+.05*(i%3),.38]);
 }
 const asp=asphaltTextures();
 const mats={
  asphalt:groundLayer(wetGround(new THREE.MeshStandardMaterial({map:asp.map,roughnessMap:asp.roughnessMap,roughness:.92})),4),
  kerb:new THREE.MeshStandardMaterial({color:0xcfc8bc,roughness:.85}),
  soil:snowOn(new THREE.MeshStandardMaterial({color:0x4a4a3c,roughness:1}),{cover:.95,scale:3}),
  paint:groundLayer(new THREE.MeshStandardMaterial({color:0xcac5bb,roughness:.88}),5)
 };
 for(const [key,list] of Object.entries(parts)){
  const mesh=new THREE.Mesh(mergeGeometries(list),mats[key]);mesh.receiveShadow=true;mesh.castShadow=key==='kerb';root.add(mesh);
  if(key==='asphalt'){const p=mesh.geometry.attributes.position,uv=mesh.geometry.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i),p.getZ(i))}   // metres, as on the driveway: a box's own UV stretched the grain
  list.forEach(g=>g.dispose());
 }
 // Instanced planting: one leafy shape for the shrubs; small flower heads.
 const blob=createShrubGeometry(),leaf=shrubMaterial({cover:.8,scale:3});
 const dummy=new THREE.Object3D(),c=new THREE.Color();
 const green=new THREE.InstancedMesh(blob,leaf,shrubs.length);let g=0;
 const put=(x,y,z,sx,sy,sz,hex,jit)=>{dummy.position.set(x,y,z);dummy.rotation.set(0,r()*6.28,0);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();
  green.setMatrixAt(g,dummy.matrix);green.setColorAt(g++,c.setHex(hex).offsetHSL((r()-.5)*.03,0,(r()-.5)*jit))};
 for(const [x,z,rad,up=0] of shrubs)put(x,rad*.9+.12+up,z,rad,rad*.95,rad,0x5f8048,.06);
 green.castShadow=false;green.receiveShadow=true;root.add(green);
 const petals=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.11,0),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.8}),flowers.length);
 flowers.forEach(([x,z,y],i)=>{dummy.position.set(x,y,z);dummy.rotation.set(r(),r()*6,0);const t=.7+r()*.6;dummy.scale.set(t,t*.7,t);dummy.updateMatrix();
  petals.setMatrixAt(i,dummy.matrix);petals.setColorAt(i,c.setHex(r()<.82?0xf6f4ee:0xdfe7cf))});
 root.add(petals);onSeason(s=>{petals.visible=s.leaf.value>.5});
 // Lamps (render-14): black pole 7 m, short arm, flat linear head with a glowing underside.
 const metal=new THREE.MeshStandardMaterial({color:0x24282b,metalness:.6,roughness:.45});
 const glow=new THREE.MeshStandardMaterial({color:0xfff6e4,emissive:0xffd9a0,emissiveIntensity:.05});
 landscape?.lampBulbs?.push(glow);   // time-of-day sets the evening glow with the other street lamps
 const pole=new THREE.InstancedMesh(new THREE.CylinderGeometry(.065,.09,7,10).translate(0,3.5,0),metal,lamps.length);
 const head=new THREE.InstancedMesh(new THREE.BoxGeometry(1.25,.09,.26).translate(.5,0,0),metal,lamps.length);
 const lens=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.02,.18).translate(.62,0,0),glow,lamps.length);
 lamps.forEach(([x,z,dx,dz],i)=>{const yaw=Math.atan2(-dz,dx);
  dummy.scale.set(1,1,1);dummy.rotation.set(0,yaw,.06);dummy.position.set(x,0,z);dummy.rotation.set(0,0,0);dummy.updateMatrix();pole.setMatrixAt(i,dummy.matrix);
  dummy.position.set(x,6.96,z);dummy.rotation.set(0,yaw,.06);dummy.updateMatrix();head.setMatrixAt(i,dummy.matrix);
  dummy.position.set(x,6.9,z);dummy.updateMatrix();lens.setMatrixAt(i,dummy.matrix)});
 pole.castShadow=head.castShadow=true;root.add(pole,head,lens);
 createTrees(root,trees);
 // Paving of the plot where there was none: [x, z] outline, height; the stones run on from js/landscape.js.
 const paved=[],paving=(line,y)=>{const h=new THREE.ShapeGeometry(new THREE.Shape(line.map(([x,z])=>new THREE.Vector2(x,-z)))).rotateX(-Math.PI/2).translate(0,y,0),p=h.attributes.position,uv=h.attributes.uv;
  for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+44)/88,(53-p.getZ(i))/106);paved.push(h)};
 createStreetGreen(root,{paving,...createRamp(root,{paving,rail:metal})});
 const slabs=new THREE.Mesh(mergeGeometries(paved),landscape.pavementMat);slabs.receiveShadow=true;root.add(slabs);
 createCars(root,cars,8080);
 // Below the ground: drawn before the lid of the ramp; its soft shadow would come after it.
 createCars(root,[LEAVING],8081).forEach((o,i)=>{o.renderOrder=-10;if(i===4)root.remove(o)});
 return {root,cars,lamps:lamps.map(([x,z,dx,dz])=>{const d=Math.hypot(dx,dz)||1;return [x+dx/d*.62,6.85,z+dz/d*.62,1]}),stats:{cars:cars.length,lamps:lamps.length}};
}
