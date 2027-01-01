// Houses and blocks around the complex: facade and roof shaders, and the geometry of the OSM neighbours
// (js/surroundings.js). js/outskirts.js uses the same facade shader for the far city.
// Outlines, storeys and positions are OSM; windows, balconies, roof shapes, colours and fences are an assumption in the manner
// of Bishkek: private houses behind metal fences, 4–9 storey blocks with balconies every tenant glazed differently.
import * as THREE from 'three';
import {streetEdgeClearance} from './surroundings.js';
import {snowOn} from './season.js';

export const cityNight={value:0};   // 0 by day … 1 at night: lit windows of all city buildings
// Wall styles
const HOUSE=0,BLOCK_FLAT=1,TOWER=2,BALCONY=3,BLOCK=4,PLAIN=5;   // BLOCK_FLAT draws its loggias in the shader (far city)
const NOISE=`
float cHash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float cNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(cHash(i),cHash(i+vec2(1,0)),f.x),mix(cHash(i+vec2(0,1)),cHash(i+vec2(1,1)),f.x),f.y);}
`;

// Facades without textures: everything is drawn from wall coordinates in metres, so windows never get cut by a corner and
// storeys fit the height. vC = (along the wall, wall length, height above ground, eaves height), vK = (seed, style).
export function facadeMaterial(){
 const m=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.9,metalness:0,side:THREE.DoubleSide});
 m.customProgramCacheKey=()=>'city-facade-2';
 m.onBeforeCompile=sh=>{
  sh.uniforms.cityNight=cityNight;
  sh.vertexShader=`varying vec4 vC;varying vec2 vK;varying float vUp;
#ifndef USE_INSTANCING
attribute vec4 aC;attribute vec2 aK;
#endif
`+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING
 vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 bool ex=abs(objectNormal.x)>.5;
 vC=vec4(ex?(position.z+.5)*sc.z:(position.x+.5)*sc.x,ex?sc.z:sc.x,position.y*sc.y-.6,sc.y-.6);
 vK=vec2(fract(sin(dot(instanceMatrix[3].xz,vec2(.129,.782)))*437.5),sc.y<8.6?0.:max(sc.x,sc.z)>30.?1.:2.);
 vUp=objectNormal.y;
#else
 vC=aC;vK=aK;vUp=objectNormal.y;
#endif`);
  sh.fragmentShader='varying vec4 vC;varying vec2 vK;varying float vUp;uniform float cityNight;'+NOISE+`
float cBox(vec2 p,vec2 c,vec2 h,float px){vec2 d=abs(p-c)-h;return 1.-smoothstep(-.5*px,.5*px,max(d.x,d.y));}
`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float cGlass=0.,cLit=0.;vec3 cLight=vec3(0.);
 {
  float u=vC.x,len=vC.y,y=vC.z,H=vC.w,seed=vK.x*61.7,st=floor(vK.y+.5);
  float px=max(fwidth(u),fwidth(y))+1e-4,near=1.-smoothstep(.12,.5,px),mid=1.-smoothstep(.5,1.5,px);
  vec3 base=diffuseColor.rgb;
  if(abs(vUp)>.6){   // flat roofs: patched bitumen
   vec2 q=vC.xy;
   diffuseColor.rgb=mix(vec3(.30,.30,.31),vec3(.43,.42,.41),cNoise(q*.35)*.7+cNoise(q*1.7)*.3);
  }else{
   float n=max(1.,floor((H-.5)/3.+.35)),fh=(H-.5)/n;
   bool balcony=st==3.;
   float cols=balcony?1.:max(1.,floor(len/(st==0.?3.5:3.2))),cw=len/cols;
   vec2 id=vec2(floor(clamp(u/cw,0.,cols-.001)),floor((y-.5)/fh)),p=vec2(u-(id.x+.5)*cw,y-.5-(id.y+.5)*fh);
   float r1=cHash(id+seed),r2=cHash(id*1.7+seed+3.1),rf=cHash(vec2(id.x,seed)),inWall=step(.5,y)*step(y,H-.05)*step(1.9,len);
   if(st==5.)inWall=0.;
   // Wall: plaster tone, dust from the ground, rain streaks, panel joints on the blocks
   float big=cNoise(vec2(u*.35+seed,y*.3)),streak=cNoise(vec2(u*2.6+seed,y*.22));
   vec3 wall=base*(.9+.14*big+.07*streak*mid);
   if(st==1.||st==4.){
    wall*=.965+.07*cHash(id*2.3+seed);
    float joint=min(abs(abs(p.x)-cw*.5),abs(abs(p.y)-fh*.5));
    wall*=1.-.28*near*(1.-smoothstep(.015,.03+px,joint));
   }
   wall*=mix(.72,1.,smoothstep(0.,1.6,y+big*.5));                       // dust and splashes
   wall*=mix(1.,.72,smoothstep(.55,.0,H-y)*step(y,H)*step(st,.5));      // shade under the eaves
   if(y<.5)wall=mix(vec3(.36,.35,.34),base*.55,.3)*(.85+.2*streak);     // plinth
   vec3 c=wall;
   bool loggia=balcony||(st==1.&&mod(id.x+floor(seed),4.)==1.&&cols>5.);
   vec2 hs=st==0.?vec2(min(.72+.25*cHash(vec2(seed,2.)),cw*.36),min(.72,fh*.29)):st==2.?vec2(cw*.38,fh*.36):vec2(r2<.35?.62:.82,.74);
   vec2 pc=vec2(0.,.12);
   if(loggia){hs=vec2(cw*.5-.06,fh*.5-.52);pc=vec2(0.,.42);
    // Parapet: every tenant finished their own balcony
    vec3 par=r1<.3?vec3(.80,.79,.76):r1<.45?vec3(.52,.62,.66):r1<.6?vec3(.62,.55,.45):r1<.7?vec3(.55,.62,.52):base*.95;
    c=par*(.86+.14*step(.5,fract(p.x*4.)*near+.5*(1.-near)))*(.9+.12*streak);
    c=mix(c,vec3(.62,.61,.59),step(fh*.5-.14,abs(p.y)));               // slab edge
   }
   float door=st==0.&&len>6.&&cHash(vec2(len,seed))<.4&&id.y==0.&&id.x==floor(cHash(vec2(seed,len))*cols)?1.:0.;
   float win=cBox(p,pc,hs,px)*inWall,gl=cBox(p,pc,hs-.07,px)*inWall;
   if(loggia&&r2<.22){win*=.999;gl=win;}
   if(!loggia&&st!=2.){   // light surround on some houses, sill with its shadow
    float trim=cBox(p,pc,hs+.13,px)*inWall*step(.55,cHash(vec2(seed,7.)));
    c=mix(c,vec3(.84,.82,.77),trim*.8*(1.-door));
    c=mix(c,vec3(.7),cBox(p,pc-vec2(0.,hs.y+.05),vec2(hs.x+.1,.05),px)*inWall*near*(1.-door));
    c*=1.-.3*cBox(p,pc-vec2(0.,hs.y+.17),vec2(hs.x+.08,.07),px)*inWall*near;
   }
   // Glass: dark room, sky reflected in the upper part, curtains; the reveal shades its top and one side
   vec2 g=(p-pc)/hs;
   vec3 glass=mix(vec3(.055,.07,.085),vec3(.27,.34,.40),clamp(.18+.5*r1*r1+.32*g.y,0.,1.));
   float curtain=step(.52,r2)*smoothstep(.25+.5*r1,.32+.5*r1,abs(g.x+(r1-.5)*.5));
   glass=mix(glass,vec3(.50,.47,.42)*(.8+.2*sin(p.x*34.)*near),curtain*.62);
   glass*=1.-.55*near*max(smoothstep(hs.y-.32,hs.y-.1,p.y-pc.y),smoothstep(hs.x-.2,hs.x-.08,p.x-pc.x)*.7);
   float bars=loggia?abs(fract(p.x/.72+.5)-.5)*.72:min(abs(p.x-(r2<.5?0.:hs.x*.33)),abs(p.y-pc.y-hs.y*.45)+step(p.x,0.)*9.);
   float frame=max(win-gl,gl*near*(1.-smoothstep(.025,.04+px*.6,bars)));
   vec3 fr=r2>.93?vec3(.34,.22,.14):vec3(.83,.83,.81);
   c=mix(c,mix(glass,fr,frame),win*(1.-door));
   if(door>0.){float d=cBox(p,vec2(0.,1.05-fh*.5),vec2(.52,1.05),px)*inWall;c=mix(c,mix(vec3(.25,.15,.10),vec3(.33,.35,.36),step(.5,vK.x))*(.8+.2*near*step(.1,abs(p.x))),d);win=0.;gl=0.;}
   if(y>H)c=mix(wall,vec3(.55,.56,.56),step(H+.38,y)*step(1.,st));      // parapet coping
   // Far away single windows melt into the average tone, so the blocks do not shimmer
   float share=st==2.?.5:loggia?.42:.23;
   vec3 far=mix(wall,vec3(.24,.28,.32),inWall*share);
   diffuseColor.rgb=mix(far,c,1.-smoothstep(.55,1.3,px));
   cGlass=gl*(1.-frame)*near;
   float lit=step(st==0.?.62:.55,cHash(id*3.1+seed+9.));
   cLight=mix(r1<.72?vec3(1.,.62,.28):vec3(.80,.86,1.),vec3(1.,.74,.45),curtain)*(.35+.65*r2)*(.75+.25*g.y);
   cLit=lit*cityNight*mix(inWall*share*.55,gl*(1.-frame)*(1.-door),1.-smoothstep(.55,1.3,px));
  }
 }`)
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.12,cGlass);')
  .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=cLight*cLit*.95;');
 };
 return snowOn(m,{cover:.65});
}

// Pitched roofs: corrugated sheets, metal tiles or slate, faded and streaked. aR = (along the eaves, up the slope, seed).
function roofMaterial(){
 const m=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.72,metalness:.08,side:THREE.DoubleSide});
 m.customProgramCacheKey=()=>'city-roof-1';
 m.onBeforeCompile=sh=>{
  sh.vertexShader='attribute vec3 aR;varying vec3 vR;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vR=aR;');
  sh.fragmentShader='varying vec3 vR;'+NOISE+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 if(vR.z>=0.){
  float px=max(fwidth(vR.x),fwidth(vR.y))+1e-4,near=1.-smoothstep(.1,.3,px),mid=1.-smoothstep(.4,1.2,px),k=fract(vR.z*7.31);
  vec2 sheet=k<.4?vec2(1.1,1.7):vec2(1.1,30.);
  vec2 id=floor(vec2(vR.x/sheet.x,vR.y/sheet.y));
  float wave=.5+.5*sin(vR.x*6.2832/(k<.4?.15:.2)),row=fract(vR.y/(k<.4?1.7:.35));
  float t=.86+.2*cNoise(vR.xy*vec2(.5,.25)+vR.z*9.);
  t*=1.+mid*.10*(cHash(id+vR.z)-.5);                                   // every sheet has faded a little differently
  t*=mix(1.,.84+.2*wave,near);
  if(k<.4||k>.7)t*=1.-.22*near*smoothstep(.12,0.,row);                  // overlaps of the rows
  t*=1.-.16*mid*smoothstep(.55,.9,cNoise(vec2(vR.x*2.3,vR.y*.18)+vR.z*3.));   // rain streaks, rust
  diffuseColor.rgb=mix(diffuseColor.rgb*t,vec3(.36,.31,.27),.12*cNoise(vR.xy*.8+vR.z));
 }`);
 };
 return snowOn(m,{cover:.65});
}

const FACADE={
 house:[0xe6e2d9,0xdcd4c4,0xcfbfa6,0xa98a74,0xa06f5c,0xd8b7a8,0xe8e4da,0xc9beac,0xb98f78,0xe0ddd6],   // plaster, brick
 block:[0xc9c2b4,0xb8b4ab,0xcdbfa3,0xb08d74,0xb9bab6,0xc9b79c,0xa9866f,0xc0a98e]};
// Weathered asbestos slate of the four-storey blocks, as on the drone film (2026-12-30).
const SLATE=[0x9c968a,0xa7a196,0x8d887f,0x968c7c];
const ROOF=[0x673f39,0x7d4a43,0x5b4a44,0x7b8186,0x9c968a,0x4f565c,0x9a9b99,0x6b4038,0xa7a196,0x86564c,0x66756b];
const FENCE=[0x5c6a5e,0x6b4a3b,0x8c8f8e,0x9a8f7e,0x59636a,0xa5745a,0xb9b3a6];

function buffers(names){const t={};for(const n of names)t[n]=[];return t}
// Two triangles a-b-c-d facing `n` (the winding must agree with the normal: the materials are double-sided).
function quad(t,p,n,color,extra){
 const [a,b,,d]=p,e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];
 const s=(e[1]*f[2]-e[2]*f[1])*n[0]+(e[2]*f[0]-e[0]*f[2])*n[1]+(e[0]*f[1]-e[1]*f[0])*n[2];
 for(const i of s>=0?[0,1,2,0,2,3]:[0,2,1,0,3,2]){t.position.push(...p[i]);t.normal.push(...n);t.color.push(...color);extra(i)}
}
function tri(t,p,color,extra){
 const [a,b,c]=p,e=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],f=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
 let n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],o=[0,1,2];const l=Math.hypot(...n)||1;n=n.map(v=>v/l);
 return {n,push(flip){if(flip){n=n.map(v=>-v);o=[0,2,1]}for(const i of o){t.position.push(...p[i]);t.normal.push(...n);t.color.push(...color);extra(i)}}};
}
function mesh(t,material,sizes,name){
 const g=new THREE.BufferGeometry();for(const [k,n] of Object.entries(sizes))g.setAttribute(k,new THREE.Float32BufferAttribute(t[k],n));
 const m=new THREE.Mesh(g,material);m.name=name;m.castShadow=m.receiveShadow=true;return m;
}

// list: [{p:[[x,z]…], h, seed, apartments}] → meshes. `blocked(x,z)` tells where a fence may not stand.
export function createBuildings(group,list,blocked){
 const W=buffers(['position','normal','color','aC','aK']),R=buffers(['position','normal','color','aR']);
 const F=buffers(['position','normal','color']),Y=buffers(['position','normal','color']);
 const col=hex=>new THREE.Color(hex).toArray();
 const wall=(a,b,y0,y1,n,color,len,H,seed,style,u0=0,u1=len)=>
  quad(W,[[a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]]],[n[0],0,n[1]],color,i=>{W.aC.push(i===0||i===3?u0:u1,len,i<2?y0:y1,H);W.aK.push(seed,style)});
 const flat=(p,y,color)=>{   // horizontal cap
  for(const f of THREE.ShapeUtils.triangulateShape(p.map(q=>new THREE.Vector2(q[0],q[1])),[])){
   const q=f.map(i=>[p[i][0],y,p[i][1]]),t=tri(W,q,color,i=>{W.aC.push(q[i][0],q[i][2],y,y);W.aK.push(0,PLAIN)});t.push(t.n[1]<0)}
 };
 // A plain box on a roof or wall: chimney, lift housing, vent, air conditioner.
 const boxAt=(x,z,y0,y1,w,d,yaw,color)=>{
  const c=Math.cos(yaw),s=Math.sin(yaw),q=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([u,v])=>[x+u*c-v*s,z+u*s+v*c]);
  for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4],nx=(a[0]+b[0])/2-x,nz=(a[1]+b[1])/2-z,l=Math.hypot(nx,nz);wall(a,b,y0,y1,[nx/l,nz/l],color,1,99,.5,PLAIN)}
  quad(W,q.map(v=>[v[0],y1,v[1]]),[0,1,0],color.map(v=>v*.8),()=>{W.aC.push(0,1,2,99);W.aK.push(.5,PLAIN)});
 };
 // Roof slope from points in 3D; u runs along the eaves e0→e1.
 const slope=(pts,e0,e1,color,seed)=>{
  const l=Math.hypot(e1[0]-e0[0],e1[2]-e0[2])||1,dx=(e1[0]-e0[0])/l,dz=(e1[2]-e0[2])/l;
  const uv=q=>{const x=q[0]-e0[0],z=q[2]-e0[2],u=x*dx+z*dz;return [u,Math.hypot(x-u*dx,z-u*dz,q[1]-e0[1])]};
  for(let i=1;i<pts.length-1;i++){const q=[pts[0],pts[i],pts[i+1]],t=tri(R,q,color,k=>R.aR.push(...uv(q[k]),seed));t.push(t.n[1]<0)}
 };
 const fascia=(a,b,h,n,color)=>quad(R,[[a[0],a[1]-h,a[2]],[b[0],b[1]-h,b[2]],b,a],n,color,()=>R.aR.push(0,0,-1));

 const plots=[];let fences=0,balconies=0;
 for(const {p,h,seed,detailed,wall:paint,roof:cover,style:given} of list){   // paint, cover, given — known houses (js/district.js)
  let s=seed>>>0||1;const r=()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296};r();
  const low=h<9,k=r(),style=given??(low?HOUSE:h>30?TOWER:BLOCK),pal=low?FACADE.house:FACADE.block,plaster=col(pal[Math.floor(r()*pal.length)]).map(v=>v*(.92+r()*.12)),color=paint?col(paint):plaster;
  let area=0,cx=0,cz=0;p.forEach(([x,z],i)=>{const [u,w]=p[(i+1)%p.length],q=x*w-u*z;area+=q;cx+=(x+u)*q;cz+=(z+w)*q});cx/=3*area;cz/=3*area;
  const plainFar=Math.hypot(cx,cz)>600;   // beyond 600 m: walls and a roof only
  const sign=Math.sign(area),out=(a,b)=>{const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[1]-a[1])/l*sign,-(b[0]-a[0])/l*sign]};
  // Shape of the roof: gable or hip on a rectangle, a peak on other compact low houses, flat with a parapet elsewhere.
  const L=p.map((q,i)=>Math.hypot(p[(i+1)%p.length][0]-q[0],p[(i+1)%p.length][1]-q[1]));
  let kind='flat',long=0;
  if(p.length===4&&h<24){
   long=L[0]>=L[1]?0:1;const a=p[long],b=p[(long+1)%4],c=p[(long+2)%4],sh=L[(long+1)%4];
   const dot=Math.abs((b[0]-a[0])*(c[0]-b[0])+(b[1]-a[1])*(c[1]-b[1]))/(L[long]*sh);
   if(sh>=3&&dot<.35&&(low||h<17||k<.62))kind=low&&k<.45||!low&&k<.4?'hip':'gable';
  }
  if(kind==='flat'&&low&&p.every(([x,z],i)=>{const [u,w]=p[(i+1)%p.length];return((x-cx)*(w-cz)-(u-cx)*(z-cz))*sign>0}))kind='peak';
  const top=kind==='flat'?h+.5:h;
  if(!detailed){   // js/neighbours.js draws these; here they only get a yard and a fence
  p.forEach((a,i)=>{const b=p[(i+1)%p.length];if(L[i]>.05)wall(a,b,-.1,top,out(a,b),color,L[i],h,k,style)});
  const roofs=low?ROOF:SLATE,shade=.9+r()*.2,roofColor=col(cover??roofs[Math.floor(r()*roofs.length)]).map(v=>v*shade*(.98+r()*.04)),trim=r()<.5?[.62,.61,.58]:roofColor.map(v=>v*.7);
  if(kind==='flat'){
   flat(p,h+.02,[1,1,1]);
   if(!low){const m=1+Math.floor(Math.max(...L)/28),i=L.indexOf(Math.max(...L)),a=p[i],b=p[(i+1)%p.length],yaw=Math.atan2(b[1]-a[1],b[0]-a[0]),n=out(a,b);
    for(let q=0;q<m;q++){const t=(q+.5)/m,x=a[0]+(b[0]-a[0])*t-n[0]*5,z=a[1]+(b[1]-a[1])*t-n[1]*5;
     boxAt(x,z,h,h+2.6,4.2,3.2,yaw,[.62,.60,.56]);boxAt(x+Math.cos(yaw)*7,z+Math.sin(yaw)*7,h,h+1.1,.9,.6,yaw,[.5,.42,.36])}}
  }else if(kind==='peak'){
   const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]),rise=Math.min(2.8,Math.min(Math.max(...xs)-Math.min(...xs),Math.max(...zs)-Math.min(...zs))*.27),pk=[cx,h+rise,cz];
   const e=p.map(([x,z])=>{const d=Math.hypot(x-cx,z-cz),q=1+.6/d;return [cx+(x-cx)*q,h-.08,cz+(z-cz)*q]});
   e.forEach((a,i)=>{const b=e[(i+1)%e.length];slope([a,b,pk],a,b,roofColor,k);fascia(a,b,.16,[...out(p[i],p[(i+1)%p.length])].flatMap((v,j)=>j?[0,v]:[v]),trim)});
  }else{
   const a=p[long],b=p[(long+1)%4],c=p[(long+2)%4],d=p[(long+3)%4],sh=L[(long+1)%4],ll=L[long];
   const rise=low?Math.min(3,sh*(.24+.08*r())):Math.min(2.2,sh*.13),e=.55,g=kind==='hip'?e:.4,drop=e*rise/(sh/2);
   const ux=[(b[0]-a[0])/ll,(b[1]-a[1])/ll],n1=out(a,b),n2=[-n1[0],-n1[1]];   // a-b and c-d are the long sides
   const pt=(q,along,n,o,y)=>[q[0]+ux[0]*along+n[0]*o,y,q[1]+ux[1]*along+n[1]*o];
   const A=pt(a,-g,n1,e,h-drop),B=pt(b,g,n1,e,h-drop),C=pt(c,g,n2,e,h-drop),D=pt(d,-g,n2,e,h-drop);
   const m0=[(a[0]+d[0])/2,(a[1]+d[1])/2],m1=[(b[0]+c[0])/2,(b[1]+c[1])/2],ins=kind==='hip'?Math.min(sh*.42,ll*.34):-g;
   const E=pt(m0,ins,n1,0,h+rise),G=pt(m1,-ins,n1,0,h+rise);
   slope([A,B,G,E],A,B,roofColor,k);slope([C,D,E,G],C,D,roofColor,k);
   const v3=n=>[n[0],0,n[1]],u0=[-ux[0],-ux[1]];
   fascia(A,B,.18,v3(n1),trim);fascia(D,C,.18,v3(n2),trim);
   if(kind==='hip'){slope([D,A,E],D,A,roofColor,k);slope([B,C,G],B,C,roofColor,k);fascia(D,A,.18,v3(u0),trim);fascia(B,C,.18,v3(ux),trim)}
   else{
    fascia(A,E,.2,v3(u0),trim);fascia(D,E,.2,v3(u0),trim);fascia(B,G,.2,v3(ux),trim);fascia(C,G,.2,v3(ux),trim);
    for(const [q,w,m,n] of [[a,d,m0,u0],[b,c,m1,ux]]){   // gable ends continue the wall
     const P=[[q[0],h,q[1]],[w[0],h,w[1]],[m[0],h+rise-.05,m[1]]],t=tri(W,P,color,i=>{W.aC.push(i===0?0:i===1?sh:sh/2,sh,P[i][1]+.06,h);W.aK.push(k,HOUSE)});
     t.push(t.n[0]*n[0]+t.n[2]*n[1]<0);
    }
   }
   if(!cover&&r()<.75){const t=.25+r()*.5,o=(r()-.5)*sh*.3,yaw=Math.atan2(ux[1],ux[0]),x=m0[0]+(m1[0]-m0[0])*t+n1[0]*o,z=m0[1]+(m1[1]-m0[1])*t+n1[1]*o;
    boxAt(x,z,h+rise*.4,h+rise+(low?.75:1),.55,low?.55:1.3,yaw,r()<.6?[.45,.27,.21]:[.6,.58,.55])}
  }
  // Blocks: balcony stacks on the long walls, air conditioners
  if(!low&&style===BLOCK&&!plainFar)p.forEach((a,i)=>{
   const b=p[(i+1)%p.length],ll=L[i];if(ll<14)return;
   const n=out(a,b),cols=Math.floor(ll/3.2),cw=ll/cols,fh=(h-.5)/Math.max(1,Math.floor((h-.5)/3+.35)),ux=[(b[0]-a[0])/ll,(b[1]-a[1])/ll],first=1+Math.floor(k*2);
   for(let c=0;c<cols;c++){
    const mx=a[0]+ux[0]*cw*(c+.5),mz=a[1]+ux[1]*cw*(c+.5);
    if(c%4===first&&c<cols-1){
     const o=1.05,w=cw*.94/2,y0=.5+fh,q=[[-w,0],[-w,o],[w,o],[w,0]].map(([u,v])=>[mx+ux[0]*u+n[0]*v,mz+ux[1]*u+n[1]*v]),sd=(k+c*.137)%1;
     wall(q[1],q[2],y0,h-.35,n,color,2*w,h,sd,BALCONY);
     wall(q[0],q[1],y0,h-.35,[-ux[0],-ux[1]],color,o,h,sd,PLAIN);wall(q[3],q[2],y0,h-.35,ux,color,o,h,sd,PLAIN);
     flat(q,h-.35,[1,1,1]);balconies++;
    }else for(let f=1;f*fh<h-1;f++)if(r()<.10){const y=.5+f*fh+.15,e=cw*.38;
     boxAt(mx+ux[0]*e+n[0]*.17,mz+ux[1]*e+n[1]*.17,y,y+.55,.8,.32,Math.atan2(ux[1],ux[0]),[.78,.78,.76])}
   }
  });
  }
  // Private plots: yard surface and a fence
  if(!plainFar&&low&&p.length<=8&&Math.abs(area)/2<420&&Math.max(...L)<30){
   const i=L.indexOf(Math.max(...L)),a=p[i],b=p[(i+1)%p.length],ll=L[i],ux=[(b[0]-a[0])/ll,(b[1]-a[1])/ll],vx=[-ux[1],ux[0]];
   let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const q of p){const u=q[0]*ux[0]+q[1]*ux[1],v=q[0]*vx[0]+q[1]*vx[1];u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}
   u0-=2+r()*3.5;u1+=2+r()*3.5;v0-=3+r()*6;v1+=2.5+r()*4;
   const at=(u,v)=>[u*ux[0]+v*vx[0],u*ux[1]+v*vx[1]],inside=(x,z)=>plots.some(q=>{const u=x*q.ux[0]+z*q.ux[1],v=x*q.vx[0]+z*q.vx[1];return u>q.u0&&u<q.u1&&v>q.v0&&v<q.v1});
   const fc=col(FENCE[Math.floor(r()*FENCE.length)]),hgt=1.7+r()*.5,corner=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]];
   for(let c=0;c<4;c++){
    const [pu,pv]=corner[c],[qu,qv]=corner[(c+1)%4],n=Math.max(1,Math.round(Math.hypot(qu-pu,qv-pv)/2.4)),nn=c===0?[-vx[0],0,-vx[1]]:c===1?[ux[0],0,ux[1]]:c===2?[vx[0],0,vx[1]]:[-ux[0],0,-ux[1]];
    for(let q=0;q<n;q++){
     const s0=at(pu+(qu-pu)*q/n,pv+(qv-pv)*q/n),s1=at(pu+(qu-pu)*(q+1)/n,pv+(qv-pv)*(q+1)/n),mx=(s0[0]+s1[0])/2,mz=(s0[1]+s1[1])/2;
     if(blocked(mx,mz)||blocked(...s0)||blocked(...s1)||inside(mx,mz))continue;
     const gate=c===0&&q===Math.floor(n/2),tone=gate?.7:.93+r()*.12,hh=gate?hgt+.15:hgt;
     quad(F,[[s0[0],-.05,s0[1]],[s1[0],-.05,s1[1]],[s1[0],hh,s1[1]],[s0[0],hh,s0[1]]],nn,fc.map(v=>v*tone),()=>{});fences++;
    }
   }
   // Yard: only cells clear of the street, so no soil lies on a pavement
   const nu=Math.ceil((u1-u0)/3),nv=Math.ceil((v1-v0)/3),yc=col(r()<.5?0x9c9284:0x8d8b86);
   for(let x=0;x<nu;x++)for(let z=0;z<nv;z++){
    const U=[u0+(u1-u0)*x/nu,u0+(u1-u0)*(x+1)/nu],V=[v0+(v1-v0)*z/nv,v0+(v1-v0)*(z+1)/nv],m=at((U[0]+U[1])/2,(V[0]+V[1])/2);
    if(streetEdgeClearance(...m)<1.6||inside(...m))continue;
    quad(Y,[[U[0],V[0]],[U[1],V[0]],[U[1],V[1]],[U[0],V[1]]].map(q=>{const w=at(...q);return [w[0],-.04,w[1]]}),[0,1,0],yc.map(v=>v*(.94+r()*.1)),()=>{});
   }
   plots.push({ux,vx,u0,u1,v0,v1});
  }
 }
 const walls=mesh(W,facadeMaterial(),{position:3,normal:3,color:3,aC:4,aK:2},'OSM building facades');
 const roofs=mesh(R,roofMaterial(),{position:3,normal:3,color:3,aR:3},'OSM roofs');
 const plain=(rough)=>new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:rough,side:THREE.DoubleSide});
 const fence=mesh(F,plain(.8),{position:3,normal:3,color:3},'fences');
 const ym=snowOn(plain(.97),{dry:.4});Object.assign(ym,{transparent:true,opacity:.72,depthWrite:false,polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-1});
 const yards=mesh(Y,ym,{position:3,normal:3,color:3},'yards');yards.castShadow=false;
 const meshes=[walls,roofs,fence,yards];group.add(...meshes);
 return {meshes,plots,stats:{fences,balconies}};
}
