// Plants on the terraces of the 17th floor, behind the glass railing, after the renders of the project («Токтоналиева .pdf»; owner, 2026-12-31):
// on the south and north terraces of both towers three pairs of loose evergreen shrubs — at both corners and in the middle — and three
// slim cypresses at the south-east corner. The free strip between railing and glazing was measured on a section of the model.
// The kinds of the pots and the shrubs are ours: the renders show no pots.
import * as THREE from 'three';
import {createShrubGeometry,shrubMaterial} from './shrub-geometry.js';
import {createTerraceKit,PAINT} from './terrace-furniture.js';
import {createTerracePlants} from './terrace-plants.js';
import {floorTop} from './explorer.js';

// Railing of tower A: east x 3.77, west 27.73, south z −34.56, north −2.39, corners of 2.45 m. Tower B is the same, moved.
const EAST=3.77,WEST=27.73,SOUTH=-34.56,NORTH=-2.39,R=2.45,TOWERS=[[0,0],[-29.8,37.5]];
const PAIRS=[6.7,8.5,15.0,16.9,24.2,25.9],FROM_RAIL=.62;   // the door to the terrace is at x 9.4–10.1
const SPIRES=[-32.55,-31.95,-31.35];                       // z, in the strip 0.78 m wide by the first east window
const GREENS=[0x66864c,0x708f55,0x5c7a47];

export function createCrownPlants(group,{light=false}={}){
 const root=new THREE.Group(),pots=[];root.name='crown plants';root.position.y=floorTop(17)+.02;group.add(root);
 const add=(mesh,cast=true)=>{mesh.castShadow=cast;mesh.receiveShadow=true;root.add(mesh);return mesh};
 let seed=1717;const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
 const kit=createTerraceKit({light}),{plant,finish}=createTerracePlants({light}),spires=[];
 for(const [dx,dz] of TOWERS){
  for(const [rail,s] of [[SOUTH,1],[NORTH,-1]])for(const px of PAIRS){
   const c=Math.min(Math.max(px,EAST+R),WEST-R),curve=R-Math.sqrt(R*R-(px-c)**2),x=px+dx,z=rail+s*(FROM_RAIL+curve)+dz,k=1.25+rand()*.25,top=kit.pot(x,0,z,.29,.5,PAINT.charcoal);
   const leaves=GREENS[rand()*GREENS.length|0],turn=rand()*6.28;   // a loose bush about 2.5 m high with its pot: overlapping tufts round a leaning stem, ragged at the top
   for(let n=0;n<9;n++){
    const y=-.16+n*.155,a=turn+n*2.4,full=Math.sin(Math.PI*Math.min(1,(n+2.2)/10.6)),out=.05+.17*full*rand(),up=n%3===2,slim=y*k<.75?.68:1;   // below the handrail the bush keeps clear of the glass
    plant(up?'hedge':'box',x+Math.cos(a)*out,top+y*k,z+(slim<1?s*Math.abs(Math.sin(a))*.5:Math.sin(a)*.8)*out,(up?.62:.98)*(.42+.58*full)*k*slim,(up?.86:.92)*(.8+.25*rand())*k,leaves);
   }
  }
  for(const z of SPIRES)spires.push([EAST+.40+dx,kit.pot(EAST+.40+dx,0,z+dz,.2,.38,PAINT.charcoal),z+dz,.88+rand()*.14]);
 }
 const cone=new THREE.InstancedMesh(createShrubGeometry(),shrubMaterial({}),spires.length*3),d=new THREE.Object3D(),col=new THREE.Color();let i=0;
 for(const [x,y,z,s] of spires)for(const [dy,w,h] of [[.55,.36,.68],[1.22,.28,.64],[1.80,.19,.52]]){   // as the cypresses of js/podium-roof.js
  d.position.set(x,y+dy*s,z);d.rotation.set((rand()-.5)*.1,rand()*6.28,(rand()-.5)*.1);d.scale.set(w*s,h*s,w*s);d.updateMatrix();
  cone.setMatrixAt(i,d.matrix);cone.setColorAt(i++,col.set(0x2e5237).multiplyScalar(.84+rand()*.32));
 }
 cone.computeBoundingSphere();add(cone);finish(add);kit.finish(mesh=>pots.push(add(mesh)));
 root.updateMatrixWorld(true);
 return {pots,materials:root.children.map(o=>o.material)};
}
