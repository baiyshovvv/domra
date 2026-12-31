// Green between the complex and the two streets after the scale model of the company (owner, 2026-12-31): along Таш-Кумырская there is no
// parking — a lawn at the wall, the pavement, a wide lawn with trees; along Токтоналиева a lawn with trees behind the parking; at the corner
// the paths cross on their way to the zebras. West of tower А — a green strip between the way down to the car park (js/ramp.js) and the drive to the yard.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {lawnMaterial,fullTrees,LOOKS,bushGeometry,smallLeaves} from './courtyard.js';
import {shrubMaterial} from './shrub-geometry.js';
import {onSteps} from './building-base.js';
import {onSeason} from './season.js';
import {streetEdgeClearance} from './surroundings.js';

const {pink,deep,fresh}=LOOKS;
// Convex pieces are cut by straight paths: [from, to, half the width].
const DOORS=[-4.04,13.26,21.5].map(x=>[[x,-33],[x,-40],1.5]);
const CORNER=[[[-29,-40.4],[-49.4,-55.7],1.5],[[-41.6,-35],[-37.6,-61],1.35]];
function halfPlane(poly,a,n,d){   // what lies further than d from the line through a, on the side of n
 const out=[],f=p=>(p[0]-a[0])*n[0]+(p[1]-a[1])*n[1]-d;
 poly.forEach((p,i)=>{const q=poly[(i+1)%poly.length],u=f(p),v=f(q);if(u>=0)out.push(p);if(u*v<0){const t=u/(u-v);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}});
 return out;
}
const areaOf=p=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-b[0]*a[1]},0))/2;
const cut=(polys,paths)=>paths.reduce((list,[a,b,w])=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[(a[1]-b[1])/l,(b[0]-a[0])/l];return list.flatMap(p=>[halfPlane(p,a,n,w),halfPlane(p,a,[-n[0],-n[1]],w)]).filter(p=>p.length>2&&areaOf(p)>.8)},polys);
const inside=(poly,x,z,m)=>{let s=0;return poly.every((a,i)=>{const b=poly[(i+1)%poly.length],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,d=((b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]))/l;if(l<.05)return true;s||=Math.sign(d);return d*s>m})};

export function createStreetGreen(root,{paving,beds}){
 const touch=document.documentElement.classList.contains('is-touch');
 let s=3301;const r=()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296};
 // The edge of the street's own pavement.
 const edge=x=>{let z=-52;while(z>-62&&streetEdgeClearance(x,z)>.02)z-=.05;return z};
 const wall=cut([[[-25.4,-34.35],[26.6,-34.35],[26.6,-38.9],[-25.4,-38.9]]],DOORS);
 const street=cut([[[27,-43.1],[27,edge(27)],[-36,edge(-36)],[-41.6,-57],[-44.95,-52.6],[-44.95,-43.1]],[[-30,-35.4],[-44.95,-35.4],[-44.95,-38.9],[-30,-38.9]]],CORNER);
 const east=[[[-40.2,-28.7],[-44.95,-28.7],[-44.95,28.7],[-40.2,28.7]]];
 const west=[[[35.15,-6.4],[37.7,-6.4],[37.7,edge(37.7)],[35.15,edge(35.15)]]];
 const lawns=[...wall,...street,...east,...west],grass=[],stones=[];
 for(const p of lawns){
  const g=new THREE.ShapeGeometry(new THREE.Shape(p.map(([x,z])=>new THREE.Vector2(x,-z))));g.rotateX(-Math.PI/2).translate(0,.09,0);grass.push(g);
  p.forEach((a,i)=>{const b=p[(i+1)%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.05)return;stones.push(new THREE.BoxGeometry(l+.1,.16,.12).rotateY(-Math.atan2(b[1]-a[1],b[0]-a[0])).translate((a[0]+b[0])/2,.04,(a[1]+b[1])/2))});
 }
 const add=(g,m)=>{const mesh=new THREE.Mesh(g,m);mesh.receiveShadow=true;root.add(mesh);return mesh};
 add(mergeGeometries(grass),lawnMaterial());add(mergeGeometries(stones),new THREE.MeshStandardMaterial({color:0xcfc8bc,roughness:.85}));
 // The paths go on over the old grass by the street.
 const strip=([a,b,w],from,to)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/l,(b[1]-a[1])/l],at=(t,o)=>[a[0]+u[0]*t-u[1]*o,a[1]+u[1]*t+u[0]*o];return [at(from,w),at(to,w),at(to,-w),at(from,-w)]};
 for(const p of [strip(CORNER[0],15.6,22),strip(CORNER[1],17.2,23.6),[[-43.9,-39],[-45.6,-39],[-45.6,-43],[-43.9,-43]]])paving(p,-.012);

 // Trees of the scale model: thick green crowns, every third one in pink blossom. [x, z, height, look, height of the ground]
 const spots=[
  [-42.6,-24.5,7.6,deep],[-42.4,-16.5,5.6,pink],[-42.7,-8.5,7.8,fresh],[-42.4,-.5,7.2,deep],[-42.6,7.5,5.8,pink],[-42.5,15.5,7.8,deep],[-42.6,24,7.2,fresh],
  [21.5,-50.6,7.2,deep],[14,-49.6,5.4,pink],[6,-50.8,7.6,fresh],[-2.2,-49.8,7.2,deep],[-10,-50.6,5.4,pink],[-17.6,-49.9,7.4,deep],[-25.4,-51,5.2,pink],
  [-34.4,-54,5.6,pink],[-43,-46.4,7.0,deep],[-36,-37.3,6.2,fresh],
  [17.4,-37,5.8,deep],[5,-37,5.4,deep],[-10.5,-37,5.6,deep],[-21.5,-37,5.8,fresh],
  [36.4,-49,5.2,pink],[36.4,-40.5,6.4,deep],[36.4,-18,6.2,fresh],[34.1,-9.4,4.4,pink,.75]];
 fullTrees(root,spots,{rand:r,touch,crowns:touch?2:4})();

 // Bushes: round green ones and dark red ones in groups at the wall, along the ramp and on its slab; low flowers between them.
 const bushes=[],greens=[0x4f6f3c,0x5e7d45,0x44623a,0x6c8a4c],reds=[0x7a2f42,0x6a2838];
 const bush=(x,z,k,red,y=.09)=>{if(!onSteps(x,z,k+.2))bushes.push([x,y,z,k,red])};
 for(const p of wall){const X=p.map(q=>q[0]),a=Math.min(...X),b=Math.max(...X);
  for(let x=a+.7,i=0;x<b-.5;x+=.95,i++)bush(x+(r()-.5)*.3,-35+(r()-.5)*.3,.34+r()*.22,Math.floor(i/3)%3===1);
  for(const x of [a+.9,b-.9])for(let i=0;i<4;i++)bush(x+(r()-.5)*1,-38+(r()-.5)*.9,.26+r()*.16,i===0)}
 for(let z=-28;z<-14.5;z+=.8)bush(35.6+(r()-.5)*.2,z,.32+r()*.14,Math.floor(z/3)%3===0);
 for(const [x,z] of [[-42.4,-20.5],[-42.7,-4.5],[-42.4,3.6],[-42.6,11.5],[-42.5,19.8],[10,-50],[1.8,-50.4],[-6.2,-50.6],[-21.6,-50.5],[18,-50.2],[-42.9,-49],[36.4,-45],[36.4,-22.4]])for(let i=0;i<5;i++)bush(x+(r()-.5)*1.7,z+(r()-.5)*1.5,.34+r()*.3,i<2);
 for(const [a,b,c,d] of beds)for(let x=a+.35;x<b-.2;x+=.55)for(let z=c+.35;z<d-.2;z+=.55)bush(x+(r()-.5)*.2,z+(r()-.5)*.2,.24+r()*.16,r()<.55,.78);
 const d=new THREE.Object3D(),t=new THREE.Color(),leaves=new THREE.InstancedMesh(bushGeometry(r,touch?30:50,touch?.66:.56),shrubMaterial({cover:.55,dry:.2,scale:4},smallLeaves()),bushes.length);
 bushes.forEach(([x,y,z,k,red],i)=>{d.position.set(x,y+k*.45,z);d.scale.set(k*1.35,k*(red?1.15:.95),k*1.35);d.rotation.set(0,r()*6.28,0);d.updateMatrix();leaves.setMatrixAt(i,d.matrix);const pal=red?reds:greens;leaves.setColorAt(i,t.set(pal[Math.floor(r()*pal.length)]).multiplyScalar(red?1.7:2.3))});
 leaves.receiveShadow=true;root.add(leaves);
 const heads=[];for(const [x,y,z,k] of bushes)if(r()<.45)for(let i=0;i<5;i++){const a=r()*6.28;heads.push([x+Math.cos(a)*k*1.5,y+.1+r()*.12,z+Math.sin(a)*k*1.5])}
 const flowers=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.07,0),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.8}),heads.length);
 heads.forEach(([x,y,z],i)=>{d.position.set(x,y,z);d.scale.setScalar(.7+r()*.6);d.rotation.set(r(),r()*6,0);d.updateMatrix();flowers.setMatrixAt(i,d.matrix);flowers.setColorAt(i,t.setHex([0xf6f4ee,0xf6f4ee,0xe88fb0,0xd0243f][Math.floor(r()*4)]))});
 root.add(flowers);onSeason(q=>{flowers.visible=q.leaf.value>.5});
}
