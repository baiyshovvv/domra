// People: still figures of real height (women 1.65–1.71 m, men 1.76–1.83 m, children 1.17–1.33 m), so the size of the yard and of the
// rooms is seen. Outside — by the fountain, on the playground, on the roof terrace and on the pavements of both streets (PLACES). In every furnished flat —
// someone on the sofa, a woman at the hob, a child in the bedroom; who they are differs from flat to flat (peopleInFlat).
// Models — Microsoft Rocketbox (MIT, assets/people/LICENSES.md), posed and packed ahead by tools/people/. «Лёгкий» has nobody outside.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {contactShadowTexture} from './detail-noise.js';

const FOUNTAIN=[7.24,6.585],SEAT=.54,TERRACE=10.29;
// Looks from one point at another: a figure faces its own +z.
const face=(x,z,tx,tz)=>Math.atan2(tx-x,tz-z);
const bench=(i,off)=>{   // a place on bench i of the fountain, `off` metres from its middle
 const a=Math.PI/4+i*Math.PI/2,r=3.72,c=Math.cos(a),s=Math.sin(a);
 return [FOUNTAIN[0]+c*r-s*off,FOUNTAIN[1]+s*r+c*off,face(c,s,0,0)];
};
// name: [x, z, turn, height of the floor]
const PLACES={
 talk1:[11.9,7.7,face(11.9,7.7,12.5,8.55),.03],listen1:[12.5,8.55,face(12.5,8.55,11.9,7.7),.03],
 sit1:[...bench(1,-.4),'seat'],sit2:[...bench(3,.35),'seat'],
 mother:[15.6,4.1,face(15.6,4.1,16.3,4.75),.1],girl:[16.3,4.75,face(16.3,4.75,15.6,4.1),.1],
 father:[14.5,5.6,face(14.5,5.6,15.4,6.3),.1],boy:[15.4,6.3,face(15.4,6.3,14.5,5.6),.1],
 talk2:[-9.6,-16.6,face(-9.6,-16.6,-10.4,-17.2),TERRACE],listen2:[-10.4,-17.2,face(-10.4,-17.2,-9.6,-16.6),TERRACE],idle1:[-11.4,-25.2,2.6,TERRACE],
 walk1:[-28.5,-6.2,Math.PI,-.03],walk2:[-28.7,-20.5,0,-.03],wait1:[-28.4,-12.6,-2.2,-.03],
 walk3:[-9.5,-36.4,-Math.PI/2,-.03],walk4:[4.2,-36.7,Math.PI/2,-.03]
};

const DIR='./assets/people/',images=new Map(),files=new Map();
const picture=model=>{if(!images.has(model))images.set(model,new THREE.ImageLoader().loadAsync(DIR+model+'.webp'));return images.get(model)};
const figures=file=>{if(!files.has(file))files.set(file,new GLTFLoader().loadAsync(DIR+file).catch(e=>{files.delete(file);throw e}));return files.get(file)};
async function look(model,half,fades=false){
 const img=await picture(model);let source=img;
 if(half){source=document.createElement('canvas');source.width=img.width/2;source.height=img.height/2;source.getContext('2d').drawImage(img,0,0,source.width,source.height)}
 const map=new THREE.Texture(source);map.colorSpace=THREE.SRGBColorSpace;map.flipY=false;map.anisotropy=4;map.needsUpdate=true;
 const m=new THREE.MeshStandardMaterial({map,roughness:.82,alphaTest:.5,side:THREE.DoubleSide});
 if(fades){   // in a flat a figure dissolves as one comes up to it (1.2 to 0.8 m), like the doors of js/walk.js: nobody blocks the way or the view
  m.onBeforeCompile=s=>{
   s.vertexShader='varying float vNear;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvNear=smoothstep(.8,1.2,distance(cameraPosition,vec3(modelMatrix[3].x,clamp(cameraPosition.y,modelMatrix[3].y,modelMatrix[3].y+1.8),modelMatrix[3].z)));');
   s.fragmentShader='varying float vNear;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(vNear<.999&&vNear<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))+.001)discard;');
  };
  m.customProgramCacheKey=()=>'person';
 }
 return m;
}
function shadows(spots){   // soft contact shadows under the feet: [x, y, z, turn]
 const m=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:contactShadowTexture(),transparent:true,opacity:.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6}),spots.length),d=new THREE.Object3D();
 spots.forEach(([x,y,z,turn],i)=>{d.position.set(x,y+.012,z);d.rotation.y=turn;d.scale.set(.75,1,.62);d.updateMatrix();m.setMatrixAt(i,d.matrix)});
 m.computeBoundingSphere();m.name='person-shadow';return m;
}

/** `late`: the site is open already — one figure at a time, so that the picture does not stop for all of them at once. */
export async function createPeople(group,half,late=()=>false){
 const {scene}=await figures('people.glb'),root=new THREE.Group(),spots=[],looks=new Map();root.name='people';
 await Promise.all([...scene.children].map(async mesh=>{
  const [x,z,turn,floor]=PLACES[mesh.name],model=mesh.userData.model;
  if(!looks.has(model))looks.set(model,look(model,half));   // one material for a model, whatever the number of its figures
  mesh.material=await looks.get(model);
  mesh.position.set(x,floor==='seat'?SEAT-mesh.userData.seat:floor,z);mesh.rotation.y=turn;mesh.castShadow=mesh.receiveShadow=true;
  if(floor!=='seat')spots.push([x,floor,z,turn]);
  root.add(mesh);
 }));
 root.add(shadows(spots));
 if(late()){const all=[...root.children];root.clear();group.add(root);for(const o of all){root.add(o);await new Promise(done=>setTimeout(done,90))}}
 group.add(root);return root;
}

/** The figures of the flats, before one is opened. */
export const peopleAhead=()=>figures('flat.glb');
/** Meshes for a flat: `place(item)` gives the scene point and the turn of a piece of furniture; the same flat always has the same people. */
export async function peopleInFlat({layout,seed,place,floorY,half}){
 const {scene}=await figures('flat.glb');let n=0;for(const c of seed)n=Math.imul(n^c.charCodeAt(0),16777619)>>>0;
 const next=()=>{n=Math.imul(n^n>>>15,2246822507)>>>0;n^=n>>>13;return n>>>0},taken=new Set(),out=[],spots=[];
 const choose=kind=>{   // nobody is twice in one flat
  const free=scene.children.filter(o=>o.name.startsWith(kind)&&!taken.has(o.userData.model)),o=free[next()%free.length];taken.add(o.userData.model);return o;
 };
 const put=async(kind,p,turn,ahead,seat)=>{
  const from=choose(kind),mesh=new THREE.Mesh(from.geometry,await look(from.userData.model,half,true));
  mesh.name='person-'+from.name;mesh.scale.copy(from.scale);mesh.castShadow=mesh.receiveShadow=true;mesh.raycast=()=>{};
  mesh.position.set(p.x+Math.sin(turn)*ahead,floorY+(seat?seat-from.userData.seat:0),p.z+Math.cos(turn)*ahead);return [mesh,seat];
 };
 const sofa=layout.items.find(i=>i.type==='sofa'),hob=layout.items.find(i=>i.type==='kitchen_hob'),child=layout.people?.child,jobs=[];
 if(hob){const {p,turn}=place(hob);jobs.push([put('cook',p,turn,.60),turn+Math.PI])}
 if(sofa){const {p,turn}=place(sofa);jobs.push([put('sofa',p,turn,.17,.50),turn])}
 if(child){const {p}=place({at:child});jobs.push([put('child',p,0,0),child[2]*Math.PI/180])}
 for(const [job,turn] of jobs){const [mesh,seat]=await job;mesh.rotation.y=turn;out.push(mesh);if(!seat)spots.push([mesh.position.x,floorY,mesh.position.z,turn])}
 if(spots.length)out.push(shadows(spots));
 return out;
}
