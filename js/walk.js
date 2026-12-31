// Walking through an apartment (inside view of js/explorer.js): W A S D or arrows, a thumb stick on touch screens, or a click
// on the floor, which walks there around the walls. Nothing goes through walls, windows or furniture.
// The way is a top-down map of the flat, 5 cm per cell: free = inside the floor contour and at least a shoulder (BODY) away
// from every triangle of the walls, glazing, sanitary ware and furniture between shin and head height. Interior doors
// are cut out of the map; their leaves disappear when one comes near (doorShader), as if they opened.
import * as THREE from 'three';

let CELL=.05;   // metres; coarser for the wide ground outside (js/outdoor-walk.js)
const BODY=.2,LOW=.15,HIGH=1.75,SPEED=1.6,FAST=2.8,TURN=1.7,MAX_DOORS=16;
const KEYS={KeyW:'f',ArrowUp:'f',KeyS:'b',ArrowDown:'b',KeyA:'l',KeyD:'r',ArrowLeft:'tl',ArrowRight:'tr'};
export const doors={boxes:{value:Array.from({length:MAX_DOORS},()=>new THREE.Vector4())},tops:{value:Array.from({length:MAX_DOORS},()=>0)},y:{value:new THREE.Vector2()},on:{value:0}};

/** Door leaves near the eye are not drawn (they dissolve between 2 and 1.6 m); the frame stays. */
export function doorShader(m){
 if(m.userData.opens)return;m.userData.opens=true;
 const prev=m.onBeforeCompile,prevKey=m.customProgramCacheKey;
 m.onBeforeCompile=(s,r)=>{prev?.call(m,s,r);
  Object.assign(s.uniforms,{walkDoors:doors.boxes,walkDoorY:doors.y,walkDoorTops:doors.tops,walkOn:doors.on});
  s.vertexShader='varying vec3 vWalkW;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvWalkW=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=`varying vec3 vWalkW;uniform vec4 walkDoors[${MAX_DOORS}];uniform vec2 walkDoorY;uniform float walkDoorTops[${MAX_DOORS}];uniform float walkOn;\n`+s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
 if(walkOn>.5&&vWalkW.y>walkDoorY.x)for(int i=0;i<${MAX_DOORS};i++){
  vec4 b=walkDoors[i];
  if(b.z>0.&&vWalkW.y<walkDoorY.y+walkDoorTops[i]&&abs(vWalkW.x-b.x)<b.z&&abs(vWalkW.z-b.y)<b.w){
   float k=smoothstep(1.6,2.,distance(cameraPosition.xz,b.xy));
   if(k<.999&&k<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))+.001)discard;
  }}`);
 };
 m.customProgramCacheKey=()=>(prevKey?.call(m)??'')+'|doors';m.needsUpdate=true;
}

// The lens inside a room and on a walk, degrees up and down: 75° across, at most 90° up. A phone on its side is a low strip, lower
// still under the bars of the browser: there it opens up to 105° across, or one would see a single piece of wall.
export function roomLens(least,aspect){
 const up=across=>THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(across/2))/aspect));
 const low=aspect>1.7&&document.documentElement.classList.contains('is-touch');
 return Math.min(90,Math.max(least,up(75),low?Math.min(60,up(105)):0));
}

/** After the next picture (a hidden page draws none: then 80 ms). */
export const nextFrame=()=>new Promise(r=>{const t=setTimeout(r,80);requestAnimationFrame(()=>setTimeout(()=>{clearTimeout(t);r()}))});

export function createWalker({camera,controls,host}){
 let map=null,active=false,path=null,follow=false,pace=1;const held=new Set(),stick={x:0,y:0},vel=new THREE.Vector2();
 const fwd=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0),step=new THREE.Vector3();

 // ── The map. meshes: what stands in the way; inside(x,z): the floor contour; openings: door boxes {x,z,hx,hz} (scene metres).
 // Written as steps: build() takes them all at once, prepare() a few milliseconds at a time (0.5 s in one piece on an Android phone).
 function* steps({meshes,inside,box,floorY,openings,cell=.05}){
  CELL=cell;
  const x0=box.min.x,z0=box.min.z,w=Math.ceil((box.max.x-x0)/CELL),h=Math.ceil((box.max.z-z0)/CELL),solid=new Uint8Array(w*h);
  const v=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()],lo=floorY+LOW,hi=floorY+HIGH;
  const at=(x,z)=>{const i=Math.floor((x-x0)/CELL),j=Math.floor((z-z0)/CELL);return i<0||j<0||i>=w||j>=h?-1:j*w+i};
  const mark=(x,z,door)=>{if(door&&openings.some(o=>Math.abs(x-o.x)<o.hx+.02&&Math.abs(z-o.z)<o.hz))return;const k=at(x,z);if(k>=0)solid[k]=1};
  const part=new THREE.Matrix4(),around=new THREE.Box3();
  for(const {mesh,door} of meshes)for(let one=0;one<(mesh.isInstancedMesh?mesh.count:1);one++){
   mesh.updateWorldMatrix(true,false);const pos=mesh.geometry.attributes.position,idx=mesh.geometry.index,n=idx?idx.count:pos.count;
   part.copy(mesh.matrixWorld);if(mesh.isInstancedMesh){mesh.getMatrixAt(one,around.own??=new THREE.Matrix4());part.multiply(around.own)}
   if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();around.copy(mesh.geometry.boundingBox).applyMatrix4(part);
   if(around.max.y<lo||around.min.y>hi||around.max.x<x0||around.min.x>box.max.x||around.max.z<z0||around.min.z>box.max.z)continue;
   for(let t=0;t<n;t+=3){
    if(t%1536===1533)yield;
    for(let k=0;k<3;k++)v[k].fromBufferAttribute(pos,idx?idx.getX(t+k):t+k).applyMatrix4(part);
    const top=Math.max(v[0].y,v[1].y,v[2].y),foot=Math.min(v[0].y,v[1].y,v[2].y);if(top<lo||foot>hi)continue;
    if(Math.max(v[0].x,v[1].x,v[2].x)<x0||Math.min(v[0].x,v[1].x,v[2].x)>box.max.x||Math.max(v[0].z,v[1].z,v[2].z)<z0||Math.min(v[0].z,v[1].z,v[2].z)>box.max.z)continue;
    if(top-foot>4){   // a tall wall of the street: only its lines at a few heights, not its whole face
     for(let y=lo+.05;y<hi;y+=.3){const cut=[];
      for(let k=0;k<3;k++){const p=v[k],q=v[(k+1)%3];if(p.y>y!==q.y>y){const f=(y-p.y)/(q.y-p.y);cut.push(p.x+(q.x-p.x)*f,p.z+(q.z-p.z)*f)}}
      if(cut.length===4){const m=Math.ceil(Math.hypot(cut[2]-cut[0],cut[3]-cut[1])/(CELL*.8))||1;for(let i=0;i<=m;i++)mark(cut[0]+(cut[2]-cut[0])*i/m,cut[1]+(cut[3]-cut[1])*i/m,door)}}
     continue;
    }
    // Points over the triangle closer than a cell; only the part between shin and head counts.
    const a=v[0],b=v[1],c=v[2],m=Math.max(1,Math.ceil(Math.max(a.distanceTo(b),b.distanceTo(c),c.distanceTo(a))/(CELL*.8)));
    if(m===1){mark((a.x+b.x+c.x)/3,(a.z+b.z+c.z)/3,door);continue}
    for(let i=0;i<=m;i++)for(let j=0;j<=m-i;j++){
     const p=i/m,q=j/m,r=1-p-q,y=a.y*r+b.y*p+c.y*q;if(y<lo||y>hi)continue;
     mark(a.x*r+b.x*p+c.x*q,a.z*r+b.z*p+c.z*q,door)}
   }
  }
  // Free cells: in the contour (or a doorway) and a shoulder away from anything solid.
  const free=new Uint8Array(w*h),R=Math.ceil(BODY/CELL),disc=[];
  for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++)if(Math.hypot(i,j)*CELL<=BODY)disc.push([i,j]);
  for(let j=0;j<h;j++){if(j%8===7)yield;for(let i=0;i<w;i++){const x=x0+(i+.5)*CELL,z=z0+(j+.5)*CELL;
   free[j*w+i]=inside(x,z)||openings.some(o=>Math.abs(x-o.x)<o.hx+.1&&Math.abs(z-o.z)<o.hz+.1)?1:0}}
  yield;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(solid[j*w+i])for(const [a,b] of disc){const X=i+a,Y=j+b;if(X>=0&&Y>=0&&X<w&&Y<h)free[Y*w+X]=0}
  // Pockets too small to stand in (behind a sofa, inside a wall) are not places to go to.
  const seen=new Uint8Array(w*h);
  for(let s=0;s<free.length;s++)if(free[s]&&!seen[s]){
   const part=[s];seen[s]=1;for(let q=0;q<part.length;q++){const k=part[q],i=k%w;for(const n of [i?k-1:-1,i<w-1?k+1:-1,k-w,k+w])if(n>=0&&n<free.length&&free[n]&&!seen[n]){seen[n]=1;part.push(n)}}
   if(part.length*CELL*CELL<.25)for(const k of part)free[k]=0;
  }
  map={x0,z0,w,h,free,at,cell};path=null;
  doors.boxes.value.forEach((b,i)=>{const o=openings[i];o?b.set(o.x,o.z,o.leafX,o.leafZ):b.set(0,0,0,0);doors.tops.value[i]=o?.top||0});doors.y.value.set(floorY+.02,floorY+2.04);
 }
 let work=null;
 const finish=()=>{const g=work;work=null;if(g)while(!g.next().done);};   // what prepare() has not reached yet
 function build(what){work=steps(what);finish();return map}
 async function prepare(what){
  const g=work=steps(what);
  for(let end=performance.now()+9;work===g;){
   if(g.next().done){work=null;return}
   if(performance.now()>end){await nextFrame();end=performance.now()+9}
  }
 }
 /** A map built before (js/outdoor-walk.js keeps one for each of its places). */
 function use(m){map=m;CELL=m.cell;path=null;doors.boxes.value.forEach(b=>b.set(0,0,0,0))}
 const isFree=(x,z)=>{const k=map.at(x,z);return k>=0&&!!map.free[k]};
 function nearestFree(x,z,reach){
  let best=null,d=reach;const {x0,z0,w,h,free}=map,n=Math.ceil(reach/CELL),ci=Math.floor((x-x0)/CELL),cj=Math.floor((z-z0)/CELL);
  for(let j=Math.max(0,cj-n);j<=Math.min(h-1,cj+n);j++)for(let i=Math.max(0,ci-n);i<=Math.min(w-1,ci+n);i++)if(free[j*w+i]){
   const X=x0+(i+.5)*CELL,Z=z0+(j+.5)*CELL,e=Math.hypot(X-x,Z-z);if(e<d){d=e;best=[X,Z]}}
  return best;
 }
 const clear=(a,b)=>{const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/(CELL*.5));for(let i=0;i<=n;i++)if(!isFree(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n))return false;return true};
 // Shortest way over free cells (Dijkstra with whole-number costs in buckets), then straightened.
 function route(from,to){
  const {x0,z0,w,free,at}=map,s=at(...from),g=at(...to),cost=new Int32Array(free.length).fill(1e9),prev=new Int32Array(free.length).fill(-1),buckets=[[s]];cost[s]=0;
  const N=[[1,10],[-1,10],[w,10],[-w,10],[w+1,14],[w-1,14],[-w+1,14],[-w-1,14]];
  for(let c=0;c<buckets.length;c++)for(const k of buckets[c]||[]){
   if(cost[k]<c)continue;if(k===g){c=buckets.length;break}
   for(const [d,e] of N){const n=k+d;if(n<0||n>=free.length||!free[n]||Math.abs(n%w-k%w)>1||cost[n]<=c+e)continue;cost[n]=c+e;prev[n]=k;(buckets[c+e]??=[]).push(n)}
  }
  if(prev[g]<0&&g!==s)return null;
  const cells=[];for(let k=g;k>=0;k=prev[k])cells.unshift([x0+(k%w+.5)*CELL,z0+(Math.floor(k/w)+.5)*CELL]);
  const out=[from];let i=0;while(i<cells.length-1){let j=cells.length-1;while(j>i+1&&!clear(cells[i],cells[j]))j=Math.max(i+1,j-Math.max(1,(j-i)>>2));out.push(cells[j]);i=j}
  return out;
 }
 /** Walk to a point of the floor. False when there is no way (a loggia behind its glazing): the caller may jump instead. */
 function goTo(x,z){
  finish();if(!map)return false;const p=camera.position;
  const a=isFree(p.x,p.z)?[p.x,p.z]:nearestFree(p.x,p.z,.8),b=isFree(x,z)?[x,z]:nearestFree(x,z,.7);if(!a||!b)return false;
  const r=route(a,b);if(!r)return false;path=r;follow=true;return true;
 }

 // ── Moving. Called before every frame; true while the eye moves.
 function update(dt){
  if(work)return false;   // the map is a moment away
  if(!active||!map)return false;
  dt=Math.min(dt,60)/1000;const p=camera.position,t=controls.target;
  const turn=(held.has('tl')?1:0)-(held.has('tr')?1:0);
  if(turn){step.subVectors(t,p).applyAxisAngle(UP,turn*TURN*dt);t.copy(p).add(step)}
  fwd.subVectors(t,p).setY(0).normalize();
  let f=(held.has('f')?1:0)-(held.has('b')?1:0)-stick.y,r=(held.has('r')?1:0)-(held.has('l')?1:0)+stick.x,wx=0,wz=0;
  const len=Math.hypot(f,r);
  if(len>.05){
   path=null;const k=(held.has('fast')?FAST:SPEED)*pace/Math.max(1,len);
   wx=(fwd.x*f-fwd.z*r)*k;wz=(fwd.z*f+fwd.x*r)*k;
  }else if(path){
   while(path.length>1&&Math.hypot(path[1][0]-p.x,path[1][1]-p.z)<(path.length>2?.25:.04))path.shift();
   if(path.length<2)path=null;
   else{const dx=path[1][0]-p.x,dz=path[1][1]-p.z,d=Math.hypot(dx,dz);let left=d;for(let i=2;i<path.length;i++)left+=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);
    const s=Math.min((left>6?FAST:2.1)*pace,.25+left*3);wx=dx/d*s;wz=dz/d*s;
    if(follow&&left>.3){const a=Math.atan2(fwd.z*dx-fwd.x*dz,fwd.x*dx+fwd.z*dz);step.subVectors(t,p).applyAxisAngle(UP,a*(1-Math.exp(-dt/.45)));t.copy(p).add(step)}}   // the eyes follow the way, until one looks around oneself
  }
  const ease=1-Math.exp(-dt/.09);vel.x+=(wx-vel.x)*ease;vel.y+=(wz-vel.y)*ease;
  if(vel.length()<.02&&!wx&&!wz){vel.set(0,0);return !!turn}
  let dx=vel.x*dt,dz=vel.y*dt;
  if(!isFree(p.x,p.z)){   // a tour stop close to furniture: first step out to the nearest free place
   const n=nearestFree(p.x,p.z,.8);if(!n){vel.set(0,0);return false}
   const ex=n[0]-p.x,ez=n[1]-p.z,e=Math.hypot(ex,ez)||1,s=Math.min(e,SPEED*dt);dx=ex/e*s;dz=ez/e*s;
  }else if(!isFree(p.x+dx,p.z+dz)){   // slide along the wall
   if(isFree(p.x+dx,p.z)&&Math.abs(dx)>1e-5){dz=0;vel.y=0}else if(isFree(p.x,p.z+dz)&&Math.abs(dz)>1e-5){dx=0;vel.x=0}else{vel.set(0,0);if(path)path=null;return !!turn}
  }
  p.x+=dx;p.z+=dz;t.x+=dx;t.z+=dz;return true;
 }

 // ── Keys (by position, so any keyboard layout works) and the thumb stick
 const editing=(e,letters)=>{const el=e.target?.closest?.('input,textarea,select,[contenteditable]');return el&&!(letters&&el.type==='range')};
 addEventListener('keydown',e=>{
  if(!active||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key==='Shift'){held.add('fast');return}
  const k=KEYS[e.code];if(!k||editing(e,e.code.startsWith('Key')))return;e.preventDefault();held.add(k);
 });
 addEventListener('keyup',e=>{if(e.key==='Shift')held.delete('fast');const k=KEYS[e.code];if(k)held.delete(k)});
 addEventListener('blur',()=>held.clear());
 host.addEventListener('pointerdown',()=>{follow=false});
 // Running (Shift and a way key) the mouse turns the head without its button: on a trackpad there is no finger left to press it.
 const side=new THREE.Vector3();
 addEventListener('pointermove',e=>{
  if(!active||e.buttons||e.pointerType!=='mouse'||!e.shiftKey||!['f','b','l','r'].some(k=>held.has(k)))return;
  const k=2.2/host.clientHeight,t=controls.target,p=camera.position;   // the whole height of the screen — 126°
  step.subVectors(t,p).applyAxisAngle(UP,-e.movementX*k);
  const polar=Math.acos(THREE.MathUtils.clamp(-step.y/step.length(),-1,1)),turn=THREE.MathUtils.clamp(polar-e.movementY*k,controls.minPolarAngle,controls.maxPolarAngle)-polar;
  step.applyAxisAngle(side.crossVectors(step,UP).normalize(),turn);t.copy(p).add(step);follow=false;
 });

 const pad=document.createElement('div'),knob=document.createElement('i');pad.className='walk-stick';pad.setAttribute('aria-label','Идти');pad.setAttribute('role','application');pad.append(knob);host.append(pad);
 let finger=null;
 const move=e=>{const r=pad.getBoundingClientRect(),R=r.width/2;let x=(e.clientX-r.left)/R-1,y=(e.clientY-r.top)/R-1;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}
  stick.x=Math.abs(x)<.12?0:x;stick.y=Math.abs(y)<.12?0:y;knob.style.transform=`translate(${x*R*.55}px,${y*R*.55}px)`};
 const release=e=>{if(e&&e.pointerId!==finger)return;finger=null;stick.x=stick.y=0;knob.style.transform=''};
 pad.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();if(finger!=null)return;finger=e.pointerId;try{pad.setPointerCapture(finger)}catch{}move(e)});
 pad.addEventListener('pointermove',e=>{e.stopPropagation();if(e.pointerId===finger)move(e)});
 for(const type of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(type,e=>{if(type!=='lostpointercapture')e.stopPropagation();release(e)});

 return {set pace(v){pace=v},build,prepare,finish,use,goTo,update,get map(){return map},
  stop(){path=null;vel.set(0,0)},
  enable(on){active=on;doors.on.value=on?1:0;path=null;vel.set(0,0);held.clear();release()},
  isFree:(x,z)=>!!map&&isFree(x,z),route:(a,b)=>map&&route(a,b),nearestFree:(x,z,r)=>map&&nearestFree(x,z,r),get map(){return map},get walking(){return !!path}};
}
