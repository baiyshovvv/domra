// The three brick blocks across the eastern street, as they look in life (request of the owner, 2026-12-30): Токтоналиева 110А, 70 and 72.
// Places and outlines are OSM. From the owner's drone film: the end walls to the site, colours of brick, slate roofs, the red sheet over
// the front of 72, its shop, the windows and door of 110А, the north wall of 72. The other walls repeat that wall: the film does not show them.
import * as THREE from 'three';
import {cityNight} from './city-buildings.js';
import {snowOn} from './season.js';

const HOUSES={
 53806685:{brick:0xb5958a,seed:11,end:'windows'},             // 110А
 53806696:{brick:0xad8a72,seed:23,end:'blank',plinth:0x97604c},   // 70
 53806679:{brick:0xa98268,seed:37,end:'shop',plinth:0x8c5647,rust:true},   // 72
 // Same series next to them; colours after the film, walls repeat the ones above.
 53806686:{brick:0xb08f7c,seed:41,end:'windows'},53806699:{brick:0xaa8a74,seed:53,end:'blank'},53806651:{brick:0xbcae98,seed:67,end:'windows'},53806663:{brick:0xb79f88,seed:71,end:'blank'}};
export const isRealHouse=id=>id in HOUSES;

export const PLAIN=0,BRICK=1,SLATE=2,GLASS=4,TILE=5,SHEET=6,PLASTER=7;
const RUST=3,FLOOR=3,BASE=.75,H=13.1;

// One material for everything. aB = (along, up — metres on the surface, kind, seed).
let made;
export function brickSurface(){
 if(made)return made;
 const m=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.92,metalness:0});
 m.customProgramCacheKey=()=>'real-houses-2';
 m.onBeforeCompile=sh=>{
  sh.uniforms.cityNight=cityNight;
  sh.vertexShader='attribute vec4 aB;varying vec4 vB;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vB=aB;');
  sh.fragmentShader=`varying vec4 vB;uniform float cityNight;
float hHash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float hNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hHash(i),hHash(i+vec2(1,0)),f.x),mix(hHash(i+vec2(0,1)),hHash(i+vec2(1,1)),f.x),f.y);}
`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float hGlass=0.,hMetal=0.;vec3 hLit=vec3(0.);
 {
  float kind=floor(vB.z+.5),sd=vB.w;vec2 q=vB.xy;
  float px=max(fwidth(q.x),fwidth(q.y))+1e-4;vec3 c=diffuseColor.rgb;
  if(kind==1.){
   float row=floor(q.y/.077),near=1.-smoothstep(.02,.06,px),mid=1.-smoothstep(.12,.5,px);
   vec2 b=vec2(q.x/.26+.5*mod(row,2.),q.y/.077),f=fract(b),id=floor(b);
   float one=hHash(id+sd),mortar=max(1.-smoothstep(.03,.07,min(f.x,1.-f.x)),1.-smoothstep(.08,.18,min(f.y,1.-f.y)));
   c*=1.+near*(one-.5)*.42+mid*(1.-near)*(hNoise(q*vec2(3.1,9.))-.5)*.26;
   c=mix(c,vec3(.40,.35,.30),mortar*near*.55);
   float big=hNoise(q*vec2(.22,.3)+sd),streak=hNoise(vec2(q.x*1.7+sd,q.y*.16));
   c*=.82+.24*big+.12*streak;
   c=mix(c,vec3(dot(c,vec3(.34))),.22*smoothstep(.45,.9,hNoise(q*.5+sd*3.)));      // soot and damp
   c*=mix(.8,1.,smoothstep(0.,2.2,q.y+big))*mix(1.,.72,smoothstep(1.1,.1,13.1-q.y));
  }else if(kind==2.){
   vec2 sheet=vec2(1.12,1.6),id=floor(q/sheet),f=fract(q/sheet);float near=1.-smoothstep(.04,.13,px),mid=1.-smoothstep(.4,1.3,px);
   float t=hHash(id+sd),worn=hNoise(q*vec2(.16,.3)+sd);
   c*=.74+.34*worn+mid*(t-.5)*.34;
   c=mix(c,vec3(.17,.14,.12)*(.8+.5*t),smoothstep(.60,.66,worn+(t-.5)*.28)*.75);      // darker, newer or missing sheets
   c=mix(c,vec3(.62,.60,.56),step(.93,t)*.6*mid);
   c*=mix(1.,.80+.3*(.5+.5*sin(q.x*41.9)),near)*(1.-.4*near*(1.-smoothstep(0.,.05,f.y)))*(1.-.25*mid*(1.-smoothstep(0.,.03,f.x)));
  }else if(kind==3.){
   float s=hNoise(vec2(q.x*2.4+sd,q.y*.42)),s2=hNoise(vec2(q.x*7.+sd,q.y*.8)),mid=1.-smoothstep(.2,.7,px);
   c*=.8+.4*hNoise(q*.7+sd);
   c=mix(c,vec3(.50,.42,.38),smoothstep(.56,.72,s*.75+s2*.3)*.8);                     // paint washed off in streaks
   c*=1.-.35*mid*(1.-smoothstep(.0,.05,abs(fract(q.x/.62)-.5)));
  }else if(kind==4.){
   vec2 g=q*2.-1.;float r1=hHash(vec2(sd,1.7)),r2=hHash(vec2(sd,5.3));
   c=mix(vec3(.05,.06,.07),vec3(.25,.31,.36),clamp(.2+.45*r1*r1+.3*g.y,0.,1.));
   float curtain=step(.45,r2)*smoothstep(.2+.5*r1,.3+.5*r1,abs(g.x+(r1-.5)*.5));
   c=mix(c,vec3(.48,.45,.41),curtain*.65);hGlass=1.;
   hLit=step(.55,hHash(vec2(sd,9.1)))*cityNight*mix(r1<.72?vec3(1.,.62,.28):vec3(.80,.86,1.),vec3(1.,.74,.45),curtain)*(.35+.65*r2)*(.75+.25*g.y);
  }else if(kind==5.){   // metal tiles: rows of 35 cm, waves of 20 cm, sheets
   float near=1.-smoothstep(.03,.1,px),mid=1.-smoothstep(.1,.35,px),row=fract(q.y/.35);hMetal=1.;
   c*=.82+.26*hNoise(q*vec2(.35,.22)+sd)+.05*mid*(hHash(floor(q/vec2(1.1,2.1))+sd)-.5);
   c*=(1.-.34*mid*(1.-smoothstep(0.,.22,row))+.10*mid*smoothstep(.55,1.,row))*mix(1.,.86+.24*(.5+.5*sin(q.x*31.4)),near);
  }else if(kind==6.){   // sheet iron: ribs, seams, rust running down
   float near=1.-smoothstep(.03,.12,px),mid=1.-smoothstep(.25,.9,px),seam=fract(q.x/1.05);hMetal=.7;
   c*=.8+.3*hNoise(q*vec2(.5,.2)+sd)+mid*.12*(hHash(vec2(floor(q.x/1.05),sd))-.5);
   c*=mix(1.,.84+.26*(.5+.5*sin(q.x*31.4)),near)*(1.-.3*mid*(1.-smoothstep(0.,.06,seam)));
   c=mix(c,vec3(.27,.17,.12),smoothstep(.62,.85,hNoise(vec2(q.x*1.6+sd,q.y*.3)))*.45);
  }else if(kind==7.){   // plaster: patches, streaks, splashed foot of the wall
   c*=.86+.16*hNoise(q*vec2(.35,.5)+sd)+.07*hNoise(q*5.);
   c*=1.-.16*smoothstep(.55,.9,hNoise(vec2(q.x*2.3+sd,q.y*.22)));c*=mix(.74,1.,smoothstep(.2,1.5,q.y+hNoise(q*1.7)*.8));
  }else c*=.9+.16*hNoise(q*1.3+sd);
  diffuseColor.rgb=c;
 }`)
  .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(mix(roughnessFactor,.5,hMetal),.14,hGlass);')
  .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=hLit*.95;');
 };
 return made=snowOn(m,{cover:.65});
}

/** list: [{id,p:[[x,z]×4]}] → one mesh. */
export function createRealHouses(list){
 const P=[],N=[],C=[],B=[],rgb=new Map(),color=h=>{if(!rgb.has(h))rgb.set(h,new THREE.Color(h).toArray());return rgb.get(h)};
 for(const {id,p} of list){
  const o=HOUSES[id];let s=o.seed;const r=()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296},pick=a=>a[Math.floor(r()*a.length)];r();
  // Frame of the house: u — from the end by the street into the block, v — across, from the north wall to the south one.
  const k=[0,1,2,3].filter(i=>{const a=p[i],b=p[(i+1)%4];return Math.hypot(a[0]-b[0],a[1]-b[1])<25}).sort((a,b)=>p[b][0]+p[(b+1)%4][0]-p[a][0]-p[(a+1)%4][0])[0];
  const [n0,s0]=[p[k],p[(k+1)%4]].sort((a,b)=>b[1]-a[1]),W=Math.hypot(s0[0]-n0[0],s0[1]-n0[1]),v=[(s0[0]-n0[0])/W,(s0[1]-n0[1])/W];
  const far=p.filter(q=>q!==n0&&q!==s0).sort((a,b)=>Math.hypot(a[0]-n0[0],a[1]-n0[1])-Math.hypot(b[0]-n0[0],b[1]-n0[1]))[0],L=Math.hypot(far[0]-n0[0],far[1]-n0[1]),u=[(far[0]-n0[0])/L,(far[1]-n0[1])/L];
  const at=(a,y,b)=>[n0[0]+u[0]*a+v[0]*b,y,n0[1]+u[1]*a+v[1]*b];

  // Polygon of [u,y,v] corners facing away from `inside`; uv — surface coordinates of the corners.
  const poly=(pts,out,hex,kind=PLAIN,uv=null,seed=o.seed)=>{
   const q=pts.map(a=>at(...a)),e=[0,1,2].map(i=>q[1][i]-q[0][i]),f=[0,1,2].map(i=>q[2][i]-q[0][i]);
   let n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];const l=Math.hypot(...n)||1;n=n.map(a=>a/l);
   const w=[u[0]*out[0]+v[0]*out[2],out[1],u[1]*out[0]+v[1]*out[2]],flip=n[0]*w[0]+n[1]*w[1]+n[2]*w[2]<0;if(flip)n=n.map(a=>-a);
   for(let i=1;i<q.length-1;i++)for(const j of flip?[0,i+1,i]:[0,i,i+1]){P.push(...q[j]);N.push(...n);C.push(...color(hex));B.push(...(uv?uv[j]:[pts[j][0]+pts[j][2],pts[j][1]]),kind,seed)}
  };
  const box=(a0,a1,y0,y1,b0,b1,hex,kind=PLAIN)=>{
   const c=(a,y,b)=>[a,y,b],f=(pts,out)=>poly(pts,out,hex,kind);
   f([c(a0,y0,b0),c(a0,y0,b1),c(a0,y1,b1),c(a0,y1,b0)],[-1,0,0]);f([c(a1,y0,b0),c(a1,y0,b1),c(a1,y1,b1),c(a1,y1,b0)],[1,0,0]);
   f([c(a0,y0,b0),c(a1,y0,b0),c(a1,y1,b0),c(a0,y1,b0)],[0,0,-1]);f([c(a0,y0,b1),c(a1,y0,b1),c(a1,y1,b1),c(a0,y1,b1)],[0,0,1]);
   poly([c(a0,y1,b0),c(a1,y1,b0),c(a1,y1,b1),c(a0,y1,b1)],[0,1,0],hex);if(y0>.3)poly([c(a0,y0,b0),c(a1,y0,b0),c(a1,y0,b1),c(a0,y0,b1)],[0,-1,0],hex);
  };
  // Four walls as planes: (s along, y up, d outwards) → frame of the house.
  const FACE={
   street:{len:W,to:(s,y,d)=>[-d,y,s],n:[-1,0,0],a:[0,0,1]},back:{len:W,to:(s,y,d)=>[L+d,y,s],n:[1,0,0],a:[0,0,1]},
   north:{len:L,to:(s,y,d)=>[s,y,-d],n:[0,0,-1],a:[1,0,0]},south:{len:L,to:(s,y,d)=>[s,y,W+d],n:[0,0,1],a:[1,0,0]}};
  const plate=(F,a,b,y0,y1,d,hex,kind=PLAIN,seed)=>{if(b-a<.005||y1-y0<.005)return;poly([F.to(a,y0,d),F.to(b,y0,d),F.to(b,y1,d),F.to(a,y1,d)],F.n,hex,kind,kind===GLASS?[[0,0],[1,0],[1,1],[0,1]]:[[a,y0],[b,y0],[b,y1],[a,y1]],seed)};
  const block=(F,a,b,y0,y1,d0,d1,hex,kind)=>{const p0=F.to(a,y0,d0),p1=F.to(b,y1,d1);box(Math.min(p0[0],p1[0]),Math.max(p0[0],p1[0]),y0,y1,Math.min(p0[2],p1[2]),Math.max(p0[2],p1[2]),hex,kind)};
  // A piece of wall a…b × y0…y1 with a window in it: brick around, reveal, glass, frame with bars, sill.
  const FRAMES=[0xe4e3de,0xe4e3de,0xdcdad2,0x7d8a8c,0x6d5038],hole=(F,a,b,y0,y1,[wa,wb,wy0,wy1],{bars=1,sill=true}={})=>{
   plate(F,a,b,y0,wy0,0,o.brick,BRICK);plate(F,a,b,wy1,y1,0,o.brick,BRICK);plate(F,a,wa,wy0,wy1,0,o.brick,BRICK);plate(F,wb,b,wy0,wy1,0,o.brick,BRICK);
   const D=-.17,hex=0x9c8674,A=F.a,neg=A.map(q=>-q);
   poly([F.to(wa,wy0,0),F.to(wa,wy0,D),F.to(wa,wy1,D),F.to(wa,wy1,0)],A,hex);poly([F.to(wb,wy0,0),F.to(wb,wy0,D),F.to(wb,wy1,D),F.to(wb,wy1,0)],neg,hex);
   poly([F.to(wa,wy1,0),F.to(wb,wy1,0),F.to(wb,wy1,D),F.to(wa,wy1,D)],[0,-1,0],hex);poly([F.to(wa,wy0,0),F.to(wb,wy0,0),F.to(wb,wy0,D),F.to(wa,wy0,D)],[0,1,0],hex);
   plate(F,wa,wb,wy0,wy1,D,0xffffff,GLASS,r()*97);
   const fr=pick(FRAMES),t=.075,f=D+.03;plate(F,wa,wb,wy0,wy0+t,f,fr);plate(F,wa,wb,wy1-t,wy1,f,fr);plate(F,wa,wa+t,wy0,wy1,f,fr);plate(F,wb-t,wb,wy0,wy1,f,fr);
   for(let i=1;i<=bars;i++){const x=wa+(wb-wa)*i/(bars+1);plate(F,x-.035,x+.035,wy0,wy1,f,fr)}
   if(sill)block(F,wa-.06,wb+.06,wy0-.05,wy0,0,.09,0xa9a7a1);
  };
  const level=f=>BASE+f*FLOOR,TOP=level(4),SHEETS=[0x7d4a3c,0x8b9298,0x9aa3a8,0x6f7f86,0xb9b5aa,0x8a6a4a,0x74808a];
  // Balcony of a storey: every tenant made their own.
  const balcony=(F,c,y)=>{
   const a=c-1.35,b=c+1.35,d=1.05,t=r(),hex=pick(SHEETS);block(F,a,b,y-.13,y+.02,0,d,0x8f8a82);
   if(t<.32){   // glazed: panels below, a band of windows, a small roof
    const wall=pick([0xaeb9c6,0xd9d8d2,0xc3c7c6,0x9fa7a4,0xc8bda6]);block(F,a,b,y,y+1.02,0,d,wall);
    for(const [x0,x1] of [[a,a+.06],[b-.06,b]])block(F,x0,x1,y+1.02,y+2.35,0,d,wall);
    const n=3+Math.floor(r()*2);plate(F,a+.06,b-.06,y+1.02,y+2.2,d-.05,0xffffff,GLASS,r()*97);for(let i=0;i<=n;i++){const x=a+(b-a-.07)*i/n;block(F,x,x+.07,y+1.02,y+2.2,d-.06,d,0xe6e5e0)}
    block(F,a-.05,b+.05,y+2.2,y+2.34,0,d+.08,wall);
   }else{       // open: metal sheet or bars
    if(t<.8){block(F,a,b,y+.06,y+1.02,d-.04,d,hex);block(F,a,a+.04,y+.06,y+1.02,0,d,hex);block(F,b-.04,b,y+.06,y+1.02,0,d,hex)}
    else{for(let i=0;i<=12;i++){const x=a+(b-a-.03)*i/12;block(F,x,x+.03,y,y+1,d-.04,d-.01,0x4c4f50)}block(F,a,b,y+.98,y+1.04,d-.06,d,0x4c4f50)}
    if(r()<.4)block(F,a+.2,a+1.1,y,y+.7+r()*.5,.1,.6,pick(SHEETS));
   }
  };
  const long=(F,entrances)=>{
   const n=Math.round(F.len/3.15),cw=F.len/n;plate(F,0,F.len,0,BASE,0,o.plinth||0x9a8f86,o.plinth?BRICK:PLAIN);plate(F,0,F.len,TOP,H,0,o.brick,BRICK);
   for(let c=0;c<n;c++)for(let f=0;f<4;f++){
    const a=c*cw,b=a+cw,m=(a+b)/2,y=level(f),k=c%6,stair=entrances&&k===2,bal=k===0||k===4;
    if(stair&&f===0){   // entrance: door under a canopy
     plate(F,a,m-.6,y,y+FLOOR,0,o.brick,BRICK);plate(F,m+.6,b,y,y+FLOOR,0,o.brick,BRICK);plate(F,m-.6,m+.6,y+1.5,y+FLOOR,0,o.brick,BRICK);
     plate(F,m-.6,m+.6,y-.0,y+1.5,.01,0x4b3b34);plate(F,m-.6,m+.6,.1,y,.02,0x4b3b34);block(F,m-1.2,m+1.2,y+1.75,y+1.87,0,1.7,0x9d9b95);
     for(const q of [m-1.1,m+1.02])block(F,q,q+.08,0,y+1.75,1.5,1.58,0x5b5a57);block(F,m-1,m+1,0,.14,0,1.5,0x9a968e);
    }else if(stair)hole(F,a,b,y,y+FLOOR,[m-.5,m+.5,y+.2,y+1.5],{bars:1});
    else if(bal&&f>0){hole(F,a,b,y,y+FLOOR,[m-1,m+1,y+.12,y+2.3],{bars:2,sill:false});balcony(F,m,y)}
    else{const w=k%2?.62:.72;hole(F,a,b,y,y+FLOOR,[m-w,m+w,y+.85,y+2.35]);
     if(r()<.13)block(F,m+w+.08,m+w+.85,y+.5,y+1.05,.02,.32,0xc9c9c4)}
   }
   for(let x=.25;x<F.len;x+=cw*6)block(F,x,x+.11,.3,H-.1,.03,.14,0x8b8d8c);   // downpipes
  };
  long(FACE.north,true);long(FACE.south,false);
  const blank=F=>{plate(F,0,W,0,BASE,0,o.plinth||0x9a8f86,o.plinth?BRICK:PLAIN);plate(F,0,W,BASE,H,0,o.brick,BRICK)};
  blank(FACE.back);const F=FACE.street;
  if(o.end==='windows'){   // two rows of windows, a door and light plaster below them
   plate(F,0,W,0,BASE,0,0x9b8b80);plate(F,0,W,TOP,H,0,o.brick,BRICK);
   const c=[0,W*.37,W*.6,W],mid=[W*.25,W*.48];
   for(let f=0;f<4;f++){const y=level(f);plate(F,c[2],c[3],y,y+FLOOR,0,o.brick,BRICK);
    for(const i of [0,1])if(f||!i)hole(F,c[i],c[i+1],y,y+FLOOR,[mid[i]-.72,mid[i]+.72,y+.85,y+2.35]);else plate(F,c[1],c[2],y,y+FLOOR,0,o.brick,BRICK)}
   plate(F,W*.4,W,.1,level(1)-.35,.03,0xd3ab97);plate(F,mid[1]-.75,mid[1]+.75,.15,2.6,.05,0x26292c);plate(F,mid[1]-.6,mid[1]-.05,.5,2.4,.06,0xffffff,GLASS,3);plate(F,mid[1]+.05,mid[1]+.6,.5,2.4,.06,0xffffff,GLASS,4);
   block(F,mid[1]-1.3,mid[1]+1.3,2.8,2.92,0,1.1,0x54585a);block(F,mid[1]-1.1,mid[1]+1.1,0,.15,0,1.3,0x9a968e);
  }else blank(F);
  if(o.end==='shop'){   // boards without names, a door between them, a dark canopy
   plate(F,W*.36,W*.64,.35,3,.06,0xe9ecec);plate(F,W*.36,W*.64,.35,.8,.07,0x2f9a94);plate(F,W*.55,W*.62,1.3,2.5,.07,0x2f86b8);plate(F,W*.38,W*.5,2.5,2.7,.07,0x5d7f8c);plate(F,W*.38,W*.48,2.1,2.2,.07,0x9fb0b6);plate(F,W*.38,W*.49,1.7,1.8,.07,0x9fb0b6);
   plate(F,W*.65,W*.8,.2,3,.05,0xb9bdbd);plate(F,W*.69,W*.77,.25,2.5,.06,0xffffff,GLASS,8);plate(F,W*.82,W*.985,.35,3,.06,0xe9ecec);plate(F,W*.86,W*.94,1.5,2.5,.07,0x3c7fa8);plate(F,W*.84,W*.965,.7,.9,.07,0x9fb0b6);
   block(F,W*.52,W*.99,3.05,3.5,0,1.25,0x3a3634);block(F,W*.64,W*.82,0,.18,0,1.4,0x9a968e);
  }

  // Hip roof with wide eaves
  const E=.75,R=3.1,I=W*.46,mid=W/2,yE=H-.12,yR=H+R,run=Math.hypot(mid+E,yR-yE),slate=0xa5a095,red=0x74403b;
  const ridge0=[I,yR,mid],ridge1=[L-I,yR,mid],kindF=o.rust?RUST:SLATE,hexF=o.rust?red:slate;
  for(const [e,out] of [[-E,[0,1,-1]],[W+E,[0,1,1]]]){
   const A=[-E,yE,e],B1=[L+E,yE,e],M=[I,yE,e];
   poly([A,M,ridge0],out,hexF,kindF,[[-E,0],[I,0],[I,run]]);
   poly([M,B1,ridge1,ridge0],out,slate,SLATE,[[I,0],[L+E,0],[L-I,run],[I,run]]);
   box(-E,L+E,yE-.2,yE-.02,e<0?e:e-.05,e<0?e+.05:e,0x5a4a40);
  }
  poly([[-E,yE,-E],[-E,yE,W+E],ridge0],[-1,1,0],hexF,kindF,[[-E,0],[W+E,0],[mid,run]]);poly([[L+E,yE,-E],[L+E,yE,W+E],ridge1],[1,1,0],slate,SLATE,[[-E,0],[W+E,0],[mid,run]]);
  for(const a of [-E,L+E-.05])box(a,a+.05,yE-.2,yE-.02,-E,W+E,0x5a4a40);
  poly([[-E,yE-.19,-E],[L+E,yE-.19,-E],[L+E,yE-.19,W+E],[-E,yE-.19,W+E]],[0,-1,0],0x6b5a4e);
  box(I-.1,L-I+.1,yR-.06,yR+.07,mid-.16,mid+.16,o.rust?0x6b3a34:0x77736c);
  // Rows of brick chimneys, aerials, dishes, hatches of the loft
  const brick=0x7d5140;let side=1;
  for(let a=I-.6;a<L-I+2;a+=6.2+r()*2.4,side=-side){
   const w=1.5+r()*1.7,b=mid+side*(1.1+r()*.8),h=yR+.55+r()*.75;box(a-w/2,a+w/2,H+.9,h,b-.45,b+.45,brick,BRICK);box(a-w/2-.07,a+w/2+.07,h,h+.12,b-.52,b+.52,0x6b625a);
   if(r()<.7){const m=a+(r()-.5)*2,z=mid-side*.6,t=yR+1.8+r()*1.6;box(m,m+.045,yR-.6,t,z,z+.045,0x55585a);box(m-.5,m+.55,t-.3,t-.26,z,z+.04,0x55585a)}
  }
  for(let i=0;i<3;i++){   // hatch: a small gable standing on the slope
   const a=I+3+(L-2*I-6)*(i+.5)/3,q=i%2?1:-1,b=mid+q*(mid*.62),y0=H+R*.28,t=y0+1.25;
   box(a-.7,a+.7,y0-.5,t,Math.min(b,mid+q*1.8),Math.max(b,mid+q*1.8),0x6a5648);
   for(const w of [-1,1])poly([[a,t+.5,b+q*.2],[a,t+.5,mid+q*1.2],[a+w*.95,t-.08,mid+q*1.2],[a+w*.95,t-.08,b+q*.2]],[w,1,0],slate,SLATE);
   poly([[a-.7,t,b],[a+.7,t,b],[a,t+.45,b]],[0,0,q],0x6a5648);
  }
  for(let i=0;i<4;i++){   // dishes look south
   const a=I+(L-2*I)*r(),b=mid+(r()-.5)*2,y=yR+.75,c=[];for(let j=0;j<12;j++)c.push([a+Math.cos(j*Math.PI/6)*.45,y+Math.sin(j*Math.PI/6)*.45,b-Math.sin(j*Math.PI/6)*.15]);
   poly(c,[0,.3,1],0xc7c8c6);poly(c,[0,-.3,-1],0x9a9b9a);box(a-.03,a+.03,yR-.5,y,b-.05,b,0x55585a);
  }
 }
 const g=new THREE.BufferGeometry();for(const [k,a,n] of [['position',P,3],['normal',N,3],['color',C,3],['aB',B,4]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));
 const m=new THREE.Mesh(g,brickSurface());m.name='brick blocks across the street';m.castShadow=m.receiveShadow=true;return m;
}
