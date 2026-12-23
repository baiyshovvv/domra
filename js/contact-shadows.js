// Baked contact shadow: one translucent plane under the complex, optionally one
// instanced plane for parked cars. No shadow-map pass and no animated uniforms.
import * as THREE from 'three';

let texture;
function softTexture(){
 if(texture)return texture;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const c=canvas.getContext('2d'),g=c.createRadialGradient(128,128,18,128,128,126);
 g.addColorStop(0,'rgba(24,31,29,.34)');g.addColorStop(.55,'rgba(24,31,29,.19)');
 g.addColorStop(1,'rgba(24,31,29,0)');
 c.fillStyle=g;c.fillRect(0,0,256,256);
 texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 return texture;
}
function material(opacity=1){return new THREE.MeshBasicMaterial({
 map:softTexture(),transparent:true,opacity,depthWrite:false,polygonOffset:true,
 polygonOffsetFactor:-1,polygonOffsetUnits:-1,toneMapped:false
})}
const dummy=new THREE.Object3D();
export function createContactShadows(group,modelBox,quality){
 const count=3,mesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),material(.65),count);
 const towers=[
  [15.75,-18.47,35,43],[-14.05,19.02,35,43],
  [0,0,45,36] // podium, deliberately broad and faint
 ];
 towers.forEach(([x,z,w,d],i)=>{dummy.position.set(x,.055,z);dummy.rotation.set(0,0,0);dummy.scale.set(w,1,d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)});
 mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=false;mesh.receiveShadow=false;mesh.frustumCulled=false;
 mesh.visible=quality?.tier?.contactShadow??quality?.name!=='mobile';
 group.add(mesh);
 return {mesh,update(){mesh.visible=quality?.tier?.contactShadow??quality?.name!=='mobile'}};
}
export function createCarShadows(group,cars,quality){
 const mesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),material(.48),cars.length);
 cars.forEach(([x,z,yaw],i)=>{dummy.position.set(x,.025,z);dummy.rotation.set(0,yaw,0);dummy.scale.set(5.8,1,2.8);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)});
 mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=false;mesh.receiveShadow=false;
 mesh.visible=quality?.tier?.contactShadow??quality?.name!=='mobile';group.add(mesh);
 return {mesh,update(){mesh.visible=quality?.tier?.contactShadow??quality?.name!=='mobile'}};
}
export function createVignette(host,quality){
 const layer=document.createElement('div');
 layer.setAttribute('aria-hidden','true');
 layer.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:1;background:radial-gradient(ellipse at 50% 45%,transparent 55%,rgba(9,20,27,.13) 100%)';
 host.append(layer);
 const update=()=>{layer.hidden=!(quality?.tier?.vignette??quality?.name!=='mobile')};
 update();return {layer,update};
}
