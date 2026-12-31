// Three houses from the owner's photo taken on the site (2026-12-30).
// 1. The unfinished five-storey brick house right behind the site fence, west of the complex : concrete frame,
// brick infill, empty window openings, finished dark roof with dormers. East and south walls follow the photo; west and north were not
// seen and repeat them. On the map its outline (OSM 1579717972) falls on our parking, so it stands on the free lot next to it.
// 2. The round house with a turquoise dome (OSM 233812649) and 3. the hotel with three glass strips (106670409): outlines are OSM, the
// southern and eastern sides follow the photo, heights are measured on it by eye, the other sides are invented. No lettering on the hotel.
import * as THREE from 'three';
import {brickSurface,PLAIN,BRICK,PLASTER,SHEET,GLASS} from './real-houses.js';
import {groundLayer} from './detail-noise.js';
import {snowOn} from './season.js';
import {createShrubGeometry,shrubMaterial} from './shrub-geometry.js';

const X=55,Z=42,W=12.6,L=23.2,FH=3.1,N=5,H=N*FH+1.4;   // x across, z along; H — the eave
const PLOT={x0:51,x1:72,z0:38.5,z1:69};
/** The plot as an outline: no trees, sheds or gardens here. */
export const UNFINISHED=[[PLOT.x0,PLOT.z0],[PLOT.x1,PLOT.z0],[PLOT.x1,PLOT.z1],[PLOT.x0,PLOT.z1]];
const BRICKS=0x9d8370,CONCRETE=0x9d9a92,DARK=0x1b1a19,ROOF=0x4c5257,TRIM=0xc4c7c6,GREY=0x9a9ea0;

// Collects flat pieces into one mesh of the common house material.
function builder(){
 const P=[],M=[],C=[],B=[];
 const poly=(pts,out,hex,kind=PLAIN,uv=null,seed=17)=>{
  const [a,b,c]=pts.map(q=>new THREE.Vector3(...q)),n=b.sub(a).cross(c.sub(a)).normalize(),flip=n.dot(new THREE.Vector3(...out))<0,k=new THREE.Color(hex);if(flip)n.negate();
  for(let i=1;i<pts.length-1;i++)for(const j of flip?[0,i+1,i]:[0,i,i+1]){P.push(...pts[j]);M.push(n.x,n.y,n.z);C.push(k.r,k.g,k.b);B.push(...(uv?uv[j]:[pts[j][0]+pts[j][2],pts[j][1]]),kind,seed)}
 };
 const box=(x0,x1,y0,y1,z0,z1,hex,kind)=>{
  for(const [x,s] of [[x0,-1],[x1,1]])poly([[x,y0,z0],[x,y0,z1],[x,y1,z1],[x,y1,z0]],[s,0,0],hex,kind);
  for(const [z,s] of [[z0,-1],[z1,1]])poly([[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]],[0,0,s],hex,kind);
  for(const [y,s] of [[y0,-1],[y1,1]])poly([[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],[0,s,0],hex,kind);
 };
 // Faces: t — along the wall, d — outwards
 const face=(len,to,n)=>({len,to,n,
  plate(a,b,y0,y1,d,hex,kind){if(b-a>.01&&y1-y0>.01)poly([to(a,y0,d),to(b,y0,d),to(b,y1,d),to(a,y1,d)],n,hex,kind,[[a,y0],[b,y0],[b,y1],[a,y1]])},
  block(a,b,y0,y1,d0,d1,hex,kind){const p=to(a,y0,d0),q=to(b,y1,d1);box(Math.min(p[0],q[0]),Math.max(p[0],q[0]),y0,y1,Math.min(p[2],q[2]),Math.max(p[2],q[2]),hex,kind)},
  glass(a,b,y0,y1,d,seed){poly([to(a,y0,d),to(b,y0,d),to(b,y1,d),to(a,y1,d)],n,0xffffff,GLASS,[[0,0],[1,0],[1,1],[0,1]],seed)}});
 const mesh=name=>{
  const geo=new THREE.BufferGeometry();for(const [k,v,n] of [['position',P,3],['normal',M,3],['color',C,3],['aB',B,4]])geo.setAttribute(k,new THREE.Float32BufferAttribute(v,n));
  const m=new THREE.Mesh(geo,brickSurface());m.name=name;m.castShadow=m.receiveShadow=true;return m};
 return {poly,box,face,mesh};
}

export function createUnfinishedHouse(group){
 const {poly,box,face,mesh}=builder();
 const east=face(L,(t,y,d)=>[X-d,y,Z+t],[-1,0,0]),west=face(L,(t,y,d)=>[X+W+d,y,Z+t],[1,0,0]);
 const south=face(W,(t,y,d)=>[X+t,y,Z-d],[0,0,-1]),north=face(W,(t,y,d)=>[X+t,y,Z+L+d],[0,0,1]);
 // Openings of one storey: [from, to, sill, top]
 const long=f=>[f?[1.5,3.6,.75,2.5]:[1.7,3.3,1,2.5],...(f<3?[[5.7,7.7,.75,2.5]]:[]),[9.5,11.1,.5,1.35],[9.5,11.1,1.75,2.6],f<2?[16.4,17.2,.75,2.5]:[15.6,17.2,.75,2.5],[20.1,22.6,.95,2.5]];
 const short=()=>[[4.3,5.8,.75,2.5],[6.9,7.7,.75,2.5]];
 const wall=(F,openings,columns)=>{
  for(let f=0;f<N;f++){
   const y=f*FH,O=openings(f).map(([a,b,s,t])=>[a,b,y+s,y+t]),ys=[y,...O.flatMap(o=>[o[2],o[3]]),y+FH].sort((a,b)=>a-b);
   for(let i=0;i<ys.length-1;i++){   // brick between the openings, row by row
    const m=(ys[i]+ys[i+1])/2;let from=0;if(ys[i+1]-ys[i]<.01)continue;
    for(const [a,b,s,t] of O)if(m>s&&m<t){F.plate(from,a,ys[i],ys[i+1],0,BRICKS,BRICK);from=b}
    F.plate(from,F.len,ys[i],ys[i+1],0,BRICKS,BRICK);
   }
   for(const [a,b,s,t] of O){
    const D=-.4,q=(...e)=>e.map(([u,v,d])=>F.to(u,v,d)),dir=F.to(1,0,0).map((v,i)=>v-F.to(0,0,0)[i]),neg=dir.map(v=>-v);
    poly(q([a,s,0],[a,s,D],[a,t,D],[a,t,0]),dir,0x86705e,BRICK);poly(q([b,s,0],[b,s,D],[b,t,D],[b,t,0]),neg,0x86705e,BRICK);
    poly(q([a,t,0],[b,t,0],[b,t,D],[a,t,D]),[0,-1,0],CONCRETE);poly(q([a,s,0],[b,s,0],[b,s,D],[a,s,D]),[0,1,0],CONCRETE);
    F.plate(a,b,s,t,D,DARK);
   }
   F.block(-.03,F.len+.03,y+FH-.42,y+FH,-.05,.035,CONCRETE,PLASTER);
  }
  F.plate(0,F.len,N*FH,H,0,BRICKS,BRICK);
  for(const t of columns)F.block(Math.max(-.02,t-.19),Math.min(F.len+.02,t+.19),0,H-.05,-.05,.025,CONCRETE,PLASTER);
 };
 wall(east,long,[0,5,8.9,11.9,14.2,18.8,L]);wall(west,long,[0,5,8.9,11.9,14.2,18.8,L]);
 wall(south,short,[0,6.3,W]);wall(north,short,[0,6.3,W]);
 // Hipped roof of dark sheets, white eaves
 const E=.95,R=3.5,cx=X+W/2,yE=H-.1,x0=X-E,x1=X+W+E,z0=Z-E,z1=Z+L+E,run=W/2+E,r0=[cx,H+R,Z+W/2],r1=[cx,H+R,Z+L-W/2];
 const yW=yE+(H+R-yE)*E/run,b0=Z+8.8,b1=Z+14.3;   // the eaves of the long sides stop at the stair block
 for(const [k,xe,xw] of [[-1,x0,X],[1,x1,X+W]]){
  poly([[xw,yW,Z],[xw,yW,Z+L],r1,r0],[k,1,0],ROOF);
  for(const [p,q,p1,q1] of [[z0,b0,Z,b0],[b1,z1,b1,Z+L]]){
   poly([[xe,yE,p],[xe,yE,q],[xw,yW,q1],[xw,yW,p1]],[k,1,0],ROOF);
   box(Math.min(xe,xe+k*.08),Math.max(xe,xe+k*.08),yE-.2,yE+.05,p,q,TRIM);poly([[xe,yE-.05,p],[xe,yE-.05,q],[xw,yE-.05,q],[xw,yE-.05,p]],[0,-1,0],0x8a7d6d);
  }
 }
 for(const [z,w,r,q] of [[z0,Z,r0,-1],[z1,Z+L,r1,1]]){
  poly([[x0,yE,z],[x1,yE,z],r],[0,1,q],ROOF);poly([[x0,yE-.05,z],[x1,yE-.05,z],[x1,yE-.05,w],[x0,yE-.05,w]],[0,-1,0],0x8a7d6d);
  box(x0,x1,yE-.2,yE+.05,Math.min(z,z+q*.08),Math.max(z,z+q*.08),TRIM);
 }
 // A small roof standing on a long slope: walls w wide, front at distance d from the wall line, eave y, height h. k: −1 east, 1 west
 const bay=(k,t,w,d,y,h,front,kind,over)=>{
  const at=(u,v,q)=>[k<0?X-u:X+W+u,v,Z+t+q],o=[k,0,0],foot=H-.3;
  poly([at(d,foot,-w),at(d,foot,w),at(d,y,w),at(d,y,-w)],o,front,kind,[[0,0],[2*w,0],[2*w,y-foot],[0,y-foot]]);
  for(const q of [-1,1]){
   poly([at(d,foot,q*w),at(d,y,q*w),at(-W/2,y,q*w),at(-W/2,foot,q*w)],[0,0,q],front,kind,[[0,0],[0,y-foot],[6,y-foot],[6,0]]);
   poly([at(d+over,y-.12,q*(w+over)),at(-W/2,y-.12,q*(w+over)),at(-W/2,y+h,0),at(d+over,y+h,0)],[0,1,q],ROOF);
   poly([at(d+over+.02,y-.3,q*(w+over)),at(d+over+.02,y-.08,q*(w+over)),at(d+over+.02,y+h+.05,0),at(d+over+.02,y+h-.17,0)],o,TRIM);
  }
  return at;
 };
 for(const k of [-1,1]){
  // The stair block rises above the eave under its own gable
  const y=H+2.2,at=bay(k,11.55,2.75,.04,y,1.55,BRICKS,BRICK,.45);
  poly([at(.07,y,-2.75),at(.07,y,2.75),at(.07,y+1.5,0)],[k,0,0],0x3a4247,SHEET,[[0,0],[5.5,0],[2.75,1.5]]);
  poly([at(.1,y+.45,-.28),at(.1,y+.45,.28),at(.1,y+1,.28),at(.1,y+1,-.28)],[k,0,0],0xd2d5d3);
  for(const [q0,q1,a,b] of [[-2.75,-2.4,H-.3,y],[2.4,2.75,H-.3,y],[-2.75,2.75,y-.32,y]])poly([at(.08,a,q0),at(.08,a,q1),at(.08,b,q1),at(.08,b,q0)],[k,0,0],CONCRETE,PLASTER);
  for(const t of [5.4,18]){const v=bay(k,t,1.15,-1.1,H+1.55,.6,0x3b4146,SHEET,.3);poly([v(-1.07,H+.75,-.95),v(-1.07,H+.75,.95),v(-1.07,H+1.5,.95),v(-1.07,H+1.5,-.95)],[k,0,0],DARK)}
 }
 for(const [z,q] of [[Z+1.7,-1],[Z+L-1.7,1]]){   // dormers over the ends
  const a=1.05,y=H+1.55,b=z-q*3;poly([[cx-a,H,z],[cx+a,H,z],[cx+a,y,z],[cx-a,y,z]],[0,0,q],DARK);
  for(const k of [-1,1]){poly([[cx+k*a,H,z],[cx+k*a,y,z],[cx+k*a,y,b],[cx+k*a,H,b]],[k,0,0],0x3b4146);
   poly([[cx+k*1.35,y-.12,z+q*.3],[cx+k*1.35,y-.12,b],[cx,y+.55,b],[cx,y+.55,z+q*.3]],[k,1,0],ROOF);
   poly([[cx+k*1.35,y-.28,z+q*.32],[cx+k*1.35,y-.1,z+q*.32],[cx,y+.58,z+q*.32],[cx,y+.4,z+q*.32]],[0,0,q],TRIM)}
 }
 box(cx-2.4,cx-1.5,H+1,H+R+.9,Z+4.6,Z+5.3,CONCRETE,PLASTER);box(cx-2.6,cx-1.3,H+R+1.1,H+R+1.18,Z+4.4,Z+5.5,0x33373a);
 for(const x of [-2.35,-1.6])box(cx+x,cx+x+.05,H+R+.9,H+R+1.1,Z+4.9,Z+4.95,0x33373a);
 // Steel fire stair at the northern end
 for(const x of [X+1,X+2.6])for(const z of [Z+L+.5,Z+L+1.7])box(x-.05,x+.05,0,12.9,z-.05,z+.05,0x59463d);
 for(let f=1;f<N;f++){const y=f*FH;box(X+.95,X+2.65,y-.08,y,Z+L+.05,Z+L+1.75,0x5c4b42);for(const z of [Z+L+1.7])box(X+.95,X+2.65,y+.95,y+1,z-.03,z+.03,0x59463d);
  for(let i=0;i<9;i++)box(X+1.05+i*.17,X+1.22+i*.17,y-FH+.3+i*.31,y-FH+.34+i*.31,Z+L+.95,Z+L+1.6,0x5c4b42)}
 // Fence of grey profiled sheets round the plot, gate to the driveway
 const {x0:a,x1:b,z0:c,z1:d}=PLOT,side=(q0,q1,len,n)=>{const v=[[q0[0],0,q0[1]],[q1[0],0,q1[1]],[q1[0],2.3,q1[1]],[q0[0],2.3,q0[1]]],uv=[[0,0],[len,0],[len,2.3],[0,2.3]];for(const e of [1,-1])poly(v.map(p=>[p[0]+n[0]*e*.03,p[1],p[2]+n[1]*e*.03]),[n[0]*e,0,n[1]*e],GREY,SHEET,uv)};
 side([a,c],[a,d],d-c,[1,0]);side([b,c],[b,d],d-c,[1,0]);side([a,d],[b,d],b-a,[0,1]);side([a,c],[60,c],60-a,[0,1]);side([64.5,c],[b,c],b-64.5,[0,1]);
 for(const [q0,q1] of [[60,62.2],[62.3,64.5]]){box(q0,q1,.15,2.2,c-.03,c+.03,0x7f8b8f,SHEET);box(q0-.06,q0+.06,0,2.4,c-.06,c+.06,0x5d6062)}
 // Pallets of brick and a heap of sand left in the yard
 for(const [x,z] of [[53,45],[53,46.6],[69.6,60],[69.6,61.6]])box(x-.5,x+.5,.02,1,z-.5,z+.5,0xa9775c,BRICK);
 for(let i=0;i<10;i++){const g=i/10*6.2832,e=(i+1)/10*6.2832;poly([[69.5+Math.cos(g)*1.7,0,47+Math.sin(g)*1.5],[69.5+Math.cos(e)*1.7,0,47+Math.sin(e)*1.5],[69.5,1.1,47]],[Math.cos(g),1,Math.sin(g)],0xb7a47f,PLASTER)}
 const house=mesh('unfinished house');
 const yard=new THREE.Mesh(new THREE.PlaneGeometry(b-a,d-c).rotateX(-Math.PI/2),groundLayer(snowOn(new THREE.MeshStandardMaterial({color:0x8d8371,roughness:1}),{dry:.3}),1));
 yard.position.set((a+b)/2,-.03,(c+d)/2);yard.receiveShadow=true;yard.name='yard of the unfinished house';
 group.add(house,yard);return [house,yard];
}

/** OSM outlines drawn here instead of js/city-buildings.js. */
export const LANDMARKS=new Set([233812649,106670409,106655322]);
export function createLandmarks(group){
 const {poly,box,face,mesh}=builder();
 // ── Round house: body on the OSM outline, a taller drum in front, the dome
 const RED=0x966159,CREAM=0xd9cfbe,FH=3.1,RING=[[156.9,221],[141.6,221.6],[140.9,206],[135.6,203.6],[134.5,200.2],[135.2,196.6],[138.3,193.4],[142,192.4],[146,192],[149.6,192.4],[153.2,193.8],[155.9,195.6],[156.6,203]];
 const floors=(ring,n,redFrom,from=0)=>{
  const cx=ring.reduce((s,p)=>s+p[0],0)/ring.length,cz=ring.reduce((s,p)=>s+p[1],0)/ring.length;
  ring.forEach((a,i)=>{
   const b=ring[(i+1)%ring.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/len,(b[1]-a[1])/len];let o=[u[1],-u[0]];if(o[0]*(a[0]-cx)+o[1]*(a[1]-cz)<0)o=o.map(v=>-v);
   const F=face(len,(t,y,d)=>[a[0]+u[0]*t+o[0]*d,y,a[1]+u[1]*t+o[1]*d],[o[0],0,o[1]]),w=Math.max(1,Math.round(len/1.7)),cw=len/w;
   for(let f=from;f<n;f++){
    const y=f*FH,c=f>=redFrom?RED:CREAM,pier=f>=redFrom?0xcbb9a6:CREAM;
    F.plate(0,len,y,y+.95,.06,c,PLASTER);F.plate(0,len,y+2.65,y+FH,.06,c,PLASTER);
    for(let k=0;k<w;k++){F.plate(k*cw,k*cw+.14,y+.95,y+2.65,.03,pier);F.plate((k+1)*cw-.14,(k+1)*cw,y+.95,y+2.65,.03,pier);F.glass(k*cw+.14,(k+1)*cw-.14,y+.95,y+2.65,0,(i*7+f*13+k*3.7)%97)}
   }
   F.plate(0,len,n*FH,n*FH+.9,.06,n>redFrom?RED:CREAM,PLASTER);F.plate(0,len,n*FH,n*FH+.9,-.12,0xb9aea0);
  });
  for(const t of THREE.ShapeUtils.triangulateShape(ring.map(p=>new THREE.Vector2(...p)),[]))poly(t.map(i=>[ring[i][0],n*FH+.1,ring[i][1]]),[0,1,0],0x8b867e);
 };
 const D=[145.8,198],circle=(r,n)=>Array.from({length:n},(_,i)=>[D[0]+Math.cos(i/n*6.2832)*r,D[1]+Math.sin(i/n*6.2832)*r]);
 floors(RING,8,6);floors(circle(6.9,20),9,6);
 const top=9*FH+.1,drum=circle(4.5,24);
 drum.forEach((a,i)=>{const b=drum[(i+1)%24],o=[a[0]+b[0]-2*D[0],0,a[1]+b[1]-2*D[1]];poly([[a[0],top,a[1]],[b[0],top,b[1]],[b[0],top+1.3,b[1]],[a[0],top+1.3,a[1]]],o,i%2?0x35504d:0xc9c2b4)});
 for(let i=0;i<24;i++)for(let j=0;j<7;j++){   // ribs of the dome: every other strip a little darker
  const q=(k,m)=>{const g=k/24*6.2832,e=m/7*Math.PI/2;return [D[0]+Math.cos(g)*4.6*Math.cos(e),top+1.3+Math.sin(e)*4.4,D[1]+Math.sin(g)*4.6*Math.cos(e)]},p=q(i+.5,j+.5);
  poly(j<6?[q(i,j),q(i+1,j),q(i+1,j+1),q(i,j+1)]:[q(i,j),q(i+1,j),q(i,j+1)],[p[0]-D[0],p[1]-top-1.3,p[2]-D[1]],i%2?0x44897f:0x397a72);
 }
 box(D[0]-.05,D[0]+.05,top+5.6,top+7.2,D[1]-.05,D[1]+.05,0xb99a4c);
 // ── Hotel: white, three glass strips to the south, tall windows in pairs of storeys to the east
 const [x0,x1,z0,z1]=[95.9,115.2,187.2,212.2],h=37.5,WHITE=0xdfe0dd,w=x1-x0,l=z1-z0;
 const south=face(w,(t,y,d)=>[x1-t,y,z0-d],[0,0,-1]),north=face(w,(t,y,d)=>[x0+t,y,z1+d],[0,0,1]),east=face(l,(t,y,d)=>[x0-d,y,z0+t],[-1,0,0]),west=face(l,(t,y,d)=>[x1+d,y,z0+t],[1,0,0]);
 for(const [F,sd] of [[south,1],[north,40]]){
  let from=0;for(const [a,b] of [[.07,.29],[.39,.6],[.69,.91]].map(q=>q.map(v=>v*w))){
   F.block(from,a,0,h,-.4,0,WHITE,PLASTER);F.plate(a,b,0,h,-.35,0x2b333a);from=b;
   for(let y=4.2,f=0;y<h-4;y+=3.05,f++)for(let k=0;k<3;k++){const c=(b-a)/3;F.glass(a+k*c+.05,a+(k+1)*c-.05,y+.08,y+2.97,-.3,sd+f*5.3+k*11+a)}
   F.block(a,b,h-2.7,h,-.35,0,WHITE,PLASTER);F.glass(a+.2,b-.2,.3,3.7,-.3,sd+a);
  }
  F.block(from,w,0,h,-.4,0,WHITE,PLASTER);
 }
 south.block(.5,w-.5,h-2.1,h-.5,0,.12,0x8a4346);   // the red sign, without lettering
 for(const [F,sd] of [[east,70],[west,20]]){
  F.plate(0,l,0,h,0,WHITE,PLASTER);
  for(let g=0;g<5;g++)for(let k=0;k<5;k++){const a=l*.4+k*l*.118,y=4+g*6.6,b=a+1.15;if(y+5>h)continue;F.plate(a-.1,b+.1,y-.1,y+4.9,.02,0x3a3f43);F.glass(a,b,y,y+2.25,.04,sd+g*17+k*5);F.glass(a,b,y+2.55,y+4.8,.04,sd+g*17+k*5+2)}
 }
 poly([[x0,h-.4,z0],[x1,h-.4,z0],[x1,h-.4,z1],[x0,h-.4,z1]],[0,1,0],0x9a9a96);
 for(const [a,b,c,d] of [[x0,x1,z0,z0+.3],[x0,x1,z1-.3,z1],[x0,x0+.3,z0,z1],[x1-.3,x1,z0,z1]])box(a,b,h-.4,h+.35,c,d,WHITE,PLASTER);
 box(x0+.6,x1-5,h-.4,h+3.6,z0+8,z1-3,WHITE,PLASTER);for(let k=0;k<5;k++)poly([[x0+.58,h+.9,z0+9.4+k*2.6],[x0+.58,h+.9,z0+10.2+k*2.6],[x0+.58,h+2.4,z0+10.2+k*2.6],[x0+.58,h+2.4,z0+9.4+k*2.6]],[-1,0,0],0x33383c);
 box(x0+7,x1-3,h+1.5,h+1.65,z0+1.5,z0+6,0x33383c);for(const x of [x0+7.2,x1-3.3])box(x,x+.12,h-.4,h+1.5,z0+3.6,z0+3.72,0x33383c);   // dark canopy on the roof
 const m=mesh('dome house and hotel');group.add(m);return [m];
}

// ── Toktonalieva street north of the complex as it is in 2026: 2GIS map and photos sent by the owner (2026-12-30). OSM is older here.
// 107 — new office block (white fins, red portal, blue louvres), 103 — four storeys with a round bay; between them a car park where the
// old house 105 stood; the new 105 is behind 107 (createOffice). Street sides follow the photos.
/** OSM houses that are no longer there: old 107, old 105, 5; 103 is drawn here. */
export const REPLACED=new Set([106655350,106655321,106669109,106655431]);
export const ADDED=[{id:106655322,p:[[-17,77.5],[-2,77.5],[-2,92.5],[-17,92.5]],t:{building:'apartments','building:levels':'3','addr:housenumber':'105'}}];
const rect=(x0,x1,z0,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
/** Plots without trees, sheds and gardens. */
export const STREET_PLOTS=[rect(-40.4,-20,73.6,91.4),rect(-40.4,-19.5,91.4,107.4),rect(-40.4,-20.5,107.4,125.6),rect(-19.4,.6,74.6,95.4)];
/** Parked cars: x, z, turn. */
export const STREET_CARS=[[-35.6,94.4,1.57],[-30.2,94.4,-1.57],[-24.9,94.4,1.57],[-33,104.4,-1.57],[-24.9,104.4,1.57]];
function louvres(x,z0,z1,y0,y1,white,blue){
 const g=new THREE.PlaneGeometry(z1-z0,y1-y0).rotateY(-Math.PI/2).translate(x,(y0+y1)/2,(z0+z1)/2),m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.7,transparent:true,side:THREE.DoubleSide});
 const rgb=h=>{const c=new THREE.Color(h);return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`};
 m.customProgramCacheKey=()=>'louvres-107';
 m.onBeforeCompile=s=>{
  s.vertexShader='varying float vUp;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\n vUp=(position.y-${y0.toFixed(3)})/.262;`);
  // over(v): how much of a blade lies below v; its difference over a pixel is the share of the blade in it.
  s.fragmentShader='varying float vUp;\nfloat over(float v,float period,float width){return floor(v/period)*width+min(mod(v,period),width);}\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float px=max(fwidth(vUp),.004),lo=vUp-px*.5,hi=vUp+px*.5,all=(over(hi,1.,.5)-over(lo,1.,.5))/px,pale=(over(hi-1.+4.,4.,.57)-over(lo-1.+4.,4.,.57))/px;
 all=max(all,pale);diffuseColor=vec4(mix(${rgb(blue)},${rgb(white)},clamp(pale/max(all,.001),0.,1.)),clamp(all,0.,1.));`)};
 const mesh=new THREE.Mesh(g,m);mesh.receiveShadow=true;mesh.name='louvres of 107';return mesh}
export function createStreetHouses(group){
 const {poly,box,face,mesh}=builder();
 const sides=(x0,x1,z0,z1)=>({east:face(z1-z0,(t,y,d)=>[x0-d,y,z0+t],[-1,0,0]),west:face(z1-z0,(t,y,d)=>[x1+d,y,z0+t],[1,0,0]),
  south:face(x1-x0,(t,y,d)=>[x0+t,y,z0-d],[0,0,-1]),north:face(x1-x0,(t,y,d)=>[x0+t,y,z1+d],[0,0,1])});
 { // 107
  const [x0,x1,z0,z1]=[-32,-20.6,74,91],H=22,WHITE=0xd9d6d0,RED=0x9c393c,BLUE=0x35528f,FRAME=0x34383d,S=6.2,L=z1-z0,{east,west,south,north}=sides(x0,x1,z0,z1);
  // Fins with glass between them, over a recessed ground floor
  east.plate(0,S,0,3.6,-1.6,0x3a3b3e);east.glass(.6,2.6,.2,3,-1.57,3);east.glass(3,5.4,.2,3,-1.57,9);east.plate(0,S,3.6,H-.6,-.35,FRAME);
  poly([east.to(0,3.6,0),east.to(S,3.6,0),east.to(S,3.6,-1.6),east.to(0,3.6,-1.6)],[0,-1,0],0x8f8d89);
  for(let i=0;i<5;i++){const a=i*1.29;east.block(a,a+.62,i?3.6:0,H+(i?0:.1),-.4,.3,WHITE,PLASTER);
   for(let f=0;f<5;f++){const y=3.7+f*3.62;east.glass(a+.68,a+1.24,y+.1,y+2.75,-.3,i*7+f*3);east.plate(a+.62,a+1.29,y+2.85,y+3.5,-.28,0xb9b7b2,PLASTER)}}
  east.block(0,S,H-.7,H-.45,-.35,-.1,0x9fb0c4);
  // Red portal and the louvred bay inside it. It stands 6 cm out of the north wall: in one plane with it the red side flickered.
  east.block(S,S+1.15,0,H+1.4,-.4,1.1,RED,PLASTER);east.block(L-1.15,L+.06,0,H+1.4,-.4,1.1,RED,PLASTER);east.block(S+1.15,L-1.15,H-.6,H+1.4,-.4,1.1,RED,PLASTER);
  east.plate(S+1.15,L-1.15,0,H-.6,-.35,0x24282d);
  const a=S+2,b=L-1.4,y0=3.1,y1=H-1.5;
  for(let f=0;f<5;f++)for(let k=0;k<4;k++)east.glass(S+1.25+k*2.05,S+3.2+k*2.05,3.4+f*3.62,6.7+f*3.62,-.3,50+f*9+k*5);
  east.glass(S+1.6,L-1.6,.2,2.7,-.3,31);
  east.block(a+.1,b-.1,y0-.15,y0,-.3,1.35,FRAME);for(const t of [a+.15,(a+b)/2,b-.25])east.block(t,t+.1,y0,y1,1.15,1.27,FRAME);
  for(const t of [a+.4,b-1])east.block(t,t+.6,0,y0,.3,.9,0x303236);
  // The louvres are one sheet: blades of 13 cm ran like ants from afar (owner, 2026-12-31), the shader blends them by the size of a pixel.
  group.add(louvres(x0-1.36,z0+a,z0+b,y0,y1,0xe4e3df,BLUE));
  for(const t of [a,b-.09])east.block(t,t+.09,y0,y1,-.3,1.27,BLUE);
  // Other walls: white panels, rows of windows
  for(const [F,sd] of [[south,5],[north,60],[west,110]]){
   F.plate(0,F.len,0,H,0,WHITE,PLASTER);for(let y=3.6;y<H;y+=3.62)F.plate(0,F.len,y-.03,y+.03,.02,0xa9a7a2);
   if(F!==south)for(let f=0;f<5;f++)for(let t=1.4;t<F.len-1.6;t+=2.9){const y=4.5+f*3.62;F.plate(t-.06,t+1.36,y-.06,y+1.86,.02,FRAME);F.glass(t,t+1.3,y,y+1.8,.04,sd+f*11+t*3)}
   else for(let f=0;f<5;f++){const y=4.5+f*3.62;F.plate(9.1,10.3,y-.06,y+1.86,.02,FRAME);F.glass(9.16,10.24,y,y+1.8,.04,sd+f*11)}
  }
  poly([[x0,H-.4,z0],[x1,H-.4,z0],[x1,H-.4,z1],[x0,H-.4,z1]],[0,1,0],0x8e8d89);
  for(const q of [[x0,x1,z0,z0+.25],[x0,x1,z1-.25,z1],[x1-.25,x1,z0,z1]])box(q[0],q[1],H-.4,H+.25,q[2],q[3],WHITE,PLASTER);
  box(x0+.3,x0+5,H-.4,H+1.3,z0+S+.1,z1-.3,WHITE,PLASTER);
  // Dark picket fence along the street
  for(let z=z0-.2;z<z1+.2;z+=.32)if(z<80||z>84)box(-39.03,-38.97,.15,1.95,z,z+.13,0x3b3a3c);
  for(const y of [.4,1.6]){box(-38.97,-38.93,y,y+.07,z0-.2,80,0x3b3a3c);box(-38.97,-38.93,y,y+.07,84,z1+.2,0x3b3a3c)}
  for(let z=80;z<84;z+=.32)box(-38.93,-38.87,.12,2.05,z,z+.16,0x454346);
 }
 { // 103
  const [x0,x1,z0,z1]=[-34,-21,109,124],OCHRE=0xb99c6f,CREAM=0xd8cbac,BROWN=0x54413a,CLAD=0x8d8079,L=z1-z0,FH=3.3,G=4.3,T=G+3*FH,A=T+1.2,TOP=A+3.2,{east,west,south,north}=sides(x0,x1,z0,z1);
  const win=(F,a,b,y0,y1,sd,d=0)=>{F.plate(a-.08,b+.08,y0-.08,y1+.08,d+.02,BROWN);const m=(a+b)/2,h=y1-.6;for(const [p,q] of [[a,m-.04],[m+.04,b]]){F.glass(p,q,y0,h-.04,d+.04,sd);F.glass(p,q,h+.04,y1,d+.04,sd+1)}};
  for(const [F,sd] of [[east,0],[south,30],[north,60],[west,90]]){
   F.plate(0,F.len,0,A,0,OCHRE,PLASTER);
   for(const t of [0,F.len-.45])F.block(t,t+.45,0,A,0,.1,CREAM,PLASTER);
   for(let f=0;f<=3;f++)F.block(0,F.len,G+f*FH-.35,G+f*FH-.1,0,.14,CREAM,PLASTER);
   F.block(-.25,F.len+.25,A,TOP,0,.25,CLAD,SHEET);F.block(-.3,F.len+.3,TOP,TOP+.12,-.3,.3,BROWN);
   if(F!==east)for(let f=0;f<3;f++)for(let t=1.7;t<F.len-2;t+=3.3)win(F,t,t+1.5,G+f*FH+.65,G+f*FH+2.65,sd+f*7+t);
  }
  for(let f=0;f<3;f++)for(const t of [.65,L-2.55])win(east,t,t+1.9,G+f*FH+.3,G+f*FH+2.7,f*7+t);
  for(const t of [.6,L-4.5]){east.plate(t,t+3.9,.9,3.6,.05,0x5b4a44,SHEET);east.plate(t,t+3.9,0,.9,.05,0x8f7a68,PLASTER)}
  // Round bay of five facets: glass leaning between ochre piers, cream bands
  const R=[[2.7,0],[3.5,1.55],[5.5,2.6],[9.5,2.6],[11.5,1.55],[12.3,0]],P=(k,y,e=0)=>east.to(7.5+(R[k][0]-7.5)*(1+e),y,R[k][1]*(1+e));
  for(let k=0;k<5;k++){
   const out=[P(k,0),P(k+1,0)],o=[-(R[k][1]+R[k+1][1])/2-.01,0,(R[k][0]+R[k+1][0])/2-7.5],mix=(s,y,e)=>{const p=P(k,y,e),q=P(k+1,y,e);return p.map((v,i)=>v+(q[i]-v)*s)},len=Math.hypot(out[0][0]-out[1][0],out[0][2]-out[1][2]);
   for(let f=0;f<3;f++){
    const y=G+f*FH,q=(s0,s1,a,b,e0,e1)=>[mix(s0,a,e0),mix(s1,a,e0),mix(s1,b,e1),mix(s0,b,e1)];
    poly(q(0,1,y,y+FH,0,0),o,OCHRE,PLASTER,[[0,y],[len,y],[len,y+FH],[0,y+FH]]);poly(q(0,1,y+FH-.35,y+FH-.05,.035,.035),o,CREAM,PLASTER);
    poly([P(k,y+FH-.05),P(k+1,y+FH-.05),P(k+1,y+FH-.05,.035),P(k,y+FH-.05,.035)],[0,1,0],CREAM,PLASTER);
    const n=k===2?2:1,m=k===2?.13:.16;
    for(let i=0;i<n;i++){const a=m+(1-2*m)*i/n+(i?.015:0),b=m+(1-2*m)*(i+1)/n-(i<n-1?.015:0);
     poly(q(a-.015,b+.015,y+.2,y+2.82,.01,.01),o,BROWN);
     for(const [c,d,sd] of [[y+.28,y+.75,1],[y+.82,y+2.05,2],[y+2.12,y+2.74,3]])poly(q(a,b,c,d,.018,.018),o,0xffffff,GLASS,[[0,0],[1,0],[1,1],[0,1]],k*9+f*5+sd+i)}
   }
   // Balcony over the bay: slab and railing
   poly([P(k,G-.02),P(k+1,G-.02),east.to(7.5,G-.02,0)],[0,-1,0],0x9b8562,PLASTER);poly([P(k,T,.03),P(k+1,T,.03),east.to(7.5,T,0)],[0,1,0],0xa39a8c);
   const g=(s,y)=>mix(s,y,-.02);poly([g(0,T+.95),g(1,T+.95),g(1,T+1.02),g(0,T+1.02)],o,0x3a2f2a);poly([g(0,T+.95),g(1,T+.95),g(1,T+1.02),g(0,T+1.02)],o.map(v=>-v),0x3a2f2a);
   for(let s=0;s<1;s+=.3/len){const c=g(s,T);box(c[0]-.02,c[0]+.02,T,T+1,c[2]-.02,c[2]+.02,0x3a2f2a)}
  }
  // Glazed drum and the round canopy
  const ring=(r,n,y)=>Array.from({length:n+1},(_,i)=>{const g=i/n*Math.PI;return east.to(7.5-Math.cos(g)*r,y,Math.sin(g)*r*.62)}),n=10,lo=ring(3.3,n,T),hi=ring(2.7,n,T+3.1),c0=ring(4.7,18,T+3.1),c1=ring(4.7,18,T+4.2);
  for(let i=0;i<n;i++){const o=[Math.min(-.01,(lo[i][0]+lo[i+1][0])/2-x0),0,(lo[i][2]+lo[i+1][2])/2-116.5];poly([lo[i],lo[i+1],hi[i+1],hi[i]],o,0xffffff,GLASS,[[0,0],[1,0],[1,1],[0,1]],i*5);
   const e=lo[i],h=hi[i],w=.13;poly([[e[0]-.06,e[1],e[2]-w],[e[0]-.06,e[1],e[2]+w],[h[0]-.06,h[1],h[2]+w],[h[0]-.06,h[1],h[2]-w]],[-1,0,0],OCHRE,PLASTER)}
  for(let i=0;i<18;i++){const o=[Math.min(-.01,(c0[i][0]+c0[i+1][0])/2-x0),0,(c0[i][2]+c0[i+1][2])/2-116.5];poly([c0[i],c0[i+1],c1[i+1],c1[i]],o,0x65483b,SHEET,[[i,0],[i+1,0],[i+1,1],[i,1]]);
   poly([c0[i],c0[i+1],east.to(7.5,T+3.1,0)],[0,-1,0],0xa88c5c,PLASTER);poly([c1[i],c1[i+1],east.to(7.5,T+4.9,-.2)],[-.1,1,0],0x5d463c,SHEET)}
  for(const i of [2,5,7,11,13,16]){const p=c0[i];box(p[0]+.25,p[0]+.31,T,T+3.1,p[2]-.03,p[2]+.03,0x4a3a33)}
  // Entrance: two posts, glazed doors, steps, a blank sign board
  for(const t of [4.7,9.6])east.block(t,t+.7,0,G,1.2,1.9,CREAM,PLASTER);
  east.plate(5.2,9.8,.6,3.7,.06,BROWN);for(let k=0;k<4;k++)east.glass(5.3+k*1.12,6.32+k*1.12,.7,3.6,.08,k*3+200);
  for(let i=0;i<4;i++)east.block(5,10,i*.15,i*.15+.15,0,2.6-i*.35,0x96604a);
  east.block(5.7,9.3,G+FH-.5,G+FH+.35,2.7,2.85,0x4a3029);
  const E=.3,cz=(z0+z1)/2,rx=(x0+x1)/2,a=[rx,TOP+2.2,z0+5.5],b=[rx,TOP+2.2,z1-5.5],c=(x,z)=>[x,TOP+.1,z];
  poly([c(x0-E,z0-E),c(x0-E,z1+E),b,a],[-1,1,0],0x6d5a52,SHEET);poly([c(x1+E,z0-E),c(x1+E,z1+E),b,a],[1,1,0],0x6d5a52,SHEET);poly([c(x0-E,z0-E),c(x1+E,z0-E),a],[0,1,-1],0x6d5a52,SHEET);poly([c(x0-E,z1+E),c(x1+E,z1+E),b],[0,1,1],0x6d5a52,SHEET);
  // Forged fence between brown brick posts
  const X=-39.4,posts=[108.4,112.6,118.9,124.6];for(const z of posts)box(X-.25,X+.25,0,2.2,z-.25,z+.25,0x5b463d,BRICK);
  for(let i=0;i<3;i++){const [p,q]=[posts[i]+.25,posts[i+1]-.25];if(i!==1)box(X-.15,X+.15,0,.6,p,q,0x5b463d,BRICK);for(const y of [.7,1.75])box(X-.02,X+.02,y,y+.05,p,q,0x4a372e);for(let z=p+.1;z<q;z+=.18)box(X-.012,X+.012,.1,1.95,z,z+.03,0x4a372e)}
 }
 // Car park with a barrier
 const ground=(x0,x1,z0,z1,hex,layer)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,z1-z0).rotateX(-Math.PI/2),groundLayer(new THREE.MeshStandardMaterial({color:hex,roughness:.96}),layer));m.position.set((x0+x1)/2,-.02,(z0+z1)/2);m.receiveShadow=true;m.name='yards of Toktonalieva 103–107';group.add(m);return m};
 const yards=[ground(-40.4,-20,73.6,91.4,0x9b978d,1),ground(-43.2,-19.5,91.6,107.2,0x5d5b57,3),ground(-40.4,-20.6,107.4,125.4,0x98897a,1)];
 for(let x=-38;x<=-22;x+=2.7)for(const [a,b] of [[92,97],[101.8,106.8]])poly([[x-.06,.02,a],[x+.06,.02,a],[x+.06,.02,b],[x-.06,.02,b]],[0,1,0],0xc8c4ba);
 box(-40.7,-40.3,0,1.1,96.2,96.6,0xb9bdc0);for(let i=0;i<5;i++)box(-40.55,-40.45,.95,1.05,96.6+i*.95,97.55+i*.95,i%2?0xa8383c:0xe0dfdb);
 const m=mesh('Toktonalieva 103 and 107');group.add(m);return [m,...yards];
}

// ── The new 105 behind 107 (owner, 2026-12-31): four storeys in the manner of a business centre the owner showed — a brick arcade with green
// awnings, a white grid of tall windows above, a glazed slit with a diagonal net over the entrance, a loggia column, an open white frame
// round the roof garden. Its outline is the map of 2GIS, sizes and sides are invented; no lettering.
export function createOffice(group,{light=false}={}){
 const {poly,box,face,mesh}=builder(),[x0,x1,z0,z1]=[-17,-2,77.5,92.5],S=15,G=4.6,FH=3.5,T=G+3*FH,WHITE=0xe2ddd2,SHADE=0xcfc9bd,BRICKW=0x8a4532,DEEP=0x6d3527,DARK=0x24282a,GREEN=0x1d5c47,BAND=0x59677a;
 const F={south:face(S,(t,y,d)=>[x0+t,y,z0-d],[0,0,-1]),north:face(S,(t,y,d)=>[x1-t,y,z1+d],[0,0,1]),east:face(S,(t,y,d)=>[x0-d,y,z0+t],[-1,0,0]),west:face(S,(t,y,d)=>[x1+d,y,z0+t],[1,0,0])};
 const N=light?8:14;
 // A bay of the arcade [a, b]: brick with an arched opening, dark glazing behind it, an awning in the arch.
 const arch=(f,a,b,seed)=>{
  const c=(a+b)/2,r=(b-a)/2-.42,spring=2.35,top=G-.55,P=i=>{const g=Math.PI*i/N;return [c-Math.cos(g)*r,spring+Math.sin(g)*Math.min(r,1.45)]},D=-.45;
  f.plate(a,c-r,.35,top,0,BRICKW,BRICK);f.plate(c+r,b,.35,top,0,BRICKW,BRICK);
  for(let i=0;i<N;i++){const [t0,y0]=P(i),[t1,y1]=P(i+1);
   poly([f.to(t0,y0,0),f.to(t1,y1,0),f.to(t1,top,0),f.to(t0,top,0)],f.n,BRICKW,BRICK,[[t0,y0],[t1,y1],[t1,top],[t0,top]]);
   const rim=(t,y,k)=>[c+(t-c)*k,spring+(y-spring)*k],[u0,v0]=rim(t0,y0,1.13),[u1,v1]=rim(t1,y1,1.13);poly([f.to(t0,y0,.05),f.to(t1,y1,.05),f.to(u1,v1,.05),f.to(u0,v0,.05)],f.n,DEEP,BRICK);
   const mid=[f.to(c,spring,0),f.to((t0+t1)/2,(y0+y1)/2,0)],inwards=mid[0].map((v,j)=>v-mid[1][j]);poly([f.to(t0,y0,.05),f.to(t1,y1,.05),f.to(t1,y1,D),f.to(t0,y0,D)],inwards,DEEP,BRICK);
   const q=(t,k)=>f.to(t,spring-.12,.06+k*.95),s0=Math.sin(Math.PI*i/N),s1=Math.sin(Math.PI*(i+1)/N),out=f.n.map((v,j)=>j===1?.9:v);for(const e of [1,-1])poly([f.to(t0,y0,.06),f.to(t1,y1,.06),q(t1,s1),q(t0,s0)],out.map(v=>v*e),i%2?GREEN:0x236a53,PLASTER)}
  for(const [t,k] of [[c-r,1],[c+r,-1]]){const n=f.to(k,0,0).map((v,j)=>v-f.to(0,0,0)[j]);poly([f.to(t,.35,.0),f.to(t,.35,D),f.to(t,spring,D),f.to(t,spring,0)],n,DEEP,BRICK)}
  f.plate(c-r,c+r,.35,top,D,DARK);const n=3,w=2*r/n;for(let i=0;i<n;i++){f.glass(c-r+i*w+.04,c-r+(i+1)*w-.04,.55,2.2,D+.04,seed+i);f.glass(c-r+i*w+.04,c-r+(i+1)*w-.04,2.3,3.5,D+.04,seed+i+9)}
 };
 // The white grid over [a, b]: n tall windows; two storeys under one order, the third on its own.
 const grid=(f,a,b,n,seed)=>{
  const w=(b-a)/n,D=-.38;f.plate(a,b,G,T,D,DARK);
  for(let i=0;i<=n;i++){const p=i===0||i===n?.3:i%2?.17:.24,t=a+i*w;f.block(Math.max(a,t-p),Math.min(b,t+p),G,T,D,i%2?.02:.1,i%2?SHADE:WHITE,PLASTER)}
  for(let i=0;i<n;i++)for(let k=0;k<3;k++){const y=G+k*FH;f.glass(a+i*w+.2,a+(i+1)*w-.2,y+(k===1?.35:.45),y+FH-(k?.45:.3),D+.05,seed+i*7+k*31);if(k===0)f.plate(a+i*w+.17,a+(i+1)*w-.17,y+FH-.3,y+FH+.35,D+.08,BAND)}
 };
 const belts=(f,a,b)=>{f.block(a,b,G-.55,G-.2,-.1,.12,DEEP,BRICK);f.block(a,b,G-.2,G+.35,-.4,.2,WHITE,PLASTER);f.block(a,b,G+2*FH-.28,G+2*FH+.28,-.4,.16,WHITE,PLASTER);f.block(a,b,T-.35,T+.3,-.4,.28,WHITE,PLASTER)};
 for(const [name,f] of Object.entries(F)){
  const sd=name.length*13+name.charCodeAt(0);f.plate(0,S,0,.35,.04,0x5f5a55);
  if(name==='south'||name==='north'){   // two wings and the slit between them
   const A=6.1,B=S-A;for(const [a,b] of [[0,A],[B,S]]){for(let i=0;i<2;i++)arch(f,a+(b-a)*i/2,a+(b-a)*(i+1)/2,sd+i*5+a);grid(f,a,b,4,sd+a);belts(f,a,b)}
   const D=-1.1,W=B-A;f.plate(A,B,0,T+.3,D,0x39434a);for(const [t,k] of [[A,1],[B,-1]]){const n=f.to(k,0,0).map((v,j)=>v-f.to(0,0,0)[j]);poly([f.to(t,0,D),f.to(t,0,0),f.to(t,G,0),f.to(t,G,D)],n,BRICKW,BRICK);poly([f.to(t,G,D),f.to(t,G,.02),f.to(t,T+.3,.02),f.to(t,T+.3,D)],n,WHITE,PLASTER)}
   const cw=W/2,rows=7,ch=(T-G+.9)/rows;for(let j=0;j<rows;j++)for(let i=0;i<2;i++){const a=A+i*cw,y=G-.7+j*ch;f.glass(a+.02,a+cw-.02,y+.02,y+ch-.02,D+.05,sd+j*3+i);
    for(const [p,q] of [[a,a+cw],[a+cw,a]]){const e=.045;poly([f.to(p,y-e,D+.12),f.to(q,y+ch-e,D+.12),f.to(q,y+ch+e,D+.12),f.to(p,y+e,D+.12)],f.n,WHITE)}}
   f.block(A-.5,B+.5,3.25,3.6,D,1.5,0x3a3d3f);for(let i=0;i<4;i++)f.glass(A+.15+i*(W-.3)/4+.03,A+.15+(i+1)*(W-.3)/4-.03,.1,3.1,D+.05,sd+60+i);
  }else{
   for(let i=0;i<5;i++)arch(f,i*3,i*3+3,sd+i*5);
   grid(f,0,6,4,sd);grid(f,9,S,4,sd+50);
   const D=-1.4;f.plate(6,9,G,T,D,0x4a4f52);   // loggias in the middle bay
   for(const [t,k] of [[6,1],[9,-1]]){const n=f.to(k,0,0).map((v,j)=>v-f.to(0,0,0)[j]);poly([f.to(t,G,D),f.to(t,G,.02),f.to(t,T,.02),f.to(t,T,D)],n,WHITE,PLASTER)}
   for(let k=0;k<3;k++){const y=G+k*FH;f.block(6,9,y-.1,y+.16,D,.06,WHITE,PLASTER);f.glass(6.3,7.4,y+.2,y+2.8,D+.05,sd+k*9);f.glass(7.6,8.7,y+.2,y+2.8,D+.05,sd+k*9+4);f.block(6.05,8.95,y+1.12,y+1.18,-.02,.03,0x33383a);for(let t=6.15;t<8.9;t+=.18)f.plate(t,t+.03,y+.16,y+1.12,0,0x33383a)}
   belts(f,0,S);
  }
  // The open frame round the roof garden: posts, a beam, a glass rail between them.
  const top=T+2.75,skip=(name==='south'||name==='north')?t=>t>6.1&&t<8.9:()=>false;
  for(let i=0;i<=6;i++){const t=.2+i*(S-.4)/6;if(!skip(t))f.block(t-.2,t+.2,T+.3,top,-.42,.02,WHITE,PLASTER)}
  for(const [a,b] of name==='south'||name==='north'?[[0,6.1],[8.9,S]]:[[0,S]]){f.block(a,b,top,top+.42,-.42,.06,WHITE,PLASTER);f.glass(a+.3,b-.3,T+.35,T+1.25,-.2,sd+3)}
 }
 poly([[x0,T+.1,z0],[x1,T+.1,z0],[x1,T+.1,z1],[x0,T+.1,z1]],[0,1,0],0xa39c90);
 const m={x:(x0+x1)/2,z:(z0+z1)/2};box(m.x-3.2,m.x+3.2,T+.1,T+3,m.z-3.4,m.z+3.4,0xd6d1c7,PLASTER);box(m.x-3.5,m.x+3.5,T+3,T+3.2,m.z-3.7,m.z+3.7,WHITE);
 for(const s of [-1,1])for(let i=0;i<2;i++){poly([[m.x+s*3.23,T+.4,m.z-2.6+i*2.8],[m.x+s*3.23,T+.4,m.z-.3+i*2.8],[m.x+s*3.23,T+2.5,m.z-.3+i*2.8],[m.x+s*3.23,T+2.5,m.z-2.6+i*2.8]],[s,0,0],0xffffff,GLASS,[[0,0],[1,0],[1,1],[0,1]],i*7+s)}
 for(const [a,b] of [[-1.2,.6],[1,-1.4]])box(m.x+a-.7,m.x+a+.7,T+3.2,T+4.1,m.z+b-.5,m.z+b+.5,0xb4b7b8);
 const house=mesh('Toktonalieva 105');group.add(house);
 // Greenery on the roof and by the arcade
 const spots=[];let q=917;const r=()=>{q=(1664525*q+1013904223)>>>0;return q/4294967296};
 for(let i=0;i<40;i++){const t=.9+r()*(S-1.8),e=i%4,d=1+r()*.6;spots.push([e===0?x0+d:e===1?x1-d:x0+t,T+.5,e===2?z0+d:e===3?z1-d:z0+t,.45+r()*.55])}
 for(let i=0;i<26;i++){const t=r()*S,e=i%3;if(e===2&&t>5&&t<10)continue;spots.push([e===0?x0-1.1:e===1?x1+1.1:x0+t,.3,e===2?z0-1.2:z0+t,.35+r()*.25])}
 const green=new THREE.InstancedMesh(createShrubGeometry(),shrubMaterial({cover:.5}),spots.length),d=new THREE.Object3D(),c=new THREE.Color();
 spots.forEach(([x,y,z,k],i)=>{d.position.set(x,y+k*.4,z);d.scale.set(k*1.2,k,k*1.2);d.rotation.y=r()*6.28;d.updateMatrix();green.setMatrixAt(i,d.matrix);green.setColorAt(i,c.set([0x5d7a44,0x6c8a4c,0x4f6f3c][i%3]))});green.castShadow=true;group.add(green);
 const yard=new THREE.Mesh(new THREE.PlaneGeometry(20,20.8).rotateX(-Math.PI/2),groundLayer(new THREE.MeshStandardMaterial({color:0xa7a197,roughness:.96}),1));yard.position.set(-9.4,-.02,85);yard.receiveShadow=true;yard.name='yard of Toktonalieva 105';group.add(yard);
 return [house,green,yard];
}
