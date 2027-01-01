// «Как строится дом»: a mode of its own over the 3D view — nine stages of the building, from the empty site to the finished complex
// (owner, 2026-12-27; grown from the owner's first animation). The frame, slabs, foundation, pit and piles follow the structural
// sheets (js/construction-data.js); walls take their openings from the model's own windows; windows, facade and roof are the
// real model, shown triangle by triangle from the ground up, so the last frame is the building of the site itself.
// Crane, fence, cabins and the pace of work are an illustration. Loaded only when the button is pressed.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createMachines} from './construction-machines.js';
import {createDetails,craneSign,twin} from './construction-details.js';
import {setSeason,snowOn} from './season.js';
import {detailNoise} from './detail-noise.js';
import {nextFrame} from './walk.js';
import {LIFT,sx,sz,sy,LEVELS,PIT,RAFT,STRIP,CELLAR,TOWER,TOWERS,PODIUM,ANNEX,COLUMN,BEAM,SLAB,SHEAR,SHEAR_WALLS,LIFT_SHAFT,PITS,PODIUM_PIT,PILES,PILE_FOOT} from './construction-data.js';

// start — where the stage begins on the slider, show — the moment its button leads to.
export const STAGES=[
 {name:'План',start:0,show:.05,text:'Участок огорожен, контуры двух башен, стилобата и паркинга вынесены на землю.'},
 {name:'Фундамент',start:.06,show:.155,text:'Сначала роют котлованы под башни. На глубине 10,6 м — плиты толщиной 1,7 м, над ними два уровня подвала.'},
 {name:'Каркас',start:.24,show:.325,text:'Монолитные колонны и стены жёсткости: каркас рассчитан на 8 баллов.'},
 {name:'Перекрытия',start:.36,show:.485,text:'Каждый этаж закрывают ригели и плита, залитые вместе. Так каркас доходит до 17-го этажа.'},
 {name:'Стены',start:.50,show:.60,text:'Наружные стены из газобетона 250 мм с утеплителем. Проёмы — по окнам проекта.'},
 {name:'Окна',start:.61,show:.70,text:'Панорамное остекление поднимается этаж за этажом.'},
 {name:'Фасад',start:.71,show:.80,text:'Светлый камень, медные пояса и балконы.'},
 {name:'Кровля',start:.83,show:.895,text:'Медный венец башен и терраса на крыше стилобата.'},
 {name:'Благоустройство',start:.90,show:1,text:'Двор с фонтаном, деревья, детская площадка и парковки.'}];
const SECONDS=75,FRAME=[.235,.49],WALLS=[.45,.63],GLASS=[.58,.73],FACE=[.67,.84],ROOF=[.82,.895],YARD=[.895,.995];
// Digging and backfill: the pits of the towers, then the one of the podium.
const DIG=[.095,.142],FILL=[.226,.243],DIG2=[.25,.292],FILL2=[.348,.362];   // the podium: when both towers have their 1st floor (the owner's word, 2026-12-31)
const TOP=64.8,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),ease=k=>1-Math.pow(1-k,3),smooth=(a,b,v)=>{const k=clamp((v-a)/(b-a));return k*k*(3-2*k)};
const lerp=(a,b,k)=>a+(b-a)*k;

// ── Materials: plain ones with a pattern taken from the world position.
function material(color,rough,pattern,extra={}){
 const m=new THREE.MeshStandardMaterial({color,roughness:rough,...extra}),uniforms=m.userData.uniforms={uNoise:{value:detailNoise()},uSweep:{value:-1e3}};
 m.customProgramCacheKey=()=>'site-'+pattern;
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uniforms);
  s.vertexShader='varying vec3 vSite;varying vec3 vSiteN;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 {vec4 q=vec4(transformed,1.);vec3 sn=objectNormal;
 #ifdef USE_INSTANCING
 q=instanceMatrix*q;sn=mat3(instanceMatrix)*(sn/vec3(dot(instanceMatrix[0],instanceMatrix[0]),dot(instanceMatrix[1],instanceMatrix[1]),dot(instanceMatrix[2],instanceMatrix[2])));
 #endif
 vSite=(modelMatrix*q).xyz;vSiteN=normalize(sn);}`);
  s.fragmentShader='varying vec3 vSite;varying vec3 vSiteN;uniform sampler2D uNoise;uniform float uSweep;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{vec3 p=vSite,an=abs(vSiteN);vec2 uv=an.y>.6?p.xz:an.x>an.z?p.zy:p.xy;float up=step(.6,an.y);\n'+PATTERN[pattern]+'}');
 };
 return m;
}
const PATTERN={
 // Formwork panels 1.2 × 2.7 m leave thin seams; pours differ in tone, water leaves streaks.
 concrete:`float a=texture2D(uNoise,uv/9.).r,b=texture2D(uNoise,vec2(uv.x/1.7,uv.y/11.)).a,g=texture2D(uNoise,uv*1.3).r;
 vec2 w=max(fwidth(uv),vec2(.002)),c=abs(fract(uv/vec2(1.2,2.7)+.5)-.5)*vec2(1.2,2.7);float seam=(1.-smoothstep(.012,.012+w.x*1.5,c.x)+1.-smoothstep(.012,.012+w.y*1.5,c.y))*(1.-up)/(1.+w.x*25.);
 float pour=fract(sin(floor(p.y/3.6)*12.98)*43758.5);
 diffuseColor.rgb*=(.74+.42*a+.16*(b-.5)*(1.-up)+.12*(g-.5)+.06*(pour-.5))*(1.-.22*clamp(seam,0.,1.));`,
 // Aerated concrete blocks 600 × 250 mm on thin mortar.
 blocks:`vec2 sz=vec2(.6,.25),r=uv/sz;r.x+=.5*mod(floor(r.y),2.);vec2 id=floor(r),f=abs(fract(r)-.5)*sz,w=max(fwidth(uv),vec2(.001));
 float far=clamp(1.-max(w.x,w.y)*7.,0.,1.),joint=max(smoothstep(.288-w.x,.297,f.x),smoothstep(.113-w.y,.122,f.y))*far;
 float tone=fract(sin(dot(id,vec2(12.98,78.23)))*43758.5);
 diffuseColor.rgb*=mix(1.,.9+.17*tone,far)*(.86+.26*texture2D(uNoise,uv/6.).r);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.32,.30),joint*.6*(1.-up));`,
 // Trodden gravel with wheel tracks; walls of the pit show the layers of the ground.
 soil:`if(up>.5&&p.z<uSweep)discard;
 mat2 R=mat2(.8,.6,-.6,.8);vec2 q=R*uv;
 float a=texture2D(uNoise,q/47.).r,b=texture2D(uNoise,R*q/17.+.3).r,g=texture2D(uNoise,q/5.3).r,d=texture2D(uNoise,R*q*.9).r,far=clamp(fwidth(uv.x)*4.,0.,1.);
 float beds=(1.-up)*.10*sin(p.y*2.3+a*7.),wet=smoothstep(.50,.72,b);
 diffuseColor.rgb*=.62+.55*(a-.5)+.45*(b-.5)+.35*(g-.5)+.4*(d-.5)*(1.-far)+.25+beds;
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.66,.66,.68),wet*up);`,
 plain:`diffuseColor.rgb*=.86+.28*texture2D(uNoise,uv/3.).r;`,
 fence:`float r=fract((an.x>an.z?p.z:p.x)/.2);diffuseColor.rgb*=.8+.25*smoothstep(.0,.35,abs(r-.5));`
};

// ── A field of boxes (or cylinders), each growing during its own part of the timeline. One draw call for each material.
const UNIT=new THREE.BoxGeometry(1,1,1).translate(0,.5,0),ROUND=new THREE.CylinderGeometry(.5,.5,1,14).translate(0,.5,0);
function field(root,mat,list,geometry=UNIT){
 list.sort((a,b)=>a.t0-b.t0);
 const mesh=new THREE.InstancedMesh(geometry,mat,list.length),m=new THREE.Matrix4();let was=-1;
 mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.renderOrder=-10;root.add(mesh);   // before the lid of the pit
 return t=>{
  const lo=Math.min(was,t),hi=Math.max(was,t);let count=0;
  for(let i=0;i<list.length;i++){
   const b=list[i];if(b.t0<t)count=i+1;
   if(b.t0>hi||b.t1<lo)continue;
   const k=Math.max(ease(clamp((t-b.t0)/(b.t1-b.t0))),.0001)*(b.off?1-smooth(b.off,b.off+.012,t):1)+1e-5;
   const w=b.along===0?b.w*k:b.w,h=b.along>-1?b.h:b.h*k,d=b.along===2?b.d*k:b.d;
   if(k<.001)m.makeScale(0,0,0);else m.makeScale(w,h,d).setPosition(b.x,b.down?b.y+b.h-h:b.y,b.z);mesh.setMatrixAt(i,m);
  }
  mesh.count=count;mesh.visible=count>0;mesh.instanceMatrix.needsUpdate=true;was=t;
 };
}
// A box by the drawing: x1,y1,x2,y2 — corners on the sheet, lo and hi — levels.
const slab=(x1,y1,x2,y2,lo,hi,t0,t1,more)=>({x:sx((x1+x2)/2),z:sz((y1+y2)/2),y:sy(lo),w:Math.abs(x2-x1),d:Math.abs(y2-y1),h:hi-lo,t0,t1,...more});
const wall=(x1,y1,x2,y2,th,lo,hi,t0,t1)=>slab(Math.min(x1,x2)-th/2,Math.min(y1,y2)-th/2,Math.max(x1,x2)+th/2,Math.max(y1,y2)+th/2,lo,hi,t0,t1);
const pillar=(x,y,s,lo,hi,t0,t1)=>slab(x-s/2,y-s/2,x+s/2,y+s/2,lo,hi,t0,t1);
const EDGE=1.6;   // slabs of the towers beyond axes А and Д
// Tower Б goes ahead of tower А, as on the real site (films of the company, December 2026: the slab over floor 1 of Б is cast
// and the columns of the −1 floor of А). After that the distance is kept by eye, not by a schedule.
const LEAD=.037,STEP=(FRAME[1]-FRAME[0])/17.6,storeyAt=(k,lag=0)=>FRAME[0]+STEP*(k+lag*.45),towerAt=(i,k)=>storeyAt(k)-(i?LEAD:0),cellarAt=(i,k)=>i?.155+.016*k:.185+.022*k;
// Every storey of a tower in the order it is cast: levels of the drawing and its share of the timeline.
const storeys=i=>[[RAFT[1],CELLAR],[CELLAR,-.05]].map(([lo,hi],k)=>({lo,hi,t0:cellarAt(i,k),t1:cellarAt(i,k)+.022,under:true})).concat(Array.from({length:17},(_,k)=>({lo:LEVELS[k]-.05,hi:LEVELS[k+1]-.05,t0:towerAt(i,k),t1:towerAt(i,k)+STEP*1.1})));
const floorOf=(i,t)=>{let n=0;for(const l of storeys(i))if(l.t0<=t)n++;return n-2};   // −1, 0 — basement; 1–17

function frame(){
 const out=[],cellar=k=>.306+.021*k;   // two levels under the podium, after its own pit
 function grid(xs,ys,size,lo,hi,t0,t1){for(const x of xs)for(const y of ys)out.push(pillar(x,y,size,lo,hi,t0,t1))}
 function beams(xs,ys,e,t0,t1,over=0){
  const [w,h]=BEAM,top=e-.05-SLAB+.01;
  for(const y of ys)out.push(slab(xs[0],y-w/2,xs.at(-1),y+w/2,e-.05-h,top,t0,t1));
  for(const x of xs)out.push(slab(x-w/2,ys[0]-over,x+w/2,ys.at(-1)+over,e-.05-h,top,t0,t1));
 }
 const plate=(xs,ys,ox,oy,e,t0,t1)=>out.push(slab(xs[0]-ox,ys[0]-oy,xs.at(-1)+ox,ys.at(-1)+oy,e-.05-SLAB,e-.05,t0,t1));
 TOWERS.forEach(({dx,dy},lag)=>{
  const xs=TOWER.x.map(v=>v+dx),ys=TOWER.y.map(v=>v+dy),walls=SHEAR_WALLS.map(([a,b,c,d])=>[a+dx,b+dy,c+dx,d+dy]),[a,b,c,d]=LIFT_SHAFT;
  const shaft=[[a,b,c,b],[a,d,c,d],[a,b,a,d],[c,b,c,d]].map(([p,q,r,s])=>[p+dx,q+dy,r+dx,s+dy]);
  const core=(lo,hi,t0,t1)=>{for(const w of walls)out.push(wall(...w,SHEAR,lo,hi,t0,t1));for(const w of shaft)out.push(wall(...w,.3,lo,hi,t0,t1))};
  // Foundation raft and two basement levels.
  out.push(slab(xs[0]-(lag?1:8.35),ys[0]-1,xs.at(-1)+1,ys.at(-1)+1,...RAFT,lag?.143:.152,lag?.154:.175));
  [[RAFT[1],CELLAR],[CELLAR,-.05]].forEach(([lo,hi],k)=>{
   const t=cellarAt(lag,k);grid(xs,ys,.8,lo,hi-.05,t,t+.014);core(lo,hi-.05,t+.002,t+.014);
   for(const w of [[xs[0],ys[0],xs[0],ys.at(-1)],[xs.at(-1),ys[0],xs.at(-1),ys.at(-1)],[xs[0],ys[0],xs.at(-1),ys[0]],[xs[0],ys.at(-1),xs.at(-1),ys.at(-1)]])out.push(wall(...w,.4,lo,hi-.05,t+.003,t+.016));
   beams(xs,ys,hi+.05,t+.013,t+.02);plate(xs,ys,.4,.4,hi+.05,t+.015,t+.022);
  });
  // Storeys: columns and stiffening walls, then beams and slab together (КР-38, note 2).
  for(let k=0;k<17;k++){
   const lo=LEVELS[k]-.05,hi=LEVELS[k+1]-.05,t=towerAt(lag,k);
   grid(xs,ys,COLUMN(lo),lo,hi,t,t+STEP*.6);core(lo,hi-(k<16?.6:0),t+STEP*.1,t+STEP*.65);
   beams(xs,ys,LEVELS[k+1],t+STEP*.6,t+STEP*.95,EDGE-.1);
   // Wide cantilevers under the big balconies (КР-39, КР-40), a narrow edge on the other floors.
   const wide=[2,5,8,11,14,16].includes(k+1),oy=wide?2.4:EDGE;
   plate(xs,ys,wide?.95:.36,oy,LEVELS[k+1],t+STEP*.7,t+STEP*1.1);
  }
 });
 // Podium: strip foundation, two car park levels, two storeys. The ramp beside tower A.
 const {x:px,y:py}=PODIUM;
 for(const x of px)out.push(slab(x-.5,py[0]-.5,x+.5,py.at(-1)+.5,...STRIP,.292,.303));
 for(const y of py)out.push(slab(px[0]-.5,y-.5,px.at(-1)+.5,y+.5,...STRIP,.294,.306));
 [[STRIP[1],CELLAR],[CELLAR,-.05]].forEach(([lo,hi],k)=>{
  const t=cellar(k)+.003;grid(px,py,.5,lo,hi-.05,t,t+.014);
  for(const w of [[px[0],py[0],px[0],py.at(-1)],[px.at(-1),py[0],px.at(-1),py.at(-1)],[px[0],py[0],px.at(-1),py[0]],[px[0],py.at(-1),px.at(-1),py.at(-1)]])out.push(wall(...w,.4,lo,hi-.05,t+.003,t+.016));
  beams(px,py,hi+.05,t+.013,t+.02);plate(px,py,.4,.4,hi+.05,t+.015,t+.022);
  const {x:ax,y:ay}=ANNEX,a=cellarAt(0,k)+.003;grid(ax,ay,.6,Math.max(lo,RAFT[1]),hi-.05,a,a+.014);
  for(const w of [[ax[0],ay[0],ax[0],ay.at(-1)],[ax[0],ay[0],ax[1],ay[0]]])out.push(wall(...w,.4,Math.max(lo,RAFT[1]),hi-.05-(k?.5:0),a+.003,a+.016));
  plate(ax,ay,.3,.3,hi+.05-(k?.5:0),a+.015,a+.022);
 });
 for(let k=0;k<2;k++){const t=.364+.018*k;grid(px,py,.5,LEVELS[k]-.05,LEVELS[k+1]-.05,t,t+STEP*.6);beams(px,py,LEVELS[k+1],t+STEP*.6,t+STEP*.95);plate(px,py,.36,k?1:.36,LEVELS[k+1],t+STEP*.7,t+STEP*1.1)}
 return out;
}

// Outer walls: the openings are the model's own panes, gathered by side and storey.
function outerWalls(panes){
 const out=[],TH=.25;
 const rows=[...TOWERS.map(({dx,dy},i)=>({xs:TOWER.x.map(v=>v+dx),ys:TOWER.y.map(v=>v+dy),n:17,lag:i?-5:0})),{xs:PODIUM.x,ys:PODIUM.y,n:2,lag:.8}];
 for(const {xs,ys,n,lag} of rows)for(const s of [0,1,2,3]){
  // On sides А and Д of a tower the wall stands at the edge of the slab.
  const alongX=s<2,tower=n===17,sign=s%2?1:-1,axis=[ys[0],ys.at(-1),xs[0],xs.at(-1)][s],at=axis+sign*(alongX&&tower?EDGE-.15:.1),more=alongX||!tower?.2:EDGE;
  const from=(alongX?xs:ys)[0]-more,to=(alongX?xs:ys).at(-1)+more,reach=alongX?(tower?2.8:1.8):1.3;
  // The side where the podium joins the tower stays open.
  if(n===2&&(s===2))continue;
  for(let k=0;k<n;k++){
   const lo=LEVELS[k]-.05,hi=LEVELS[k+1]-.05-BEAM[1],t0=lerp(...WALLS,(k+lag*.4)/17.6),t1=t0+.02;
   const holes=[];
   for(const p of panes)if(p.alongX===alongX&&(p.at-axis)*sign>-.6&&(p.at-axis)*sign<reach&&p.y1>lo+.3&&p.y0<hi-.2&&p.b>from&&p.a<to)holes.push([p.a-.04,p.b+.04,Math.max(p.y0-.04,lo),Math.min(p.y1+.04,hi)]);
   holes.sort((a,b)=>a[0]-b[0]);
   const spans=[];for(const h of holes){const l=spans.at(-1);if(l&&h[0]<l[1]+.18){l[1]=Math.max(l[1],h[1]);l[2]=Math.min(l[2],h[2]);l[3]=Math.max(l[3],h[3])}else spans.push([...h])}
   const put=(a,b,y0,y1)=>{if(b-a<.06||y1-y0<.06)return;out.push(alongX?slab(a,at-TH/2,b,at+TH/2,y0,y1,t0,t1):slab(at-TH/2,a,at+TH/2,b,y0,y1,t0,t1))};
   let u=from;for(const [a,b,y0,y1] of spans){put(u,Math.max(u,a),lo,hi);put(Math.max(a,u),Math.min(b,to),lo,y0);put(Math.max(a,u),Math.min(b,to),y1,hi);u=Math.max(u,b)}
   put(u,to,lo,hi);
  }
 }
 return out;
}

// ── The model in stages. Every mesh gets a second geometry for this mode: triangles in the order they appear, tall ones cut by storeys.
// The original geometry comes back untouched when the mode is left.
const ROOF_LINE=TOP+.35;
function stageOf(name){return /STEKLO/.test(name)||name==='METALL-ALUMINIJ'?GLASS:FACE}
// Storey by storey, round the tower; what stands in one column comes as one piece.
function timeOf(name,x,y,z){
 const tower=x>1?[sx(18.5),sz(13.6)]:[sx(48.3),sz(51.1)],side=Math.round(z/1.8)*1.8,round=(Math.atan2(Math.round(x/1.8)*1.8-tower[0],side-tower[1])/Math.PI+1)/2;
 if(y>sy(ROOF_LINE)-.6)return lerp(...ROOF,(clamp((y-sy(ROOF_LINE))/4)*.7+round*.3)*.85);
 if(/BETON_ULOZENN|OBSIVKA/.test(name))return ROOF[0]+.01;
 return lerp(...stageOf(name),clamp((Math.max(0,Math.floor((y-CUT0)/CUT)+1)+round)/19)*.97);
}
const DROP=[2.6,1.5,.7,.2],BAND=.0011;   // metres above the place, share of the timeline each step lasts
const CUT=3.6,CUT0=3;   // storeys stand at 3.0 + 3.6 n in the scene
function stagedGeometry(mesh){
 const g=mesh.geometry,pos=g.attributes.position,ix=g.index,name=[].concat(mesh.material)[0].name||'';if(!ix)return null;
 const e=mesh.matrixWorld.elements,world=(i,k)=>e[k]*pos.getX(i)+e[4+k]*pos.getY(i)+e[8+k]*pos.getZ(i)+e[12+k];
 const n0=pos.count,X=new Float32Array(n0),Y=new Float32Array(n0),Z=new Float32Array(n0);for(let i=0;i<n0;i++){X[i]=world(i,0);Y[i]=world(i,1);Z[i]=world(i,2)}
 // Tall panes and pilasters: cut at every storey, so they rise with it.
 const extra=[],yOf=i=>i<n0?Y[i]:extra[i-n0].y,tris=[];
 const mid=(a,b,y)=>{const ya=yOf(a),yb=yOf(b);extra.push({a,b,k:(y-ya)/(yb-ya),y});return n0+extra.length-1};
 function cut(a,b,c,depth=0){
  const lo=Math.min(yOf(a),yOf(b),yOf(c)),hi=Math.max(yOf(a),yOf(b),yOf(c));
  if(hi-lo<CUT*1.35||depth>24){tris.push(a,b,c);return}
  const y=(Math.floor((lo+.05-CUT0)/CUT)+1)*CUT+CUT0,below=[a,b,c].map(i=>yOf(i)<y);
  let v=[a,b,c];const n=below.filter(Boolean).length;if(!n||n===3){tris.push(a,b,c);return}
  const lone=n===1?below.indexOf(true):below.indexOf(false);v=[v[lone],v[(lone+1)%3],v[(lone+2)%3]];
  const p=mid(v[0],v[1],y),q=mid(v[0],v[2],y);
  cut(v[0],p,q,depth+1);cut(p,v[1],v[2],depth+1);cut(p,v[2],q,depth+1);
 }
 for(let i=0;i<ix.count;i+=3)cut(ix.getX(i),ix.getX(i+1),ix.getX(i+2));
 const out=new THREE.BufferGeometry();
 for(const key in g.attributes){
  const a=g.attributes[key];
  if(!extra.length){out.setAttribute(key,a);continue}
  const n=a.itemSize,arr=new Float32Array((a.count+extra.length)*n);
  for(let i=0;i<a.count;i++)for(let k=0;k<n;k++)arr[i*n+k]=a.getComponent(i,k);
  extra.forEach((x,i)=>{for(let k=0;k<n;k++)arr[(a.count+i)*n+k]=lerp(arr[x.a*n+k],arr[x.b*n+k],x.k)});
  out.setAttribute(key,new THREE.BufferAttribute(arr,n));
 }
 // Counting sort by the moment of appearance.
 const all=A=>{const o=new Float64Array(n0+extra.length);o.set(A);extra.forEach((q,i)=>{o[n0+i]=lerp(o[q.a],o[q.b],q.k)});return o},wx=all(X),wy=all(Y),wz=all(Z);
 const N=4096,n=tris.length/3,slot=new Uint16Array(n),ends=new Uint32Array(N+1);
 for(let i=0;i<n;i++){const a=tris[i*3],b=tris[i*3+1],c=tris[i*3+2],x=(wx[a]+wx[b]+wx[c])/3,y=(wy[a]+wy[b]+wy[c])/3,z=(wz[a]+wz[b]+wz[c])/3;slot[i]=Math.min(N-1,Math.floor(timeOf(name,x,y,z)*N));ends[slot[i]+1]++}
 for(let i=0;i<N;i++)ends[i+1]+=ends[i];
 const fill=ends.slice(),index=new Uint32Array(tris.length);
 for(let i=0;i<n;i++){const at=fill[slot[i]]++*3;index[at]=tris[i*3];index[at+1]=tris[i*3+1];index[at+2]=tris[i*3+2]}
 out.setIndex(new THREE.BufferAttribute(index,1));out.boundingSphere=g.boundingSphere;out.boundingBox=g.boundingBox;
 return {geometry:out,count:t=>ends[Math.min(N,Math.max(0,Math.floor(t*N)))]*3};
}
function findPanes(meshes){
 const list=[],v=[0,1,2].map(()=>new THREE.Vector3()),n=new THREE.Vector3(),e=new THREE.Vector3();
 for(const m of meshes){
  if(!/STEKLO_GOLUBOE/.test([].concat(m.material)[0].name))continue;
  const p=m.geometry.attributes.position,ix=m.geometry.index;
  for(let i=0;i<ix.count;i+=3){
   v.forEach((q,k)=>q.fromBufferAttribute(p,ix.getX(i+k)).applyMatrix4(m.matrixWorld));
   n.copy(v[1]).sub(v[0]).cross(e.copy(v[2]).sub(v[0]));if(n.length()<.3)continue;n.normalize();
   const alongX=Math.abs(n.z)>.9;if(!alongX&&Math.abs(n.x)<.9)continue;
   const u=v.map(q=>alongX?sx(q.x):q.z-sz(0)),w=v.map(q=>q.y-LIFT);
   list.push({alongX,at:alongX?v[0].z-sz(0):sx(v[0].x),a:Math.min(...u),b:Math.max(...u),y0:Math.min(...w),y1:Math.max(...w)});
  }
 }
 return list;
}

// ── Site: the ground of the works, the pit with its lid, fence, cabins, crane.
const SITE=[-31,40.4,-39.4,42.4];   // minX,maxX,minZ,maxZ of the scene
function shape(points){const s=new THREE.Shape();points.forEach(([x,z],i)=>i?s.lineTo(x,-z):s.moveTo(x,-z));s.closePath();return s}
function flat(points,y,mat,order){const g=new THREE.ShapeGeometry(shape(points));g.rotateX(-Math.PI/2);const m=new THREE.Mesh(g,mat);m.position.y=y;m.renderOrder=order;m.receiveShadow=true;m.frustumCulled=false;return m}
function buildSite(root,mats){
 const [x0,x1,z0,z1]=SITE,parts=[];
 const dirt=flat([[x0,z0],[x1,z0],[x1,z1],[x0,z1]],.05,mats.soil,0);root.add(dirt);
 // The pit is drawn first, then a lid at ground level that writes only depth: every lawn and road over the hole stays behind it.
 const digs=[...PITS.map(p=>[p,DIG,FILL]),[PODIUM_PIT,DIG2,FILL2]].map(([edges,dig,fill])=>{
 const [foot,rim]=[edges.foot,edges.rim].map(e=>e.map(([x,y])=>[sx(x),sz(y)])),pit=new THREE.Group();
 const floor=flat(rim,0,twin(mats.soil),-10);floor.material.userData.uniforms.uSweep={value:-1e3};
 const p=[],deep=sy(PIT);for(let i=0;i<foot.length;i++){const j=(i+1)%foot.length,a=rim[i],b=rim[j],c=foot[i],d=foot[j];p.push(a[0],.05,a[1],c[0],deep,c[1],b[0],.05,b[1],b[0],.05,b[1],c[0],deep,c[1],d[0],deep,d[1])}
 const sides=new THREE.BufferGeometry();sides.setAttribute('position',new THREE.Float32BufferAttribute(p,3));sides.computeVertexNormals();
 const bank=new THREE.Mesh(sides,mats.bank);bank.renderOrder=-10;bank.castShadow=bank.receiveShadow=true;bank.frustumCulled=false;
 const lid=flat(rim,.12,new THREE.MeshBasicMaterial({colorWrite:false,side:THREE.DoubleSide}),-9);
 pit.add(floor,bank,lid);root.add(pit);return {pit,floor,dig,fill}});
 // Bored piles with the beam over them.
 const piles=[],beam=[];
 PILES.forEach(([[a,b,c,d],from,off])=>{
  const len=Math.hypot(c-a,d-b),n=Math.round(len);
  for(let i=0;i<=n;i++){const k=i/n,t=from+.009*i/n;piles.push({x:sx(lerp(a,c,k)),z:sz(lerp(b,d,k)),y:sy(PILE_FOOT),w:.75,d:.75,h:-PILE_FOOT-.12,t0:t,t1:t+.012,down:true,off})}
  beam.push({...wall(a,b,c,d,.9,-.75,-.05,from+.014,from+.022),off:off+.004});
 });
 parts.push(field(root,mats.concrete,piles,ROUND),field(root,mats.concrete,beam));
 // Layout on the ground: outlines of the blocks and their axes.
 const lines=[],line=(a,b,c,d,t,w=.22)=>lines.push({...slab(Math.min(a,c)-w/2,Math.min(b,d)-w/2,Math.max(a,c)+w/2,Math.max(b,d)+w/2,-.2,-.15,t,t+.02),off:.062,along:Math.abs(c-a)>Math.abs(d-b)?0:2,t1:.08});
 [...TOWERS.map(({dx,dy})=>[TOWER.x.map(v=>v+dx),TOWER.y.map(v=>v+dy)]),[PODIUM.x,PODIUM.y],[ANNEX.x,ANNEX.y]].forEach(([xs,ys],i)=>{
  const t=.004+i*.006,[a,b,c,d]=[xs[0]-.9,ys[0]-.9,xs.at(-1)+.9,ys.at(-1)+.9];
  line(a,b,c,b,t,.35);line(a,d,c,d,t,.35);line(a,b,a,d,t,.35);line(c,b,c,d,t,.35);
  for(const x of xs)line(x,b,x,d,t+.012,.09);for(const y of ys)line(a,y,c,y,t+.012,.09);
 });
 parts.push(field(root,mats.gold,lines));
 // Fence with a gate on the south side, cabins and stacks of blocks and steel.
 const fence=[],post=[],P=2.6,gate=(x,z)=>z<z0+1&&x>33&&x<40;
 const run=(ax,az,bx,bz)=>{const n=Math.round(Math.hypot(bx-ax,bz-az)/P);for(let i=0;i<n;i++){const x=lerp(ax,bx,(i+.5)/n),z=lerp(az,bz,(i+.5)/n);if(gate(x,z))continue;const h=Math.abs(bx-ax)>1;fence.push({x,z,y:.1,w:h?P-.06:.06,d:h?.06:P-.06,h:2.1,t0:-1,t1:-.5});post.push({x:lerp(ax,bx,i/n),z:lerp(az,bz,i/n),y:0,w:.09,d:.09,h:2.3,t0:-1,t1:-.5})}};
 run(x0,z0,x1,z0);run(x1,z0,x1,z1);run(x1,z1,x0,z1);run(x0,z1,x0,z0);
 const box=(x,z,w,h,d,t=.02,y=.05)=>({x,z,y,w,h,d,t0:t,t1:t+.015}),cabins=[],glass=[],pallets=[],steel=[];
 for(let i=0;i<4;i++){const z=17+i*6.4;cabins.push(box(37.6,z,2.4,2.6,6));glass.push(box(36.37,z-1.4,.06,.9,1.3,.03,1.1),box(36.37,z+1.6,.06,2,.9,.03,.2))}
 for(let i=0;i<14;i++)pallets.push(box(9+(i%5)*2.1,26+Math.floor(i/5)*2.4,1.25,1.5,1,.40+i*.002));
 for(let i=0;i<9;i++)steel.push(box(24+(i%3)*1.5,29,.9,.35,9,.2+i*.001,.1+Math.floor(i/3)*.4));
 const site=new THREE.Group();root.add(site);
 parts.push(field(site,mats.fence,fence),field(site,mats.steel,post),field(site,mats.cabin,cabins),field(site,mats.dark,glass),field(site,mats.blocks,pallets),field(site,mats.rust,steel));
 let sweepWas=0;
 return t=>{
  for(const f of parts)f(t);
  // Digging down, then backfill around the finished basement.
  for(const {pit,floor,dig,fill} of digs){const depth=smooth(...dig,t)*(1-smooth(...fill,t));pit.visible=depth>.004;floor.position.y=lerp(.05,sy(PIT),depth)}
  dirt.visible=t<YARD[1];site.visible=t<YARD[0]+.012;
  mats.soil.userData.uniforms.uSweep.value=sweepWas=t<YARD[0]?-1e3:lerp(z0-1,z1+1,smooth(YARD[0],YARD[0]+.045,t));
 };
}
const digging=t=>t>DIG2[0]-.002&&t<DIG2[1]+.004;   // the pit of the podium is shown slower: it has a story of its own
const depthAt=t=>lerp(.05,sy(PIT),t<.2?smooth(...DIG,t):smooth(...DIG2,t));   // level of the bottom of the pit that is being dug
// Lattice of a tower crane, from thin bars.
function bar(a,b,s){const d=new THREE.Vector3().subVectors(b,a),g=new THREE.BoxGeometry(s,d.length(),s);g.translate(0,d.length()/2,0);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));g.translate(a.x,a.y,a.z);return g}
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
function buildCrane(root,mats){
 const S=3,w=.9,sec=[];for(const [a,b] of [[-w,-w],[w,-w],[w,w],[-w,w]]){sec.push(bar(V(a,0,b),V(a,S,b),.17),bar(V(a,0,b),V(-b,S,a),.08),bar(V(a,0,b),V(-b,0,a),.08))}
 const mast=new THREE.InstancedMesh(mergeGeometries(sec),mats.crane,40),m=new THREE.Matrix4();for(let i=0;i<40;i++)mast.setMatrixAt(i,m.makeTranslation(0,i*S,0));
 const J=[],jib=44,back=14;
 for(const z of [-.7,.7])J.push(bar(V(-back,0,z),V(jib,0,z),.16));J.push(bar(V(1,1.5,0),V(jib,1.1,0),.16));
 for(let x=0;x<jib-1;x+=2)for(const z of [-.7,.7])J.push(bar(V(x+1,1.5,0),V(x,0,z),.07),bar(V(x+1,1.5,0),V(x+2,0,z),.07));
 for(let x=-back;x<jib;x+=2)J.push(bar(V(x,0,-.7),V(x+2,0,.7),.06));
 J.push(bar(V(-.6,0,-.6),V(0,7,0),.18),bar(V(.6,0,.6),V(0,7,0),.18),bar(V(0,7,0),V(jib*.62,1.4,0),.07),bar(V(0,7,0),V(-back+1,0,0),.09));
 const top=new THREE.Group(),arm=new THREE.Mesh(mergeGeometries(J),mats.crane),weight=new THREE.Mesh(new THREE.BoxGeometry(3,2.4,1.5).translate(-back+2,-1,0),mats.concrete),cab=new THREE.Mesh(new THREE.BoxGeometry(1.5,1.9,1.4).translate(1.3,-1.1,1.4),mats.cabin);
 const rope=new THREE.Mesh(new THREE.BoxGeometry(.07,1,.07).translate(0,-.5,0),mats.dark),load=new THREE.Mesh(new THREE.BoxGeometry(5,.35,.8),mats.rust);
 top.add(arm,weight,cab,rope,load,craneSign());
 const crane=new THREE.Group();crane.position.set(sx(33.2),.05,sz(39.6));crane.add(mast,top);root.add(crane);
 crane.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false;o.renderOrder=-10}});
 return (t,built,clock)=>{
  const up=smooth(.15,.175,t)*(1-smooth(.845,.875,t));crane.visible=up>.01;if(!crane.visible)return;
  const n=Math.max(2,Math.round(Math.max(24,Math.min(built+13,81))*up/S));mast.count=n;top.position.y=n*S;
  top.rotation.y=Math.sin(clock*.21)*1.5+Math.sin(clock*.09)*.9+.6;
  const reach=22+14*Math.sin(clock*.17),drop=Math.max(4,n*S-built-5-6*Math.abs(Math.sin(clock*.3)));rope.position.x=load.position.x=reach;rope.scale.y=drop;load.position.y=-drop;
 };
}
// What stands on the newest slab: starter bars of the columns, edge boards, railing and props under the fresh concrete.
function buildTopping(root,mats){
 const xs=TOWER.x,ys=TOWER.y,cx=sx((xs[0]+xs.at(-1))/2),cz=sz((ys[0]+ys.at(-1))/2),bars=[],rails=[],boards=[],props=[];
 for(const x of xs)for(const y of ys)for(const [a,b] of [[-.3,-.3],[0,-.3],[.3,-.3],[.3,0],[.3,.3],[0,.3],[-.3,.3],[-.3,0]])bars.push(new THREE.BoxGeometry(.045,1.3,.045).translate(sx(x)+a-cx,.6,sz(y)+b-cz));
 const W=(xs.at(-1)-xs[0])/2+.55,D=(ys.at(-1)-ys[0])/2+1.7;
 for(const s of [-1,1]){
  for(const h of [.55,1.1]){rails.push(new THREE.BoxGeometry(W*2,.05,.05).translate(0,h,s*D),new THREE.BoxGeometry(.05,.05,D*2).translate(s*W,h,0))}
  for(let x=-W;x<=W+.1;x+=W/5)rails.push(new THREE.BoxGeometry(.05,1.1,.05).translate(x,.55,s*D));for(let z=-D;z<=D+.1;z+=D/6)rails.push(new THREE.BoxGeometry(.05,1.1,.05).translate(s*W,.55,z));
  boards.push(new THREE.BoxGeometry(W*2+.1,.42,.05).translate(0,-.12,s*(D+.06)),new THREE.BoxGeometry(.05,.42,D*2+.1).translate(s*(W+.06),-.12,0));
 }
 for(let x=-W+.8;x<W;x+=1.75)for(let z=-D+.8;z<D;z+=1.9)props.push(new THREE.CylinderGeometry(.04,.04,3,5).translate(x,-1.75,z));
 const set=TOWERS.map(({dx,dy},lag)=>{
  const g=new THREE.Group();g.position.set(cx-dx,0,cz+dy);
  for(const [list,mat] of [[bars,mats.rust],[rails,mats.crane],[boards,mats.wood],[props,mats.prop]]){const m=new THREE.Mesh(mergeGeometries(list),mat);m.castShadow=mat!==mats.prop;m.frustumCulled=false;m.renderOrder=-10;g.add(m)}
  root.add(g);return {g,lag};
 });
 return t=>{const top=[0,0];
  for(const {g,lag} of set){
   const f=(t-towerAt(lag,0))/STEP-.75,k=clamp(Math.floor(f)+1,0,17);g.visible=t>towerAt(lag,0)+.001&&t<towerAt(lag,17)+STEP*1.6;
   g.position.y=sy(LEVELS[k]-.05);g.children[0].visible=k<17;g.children[3].visible=k>0;top[lag]=LEVELS[k];
  }
  return top;
 };
}

export function createConstruction({stage,views,camera,controls,host,building,visualGroup,quality,makeReady,onStart,onEnd,onShadow}){
 const css=document.createElement('link');css.rel='stylesheet';css.href='css/construction.css';document.head.append(css);
 const styled=new Promise(r=>{css.onload=css.onerror=r});
 const panel=document.createElement('section');panel.className='build';panel.hidden=true;panel.setAttribute('aria-label','Стадии строительства');
 panel.innerHTML=`<button type="button" class="walk-exit build-exit">← Закрыть</button>
 <div class="build-year" hidden aria-hidden="true"><b></b><span></span></div>
 <button type="button" class="build-live" hidden aria-expanded="false"><i></i>Стройка сейчас</button>
 <figure class="build-film" hidden><video muted loop playsinline preload="none"></video><button type="button" aria-label="Закрыть видео">×</button><figcaption></figcaption></figure>
 <div class="build-card"><div class="build-head"><h2 class="build-name"></h2><p class="build-text"></p><p class="build-note">Каркас, фундамент и котлован — по листам проекта. Техника, ограждение и темп работ показаны условно, годы — ориентировочно.</p></div>
 <div class="build-bar"><div class="build-row"><button type="button" class="build-play" aria-label="Пуск"></button><input type="range" class="build-slider" min="0" max="1000" value="0" aria-label="Ход строительства"><span class="build-meta"></span>
 <div class="build-more"><label><input type="checkbox" class="build-auto" checked> Облёт</label><label><span>Скорость</span> <select class="build-speed" aria-label="Скорость"><option value=".5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label></div></div>
 <div class="build-stages" role="group" aria-label="Этапы">${STAGES.map((s,i)=>`<button type="button" data-stage="${i}"><i>${i+1}</i>${s.name}</button>`).join('')}</div></div></div>`;
 host.append(panel);
 const $=s=>panel.querySelector(s),name=$('.build-name'),text=$('.build-text'),meta=$('.build-meta'),slider=$('.build-slider'),playButton=$('.build-play'),auto=$('.build-auto'),chips=[...panel.querySelectorAll('[data-stage]')];
 let on=false,starting=false,scene=null,t=0,playing=false,speed=1,glide=null,drawn=-1,shadowAt=0,shadowDue=false,moving=false,wasMoving=false,shown=-1,clock=0,pace=1,working=false,placed=-1,touched=0,calendar=[],yearShown='';

 // In pieces between the frames: in one go it stopped a phone for two seconds.
 async function build(){
  let end=performance.now()+12;const rest=async()=>{if(performance.now()>end){await nextFrame();end=performance.now()+12}};
  const root=new THREE.Group();root.name='construction';root.visible=false;
  const mats={
   concrete:material(0xb3b1aa,.9,'concrete'),blocks:material(0xdad8d1,.95,'blocks'),soil:material(0x9a8b78,1,'soil'),bank:material(0x8f7a61,1,'soil',{side:THREE.DoubleSide}),
   crane:material(0xd9a21c,.55,'plain'),steel:material(0x7d8388,.5,'plain',{metalness:.4}),rust:material(0x7a4a33,.8,'plain'),wood:material(0xb98a55,.85,'plain'),
   prop:material(0x2b5fb4,.55,'plain'),detail:material(0xffffff,.85,'plain',{vertexColors:true}),
   fence:material(0x9fb0a8,.7,'fence'),cabin:material(0xe4e6e4,.6,'plain'),dark:material(0x2a3034,.35,'plain'),
   machine:material(0xffffff,.5,'plain',{vertexColors:true}),
   gold:new THREE.MeshBasicMaterial({color:0xffd9a0,toneMapped:false})};
  snowOn(mats.soil,{cover:.5});
  building.updateMatrixWorld(true);const meshes=[];building.traverse(o=>{if(o.isMesh&&o.visible)meshes.push(o)});
  const steps=[];for(const step of [()=>field(root,mats.concrete,frame()),()=>field(root,mats.blocks,outerWalls(findPanes(meshes))),()=>buildSite(root,mats)]){steps.push(step());await rest()}
  const topping=buildTopping(root,mats),crane=buildCrane(root,mats);await rest();
  const machines=createMachines(root,mats.machine);await rest();
  const details=createDetails(root,mats.detail,{levels:storeys,lite:quality.name==='lite',gone:YARD[0]+.012});
  // The newest pieces hang over their place and come down: the same buffers, drawn again as a few narrow bands.
  const parts=[];for(const mesh of meshes){
   await rest();
   const staged=stagedGeometry(mesh),bands=!staged||/BETON|OBSIVKA|DEREVO/.test([].concat(mesh.material)[0].name)?[]:DROP.map((up,i)=>{
    const g=new THREE.BufferGeometry();for(const k in staged.geometry.attributes)g.setAttribute(k,staged.geometry.attributes[k]);g.setIndex(staged.geometry.index);
    const m=new THREE.Mesh(g,mesh.material);m.matrixAutoUpdate=false;m.matrix.makeTranslation(0,up,0).multiply(mesh.matrixWorld);m.frustumCulled=false;root.add(m);return m});
   parts.push({mesh,whole:mesh.geometry,staged,bands});
  }
  // Everything of the finished yard and streets inside the fence: hidden till the last stage.
  const yard=[],b=new THREE.Box3(),s=new THREE.Vector3();
  for(const o of [...visualGroup.children]){
   await rest();
   const own=o.userData.yard;   // everything of js/courtyard.js, the green island by the street too
   if(o===building||o.isLight||!o.visible&&!own)continue;b.setFromObject(o);if(b.isEmpty()&&!own)continue;
   const inside=own||b.min.x>-41.4&&b.max.x<42.6&&b.min.z>-45.5&&b.max.z<50.6;
   if(inside||/^(people|streetscape)$/.test(o.name))yard.push({o,high:b.getSize(s).y,y:o.scale.y,low:b.min.y>5});
  }
  yard.sort((p,q)=>(p.low-q.low)||p.high-q.high);
  yard.forEach((p,i)=>{p.flat=p.high<.45||p.o.material?.transparent;p.t0=lerp(YARD[0]+(p.flat?.004:.03),YARD[1]-.03,(i/yard.length)*(p.flat?.6:1));p.t1=p.t0+.022});
  visualGroup.add(root);
  scene={root,parts,yard,steps,topping,crane,machines,details,built:[0,0]};
 }
 // Year and season of the moment: dates of data/construction.json, by half months — the leaves and the snow follow them.
 const year=$('.build-year'),SEASONS=['зима','весна','лето','осень'];
 function showYear(){
  if(calendar.length<2)return;const i=Math.max(1,calendar.findIndex(c=>c[0]>=t)),[a,from]=calendar[i-1],[b,to]=calendar[i],d=new Date(lerp(from,to,clamp((t-a)/(b-a))));
  d.setDate(d.getDate()<16?8:22);const key=d.toDateString();if(key===yearShown)return;yearShown=key;
  setSeason(d);year.firstElementChild.textContent=d.getFullYear();year.lastElementChild.textContent=SEASONS[Math.floor((d.getMonth()+1)%12/3)];
 }
 function apply(){
  if(!scene||t===drawn)return;showYear();
  const {root,parts,yard,steps,topping}=scene,done=t>=1;drawn=t;
  root.visible=!done;
  const built=done?[TOP,TOP]:topping(t);scene.built=built;if(!done){for(const f of steps)f(t);scene.details.set(t);scene.details.move(clock)}
  for(const {mesh,whole,staged,bands} of parts){
   if(done||!staged){mesh.geometry=whole;mesh.visible=done||t>FACE[0];continue}
   const n=staged.count(t-BAND*bands.length);let was=n;mesh.visible=n>0;
   for(let i=bands.length-1;i>=0;i--){const to=staged.count(t-BAND*i);bands[i].geometry.setDrawRange(was,to-was);bands[i].visible=to>was;was=to}
mesh.geometry=staged.geometry;staged.geometry.setDrawRange(0,n);
  }
  for(const p of yard){
   const k=done?1:clamp((t-p.t0)/(p.t1-p.t0));p.o.visible=k>0;if(!p.flat){p.o.scale.y=p.y*Math.max(.001,ease(k));if(!p.o.matrixAutoUpdate)p.o.updateMatrix()}
  }
  shadowDue=true;
  let i=STAGES.length-1;while(i&&t<STAGES[i].start-1e-6)i--;
  const pit=digging(t),state=pit?-2:i;
  if(state!==shown){shown=state;name.textContent=pit?'Котлован под коммерцию':STAGES[i].name;text.textContent=pit?'Оба блока вышли на 1 этаж — теперь роют котлован под коммерческую часть.':STAGES[i].text;
   chips.forEach((c,j)=>{c.classList.toggle('is-on',j===i);c.classList.toggle('is-past',j<i);if(j===i)c.setAttribute('aria-current','step');else c.removeAttribute('aria-current')});
   const c=chips[i],box=c.parentElement;box.scrollTo({left:c.offsetLeft-(box.clientWidth-c.offsetWidth)/2,behavior:'smooth'})}
  const [fa,fb]=[0,1].map(k=>floorOf(k,t)),word=n=>n<1?`−${1-n} этаж`:n+' этаж';
  meta.textContent=pit?`глубина ${(Math.round(106*smooth(...DIG2,t))/10).toLocaleString('ru')} м`:i>0&&i<4&&fb>-2?`блок А: ${fa>-2?word(fa):'плита'} · блок Б: ${word(fb)}`:i===1?(t<.096?'буровые сваи':`глубина ${(Math.round(106*smooth(...DIG,t))/10).toLocaleString('ru')} м`):i>3?'17 этажей':'';
  slider.value=String(Math.round(t*1000));slider.style.setProperty('--at',(t*100).toFixed(1)+'%');
 }
 // From high over the pits round to the south, by the time the pit of the podium is dug: from there it lies open in front of the towers.
 // Then down to the main view.
 // The panel covers the bottom of the picture, so the site is held in the free part above it.
 const TURN=[[0,.12],[.17,.34],[.262,1],[.3,1.05],[.46,1.1],[1,1.235]];
 function pose(){
  const k=TURN.findIndex(p=>p[0]>=t)||1,[t0,a]=TURN[k-1],[t1,b]=TURN[k],theta=Math.PI*lerp(a,b,smooth(0,1,(t-t0)/(t1-t0))*.35+(t-t0)/(t1-t0)*.65);
  const free=1-panel.firstElementChild.nextElementSibling.offsetHeight/(host.clientHeight||1),fit=Math.max(1,1.3/(camera.aspect/Math.max(.45,free)));
  const phi=lerp(.62,1.33,smooth(.18,.6,t)),dist=lerp(128,205,smooth(.2,.56,t))*Math.min(1.7,Math.max(1,fit));
  const y=lerp(-3,32,smooth(.2,.56,t)),down=(1-free)*dist*Math.tan(camera.fov*Math.PI/360);
  return {phi,dist,theta,x:1+Math.sin(theta)*Math.cos(phi)*down,z:Math.cos(theta)*Math.cos(phi)*down,y:y-Math.sin(phi)*down};
 }
 function place(dt,now=false){
  const p=pose(),s=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)),k=now?1:1-Math.exp(-dt/420);
  const turn=Math.atan2(Math.sin(p.theta-s.theta),Math.cos(p.theta-s.theta));
  s.theta+=turn*k;s.phi=lerp(s.phi,p.phi,k);s.radius=lerp(s.radius,p.dist,k);
  controls.target.lerp(V(p.x,p.y,p.z),k);camera.position.setFromSpherical(s).add(controls.target);
  return Math.abs(turn)+Math.abs(s.phi-p.phi)>.002||Math.abs(s.radius-p.dist)>.2;
 }
 function setPlaying(v){playing=v;playButton.classList.toggle('is-playing',v);playButton.setAttribute('aria-label',v?'Пауза':'Пуск')}
 function go(i){setPlaying(false);glide={from:t,to:STAGES[i].show,at:0,ms:400+2600*Math.min(1,Math.abs(STAGES[i].show-t)*2.2)}}
 function update(now,dt){
  if(!on)return;moving=false;const step=Math.min(dt,100);
  if(playing){t+=step/1000*speed*(digging(t)?.5:1)/SECONDS;if(t>=1){t=1;setPlaying(false)}moving=true}
  else if(glide){glide.at+=step;const k=clamp(glide.at/glide.ms);t=lerp(glide.from,glide.to,smooth(0,1,k));if(k===1){t=glide.to;glide=null}moving=true}
  panel.classList.toggle('is-quiet',playing&&now-touched>3000);
  apply();
  // Machines and the crane work on while the timeline stands; on phones they rest with it.
  // Left alone for 40 seconds they come to a soft stop, so that the computer rests; `working` keeps the picture smooth (js/main.js).
  pace+=((moving||!quality.touch&&now-touched<40000?1:0)-pace)*(1-Math.exp(-step/500));if(pace<.01)pace=0;working=t<1&&pace>0;
  if(working||t!==placed){placed=t;clock+=step/1000*pace*(playing?speed:1);scene.crane(t,Math.max(...scene.built),clock);scene.machines(t,clock,depthAt(t),scene.built);scene.details.move(clock);if(t<.93)shadowDue=true}
  if(auto.checked&&place(step))moving=true;
  // Shadows of the whole district are dear: a few times a second while things move, and once when they stop.
  const idle=!moving&&wasMoving;wasMoving=moving;
  if(idle||shadowDue&&now-shadowAt>(quality.touch?600:moving?30:90)){shadowDue=false;shadowAt=now;onShadow(idle)}
 }
 async function start(){
  if(on||starting)return;starting=true;
  try{
   await styled;
   await makeReady(async()=>{
    if(!scene)await build();views.cancel();t=.66;drawn=-1;scene.root.visible=true;apply();   // a moment when every material is on the site
    scene.root.traverse(o=>{if(o.isMesh)o.visible=true});scene.root.children.forEach(o=>{o.visible=true});
   });
   on=true;touched=performance.now();onStart();document.body.classList.add('is-building');panel.hidden=false;
   t=0;drawn=-1;placed=-1;shown=-1;yearShown='';auto.checked=true;apply();place(0,true);controls.update();
   setPlaying(!matchMedia('(prefers-reduced-motion: reduce)').matches);
  }finally{starting=false}
 }
 function stop(){
  if(!on)return;on=false;showFilm(false);setPlaying(false);glide=null;t=1;apply();
  scene.root.visible=false;panel.hidden=true;document.body.classList.remove('is-building');onEnd();
 }
 // While it plays and nobody touches anything, the panel nearly dissolves.
 for(const type of ['pointermove','pointerdown','keydown','wheel'])addEventListener(type,()=>{touched=performance.now()},{passive:true,capture:true});
 chips.forEach((c,i)=>c.addEventListener('click',()=>go(i)));
 playButton.addEventListener('click',()=>{glide=null;if(!playing&&t>=1){t=0}setPlaying(!playing)});
 slider.addEventListener('input',()=>{glide=null;setPlaying(false);t=slider.value/1000});
 $('.build-speed').addEventListener('change',e=>{speed=+e.target.value});
 $('.build-exit').addEventListener('click',stop);
 controls.addEventListener('start',()=>{if(on)auto.checked=false});controls.domElement.addEventListener('wheel',()=>{if(on)auto.checked=false},{passive:true});
 addEventListener('keydown',e=>{if(on&&e.key==='Escape'){e.stopImmediatePropagation();stop()}},{capture:true});
 // «Стройка сейчас»: the timeline at the state of the real site, with the film from it beside the 3D view.
 const live=$('.build-live'),film=$('.build-film'),video=film.querySelector('video');let now=null;
 function showFilm(v){
  film.hidden=!v;live.setAttribute('aria-expanded',String(v));if(!v){video.pause();return}
  if(!video.src){video.poster=now.poster||'';video.src=now.video}video.play().catch(()=>{video.controls=true});
 }
 live.addEventListener('click',()=>{const open=film.hidden;showFilm(open);if(open){setPlaying(false);glide={from:t,to:now.moment,at:0,ms:400+2600*Math.min(1,Math.abs(now.moment-t)*2.2)}}});
 film.querySelector('button').addEventListener('click',()=>showFilm(false));
 fetch('data/construction.json').then(r=>r.ok?r.json():null).then(d=>{
  calendar=(d?.calendar||[]).map(([k,v])=>[k,+new Date(v+'T12:00')]);year.hidden=calendar.length<2;yearShown='';if(on)showYear();
  if(d?.video&&d.moment>0){now=d;live.hidden=false;film.querySelector('figcaption').textContent=(d.text||'')+(d.date?' Съёмка '+d.date.split('-').reverse().join('.')+'.':'')}
  const i=d?.current-1;if(!(i>=0&&i<STAGES.length))return;
  chips[i].classList.add('is-now');chips[i].insertAdjacentHTML('beforeend','<b>сейчас</b>');if(d.date)chips[i].title='По состоянию на '+d.date.split('-').reverse().join('.');
 }).catch(()=>{});
 return {start,stop,update,go,seek(v){glide=null;setPlaying(false);t=clamp(v)},get on(){return on},get starting(){return starting},get moving(){return on&&moving},get working(){return on&&working},get t(){return t}};
}
