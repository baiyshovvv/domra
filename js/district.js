// What lies where within 700 m of the complex, as seen on satellite pictures and in the news of 2025–26: yards of the
// four-storey blocks under close trees, the dry field and the old stadium south-west, the forest of Atatürk park; and a few
// real buildings: the «Динамо» house and sports hall on Таш-Кумырская, the sports complex at Токтоналиева 62 (opened April 2026).
// Sources and what is by eye — docs/DISTRICT-SOURCES.md.
import * as THREE from 'three';
import data from './surroundings-data.js';
import {groundLayer} from './detail-noise.js';
import {snowOn} from './season.js';
import {createNear} from './near.js';

const inside=(x,z,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [xi,zi]=p[i],[xj,zj]=p[j];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c}return c};
// Metres to a rectangle [x0,x1,z0,z1], 0 inside
const away=(x,z,[a,b,c,d])=>Math.hypot(Math.max(a-x,0,x-b),Math.max(c-z,0,z-d));
const box=p=>[Math.min(...p.map(q=>q[0])),Math.max(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[1]))];
const blocks=data.buildings.filter(b=>{const l=parseFloat(b.t['building:levels']);return l>=3&&l<9||b.t.building==='apartments'}).map(b=>[box(b.p),b.p]);
// Metres to the walls of an outline, 0 inside
const toWall=(x,z,p)=>{
 if(inside(x,z,p))return 0;let m=1e9;
 for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],dx=b[0]-a[0],dz=b[1]-a[1],t=THREE.MathUtils.clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);m=Math.min(m,Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz))}
 return m};
const FIELDS=[[116,402,-575,-196],[-42,108,-472,-286]],park=data.greens.filter(g=>g.t.leisure==='park'||g.id===106655288).map(g=>g.p);
/** Metres to the nearest block of flats, up to 60. */
const blocksAt=createNear(blocks,([r],x,z)=>away(x,z,r),60);
export const toBlock=(x,z)=>{let m=60;for(const [r,p] of blocksAt(x,z))if(away(x,z,r)<m)m=Math.min(m,toWall(x,z,p));return m};
/** Metres to the dry field and the old stadium, 0 inside. */
export const toField=(x,z)=>Math.min(...FIELDS.map(r=>away(x,z,r)));
export const inPark=(x,z)=>park.some(p=>inside(x,z,p));
/** Tint of the ground (times the lawn colour): [r,g,b]. */
export function groundTint(x,z){
 const m=[1,1,1],mix=(t,k)=>t.forEach((v,i)=>m[i]+=(v-m[i])*k),s=THREE.MathUtils.smoothstep;
 mix([1.2,1.03,1.2],1-s(toBlock(x,z),16,34));           // trodden earth of the yards
 const f=1+.16*Math.sin(x/21+Math.sin(z/34)*2)*Math.sin(z/17+Math.sin(x/29)*2);mix([1.3*f,1.14*f,1.02*f*f],1-s(toField(x,z),0,14));            // straw
 if(inPark(x,z))mix([.8,.84,.78],1);
 return m;
}

/** Changes to the OSM buildings: storeys, wall and roof colours; one outline may become two. */
const LOOK={
 156334943:{floors:13,wall:0xdccda8,style:4},                       // «Динамо»: cream stone, the brown attic is below
 621293435:{floors:12,wall:0xcfc5b2},                               // «Семетей», 12 storeys
 1789847:{h:7.5,wall:0xd9d5ca,roof:0xb9bab6},87367140:{h:7,wall:0xdedacf,roof:0xc3c5c3},   // school and kindergarten yards east of the track
 106669106:{h:8.4,wall:0xd3d3ce,roof:0xc3c6c5}};                    // «Динамо» sports hall
export function realLook(list){
 const out=[];
 for(const b of list){
  const k=LOOK[b.id];if(!k){out.push(b);continue}
  const o={...b,...k,h:k.floors?k.floors*3:k.h,detailed:false};
  if(b.id===106669106){   // its southern end is a separate volume under a blue roof
   const [x0,x1,z0,z1]=box(b.p),m=z0+(z1-z0)*.24;
   out.push({...o,p:[[x0,m],[x1,m],[x1,z1],[x0,z1]]},{...o,p:[[x0-1.5,z0],[x1+1.5,z0],[x1+1.5,m],[x0-1.5,m]],h:8.9,roof:0x2f56a3,seed:b.seed+1});
  }else out.push(o);
 }
 // Sports complex, Токтоналиева 62: two storeys, white sandwich panels, a grey gable roof
 out.push({p:HALL,h:8.6,seed:62,wall:0xe3e4e2,roof:0x8d9396});
 return out;
}
const HALL=[[-184,366],[-152,366],[-152,409],[-184,409]];
export const HALL_PLOT=[-189,-134,362,415];

/** → meshes: attic of the «Динамо» house, asphalt by the sports complex, the old stadium with its two pitches. */
export function createDistrict(group){
 const meshes=[],add=(m,name)=>{m.name=name;group.add(m);meshes.push(m);return m};
 const flat=(shape,color,layer,y,name)=>{const m=add(new THREE.Mesh(new THREE.ShapeGeometry(shape,20).rotateX(-Math.PI/2),groundLayer(snowOn(new THREE.MeshStandardMaterial({color,roughness:.97}),{dry:.5}),layer)),name);m.position.y=y;m.receiveShadow=true};
 const rect=(x0,x1,z0,z1)=>new THREE.Shape([[x0,-z0],[x1,-z0],[x1,-z1],[x0,-z1]].map(q=>new THREE.Vector2(...q)));
 flat(rect(-152,-137,365,411),0x5f5d59,2,-.02,'asphalt by the sports complex');
 // Stadium: a worn pale oval, two pitches of artificial grass beside it
 const oval=(r,w)=>{const s=new THREE.Shape(),c=[50,372];s.moveTo(c[0]-r,c[1]-w);s.absarc(c[0],c[1]+w,r,Math.PI,0,true);s.absarc(c[0],c[1]-w,r,0,-Math.PI,true);s.closePath();return s};
 const ring=oval(39,42);ring.holes.push(oval(31,42));flat(ring,0x928d82,2,-.02,'old running track');
 flat(rect(-32,3,-361,-331),0x4d7248,2,-.018,'pitch north');flat(rect(-32,3,-396,-365),0x476c45,2,-.018,'pitch south');
 // Attic: a sloping tiled belt with cream dormers over every second axis
 const house=data.buildings.find(b=>b.id===156334943);
 if(house){
  const P=[],C=[],put=(t,hex)=>{const c=new THREE.Color(hex);for(const v of t){P.push(...v);C.push(c.r,c.g,c.b)}},quad=(a,b,c,d,hex)=>put([a,b,c,a,c,d],hex);
  const p=house.p,n=p.length,area=p.reduce((s,[x,z],i)=>{const [u,w]=p[(i+1)%n];return s+x*w-u*z},0),g=Math.sign(area),y=39.4,top=43;
  const cx=p.reduce((s,q)=>s+q[0],0)/n,cz=p.reduce((s,q)=>s+q[1],0)/n,toward=([x,z],d)=>{const l=Math.hypot(x-cx,z-cz);return [x+(cx-x)/l*d,z+(cz-z)/l*d]};
  p.forEach((a,i)=>{
   const b=p[(i+1)%n],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.5)return;
   const u=[(b[0]-a[0])/l,(b[1]-a[1])/l],o=[u[1]*g,-u[0]*g],A=toward(a,1.7),B=toward(b,1.7);
   quad([a[0],y,a[1]],[b[0],y,b[1]],[B[0],top,B[1]],[A[0],top,A[1]],0x6b4034);
   quad([a[0]+o[0]*.5,y-.5,a[1]+o[1]*.5],[b[0]+o[0]*.5,y-.5,b[1]+o[1]*.5],[b[0]+o[0]*.5,y,b[1]+o[1]*.5],[a[0]+o[0]*.5,y,a[1]+o[1]*.5],0xe6dabb);
   quad([a[0],y,a[1]],[b[0],y,b[1]],[b[0]+o[0]*.5,y,b[1]+o[1]*.5],[a[0]+o[0]*.5,y,a[1]+o[1]*.5],0xd8cba9);
   for(let k=0,m=Math.floor(l/4.6);k<m;k++){
    const t=(k+.5)*l/m,at=(s,h,d)=>[a[0]+u[0]*(t+s)+o[0]*d,y+h,a[1]+u[1]*(t+s)+o[1]*d],arch=[[-1.15,0],[1.15,0],[1.15,1.9],[.8,2.5],[0,2.8],[-.8,2.5],[-1.15,1.9]];
    for(const [f,d,hex] of [[1,.1,0xe6dabb],[.72,.14,0x4b5660]])for(let j=1;j<arch.length-1;j++)put([arch[0],arch[j],arch[j+1]].map(([s,h])=>at(s*f,.15+h*f,d)),hex);
    for(let j=2;j<arch.length;j++){const e=arch[j-1],w=arch[j];quad(at(e[0],.15+e[1],.1),at(w[0],.15+w[1],.1),at(w[0],.15+w[1],-1.7),at(e[0],.15+e[1],-1.7),0x7a4b3d)}
    for(const s of [-1.15,1.15])quad(at(s,.15,.1),at(s,2.05,.1),at(s,2.05,-1.7),at(s,.15,-1.7),0xd8cba9);
   }
  });
  for(const f of THREE.ShapeUtils.triangulateShape(p.map(q=>new THREE.Vector2(...q)),[]))put(f.map(i=>{const q=toward(p[i],1.7);return [q[0],top,q[1]]}),0x77736c);
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(C,3));geo.computeVertexNormals();
  const m=add(new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,side:THREE.DoubleSide})),'attic of the Dinamo house');m.castShadow=m.receiveShadow=true;
 }
 return meshes;
}
