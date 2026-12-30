// Plants of the roof terrace (js/podium-roof.js) after render-09: arching ornamental grasses, a burgundy barberry hedge, clipped box,
// flowers, ferns, palms and large-leaved plants, succulents in bowls. One instanced mesh for each kind. They do not stop the
// walker (`userData.soft`, js/outdoor-walk.js): only the planters do.
import * as THREE from 'three';
import {shrubMaterial} from './shrub-geometry.js';
import {snowOn} from './season.js';

const rng=seed=>()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
function picture(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
// ── Pictures: light grey, the colour comes from the plant itself.
const leaf=(g,x,y,a,l,w,v)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=`rgb(${v},${v},${v})`;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(w,-l*.45,0,-l);g.quadraticCurveTo(-w,-l*.45,0,0);g.fill();
 g.strokeStyle=`rgba(${v*.72|0},${v*.72|0},${v*.72|0},.7)`;g.lineWidth=1;g.beginPath();g.moveTo(0,0);g.lineTo(0,-l*.85);g.stroke();g.restore()};
const spray=()=>picture(512,512,(g,S)=>{   // upright twigs set with small leaves
 const r=rng(2203);
 for(let i=0;i<17;i++){
  const x0=S*(.5+(r()-.5)*.34),lean=(r()-.5)*S*.62,top=S*(.04+r()*.34),P=t=>[x0+lean*t*t,S+(top-S)*t];
  g.strokeStyle='rgb(120,112,104)';g.lineWidth=3.2;g.beginPath();g.moveTo(...P(0));for(let t=.1;t<=1;t+=.1)g.lineTo(...P(t));g.stroke();
  for(let t=.10;t<1;t+=.030){const [x,y]=P(t),v=168+r()*87|0;for(const s of [-1,1])leaf(g,x,y,s*(.55+r()*.7)+lean/S*.6,24+r()*16-8*t,8+r()*4,v)}
 }
});
const bloom=()=>picture(256,256,(g,S)=>{   // a head of small five-petalled flowers
 const r=rng(808);
 for(let i=0;i<46;i++){const a=r()*7,d=Math.sqrt(r())*S*.37,x=S/2+Math.cos(a)*d,y=S/2+Math.sin(a)*d,R=9+r()*7,v=205+r()*50|0,t=r()*7;
  for(let k=0;k<5;k++){const b=t+k*1.2566;g.fillStyle=`rgb(${v},${v},${v})`;g.beginPath();g.ellipse(x+Math.cos(b)*R*.62,y+Math.sin(b)*R*.62,R*.62,R*.44,b,0,7);g.fill()}
  g.fillStyle='rgb(168,150,96)';g.beginPath();g.arc(x,y,R*.24,0,7);g.fill()}
});
const frond=()=>picture(256,512,(g,W,H)=>{   // the leaf of a fern or a palm: narrow leaflets along a midrib, its foot below
 const r=rng(61);
 for(let i=0;i<46;i++){const t=i/46,y=H*(.98-t*.95),l=W*.48*Math.pow(Math.sin(Math.PI*Math.min(1,.12+t*.90)),.65),v=178+r()*70|0;
  for(const s of [-1,1])leaf(g,W/2,y,s*(1.22-.55*t),l,7.5,v)}
 g.strokeStyle='rgb(150,146,120)';g.lineWidth=4;g.beginPath();g.moveTo(W/2,H);g.lineTo(W/2,H*.03);g.stroke();
});
const paddle=()=>picture(256,512,(g,W,H)=>{   // a large leaf with side veins
 const edge=s=>{g.moveTo(W/2,H);g.bezierCurveTo(W/2+s*W*.62,H*.80,W/2+s*W*.52,H*.22,W/2,H*.01)};
 for(const s of [-1,1]){g.fillStyle=s>0?'rgb(214,214,214)':'rgb(190,190,190)';g.beginPath();edge(s);g.fill();
  g.save();g.beginPath();edge(s);g.clip();for(let i=0;i<30;i++){const y=H*(1-i/29);g.strokeStyle=i%2?'rgba(255,255,255,.35)':'rgba(90,90,90,.28)';g.lineWidth=3;g.beginPath();g.moveTo(W/2,y);g.quadraticCurveTo(W/2+s*W*.25,y-H*.05,W/2+s*W*.5,y-H*.13);g.stroke()}g.restore()}
 g.strokeStyle='rgb(240,240,220)';g.lineWidth=6;g.beginPath();g.moveTo(W/2,H);g.lineTo(W/2,H*.03);g.stroke();
});

// ── Shapes
function builder(){
 const p=[],n=[],u=[],c=[];
 return {tri(...v){for(const [P,N,U,t] of v){p.push(P.x,P.y,P.z);n.push(N.x,N.y,N.z);u.push(...U);c.push(t,t,t)}},
  quad(a,b,d,e){this.tri(a,b,d);this.tri(b,e,d)},
  done(){const g=new THREE.BufferGeometry();for(const [k,v,s] of [['position',p,3],['normal',n,3],['uv',u,2],['color',c,3]])g.setAttribute(k,new THREE.Float32BufferAttribute(v,s));g.computeBoundingSphere();return g}};
}
/** Cards with their foot inside the bush and their head at its surface: a bush of upright twigs, about 1 m wide and high. */
function bushGeometry(cards,{round=false}={}){
 const b=builder(),r=rng(round?91:17);
 for(let i=0;i<cards;i++){
  const a=i*2.399963,k=Math.sqrt((i+.5)/cards),up=round?1.05-.95*k:.34-.20*k,dir=V(Math.cos(a)*k,up+.15,Math.sin(a)*k).normalize();
  const foot=round?V(dir.x*.10,.12+dir.y*.05,dir.z*.10):V(Math.cos(a)*k*.40,.0+.22*r()*(1-k*.3),Math.sin(a)*k*.40);
  const lean=round?dir:V(dir.x*.42,1,dir.z*.42).normalize(),l=(round?.50:.74)*(.85+r()*.3),w=(round?.50:.52)*(.85+r()*.3);
  const turn=a+Math.PI/2+(r()-.5)*1.5,side=V(Math.cos(turn),(r()-.5)*.3,Math.sin(turn)).normalize().multiplyScalar(w/2),head=foot.clone().addScaledVector(lean,l);
  const N=V(dir.x,.55+dir.y*.5,dir.z).normalize(),lo=.34+.12*k,hi=.82+.18*r();
  b.quad([foot.clone().sub(side),N,[0,0],lo],[foot.clone().add(side),N,[1,0],lo],[head.clone().sub(side),N,[0,1],hi],[head.clone().add(side),N,[1,1],hi]);
 }
 return b.done();
}
function bloomGeometry(cards){   // flower heads over a low dome, 1 m wide
 const b=builder(),r=rng(33);
 for(let i=0;i<cards;i++){
  const a=i*2.399963,k=Math.sqrt((i+.5)/cards),c=V(Math.cos(a)*k*.46,.62-.26*k*k+(r()-.5)*.12,Math.sin(a)*k*.46),N=V(c.x*1.2,.8,c.z*1.2).normalize();
  const x=V(1,0,0).applyAxisAngle(N,r()*6).cross(N).normalize(),y=N.clone().cross(x),s=.10+r()*.05;x.multiplyScalar(s);y.multiplyScalar(s);
  b.quad([c.clone().sub(x).sub(y),N,[0,0],.9],[c.clone().add(x).sub(y),N,[1,0],.9],[c.clone().sub(x).add(y),N,[0,1],1],[c.clone().add(x).add(y),N,[1,1],1]);
 }
 return b.done();
}
/** Leaves on arching ribs. rise — how steeply they start, droop — how far they bend over. */
function frondGeometry(count,{len=1,wide=.26,rise=1.2,droop=1.7,fold=.25,stalk=0,seed=5,seg=6}={}){
 const b=builder(),r=rng(seed);
 for(let i=0;i<count;i++){
  const a=i*2.399963+r()*.4,el=rise*(.62+.38*((i*.618)%1))+(r()-.5)*.2,l=len*(.78+r()*.3),out=V(Math.cos(a),0,Math.sin(a)),side=V(-Math.sin(a),0,Math.cos(a)),pt=V(out.x*.03,0,out.z*.03),rows=[];
  let e=el;const steps=seg+(stalk?2:0);
  for(let j=0;j<=steps;j++){
   const t=j/steps,s=stalk?Math.max(0,(t-stalk)/(1-stalk)):t,on=!stalk||t>=stalk-.01,dir=out.clone().multiplyScalar(Math.cos(e)).add(V(0,Math.sin(e),0)),N=dir.clone().cross(side).multiplyScalar(-1);if(N.y<0)N.multiplyScalar(-1);
   const w=on?wide/2:.008;rows.push([pt.clone(),N.normalize(),s,w,on]);pt.addScaledVector(dir,l/steps);e-=droop/steps*(.35+1.3*t);
  }
  for(let j=0;j<steps;j++){const [p0,n0,s0,w0,o0]=rows[j],[p1,n1,s1,w1]=rows[j+1];
   for(const s of [-1,1]){const E=(p,n,w)=>p.clone().addScaledVector(side,s*w).addScaledVector(n,w*fold),W0=o0?w0:.008,W1=o0?w1:.008,u=o0?.5+s*.5:.5+s*.01,t=.55+.45*s0;
    const v0=o0?s0:.4,v1=o0?s1:.5,q=[[p0,n0,[.5,v0],t],[E(p0,n0,W0),n0,[u,v0],t],[p1,n1,[.5,v1],t],[E(p1,n1,W1),n1,[u,v1],t]];b.quad(...q)}}
 }
 return b.done();
}
/** A tuft of curved blades with a few plumes. aSide: half the width of the blade there, for widening it far away. */
function grassGeometry(blades){
 const p=[],n=[],c=[],sd=[],uv=[],r=rng(404),seg=4;
 for(let i=0;i<blades;i++){
  const plume=i%9===4,a=r()*6.283,lean=(plume?.22:.30+r()*.62),h=(plume?1.12:.62+r()*.34),base=V((r()-.5)*.13,0,(r()-.5)*.13),ta=a+(r()-.5)*1.2,side=V(-Math.sin(ta),0,Math.cos(ta)),hw=plume?.0022:.0042+r()*.0025,tint=.85+r()*.3,row=[];
  for(let j=0;j<=seg;j++){const t=j/seg,o=lean*Math.pow(t,1.9)*.72,y=h*(t-lean*.42*t*t*t),w=plume?(t>.7?.012*(1-Math.abs(t-.86)/.16*.75):hw):hw*Math.pow(1-t,.55)+.0004;
   row.push([base.clone().add(V(Math.cos(a)*o,y,Math.sin(a)*o)),w,(plume&&t>.7?1.35:.34+.72*t)*tint])}
  const N=V(Math.cos(a)*.6,1,Math.sin(a)*.6).normalize();
  const add=(q,s)=>{p.push(q[0].x+side.x*q[1]*s,q[0].y,q[0].z+side.z*q[1]*s);n.push(N.x,N.y,N.z);sd.push(side.x*s,q[1],side.z*s);uv.push(0,0);c.push(q[2],q[2],q[2]*(plume?.92:.86))};
  for(let j=0;j<seg;j++){const A=row[j],B=row[j+1];add(A,-1);add(A,1);add(B,-1);add(A,1);add(B,1);add(B,-1)}
 }
 const g=new THREE.BufferGeometry();for(const [k,v,s] of [['position',p,3],['normal',n,3],['uv',uv,2],['color',c,3],['aSide',sd,3]])g.setAttribute(k,new THREE.Float32BufferAttribute(v,s));g.computeBoundingSphere();return g;
}
function succulentGeometry(){   // rosettes filling a bowl 0.5 m wide
 const b=builder(),r=rng(19);
 for(let k=0;k<17;k++){const a=k*2.399963,d=Math.sqrt(k/17)*.205,R=.05+r()*.022,c=V(Math.cos(a)*d,.028-.12*d*d*4+r()*.01,Math.sin(a)*d),tilt=V(c.x*1.6,1,c.z*1.6).normalize();
  const X=V(1,0,0).cross(tilt).normalize(),Z=tilt.clone().cross(X),t0=.72+r()*.4;
  for(let i=0;i<15;i++){const t=i*2.399963,out=X.clone().multiplyScalar(Math.cos(t)).addScaledVector(Z,Math.sin(t)),q=1-i/15,l=R*(.35+.75*q),side=out.clone().cross(tilt),foot=c.clone().addScaledVector(tilt,.012*(1-q)),mid=foot.clone().addScaledVector(out,l*.6).addScaledVector(tilt,.012+.022*(1-q)),tip=foot.clone().addScaledVector(out,l).addScaledVector(tilt,.022+.034*(1-q)),w=R*.27,N=tilt.clone().addScaledVector(out,.7).normalize(),s=t0*(.7+.3*q);
   b.quad([foot,N,[.5,.5],s*.55],[mid.clone().addScaledVector(side,w),N,[.5,.5],s],[mid.clone().addScaledVector(side,-w),N,[.5,.5],s],[tip,N,[.5,.5],s*1.25])}}
 return b.done();
}

const COLORS={hedge:[0x7a3340,0x8a3c46,0x6a2b3a,0x94504e],box:[0x5f7d4a,0x54733f,0x6f8a55],bloom:[0xf3ece6,0xd9a3bd,0xb79ad0,0xf0d9e2],grass:[0xc9bb8a,0xbcb07c,0xd6c89c,0xa6a86e],fern:[0x7da04c,0x6f9443,0x8aab58],palm:[0x4f7a44,0x5a864a],paddle:[0x5b8a50,0x4d7c48],succulent:[0x9db38a,0x8fa889,0xa9b592]};
export function createTerracePlants({light=false}={}){
 const lists=Object.fromEntries(Object.keys(COLORS).map(k=>[k,[]])),r=rng(5150),pick=k=>COLORS[k][r()*COLORS[k].length|0];
 /** kind, place, width and height in metres. */
 const plant=(kind,x,y,z,w,h=w,color=pick(kind))=>lists[kind].push([x,y,z,w,h,color,r()*6.283,.88+r()*.24]);
 function finish(add){
  const plain=()=>{const m=snowOn(new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,side:THREE.DoubleSide,roughness:.9}),{cover:0,dry:0}),before=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.onBeforeCompile=(sh,q)=>{before.call(m,sh,q);sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')};m.customProgramCacheKey=()=>key+'|plain';return m};
  // Far away a blade is thinner than a pixel and would sparkle: it is drawn a pixel wide there.
  const grass=()=>{const m=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,side:THREE.DoubleSide,roughness:.85});
   m.onBeforeCompile=sh=>{sh.vertexShader='attribute vec3 aSide;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 {mat4 at=modelMatrix;
  #ifdef USE_INSTANCING
  at=at*instanceMatrix;
  #endif
  float far=distance((at*vec4(position,1.)).xyz,cameraPosition);transformed.xz+=aSide.xz*clamp(far*.00042-aSide.y,0.,.05)*step(.0006,aSide.y);}`);
    sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')};
   m.customProgramCacheKey=()=>'terrace-grass';return m};
  const small={cover:0},n=(a,b)=>light?b:a;
  const kinds={
   hedge:[()=>bushGeometry(n(46,26)),()=>shrubMaterial(small,sprayMap),true],box:[()=>bushGeometry(n(54,30),{round:true}),()=>shrubMaterial(small,sprayMap),true],
   bloom:[()=>bloomGeometry(n(44,28)),()=>shrubMaterial({cover:0},bloom()),false],grass:[()=>grassGeometry(n(84,40)),grass,false],
   fern:[()=>frondGeometry(n(24,16),{len:.62,wide:.17,rise:1.35,droop:2.3}),()=>shrubMaterial({cover:0},frondMap),true],palm:[()=>frondGeometry(n(15,11),{len:1.15,wide:.36,rise:1.5,droop:1.25,seed:8}),()=>shrubMaterial({cover:0},frondMap),true],
   paddle:[()=>frondGeometry(n(11,9),{len:1.45,wide:.30,rise:1.52,droop:.95,fold:.22,stalk:.45,seed:12}),()=>shrubMaterial({cover:0},paddle()),true],succulent:[succulentGeometry,plain,false]};
  const sprayMap=spray(),frondMap=frond(),d=new THREE.Object3D(),col=new THREE.Color();
  for(const [k,[shape,look,cast]] of Object.entries(kinds)){const list=lists[k];if(!list.length)continue;
   const mesh=new THREE.InstancedMesh(shape(),look(),list.length);mesh.name='terrace-'+k;mesh.userData.soft=true;
   list.forEach(([x,y,z,w,h,c,turn,t],i)=>{d.position.set(x,y,z);d.rotation.set(0,turn,0);d.scale.set(w,h,w);d.updateMatrix();mesh.setMatrixAt(i,d.matrix);mesh.setColorAt(i,col.set(c).multiplyScalar(t))});
   mesh.computeBoundingSphere();add(mesh,cast);
  }
 }
 return {plant,finish};
}
