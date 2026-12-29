import * as THREE from 'three';
import {BASE_DROP} from './building-base.js';

// The fourth-floor common-core partitions are extracted only where the selected
// floor's source OBJ is missing them. Each floor has its own audited geometry.
export function createCommonWalls({group,modelOffset,planes,buildingMaterials}){
 const material=([...buildingMaterials].find(m=>m.name==='Стены')||new THREE.MeshStandardMaterial({color:0xd2d0ca})).clone();
 Object.assign(material,{clippingPlanes:planes,clipIntersection:true,clipShadows:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});   // in the planes of the building's walls: these win
 let current=null,mesh=null,token=0,visible=true;
 function clear(){
  ++token;if(mesh){group.remove(mesh);mesh.geometry.dispose();mesh=null}current=null;
 }
 function show(t,n){
  const key=t&&n>=5&&n<=16&&n!==6?`${t}-${String(n).padStart(2,'0')}`:null;
  if(key===current)return;
  clear();if(!key)return;current=key;
  const request=token;
  fetch(`data/common/${key}.json`).then(r=>{if(!r.ok)throw new Error(`${r.status} ${key}`);return r.json()}).then(data=>{
   if(request!==token)return;
   const raw=data.triangles;
   if(!raw.length)return;
   const positions=new Float32Array(raw.length);
   for(let i=0;i<raw.length;i+=3){
    positions[i]=modelOffset.x-raw[i]/1000;
    positions[i+1]=14.55-BASE_DROP+(n-4)*3.6+raw[i+2]/1000;
    positions[i+2]=modelOffset.z+raw[i+1]/1000;
   }
   const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
   geometry.computeVertexNormals();
   mesh=new THREE.Mesh(geometry,material);mesh.name=`common-walls-${key}`;
   mesh.castShadow=true;mesh.receiveShadow=true;mesh.visible=visible;group.add(mesh);
  }).catch(e=>{if(request===token)console.error('common walls',e)});
 }
 return {show,clear,set visible(v){visible=v;if(mesh)mesh.visible=v}};
}
