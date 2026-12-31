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
/** Geometry of all models in one degree of detail: 'hi' (cars-hi.bin, 3.8 MB), 'lo' or 'far' (both in cars-lo.bin). */
export async function carFiles(kind){
 const file=kind==='hi'?'hi':'lo';
 common??=Promise.all([get('cars.json','json'),new THREE.TextureLoader().loadAsync(DIR+'cars.webp')]).then(([meta,map])=>{map.flipY=false;map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;return {meta,material:surface(map)}});
 const [{meta,material},bin]=await Promise.all([common,files[file]??=get('cars-'+file+'.bin','arrayBuffer')]);
 return {material,names:Object.keys(meta),models:Object.values(meta).map(({lods})=>{
  const {at,vertices:n,indices}=lods.find(l=>l.lod===kind),g=new THREE.BufferGeometry(),part=(name,Type,size,offset)=>g.setAttribute(name,new THREE.BufferAttribute(new Type(bin,at+n*offset,n*size),size,true));
  part('position',Int16Array,4,0);part('normal',Int8Array,4,8);part('color',Uint8Array,4,12);part('surf',Uint8Array,4,16);part('uv',Uint16Array,2,20);
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin,at+n*24,indices),1));return g;
 })};
}
// How far from the eye each kind is drawn, metres; a car changes only 10 % beyond the line, so it does not flicker between two.
const REACH=[32,105];
/** Changes the drawn cars within `far` metres of the plot for real ones. `fine`: the detailed kind near the eye (not on phones and
 *  tablets), it comes after the others. `warm(meshes)` is awaited before the cars are shown (shaders).
 *  Returns {update(camera)}: called before every frame (stage.beforeRender), it chooses the kind of every car when the eye has moved. */
export async function createRealCars({fine=true,far=230,warm=null}={}){
 const [light,plain]=await Promise.all([carFiles('lo'),carFiles('far')]),{models,material,names}=light,kinds=[null,models,plain.models];
 const p=new THREE.Vector3(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),one=new THREE.Vector3(UNIT,UNIT,UNIT),m=new THREE.Matrix4(),c=new THREE.Color();
 let s=2027;const r=()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296};
 const own=models.length-1,spot=carSets.flatMap(({list})=>list).reduce((a,b)=>Math.hypot(a[0]-FAMILY.x,a[1]-FAMILY.z)<=Math.hypot(b[0]-FAMILY.x,b[1]-FAMILY.z)?a:b);
 let last=-1;const swaps=[],rows=[];   // rows: the cars of one model in one group, with a mesh for each kind
 for(const {group,list,body,cabin,wheel,lamp} of carSets){
  const byModel=models.map(()=>[]),left=[];
  list.forEach((place,i)=>{
   const [x,z,yaw,slope]=place;
   if(slope){byModel[names.indexOf(slope.model)].push({x,z,kind:-1,matrix:new THREE.Matrix4().compose(p.set(x,slope.y+.01,z),q.setFromEuler(new THREE.Euler(0,yaw,slope.pitch,'YXZ')),one),tint:slope.tint});return}
   const d=Math.hypot(Math.max(0,Math.abs(x)-48),Math.max(0,Math.abs(z)-55));let k=Math.floor(r()*own),tint=PAINT[Math.floor(r()*PAINT.length)];
   if(d>far){left.push(i);return}if(k===last)k=(k+1)%own;last=k;if(place===spot){k=own;tint=FAMILY.tint}
   byModel[k].push({x,z,kind:-1,matrix:new THREE.Matrix4().compose(p.set(x,.01,z),q.setFromAxisAngle(up,yaw),one),tint});
  });
  // The drawn cars that stay move to the front of their lists; the others are not drawn at all.
  swaps.push(()=>{for(const [o,n] of [[body,1],[cabin,1],[wheel,4],[lamp,4]]){
   for(const a of [o.instanceMatrix,o.instanceColor])if(a){const w=a.itemSize*n;left.forEach((i,to)=>a.array.copyWithin(to*w,i*w,(i+1)*w));a.needsUpdate=true}
   o.count=left.length*n;o.visible=left.length>0}});
  byModel.forEach((cars,k)=>{
   if(!cars.length)return;const sphere=new THREE.Box3().setFromPoints(cars.map(({x,z})=>new THREE.Vector3(x,1,z))).getBoundingSphere(new THREE.Sphere());sphere.radius+=4;
   const meshes=[0,1,2].map(kind=>{if(!kind&&!fine)return null;
    const o=new THREE.InstancedMesh(kinds[kind||1][k],material,cars.length);o.setColorAt(0,c.setHex(0xffffff));o.boundingSphere=sphere;o.castShadow=o.receiveShadow=true;o.name='real cars';o.visible=false;o.renderOrder=body.renderOrder;return o});
   rows.push({group,k,cars,meshes});
  });
 }
 const eye=new THREE.Vector3(1e9,0,0);let detailed=false;
 function update({position:e},force=false){
  if(!force&&e.distanceToSquared(eye)<4)return;eye.copy(e);
  for(const {cars,meshes} of rows){
   let changed=force;
   for(const car of cars){
    const d=Math.hypot(car.x-e.x,e.y,car.z-e.z),limit=i=>REACH[i]*(car.kind>=0&&car.kind<=i?1.1:1);
    const kind=detailed&&d<limit(0)?0:d<limit(1)?1:2;if(kind!==car.kind){car.kind=kind;changed=true}
   }
   if(!changed)continue;
   meshes.forEach((o,kind)=>{if(!o)return;let n=0;for(const car of cars)if(car.kind===kind){o.setMatrixAt(n,car.matrix);o.setColorAt(n++,c.setHex(car.tint))}
    o.count=n;o.visible=n>0;o.instanceMatrix.needsUpdate=o.instanceColor.needsUpdate=true});
  }
 }
 await warm?.(rows.flatMap(({meshes})=>meshes.slice(1)));
 for(const f of swaps)f();for(const {group,meshes} of rows)for(const o of meshes)if(o)group.add(o);
 if(fine)carFiles('hi').then(({models})=>{for(const {k,meshes} of rows)meshes[0].geometry=models[k];detailed=true;eye.x=1e9}).catch(e=>console.error('cars',e));
 return {update};
}
