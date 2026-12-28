// Winter: falling snow while snow lies about (js/season.js), and New Year lights from 10 December to 20 January — garlands
// on the trees of the yard, the street and the terrace, and a tall fir at the corner of the house. Any other date shows none of it.
import * as THREE from 'three';
import {onSeason} from './season.js';
import {evening} from './evening.js';
import {getFoliageTexture} from './trees.js';
import {softCutout} from './season.js';

const FIR={x:-36.4,z:-47.8,height:10.5};
// A full New Year fir, one metre high: tiers of drooping needle branches from the ground to the tip.
function firGeometry(r){
 const pos=[],nor=[],uv=[],col=[],c=new THREE.Color(),up=new THREE.Vector3(0,1,0),out=new THREE.Vector3(),side=new THREE.Vector3(),n=new THREE.Vector3();
 for(let tier=0;tier<26;tier++){
  const t=tier/26,y=.10+.86*t,reach=.235*Math.pow(1-t,.85)+.018,count=Math.round(9+26*(1-t));
  for(let i=0;i<count;i++){
   const a=(i+r()*.7)/count*Math.PI*2+tier,L=reach*(.82+r()*.3),w=.035+.075*(1-t),drop=.30+r()*.25,shade=.7+.5*r(),frosted=r()<.42?.9*r():0;
   out.set(Math.cos(a),0,Math.sin(a));side.set(-out.z,0,out.x).applyAxisAngle(out,(r()-.5)*1.3);
   c.set([0x2c5140,0x34604a,0x3c6a4e][r()*3|0]).multiplyScalar(shade);
   const at=(k,s,V)=>{const p=out.clone().multiplyScalar(L*k).addScaledVector(side,s*w*(1-.35*k));p.y+=y-L*drop*k*k*1.3;n.copy(out).multiplyScalar(.8).addScaledVector(up,.6).normalize();
    pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);uv.push((s+1)/2,V);const d=.8+1.1*k,frost=frosted*Math.max(0,k-.45);col.push(c.r*d+frost,c.g*d+frost,c.b*d+frost*1.04)};
   for(const [k,q] of [[0,.55],[.5,1.02]]){at(k,-1,k);at(k,1,k);at(q,1,q);at(k,-1,k);at(q,1,q);at(q,-1,q)}
  }
 }
 const g=new THREE.BufferGeometry();for(const [name,list,size] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['color',col,3]])g.setAttribute(name,new THREE.Float32BufferAttribute(list,size));
 return g;
}
function random(seed){return ()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}}

export function createSnowfall(scene,renderer,count){
 const r=random(911),seeds=new Float32Array(count*4);for(let i=0;i<seeds.length;i++)seeds[i]=r();
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(count*3),3));g.setAttribute('seed',new THREE.BufferAttribute(seeds,4));
 const u={time:{value:0},view:{value:1},near:{value:1.5},k:evening,much:{value:0}};
 const flakes=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
  vertexShader:`attribute vec4 seed;uniform float time,view,near;varying float vA;
  const vec3 B=vec3(46.,32.,46.);
  void main(){
   vec3 p=seed.xyz*B;p.y-=time*(1.+.7*seed.w);p.x+=time*.35+sin(time*(.5+seed.w)+seed.x*40.)*.35;p.z+=sin(time*(.4+seed.x)+seed.y*40.)*.35;
   p=cameraPosition+mod(p-cameraPosition,B)-B*.5;   // the same air wherever one stands
   vec4 q=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;
   float d=length(q.xyz),s=(.035+.035*seed.w)*view*projectionMatrix[1][1]/max(-q.z,.1);
   gl_PointSize=clamp(s,1.6,22.);vA=min(1.,s*s/2.5)*smoothstep(near,near*1.5+1.,d)*(1.-smoothstep(17.,22.5,d));
   if(p.y<.1)vA=0.;
  }`,
  fragmentShader:`varying float vA;uniform float k,much;void main(){float d=length(gl_PointCoord*2.-1.);float a=(1.-smoothstep(.25,1.,d))*vA*much;if(a<.01)discard;gl_FragColor=vec4(mix(vec3(1.),vec3(.80,.86,1.),k),a*mix(.85,.7,k));\n#include <colorspace_fragment>\n}`}));
 flakes.name='snowfall';flakes.frustumCulled=false;flakes.renderOrder=8;flakes.raycast=()=>{};flakes.visible=false;scene.add(flakes);
 const size=new THREE.Vector2();flakes.onBeforeRender=()=>{u.view.value=renderer.getDrawingBufferSize(size).y/2};
 let on=true;const fit=()=>{flakes.visible=on&&u.much.value>.01};
 onSeason(s=>{u.much.value=THREE.MathUtils.smoothstep(s.snow.value,.45,.8);fit()});
 return {get falling(){return flakes.visible},setOn(v){on=v;fit()},
  /** seconds; indoors — keeps the flakes out of the room one stands in. */
  update(t,indoors){u.time.value=t%3600;u.near.value=indoors?11:1.5;g.setDrawRange(0,Math.round(count*(.45+.55*evening.value)))}};
}

export function createNewYear(group,renderer){
 const root=new THREE.Group();root.name='new-year';group.add(root);
 const r=random(2027),pos=[],col=[],v=new THREE.Vector3(),m=new THREE.Matrix4(),GOLD=[1,.74,.40],SPICE=[[1,.24,.16],[.35,.95,.66],[1,.86,.62]];
 const bulb=(p,c)=>{pos.push(p.x,p.y,p.z);col.push(...c,r())};
 // Bare trees: bulbs along the trunk and the limbs, on the wood of the tree itself.
 function onWood(mesh,perTree){
  const g=mesh.geometry,p=g.attributes.position,uv=g.attributes.uv,wood=[];
  for(let i=0;i<p.count;i+=3)if(uv.getX(i)===.5&&uv.getY(i)===.5&&p.getY(i)>.12)wood.push(i);
  for(let t=0;t<mesh.count;t++){mesh.getMatrixAt(t,m);
   for(let n=0;n<perTree;n++){const i=wood[r()*wood.length|0];let a=r(),b=r();if(a+b>1){a=1-a;b=1-b}
    v.set(0,0,0);[[i,1-a-b],[i+1,a],[i+2,b]].forEach(([k,w])=>{v.x+=p.getX(k)*w;v.y+=p.getY(k)*w;v.z+=p.getZ(k)*w});bulb(v.applyMatrix4(m),GOLD)}}
 }
 // Firs: a garland wound round the crown.
 function round(x,y,z,h,turns,n,spread=1){
  for(let i=0;i<n;i++){const t=i/n,a=t*turns*Math.PI*2,k=(.045+.20*(1-t))*h*spread;
   v.set(x+Math.cos(a)*k,y+h*(.33+.62*t)-Math.abs(Math.sin(a*3))*.012*h,z+Math.sin(a)*k);bulb(v,r()<.62?GOLD:SPICE[r()*3|0])}
 }
 const fir=new THREE.Mesh(firGeometry(random(77)),softCutout(new THREE.MeshStandardMaterial({map:getFoliageTexture(true),alphaTest:.12,side:THREE.DoubleSide,vertexColors:true,roughness:.9})));fir.scale.setScalar(FIR.height);fir.position.set(FIR.x,0,FIR.z);fir.castShadow=true;root.add(fir);
 const core=new THREE.Mesh(new THREE.ConeGeometry(.15*FIR.height,.84*FIR.height,12),new THREE.MeshStandardMaterial({color:0x16281f,roughness:1}));core.position.set(FIR.x,.52*FIR.height,FIR.z);root.add(core);
 for(let i=0;i<560;i++){const t=i/560,a=t*11*Math.PI*2,k=(.235*Math.pow(1-t,.85)+.02)*FIR.height;
  bulb(v.set(FIR.x+Math.cos(a)*k,FIR.height*(.06+.89*t)-Math.abs(Math.sin(a*4))*.12,FIR.z+Math.sin(a)*k),r()<.7?GOLD:SPICE[r()*3|0])}
 const star=new THREE.Shape();for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,k=i%2?.24:.6;star[i?'lineTo':'moveTo'](Math.cos(a)*k,Math.sin(a)*k)}
 const top=new THREE.Mesh(new THREE.ExtrudeGeometry(star,{depth:.1,bevelEnabled:true,bevelSize:.05,bevelThickness:.08,bevelSegments:2}),new THREE.MeshStandardMaterial({color:0xe0a040,metalness:.5,roughness:.35,emissive:0xffb040,emissiveIntensity:.35}));
 top.position.set(FIR.x,FIR.height*.985,FIR.z);top.rotation.y=Math.PI*.25;root.add(top);
 const tub=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.25,.9,8),new THREE.MeshStandardMaterial({color:0x7a4a32,metalness:.6,roughness:.45}));tub.position.set(FIR.x,.42,FIR.z);tub.castShadow=true;root.add(tub);
 let season=false,shown=true;const fit=()=>{root.visible=season&&shown};fit();
 return {show(v){shown=v;fit()},
  /** Call when the yard, the street and the terrace stand. */
  dress(places){
   for(const place of places)place?.traverse(o=>{
    if(!o.isInstancedMesh)return;
    if(o.userData.treeKind==='deciduous'||o.userData.treeKind==='blossom')onWood(o,90);
    else if(o.userData.treeKind==='conifer')for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);const e=m.elements;round(e[12],e[13],e[14],e[5],6,120,Math.hypot(e[0],e[2])/e[5])}
    else if(o.name==='terrace-wood')for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);for(let n=0;n<16;n++){const a=r()*6.283;bulb(v.set(Math.cos(a)*.08,r()-.5,Math.sin(a)*.08).applyMatrix4(m),GOLD)}}
   });
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('tint',new THREE.Float32BufferAttribute(col,4));
   const u={k:evening,view:{value:1},time:{value:0}},bulbs=new THREE.Points(g,new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`attribute vec4 tint;uniform float view,time,k;varying vec3 vC;
    void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;float s=.15*view*projectionMatrix[1][1]/-p.z;gl_PointSize=clamp(s,2.,40.);
     vC=tint.rgb*min(1.,s*s/4.)*(.75+.25*sin(time*1.1+tint.a*6.283))*mix(.18,1.,k)*exp(p.z/900.);}`,
    fragmentShader:'varying vec3 vC;void main(){float d=length(gl_PointCoord*2.-1.);if(d>1.)discard;gl_FragColor=vec4(vC*(pow(1.-d,2.)*1.1+(1.-smoothstep(.1,.4,d))*1.5),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));
   bulbs.renderOrder=5;bulbs.raycast=()=>{};bulbs.frustumCulled=false;const size=new THREE.Vector2();
   bulbs.onBeforeRender=()=>{u.view.value=renderer.getDrawingBufferSize(size).y/2;u.time.value=performance.now()/1000%600};root.add(bulbs);
   onSeason(s=>{const d=s.date;season=!!d&&(d.getMonth()===11&&d.getDate()>=10||d.getMonth()===0&&d.getDate()<=20);fit()});
  }};
}
