// The way down to the underground car park, along the west wall of tower А (sheets АР-3, АР-4, АР-5 and the general plan): in from
// Таш-Кумырская, open pit 15.48 m long, then under the slab at 0.000 to the sectional gates at −4.800.
// The pit is seen through the ground without a hole in it, as in js/construction.js: everything below is drawn before the rest
// (renderOrder −10), then an invisible lid at ground level writes the depth (−9), so the paving over it is not drawn.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {asphaltTextures} from './detail-noise.js';
import {sz,sy} from './construction-data.js';

// Between the plinth of the tower and the outer wall, from the drain at the street to the edge of the slab, to the end of the slab, to the gates.
export const RAMP={x0:27.78,x1:34.55,wall:34.95,start:sz(2.72),edge:sz(18.17),deck:-6.3,gate:sz(28.8)};
const TOP=.35,FLOOR=sy(-4.8),RUN=21.2,EASE=3;
// Height of the road: gentle first and last three metres, 25 % between them.
const steep=-FLOOR/(RUN-EASE);
export const road=z=>{const t=THREE.MathUtils.clamp(z-RAMP.start,0,RUN);return t<EASE?-steep*t*t/(2*EASE):t<RUN-EASE?-steep*(t-EASE/2):FLOOR+steep*(RUN-t)**2/(2*EASE)};
/** A car on its way up and out, in the right-hand lane (owner, 2026-12-31): [x, z, yaw, {y, pitch, model, tint}] for js/cars.js. */
export const LEAVING=(z=>[32.9,z,Math.PI/2,{y:road(z),pitch:Math.atan2(road(z-1.4)-road(z+1.4),2.8),model:'s',tint:0x0c0d0f}])(-24.6);
// Daylight that comes down: paler with the depth, nearly none under the slab.
const light=(y,z)=>z<RAMP.edge?1-.42*THREE.MathUtils.clamp(-y/4.5,0,1):Math.max(.13,.55*Math.exp((RAMP.edge-z)/3.2));

export function createRamp(root,{paving,rail}){
 const {x0,x1,wall,start,edge,deck,gate}=RAMP,below=[],road1=[],c=new THREE.Color();
 const paint=(g,hex,shade)=>{const p=g.attributes.position,a=new Float32Array(p.count*3);c.set(hex);for(let i=0;i<p.count;i++){const k=shade?light(p.getY(i),p.getZ(i)):1;a.set([c.r*k,c.g*k,c.b*k],i*3)}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
 const box=(xa,xb,ya,yb,za,zb,hex,shade=false)=>below.push(paint(new THREE.BoxGeometry(xb-xa,yb-ya,zb-za,1,shade?6:1,shade?Math.max(1,Math.round((zb-za)/1.2)):1).translate((xa+xb)/2,(ya+yb)/2,(za+zb)/2),hex,shade));
 const STONE=0xd9cdb8,CONCRETE=0xb9b4aa,CAP=0xe6dcc9;
 // Road down: asphalt, a dashed line, a kerb at each wall.
 {
  const n=56,strip=(xa,xb,lift,from=start,to=gate+.2,m=n)=>{const g=new THREE.PlaneGeometry(xb-xa,to-from,1,m).rotateX(-Math.PI/2).translate((xa+xb)/2,0,(from+to)/2),p=g.attributes.position,uv=g.attributes.uv;
   for(let i=0;i<p.count;i++){p.setY(i,road(p.getZ(i))+lift);uv.setXY(i,p.getX(i),p.getZ(i))}g.computeVertexNormals();return g};
  road1.push(paint(strip(x0,x1,0),0xffffff,true));
  for(let z=start+1;z<gate-2;z+=3)below.push(paint(strip((x0+x1)/2-.06,(x0+x1)/2+.06,.02,z,z+1.6,4),0xe8e4da,true));
  for(const [a,b] of [[x0,x0+.22],[x1-.22,x1]])below.push(paint(strip(a,b,.14),CONCRETE,true));
 }
 // Walls: the outer one stands 90 cm above the ground, the tower's side ends under its plinth. Ceiling, gates.
 box(x1,wall,FLOOR-.2,0,start,edge,STONE,true);box(x1,wall,0,.86,start,edge+.02,STONE);box(x1-.05,wall+.05,.86,.95,start-.05,edge+.02,CAP);
 box(26.9,x0,FLOOR-.2,TOP-.01,start,edge,STONE,true);
 for(const [a,b] of [[x1,wall],[26.9,x0]])box(a,b,FLOOR-.2,-TOP,edge,gate+.3,CONCRETE,true);
 box(x0,x1,-.36,-.35,edge,gate+.3,CONCRETE,true);
 box(x0,x1,FLOOR,-.35,gate,gate+.1,0x8f9499,true);
 for(let y=FLOOR+.55;y<-.6;y+=.55)box(x0,x1,y,y+.035,gate-.03,gate,0x33383c,true);
 // Slab at 0.000 over the way to the gates: beam with a cap, stone sides.
 box(x0,x1,-.35,TOP,edge,edge+.3,STONE);box(26.95,wall,-.2,TOP-.02,edge+.3,deck,STONE);box(x0-.05,wall+.05,TOP-.02,TOP+.05,edge-.06,edge+.34,CAP);
 // Steps up to it: from the lawn side and from the yard (АР-5).
 for(let i=0;i<2;i++){const h=.12*(2-i);box(wall,wall+.3*(i+1)+.3,0,h,edge+.05,edge+1.85,0xc9c3b7);box(27.4,28.5,0,h,deck,deck+.3*(i+1)+.3,0xc9c3b7)}
 // Beds on the slab: flowers and a tree (scale model); the way to the door of the tower stays free.
 const beds=[[33.45,34.9,-11.6,deck-.05],[29.6,33.45,-8,deck-.05]];
 for(const [a,b,za,zb] of beds){box(a,b,TOP,.78,za,zb,CAP);box(a+.12,b-.12,.7,.8,za+.12,zb-.12,0x4a4a3c)}
 const asp=asphaltTextures(),asphalt=new THREE.MeshStandardMaterial({map:asp.map,roughnessMap:asp.roughnessMap,roughness:.92,vertexColors:true}),stone=new THREE.MeshStandardMaterial({roughness:.85,vertexColors:true});
 for(const [list,m] of [[road1,asphalt],[below.map(g=>g.index?g.toNonIndexed():g),stone]]){
  const mesh=new THREE.Mesh(mergeGeometries(list),m);mesh.name='way to the car park';mesh.renderOrder=-10;mesh.castShadow=m===stone;mesh.receiveShadow=true;root.add(mesh)}
 // Two lamps under the ceiling.
 const lamps=new THREE.Mesh(mergeGeometries([edge+2.2,edge+6].map(z=>new THREE.BoxGeometry(1.5,.05,.16).translate((x0+x1)/2,-.4,z))),new THREE.MeshBasicMaterial({color:0xfff0d2}));lamps.renderOrder=-10;root.add(lamps);
 const lid=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,edge-start).rotateX(-Math.PI/2).translate((x0+x1)/2,.045,(start+edge)/2),new THREE.MeshBasicMaterial({colorWrite:false}));
 lid.name='lid of the ramp';lid.renderOrder=-9;lid.raycast=()=>{};root.add(lid);
 // Floor of the slab, the drain across the way in, the rail over the edge.
 paving([[26.95,edge+.34],[wall,edge+.34],[wall,deck],[26.95,deck]],TOP+.02);
 const bars=[],bar=(xa,xb,ya,yb,za,zb)=>bars.push(new THREE.BoxGeometry(xb-xa,yb-ya,zb-za).translate((xa+xb)/2,(ya+yb)/2,(za+zb)/2));
 bar(x0,wall,1.32,1.37,edge+.12,edge+.17);bar(x0,wall,.5,.53,edge+.13,edge+.16);for(let x=x0+.05;x<wall;x+=.14)bar(x,x+.02,.4,1.33,edge+.135,edge+.155);
 bar(x0,x1,.02,.03,start-.4,start-.02);for(let x=x0+.05;x<x1;x+=.1)bar(x,x+.05,.03,.042,start-.38,start-.04);
 const metal=new THREE.Mesh(mergeGeometries(bars),rail);metal.castShadow=true;root.add(metal);
 return {beds};
}
