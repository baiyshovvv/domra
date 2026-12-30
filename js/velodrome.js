// South of Таш-Кумырская, across the street from the complex, as in life: a yard behind a white wall with cars parked along it,
// the old cycle track (OSM way 87367099) and the football pitch inside it (679473273). Places of the track and the pitch are OSM;
// the wall, gate, pavilion, canopy and the brown bank with bare trees are placed by eye after the owner's drone film (2026-12-30).
import * as THREE from 'three';
import {groundLayer} from './detail-noise.js';
import {snowOn} from './season.js';

const TRACK=[[43,-218],[36,-236],[20,-248],[2,-249],[-12,-243],[-22,-232],[-28,-215],[-28,-193],[-29,-148],[-24,-131],[-15,-120],[-1,-113],[14,-113],[28,-119],[38,-131],[43,-147]];
const PITCH=[[18,-147],[19,-188],[-24,-189],[-25,-148]],YARD={x0:-41,x1:34,z0:-112,z1:-69},WALL=-75.5;
const centre=[7,-181],grow=(p,d)=>p.map(([x,z])=>{const l=Math.hypot(x-centre[0],z-centre[1]);return [x+(x-centre[0])/l*d,z+(z-centre[1])/l*d]});
const smooth=p=>{const c=new THREE.CatmullRomCurve3(p.map(([x,z])=>new THREE.Vector3(x,0,z)),true);return c.getPoints(96).slice(0,96).map(v=>[v.x,v.z])};
const inside=(x,z,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [xi,zi]=p[i],[xj,zj]=p[j];if((zi>z)!==(zj>z)&&x<(xj-xi)*(z-zi)/(zj-zi)+xi)c=!c}return c};
const OUTER=smooth(grow(TRACK,9));
/** No scattered trees, lamps or cars here. */
export const inVelodrome=(x,z)=>x>YARD.x0-1&&x<YARD.x1+2&&z>YARD.z0&&z<YARD.z1+1||inside(x,z,OUTER);

/** → {meshes, trees, cars}: trees and cars join the common lists of js/surroundings.js. */
export function createVelodrome(group){
 const meshes=[],add=(m,name)=>{m.name=name;group.add(m);meshes.push(m);return m};
 const ground=(ring,hole,color,layer,y,name,second)=>{
  const v=q=>q.map(([x,z])=>new THREE.Vector2(x,-z)),s=new THREE.Shape(v(ring));if(hole)s.holes.push(new THREE.Path(v(hole)));
  const g=new THREE.ShapeGeometry(s).rotateX(-Math.PI/2),m=add(new THREE.Mesh(g,groundLayer(snowOn(worn(color,second,name==='football pitch'),{dry:.5}),layer)),name);m.position.y=y;m.receiveShadow=true};
 const {x0,x1,z0,z1}=YARD,track=smooth(grow(TRACK,2)),inner=smooth(grow(TRACK,-6));
 ground([[x0,z1],[x0,z0-10],[x1,z0-10],[x1,z1]],null,0x7b7973,1,-.03,'yard asphalt');
 ground(track,null,0x6f6549,2,-.022,'inside the track',0x5d6b41);
 // The track leans inwards, more on the bends; grass on the slope outside
 const lean=track.map((_,i)=>{const [a,b,c]=[-7,0,7].map(k=>track[(i+k+96)%96]),t=Math.atan2(c[1]-b[1],c[0]-b[0])-Math.atan2(b[1]-a[1],b[0]-a[0]);return .35+2.1*Math.min(1,Math.abs(Math.atan2(Math.sin(t),Math.cos(t))))});
 const ribbon=(A,B,ya,yb,color,name,second)=>{
  const p=[],ix=[];for(let i=0;i<=96;i++){const k=i%96;p.push(A[k][0],ya(k),A[k][1],B[k][0],yb(k),B[k][1])}
  for(let i=0;i<96;i++){const a=2*i;ix.push(a,a+2,a+1,a+1,a+2,a+3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();
  if(g.attributes.normal.getY(0)<0){g.setIndex(ix.reverse());g.computeVertexNormals()}
  add(new THREE.Mesh(g,groundLayer(snowOn(worn(color,second),{dry:.5}),3)),name).receiveShadow=true};
 ribbon(inner,track,()=>-.01,k=>lean[k],0x8b8880,'cycle track');ribbon(track,OUTER,k=>lean[k],()=>-.02,0x6f6549,'track bank',0x55663c);
 ground(PITCH,null,0x3f6b43,3,-.012,'football pitch');
 // Upright things: one mesh with colours
 const P=[],N=[],C=[],box=(x,y,z,w,h,d,hex,yaw=0,tilt=0)=>{
  const g=new THREE.BoxGeometry(w,h,d).toNonIndexed();if(tilt)g.rotateX(tilt);g.rotateY(yaw).translate(x,y+h/2,z);const c=new THREE.Color(hex);
  P.push(...g.attributes.position.array);N.push(...g.attributes.normal.array);for(let i=0;i<g.attributes.position.count;i++)C.push(c.r,c.g,c.b)};
 const run=(a,b,h,t,hex)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);box((a[0]+b[0])/2,-.1,(a[1]+b[1])/2,l+t,h+.1,t,hex,-Math.atan2(dz,dx))};
 const white=0xd9d7d0;
 run([x0,WALL],[-33,WALL],1.9,.22,white);run([-24,WALL],[x1,WALL],1.9,.22,white);run([x0,WALL],[x0,z0-4],1.9,.22,white);
 box(-31.5,0,WALL,3,2.6,.18,0x27496f);box(-25.5,0,WALL,3,2.6,.18,0x5d2a35);box(-28.5,0,WALL,2.9,2.1,.08,0x6d9bb8);box(-28.5,2.7,WALL,9,.8,.16,0x2f6fb0);   // gate and its boards, without lettering
 OUTER.forEach((a,i)=>{const b=OUTER[(i+1)%OUTER.length];run(a,b,.55,.25,white)});
 // Pavilion with a brown roof and a pale blue eave, a canopy on posts
 box(-33,0,-93,8,3.1,13,0xd8d4ca);box(-28.9,1,-93,.06,1.3,9,0x5c7480);box(-35.2,3.55,-93,4.9,.12,14,0x6a3f33,0,0);box(-30.8,3.4,-93,4.6,.12,14,0x6a3f33);box(-28.4,3.05,-93,.5,.45,14,0x8fc0d2);box(-33,0,-84,5,2.5,4,0xb9ccd6);
 for(const [x,z] of [[-24,-96],[-18,-96],[-24,-90],[-18,-90]])box(x,0,z,.12,2.7,.12,0xc9cbca);box(-21,2.7,-93,7,.1,7,0xe2e4e3);box(-21,2.45,-89.5,7,.35,.06,0x3f76b5);
 // Posts and rails of the net round the pitch
 PITCH.forEach((a,i)=>{const b=PITCH[(i+1)%4],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(l/5),yaw=-Math.atan2(b[1]-a[1],b[0]-a[0]);
  for(let k=0;k<n;k++)box(a[0]+(b[0]-a[0])*k/n,0,a[1]+(b[1]-a[1])*k/n,.09,5,.09,0x4f6f60);for(const y of [1.2,5])box((a[0]+b[0])/2,y,(a[1]+b[1])/2,l,.06,.06,0x4f6f60,yaw)});
 for(const y of [1.2,5])box(-3,y,-168,.06,.06,41,0x4f6f60);for(let z=-184;z<-150;z+=6)box(-3,0,z,.09,5,.09,0x4f6f60);   // net between the two pitches
 for(const [x,z] of [[-14,-108],[8,-104]])box(x,0,z,.16,7,.16,0x8a8780);
 const g=new THREE.BufferGeometry();for(const [k,a] of [['position',P],['normal',N],['color',C]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,3));
 const solid=add(new THREE.Mesh(g,snowOn(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85}),{cover:.5})),'velodrome walls');solid.castShadow=solid.receiveShadow=true;
 // Pitch: lines and the net fence round it
 const L=[],line=(a,b,w=.12)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),ox=-dz/l*w/2,oz=dx/l*w/2;const q=[[a[0]-ox,a[1]-oz],[a[0]+ox,a[1]+oz],[b[0]+ox,b[1]+oz],[b[0]-ox,b[1]-oz]];for(const i of [0,1,2,0,2,3])L.push(q[i][0],0,q[i][1])};
 const at=(u,v)=>{const a=PITCH[3],b=PITCH[0],d=PITCH[2];return [a[0]+(b[0]-a[0])*u+(d[0]-a[0])*v,a[1]+(b[1]-a[1])*u+(d[1]-a[1])*v]},rect=(u0,v0,u1,v1)=>{const q=[at(u0,v0),at(u1,v0),at(u1,v1),at(u0,v1)];q.forEach((a,i)=>line(a,q[(i+1)%4],.16))};
 // Two small pitches side by side (satellite picture), a net between them
 for(const u of [.02,.52]){const w=.46,c=at(u+w/2,.5);rect(u,.04,u+w,.96);line(at(u,.5),at(u+w,.5),.14);for(const [p0,p1] of [[.04,.16],[.84,.96]])rect(u+w*.25,p0,u+w*.75,p1);
  for(let i=0;i<20;i++){const e=i/20*6.2832,h=(i+1)/20*6.2832;line([c[0]+Math.cos(e)*3,c[1]+Math.sin(e)*3],[c[0]+Math.cos(h)*3,c[1]+Math.sin(h)*3],.14)}}
 const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(L,3));lg.computeVertexNormals();
 const lines=add(new THREE.Mesh(lg,groundLayer(new THREE.MeshStandardMaterial({color:0xc9cdc4,roughness:.95,side:THREE.DoubleSide}),4)),'pitch lines');lines.position.y=-.006;
 const F=[];PITCH.forEach((a,i)=>{const b=PITCH[(i+1)%4];for(const [p,y] of [[a,0],[b,0],[b,5],[a,0],[b,5],[a,5]])F.push(p[0],y,p[1])});
 const fg=new THREE.BufferGeometry();fg.setAttribute('position',new THREE.Float32BufferAttribute(F,3));fg.computeVertexNormals();
 add(new THREE.Mesh(fg,new THREE.MeshStandardMaterial({color:0x3f7a5c,transparent:true,opacity:.1,depthWrite:false,side:THREE.DoubleSide,roughness:1})),'pitch net');
 // Cars nose to the wall, a few inside; pines by the street, bare trees on the bank
 let s=5;const r=()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296};r();
 const cars=[],trees=[];
 for(let x=x0+2;x<x1-1;x+=2.75)if(Math.abs(x+28.5)>5&&r()<.8)cars.push([x+(r()-.5)*.3,WALL+3.3+(r()-.5)*.5,Math.PI/2*(r()<.8?1:-1)]);
 for(const [x,z,y] of [[-14,-84,.4],[-6,-101,1.2],[12,-98,2.7],[24,-90,.2]])cars.push([x,z,y]);
 for(let x=-20;x<x1;x+=9+r()*5)trees.push({x,z:WALL-2,kind:'conifer',height:3+r()*2});
 for(const [x,z] of [[-16,-79],[2,-108],[26,-101]])trees.push({x,z,kind:'deciduous',height:9+r()*3});
 for(let i=0;i<OUTER.length;i+=5){const [x,z]=OUTER[i],l=Math.hypot(x-centre[0],z-centre[1]),k=(l-3.5)/l;trees.push({x:centre[0]+(x-centre[0])*k,z:centre[1]+(z-centre[1])*k,kind:'deciduous',height:6+r()*4})}
 return {meshes,trees,cars};
}
// second — another tone in patches (grass on earth); mown — light and dark strips of a pitch
function worn(color,second=color,mown=false){
 const m=new THREE.MeshStandardMaterial({color,roughness:.96});m.customProgramCacheKey=()=>'worn-ground-2'+mown;
 const a=new THREE.Color(color),b=new THREE.Color(second),tone=new THREE.Color(b.r/a.r,b.g/a.g,b.b/a.b);
 m.onBeforeCompile=sh=>{
  sh.uniforms.uTone={value:tone};
  sh.vertexShader='varying vec2 vG;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vG=(modelMatrix*vec4(transformed,1.)).xz;');
  sh.fragmentShader=`varying vec2 vG;uniform vec3 uTone;
float gH(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float gN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gH(i),gH(i+vec2(1,0)),f.x),mix(gH(i+vec2(0,1)),gH(i+vec2(1,1)),f.x),f.y);}
`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 diffuseColor.rgb*=mix(vec3(1.),uTone,smoothstep(.42,.6,gN(vG*.13)*.6+gN(vG*.6)*.4));
 ${mown?'diffuseColor.rgb*=.92+.16*smoothstep(-.06,.06,sin(vG.y*.92));':''}
 diffuseColor.rgb*=.74+.22*gN(vG*.09)+.2*gN(vG*.35)+.12*gN(vG*1.7);`);
 };
 return m;
}
