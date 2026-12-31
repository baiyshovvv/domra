// Parked cars seen from a street or a balcony: a drawn body with bonnet, sloping screens and wheel arches, windows between
// painted pillars, tyres with rims, lamps. Any number of cars is five instanced meshes.
// list: [x, z, yaw] — the car's length runs along local +x (front at +x); a fourth item {y, pitch, model, tint} — a car on a slope, and which one.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {contactShadowTexture} from './detail-noise.js';

// Calm realistic urban car palette (white, silver, graphite, black, deep navy, warm pewter).
const PAINT=[0xf0f0ee,0x1b1d20,0x8e9398,0xb8bcc0,0x24364a,0x3a3e42,0xc8c3b8,0x70767d,0x16191e,0xdcdad4];
let shared;
/** Every row of drawn cars: js/real-cars.js puts real ones in the place of the near ones. */
export const carSets=[];
// A skin over cross-sections along the car: each is a list of [y, half width] from the sill up to the middle line.
function skin(sections){
 const p=[],ix=[],m=sections[0][1].length,row=2*m-1;
 for(const [x,ring] of sections)for(let i=0;i<row;i++){const [y,w]=ring[i<m?i:row-1-i];p.push(x,y,i<m?w:-w)}
 for(let s=0;s<sections.length-1;s++)for(let i=0;i<row-1;i++){const a=s*row+i,b=a+row;ix.push(a,b,a+1,b,b+1,a+1)}
 // Ends closed as fans.
 for(const [s,flip] of [[0,1],[sections.length-1,0]])for(let i=1;i<row-1;i++){const a=s*row;flip?ix.push(a,a+i,a+i+1):ix.push(a,a+i+1,a+i)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g.toNonIndexed();
}
function polygons(list){   // flat pieces, both sides
 const p=[];for(const q of list)for(const s of [1,-1])for(let i=1;i<q.length-1;i++){const t=[q[0],q[i],q[i+1]].map(([x,y,z])=>[x,y,z*s]);if(s<0)t.reverse();p.push(...t.flat())}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.computeVertexNormals();return g;
}
function parts(){
 if(shared)return shared;
 // [x, height of the top, half width, belt height]
 const lower=[[-2.28,.70,.70,.56],[-2.2,.90,.80,.66],[-1.95,.97,.87,.74],[-1.4,1.0,.905,.78],[-.6,.97,.915,.78],[.4,.95,.915,.77],[1.0,.93,.905,.76],[1.5,.86,.89,.72],[1.95,.77,.85,.66],[2.18,.67,.77,.58],[2.28,.52,.66,.48]]
  .map(([x,top,w,belt])=>[x,[[.22,w*.93],[.34,w*.985],[belt*.8,w],[belt,w*.985],[top-.03,w*.90],[top,w*.80],[top+.015,0]]]);
 const roof=[[-1.92,.96,.78],[-1.45,1.20,.70],[-1.05,1.395,.635],[-.5,1.455,.62],[.05,1.44,.62],[.42,1.36,.635],[.85,1.13,.71],[1.22,.92,.79]]
  .map(([x,top,w])=>[x,[[.88,.80],[Math.max(.885,top-.09),w+.03],[Math.max(.89,top-.02),w-.05],[top,0]]]);
 const body=mergeGeometries([skin(lower),skin(roof)].map(g=>{g.deleteAttribute('uv');return g}));
 const side=(x,y)=>{const t=(y-.9)/.5;return [x,y,.815-.155*t]};
 const glass=polygons([
  [side(-.42,.95),side(.93,.95),side(.52,1.27),side(.36,1.335),side(-.42,1.36)],[side(-1.42,.97),side(-.5,.95),side(-.5,1.36),side(-.98,1.33),side(-1.2,1.24)],
  [[.47,1.35,0],[.50,1.33,.54],[1.17,.96,.64],[1.215,.945,0]],[[-1.82,1.0,.62],[-1.10,1.375,.52],[-1.08,1.40,0],[-1.9,1.0,0]]]);
 // Screens lie a finger above the painted shell.
 {const p=glass.attributes.position,n=glass.attributes.normal;for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)+n.getX(i)*.025,p.getY(i)+n.getY(i)*.025,p.getZ(i)+n.getZ(i)*.025)}
 const tone=(g,c)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const a=new Float32Array(g.attributes.position.count*3);for(let i=0;i<a.length;i+=3)a.set(c,i);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g};
 const disc=(r,z,c,n)=>tone(new THREE.CircleGeometry(r,n).translate(0,0,z),c),turn=g=>g.clone().rotateY(Math.PI);
 const arch=disc(.385,.128,[.006,.006,.007],18),rim=disc(.225,.142,[.42,.43,.45],14),hub=disc(.07,.146,[.08,.08,.085],8);
 const spokes=[0,1,2,3,4].map(i=>tone(new THREE.PlaneGeometry(.055,.13).translate(0,.145,.144).rotateZ(i*Math.PI*.4+.63),[.015,.015,.017]));
 const face=[disc(.325,.135,[.014,.014,.015],18),arch,rim,hub,...spokes];
 const wheel=mergeGeometries([tone(new THREE.CylinderGeometry(.33,.33,.25,18,1,true).rotateX(Math.PI/2),[.014,.014,.015]),...face,...face.map(turn)]);
 const lamp=new THREE.BoxGeometry(.10,.10,.36);
 const shadowGeo=new THREE.PlaneGeometry(5.1,2.35).rotateX(-Math.PI/2);
 shared={body,glass,wheel,lamp,shadowGeo,
  paint:new THREE.MeshStandardMaterial({roughness:.27,metalness:.35}),
  window:new THREE.MeshStandardMaterial({color:0x0b0f13,roughness:.05,metalness:.2,envMapIntensity:1.5,side:THREE.DoubleSide}),
  tyre:new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.6,metalness:.2}),
  lights:new THREE.MeshStandardMaterial({color:0xffffff,roughness:.25}),
  shadowMat:new THREE.MeshBasicMaterial({map:contactShadowTexture(),transparent:true,opacity:.68,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6})};
 return shared;
}

export function createCars(group,list,seed=1){
 let s=seed>>>0||1;const r=()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296};
 const P=parts(),n=list.length;
 const body=new THREE.InstancedMesh(P.body,P.paint,n),cabin=new THREE.InstancedMesh(P.glass,P.window,n);
 const wheel=new THREE.InstancedMesh(P.wheel,P.tyre,n*4),lamp=new THREE.InstancedMesh(P.lamp,P.lights,n*4);
 const shadow=new THREE.InstancedMesh(P.shadowGeo,P.shadowMat,n);
 const base=new THREE.Object3D(),m=new THREE.Matrix4(),local=new THREE.Matrix4(),c=new THREE.Color();
 list.forEach(([x,z,yaw,{y=0,pitch=0}={}],i)=>{
  base.position.set(x,y,z);base.rotation.set(0,yaw,pitch,'YXZ');base.updateMatrix();
  const len=.92+r()*.12,tall=r();   // hatchbacks to saloons, every fourth a crossover
  const up=tall<.25?1.13:1;
  body.setMatrixAt(i,m.multiplyMatrices(base.matrix,local.makeScale(len,up,1)));
  body.setColorAt(i,c.setHex(PAINT[Math.floor(r()*PAINT.length)]));
  cabin.setMatrixAt(i,m);
  shadow.setMatrixAt(i,m.multiplyMatrices(base.matrix,local.makeScale(len,1,1).setPosition(0,.034,0)));
  [[1.42,.80],[1.42,-.80],[-1.38,.80],[-1.38,-.80]].forEach(([wx,wz],k)=>wheel.setMatrixAt(i*4+k,m.multiplyMatrices(base.matrix,local.makeTranslation(wx*len,.33,wz))));
  [[2.16,.55,.64,0xfff4de],[2.16,-.55,.64,0xfff4de],[-2.2,.58,.78,0x8c0d15],[-2.2,-.58,.78,0x8c0d15]].forEach(([lx,lz,ly,col],k)=>{
   lamp.setMatrixAt(i*4+k,m.multiplyMatrices(base.matrix,local.makeRotationY(-Math.sign(lx*lz)*.28).setPosition(lx*len,ly*up,lz)));lamp.setColorAt(i*4+k,c.setHex(col))});
 });
 body.castShadow=true;body.receiveShadow=true;cabin.castShadow=false;shadow.castShadow=false;shadow.receiveShadow=false;
 for(const mesh of [body,cabin,wheel,lamp,shadow])group.add(mesh);
 carSets.push({group,list,body,cabin,wheel,lamp});
 return [body,cabin,wheel,lamp,shadow];
}
