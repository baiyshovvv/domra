// Machines of the building site (js/construction.js): excavators, bulldozer, dump trucks, concrete mixers and a pump with its boom.
// Drawn from simple shapes, true to size; an illustration, not a list of the contractor's machines. They work by their own clock,
// and the moment of the timeline only says who is on the site. Local +X is forward.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const YELLOW=0xe0a21a,DARK=0x23272a,GREY=0x6d7377,GLASS=0x16242c,WHITE=0xe9eae6,ORANGE=0xc4531f,GREEN=0x2f6b52,RED=0xa8201a,STEEL=0x9aa0a3;
const paint=(g,color)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const c=new THREE.Color(color),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(a,i*3);return g.setAttribute('color',new THREE.BufferAttribute(a,3))};
const box=(x,y,z,w,h,d,color)=>paint(new THREE.BoxGeometry(w,h,d).translate(x,y,z),color);
// A side outline pushed across the machine, with a small chamfer.
const side=(points,z,width,color,bevel=.05)=>{const s=new THREE.Shape(points.map(p=>new THREE.Vector2(...p))),g=new THREE.ExtrudeGeometry(s,{depth:width-bevel*2,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1,steps:1});return paint(g.translate(0,0,z-width/2+bevel),color)};
const wheel=(x,z,r=.5,w=.32)=>[paint(new THREE.CylinderGeometry(r,r,w,18).rotateX(Math.PI/2).translate(x,r,z),DARK),paint(new THREE.CylinderGeometry(r*.55,r*.5,w+.04,12).rotateX(Math.PI/2).translate(x,r,z),STEEL)];
const beam=(ax,ay,bx,by,h,w,color,z=0)=>{const L=Math.hypot(bx-ax,by-ay);return paint(new THREE.BoxGeometry(L,h,w).rotateZ(Math.atan2(by-ay,bx-ax)).translate((ax+bx)/2,(ay+by)/2,z),color)};

function chassis(color,axles){
 const p=[box(0,.95,0,8.6,.28,.9,DARK),box(2.35,1.9,0,.6,1.5,1.5,GREY)];for(const x of axles)for(const z of [-1.02,1.02])p.push(...wheel(x,z));
 for(const x of axles)p.push(box(x,.5,0,.16,.16,2,DARK));
 p.push(side([[2.75,.75],[4.45,.75],[4.5,1.7],[4.2,3.05],[2.75,3.1]],0,2.4,color,.07),
  side([[4.4,1.78],[4.56,1.78],[4.3,2.9],[4.14,2.9]],0,2.05,GLASS,.02),box(3.55,2.3,0,.95,.85,2.45,GLASS),box(4.55,.85,0,.18,.4,2.4,DARK),
  box(4.63,.98,.85,.06,.18,.36,0xfff2cf),box(4.63,.98,-.85,.06,.18,.36,0xfff2cf),box(4.2,2.35,1.4,.08,.55,.24,DARK),box(4.2,2.35,-1.4,.08,.55,.24,DARK),box(3.2,3.25,0,.5,.12,1.1,0xf08a1c),
  box(1.9,.75,1,1.2,.55,.5,GREY),box(1.9,.75,-1,1.2,.55,.5,GREY),box(-4.25,.95,0,.1,.2,2.2,RED));
 return p;
}
const AXLES=[3.6,-1.9,-3.2];
function solid(parts,mat){const m=new THREE.Mesh(mergeGeometries(parts),mat);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.renderOrder=-10;return m}

function dumpTruck(mat){
 const g=new THREE.Group(),bed=new THREE.Group();g.add(solid(chassis(ORANGE,AXLES),mat));
 const W=2.45,p=[box(-1,.1,0,5.6,.14,W,GREY),box(1.8,.95,0,.12,1.75,W,ORANGE),box(-3.75,.8,0,.1,1.4,W,ORANGE)];
 for(const z of [-W/2,W/2]){p.push(box(-1,.85,z,5.6,1.45,.1,ORANGE));for(let x=-3.4;x<1.8;x+=.86)p.push(box(x,.85,z*1.03,.12,1.45,.1,0x9c4018))}
 p.push(box(2.3,1.85,0,1.1,.09,W,ORANGE));
 bed.add(solid(p,mat));const heap=solid([paint(new THREE.SphereGeometry(1,14,8,0,Math.PI*2,0,Math.PI/2).scale(2.5,.75,1.1).translate(-1,1.2,0),0x7d6a53)],mat);bed.add(heap);bed.position.y=1.15;g.add(bed);
 g.userData={heap};return g;
}
function mixer(mat){
 const g=new THREE.Group();g.add(solid([...chassis(WHITE,AXLES),box(2,1.75,0,.9,1.1,1.9,GREEN),box(-3.5,1.7,0,.2,1.5,1.5,GREEN),
  beam(-3.6,2.9,-4.6,2.1,.1,.7,GREY),beam(-4.5,2.1,-5.1,1.25,.12,.45,GREY),box(-3.7,3.25,0,.8,.5,.95,GREEN),beam(-3.9,.9,-3.9,3,.06,.5,STEEL)],mat));
 const pts=[[0,0],[.55,0],[1.15,.75],[1.2,2.1],[1.05,2.9],[.55,4.6],[.5,4.75],[0,4.75]].map(p=>new THREE.Vector2(...p));
 const parts=[paint(new THREE.LatheGeometry(pts,22),WHITE)];
 // Spiral stripes show that the drum turns.
 for(let s=0;s<2;s++)for(let i=0;i<26;i++){const h=.8+i*.085,a=s*Math.PI+i*.19;parts.push(paint(new THREE.BoxGeometry(.03,.13,.34).translate(1.18-(h>2.1?(h-2.1)*.19:0),h,0).rotateY(a),GREEN))}
 const drum=new THREE.Group(),spin=solid(parts,mat);drum.add(spin);drum.rotation.z=Math.PI/2-.24;drum.position.set(1.75,1.85,0);g.add(drum);
 g.userData={spin};return g;
}
function tracks(L,W,color){
 const p=[];for(const z of [-W,W]){p.push(side([[-L,.25],[-L+.25,0],[L-.25,0],[L,.25],[L,.65],[L-.25,.9],[-L+.25,.9],[-L,.65]],z,.55,DARK,.03));for(let x=-L+.35;x<L;x+=.55)p.push(paint(new THREE.CylinderGeometry(.2,.2,.6,10).rotateX(Math.PI/2).translate(x,.3,z),GREY));p.push(box(0,.6,z,L*1.3,.18,.6,color))}
 return p;
}
function excavator(mat){
 const g=new THREE.Group();g.add(solid([...tracks(2.05,1.15,YELLOW),box(0,.75,0,1.7,.4,1.9,DARK),paint(new THREE.CylinderGeometry(.75,.75,.3,20).translate(0,1.05,0),DARK)],mat));
 const top=new THREE.Group();top.position.y=1.2;
 top.add(solid([side([[-2.5,.05],[1.5,.05],[1.5,.45],[-.4,.55],[-.5,1.35],[-2.3,1.35],[-2.65,1]],0,2.6,YELLOW,.06),box(-2.55,.55,0,.35,.85,2.55,DARK),
  side([[-.35,.4],[1.45,.4],[1.5,1.2],[1.05,2.05],[-.35,2.05]],.82,.95,YELLOW,.05),box(.55,1.4,.82,1.2,.85,1.0,GLASS),side([[1.42,.6],[1.56,.6],[1.6,1.2],[1.18,1.95],[1.04,1.95]],.82,.78,GLASS,.02),
  box(-1.5,1.5,-.6,.9,.12,.9,DARK),paint(new THREE.CylinderGeometry(.08,.08,.7,8).translate(-1.7,1.7,-.9),DARK)],mat));
 const boom=new THREE.Group(),stick=new THREE.Group(),bucket=new THREE.Group();
 boom.position.set(1.15,.55,-.25);boom.add(solid([side([[-.1,-.2],[2.4,1.35],[5.5,.15],[5.5,-.2],[2.5,.75],[.3,-.3]],0,.5,YELLOW,.04),beam(.5,-.35,2.4,.75,.16,.16,STEEL,.36),beam(.5,-.35,2.4,.75,.16,.16,STEEL,-.36),beam(2.2,1.5,4.9,.75,.17,.17,DARK)],mat));
 stick.position.set(5.45,0,0);stick.add(solid([side([[-.55,.35],[.1,.32],[2.85,.1],[2.85,-.12],[0,-.25]],0,.38,YELLOW,.03),beam(.2,.42,2.3,.3,.12,.12,STEEL)],mat));
 bucket.position.set(2.8,0,0);bucket.add(solid([side([[0,.2],[.55,.15],[1.05,-.35],[1.05,-.9],[.75,-.95],[.7,-.5],[.35,-.12],[0,-.15]],0,1.15,GREY,.02),box(.5,-.38,.56,.85,.75,.05,GREY),box(.5,-.38,-.56,.85,.75,.05,GREY),
  ...[-.45,-.15,.15,.45].map(z=>box(.98,-1.02,z,.12,.28,.1,STEEL))],mat));
 stick.add(bucket);boom.add(stick);top.add(boom);g.add(top);g.userData={top,boom,stick,bucket};return g;
}
function bulldozer(mat){
 const g=new THREE.Group();g.add(solid([...tracks(1.75,1,YELLOW),side([[-1.6,.55],[1.75,.55],[1.75,1.55],[.35,1.7],[-1.6,1.55]],0,1.45,YELLOW,.05),
  side([[-1.45,1.5],[.25,1.5],[.15,2.85],[-1.35,2.85]],0,1.5,YELLOW,.05),box(-.62,2.25,0,1.25,.75,1.56,GLASS),box(.24,2.2,0,.08,.8,1.3,GLASS),
  paint(new THREE.CylinderGeometry(.08,.08,.9,8).translate(1.1,2,.35),DARK),box(1.8,1.05,0,.06,.8,1.2,DARK),beam(.4,.5,2.4,.45,.16,.16,DARK,1.4),beam(.4,.5,2.4,.45,.16,.16,DARK,-1.4),beam(-1.7,.8,-2.3,.35,.2,.5,GREY)],mat));
 const blade=solid([side([[2.35,.02],[2.5,.02],[2.42,.5],[2.62,1.2],[2.46,1.2],[2.25,.55]],0,3.5,YELLOW,.02)],mat);g.add(blade);g.userData={blade};return g;
}
function pump(mat,root){
 const g=new THREE.Group(),p=[...chassis(WHITE,[3.6,1.6,-1.9,-3.2]),box(-1.2,1.55,0,4.2,.8,2.1,RED),box(-4.35,1.35,0,1,.8,1.5,GREY),paint(new THREE.CylinderGeometry(.5,.62,1.2,16).translate(1.75,2,0),RED)];
 for(const x of [2.2,-3.6])for(const z of [-2.7,2.7])p.push(beam(x,1.15,x,1.15+.001,.24,.24,YELLOW),box(x,1.05,z/2,.24,.24,2.7,YELLOW),box(x,.55,z,.18,1.1,.18,STEEL),box(x,.06,z,.8,.1,.8,DARK));
 g.add(solid(p,mat));
 const pipe=[.36,.3,.25,.2,.13].map((w,i)=>{const m=solid([paint(new THREE.BoxGeometry(1,w,w).translate(.5,0,0),i<4?RED:DARK),paint(new THREE.CylinderGeometry(.07,.07,1,8).rotateZ(Math.PI/2).translate(.5,w*.8,0),STEEL)],mat);root.add(m);return m});
 g.userData={pipe};return g;
}

const TAU=Math.PI*2,mix=(a,b,k)=>a+(b-a)*k,sm=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)};
// Keyed motion: [moment 0–1, value…].
const keyed=(keys,p)=>{let i=1;while(i<keys.length-1&&keys[i][0]<p)i++;const a=keys[i-1],b=keys[i],k=sm((p-a[0])/(b[0]-a[0]));return a.slice(1).map((v,j)=>mix(v,b[j+1],k))};
// swing, boom, stick, bucket
const DIG=[[0,0,.10,-1.15,-.5],[.2,0,-.28,-1.0,-.2],[.38,0,-.22,-1.75,-1.35],[.5,0,.35,-1.7,-1.55],[.66,1,.5,-1.45,-1.5],[.76,1,.5,-1.05,-.1],[.86,1,.42,-1.1,-.3],[1,0,.10,-1.15,-.5]];
// The yard loop of the trucks: a stop at `stop`, then round once.
const LOOP={x:20.5,z:11.5,rx:10,rz:7};
function drive(g,u,stopAngle){
 u-=Math.floor(u);const k=u<.3?0:sm((u-.3)/.7),a=stopAngle+k*TAU,{x,z,rx,rz}=LOOP;
 g.position.x=x+Math.cos(a)*rx;g.position.z=z+Math.sin(a)*rz;g.rotation.y=Math.atan2(-Math.cos(a)*rz,-Math.sin(a)*rx);return k;
}

export function createMachines(root,mat){
 const list=[],add=(g,...spans)=>{list.push({g,spans});root.add(g);return g};
 const ex1=add(excavator(mat),[.084,.15]),ex2=add(excavator(mat),[.1,.147]),dozer=add(bulldozer(mat),[.1,.147],[.224,.27],[.893,.93]);
 const trucks=[0,1].map(()=>add(dumpTruck(mat),[.082,.15],[.222,.245])),mixers=[0,1].map(()=>add(mixer(mat),[.151,.221],[.246,.49])),pumper=add(pump(mat,root),[.148,.4]);
 ex1.position.set(20.5,.05,.4);ex1.rotation.y=Math.PI/2+.0;ex2.position.set(-8,0,-17);ex2.rotation.y=.7;
 pumper.position.set(9.4,.05,1.2);pumper.rotation.y=Math.PI*.5;
 const v=new THREE.Vector3(),q=new THREE.Vector3();
 function dig(g,p,swing){const [s,b,st,bk]=keyed(DIG,p-Math.floor(p)),d=g.userData;d.top.rotation.y=s*swing;d.boom.rotation.z=b;d.stick.rotation.z=st;d.bucket.rotation.z=bk}
 return (t,clock,floor,built)=>{
  for(const {g,spans} of list){let k=0;for(const [a,b] of spans)k=Math.max(k,sm((t-a)/.004)*sm((b-t)/.004));g.visible=k>.01;g.scale.setScalar(Math.max(k,.01))}
  if(ex1.visible)dig(ex1,clock/11,Math.PI);
  if(ex2.visible){dig(ex2,clock/9+.4,2.2);ex2.position.y=floor}
  trucks.forEach((g,i)=>{if(!g.visible)return;g.position.y=.05;const k=drive(g,clock/22+i/2,-Math.PI/2);g.userData.heap.scale.y=t>.2?1-k*.99:k>0?1:.05+.95*sm(((clock/22+i/2)%1)/.3)});
  mixers.forEach((g,i)=>{if(!g.visible)return;g.position.y=.05;drive(g,clock/26+i/2,Math.PI*1.18);g.userData.spin.rotation.y=clock*1.5});
  if(dozer.visible){
   const p=(clock/12)%1,go=p<.55?sm(p/.55):1-sm((p-.55)/.45),deep=t<.2;
   dozer.rotation.y=deep?.35:t<.5?Math.PI/2:Math.PI;dozer.position.set(...(deep?[-17+go*13*Math.cos(.35),floor,-24-go*13*Math.sin(.35)]:t<.5?[30.5,.05,20-go*9]:[30-go*18,.05,24]));
   dozer.userData.blade.position.y=p<.55?0:.35;
  }
  const {pipe}=pumper.userData;for(const m of pipe)m.visible=pumper.visible;
  if(pumper.visible){
   // The boom rises over the edge of the newest slab and moves its hose about: over tower A, or the raft while it is poured.
   const y=Math.max(built,t<.185?-8:t<.235?-4:0),a=clock*.35,tip=[17+Math.sin(a)*6,y+1.6,-9.5-Math.sin(a*.63+1)*5],h=Math.max(y+8,11);
   v.set(0,2.6,-1.75).applyAxisAngle(q.set(0,1,0),0).add(pumper.position);
   const s=pumper.scale.x,P=[[v.x,2.6,v.z],[mix(v.x,tip[0],.06),mix(2.6,h,.55),v.z+.5],[mix(v.x,tip[0],.25),h,mix(v.z,tip[2],.2)],[mix(v.x,tip[0],.7),h+1.2,mix(v.z,tip[2],.72)],[tip[0],y+5.4,tip[2]],tip];
   pipe.forEach((m,i)=>{const A=P[i],B=P[i+1];m.position.set(...A);q.set(B[0]-A[0],B[1]-A[1],B[2]-A[2]);const L=q.length();m.quaternion.setFromUnitVectors(v.set(1,0,0),q.normalize());m.scale.set(L*s,s,s)});
  }
 };
}
