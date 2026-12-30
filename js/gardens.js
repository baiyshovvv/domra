// What grows and lies between the houses round the complex: gardens behind the fences (bushes, vegetable beds, fruit trees, paths, vine arbours),
// wild bushes and tufts of grass on the empty lots, soft shade on the ground at walls and trunks. Invented in the manner of the district, not mapped.
import * as THREE from 'three';
import {createShrubGeometry,shrubMaterial} from './shrub-geometry.js';
import {groundLayer} from './detail-noise.js';
import {onSeason,snowOn} from './season.js';

/** plots — yards of js/city-buildings.js; houses — outlines; trees — the common list (fruit trees join it);
 *  taken(x,z,m) — a street, a house or the plot of the complex nearer than m;
 *  ground — the colour of the lawns, it follows the time of day. → {meshes}. */
export function createGardens(group,{plots,houses,trees,taken,light,ground}){
 let s=2027;const r=()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296},pick=a=>a[Math.floor(r()*a.length)];
 const meshes=[],add=(m,name)=>{m.name=name;m.userData.soft=true;group.add(m);meshes.push(m);return m};
 const REACH=light?100:170,GREEN=[0x55703f,0x647f48,0x4c6639,0x76894c,0x5d7a4d,0x6b7d42],bushes=[],P=[],N=[],C=[];
 const quad=(q,n,hex)=>{const c=new THREE.Color(hex);for(const i of [0,1,2,0,2,3]){P.push(...q[i]);N.push(...n);C.push(c.r,c.g,c.b)}};
 const box=(at,u0,u1,y0,y1,v0,v1,hex)=>{const p=(u,y,v)=>{const w=at(u,v);return [w[0],y,w[1]]},o=at(0,0),x=at(1,0),z=at(0,1),U=[x[0]-o[0],0,x[1]-o[1]],V=[z[0]-o[0],0,z[1]-o[1]],m=n=>n.map(t=>-t);
  quad([p(u0,y1,v0),p(u1,y1,v0),p(u1,y1,v1),p(u0,y1,v1)],[0,1,0],hex);quad([p(u0,y0,v0),p(u1,y0,v0),p(u1,y1,v0),p(u0,y1,v0)],m(V),hex);quad([p(u0,y0,v1),p(u1,y0,v1),p(u1,y1,v1),p(u0,y1,v1)],V,hex);
  quad([p(u0,y0,v0),p(u0,y0,v1),p(u0,y1,v1),p(u0,y1,v0)],m(U),hex);quad([p(u1,y0,v0),p(u1,y0,v1),p(u1,y1,v1),p(u1,y1,v0)],U,hex)};
 for(const {ux,vx,u0,u1,v0,v1} of plots){
  const at=(u,v)=>[u*ux[0]+v*vx[0],u*ux[1]+v*vx[1]],W=u1-u0,D=v1-v0;if(Math.hypot(...at((u0+u1)/2,(v0+v1)/2))>REACH)continue;
  const lush=.2+.6*r(),gate=u0+W/2;
  // Bushes along the fence, a gap at the gate
  for(const [L,p] of [[W,t=>[u0+t,v0+.75]],[W,t=>[u0+t,v1-.75]],[D,t=>[u0+.75,v0+t]],[D,t=>[u1-.75,v0+t]]])for(let t=1.2+r();t<L-1;t+=1.3+r()*1.8){
   const [u,v]=p(t);if(r()>lush||Math.abs(u-gate)<1.8&&v<v0+1)continue;const [x,z]=at(u,v);if(!taken(x,z,.7))bushes.push([x,z,.4+r()*.55,pick(GREEN),0])}
  // Path from the gate to the wall
  let e=v0+.3;while(e<v1-1&&!taken(...at(gate,e+.4),.05))e+=.4;
  if(e-v0>1&&e<v1-1)box(at,gate-.6,gate+.6,-.05,-.005,v0,e,pick([0xa8a196,0x9d968c,0xb3aa9a]));
  // One free corner: rows of vegetables or a vine arbour; fruit trees
  for(const [cu,cv] of [[u0+2.6,v1-2.4],[u1-2.6,v1-2.4],[u0+2.6,v0+2.6],[u1-2.6,v0+2.6]].sort(()=>r()-.5)){
   if([[-1.9,-1.5],[1.9,-1.5],[-1.9,1.5],[1.9,1.5],[0,0]].some(([a,b])=>taken(...at(cu+a,cv+b),.3)))continue;
   if(r()<.6)for(let k=0;k<3;k++){const v=cv-1.2+k*1.2;box(at,cu-1.8,cu+1.8,-.05,.06,v-.35,v+.35,0x5b4a3a);for(let u=cu-1.5;u<cu+1.7;u+=.62)if(r()<.85)bushes.push([...at(u,v),.2+r()*.1,pick([0x6f8f45,0x5f8240,0x86964c]),.02])}
   else{for(const [a,b] of [[-1.7,-1.3],[1.6,-1.3],[-1.7,1.2],[1.6,1.2]])box(at,cu+a,cu+a+.08,0,2.3,cv+b,cv+b+.08,0x6f7a80);for(let a=-1.4;a<1.6;a+=.95)for(let b=-1;b<1.2;b+=1)bushes.push([...at(cu+a,cv+b),.62,pick(GREEN),2.05])}
   break;
  }
  for(let k=0,n=0;k<8&&n<2;k++){const [x,z]=at(u0+1.5+r()*(W-3),v0+1.5+r()*(D-3));if(taken(x,z,1.4)||trees.some(t=>Math.hypot(t.x-x,t.z-z)<3))continue;trees.push({x,z,kind:'deciduous',height:3.4+r()*1.8,spread:1.25});n++}
 }
 const yard=(x,z)=>plots.some(q=>{const u=x*q.ux[0]+z*q.ux[1],v=x*q.vx[0]+z*q.vx[1];return u>q.u0-.4&&u<q.u1+.4&&v>q.v0-.4&&v<q.v1+.4});
 for(let k=0;k<(light?200:700);k++){   // wild bushes in clumps
  const a=r()*6.2832,d=55+r()*(REACH-45),x=Math.cos(a)*d,z=Math.sin(a)*d;if(Math.sin(x/13+2)*Math.sin(z/11)<.35||taken(x,z,1.2)||yard(x,z))continue;
  const hex=pick(GREEN);for(let i=0,n=2+r()*5;i<n;i++){const b=r()*6.2832,q=r()*1.9,X=x+Math.cos(b)*q,Z=z+Math.sin(b)*q*.7;if(!taken(X,Z,.8))bushes.push([X,Z,.22+r()*r()*.75,hex,0])}}
 const o=new THREE.Object3D(),tint=new THREE.Color();
 const shrubs=add(new THREE.InstancedMesh(createShrubGeometry(),shrubMaterial({cover:.8,dry:.5,scale:3}),bushes.length),'garden bushes');
 bushes.forEach(([x,z,q,hex,y],i)=>{o.position.set(x,y+q*.8,z);o.rotation.set(0,i*2.4,0);o.scale.set(q*1.15,q,q*1.15);o.updateMatrix();shrubs.setMatrixAt(i,o.matrix);shrubs.setColorAt(i,tint.setHex(hex).multiplyScalar(.85+.3*(i*.618%1)))});
 shrubs.receiveShadow=true;shrubs.castShadow=!light;
 const g=new THREE.BufferGeometry();for(const [k,a] of [['position',P],['normal',N],['color',C]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,3));
 const beds=add(new THREE.Mesh(g,snowOn(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,side:THREE.DoubleSide}),{cover:.6})),'garden beds and paths');beds.receiveShadow=beds.castShadow=true;

 // Soft shade where walls and trunks meet the ground
 const S=[],A=[],put=(p,a)=>{S.push(p[0],0,p[1]);A.push(0,0,0,a)},near=light?130:260;
 for(const h of houses){
  const p=h.filter((q,i)=>{const b=h[(i+1)%h.length];return Math.hypot(b[0]-q[0],b[1]-q[1])>.05});if(p.length<3||Math.hypot(...p[0])>near)continue;
  const turn=Math.sign(p.reduce((t,q,i)=>{const b=p[(i+1)%p.length];return t+q[0]*b[1]-b[0]*q[1]},0));
  const n=p.map((q,i)=>{const b=p[(i+1)%p.length],l=Math.hypot(b[0]-q[0],b[1]-q[1]);return [(b[1]-q[1])/l*turn,-(b[0]-q[0])/l*turn]});
  const out=p.map((q,i)=>{const m=n[(i+p.length-1)%p.length],k=n[i],d=Math.max(.45,1+m[0]*k[0]+m[1]*k[1]);return [q[0]+(m[0]+k[0])/d*1.5,q[1]+(m[1]+k[1])/d*1.5]});
  p.forEach((q,i)=>{const j=(i+1)%p.length;put(q,.42);put(p[j],.42);put(out[j],0);put(q,.42);put(out[j],0);put(out[i],0)});
 }
 for(const t of trees){if(Math.hypot(t.x,t.z)>near*.7)continue;const R=.55+t.height*.07;for(let i=0;i<8;i++){const a=i/8*6.2832,b=(i+1)/8*6.2832;put([t.x,t.z],.5);put([t.x+Math.cos(b)*R,t.z+Math.sin(b)*R],0);put([t.x+Math.cos(a)*R,t.z+Math.sin(a)*R],0)}}
 const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(S,3));sg.setAttribute('color',new THREE.Float32BufferAttribute(A,4));
 const shade=add(new THREE.Mesh(sg,groundLayer(new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,fog:false,side:THREE.DoubleSide}),6)),'shade at walls and trunks');shade.position.y=.004;shade.renderOrder=1;

 // Tufts of grass on the lawns by the complex; phones do without
 if(!light){
  const G=[],K=[];for(let i=0;i<7;i++){const a=i*2.4,q=.05+.1*(i%3)/2,x=Math.cos(a)*q,z=Math.sin(a)*q,h=.16+.12*((i*5)%7)/7,c=Math.cos(a+1.3)*.035,d=Math.sin(a+1.3)*.035;
   G.push(x-c,0,z-d,x+c,0,z+d,x*2.1,h,z*2.1);K.push(.62,.62,.62,.62,.62,.62,1.12,1.12,1.12)}
  const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.Float32BufferAttribute(G,3));tg.setAttribute('normal',new THREE.Float32BufferAttribute(G.map((v,i)=>i%3===1?1:0),3));tg.setAttribute('color',new THREE.Float32BufferAttribute(K,3));
  const spots=[];for(let k=0;k<26000&&spots.length<9000;k++){const a=r()*6.2832,d=50+r()*r()*85,x=Math.cos(a)*d,z=Math.sin(a)*d;if(Math.sin(x/5.3+1)*Math.sin(z/6.1)+r()*.9<.35||taken(x,z,.25))continue;spots.push([x,z])}
  const mat=snowOn(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide}),{dry:.7});
  // Blades are lit as the ground under them, from both sides
  mat.color=ground;const before=mat.onBeforeCompile;mat.onBeforeCompile=(sh,R)=>{before.call(mat,sh,R);sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')};const key=mat.customProgramCacheKey();mat.customProgramCacheKey=()=>key+'|tuft';
  const tufts=add(new THREE.InstancedMesh(tg,mat,spots.length),'grass tufts');tufts.receiveShadow=true;
  spots.forEach(([x,z],i)=>{const q=.7+r()*1.1;o.position.set(x,-.05,z);o.rotation.set(0,r()*6.28,0);o.scale.set(q*1.3,q,q*1.3);o.updateMatrix();tufts.setMatrixAt(i,o.matrix);const t=.8+r()*.5;tufts.setColorAt(i,tint.setRGB(.6*t+.1*r(),.74*t,.36*t))});
  onSeason(q=>{tufts.visible=q.snow.value<.5});
 }
 return {meshes};
}
