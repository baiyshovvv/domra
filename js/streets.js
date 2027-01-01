// Streets of the district (centre lines — OSM): carriageways, pavements, rounded corners at the crossings, kerbs, lane lines, stop lines and zebras.
// Widths, corner radii, kerbs and crossings are typical, not measured.
import * as THREE from 'three';
import {createNear} from './near.js';

export const WIDTH={primary:18,secondary:14,tertiary:10,residential:7,living_street:5,service:4,footway:2,path:1.5,pedestrian:4,cycleway:2};
export const PATHS=new Set(['footway','path','pedestrian','cycleway']);
const BIG=t=>t==='primary'||t==='secondary',STREET=t=>BIG(t)||t==='tertiary'||t==='residential';
export const pavement=t=>BIG(t)?3:1.5;
const KERB_FAR=330,KERB_HIGH=150,ZEBRA_FAR=420;

/** roads: OSM ways {p,t}; skip(x,z) — the plot; noKerb(x,z) — exits of the plot. → {shoulder,carriage,paths,marks,amber,kerb}: {position,normal};
 *  marks and amber (yellow) also have `across`: from the middle of the line to the vertex, for lineMaterial. */
export function streetSurfaces(roads,skip,noKerb){
 const buf=()=>({position:[],normal:[]}),shoulder=buf(),carriage=buf(),paths=buf(),marks={...buf(),across:[]},amber={...buf(),across:[]},kerb=buf();
 const tri=(t,a,b,c,y)=>{const up=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<0;for(const q of up?[a,b,c]:[a,c,b]){t.position.push(q[0],y,q[1]);t.normal.push(0,1,0)}};
 const strip=(t,a,b,w,y)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);if(l<.05)return;const ox=-dz/l*w/2,oz=dx/l*w/2;
  const q=[[a[0]-ox,a[1]-oz],[a[0]+ox,a[1]+oz],[b[0]+ox,b[1]+oz],[b[0]-ox,b[1]-oz]];tri(t,q[0],q[1],q[2],y);tri(t,q[0],q[2],q[3],y);
  if(t.across)for(let i=t.across.length/2;i<t.position.length/3;i++){const [x,,z]=t.position.slice(i*3,i*3+3),s=Math.sign((x-a[0])*ox+(z-a[1])*oz);t.across.push(ox*s,oz*s)}};
 const disc=(t,c,r,y)=>{for(let i=0;i<16;i++){const a=i/8*Math.PI,b=(i+1)/8*Math.PI;tri(t,c,[c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r],[c[0]+Math.cos(b)*r,c[1]+Math.sin(b)*r],y)}};
 // Kerb stone between a and b; n points to the road. Near the complex it is a real stone, 11 cm high.
 const stone=(a,b,n)=>{
  const m=[(a[0]+b[0])/2,(a[1]+b[1])/2],d=Math.hypot(...m);if(d>KERB_FAR||skip(...m)||noKerb(...m))return;
  const A=[a[0]-n[0]*.18,a[1]-n[1]*.18],B=[b[0]-n[0]*.18,b[1]-n[1]*.18],h=d<KERB_HIGH?.09:-.004;
  tri(kerb,a,b,B,h);tri(kerb,a,B,A,h);
  if(h>0)for(const [p,q,k] of [[a,b,1],[A,B,-1]])for(const v of [[p,-.03],[q,-.03],[q,h],[p,-.03],[q,h],[p,h]]){kerb.position.push(v[0][0],v[1],v[0][1]);kerb.normal.push(n[0]*k,0,n[1]*k)}
 };

 // Where every way passes a crossing: arms going out of the shared points.
 const drive=roads.filter(r=>!PATHS.has(r.t.highway)),degree=new Map();
 for(const {p} of drive)p.forEach((q,i)=>{const k=q.join();degree.set(k,(degree.get(k)||0)+(i>0)+(i<p.length-1))});
 // Streets on the map often bend right at a crossing: the last 16 m are drawn straight, or kerbs and corners would not meet.
 const straight=line=>{
  let p=line;
  for(let i=0;i<p.length;i++)if(degree.get(p[i].join())>2)for(const d of [1,-1]){
   let j=i+d,len=0;while(p[j]){len+=Math.hypot(p[j][0]-p[j-d][0],p[j][1]-p[j-d][1]);if(len>16||!p[j+d]||degree.get(p[j].join())!==2)break;j+=d}
   if(!p[j]||j===i+d)continue;
   const a=p[j-d],b=p[j],l=Math.hypot(b[0]-a[0],b[1]-a[1]),t=len>16?1-(len-16)/l:1,mid=t<.98?[[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]]:[];
   if(d>0)p=[...p.slice(0,i+1),...mid,...p.slice(j)];else{p=[...p.slice(0,j+1),...mid,...p.slice(i)];i=j+1+mid.length}
  }
  return p};
 const ways=drive.map(r=>{const p=straight(r.p),at=[0];for(let i=1;i<p.length;i++)at.push(at[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));
  return {p,at,type:r.t.highway,w:(WIDTH[r.t.highway]??3)/2,cuts:[],sides:[[],[]]}});   // sides[0] — left of the direction of the way (−dz, dx), [1] — right
 const nodes=new Map();
 for(const way of ways)way.p.forEach((p,i)=>{const k=p.join();if(!nodes.has(k))nodes.set(k,{p,arms:[]});
  for(const d of [-1,1]){const q=way.p[i+d];if(!q||skip((p[0]+q[0])/2,(p[1]+q[1])/2))continue;const l=Math.hypot(q[0]-p[0],q[1]-p[1]);
   if(l>.05)nodes.get(k).arms.push({way,i,d,u:[(q[0]-p[0])/l,(q[1]-p[1])/l]})}});
 const zebras=[];
 for(const {p,arms} of nodes.values()){
  if(arms.length===2&&arms[0].u[0]*arms[1].u[0]+arms[0].u[1]*arms[1].u[1]>-.8)for(const {way,i} of arms)way.cuts.push([way.at[i]-way.w-1,way.at[i]+way.w+1]);   // no dashes in a sharp bend
  if(arms.length<3)continue;
  arms.sort((a,b)=>Math.atan2(a.u[1],a.u[0])-Math.atan2(b.u[1],b.u[0]));
  const main=arms.reduce((m,a)=>a.way.w>m.way.w?a:m);
  disc(carriage,p,main.way.w,-.017);disc(shoulder,p,main.way.w+pavement(main.way.type),-.027);
  for(const a of arms)a.reach=[0,0];   // how far from the crossing its left and right edges begin
  arms.forEach((A,i)=>{
   const B=arms[(i+1)%arms.length],n1=[-A.u[1],A.u[0]],n2=[B.u[1],-B.u[0]],cross=n1[0]*n2[1]-n1[1]*n2[0];
   let turn=Math.atan2(A.u[0]*B.u[1]-A.u[1]*B.u[0],A.u[0]*B.u[0]+A.u[1]*B.u[1]);if(turn<=0)turn+=Math.PI*2;
   if(turn>2.9||turn<.35||Math.abs(cross)<.2)return;
   const meet=(x,y)=>[(x*n2[1]-y*n1[1])/cross,(n1[0]*y-n2[0]*x)/cross];   // the point x away from A and y away from B
   const corner=(w1,w2,r,t,y,k)=>{
    const K=meet(w1,w2),C=meet(w1+r,w2+r),from=Math.atan2(-n1[1],-n1[0]);let sweep=Math.atan2(-n2[1],-n2[0])-from;sweep=Math.atan2(Math.sin(sweep),Math.cos(sweep));
    const O=q=>[p[0]+q[0],p[1]+q[1]],N=7;let last=null;
    for(let j=0;j<=N;j++){const g=from+sweep*j/N,q=O([C[0]+Math.cos(g)*r,C[1]+Math.sin(g)*r]);
     if(last){tri(t,O(K),last,q,y);if(k){const h=from+sweep*(j-.5)/N;stone(last,q,[-Math.cos(h),-Math.sin(h)].map(v=>-v))}}last=q}
    tri(t,p,O(K),O([A.u[0]*Math.max(0,K[0]*A.u[0]+K[1]*A.u[1]),A.u[1]*Math.max(0,K[0]*A.u[0]+K[1]*A.u[1])]),y);tri(t,p,O(K),O([B.u[0]*Math.max(0,K[0]*B.u[0]+K[1]*B.u[1]),B.u[1]*Math.max(0,K[0]*B.u[0]+K[1]*B.u[1])]),y);
    return C};
   const s1=pavement(A.way.type),s2=pavement(B.way.type),R=BIG(A.way.type)||BIG(B.way.type)?6.5:A.way.type==='service'||B.way.type==='service'?2.5:4;
   const C=corner(A.way.w,B.way.w,R,carriage,-.017,true);corner(A.way.w+s1,B.way.w+s2,Math.max(.6,R-Math.max(s1,s2)),shoulder,-.027,false);
   A.reach[0]=Math.max(A.reach[0],C[0]*A.u[0]+C[1]*A.u[1]);B.reach[1]=Math.max(B.reach[1],C[0]*B.u[0]+C[1]*B.u[1]);
  });
  const streets=arms.filter(a=>STREET(a.way.type)),near=Math.hypot(...p)<ZEBRA_FAR&&streets.length>2&&streets.some(a=>BIG(a.way.type));
  for(const a of arms){
   const {way,i,d}=a,c=way.at[i],side=d>0?[0,1]:[1,0];
   side.forEach((s,e)=>way.sides[s].push(d>0?[c,c+a.reach[e]]:[c-a.reach[e],c]));
   let far=Math.max(...a.reach,STREET(way.type)&&streets.length>2?main.way.w:0);
   if(near&&STREET(way.type)){zebras.push([way,c+d*(far+1),d]);far+=7.6}
   if(streets.length>2||way.type==='service')way.cuts.push(d>0?[c,c+far]:[c-far,c]);
  }
 }

 const open=(a,b,cuts)=>{let l=[[a,b]];for(const [x,y] of cuts)l=l.flatMap(([p,q])=>y<=p||x>=q?[[p,q]]:[[p,x],[y,q]].filter(([m,n])=>n-m>.05));return l};
 const frame=(way,s)=>{let i=1;while(i<way.p.length-1&&way.at[i]<s)i++;const a=way.p[i-1],b=way.p[i],l=way.at[i]-way.at[i-1]||1,u=[(b[0]-a[0])/l,(b[1]-a[1])/l],t=s-way.at[i-1];
  return (o,e=0)=>[a[0]+u[0]*(t+e)-u[1]*o,a[1]+u[1]*(t+e)+u[0]*o]};
 for(const way of ways){
  const {p,at,type,w}=way,s=pavement(type);
  for(let i=1;i<p.length;i++){
   const a=p[i-1],b=p[i],L=at[i]-at[i-1],mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(L<.05||skip(...mid))continue;
   strip(shoulder,a,b,2*(w+s),-.027);strip(carriage,a,b,2*w,-.017);
   if(i<p.length-1){disc(shoulder,b,w+s,-.027);disc(carriage,b,w,-.017)}
   const u=[(b[0]-a[0])/L,(b[1]-a[1])/L],pt=(c,o)=>[a[0]+u[0]*(c-at[i-1])-u[1]*o,a[1]+u[1]*(c-at[i-1])+u[0]*o];
   if(Math.hypot(...mid)<KERB_FAR+L/2)for(const [side,o] of [[0,1],[1,-1]])for(const [x,y] of open(at[i-1],at[i],way.sides[side])){
    const n=Math.max(1,Math.ceil((y-x)/6));for(let k=0;k<n;k++)stone(pt(x+(y-x)*k/n,o*w),pt(x+(y-x)*(k+1)/n,o*w),[u[1]*o,-u[0]*o])}
   if(!STREET(type)||type==='tertiary'&&L<4)continue;
   const spans=open(at[i-1],at[i],way.cuts),line=(o,t)=>{for(const [x,y] of spans)strip(marks,pt(x,o),pt(y,o),t,-.008)};
   const dash=o=>{for(const [x,y] of spans)for(let c=Math.ceil(x/8)*8;c+3<=y;c+=8)strip(marks,pt(c,o),pt(c+3,o),.14,-.008)};
   if(BIG(type)){for(const o of [-.15,.15])line(o,.12);for(const e of [-1,1]){dash(e*w/2);line(e*(w-.45),.12)}}else dash(0);
  }
 }
 for(const [way,c,d] of zebras){
  const e=c+d*(way.type==='residential'?3:4);if(Math.min(c,e)<0||Math.max(c,e)>way.at.at(-1))continue;
  const at=frame(way,(c+e)/2);if(skip(...at(0)))continue;
  const h=Math.abs(e-c)/2;for(let o=-way.w+.5;o<=way.w-.5;o+=1)strip(marks,at(o,-h),at(o,h),.5,-.007);
  // At the corner of the complex the zebras are white and yellow (scale model).
  if(Math.hypot(...at(0))<105)for(let o=-way.w+1;o<=way.w-1;o+=1)strip(amber,at(o,-h),at(o,h),.5,-.007);
  // Stop line for those who come to the crossing (right-hand traffic).
  const g=h+1.3,q=d>0?1:-1;strip(marks,at(0,d*g),at(-q*-1*(way.w-.5)*-1*-1,d*g),.32,-.007);
 }
 // Footways end at the pavement: they do not run across a carriageway.
 const seg=ways.flatMap(({p,w,type})=>p.slice(1).map((b,i)=>[p[i],b,w+pavement(type)-.3])).filter(([a,b])=>Math.hypot(...a)<700||Math.hypot(...b)<700);
 const segAt=createNear(seg,([a,b,w],x,z)=>Math.hypot(Math.max(Math.min(a[0],b[0])-x,0,x-Math.max(a[0],b[0])),Math.max(Math.min(a[1],b[1])-z,0,z-Math.max(a[1],b[1])))-w,0);
 const onRoad=(x,z)=>segAt(x,z).some(([a,b,w])=>{if(x<Math.min(a[0],b[0])-w||x>Math.max(a[0],b[0])+w||z<Math.min(a[1],b[1])-w||z>Math.max(a[1],b[1])+w)return false;
  const dx=b[0]-a[0],dz=b[1]-a[1],t=THREE.MathUtils.clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)<w+.2});
 for(const r of roads){
  const type=r.t.highway;if(!PATHS.has(type))continue;
  for(let i=1;i<r.p.length;i++){
   const a=r.p[i-1],b=r.p[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.1||skip((a[0]+b[0])/2,(a[1]+b[1])/2))continue;
   const n=Math.ceil(L),pt=k=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n];let from=0;
   for(let k=0;k<=n;k++)if(k===n||onRoad(...pt(k+.5))){if(k>from)strip(paths,pt(from),pt(k),WIDTH[type],-.012);from=k+1}
  }
 }
 return {shoulder,carriage,paths,marks,amber,kerb};
}

/** Lines on the road far away are thinner than a pixel, and their edges ran like ants when the camera moved (owner, 2026-12-31):
 *  a line is drawn at least 1.2 pixels wide and as much paler, so the same amount of paint is seen. */
export function lineMaterial(material){
 const size={value:new THREE.Vector2(1,1)};Object.assign(material,{transparent:true,depthWrite:false});
 const before=material.onBeforeCompile,key=material.customProgramCacheKey()+'|line';material.customProgramCacheKey=()=>key;
 material.onBeforeCompile=(sh,r)=>{before.call(material,sh,r);sh.uniforms.uSize=size;
  sh.vertexShader='attribute vec2 across;uniform vec2 uSize;varying float vPale;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vec3 aim=vec3(across.x,0.,across.y);vec4 c0=projectionMatrix*modelViewMatrix*vec4(position-aim,1.),c1=projectionMatrix*modelViewMatrix*vec4(position,1.);
 float wide=length((c1.xy/max(c1.w,.1)-c0.xy/max(c0.w,.1))*uSize),grow=max(1.,1.2/max(wide,.02));transformed+=aim*(grow-1.);vPale=1./grow;`);
  sh.fragmentShader='varying float vPale;\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.a*=vPale;')};
 const buffer=new THREE.Vector2();
 return {material,watch(mesh){mesh.onBeforeRender=r=>{r.getDrawingBufferSize(buffer);size.value.copy(buffer)}}};
}
