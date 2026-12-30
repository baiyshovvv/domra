// Furniture of the roof terrace (js/podium-roof.js) after render-09: weathered teak frames with soft grey cushions, a low slatted
// table, a dining set with lanterns, sun loungers, woven cocoon chairs, aluminium pergolas with a timber soffit, planters and pots.
// Everything is drawn here, no models. All pieces of one material are one mesh: five draw calls for the whole terrace.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {softCutout} from './season.js';

const rng=seed=>()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
const canvas=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return c};
const texture=(c,color)=>{const t=new THREE.CanvasTexture(c);if(color)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t};

// ── Surfaces
function woodCanvas(){   // grain along u: 1.2 m, 0.3 m across
 const r=rng(515);
 return canvas(1024,256,(g,W,H)=>{
  g.fillStyle='#b39a80';g.fillRect(0,0,W,H);
  for(let i=0;i<26;i++){const y=r()*H,h=8+r()*34;g.fillStyle=r()<.5?'rgba(120,94,70,.10)':'rgba(222,204,180,.10)';for(const o of [-H,0,H])g.fillRect(0,y+o,W,h)}
  for(let i=0;i<230;i++){
   const y=r()*H,a=.05+r()*.17,w=.5+r()*1.3,d=2+r()*5,f=1+(r()*2|0),p=r()*7;g.strokeStyle=r()<.72?`rgba(74,52,36,${a})`:`rgba(240,226,204,${a})`;g.lineWidth=w;
   for(const o of [-H,0,H]){g.beginPath();for(let x=0;x<=W;x+=32){const yy=y+o+d*Math.sin(x/W*Math.PI*2*f+p);x?g.lineTo(x,yy):g.moveTo(x,yy)}g.stroke()}
  }
  for(let i=0;i<420;i++){g.fillStyle=`rgba(62,42,28,${.12+r()*.2})`;g.fillRect(r()*W,r()*H,6+r()*26,.9)}   // pores
 });
}
function clothCanvas(){   // plain weave, 5 cm a tile
 const r=rng(77),n=32;
 return canvas(256,256,(g,S)=>{const q=S/n;g.fillStyle='#b9b9b9';g.fillRect(0,0,S,S);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const v=214+r()*40|0;g.fillStyle=`rgb(${v},${v},${v})`;(x+y)%2?g.fillRect(x*q-.6,y*q+1.2,q+1.2,q-2.4):g.fillRect(x*q+1.2,y*q-.6,q-2.4,q+1.2)}});
}
function stoneCanvas(){
 const r=rng(909);
 return canvas(256,256,(g,S)=>{g.fillStyle='#dedcd8';g.fillRect(0,0,S,S);
  for(let i=0;i<2600;i++){const v=r()<.5?255:70;g.fillStyle=`rgba(${v},${v},${v},${.03+r()*.07})`;const s=1+r()*3;g.fillRect(r()*S,r()*S,s,s)}
  for(let i=0;i<60;i++){g.fillStyle=`rgba(50,48,46,${.1+r()*.22})`;g.beginPath();g.arc(r()*S,r()*S,.6+r()*1.5,0,7);g.fill()}});
}
function ribCanvas(){return canvas(8,64,(g,W,H)=>{g.fillStyle='#fff';g.fillRect(0,0,W,H);g.fillStyle='#777';g.fillRect(0,0,W,H*.16)})}
function latticeCanvas(){   // the woven shell: loops of cord laid over one another
 const r=rng(4141);
 return canvas(512,512,(g,S)=>{g.lineCap='round';
  for(let i=0;i<150;i++){const x=r()*S,y=r()*S,a=22+r()*44,b=a*(.55+r()*.45),t=r()*3.14,v=196+r()*50|0;g.strokeStyle=`rgb(${v},${v-4},${v-12})`;g.lineWidth=6.5+r()*3;
   for(const ox of [-S,0,S])for(const oy of [-S,0,S]){if(x+ox<-90||x+ox>S+90||y+oy<-90||y+oy>S+90)continue;g.beginPath();g.ellipse(x+ox,y+oy,a,b,t,0,7);g.stroke()}}});
}

// ── Shapes. Each is an indexed geometry with position, normal, uv.
function made(pos,nrm,uv,idx){
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nrm,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);return g;
}
let plankNo=0;
/** A board with softly rounded edges (44 triangles), its grain along the longest side. `taper` — how much narrower the foot is. */
function board(w,h,d,{edge=.006,rib=0,taper=0}={}){
 const H=[w/2,h/2,d/2],c=Math.min(edge,H[0]*.45,H[1]*.45,H[2]*.45),L=H.indexOf(Math.max(...H)),off=(plankNo=(plankNo+1)%97)*.381;
 const pos=[],nrm=[],uv=[],idx=[],id=(s,a)=>s*3+a,S=[...Array(8).keys()].map(k=>[k&1?1:-1,k&2?1:-1,k&4?1:-1]);
 for(const s of S)for(let a=0;a<3;a++){
  const p=[0,1,2].map(i=>s[i]*(i===a?H[i]:H[i]-c)),n=[0,0,0];n[a]=s[a];
  if(taper&&p[1]<0){p[0]*=1-taper;p[2]*=1-taper}
  pos.push(...p);nrm.push(...n);let across=0;for(let i=0;i<3;i++)if(i!==L)across+=p[i];
  rib?uv.push(.5,rib<0?.5:across/rib+.3):uv.push(p[L]/1.2+off,across/.3+off*1.7);
 }
 const tri=(a,b,e)=>{const P=i=>new THREE.Vector3().fromArray(pos,i*3),N=i=>new THREE.Vector3().fromArray(nrm,i*3),A=P(a),x=P(b).sub(A).cross(P(e).sub(A));x.dot(N(a).add(N(b)).add(N(e)))<0?idx.push(a,e,b):idx.push(a,b,e)};
 const quad=(a,b,e,f)=>{tri(a,b,e);tri(b,f,e)};
 for(let a=0;a<3;a++){const b=1<<(a+1)%3,e=1<<(a+2)%3,m=1<<a;
  for(const q of [0,m])quad(id(q,a),id(q|b,a),id(q|e,a),id(q|b|e,a));                 // face
  const A=(a+1)%3,B=(a+2)%3;for(const q of [0,b,e,b|e])quad(id(q,A),id(q|m,A),id(q,B),id(q|m,B))}   // edges along a
 for(let q=0;q<8;q++)tri(id(q,0),id(q,1),id(q,2));
 return made(pos,nrm,uv,idx);
}
// Normals averaged over points that lie together (the sides of a cushion are separate sheets).
function smooth(pos,idx){
 const sum=new Map(),key=i=>Math.round(pos[i*3]*2e3)+'|'+Math.round(pos[i*3+1]*2e3)+'|'+Math.round(pos[i*3+2]*2e3),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
 for(let t=0;t<idx.length;t+=3){a.fromArray(pos,idx[t]*3);b.fromArray(pos,idx[t+1]*3).sub(a);c.fromArray(pos,idx[t+2]*3).sub(a);b.cross(c);
  for(let k=0;k<3;k++){const q=key(idx[t+k]);if(!sum.has(q))sum.set(q,new THREE.Vector3());sum.get(q).add(b)}}
 const out=[];for(let i=0;i<pos.length/3;i++){const v=(sum.get(key(i))||a.set(0,1,0)).clone();if(v.lengthSq()<1e-14)v.set(0,1,0);v.normalize();out.push(v.x,v.y,v.z)}return out;
}
/** A stuffed cushion lying flat: round edges, full in the middle, slightly uneven. */
function soft(w,h,d,{r=Math.min(.055,h*.42),puff=.022,seed=1,fine=1}={}){
 const H=[w/2,h/2,d/2],pos=[],uv=[],idx=[],E=t=>Math.sign(t)*(1-Math.pow(1-Math.abs(t),1.75));
 for(let a=0;a<3;a++)for(const s of [-1,1]){
  const B=(a+1)%3,C=(a+2)%3,nb=Math.round((B===1?4:10)*fine),nc=Math.round((C===1?4:10)*fine),from=pos.length/3;
  for(let j=0;j<=nc;j++)for(let i=0;i<=nb;i++){
   const p=[0,0,0];p[a]=s*H[a];p[B]=E(i/nb*2-1)*H[B];p[C]=E(j/nc*2-1)*H[C];uv.push(p[B]*20,p[C]*20);
   const q=p.map((x,k)=>THREE.MathUtils.clamp(x,r-H[k],H[k]-r)),e=p.map((x,k)=>x-q[k]),l=Math.hypot(...e)||1;for(let k=0;k<3;k++)p[k]=q[k]+e[k]*r/l;
   const X=p[0]/H[0],Z=p[2]/H[2],k=Math.pow(Math.max(0,(1-X**4)*(1-Z**4)),.6);
   p[1]+=Math.sign(p[1])*k*(puff+.0045*Math.sin(X*4.1+Z*2.3+seed)*Math.sin(Z*5.2-X*1.7+seed*2.1));
   const bulge=(1-(p[1]/(H[1]+puff))**2)*.008;p[0]+=Math.sign(X)*Math.abs(X)**6*bulge;p[2]+=Math.sign(Z)*Math.abs(Z)**6*bulge;
   pos.push(...p);
  }
  for(let j=0;j<nc;j++)for(let i=0;i<nb;i++){const o=from+j*(nb+1)+i,u=o+nb+1;s>0?idx.push(o,o+1,u,o+1,u+1,u):idx.push(o,u,o+1,o+1,u,u+1)}
 }
 return made(pos,smooth(pos,idx),uv,idx);
}
/** A throw pillow standing on its lower edge, thin at the seam, corners drawn out, a dent at the top. */
function pillow(w,h,d,seed=1,n=12){
 const pos=[],uv=[],idx=[];
 for(const s of [1,-1]){const from=pos.length/3;
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
   const a=i/n*2-1,b=j/n*2-1,full=Math.pow(Math.max(0,(1-a**4)*(1-b**4)),.52),dent=.12*Math.exp(-(a*a/.06+(b-.8)**2/.12)),wr=.05*Math.sin(a*8+b*5+seed*3)*Math.sin(b*7-a*3+seed);
   pos.push(a*w/2*(1-.07*(1-b*b)*a*a),h/2+b*h/2*(1-.07*(1-a*a)*b*b)-dent*h*.3,s*d/2*full*(1-dent+wr));uv.push(a*w*10,b*h*10)}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const o=from+j*(n+1)+i,u=o+n+1;s>0?idx.push(o,o+1,u,o+1,u+1,u):idx.push(o,u,o+1,o+1,u,u+1)}}
 return made(pos,smooth(pos,idx),uv,idx);
}
const tube=(points,r,seg=24,sides=6,closed=false)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)),closed),seg,r,sides,closed);
const lathe=(profile,n=28)=>{const g=new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x,y)),n),u=g.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*6,u.getY(i)*2);return g};

export const PAINT={cloth:0xc6c0b5,seam:0xa9a297,slate:0x66717f,green:0x35584a,terra:0xa9603f,dark:0x4a5056,teak:0xffffff,oak:0xffe2bd,soffit:0xf0c79a,
 alu:0xc4c8cb,graphite:0x4a4d50,ivory:0xefeae0,stone:0xd8d0c4,charcoal:0x5c5d5d,clay:0x8d8378,cord:0xf1ede4,wax:0xf4e7cd};

export function createTerraceKit({light=false}={}){
 const lists={wood:[],cloth:[],stone:[],metal:[],shell:[]},frame=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),one=new THREE.Vector3(1,1,1),m=new THREE.Matrix4(),col=new THREE.Color();
 const fine=light?.6:1;
 const at=(x,y,z,yaw=0)=>frame.compose(new THREE.Vector3(x,y,z),q.setFromEuler(e.set(0,yaw,0)),one);
 /** Adds a shape to the terrace: its place and turn are inside the frame of the piece. */
 function put(kind,g,color,x=0,y=0,z=0,rx=0,ry=0,rz=0){
  g.applyMatrix4(m.compose(new THREE.Vector3(x,y,z),q.setFromEuler(e.set(rx,ry,rz)),one)).applyMatrix4(frame);
  const n=g.attributes.position.count,c=new Float32Array(n*3);col.set(color);for(let i=0;i<n;i++)col.toArray(c,i*3);
  g.setAttribute('color',new THREE.BufferAttribute(c,3));lists[kind].push(g);
 }
 const shade=(c,k)=>new THREE.Color(c).multiplyScalar(k).getHex();let tone=0;
 const wood=(w,h,d,x,y,z,{rx=0,ry=0,rz=0,color=PAINT.teak,...o}={})=>put('wood',board(w,h,d,o),shade(color,.86+.14*((tone=(tone*7+3)%11)/10)),x,y,z,rx,ry,rz);
 const metal=(w,h,d,x,y,z,color=PAINT.alu,rib=-1)=>put('metal',board(w,h,d,{rib,edge:.004}),color,x,y,z);
 function cushion(w,h,d,x,y,z,{rx=0,color=PAINT.cloth,seam=true,seed=1,puff}={}){
  put('cloth',soft(w,h,d,{seed,fine,...(puff!==undefined&&{puff})}),color,x,y,z,rx);
  if(seam&&!light){const r=Math.min(.055,h*.42),a=w/2+.003,b=d/2+.003,c=.05,ring=[];
   for(const [sx,sz] of [[1,1],[-1,1],[-1,-1],[1,-1]]){const P=[[sx*a,sz*(b-c)],[sx*(a-c*.3),sz*(b-c*.3)],[sx*(a-c),sz*b]];ring.push(...(sx*sz>0?P:P.reverse()))}
   for(const s of [-1,1])put('cloth',tube(ring.map(([X,Z])=>[X,s*(h/2-r*.55),Z]),.0055,44,4,true),shade(color,.72),x,y,z,rx)}
 }
 const cosy=(w,h,d,color,x,y,z,rx,ry,seed)=>put('cloth',pillow(w,h,d,seed,light?7:12),color,x,y,z,rx,ry);

 /** Sofa, or an armchair when it is short. The back stands at +z. */
 function sofa(x,y,z,yaw,len=2.4,pillows=[PAINT.slate,PAINT.green]){
  at(x,y,z,yaw);const d=.92,n=Math.max(1,Math.round(len/1.15)),X=len/2-.045;
  for(const s of [-1,1]){
   wood(.062,.585,.062,s*X,.2925,-d/2+.07,{taper:.18});wood(.062,.80,.055,s*X,.40,d/2-.05,{rx:.06,taper:.1});
   wood(.105,.034,d-.02,s*X,.60,-.012,{edge:.012});wood(.036,.075,d-.13,s*X,.285,.01);
  }
  for(const s of [-1,1])wood(len-.12,.08,.034,0,.285,s*(d/2-.075));
  wood(len-.1,.018,d-.16,0,.322,0);
  for(let i=0;i<4;i++)wood(len-.1,.058,.02,0,.45+i*.105,d/2-.066+i*.007,{rx:.06});
  const cw=(len-.17)/n;
  for(let i=0;i<n;i++){const cx=-(len-.17)/2+cw*(i+.5);
   cushion(cw-.008,.145,d-.17,cx,.405,-.028,{seed:i+len});cushion(cw-.02,.15,.47,cx,.715,d/2-.185,{rx:Math.PI/2+.2,seed:i*3+len})}
  if(n>1)pillows.forEach((c,i)=>{const s=i?1:-1;cosy(.47,.45,.17,c,s*(len/2-.42),.485,d/2-.40,.34,s*-.16,i+2);if(i===0)cosy(.50,.31,.15,PAINT.cloth,s*(len/2-.74),.485,d/2-.47,.36,.12,5)});
  else cosy(.44,.34,.15,pillows[0],0,.485,d/2-.38,.34,.08,len*7);
 }
 /** Low slatted table; `top` is where things stand on it. */
 function coffeeTable(x,y,z,yaw,lx=1.5,lz=1){
  at(x,y,z,yaw);const h=.31,n=Math.round((lx-.02)/.098),step=(lx-.02)/n;
  for(const s of [-1,1])wood(lx,.05,.085,0,h-.025,s*(lz/2-.0425),{edge:.009});
  for(let i=0;i<n;i++)wood(step-.013,.03,lz-.17,-(lx-.02)/2+step*(i+.5),h-.018,0);
  for(const s of [-1,0,1])wood(.05,.05,lz-.2,s*(lx/2-.22),h-.06,0);
  for(const a of [-1,1])for(const b of [-1,1])wood(.085,h-.04,.085,a*(lx/2-.11),(h-.04)/2,b*(lz/2-.09),{taper:.32});
  put('stone',lathe([[0,0],[.21,0],[.255,.02],[.27,.115],[.255,.12],[.235,.085],[0,.085]]),PAINT.clay,.06,h,0);
  return {top:y+h};
 }
 function lantern(x,y,z,h=.34){   // in the frame of the piece it stands on
  const w=.085,c=PAINT.graphite;
  metal(.2,.014,.2,x,y+.007,z,c);metal(.2,.014,.2,x,y+h,z,c);for(const a of [-1,1])for(const b of [-1,1])metal(.012,h,.012,x+a*w,y+h/2,z+b*w,c);
  put('metal',tube([[-.04,0,0],[-.034,.05,0],[0,.075,0],[.034,.05,0],[.04,0,0]],.005,14,5),c,x,y+h+.005,z);
  put('stone',lathe([[0,0],[.036,0],[.036,.15],[.03,.156],[0,.15]],14),PAINT.wax,x,y+.014,z);
 }
 function chair(x,y,z,yaw){   // its back at +z
  at(x,y,z,yaw);const c=PAINT.oak;
  for(const s of [-1,1]){wood(.038,.64,.038,s*.255,.32,-.22,{color:c,taper:.2});wood(.038,.88,.036,s*.255,.44,.235,{rx:.09,color:c,taper:.15});wood(.052,.026,.5,s*.255,.652,-.005,{color:c,edge:.009});wood(.024,.05,.42,s*.255,.40,0,{color:c})}
  for(const s of [-1,1])wood(.49,.05,.024,0,.40,s*.2,{color:c});wood(.5,.02,.44,0,.43,-.005,{color:c});
  for(let i=0;i<4;i++)wood(.49,.046,.018,0,.585+i*.083,.25+i*.0075,{rx:.09,color:c});
  cushion(.45,.055,.43,0,.468,-.02,{color:PAINT.dark,seam:false,puff:.010});
 }
 function dining(x,y,z,yaw,seats=3){
  const L=seats*.74+.06,W=.98,H=.75,c=PAINT.oak,cy=Math.cos(yaw),sy=Math.sin(yaw),there=(a,b)=>[x+a*cy+b*sy,y,z-a*sy+b*cy];
  for(let i=0;i<seats;i++)for(const s of [-1,1])chair(...there(-L/2+.40+i*.74,s*.70),yaw+(s>0?0:Math.PI)+(i%2?.05:-.04)*s);
  for(const s of [-1,1])chair(...there(s*(L/2+.34),0),yaw+s*Math.PI/2);
  at(x,y,z,yaw);
  for(let i=0;i<7;i++)wood(L,.032,W/7-.007,0,H-.016,-W/2+W/7*(i+.5),{color:c});
  for(const s of [-1,1]){wood(L-.2,.085,.028,0,H-.075,s*(W/2-.09),{color:c});wood(.028,.085,W-.2,s*(L/2-.1),H-.075,0,{color:c});for(const b of [-1,1])wood(.085,H-.034,.085,s*(L/2-.1),(H-.034)/2,b*(W/2-.09),{color:c,taper:.22})}
  put('stone',lathe([[0,0],[.13,0],[.185,.03],[.2,.10],[.187,.10],[.17,.07],[0,.07]]),PAINT.clay,0,H,0);
  lantern(-.42,H,.02);lantern(.44,H,-.03,.27);
  for(let i=0;i<seats;i++)for(const s of [-1,1]){const X=-L/2+.40+i*.74;put('stone',lathe([[0,.004],[.08,.004],[.128,.018],[.132,.014],[.085,0],[0,0]],26),PAINT.ivory,X,H+.001,s*.31);
   put('cloth',soft(.075,.012,.2,{puff:.003,fine:.5}),PAINT.slate,X+.19,H+.009,s*.31)}
  return {lamps:[there(-.42,.02),there(.44,-.03)].map(([a,,b])=>[a,y+H+.10,b]),bowl:y+H};
 }
 /** Sun lounger, its raised back at −z. */
 function lounger(x,y,z,yaw,towel=PAINT.green,seed=1){
  at(x,y,z,yaw);const t=.62,hz=-.20,hy=.315,along=(a,up)=>[hy+a*Math.sin(t)+up*Math.cos(t),hz-a*Math.cos(t)+up*Math.sin(t)];
  for(const s of [-1,1]){wood(.042,.075,2.02,s*.335,.262,.03,{edge:.01});for(const l of [-.80,.86])wood(.055,.245,.055,s*.335,.1225,l,{taper:.2});
   const [y1,z1]=along(.42,-.012);wood(.034,.03,.84,s*.285,y1,z1,{rx:t});wood(.024,.36,.024,s*.24,.36,-.60,{rx:-.32})}
  for(const l of [-.95,1.02])wood(.63,.06,.034,0,.262,l);
  for(let i=0;i<9;i++)wood(.70,.018,.082,0,.309,-.12+i*.136);
  for(let i=0;i<6;i++){const [y1,z1]=along(.08+i*.136,.012);wood(.62,.016,.08,0,y1,z1,{rx:t})}
  cushion(.655,.085,1.21,0,.364,.425,{seed,puff:.012});const [y2,z2]=along(.425,.068);cushion(.655,.085,.82,0,y2,z2,{rx:t,seed:seed+2,puff:.012});
  const [y3,z3]=along(.70,.145);put('cloth',soft(.46,.10,.24,{puff:.016,seed,fine}),PAINT.cloth,0,y3,z3,t);
  if(towel)for(let i=0;i<2;i++)put('cloth',soft(.42-.02*i,.034,.27-.015*i,{puff:.004,r:.015,seed:seed+i,fine:.7}),i?PAINT.ivory:towel,.02,.432+i*.034,.80,0,.06);
 }
 function sideTable(x,y,z){at(x,y,z);put('wood',lathe([[0,.40],[.185,.40],[.19,.41],[.19,.425],[.182,.432],[0,.432]],26),PAINT.teak);put('metal',lathe([[0,0],[.13,0],[.13,.012],[.014,.02],[.014,.40],[0,.40]],18),PAINT.graphite);
  put('stone',lathe([[0,0],[.028,0],[.036,.07],[.033,.07],[.026,.008],[0,.008]],16),PAINT.ivory,.05,.432,.03)}
 /** Woven cocoon chair on a bent steel stand; the opening looks to −z. */
 function cocoon(x,y,z,yaw){
  at(x,y,z,yaw);const R=[.53,.70,.47],cy=1.12,f=new THREE.Vector3(0,.10,-1).normalize(),cut=.38;
  const s=new THREE.SphereGeometry(1,light?22:34,light?16:24),p=s.attributes.position,uv=s.attributes.uv,I=s.index.array,keep=[],v=new THREE.Vector3();
  for(let i=0;i<I.length;i+=3){v.set(0,0,0);for(let k=0;k<3;k++){v.x+=p.getX(I[i+k])/3;v.y+=p.getY(I[i+k])/3;v.z+=p.getZ(I[i+k])/3}if(v.dot(f)<cut)keep.push(I[i],I[i+1],I[i+2])}
  s.setIndex(keep);for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*4,uv.getY(i)*2);
  const n=s.attributes.normal;s.scale(...R);for(let i=0;i<n.count;i++){v.set(n.getX(i)/R[0],n.getY(i)/R[1],n.getZ(i)/R[2]).normalize();n.setXYZ(i,v.x,v.y,v.z)}
  put('shell',s,PAINT.cord,0,cy,0);
  const a=new THREE.Vector3(1,0,0),b=new THREE.Vector3().crossVectors(f,a),rim=[];for(let i=0;i<20;i++){const t=i/20*Math.PI*2;v.copy(f).multiplyScalar(cut).addScaledVector(a,Math.cos(t)*Math.sqrt(1-cut*cut)).addScaledVector(b,Math.sin(t)*Math.sqrt(1-cut*cut));rim.push([v.x*R[0],v.y*R[1],v.z*R[2]])}
  put('cloth',tube(rim,.024,60,8,true),PAINT.cord,0,cy,0);
  put('metal',tube([[0,.02,.55],[0,.5,.70],[0,1.3,.74],[0,1.92,.50],[0,2.09,.10],[0,2.06,0]],.024,40,8),PAINT.graphite);
  put('metal',new THREE.TorusGeometry(.52,.022,8,40).rotateX(Math.PI/2),PAINT.graphite,0,.022,.06);put('metal',new THREE.CylinderGeometry(.006,.006,.26,6),PAINT.graphite,0,1.94,0);
  cushion(.60,.16,.50,0,.675,-.03,{seam:false,puff:.05,seed:4});cosy(.62,.52,.2,PAINT.cloth,0,.76,.18,.32,0,3);cosy(.42,.32,.14,PAINT.green,.1,.79,.0,.42,.2,6);
 }
 function pergola(x,y,z,lx,lz,h=2.8){
  at(x,y,z);const hx=lx/2,hz=lz/2,p=.15,bh=.30;
  for(const a of [-1,1])for(const b of [-1,1]){metal(p,h,p,a*(hx-p/2),h/2,b*(hz-p/2));metal(p+.03,.018,p+.03,a*(hx-p/2),.009,b*(hz-p/2))}
  for(const s of [-1,1]){metal(lx,bh,p,0,h+bh/2,s*(hz-p/2),PAINT.alu,.05);metal(p,bh,lz-2*p,s*(hx-p/2),h+bh/2,0,PAINT.alu,.05);
   metal(lx-2*p,.035,.05,0,h+.05,s*(hz-p-.025));metal(.05,.035,lz-2*p,s*(hx-p-.025),h+.05,0)}
  const n=Math.floor((lx-2*p)/.15),step=(lx-2*p)/n;for(let i=0;i<n;i++)wood(step-.007,.03,lz-2*p,-hx+p+step*(i+.5),h+.115,0,{color:PAINT.soffit});
 }
 /** A box of thin walls; the soil lies a hand below the rim. Returns the height of the soil. */
 function trough(x,y,z,len,wid,yaw,h,color){
  at(x,y,z,yaw);const t=.045,box=(w,hh,d,X,Y,Z,c)=>{const g=board(w,hh,d,{edge:.009});put('stone',g,c,X,Y,Z)};
  for(const s of [-1,1]){box(len,h,t,0,h/2,s*(wid-t)/2,color);box(t,h-.002,wid-2*t,s*(len-t)/2,h/2-.001,0,color)}
  box(len-2*t,.02,wid-2*t,0,h-.07,0,0x3a2f26);return y+h-.06;
 }
 /** Round pot. Returns the height of the soil. */
 function pot(x,y,z,r=.26,h=.44,color=PAINT.clay){
  at(x,y,z);put('stone',lathe([[0,.015],[r*.72,0],[r*.93,h*.35],[r,h*.97],[r*.97,h],[r*.9,h],[r*.88,h-.05],[0,h-.05]]),color);return y+h-.05;
 }
 /** Fern on a wire stand. */
 function stand(x,y,z){at(x,y,z);for(const h of [.02,.34])put('metal',new THREE.TorusGeometry(.15,.009,6,28).rotateX(Math.PI/2),PAINT.graphite,0,h,0);
  for(let i=0;i<4;i++){const a=i*Math.PI/2+.4;put('metal',new THREE.CylinderGeometry(.007,.007,.34,5),PAINT.graphite,Math.cos(a)*.15,.18,Math.sin(a)*.15)}
  put('stone',lathe([[0,.18],[.10,.18],[.145,.24],[.15,.40],[.135,.40],[.13,.37],[0,.37]],22),PAINT.graphite);return y+.37}

 function finish(add){
  const std=o=>new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,...o}),w=woodCanvas(),c=clothCanvas(),s=stoneCanvas();
  const looks={
   wood:[std({map:texture(w,true),bumpMap:texture(w),bumpScale:.0022,roughness:.72}),'terrace-wood-furniture'],
   cloth:[std({map:texture(c,true),bumpMap:texture(c),bumpScale:.0012,roughness:.96}),'terrace-cloth'],
   stone:[std({map:texture(s,true),bumpMap:texture(s),bumpScale:.002,roughness:.82}),'terrace-stone'],
   metal:[std({bumpMap:texture(ribCanvas()),bumpScale:.006,roughness:.36,metalness:.72}),'terrace-metal'],
   shell:[softCutout(std({map:texture(latticeCanvas(),true),alphaTest:.45,side:THREE.DoubleSide,roughness:.85})),'terrace-shell']};
  for(const [k,[mat,name]] of Object.entries(looks))if(lists[k].length){
   const g=mergeGeometries(lists[k]);lists[k].forEach(x=>x.dispose());lists[k].length=0;const mesh=new THREE.Mesh(g,mat);mesh.name=name;add(mesh);
  }
 }
 return {sofa,coffeeTable,dining,lounger,sideTable,cocoon,pergola,trough,pot,stand,finish};
}
