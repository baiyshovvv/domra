// How the building stands on the ground. In the model the lowest entrance steps and the feet of the ramps lie 0.75 m above
// its zero level (two steps of 15 cm up to the ground floor at 1.05), so the whole model goes down until they rest on the paving.
import * as THREE from 'three';

export const BASE_DROP=.7;
// Entrance steps and ramps, measured on the model (scene metres): [minX,maxX,minZ,maxZ]. No planting grows through them.
const SOUTH=[[-5.35,-2.73,-35.38,-33.88],[11.87,14.66,-35.38,-33.88],[20.12,22.91,-35.38,-33.88]];
export const STEPS=[[8.7,20.53,-3.07,-.62],[-2.75,-.9,18.62,25.58],[-27.45,-25.2,-18.23,-12.13],[-27.6,-25.35,9.03,23.43],...SOUTH];
// Two planters of the model at the east facade: concrete kerbs, open at one end. Inside: [minX,maxX,minZ,maxZ,open end z].
export const PLANTERS=[[-27.6,-26.4,-3.53,1.57,-3.53],[-27.6,-26.4,-25.63,-20.53,-20.53]];
const TAKEN=[...STEPS,...PLANTERS.map(([,,c,d])=>[-28,-26.3,c-.4,d+.4])];
export const onSteps=(x,z,r=0)=>TAKEN.some(([a,b,c,d])=>x>a-r&&x<b+r&&z>c-r&&z<d+r);

// In the model the kerbs' lower edge hangs 30 cm above the paving: it goes down to it (in memory, not in the file).
export function seatPlanters(building){
 building.updateMatrixWorld(true);const v=new THREE.Vector3();
 building.traverse(o=>{
  if(!o.isMesh||!/FUNDAMENT/.test([].concat(o.material)[0].name||''))return;
  const p=o.geometry.attributes.position,down=.3/o.getWorldScale(new THREE.Vector3()).y;
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(v.x<-25&&v.y>.3&&v.y<.4)p.setY(i,p.getY(i)-down)}
  p.needsUpdate=true;
 });
}

// The landings of the three south doors are thinner in the model and stay 15 cm above the paving: one more step under each.
export function createLowerSteps(group){
 const mat=new THREE.MeshStandardMaterial({color:0xb4b8bc,roughness:.85});
 for(const [a,b,c,d] of SOUTH){
  const step=new THREE.Mesh(new THREE.BoxGeometry(b-a+.6,.15,d-c+.3),mat);
  step.position.set((a+b)/2,.08,(c+d)/2-.15);step.castShadow=step.receiveShadow=true;group.add(step);
 }
}
