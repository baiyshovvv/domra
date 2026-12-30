import * as THREE from 'three';
import {getFoliageTexture} from './trees.js';
import {snowOn,softCutout} from './season.js';

/** Leaves of the shrub below; `snow` — options of snowOn; `map` — another picture of leaves. Instance colours carry the leaf colour itself. */
export function shrubMaterial(snow,map=getFoliageTexture(true)){
 const m=snowOn(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.93,map,alphaTest:.3,side:THREE.DoubleSide,vertexColors:true}),snow);
 // The leaf cards carry the round normals of the shrub: do not flip them on back faces (as in js/trees.js), or half the leaves turn black.
 const before=m.onBeforeCompile,key=m.customProgramCacheKey();
 m.onBeforeCompile=(sh,r)=>{before.call(m,sh,r);sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')};
 m.customProgramCacheKey=()=>key+'|shrub';
 return softCutout(m);
}

// One reusable 68-triangle shrub: a shaded core and 24 leaf clusters.
// Local random sequence keeps the existing landscape placement unchanged.
export function createShrubGeometry(){
 const p=[],n=[],uv=[],colors=[];
 let seed=731;
 const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
 const point=new THREE.Vector3(),normal=new THREE.Vector3();
 const add=(geometry,matrix,core=false)=>{
  const g=geometry.index?geometry.toNonIndexed():geometry;
  for(let i=0;i<g.attributes.position.count;i++){
   point.fromBufferAttribute(g.attributes.position,i).applyMatrix4(matrix);
   p.push(point.x,point.y,point.z);
   normal.copy(point);normal.y+=.25;normal.normalize();n.push(normal.x,normal.y,normal.z);
   uv.push(core?.5:g.attributes.uv.getX(i),core?.5:g.attributes.uv.getY(i));
   const tone=core?.58:.72+.22*Math.max(0,normal.y);colors.push(tone,tone,tone);
  }
  if(g!==geometry)g.dispose();
 };
 const core=new THREE.IcosahedronGeometry(.82,0),card=new THREE.PlaneGeometry(.8,.8);
 add(core,new THREE.Matrix4(),true);
 for(let i=0;i<24;i++){
  const y=-.55+1.5*(i+.5)/24,a=i*2.399963,r=Math.sqrt(1-y*y);
  const position=new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r).multiplyScalar(.76);
  const rotation=new THREE.Quaternion().setFromEuler(new THREE.Euler((random()-.5)*1.3,-a+Math.PI/2,(random()-.5)*1.5));
  const scale=.8+random()*.4;
  add(card,new THREE.Matrix4().compose(position,rotation,new THREE.Vector3(scale,scale,1)));
 }
 core.dispose();card.dispose();
 const g=new THREE.BufferGeometry();
 for(const [key,values,size] of [['position',p,3],['normal',n,3],['uv',uv,2],['color',colors,3]])g.setAttribute(key,new THREE.Float32BufferAttribute(values,size));
 g.computeBoundingSphere();return g;
}
