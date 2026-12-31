// Runtime-only panel segmentation. The source GLB and its original materials stay intact.
import {applyGlass} from './glass-shader.js';

export function createNightWindows(THREE) {
 // 0 = full daylight, 1 = deep twilight/night (driven by solar elevation in time-of-day.js).
 const darkness={value:0};
 const stats={panels:0,rooms:0,warm:0,cool:0,dark:0,attributeBytes:0,buildMs:0};
 const random=n=>{let x=n|0;x=Math.imul(x^(x>>>16),0x45d9f3b);x=Math.imul(x^(x>>>16),0x45d9f3b);return ((x^(x>>>16))>>>0)/4294967296};
 function prepare(mesh){
  // Blue exterior glazing only: inner transparent panes must not glow through it twice.
  if(Array.isArray(mesh.material)||!mesh.material.name.toUpperCase().includes('STEKLO_GOLUBOE'))return;
  const start=performance.now(),g=mesh.geometry,p=g.attributes.position,index=g.index,n=p.count;
  const parent=new Int32Array(n);for(let i=0;i<n;i++)parent[i]=i;
  function root(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i}
  function join(a,b){parent[root(a)]=root(b)}
  const welded=new Map();
  // This GLB uses millimetres. Weld export seams within a 0.1 mm quantization cell.
  for(let i=0;i<n;i++){
   const key=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*10)).join(',');
   if(welded.has(key))join(i,welded.get(key));else welded.set(key,i);
  }
  const count=index?index.count:n;
  for(let i=0;i<count;i+=3){const a=index?index.getX(i):i,b=index?index.getX(i+1):i+1,c=index?index.getX(i+2):i+2;join(a,b);join(a,c)}
  const groups=new Map();
  for(let i=0;i<n;i++){
   const r=root(i);let b=groups.get(r);
   if(!b){b={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};groups.set(r,b)}
   const v=[p.getX(i),p.getY(i),p.getZ(i)];for(let j=0;j<3;j++){b.min[j]=Math.min(b.min[j],v[j]);b.max[j]=Math.max(b.max[j],v[j])}
  }
  for(const b of groups.values()){
   const d=b.max.map((v,j)=>(v-b.min[j])/1000);
   // Window-sized panels get a fake room behind the glass. Homes (above 10 m) follow the night occupancy simulation;
   // the glazing of the podium below them (shops, lobbies) is lit almost everywhere, in one warm tone and first at dusk.
   b.room=b.max[1]<63000&&d[1]>1.2&&d[1]<4.5&&Math.max(d[0],d[2])>.35&&Math.max(d[0],d[2])<6;
   b.eligible=b.room&&b.min[1]>=10000;
   b.axis=d[0]>d[2]?0:2;b.width=d[b.axis];b.height=d[1];
   const center=b.min.map((v,j)=>Math.round((v+b.max[j])/20));
   b.seed=(Math.imul(center[0],73856093)^Math.imul(center[1],19349663)^Math.imul(center[2],83492791))>>>0;
   const occupancy=random(b.seed),temperature=random(b.seed+17);
   const shop=b.room&&!b.eligible;
   b.lit=shop?occupancy>.08:b.eligible&&occupancy>.40;
   b.color=new THREE.Color(shop?'#ffc48a':temperature<.86?'#ffb470':'#c4dcff');
   b.intensity=shop?1+random(b.seed+31)*.3:.6+random(b.seed+31)*.9;
   // Per-panel switch-on order (0 = first lit at dusk, 1 = last).
   b.onset=random(b.seed+59)*(shop?.35:1);
   if(b.room)stats.rooms++;
   if(b.eligible){stats.panels++;stats[b.lit?(temperature<.86?'warm':'cool'):'dark']++}
  }
  // windowCoord layout is described in glass-shader.js.
  const glow=new Float32Array(n*4),coord=new Float32Array(n*4);
  for(let i=0;i<n;i++){
   const b=groups.get(root(i));if(!b.room){if(b.max[1]-b.min[1]>2000)coord[i*4+3]=-1;continue}
   if(b.lit)glow.set([b.color.r*b.intensity,b.color.g*b.intensity,b.color.b*b.intensity,b.onset],i*4);
   const x=b.axis===0?p.getX(i):p.getZ(i);
   coord[i*4]=(x-b.min[b.axis])/Math.max(1,b.max[b.axis]-b.min[b.axis]);
   coord[i*4+1]=(p.getY(i)-b.min[1])/Math.max(1,b.max[1]-b.min[1]);
   coord[i*4+2]=b.axis===0?-b.width:b.width;
   coord[i*4+3]=Math.floor(b.height*100)+random(b.seed+97)*.999;
  }
  g.setAttribute('windowGlow',new THREE.BufferAttribute(glow,4));g.setAttribute('windowCoord',new THREE.BufferAttribute(coord,4));
  stats.attributeBytes+=glow.byteLength+coord.byteLength;stats.buildMs+=performance.now()-start;
 }
 function apply(material){
  material.emissive.set(0);material.emissiveIntensity=0;
  if(!material.name.toUpperCase().includes('STEKLO_GOLUBOE'))return;
  applyGlass(material,darkness);
 }
 return {prepare,apply,setDarkness(value){darkness.value=value},stats};
}
