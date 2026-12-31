// Real parked cars (models sent by the owner, 2026-12-31; authors and licences — assets/cars/LICENSES.md): the drawn cars of js/cars.js near the
// complex give way to them, model and paint at random but the same at every visit. One file with eight cars in two degrees of detail, one
// material for all: colour, metal and gloss are kept in the vertices, lamps and wheels take a small shared picture. Packed by tools/cars/.
import * as THREE from 'three';
import {carSets} from './cars.js';

const DIR='./assets/cars/',UNIT=3;   // positions are stored as shares of 3 m
const PAINT=[0xf2f2ef,0xf2f2ef,0xe4e5e4,0x0c0d0f,0x0c0d0f,0x15171a,0x34383c,0x8d9296,0xb9bdc0,0x16233a,0x3a1519];
// The owner's family car (Hyundai Sonata, the last model in the file): one only, at the place nearest to this point by the main front.
const FAMILY={x:-41,z:-26,tint:0x5d564d};
function surface(map){
 const m=new THREE.MeshStandardMaterial({map,vertexColors:true,envMapIntensity:1.15});m.name='real cars';
 m.customProgramCacheKey=()=>'real-car';
 m.onBeforeCompile=s=>{
  s.vertexShader='attribute vec3 surf;\nvarying vec2 vSurf;\n'+s.vertexShader.replace('#include <color_vertex>',
   'vColor=vec4(color.rgb*color.rgb,1.);vSurf=surf.yz;\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb*=mix(vec3(1.),instanceColor,surf.x);\n#endif');
  s.fragmentShader='varying vec2 vSurf;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=vSurf.y;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vSurf.x;');
 };
 return m;
}
const get=(name,kind)=>fetch(DIR+name).then(r=>{if(!r.ok)throw Error(name+' '+r.status);return r[kind]()});
const files={};let common;
/** Geometry of all models in one degree of detail: 'hi' (3.8 MB) or 'lo' (1.5 MB). */
export async function carFiles(kind){
 common??=Promise.all([get('cars.json','json'),new THREE.TextureLoader().loadAsync(DIR+'cars.webp')]).then(([meta,map])=>{map.flipY=false;map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;return {meta,material:surface(map)}});
 const [{meta,material},bin]=await Promise.all([common,files[kind]??=get('cars-'+kind+'.bin','arrayBuffer')]);
 return {material,models:Object.values(meta).map(({lods})=>{
  const {at,vertices:n,indices}=lods.find(l=>l.lod===kind),g=new THREE.BufferGeometry(),part=(name,Type,size,offset)=>g.setAttribute(name,new THREE.BufferAttribute(new Type(bin,at+n*offset,n*size),size,true));
  part('position',Int16Array,4,0);part('normal',Int8Array,4,8);part('color',Uint8Array,4,12);part('surf',Uint8Array,4,16);part('uv',Uint16Array,2,20);
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin,at+n*24,indices),1));return g;
 })};
}
/** `warm(meshes)` is awaited before the cars are shown (shaders). Changes the drawn cars for real ones: the detailed kind within `near` metres of the plot, the light kind within `far`. `near` 0 — a phone or a tablet: light ones only. */
export async function createRealCars({near=30,far=230,warm=null}={}){
 const [light,fine]=await Promise.all([carFiles('lo'),near?carFiles('hi'):null]),{models,material}=light,added=[],p=new THREE.Vector3(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),one=new THREE.Vector3(UNIT,UNIT,UNIT),none=new THREE.Matrix4().makeScale(0,0,0),m=new THREE.Matrix4(),c=new THREE.Color();
 let s=2027;const r=()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296};
 const own=models.length-1,spot=carSets.flatMap(({list})=>list).reduce((a,b)=>Math.hypot(a[0]-FAMILY.x,a[1]-FAMILY.z)<=Math.hypot(b[0]-FAMILY.x,b[1]-FAMILY.z)?a:b);
 let last=-1;const gone=[];
 for(const {group,list,body,cabin,wheel,lamp} of carSets){
  const kinds=models.map(()=>[[],[]]);
  list.forEach((place,i)=>{
   const [x,z,yaw]=place;
   const d=Math.hypot(Math.max(0,Math.abs(x)-48),Math.max(0,Math.abs(z)-55));let k=Math.floor(r()*own),tint=PAINT[Math.floor(r()*PAINT.length)];
   if(d>far)return;if(k===last)k=(k+1)%own;last=k;if(place===spot){k=own;tint=FAMILY.tint}
   kinds[k][d<near?0:1].push([x,z,yaw,tint]);
   gone.push(()=>{body.setMatrixAt(i,none);cabin.setMatrixAt(i,none);for(let j=0;j<4;j++){wheel.setMatrixAt(i*4+j,none);lamp.setMatrixAt(i*4+j,none)}});
  });
  kinds.forEach((lods,k)=>lods.forEach((cars,l)=>{
   if(!cars.length)return;const mesh=new THREE.InstancedMesh((l?light:fine).models[k],material,cars.length);
   cars.forEach(([x,z,yaw,tint],i)=>{mesh.setMatrixAt(i,m.compose(p.set(x,.01,z),q.setFromAxisAngle(up,yaw),one));mesh.setColorAt(i,c.setHex(tint))});
   mesh.castShadow=mesh.receiveShadow=true;mesh.name='real cars';mesh.computeBoundingSphere();added.push([group,mesh]);
  }));
  gone.push(()=>{for(const o of [body,cabin,wheel,lamp])o.instanceMatrix.needsUpdate=true});
 }
 const meshes=added.map(([,mesh])=>mesh);await warm?.(meshes);
 for(const f of gone)f();for(const [group,mesh] of added)group.add(mesh);
 return meshes;
}
