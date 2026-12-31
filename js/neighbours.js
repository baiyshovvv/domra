// Houses round the complex as real geometry: windows sunk into the walls, frames, sills, tiled and sheet roofs with eaves, bays,
// balconies, dormers, attics, sheds under sheet iron. Outlines are OSM. KNOWN — houses seen on the owner's drone film (2026-12-30): shape,
// number of storeys and colours by that film, matched to the outlines by eye. All others are invented in the manner of their neighbours.
import * as THREE from 'three';
import {brickSurface,PLAIN,BRICK,SLATE,GLASS,TILE,SHEET,PLASTER} from './real-houses.js';

const BURGUNDY=0x65393a,BROWN=0x51423c,GRAPHITE=0x474a4f,MINT=0x77978a,WHITE=0xc9ccca,RED=0x8f5a56,NAVY=0x3a434f,RUST=0x7a5546,ASBESTOS=0x9b958a;
const KNOWN={
 106655322:{floors:3,fh:3.1,wall:0xd6c9ae,kind:PLASTER,roof:'hip',rise:2.2,cover:TILE,tint:0x7d4347,bands:0xeee6d6},                                // Toktonalieva 105 (2GIS 2026), its look is invented
 106669114:{floors:3,fh:3.3,wall:0xb5a78c,kind:PLASTER,top:0xb98d74,roof:'flat',bay:true,bands:0xa39a8a,wide:true,frame:0x5b4637},            // three storeys with a round bay
 106669111:{floors:4,fh:3.3,wall:0x4b4e54,kind:PLASTER,roof:'flat',frame:0x24272b,narrow:true},                                                // dark grey cube
 106655440:{floors:2,wall:0xd9d3c6,kind:PLASTER,roof:'hip',rise:3.2,cover:TILE,tint:0x7d4347,front:true,sheds:4},                                    // by tower Б: hip roof, grey and white sheds round it
 106669162:{floors:2,wall:0xdcbfb4,kind:PLASTER,roof:'flat',bands:0xe9ddd4},                                                                     // pink, flat roof
 106669049:{floors:2,wall:0xe2c4bc,kind:PLASTER,roof:'gable',rise:.9,cover:SHEET,tint:WHITE,porch:0xb9c9d6},                                      // pink under white sheets, pale blue annexe
 106669165:{floors:2,wall:0xd9cfb8,kind:PLASTER,roof:'hip',cover:TILE,tint:GRAPHITE},
 106669103:{floors:1,wall:0xb9a98f,kind:PLASTER,roof:'gable',cover:SHEET,tint:0xaaa58f},
 106669096:{floors:1,wall:0xc7bda9,kind:BRICK,roof:'gable',cover:SLATE,tint:ASBESTOS},
 106669064:{floors:1,wall:0xe3dfd5,kind:PLASTER,roof:'hip',cover:TILE,tint:BURGUNDY},
 106669117:{floors:2,wall:0xebe7dc,kind:PLASTER,roof:'hip',cover:SHEET,tint:0xa89a97,front:true,quoins:0xb9a489},                                // white, faded red and white roof with gables
 106669168:{floors:2,wall:0xddd2b4,kind:PLASTER,roof:'hip',cover:TILE,tint:BROWN,loggia:true,bands:0xefe9da},                                     // cream with columns, brown roof
 106669112:{floors:2,fh:3.7,wall:0xeeede8,kind:PLASTER,roof:'hip',rise:1.6,cover:SHEET,tint:WHITE,bands:0xffffff,quoins:0xffffff,arch:true},       // large white house with arched windows
 106669127:{floors:1,wall:0xa97e68,kind:BRICK,roof:'hip',cover:TILE,tint:0x7c4b3c},
 176765152:{floors:3,fh:3,wall:0xb98a7e,kind:PLASTER,roof:'hip',rise:1.8,cover:TILE,tint:RED},                                                     // terracotta with a red roof
 106669110:{floors:2,wall:0xe9e5dc,kind:PLASTER,roof:'hip',rise:1.5,cover:TILE,tint:RED,wide:true},
 106669163:{floors:2,fh:3.3,wall:0xddd0ab,kind:PLASTER,roof:'hip',rise:3.4,cover:TILE,tint:MINT,front:true},                                       // mint roof
 106669156:{floors:3,fh:3,wall:0xd6c6b9,kind:PLASTER,roof:'hip',rise:3.6,cover:TILE,tint:0x686272,front:true},                                     // violet roof
 106669130:{floors:2,fh:3.2,wall:0xe6e6e2,kind:PLASTER,roof:'attic',tint:NAVY},                                                                     // white with a dark blue attic
 87367186:{floors:3,fh:3.2,wall:0xd9d0bd,kind:PLASTER,roof:'hip',rise:2.4,cover:TILE,tint:0x5a4a44,bands:0xefe9da}};
const WALLS=[[0xe6e1d5,PLASTER],[0xe9e6de,PLASTER],[0xd8c8a8,PLASTER],[0xddc3b6,PLASTER],[0xc9ccc9,PLASTER],[0xb88f74,BRICK],[0xa5705a,BRICK],[0xc6a983,BRICK],[0xe2d8bd,PLASTER],[0xb9b4a8,PLASTER]];
const ROOFS=[[BURGUNDY,TILE],[BROWN,TILE],[GRAPHITE,TILE],[0x7c4b3c,TILE],[0x5b4037,TILE],[ASBESTOS,SLATE],[ASBESTOS,SLATE],[0xb4b8b8,SHEET],[RUST,SHEET],[0x5e6d63,TILE],[RED,TILE],[NAVY,TILE],[0x8d9aa3,SHEET]];
const FRAMES=[0xeeeeea,0xeeeeea,0xeeeeea,0x5a4033,0x3a3d40],SHEDS=[0xb7bbba,0x9aa3a6,0x8b6b58,0xa8a18f,0x7f94a3,0xc4c4bf];

/** Largest rectangles of an outline in the frame of its longest wall: [{o,u,v,L,W}], the main body first. */
function bodies(p){
 let k=0,best=0;p.forEach((a,i)=>{const b=p[(i+1)%p.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l>best){best=l;k=i}});
 const a=p[k],b=p[(k+1)%p.length],u=[(b[0]-a[0])/best,(b[1]-a[1])/best],v=[-u[1],u[0]],q=p.map(([x,z])=>[(x-a[0])*u[0]+(z-a[1])*u[1],(x-a[0])*v[0]+(z-a[1])*v[1]]);
 const axis=j=>{const l=[];for(const t of q.map(w=>w[j]).sort((x,y)=>x-y))if(!l.length||t-l.at(-1)>.9)l.push(t);return l},us=axis(0),vs=axis(1);
 const inside=(x,y)=>{let c=false;for(let i=0,j=q.length-1;i<q.length;j=i++)if((q[i][1]>y)!==(q[j][1]>y)&&x<(q[j][0]-q[i][0])*(y-q[i][1])/(q[j][1]-q[i][1])+q[i][0])c=!c;return c};
 const free=us.slice(1).map((x,i)=>vs.slice(1).map((y,j)=>inside((us[i]+x)/2,(vs[j]+y)/2))),out=[];
 for(let n=0;n<3;n++){
  let r=null,area=n?12:0;
  for(let i=0;i<us.length-1;i++)for(let j=0;j<vs.length-1;j++)for(let m=i+1;m<us.length;m++)for(let w=j+1;w<vs.length;w++){
   const s=(us[m]-us[i])*(vs[w]-vs[j]);if(s<=area||Math.min(us[m]-us[i],vs[w]-vs[j])<2.5)continue;
   let ok=true;for(let x=i;x<m&&ok;x++)for(let y=j;y<w;y++)if(!free[x][y]){ok=false;break}if(ok){area=s;r=[i,m,j,w]}}
  if(!r)break;for(let x=r[0];x<r[1];x++)for(let y=r[2];y<r[3];y++)free[x][y]=false;
  // Long side along u: the roofs count on it.
  const x0=us[r[0]],y0=vs[r[2]],L=us[r[1]]-x0,W=vs[r[3]]-y0,o=[a[0]+u[0]*x0+v[0]*y0,a[1]+u[1]*x0+v[1]*y0];
  out.push(L>=W?{o,u,v,L,W}:{o,u:v,v:u,L:W,W:L});
 }
 return out;
}

/** list: [{id,p}] of low houses, blocked(x,z) — no shed here, clear(x,z) — metres to the nearest street. → one mesh. */
export function createNeighbours(list,blocked,clear){
 const P=[],N=[],C=[],B=[],rgb=new Map(),color=h=>{if(!rgb.has(h))rgb.set(h,new THREE.Color(h).toArray());return rgb.get(h)},sheds=[];
 let s=1;const r=()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296},pick=a=>a[Math.floor(r()*a.length)];
 // Tools in the frame of one body: a — along, y — up, b — across.
 const frame=({o,u,v,L,W},seed)=>{
  const at=(a,y,b)=>[o[0]+u[0]*a+v[0]*b,y,o[1]+u[1]*a+v[1]*b];
  const poly=(pts,out,hex,kind=PLAIN,uv=null,sd=seed)=>{
   const q=pts.map(t=>at(...t)),e=[0,1,2].map(i=>q[1][i]-q[0][i]),f=[0,1,2].map(i=>q[2][i]-q[0][i]);
   let n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];const l=Math.hypot(...n)||1;n=n.map(t=>t/l);
   const flip=n[0]*(u[0]*out[0]+v[0]*out[2])+n[1]*out[1]+n[2]*(u[1]*out[0]+v[1]*out[2])<0;if(flip)n=n.map(t=>-t);
   const c=color(hex);for(let i=1;i<q.length-1;i++)for(const j of flip?[0,i+1,i]:[0,i,i+1]){P.push(...q[j]);N.push(...n);C.push(...c);B.push(...(uv?uv[j]:[pts[j][0]+pts[j][2],pts[j][1]]),kind,sd)}
  };
  const box=(a0,a1,y0,y1,b0,b1,hex,kind=PLAIN)=>{
   poly([[a0,y0,b0],[a0,y0,b1],[a0,y1,b1],[a0,y1,b0]],[-1,0,0],hex,kind);poly([[a1,y0,b0],[a1,y0,b1],[a1,y1,b1],[a1,y1,b0]],[1,0,0],hex,kind);
   poly([[a0,y0,b0],[a1,y0,b0],[a1,y1,b0],[a0,y1,b0]],[0,0,-1],hex,kind);poly([[a0,y0,b1],[a1,y0,b1],[a1,y1,b1],[a0,y1,b1]],[0,0,1],hex,kind);
   poly([[a0,y1,b0],[a1,y1,b0],[a1,y1,b1],[a0,y1,b1]],[0,1,0],hex);if(y0>.3)poly([[a0,y0,b0],[a1,y0,b0],[a1,y0,b1],[a0,y0,b1]],[0,-1,0],hex);
  };
  const faces=[{len:L,to:(t,y,d)=>[t,y,-d],n:[0,0,-1],a:[1,0,0]},{len:L,to:(t,y,d)=>[t,y,W+d],n:[0,0,1],a:[1,0,0]},{len:W,to:(t,y,d)=>[-d,y,t],n:[-1,0,0],a:[0,0,1]},{len:W,to:(t,y,d)=>[L+d,y,t],n:[1,0,0],a:[0,0,1]}];
  const plate=(F,a,b,y0,y1,d,hex,kind=PLAIN,sd)=>{if(b-a>.005&&y1-y0>.005)poly([F.to(a,y0,d),F.to(b,y0,d),F.to(b,y1,d),F.to(a,y1,d)],F.n,hex,kind,kind===GLASS?[[0,0],[1,0],[1,1],[0,1]]:[[a,y0],[b,y0],[b,y1],[a,y1]],sd)};
  const block=(F,a,b,y0,y1,d0,d1,hex,kind)=>{const p=F.to(a,y0,d0),q=F.to(b,y1,d1);box(Math.min(p[0],q[0]),Math.max(p[0],q[0]),y0,y1,Math.min(p[2],q[2]),Math.max(p[2],q[2]),hex,kind)};
  return {at,poly,box,faces,plate,block,L,W};
 };
 // A cell of wall a…b × y0…y1 with a window in it.
 const window_=(T,F,a,b,y0,y1,[wa,wb,wy0,wy1],o,bars=1)=>{
  const w=(p,q,y,z)=>T.plate(F,p,q,y,z,0,o.wall,o.kind),D=-.16,rev=0xb5aa9b,A=F.a,neg=A.map(t=>-t),fr=o.frame,t=.07,f=D+.03;
  w(a,b,y0,wy0);w(a,b,wy1,y1);w(a,wa,wy0,wy1);w(wb,b,wy0,wy1);
  T.poly([F.to(wa,wy0,0),F.to(wa,wy0,D),F.to(wa,wy1,D),F.to(wa,wy1,0)],A,rev);T.poly([F.to(wb,wy0,0),F.to(wb,wy0,D),F.to(wb,wy1,D),F.to(wb,wy1,0)],neg,rev);
  T.poly([F.to(wa,wy1,0),F.to(wb,wy1,0),F.to(wb,wy1,D),F.to(wa,wy1,D)],[0,-1,0],rev);T.poly([F.to(wa,wy0,0),F.to(wb,wy0,0),F.to(wb,wy0,D),F.to(wa,wy0,D)],[0,1,0],rev);
  T.plate(F,wa,wb,wy0,wy1,D,0xffffff,GLASS,r()*97);
  T.plate(F,wa,wb,wy0,wy0+t,f,fr);T.plate(F,wa,wb,wy1-t,wy1,f,fr);T.plate(F,wa,wa+t,wy0,wy1,f,fr);T.plate(F,wb-t,wb,wy0,wy1,f,fr);
  for(let i=1;i<=bars;i++){const x=wa+(wb-wa)*i/(bars+1);T.plate(F,x-.03,x+.03,wy0,wy1,f,fr)}
  T.block(F,wa-.07,wb+.07,wy0-.06,wy0,0,.1,0xcfccc4);
  if(o.arch){const m=(wa+wb)/2,R=(wb-wa)/2+.12;for(let i=0;i<6;i++){const g=i/6*Math.PI,h=(i+1)/6*Math.PI,c=(q,k)=>F.to(m-Math.cos(q)*k,wy1+.02+Math.sin(q)*k*.62,.06);T.poly([c(g,R),c(h,R),c(h,R-.16),c(g,R-.16)],F.n,0xffffff);
   T.poly([F.to(m,wy1+.02,.03),c(g,R-.16),c(h,R-.16)],F.n,0x39424a)}}
  else if(o.bands)T.block(F,wa-.1,wb+.1,wy1+.02,wy1+.14,0,.07,o.bands);
 };
 // Slope of a roof from the eave p0–p1 up to the points top (from p1's side back to p0's).
 const slope=(T,p0,p1,top,out,o)=>{const d=[0,1,2].map(i=>p1[i]-p0[i]),l=Math.hypot(...d),e=d.map(t=>t/l),pts=[p0,p1,...top];
  T.poly(pts,out,o.tint,o.cover,pts.map(q=>{const w=[0,1,2].map(i=>q[i]-p0[i]),x=w[0]*e[0]+w[1]*e[1]+w[2]*e[2];return [x,Math.sqrt(Math.max(0,w[0]**2+w[1]**2+w[2]**2-x*x))]}))};
 const roof=(T,H,o,front)=>{
  const {L,W}=T,E=.55,mid=W/2,rise=o.rise??Math.min(3.2,W*(.24+.1*o.k)),drop=E*rise/(mid),yE=H-drop*.4,yR=H+rise,trim=o.cover===TILE?new THREE.Color(o.tint).multiplyScalar(.75).getHex():0x8b8d8b;
  const gut=(a0,a1,b0,b1)=>T.box(a0,a1,yE-.16,yE+.02,b0,b1,trim);
  if(o.roof==='flat'){
   for(const [a0,a1,b0,b1] of [[-.12,L+.12,-.12,.14],[-.12,L+.12,W-.14,W+.12],[-.12,.14,.14,W-.14],[L-.14,L+.12,.14,W-.14]])T.box(a0,a1,H,H+.55,b0,b1,o.bands||o.wall);
   T.poly([[0,H+.12,0],[L,H+.12,0],[L,H+.12,W],[0,H+.12,W]],[0,1,0],0x86847f);
   const a=L*(.2+.4*r()),b=W*(.25+.4*r());T.box(a,a+2.6,H,H+2.1,b,b+2.2,0xb7b2a8);for(let i=0;i<3;i++){const x=L*(.15+.7*r()),z=W*(.15+.7*r());T.box(x,x+.9,H+.1,H+.75,z,z+.4,0xcfcfcb)}
   return;
  }
  if(o.roof==='attic'){   // steep dark storey with windows, almost flat above
   const y=H+2.6,g=.75,A=[[-.35,H-.05,-.35],[L+.35,H-.05,-.35],[L+.35,H-.05,W+.35],[-.35,H-.05,W+.35]],U=[[g,y,g],[L-g,y,g],[L-g,y,W-g],[g,y,W-g]];
   for(let i=0;i<4;i++){const j=(i+1)%4;slope(T,A[i],A[j],[U[j],U[i]],[[0,.4,-1],[1,.4,0],[0,.4,1],[-1,.4,0]][i],{tint:o.tint,cover:TILE})}
   slope(T,U[0],U[1],[[L/2,y+.7,mid]],[0,1,-.1],{tint:o.tint,cover:TILE});slope(T,U[1],U[2],[[L/2,y+.7,mid]],[.1,1,0],{tint:o.tint,cover:TILE});slope(T,U[2],U[3],[[L/2,y+.7,mid]],[0,1,.1],{tint:o.tint,cover:TILE});slope(T,U[3],U[0],[[L/2,y+.7,mid]],[-.1,1,0],{tint:o.tint,cover:TILE});
   T.faces.forEach(F=>{const n=Math.max(1,Math.floor(F.len/3));for(let i=0;i<n;i++){const m=F.len*(i+.5)/n;T.block(F,m-.62,m+.62,H+.55,H+2.05,-.9,.1,0xe9e9e6);T.plate(F,m-.5,m+.5,H+.67,H+1.93,.115,0xffffff,GLASS,r()*97)}});
   T.box(-.4,L+.4,H-.2,H-.04,-.4,W+.4,0xdedcd6);return;
  }
  const I=o.roof==='hip'?Math.min(mid,L*.48):-E*.8,a0=I,a1=L-I,l0=-E,l1=L+E;
  if(o.roof==='hip'){
   slope(T,[l0,yE,-E],[l1,yE,-E],[[a1,yR,mid],[a0,yR,mid]],[0,1,-1],o);slope(T,[l0,yE,W+E],[l1,yE,W+E],[[a1,yR,mid],[a0,yR,mid]],[0,1,1],o);
   slope(T,[l0,yE,-E],[l0,yE,W+E],[[a0,yR,mid]],[-1,1,0],o);slope(T,[l1,yE,-E],[l1,yE,W+E],[[a1,yR,mid]],[1,1,0],o);gut(l0,l0+.08,-E,W+E);gut(l1-.08,l1,-E,W+E);
  }else{
   slope(T,[a0,yE,-E],[a1,yE,-E],[[a1,yR,mid],[a0,yR,mid]],[0,1,-1],o);slope(T,[a0,yE,W+E],[a1,yE,W+E],[[a1,yR,mid],[a0,yR,mid]],[0,1,1],o);
   for(const [x,q] of [[0,-1],[L,1]]){T.poly([[x,H,0],[x,H,W],[x,yR-.08,mid]],[q,0,0],o.gable||o.wall,o.kind);
    if(rise>1.6){T.plate(q<0?T.faces[2]:T.faces[3],mid-.4,mid+.4,H+.35,H+1.15,.03,0xffffff,GLASS,r()*97);T.plate(q<0?T.faces[2]:T.faces[3],mid-.47,mid+.47,H+.28,H+1.22,.02,o.frame)}
    const e=q<0?a0:a1;for(const [b,w] of [[-E,1],[W+E,-1]])T.poly([[e,yE-.14,b],[e,yE+.05,b],[e,yR+.05,mid],[e,yR-.14,mid]],[q,0,0],trim)}
  }
  gut(o.roof==='hip'?l0:a0,o.roof==='hip'?l1:a1,-E,-E+.08);gut(o.roof==='hip'?l0:a0,o.roof==='hip'?l1:a1,W+E-.08,W+E);
  T.poly([[l0,yE-.12,-E],[l1,yE-.12,-E],[l1,yE-.12,W+E],[l0,yE-.12,W+E]],[0,-1,0],0xa79c8c);
  if(a1-a0>.4)T.box(a0,a1,yR-.05,yR+.07,mid-.13,mid+.13,trim);
  // Gable over the front, dormers: both stand on the long slopes.
  const gable=(c,w,q,base,h,depth)=>{const b0=q<0?depth:W-depth,on=t=>H+(yR-H)*(1-Math.abs(t-mid)/mid),y=base,b=q<0?b0:b0,back=q<0?mid*.98:W-mid*.98;
   T.poly([[c-w,on(b)-.3,b],[c+w,on(b)-.3,b],[c+w,y,b],[c-w,y,b]],[0,0,q],o.wall,o.kind);T.poly([[c-w,y,b],[c+w,y,b],[c,y+h,b]],[0,0,q],o.wall,o.kind);
   for(const k of [-1,1]){slope(T,[c+k*(w+.25),y-.12,b+q*.3],[c+k*(w+.25),y-.12,back],[[c,y+h+.06,back],[c,y+h+.06,b+q*.3]],[k,1,0],o);T.poly([[c+k*w,on(b)-.3,b],[c+k*w,y,b],[c+k*w,y,back]],[k,0,0],o.wall,o.kind)}
   const F=q<0?{to:(t,z,d)=>[t,z,b-d],n:[0,0,-1]}:{to:(t,z,d)=>[t,z,b+d],n:[0,0,1]},g=Math.min(.6,w*.55),z=Math.max(on(b)+.15,y-1.15);
   T.plate(F,c-g-.07,c+g+.07,z-.07,y+.25,.02,o.frame);T.plate(F,c-g,c+g,z,y+.18,.035,0xffffff,GLASS,r()*97)};
  const q=front===0?-1:1;
  if(o.front)gable(L*(.3+.4*(o.k>.5)),Math.min(2,L*.2),q,Math.min(H+rise*.35,yR-1.4),Math.min(1.5,rise*.62),.05);
  else if(rise>2&&r()<.35&&L>8)for(const t of L>12?[.33,.67]:[.5])gable(L*t,.8,q,H+rise*.52,.6,mid*.3);
  const x=L*(.25+.5*r()),z=mid+(r()-.5)*mid;T.box(x,x+.55,H+rise*.3,yR+.7,z,z+.55,0x8c5b49,BRICK);T.box(x-.07,x+.62,yR+.7,yR+.8,z-.07,z+.62,0x77706a);
  if(r()<.5){const a=L*r()*.8+.5,c=[];for(let j=0;j<8;j++)c.push([a+Math.cos(j*Math.PI/4)*.42,yR+.6+Math.sin(j*Math.PI/4)*.42,mid]);T.poly(c,[0,0,1],0xc9cac8);T.poly(c,[0,0,-1],0x9a9b9a);T.box(a-.03,a+.03,yR-.2,yR+.6,mid+.02,mid+.07,0x55585a)}
 };
 const shed=(o,u,v,L,W)=>{   // lean-to under sheet iron, high side at b=0
  const T=frame({o,u,v,L,W},r()*50),h1=2.5+r()*.5,h0=h1+.5+W*.08,tint=pick(SHEDS),open=r()<.3,wall=pick([0xd5cfc2,0xb9ab95,0xa67c66,0xc3c6c4]),kind=wall===0xa67c66?BRICK:PLASTER;
  slope(T,[-.25,h1-.05,W+.3],[L+.25,h1-.05,W+.3],[[L+.25,h0+.02,0],[-.25,h0+.02,0]],[0,1,.2],{tint,cover:SHEET});T.poly([[-.25,h1-.1,W+.3],[L+.25,h1-.1,W+.3],[L+.25,h0-.03,0],[-.25,h0-.03,0]],[0,-1,0],0x8b8478);
  if(open){for(let i=0;i<=2;i++){const a=(L-.1)*i/2;T.box(a,a+.1,0,h1,W-.1,W,0x6d6a64)}return}
  for(const [a,q] of [[0,-1],[L,1]])T.poly([[a,0,0],[a,0,W],[a,h1,W],[a,h0,0]],[q,0,0],wall,kind);
  const F=T.faces[1];T.plate(F,0,L,0,h1,0,wall,kind);T.plate(F,L*.12,L*.12+.95,.05,2.05,.02,pick([0x5b4033,0x6f7d84,0x4a5a4c]));
  if(L>3.4){T.plate(F,L*.55-.07,L*.55+1.17,.93,2.02,.02,0xe7e6e1);T.plate(F,L*.55,L*.55+1.1,1,1.95,.035,0xffffff,GLASS,r()*97)}
 };
 for(const {id,p} of list){
  s=id>>>0;r();r();const parts=bodies(p);if(!parts.length)continue;
  const area=parts[0].L*parts[0].W,[wall,kind]=pick(WALLS),[tint,cover]=pick(ROOFS),k=r(),poor=cover===SLATE||cover===SHEET;
  const o={floors:poor&&k<.6||area<60?1:k>.93?3:2,fh:3,wall,kind,tint,cover,roof:r()<.07&&!poor?'attic':r()<(poor?.25:.72)?'hip':r()<.12?'flat':'gable',front:!poor&&r()<.3,frame:pick(FRAMES),
   bands:!poor&&r()<.45?0xeee9dd:0,quoins:!poor&&r()<.2?0xcbb99a:0,loggia:!poor&&r()<.18,k,...KNOWN[id]};
  parts.forEach((q,index)=>{
   const T=frame(q,s%61),floors=index?Math.max(1,o.floors-1):o.floors,H=.45+floors*o.fh,{L,W}=q;
   // The front looks to the nearest street.
   const near=T.faces.map(F=>{const t=T.at(...F.to(F.len/2,0,2));return clear(t[0],t[2])}),front=near[0]<=near[1]?0:1;
   T.faces.forEach((F,fi)=>{
    T.plate(F,0,F.len,-.1,.45,.04,0x8f877c);
    const n=Math.max(1,Math.floor(F.len/(o.narrow?2.4:o.wide?4:3))),cw=F.len/n,door=!index&&fi===front?Math.floor(n/2):-1;
    for(let c=0;c<n;c++)for(let f=0;f<floors;f++){
     const a=c*cw,b=a+cw,m=(a+b)/2,y=.45+f*o.fh,y1=y+o.fh,style=f===o.floors-1&&o.top?{...o,wall:o.top,kind:BRICK}:o;
     if(c===door&&f===0){
      T.plate(F,a,m-.55,y,y1,0,o.wall,o.kind);T.plate(F,m+.55,b,y,y1,0,o.wall,o.kind);T.plate(F,m-.55,m+.55,y+2.15,y1,0,o.wall,o.kind);T.plate(F,m-.55,m+.55,y,y+2.15,-.05,pick([0x4b3328,0x5f4636,0x3d4245]));
      T.block(F,m-1.1,m+1.1,0,.3,0,1.2,0xa9a59c);T.block(F,m-1.2,m+1.2,y+2.45,y+2.55,0,1.4,o.roof==='flat'?0x6b6d6c:o.tint);for(const x of [m-1.08,m+.98])T.block(F,x,x+.1,.3,y+2.45,1.2,1.3,0xe3dfd6);
     }else if(cw>1.7&&r()>(fi===front?.04:.22)){
      const w=Math.min(cw*.36,o.narrow?.55:o.wide?1.35:.75+.25*(o.k>.6)),low=o.narrow?.9:.85;window_(T,F,a,b,y,y1,[m-w,m+w,y+low,Math.min(y1-.45,y+low+1.5)],style,w>1?2:1);
      if(r()<.12)T.block(F,m+w+.06,m+w+.8,y+.4,y+.92,.02,.3,0xd5d5d0);
     }else T.plate(F,a,b,y,y1,0,style.wall,style.kind);
    }
    if(o.bands)for(let f=1;f<=floors;f++)T.block(F,-.06,F.len+.06,.45+f*o.fh-.16,.45+f*o.fh,0,.1,o.bands);
    if(o.quoins)for(let y=.45;y<H-.5;y+=.62)for(const x of [0,F.len-.42])T.block(F,x,x+.42,y,y+.46,0,.045,o.quoins);
    if(o.roof!=='flat')for(const x of [.12,F.len-.22])T.block(F,x,x+.1,.3,H-.1,.03,.13,0x9b9d9b);
    if(!index&&fi===front&&floors>1){
     const m=(door+.5)*cw,y=.45+o.fh;
     if(o.loggia){const w=Math.min(F.len*.32,3);T.block(F,m-w,m+w,y-.18,y,0,1.7,0xe6e0d0);T.block(F,m-w,m+w,H-.22,H,0,1.7,0xe6e0d0);for(const x of [m-w,m-w/3,m+w/3,m+w])T.block(F,x-.13,x+.13,.1,H-.2,1.42,1.68,0xefe9da);
      for(let x=m-w;x<m+w;x+=.28)T.block(F,x,x+.07,y,y+.85,1.55,1.62,0xe6e0d0);T.block(F,m-w,m+w,y+.85,y+.95,1.48,1.68,0xe6e0d0)}
     else if(r()<.4){T.block(F,m-1.4,m+1.4,y-.14,y,0,1.1,0xb9b4a8);for(let x=m-1.4;x<=m+1.36;x+=.2)T.block(F,x,x+.03,y,y+.95,1.03,1.06,0x33363a);T.block(F,m-1.4,m+1.4,y+.95,y+1,1.01,1.08,0x33363a)}
    }
   });
   if(o.bay&&!index){   // round bay on the corner towards the crossing: glass between columns, a slab at every storey
    const e=T.faces.length&&[[0,0],[L,0],[L,W],[0,W]].map(c=>{const t=T.at(c[0],0,c[1]);return [t[0]+t[2],c]}).sort((x,y)=>x[0]-y[0])[0][1].map((t,i)=>t?[L,W][i]-1:1),R=2.5,M=16;
    for(let i=0;i<M;i++){const g=i/M*6.2832,h=(i+1)/M*6.2832,p0=[e[0]+Math.cos(g)*R,e[1]+Math.sin(g)*R],p1=[e[0]+Math.cos(h)*R,e[1]+Math.sin(h)*R],n=[Math.cos((g+h)/2),0,Math.sin((g+h)/2)];
     const strip=(y0,y1,hex,kn)=>T.poly([[p0[0],y0,p0[1]],[p1[0],y0,p1[1]],[p1[0],y1,p1[1]],[p0[0],y1,p0[1]]],n,hex,kn,kn===GLASS?[[0,0],[1,0],[1,1],[0,1]]:[[i,y0],[i+1,y0],[i+1,y1],[i,y1]],i*3.1);
     for(let f=0;f<o.floors;f++){const y=.45+f*o.fh;strip(f?y:-.05,y+.75,o.wall,PLASTER);strip(y+.75,y+2.7,0xffffff,GLASS);strip(y+2.7,y+o.fh,0xe3dccb);if(!(i%2))T.box(p0[0]-.11,p0[0]+.11,y+.75,y+2.7,p0[1]-.11,p0[1]+.11,0xe3dccb)}
     T.poly([[e[0],H+.35,e[1]],[p0[0]*1.0,H+.35,p0[1]],[p1[0],H+.35,p1[1]]],[0,1,0],0x86847f);strip(H,H+.35,0xe3dccb)}
   }
   roof(T,H,index?{...o,roof:o.roof==='attic'?'flat':o.roof,front:false,rise:o.rise&&Math.min(o.rise,1.6)}:o,front);
   if(o.porch&&!index){const F=T.faces[front?0:1],w=Math.min(5,L*.6);T.block(F,.4,.4+w,0,3.1,0,2.6,o.porch,PLASTER);T.block(F,.2,.6+w,3.1,3.25,0,2.8,0xe2e4e3);for(const x of [1,2.8])T.plate(F,x,x+1.2,1,2.3,2.62,0xffffff,GLASS,r()*97)}
  });
  // Sheds, summer kitchens and car ports against the walls
  const q=parts[0];let want=o.sheds??Math.floor(r()*3.2);
  for(let i=0;i<9&&want>0;i++){
   const side=Math.floor(r()*4),len=side<2?q.L:q.W,L=Math.min(len,3.2+r()*4.5),W=2.6+r()*2,t=(len-L)*r(),{o:c,u,v}=q,g=(a,b)=>[c[0]+u[0]*a+v[0]*b,c[1]+u[1]*a+v[1]*b],m=v.map(x=>-x),w=u.map(x=>-x);
   const [oo,uu,vv]=[[g(t,-.06),u,m],[g(t,q.W+.06),u,v],[g(-.06,t),v,w],[g(q.L+.06,t),v,u]][side];
   const pt=(a,b)=>[oo[0]+uu[0]*a+vv[0]*b,oo[1]+uu[1]*a+vv[1]*b];let ok=true;
   for(const a of [0,L/2,L])for(const b of [.8,W/2,W+.3]){const z=pt(a,b);if(blocked(...z)||sheds.some(e=>Math.hypot(e[0]-z[0],e[1]-z[1])<2.6)){ok=false;break}}
   if(!ok)continue;for(const a of [0,L/2,L])for(const b of [.8,W])sheds.push(pt(a,b));shed(oo,uu,vv,L,W);want--;
  }
 }
 // Kiosk and shop on the corner across Токтоналиева (seen on the film)
 for(const [x,z,L,W,h,hex,tint] of [[-79,-71,8,4,2.9,0xcdbf97,0x8a8578],[-80,-63.5,6,4,3.6,0xe4e3dd,0x8a4a45]]){
  const T=frame({o:[x,z],u:[1,0],v:[0,1],L,W},7);T.box(0,L,0,h,0,W,hex,PLASTER);T.box(-.3,L+.3,h,h+.18,-.3,W+.3,tint);const F=T.faces[3];T.plate(F,.5,1.5,.1,2.2,.03,0x3b3f42);T.plate(F,1.9,W-.4,.9,2.2,.03,0xffffff,GLASS,4);
 }
 const g=new THREE.BufferGeometry();for(const [k,a,n] of [['position',P,3],['normal',N,3],['color',C,3],['aB',B,4]])g.setAttribute(k,new THREE.Float32BufferAttribute(a,n));
 const m=new THREE.Mesh(g,brickSurface());m.name='houses round the complex';m.castShadow=m.receiveShadow=true;return m;
}
