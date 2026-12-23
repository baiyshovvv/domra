// Parked cars, low-poly but with a car silhouette: rounded lower body, tapered glasshouse, wheels, lamps.
// list: [x, z, yaw] — the car's length runs along local +x (front at +x). Five instanced meshes for any number of cars.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {contactShadowTexture} from './detail-noise.js';

// Calm realistic urban car palette (white, silver, graphite, black, deep navy, warm pewter).
const PAINT=[0xf0f0ee,0x1b1d20,0x8e9398,0xb8bcc0,0x24364a,0x3a3e42,0xc8c3b8,0x70767d,0x16191e,0xdcdad4];
let shared;
function parts(){
 if(shared)return shared;
 const body=new RoundedBoxGeometry(4.6,.66,1.84,3,.22);
 // Bonnet and boot slope down from the glasshouse, so the box reads as a car.
 {const p=body.getAttribute('position');for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);
  if(y>0)p.setY(i,y-Math.max(0,x-1.1)*.13-Math.max(0,-x-1.7)*.1)}body.computeVertexNormals()}
 // Glasshouse: a box whose top is pulled in and back, so the pillars rake like a real car.
 const cabin=new THREE.BoxGeometry(2.55,.48,1.66,1,1,1),p=cabin.getAttribute('position');
 for(let i=0;i<p.count;i++)if(p.getY(i)>0){p.setX(i,p.getX(i)*.66-.14);p.setZ(i,p.getZ(i)*.8)}
 cabin.computeVertexNormals();
 const wheel=new THREE.CylinderGeometry(.35,.35,.25,16).rotateX(Math.PI/2);
 const lamp=new THREE.BoxGeometry(.06,.12,.36);
 const roof=new RoundedBoxGeometry(1.78,.07,1.4,2,.03);   // body-coloured roof over the glass
 const shadowGeo=new THREE.PlaneGeometry(5.1,2.35).rotateX(-Math.PI/2);
 shared={body,cabin,wheel,lamp,roof,shadowGeo,
  paint:new THREE.MeshStandardMaterial({roughness:.30,metalness:.42}),
  glass:new THREE.MeshStandardMaterial({color:0x0e1318,roughness:.06,metalness:.65,envMapIntensity:1.4}),
  tyre:new THREE.MeshStandardMaterial({color:0x151515,roughness:.85}),
  lights:new THREE.MeshStandardMaterial({color:0xffffff,roughness:.4}),
  shadowMat:new THREE.MeshBasicMaterial({map:contactShadowTexture(),transparent:true,opacity:.68,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6})};
 return shared;
}

export function createCars(group,list,seed=1){
 let s=seed>>>0||1;const r=()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296};
 const P=parts(),n=list.length;
 const body=new THREE.InstancedMesh(P.body,P.paint,n),cabin=new THREE.InstancedMesh(P.cabin,P.glass,n);
 const roof=new THREE.InstancedMesh(P.roof,P.paint,n),wheel=new THREE.InstancedMesh(P.wheel,P.tyre,n*4),lamp=new THREE.InstancedMesh(P.lamp,P.lights,n*4);
 const shadow=new THREE.InstancedMesh(P.shadowGeo,P.shadowMat,n);
 const base=new THREE.Object3D(),m=new THREE.Matrix4(),local=new THREE.Matrix4(),c=new THREE.Color();
 list.forEach(([x,z,yaw],i)=>{
  base.position.set(x,0,z);base.rotation.set(0,yaw,0);base.updateMatrix();
  const len=.94+r()*.12;   // hatchbacks to saloons
  body.setMatrixAt(i,m.multiplyMatrices(base.matrix,local.makeScale(len,1,1).setPosition(0,.62,0)));
  body.setColorAt(i,c.setHex(PAINT[Math.floor(r()*PAINT.length)]));
  cabin.setMatrixAt(i,m.multiplyMatrices(base.matrix,local.makeTranslation(-.2*len,1.18,0)));
  roof.setMatrixAt(i,m.multiplyMatrices(base.matrix,local.makeTranslation(-.2*len-.14,1.44,0)));roof.setColorAt(i,c);
  shadow.setMatrixAt(i,m.multiplyMatrices(base.matrix,local.makeScale(len,1,1).setPosition(0,.034,0)));
  [[1.48,.8],[1.48,-.8],[-1.42,.8],[-1.42,-.8]].forEach(([wx,wz],k)=>wheel.setMatrixAt(i*4+k,m.multiplyMatrices(base.matrix,local.makeTranslation(wx*len,.35,wz))));
  [[2.29,.62,0xfff4de],[2.29,-.62,0xfff4de],[-2.29,.62,0xb0101a],[-2.29,-.62,0xb0101a]].forEach(([lx,lz,col],k)=>{
   lamp.setMatrixAt(i*4+k,m.multiplyMatrices(base.matrix,local.makeTranslation(lx*len,.74,lz)));lamp.setColorAt(i*4+k,c.setHex(col))});
 });
 body.castShadow=true;body.receiveShadow=true;cabin.castShadow=false;shadow.castShadow=false;shadow.receiveShadow=false;
 for(const mesh of [body,cabin,roof,wheel,lamp,shadow])group.add(mesh);
 return [body,cabin,roof,wheel,lamp,shadow];
}
