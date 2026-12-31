// Machines of the building site (js/construction.js): excavators, bulldozer, dump trucks, concrete mixers and a pump with its boom.
// Drawn from simple shapes, true to size; an illustration, not a list of the contractor's machines. They work by their own clock,
// and the moment of the timeline only says who is on the site. Local +X is forward.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const YELLOW=0xe0a21a,DARK=0x23272a,GREY=0x6d7377,GLASS=0x16242c,WHITE=0xe9eae6,ORANGE=0xd9701c,GREEN=0x2f6b52,RED=0xa8201a,STEEL=0x9aa0a3;
const paint=(g,color)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const c=new THREE.Color(color),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(a,i*3);return g.setAttribute('color',new THREE.BufferAttribute(a,3))};
const box=(x,y,z,w,h,d,color)=>paint(new THREE.BoxGeometry(w,h,d).translate(x,y,z),color);
// A side outline pushed across the machine, with a small chamfer.
const side=(points,z,width,color,bevel=.05)=>{const s=new THREE.Shape(points.map(p=>new THREE.Vector2(...p))),g=new THREE.ExtrudeGeometry(s,{depth:width-bevel*2,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1,steps:1});return paint(g.translate(0,0,z-width/2+bevel),color)};
const wheel=(x,z,r=.5,w=.32)=>[paint(new THREE.CylinderGeometry(r,r,w,18).rotateX(Math.PI/2).translate(x,r,z),DARK),paint(new THREE.CylinderGeometry(r*.55,r*.5,w+.04,12).rotateX(Math.PI/2).translate(x,r,z),STEEL)];
const beam=(ax,ay,bx,by,h,w,color,z=0)=>{const L=Math.hypot(bx-ax,by-ay);return paint(new THREE.BoxGeometry(L,h,w).rotateZ(Math.atan2(by-ay,bx-ax)).translate((ax+bx)/2,(ay+by)/2,z),color)};

function chassis(color,axles){
 const p=[box(0,.95,0,8.6,.28,.9,DARK),box(2.35,1.9,0,.6,1.5,1.5,GREY)];
 for(const x of axles)p.push(box(x,.5,0,.16,.16,2,DARK));
 p.push(side([[2.75,.75],[4.45,.75],[4.5,1.7],[4.2,3.05],[2.75,3.1]],0,2.4,color,.07),
  side([[4.4,1.78],[4.56,1.78],[4.3,2.9],[4.14,2.9]],0,2.05,GLASS,.02),box(3.55,2.3,0,.95,.85,2.45,GLASS),box(4.55,.85,0,.18,.4,2.4,DARK),
  box(4.63,.98,.85,.06,.18,.36,0xfff2cf),box(4.63,.98,-.85,.06,.18,.36,0xfff2cf),box(4.2,2.35,1.4,.08,.55,.24,DARK),box(4.2,2.35,-1.4,.08,.55,.24,DARK),box(3.2,3.25,0,.5,.12,1.1,0xf08a1c),
  box(1.9,.75,1,1.2,.55,.5,GREY),box(1.9,.75,-1,1.2,.55,.5,GREY),box(-4.25,.95,0,.1,.2,2.2,RED));
 return p;
}
const AXLES=[3.6,-1.9,-3.2],REAR=-2.55;   // REAR — the point between the rear axles: it follows the path, the front swings out
function solid(parts,mat){const m=new THREE.Mesh(mergeGeometries(parts),mat);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.renderOrder=-10;return m}

// Wheels that turn and steer; the body stands on them and leans a little when the truck brakes or turns.
const wheelAt=(r=.5,w=.32)=>[...wheel(0,0,r,w).map(g=>g.translate(0,-r,0)),...[0,1,2,3,4,5].flatMap(i=>[-1,1].map(s=>paint(new THREE.BoxGeometry(.07,.13,.05).translate(0,r*.38,s*(w/2+.03)).rotateZ(i*Math.PI/3),DARK)))];
function truck(mat,axles=AXLES){
 const g=new THREE.Group(),body=new THREE.Group(),wheels=axles.flatMap((x,i)=>(i?[0]:[-1.02,1.02]).map(z=>{
  const m=solid(i?[-1.02,1.02].flatMap(o=>wheelAt().map(q=>q.translate(0,0,o))):wheelAt(),mat);m.position.set(x,.5,z);g.add(m);return {m,front:!i}}));
 g.add(body);Object.assign(g.userData,{body,wheels,roll:0,steer:0,pitch:0,lean:0,speed:0});return g;
}
/** After the truck has been put in its place: wheels roll by the way made, steer by the turn, the body answers softly. */
function rideOn(g,dt,x,z,heading){
 const u=g.userData;if(u.at&&dt>0){
  const dx=x-u.at[0],dz=z-u.at[1],ds=dx*Math.cos(heading)-dz*Math.sin(heading),turn=Math.atan2(Math.sin(heading-u.at[2]),Math.cos(heading-u.at[2]));
  if(Math.hypot(dx,dz)<3){
   const v=ds/dt,k=1-Math.exp(-dt*5),acc=THREE.MathUtils.clamp((v-u.speed)/dt,-3,3);u.speed=v;u.roll-=ds/.5;
   if(Math.abs(ds)>1e-4)u.steer+=(THREE.MathUtils.clamp(Math.atan(6.15*turn/ds),-.62,.62)-u.steer)*k;
   u.pitch+=(acc*.009-u.pitch)*k*.6;u.lean+=(THREE.MathUtils.clamp(v*turn/dt*.018,-.03,.03)-u.lean)*k*.6;
  }}
 u.at=[x,z,heading];g.rotation.y=heading;u.body.rotation.set(u.lean,0,u.pitch);
 for(const {m,front} of u.wheels){m.rotation.z=u.roll;if(front)m.rotation.y=u.steer}
}

function dumpTruck(mat){
 const g=truck(mat),bed=new THREE.Group(),{body}=g.userData;body.add(solid(chassis(ORANGE,AXLES),mat));
 const W=2.45,p=[box(-1,.1,0,5.6,.14,W,GREY),box(1.8,.95,0,.12,1.75,W,ORANGE),box(-3.75,.8,0,.1,1.4,W,ORANGE)];
 for(const z of [-W/2,W/2]){p.push(box(-1,.85,z,5.6,1.45,.1,ORANGE));for(let x=-3.4;x<1.8;x+=.86)p.push(box(x,.85,z*1.03,.12,1.45,.1,0xb0560f))}
 p.push(box(2.3,1.85,0,1.1,.09,W,ORANGE));
 bed.add(solid(p,mat));const heap=solid([paint(new THREE.SphereGeometry(1,14,8,0,Math.PI*2,0,Math.PI/2).scale(2.5,.75,1.1).translate(-1,1.2,0),0x7d6a53)],mat);bed.add(heap);bed.position.y=1.15;body.add(bed);
 Object.assign(g.userData,{heap,bed});return g;
}
function mixer(mat){
 const g=truck(mat),{body}=g.userData;body.add(solid([...chassis(WHITE,AXLES),box(2,1.75,0,.9,1.1,1.9,GREEN),box(-3.5,1.7,0,.2,1.5,1.5,GREEN),
  beam(-3.6,2.9,-4.5,2.45,.1,.7,GREY),beam(-4.4,2.5,-5.3,2,.12,.45,GREY),box(-3.7,3.25,0,.8,.5,.95,GREEN),beam(-3.9,.9,-3.9,3,.06,.5,STEEL)],mat));
 const pts=[[0,0],[.55,0],[1.15,.75],[1.2,2.1],[1.05,2.9],[.55,4.6],[.5,4.75],[0,4.75]].map(p=>new THREE.Vector2(...p));
 const parts=[paint(new THREE.LatheGeometry(pts,22),WHITE)];
 // Spiral stripes show that the drum turns.
 for(let s=0;s<2;s++)for(let i=0;i<26;i++){const h=.8+i*.085,a=s*Math.PI+i*.19;parts.push(paint(new THREE.BoxGeometry(.03,.13,.34).translate(1.18-(h>2.1?(h-2.1)*.19:0),h,0).rotateY(a),GREEN))}
 const drum=new THREE.Group(),spin=solid(parts,mat);drum.add(spin);drum.rotation.z=Math.PI/2-.24;drum.position.set(1.75,1.85,0);body.add(drum);
 const flow=solid([box(-5.32,1.72,0,.16,.5,.26,0x8b8d8c)],mat);body.add(flow);Object.assign(g.userData,{spin,flow,rate:0,turn:0});return g;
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
 const g=new THREE.Group(),p=[...[3.6,1.6,-1.9,-3.2].flatMap(x=>[-1.02,1.02].flatMap(z=>wheel(x,z))),...chassis(WHITE,[3.6,1.6,-1.9,-3.2]),box(-1.2,1.55,0,4.2,.8,2.1,RED),box(-4.35,1.35,0,1,.8,1.5,GREY),paint(new THREE.CylinderGeometry(.5,.62,1.2,16).translate(1.75,2,0),RED)];
 for(const x of [2.2,-3.6])for(const z of [-2.7,2.7])p.push(beam(x,1.15,x,1.15+.001,.24,.24,YELLOW),box(x,1.05,z/2,.24,.24,2.7,YELLOW),box(x,.55,z,.18,1.1,.18,STEEL),box(x,.06,z,.8,.1,.8,DARK));
 g.add(solid(p,mat));
 const pipe=[.36,.3,.25,.2,.13].map((w,i)=>{const m=solid([paint(new THREE.BoxGeometry(1,w,w).translate(.5,0,0),i<4?RED:DARK),paint(new THREE.CylinderGeometry(.07,.07,1,8).rotateZ(Math.PI/2).translate(.5,w*.8,0),STEEL)],mat);root.add(m);return m});
 g.userData={pipe};return g;
}

const TAU=Math.PI*2,mix=(a,b,k)=>a+(b-a)*k,sm=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)};
// Keyed motion ([moment 0–1, value…]) round and round, without a stop at every key: the joints of a digger move together, one begins before another ends.
const flowing=(keys,p)=>{
 const n=keys.length-1;let i=1;while(i<n&&keys[i][0]<p)i++;const a=keys[i-1],b=keys[i],z=i>1?keys[i-2]:keys[n-1],c=i<n?keys[i+1]:keys[1],h=b[0]-a[0],h0=(a[0]-z[0]+1)%1,h1=(c[0]-b[0]+1)%1,k=(p-a[0])/h;
 return a.slice(1).map((v,j)=>{const w=b[j+1],d=(w-v)/h,d0=(v-z[j+1])/h0,d1=(c[j+1]-w)/h1,soft=(x,y)=>x*y<=0?0:2*x*y/(x+y),m=soft(d0,d)*h,q=soft(d,d1)*h;
  return v+k*(m+k*(3*(w-v)-2*m-q+k*(2*(v-w)+m+q)))})};
// swing, boom, stick, bucket
const DIG=[[0,0,.10,-1.15,-.5],[.2,0,-.28,-1.0,-.2],[.38,0,-.22,-1.75,-1.35],[.5,0,.42,-1.7,-1.55],[.66,1,.72,-1.45,-1.5],[.76,1,.72,-1.1,-.1],[.86,1,.66,-1.15,-.3],[1,0,.10,-1.15,-.5]];
// Share of the way at the share k of the time: gathers speed over a, brakes over b.
const run=(k,a,b)=>{k=Math.max(0,Math.min(1,k));const f=x=>x*x*x-x*x*x*x/2,V=1/(1-a/2-b/2);return V*(k<a?a*f(k/a):k>1-b?1-a/2-b/2-b*f((1-k)/b):k-a/2)};
// The round of a mixer, seconds: in from the street by the gate and the narrow lane between the pit and the fence, a wait in the yard until
// the other has gone, backwards to the pump, pouring, and out again. Paths are those of the rear axle [x, z]; invented.
const way=(...p)=>new THREE.CatmullRomCurve3(p.map(([x,z])=>new THREE.Vector3(x,0,z)),false,'centripetal');
const GATE=[[56,-128],[52.7,-120],[46.4,-107.6],[42,-92],[37.9,-78],[37.1,-71],[38.6,-64.5],[40.8,-58],[41.3,-52],[40.2,-45],[38.5,-37.5],[38.1,-30],[38.1,-20]];   // the small street opposite, across Таш-Кумырская, the drive beside the hedge, the gate
const IN=way(...GATE,[37.9,-8],[36.2,-1],[31.5,5.6],[26,11.2],[20.4,15.8],[15.2,19],[11.5,22.4],[9.7,25.8],[9.4,29]);
const BACK=way([9.4,29],[9.4,21],[9.4,14],[9.4,8.4]);
const OUT=way([9.4,8.4],[9.4,10.6],[10.6,13.6],[13.8,15.6],[18.5,14.8],[25.5,10.8],[31.5,5.6],[36.2,-1],[37.9,-8],...[...GATE].reverse());
const ROUND=112,LEGS=[[0,32,IN,1,0,.6],[38,47,BACK,-1,.3,.35],[77,108,OUT,1,.6,0]],POUR=[49,75];
// The round of a dump truck, seconds. One stands in the yard while the other is served; it leaves when the next has come in, so they never
// meet in the lane. SLOT — from one truck to the next: seven buckets, five of them into the truck.
const IN2=way(...GATE,[37.9,-8],[36.9,-1],[34.8,6],[32.4,12.5],[30.6,18.5],[30,23]);
const BACK2=way([30,23],[30.4,17.5],[28.9,12],[24.8,8.7],[18.95,8]);
const OUT2=way([18.95,8],[25,7.6],[30.4,5.2],[35,-1.2],[37.4,-8],...[...GATE].reverse());
// The pit of the podium is dug from its west edge, between the towers: the truck backs up with its cab to the north.
const BACK3=way([30,23],[29.2,17.5],[22.5,11],[16.4,5.5],[15.3,-1.15]),OUT3=way([15.3,-1.15],[15.8,4],[19.5,8.6],[25.5,8.8],[31,5.2],[35,-1.2],[37.4,-8],...[...GATE].reverse());
const BUCKET=9,SLOT=BUCKET*7,LEGS2=[[0,33,IN2,1,0,.5],[43,51.5,BACK2,-1,.3,.35],[97.5,126,OUT2,1,.5,0]],LEGS3=[LEGS2[0],[43,51.5,BACK3,-1,.3,.35],[97.5,126,OUT3,1,.5,0]],LOAD=[52,97];
for(const l of [...LEGS,...LEGS2,...LEGS3]){l[2].arcLengthDivisions=600;l[2].getLengths()}
// Puts a truck on its way at the second s of its round.
function travel(g,dt,s,legs){
 let leg=legs[0];for(const l of legs)if(s>=l[0])leg=l;
 const [from,to,path,dir,a,b]=leg,k=run((s-from)/(to-from),a,b),p=path.getPointAt(k),d=path.getTangentAt(k),heading=Math.atan2(-d.z*dir,d.x*dir);
 g.position.x=p.x-REAR*Math.cos(heading);g.position.z=p.z+REAR*Math.sin(heading);rideOn(g,dt,p.x,p.z,heading);
}
function deliver(g,dt,s){
 s=((s%ROUND)+ROUND)%ROUND;travel(g,dt,s,LEGS);const u=g.userData;
 // The drum mixes slowly on the way and turns the other way, faster, while it pours.
 const pour=sm((s-POUR[0])/2)*sm((POUR[1]-s)/2),empty=s>POUR[1];u.rate+=(mix(empty?.45:.9,-2.1,pour)-u.rate)*(1-Math.exp(-dt*1.4));u.turn+=u.rate*dt;u.spin.rotation.y=u.turn;
 u.flow.visible=pour>.5;return s<LEGS[2][1];
}
// Soil is taken away while a pit is dug, and brought back for the backfill: then the bed is tipped. Returns how much has been poured, 0–1.
function haul(g,dt,s,bring,legs){
 s=((s%(SLOT*2))+SLOT*2)%(SLOT*2);travel(g,dt,s,legs);
 const {heap,bed}=g.userData,k=(s-LOAD[0])/BUCKET,n=Math.floor(k),scoops=Math.max(0,Math.min(5,n+sm((k-n-.74)/.12)));
 const tip=bring?sm((s-55)/10)*(1-sm((s-80)/9)):0,poured=bring?sm((s-59)/14):0,full=bring?1-poured:scoops/5,a=tip*.82;
 heap.visible=full>.01;heap.scale.set(.6+.4*full,Math.max(.01,full),.6+.4*full);
 bed.rotation.z=a;bed.position.set(-3.75+3.75*Math.cos(a),1.15+3.75*Math.sin(a),0);   // round the hinge at the tail
 return poured*(1-sm((s-88)/30));
}

export function createMachines(root,mat){
 const list=[],add=(g,...spans)=>{list.push({g,spans});root.add(g);return g};
 const ex1=add(excavator(mat),[.084,.15],[.247,.296]),ex2=add(excavator(mat),[.1,.147],[.254,.295]),dozer=add(bulldozer(mat),[.1,.147],[.224,.245],[.254,.295],[.893,.93]);
 const trucks=[0,1].map(()=>add(dumpTruck(mat),[.082,.15],[.222,.245],[.247,.296])),mixers=[0,1].map(()=>add(mixer(mat),[.151,.221],[.297,.4]));
 // Two pumps: one serves tower А from the yard, the other pours tower Б: from the ground of the podium, as in
 // the films, and once its pit is dug — from the yard, beside the west wall of the tower (the owner's word, 2026-12-31).
 const PLACE=[[-12,-7],[1.6,27]];
 const pumps=[{g:add(pump(mat,root),[.148,.245],[.297,.4]),s:1,at:[9.4,1.2],over:[17,-9.5]},{g:add(pump(mat,root),[.19,.245],[.247,.4]),s:-1,at:PLACE[0],over:[-14,17]}];
 const third=add(mixer(mat),[.19,.245],[.247,.4]);third.rotation.y=Math.PI/2;
 for(const {g,s,at} of pumps){g.position.set(at[0],.05,at[1]);g.rotation.y=s*Math.PI/2}
 // Heaps of soil: beside the digger in the pit, and where the trucks tip it for the backfill.
 const mound=()=>{const g=new THREE.IcosahedronGeometry(1,3),p=g.attributes.position;for(let i=0;i<p.count;i++){const k=1+.12*Math.sin(p.getX(i)*6+p.getZ(i)*4)+.07*Math.sin(p.getZ(i)*11);p.setXYZ(i,p.getX(i)*k,Math.max(0,p.getY(i)*k),p.getZ(i)*k)}g.computeVertexNormals();const m=solid([paint(g,0x7d6a53)],mat);root.add(m);return m};
 const spoil=mound(),tipped=mound();
 const v=new THREE.Vector3(),q=new THREE.Vector3();
 function dig(g,p,swing){const [s,b,st,bk]=flowing(DIG,p-Math.floor(p)),d=g.userData;d.top.rotation.y=s*swing;d.boom.rotation.z=b;d.stick.rotation.z=st;d.bucket.rotation.z=bk}
 // The bulldozer: pushes slowly with the blade down, backs off faster and shifts to the next strip while it goes back.
 function push(clock,[x,z,angle,length,strip],y){
  const n=Math.floor(clock/17),p=clock/17-n,go=p<.6?run(p/.6,.25,.2):1-run((p-.6)/.4,.25,.25),back=sm((p-.62)/.34),lane=i=>[0,1,-1][((i%3)+3)%3]*strip,off=mix(lane(n),lane(n+1),back),yaw=p>.6?Math.sin(back*Math.PI)*Math.sign(lane(n)-lane(n+1))*-.16:0;
  const c=Math.cos(angle),s=Math.sin(angle);dozer.rotation.set(0,angle+yaw,0);
  dozer.position.set(x+c*go*length+s*off,y+(p<.6?.02*Math.sin(clock*7)*sm(p/.1):.012*Math.sin(clock*9)),z-s*go*length+c*off);
  dozer.userData.blade.position.y=.42*sm((p-.56)/.06)*sm((1-p)/.06);
 }
 let was=null;
 return (t,clock,floor,built)=>{
  const dt=was===null?0:Math.min(.5,Math.max(0,clock-was));was=clock;
  for(const {g,spans} of list){let k=0;for(const [a,b] of spans)k=Math.max(k,sm((t-a)/.004)*sm((b-t)/.004));g.visible=k>.01;g.scale.setScalar(Math.max(k,.01))}
  const work=clock+50,podium=t>.246,bring=t>.2&&!podium;   // which pit is served; bring — soil comes back for the backfill
  if(ex1.visible){
   // Five buckets into the truck, then it backs from the edge and comes again while the trucks change.
   const s=(((work-LOAD[0])%SLOT)+SLOT)%SLOT,rest=s-BUCKET*5;dig(ex1,rest<0?s/BUCKET:0,Math.PI);
   const away=rest>0?1.7*sm((rest-1)/5)*(1-sm((rest-10)/6)):0;
   if(podium){ex1.position.set(7.7+away,.05,.4);ex1.rotation.y=Math.PI}else{ex1.position.set(20.5,.05,.4+away);ex1.rotation.y=Math.PI/2}
  }
  spoil.visible=ex2.visible;
  if(ex2.visible){
   const [x,z]=podium?[-9,-16]:[-8,14];dig(ex2,clock/10+.4,2.2);ex2.position.set(x,floor,z);ex2.rotation.y=.7;
   spoil.position.set(x-7.4,floor,z-1.8);const k=.75+.25*Math.sin(clock*.05);spoil.scale.set(2.7,1.25*k,2.4);
  }
  let poured=0;trucks.forEach((g,i)=>{if(!g.visible)return;g.position.y=.05;poured=Math.max(poured,haul(g,dt,work+i*SLOT,bring,podium?LEGS3:LEGS2))});
  tipped.visible=bring&&trucks[0].visible&&poured>.02;tipped.position.set(14.2,.03,8);tipped.scale.set(1.9*(.5+.5*poured),1.15*poured+.01,2*(.5+.5*poured));
  mixers.forEach((g,i)=>{if(!g.visible)return;g.position.y=.05;g.visible=deliver(g,dt,clock+54+i*ROUND/2)});
  const [px,pz]=PLACE[podium?1:0];pumps[1].g.position.set(px,.05,pz);third.position.set(px,.05,pz-7.2+REAR);
  if(third.visible){const u=third.userData;u.turn-=dt*2.1;u.spin.rotation.y=u.turn;u.flow.visible=true}
  // For the backfill it waits aside till the bed is down again, then pushes the heap into the gap.
  const after=((work-LOAD[0])%SLOT+SLOT)%SLOT-38;
  if(dozer.visible)push(t>.2&&t<.246?Math.max(0,after)/25*17:clock,...(t<.2?[[-23,27,.2,14,2.4],floor]:t<.246?[[13.7,15,Math.PI/2,13,0],.05]:t<.5?[[-22,-26,.3,12,2.4],floor]:[[30,24,Math.PI,16,2],.05]));
  for(const {g,s,over} of pumps){
   const {pipe}=g.userData;for(const m of pipe)m.visible=g.visible;if(!g.visible)continue;
   // The boom rises over the edge of the newest slab and moves its hose about: over the tower, or the raft while it is poured.
   const y=s>0?Math.max(built[0],t<.185?-8:t<.235?-4:0):Math.max(built[1],0),a=clock*.35+s,tip=[over[0]+Math.sin(a)*6,y+1.6,over[1]-Math.sin(a*.63+1)*5],h=Math.max(y+8,11);
   v.set(0,2.6,-1.75*s).add(g.position);
   const k=g.scale.x,P=[[v.x,2.6,v.z],[mix(v.x,tip[0],.06),mix(2.6,h,.55),v.z+.5*s],[mix(v.x,tip[0],.25),h,mix(v.z,tip[2],.2)],[mix(v.x,tip[0],.7),h+1.2,mix(v.z,tip[2],.72)],[tip[0],y+5.4,tip[2]],tip];
   pipe.forEach((m,i)=>{const A=P[i],B=P[i+1];m.position.set(...A);q.set(B[0]-A[0],B[1]-A[1],B[2]-A[2]);const L=q.length();m.quaternion.setFromUnitVectors(v.set(1,0,0),q.normalize());m.scale.set(L*k,k,k)});
  }
 };
}
