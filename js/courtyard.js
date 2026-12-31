// Inner courtyard after render-06 and the scale model of the company (owner, 2026-12-31): leaf-shaped lawns between curved paths,
// the fountain plaza in the corner of the towers, the playground round the north end of tower Б, the pergola shaped like a boat by
// tower А, hedges and low walls on the plot line, the drive outside. It replaced the layout of ГП-3/ГП-5 (rectangular beds).
import * as THREE from 'three';
import {onSteps} from './building-base.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createCourtyardFeatures} from './courtyard-features.js';
import {createTrees} from './trees.js';
import {createCars} from './cars.js';
import {groundLayer,asphaltTextures,contactShadowTexture} from './detail-noise.js';
import {leafCardTexture,onSeason,snowOn} from './season.js';
import {shrubMaterial} from './shrub-geometry.js';

// Benches of the plaza [x, z, turn]: people sit on them (js/people.js).
export const BENCHES=[1,3].map(i=>{const a=Math.PI/4+i*Math.PI/2,r=7.3;return [7.24+Math.cos(a)*r,6.585+Math.sin(a)*r,-a-Math.PI/2]});

function paverTexture(relief=false,fan=false){
 const c=document.createElement('canvas');c.width=c.height=fan?1024:512;const g=c.getContext('2d');
 g.fillStyle=relief?'#2e2e2e':'#75726b';g.fillRect(0,0,c.width,c.width);
 let s=7;const r=()=>{s=(s*16807)%2147483647;return s/2147483647};
 if(fan){
  // The same setts laid in staggered circles round the fountain, 7.4 m from the middle to the edge.
  const C=c.width/2,course=C/46;
  for(let ring=0;ring<46;ring++){
   const inner=ring*course,outer=inner+course,n=Math.max(8,Math.round((inner+outer)*Math.PI/(course*2.1)/1));
   for(let i=0;i<n;i++){
    const a0=(i+(ring%2)*.5)/n*Math.PI*2,a1=(i+1+(ring%2)*.5)/n*Math.PI*2,gap=.7/Math.max(outer,8);
    const t=relief?172+Math.floor(r()*36):152+Math.floor(r()*46),w=Math.floor((r()-.5)*12);
    g.fillStyle=relief?`rgb(${t},${t},${t})`:`rgb(${t+w},${t-4+Math.floor(w*.5)},${t-12})`;
    g.beginPath();g.arc(C,C,outer,a0+gap,a1-gap);g.arc(C,C,inner+1.3,a1-gap,a0+gap,true);g.closePath();g.fill();
   }
  }
 }else{
  // 2 m x 2 m repeat, 0.5 x 0.25 m stones with offset joints and subtle tonal variation.
  for(let row=0;row<8;row++){const off=row%2?64:0;
   for(let col=-1;col<5;col++){const x=col*128+off,y=row*64;
    const t=relief?172+Math.floor(r()*36):152+Math.floor(r()*46),w=Math.floor((r()-.5)*12);
    g.fillStyle=relief?`rgb(${t},${t},${t})`:`rgb(${t+w},${t-4+Math.floor(w*.5)},${t-12})`;
    g.fillRect(x+2.5,y+2.5,123,59);
    if(!relief){
     g.fillStyle='rgba(255,252,246,.09)';g.fillRect(x+3,y+3,121,2);
     g.fillStyle='rgba(36,33,28,.12)';g.fillRect(x+3,y+59.5,121,2);
    }
   }}
 }
 if(!relief){
  for(let i=0;i<1800;i++){const v=r()<.5?'rgba(255,255,255,.045)':'rgba(25,22,18,.055)';g.fillStyle=v;g.fillRect(r()*512,r()*512,2,2)}
 }
 const tex=new THREE.CanvasTexture(c);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
 if(relief)tex.colorSpace=THREE.NoColorSpace;
 return tex;
}

// 512x512 procedural EPDM rubber granule texture + roughnessMap for playgrounds.
function epdmTextures(baseHex,speckleA,speckleB,seed=19){
 const S=512;let s=seed;const r=()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296};
 const mc=document.createElement('canvas');mc.width=mc.height=S;const mg=mc.getContext('2d');
 const rc=document.createElement('canvas');rc.width=rc.height=S;const rg=rc.getContext('2d');
 mg.fillStyle=baseHex;mg.fillRect(0,0,S,S);
 rg.fillStyle='#ececec';rg.fillRect(0,0,S,S);
 for(let i=0;i<9000;i++){
  const x=r()*S,y=r()*S,sz=1.2+r()*1.8,rv=224+Math.floor(r()*24);
  mg.fillStyle=r()<.5?speckleA:speckleB;mg.fillRect(x,y,sz,sz);
  rg.fillStyle=`rgb(${rv},${rv},${rv})`;rg.fillRect(x,y,sz,sz);
 }
 const map=new THREE.CanvasTexture(mc);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(6,6);map.anisotropy=4;
 const roughnessMap=new THREE.CanvasTexture(rc);roughnessMap.wrapS=roughnessMap.wrapT=THREE.RepeatWrapping;roughnessMap.repeat.set(6,6);roughnessMap.anisotropy=4;
 return {map,roughnessMap};
}

const random=seed=>()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
// A head of small five-petal flowers; white, the plant gives the colour.
function flowerTexture(){
 const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),r=random(9127);
 for(let i=0;i<64;i++){
  const a=r()*Math.PI*2,d=Math.sqrt(r())*104,size=9+r()*8,turn=r()*6.28,t=190+i;
  g.save();g.translate(128+Math.cos(a)*d,128+Math.sin(a)*d);g.fillStyle=`rgb(${t},${t},${t})`;
  for(let q=0;q<5;q++){g.beginPath();g.ellipse(Math.cos(turn+q*1.257)*size*.62,Math.sin(turn+q*1.257)*size*.62,size*.62,size*.44,turn+q*1.257,0,Math.PI*2);g.fill()}
  g.fillStyle='rgb(214,190,120)';g.beginPath();g.arc(0,0,size*.2,0,Math.PI*2);g.fill();g.restore();
 }
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return tex;
}
// Small leaves with a lit and a shaded half, the lower ones darker. On a card with sky holes, or as a closed wall of a clipped hedge.
function paintLeaves(g,S,n,size,spread,seed){
 const r=random(seed);
 for(let i=0;i<n;i++){
  const k=i/n,a=r()*Math.PI*2,d=Math.sqrt(r())*S*.45,X=spread?r()*S:S/2+Math.cos(a)*d,Y=spread?r()*S:S/2+Math.sin(a)*d,l=size*(.75+r()*.6),w=l*(.27+r()*.12),t=(92+130*k+r()*33)|0,turn=r()*6.28;
  for(const ox of spread?[0,X<l?S:X>S-l?-S:0]:[0])for(const oy of spread?[0,Y<l?S:Y>S-l?-S:0]:[0]){   // a hedge repeats without a seam
   g.save();g.translate(X+ox,Y+oy);g.rotate(turn);
   for(const side of [-1,1]){const q=side>0?t:t*.8|0;g.fillStyle=`rgb(${q*.93|0},${q},${q*.84|0})`;g.beginPath();g.moveTo(0,-l/2);g.quadraticCurveTo(side*w*1.5,0,0,l/2);g.fill()}
   g.restore();if(!ox&&!oy&&spread&&X>=l&&X<=S-l&&Y>=l&&Y<=S-l)break;
  }
 }
}
let leafCard=null;
export const smallLeaves=()=>leafCard??=leafCardTexture(512,g=>{paintLeaves(g,512,430,34,false,4177);g.fillStyle='#b9c4ae';g.beginPath();g.arc(256,256,12,0,Math.PI*2);g.fill()});
function hedgeTexture(){   // 1 m repeat
 const S=512,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');g.fillStyle='#2b3524';g.fillRect(0,0,S,S);paintLeaves(g,S,2300,25,true,881);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t;
}

// Mown grass, 3 m repeat: single blades lying every way over dark roots, in soft patches (render-06).
function grassTexture(){
 const S=1024,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),r=random(5521);
 g.fillStyle='#2c3d1f';g.fillRect(0,0,S,S);g.lineCap='round';
 const patch=(x,y)=>.5+.25*Math.sin(x/S*12.566+Math.sin(y/S*6.283)*1.4)+.25*Math.sin(y/S*18.85+Math.cos(x/S*6.283)*1.7);
 for(let i=0;i<30000;i++){
  const x=r()*S,y=r()*S,t=.62*i/30000+.38*r(),p=patch(x,y),a=r()*6.28,l=7+r()*13;
  g.strokeStyle=`rgb(${38+t*46+p*13|0},${60+t*56+p*9|0},${26+t*28|0})`;g.lineWidth=1+r()*1.1;
  g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a)*l*.5+r()*3,y+Math.sin(a)*l*.5+r()*3,x+Math.cos(a+.4)*l,y+Math.sin(a+.4)*l);g.stroke();
 }
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1/3,1/3);t.anisotropy=8;return t;
}
// Standing blades for a tuft.
function tuftTexture(){
 const c=document.createElement('canvas');c.width=256;c.height=128;const g=c.getContext('2d'),r=random(313);
 for(let i=0;i<74;i++){const x=16+r()*224,h=50+r()*72,lean=(r()-.5)*44,w=2+r()*2.4,t=.45*i/74+.55*r();g.fillStyle=`rgb(${48+t*50|0},${74+t*56|0},${30+t*30|0})`;g.beginPath();g.moveTo(x-w,128);g.quadraticCurveTo(x+lean*.3,128-h*.6,x+lean,128-h);g.quadraticCurveTo(x+lean*.3+w,128-h*.6,x+w,128);g.fill()}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}

// ── The plan, scene metres [x west, z north], read off render-06 with the camera of that render restored from the facade of the
//    model (docs/LANDSCAPE.md §9; the scale model of the company shows the same). A shape is a chain of smooth curves joined at
//    sharp corners.
const FX=10.7,FZ=11.5,NZ=49,WX=36.5,EX=-25.6;   // the plot line: by the drive, its corner, north, west, east
const FOUNTAIN=[7.24,6.585];
const LAWNS={
 drive:[[[10.3,15.3],[7.6,16.4],[4.6,18.3],[2.2,20.8],[1.3,23.4],[2.3,26.2],[5.4,28.9],[10.3,31.8]],[[10.3,31.8],[10.3,15.3]]],
 leaf:[[[.3,26.6],[2.7,29.6],[5.9,32.8],[8.2,36.3],[9.5,40.6]],[[9.5,40.6],[6.6,38.5],[3.6,36.0],[1.2,33.2],[.1,30.0],[.3,26.6]]],
 corner:[[[10.3,15.3],[9.1,13.5],[9.0,11.6],[10.6,10.3],[14.4,9.6],[19.3,11.1]],[[19.3,11.1],[10.3,11.1]],[[10.3,11.1],[10.3,15.3]]],
 south:[[[21.8,11.1],[18.2,8.6],[15.4,5.6],[15.2,3.4],[17.6,2.3],[21.6,2.0],[25.2,2.3],[27.7,4.0],[30.2,7.2],[33.0,11.1]],[[33.0,11.1],[21.8,11.1]]],
 west:[[[28.6,-5.6],[31.5,-2.9],[34.0,1.2],[35.4,5.2],[35.7,8.6],[35.3,11.1]],[[35.3,11.1],[36.1,11.1]],[[36.1,11.1],[36.1,-5.6]],[[36.1,-5.6],[28.6,-5.6]]],
 inner:[[[-2.2,8.6],[-1.5,5.0],[.2,2.0],[2.6,-.4],[5.4,-2.0],[7.4,-2.3]],[[7.4,-2.3],[-2.2,-2.3]],[[-2.2,-2.3],[-2.2,8.6]]],
 north:[[[-10.6,48.6],[-13.2,47.2],[-15.6,44.2],[-18.6,40.6],[-22.2,38.1],[-25.2,37.4]],[[-25.2,37.4],[-25.2,48.6]],[[-25.2,48.6],[-10.6,48.6]]]
};
// The rubber of the playground goes round the north end of the tower.
// A green island with a tree by the way in from the east street (render-06), just north of the exit of js/streetscape.js.
const ISLAND=[[[-45.2,35.9],[-45.2,38.4],[-44.3,40.5],[-42.4,41.3],[-40.5,40.5],[-39.6,38.4],[-39.6,35.9]],[[-39.6,35.9],[-45.2,35.9]]];
const PAD=[[[-24.4,37.1],[-12,37.0],[-1.6,37.0],[1.6,37.1],[4.4,38.6],[7.2,40.6],[9.4,43.2],[10.2,46]],[[10.2,46],[10.2,48.5]],[[10.2,48.5],[-10.4,48.5]],[[-10.4,48.5],[-13.1,47.0],[-15.5,44.0],[-18.5,40.4],[-22.0,37.9],[-24.4,37.1]]];
const lineOf=chain=>chain.flatMap(run=>{const p=run.length<3?run.map(([x,z])=>new THREE.Vector3(x,0,z)):new THREE.CatmullRomCurve3(run.map(([x,z])=>new THREE.Vector3(x,0,z)),false,'centripetal').getPoints(run.length*6);return p.slice(0,-1).map(q=>[q.x,q.z])});
const within=(line,x,z)=>{let h=false;for(let i=0,j=line.length-1;i<line.length;j=i++){const [ax,az]=line[i],[bx,bz]=line[j];if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)h=!h}return h};
const toLine=(line,x,z)=>{let d=1e9;for(let i=0,j=line.length-1;i<line.length;j=i++){const [ax,az]=line[j],[bx,bz]=line[i],ex=bx-ax,ez=bz-az,t=Math.max(0,Math.min(1,((x-ax)*ex+(z-az)*ez)/(ex*ex+ez*ez||1)));d=Math.min(d,Math.hypot(x-ax-t*ex,z-az-t*ez))}return d};
const padLine=lineOf(PAD);
/** Is the point on the rubber of the playground? (the sound of steps, js/outdoor-walk.js) */
export const onRubber=(x,z)=>within(padLine,x,z);
// A flat piece of ground, uv in metres.
function flat(line,y){
 const g=new THREE.ShapeGeometry(new THREE.Shape(line.map(([x,z])=>new THREE.Vector2(x,-z))));g.rotateX(-Math.PI/2).translate(0,y,0);return g;
}
// A kerb along a closed line: its top, `w` wide inwards, and both sides.
function kerbOf(line,w,h){
 const p=[],n=line.length;let area=0;for(let i=0;i<n;i++){const [a,b]=line[i],[c,d]=line[(i+1)%n];area+=a*d-c*b}
 const s=area>0?1:-1,inner=line.map((q,i)=>{const [ax,az]=line[(i+n-1)%n],[bx,bz]=line[(i+1)%n];let ux=q[0]-ax,uz=q[1]-az,vx=bx-q[0],vz=bz-q[1];const a=Math.hypot(ux,uz)||1,b=Math.hypot(vx,vz)||1;ux/=a;uz/=a;vx/=b;vz/=b;
  let mx=-(uz+vz)*s,mz=(ux+vx)*s;const m=Math.hypot(mx,mz)||1;mx/=m;mz/=m;const k=Math.min(3,1/Math.max(.2,-mx*uz*s+mz*ux*s));return [q[0]+mx*w*k,q[1]+mz*w*k]});
 const quad=(a,b,c,d)=>p.push(...a,...b,...c,...a,...c,...d);
 for(let i=0;i<n;i++){const j=(i+1)%n,[a,b]=line[i],[c,d]=line[j],[e,f]=inner[i],[g,q]=inner[j];
  quad([a,h,b],[c,h,d],[g,h,q],[e,h,f]);quad([a,0,b],[c,0,d],[c,h,d],[a,h,b]);quad([e,h,f],[g,h,q],[g,h-.06,q],[e,h-.06,f])}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.computeVertexNormals();return g;
}

let lawnMat=null;
/** Mown grass of the yard and of the street lawns; uv in metres. */
export const lawnMaterial=()=>lawnMat??=snowOn(new THREE.MeshStandardMaterial({color:0xffffff,map:grassTexture(),roughness:.97}),{cover:.75,dry:.6,scale:4});
// A bush is a dark core with leaf cards standing out of it; the normals point outwards, so it is lit as one soft volume.
// Tall ones (thujas) use the same leaves.
export function bushGeometry(rand,cards,size,upright=false){
 const p=[],nr=[],u=[],c=[],v=new THREE.Vector3(),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),o=new THREE.Vector3(),one=new THREE.Vector3();
 const put=(g,matrix,shade)=>{const s=g.index?g.toNonIndexed():g,P=s.attributes.position,U=s.attributes.uv;
  for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(matrix);p.push(v.x,v.y,v.z);
   if(shade===null){u.push(.5,.5);c.push(.36,.38,.36)}else{u.push(U.getX(i),U.getY(i));c.push(shade,shade,shade)}
   v.y=v.y*.8+.15;v.normalize();nr.push(v.x,v.y,v.z)}};
 put(new THREE.IcosahedronGeometry(1,1),m.makeScale(.62,.62,.62),null);
 const card=new THREE.PlaneGeometry(1,1);
 for(let i=0;i<cards;i++){
  const y=upright?rand()*2-1:-.35+rand()*1.35,a=i*2.399+rand()*.5,r=Math.sqrt(Math.max(0,1-y*y));   // even spiral over the surface
  o.set(Math.cos(a)*r,y,Math.sin(a)*r).multiplyScalar(.78+rand()*.16);
  q.setFromEuler(e.set((rand()-.5)*1.5,-a+Math.PI/2+(rand()-.5)*1.1,(rand()-.5)*2));
  const k=size*(.8+rand()*.45);m.compose(o,q,one.set(k,k,1));put(card,m,.62+.3*Math.max(0,y)+rand()*.16);
 }
 const g=new THREE.BufferGeometry();
 for(const [n,d,k] of [['position',p,3],['normal',nr,3],['uv',u,2],['color',c,3]])g.setAttribute(n,new THREE.Float32BufferAttribute(d,k));
 return g;
}

const CROWNS=[[1,1,0],[.95,.76,1.3],[1.03,.58,2.5],[.9,.95,3.6],[.98,.84,4.7],[.86,.66,5.6]];
export const LOOKS={pink:'blossom',deep:[.60,.80,.50],fresh:[.98,1.28,.46]};
/** Trees with a thick crown, as in render-06: several trees in one place. spots: [x, z, height, look, height of the ground]. Returns a function that
 *  puts leaves inside the crowns: without them the sky and the paving show through from above; summer only. */
export function fullTrees(group,spots,{rand,touch,crowns}){
 const {pink,fresh}=LOOKS,tone=new THREE.Color();
 const trees=spots.flatMap(([x,z,height,look,y=.1],i)=>CROWNS.slice(0,crowns).map(([h,spread,turn],q)=>({x,z,y,height:height*h,spread,rotation:i*2.4+turn,kind:look===pink?pink:'deciduous',look,q})));
 // Raspberry pink blossoms, deep green limes and fresh light ones (render-06, 08).
 for(const mesh of createTrees(group,trees).meshes){
  trees.filter(t=>t.kind===mesh.userData.treeKind).forEach((t,i)=>{const k=(.9+rand()*.2)*(t.q?.86:1),[r,g,b]=t.look===pink?[1.22,.33,.90]:t.look;mesh.setColorAt(i,tone.setRGB(r*k,g*k,b*k))});
  mesh.instanceColor.needsUpdate=true;
 }
 return ()=>{
  const inner=trees.filter(t=>!t.q).flatMap(t=>[[t,.58,.25,.17],[t,.78,.18,.17]]),d=new THREE.Object3D();
  const m=new THREE.InstancedMesh(bushGeometry(rand,touch?40:66,.5),shrubMaterial({cover:.3},smallLeaves()),inner.length);
  inner.forEach(([t,y,r,h],i)=>{
   const H=t.height,k=.9+rand()*.2,c=t.look===pink?[1.0,.27,.62]:t.look===fresh?[.52,.72,.20]:[.27,.42,.20];d.position.set(t.x,t.y-.1+y*H,t.z);d.rotation.set(0,rand()*6.28,0);d.scale.set(r*H*k,h*H,r*H*k);d.updateMatrix();
   m.setMatrixAt(i,d.matrix);m.setColorAt(i,tone.setRGB(...c))});
  m.receiveShadow=true;m.frustumCulled=false;group.add(m);onSeason(s=>{m.count=s.leaf.value>.95&&s.autumn.value<.12&&s.spring.value<.3?inner.length:0});
 };
}

export function createCourtyard(group,box){
 const touch=document.documentElement.classList.contains('is-touch');
 const before=group.children.length;let seed=97531;const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
 const dummy=new THREE.Object3D();
 const add=(mesh,shadow=true)=>{mesh.castShadow=shadow;mesh.receiveShadow=true;group.add(mesh);return mesh};
 const many=(geometry,material,list,put,shadow=true)=>{const mesh=new THREE.InstancedMesh(geometry,material,Math.max(1,list.length));mesh.count=list.length;list.forEach((q,i)=>{dummy.position.set(0,0,0);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);put(q,dummy,mesh,i);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)});return add(mesh,shadow)};
 const white=g=>g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1),3));   // shrubMaterial reads colours
 const block=new THREE.BoxGeometry(1,1,1),tone=new THREE.Color();
 // [x, y, z, sx, sy, sz, colour, rx, ry, rz]
 const blocks=(list,material,shadow=true)=>many(block,material,list,([x,y,z,sx,sy,sz,c,rx=0,ry=0,rz=0],d,mesh,i)=>{d.position.set(x,y,z);d.rotation.set(rx,ry,rz,'YXZ');d.scale.set(sx,sy,sz);if(c!==undefined)mesh.setColorAt(i,tone.set(c))},shadow);

 // ── Paving: grey setts from wall to fence; round the fountain they are laid in circles.
 const COOL=0xe0e2ea,paveTex=paverTexture(),paveBump=paverTexture(true);paveTex.repeat.set(.8,.8);paveBump.repeat.copy(paveTex.repeat);
 add(new THREE.Mesh(flat([[-2.8,-2.8],[WX,-2.8],[WX,FZ],[FX,FZ],[FX,NZ],[EX,NZ],[EX,34.6],[-2.8,34.6]],.03),groundLayer(new THREE.MeshStandardMaterial({color:COOL,map:paveTex,bumpMap:paveBump,bumpScale:.024,roughness:.92}),4)),false);
 const [cx,cz]=FOUNTAIN;
 const plaza=new THREE.Mesh(new THREE.CircleGeometry(7.4,72),groundLayer(new THREE.MeshStandardMaterial({map:paverTexture(false,true),color:COOL,bumpMap:paverTexture(true,true),bumpScale:.02,roughness:.92}),4));
 plaza.rotation.x=-Math.PI/2;plaza.position.set(cx,.036,cz);add(plaza,false);

 // ── Lawns: leaves with sharp tips, a low kerb round each.
 const lawns=Object.entries(LAWNS).map(([name,chain])=>({name,line:lineOf(chain)}));
 const grassMat=lawnMaterial();
 lawns.push({name:'island',line:lineOf(ISLAND)});
 add(new THREE.Mesh(mergeGeometries(lawns.map(l=>flat(l.line,.12))),grassMat),false);
 add(new THREE.Mesh(mergeGeometries(lawns.map(l=>kerbOf(l.line,.12,.15))),new THREE.MeshStandardMaterial({color:0xcfc8bc,roughness:.85,side:THREE.DoubleSide})),false);

 // ── Trees where render-06 and the scale model have them; pink — flowering.
 const {pink,deep,fresh}=LOOKS;   // several crowns in one: as thick as in the render
 const trees=[
  [6.7,19.6,7.6,deep],[3.0,23.0,4.9,deep],[6.2,26.6,5.4,pink],[2.9,32.6,7.0,deep],[-.2,.0,6.0,pink],[11.0,12.4,5.0,pink],
  [20.4,6.9,8.2,deep],[25.0,4.2,5.4,pink],[29.2,8.6,5.0,deep],[33.6,-3.6,8.2,fresh],[-22.6,43.6,8.6,deep],[-17.8,45.6,5.4,deep],[-42.4,38.2,7.0,deep],
  [23.4,24.6,10.4,fresh],[30.4,32.0,9.6,deep],[25.2,40.2,8.8,fresh],[28.6,23.4,8.6,deep],[22.0,31.6,8.4,deep],[33.0,26.0,8.8,fresh],[21.6,36.6,7.4,fresh],[32.6,39.4,9.0,deep]
 ];
 const fillCrowns=fullTrees(group,trees,{rand,touch,crowns:touch?3:6});

 // ── Shrubs and flowers.
 const MAX_SHRUBS=1100,MAX_FLOWERS=4200;
 const shrubs=new THREE.InstancedMesh(bushGeometry(rand,touch?40:66,touch?.62:.52),shrubMaterial({cover:.55,dry:.2,scale:4},smallLeaves()),MAX_SHRUBS);
 const flowerMat=new THREE.MeshStandardMaterial({map:flowerTexture(),color:0xffffff,side:THREE.DoubleSide,alphaTest:.42,transparent:false,roughness:1});   // petal cards
 const flowers=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),flowerMat,MAX_FLOWERS);
 const greens=[0x4f6f3c,0x5e7d45,0x44623a,0x6c8a4c,0x3d5a3c],reds=[0x7a2f42,0x6a2838];
 const petals=[[0xd0243f,0xe04a5c,0xb81c3c],[0xffffff,0xf6f3f2,0xece9f2],[0xe88fb0,0xd9608f,0xf3bfd2]];
 fillCrowns();
 let si=0,fi=0;
 const shrub=(x,z,sz,red=false,y=.1)=>{if(si>=MAX_SHRUBS)return;
  dummy.position.set(x,y+sz*.45,z);dummy.scale.set(sz*1.35,sz*(red?1.2:.95),sz*1.35);dummy.rotation.set(0,rand()*6.28,0);dummy.updateMatrix();
  const pal=red?reds:greens;shrubs.setMatrixAt(si,dummy.matrix);shrubs.setColorAt(si++,tone.set(pal[Math.floor(rand()*pal.length)]).multiplyScalar(red?1.7:2.3))};
 const bloom=(x,y,z,pal)=>{if(fi>=MAX_FLOWERS)return;const k=.18+rand()*.16;
  dummy.position.set(x,y,z);dummy.scale.set(k,k,1);dummy.rotation.set(-.9+rand()*1.1,rand()*6.28,rand()*1.2);dummy.updateMatrix();
  flowers.setMatrixAt(fi,dummy.matrix);flowers.setColorAt(fi++,tone.set(pal[Math.floor(rand()*3)]))};
 // The lawns stay open in the middle; dense planting follows their curved edges in groups of one kind: dark shrubs behind, small red and
 // white flowers in front. The beds in the corner, at the north end and by the boat are planted all over (render-06).
 const FULL={inner:.86,north:1.15,west:1.2};
 for(const {name,line} of lawns){
  const fence=(x,z)=>Math.abs(x-10.3)<.5||Math.abs(z-11.1)<.5&&x>10||x>35.7||z>48||x<-24.8&&x>-30,step=FULL[name];
  if(step){const X=line.map(p=>p[0]),Z=line.map(p=>p[1]);
   for(let x=Math.min(...X)+.4;x<Math.max(...X);x+=step)for(let z=Math.min(...Z)+.4;z<Math.max(...Z);z+=step){const a=x+(rand()-.5)*.5,b=z+(rand()-.5)*.5;if(within(line,a,b)&&toLine(line,a,b)>.45&&!onSteps(a,b,.3))shrub(a,b,(name==='inner'?.4:.46)+rand()*.38,rand()<.12)}}
  if(name==='island'){for(let i=0;i<9;i++)shrub(-42.4+(rand()-.5)*2.4,38.2+(rand()-.5)*1.6,.4+rand()*.3);continue}
  let t=0;
  for(let i=0;i<line.length;i++){
   const [ax,az]=line[i],[bx,bz]=line[(i+1)%line.length],L=Math.hypot(bx-ax,bz-az);
   for(let s=0;s<L;s+=.16){t+=.16;
    const x=ax+(bx-ax)*s/L,z=az+(bz-az)*s/L;if(fence(x,z))continue;
    let nx=-(bz-az)/L,nz=(bx-ax)/L;if(!within(line,x+nx*.3,z+nz*.3)){nx=-nx;nz=-nz}
    const drift=Math.floor(t/2.1),patch=(drift*7+name.length)%6,far=.25+rand()*.55,X=x+nx*far,Z=z+nz*far,boat=name==='west'||name==='south'&&x>25.5;
    if(patch===5&&!boat||!within(line,X,Z)||onSteps(X,Z,.3))continue;
    if(rand()<.3)shrub(x+nx*(1+rand()*.5),z+nz*(1+rand()*.5),.32+rand()*.3,patch===1&&rand()<.3);
    if(patch<3||boat)for(let q=0;q<2;q++)bloom(X+(rand()-.5)*.3,.26+rand()*.2,Z+(rand()-.5)*.3,petals[boat?Math.floor(t/.9)%2:drift%5===2?2:drift%2]);
   }
  }
 }
 // White hydrangeas behind the boat and at the north fence.
 for(const [x0,x1,z0,z1,n] of [[33.4,35.8,8.6,10.7,30],[-21.2,-15.2,46.6,48.0,22],[31.8,34.6,-5.0,-3.2,12]])for(let i=0;i<n;i++){const x=x0+rand()*(x1-x0),z=z0+rand()*(z1-z0),y=.5+rand()*.3;if(i%3===0)shrub(x,z,.6);for(let q=0;q<4;q++)bloom(x+(rand()-.5)*.24,y+rand()*.16,z+(rand()-.5)*.24,petals[1])}
 // The garden of the neighbours under its trees.
 for(let i=0;i<60;i++){const e=i%4,a=rand();shrub(e<2?19.6+a*16:e===2?19.7+rand()*2:33.6+rand()*2,e===0?20.6+rand()*2:e===1?41+rand()*2:20.6+a*22,.6+rand()*.6)}
 // Standing blades of grass, seen when one walks here; computers only.
 if(!touch){
  const blades=new THREE.PlaneGeometry(.34,.13).translate(0,.06,0),two=mergeGeometries([blades,blades.clone().rotateY(1.57)]),up=two.attributes.normal;for(let i=0;i<up.count;i++)up.setXYZ(i,0,1,0);
  const spots=[];for(const {name,line} of lawns){const X=line.map(p=>p[0]),Z=line.map(p=>p[1]),x0=Math.min(...X),x1=Math.max(...X),z0=Math.min(...Z),z1=Math.max(...Z);for(let i=0,n=(x1-x0)*(z1-z0)*13;i<n;i++){const x=x0+rand()*(x1-x0),z=z0+rand()*(z1-z0);if(within(line,x,z)&&toLine(line,x,z)>.2)spots.push([x,z])}}
  many(white(two),shrubMaterial({cover:.75,dry:.6,scale:4},tuftTexture()),spots,([x,z],d)=>{const k=.7+rand()*.6;d.position.set(x,.11,z);d.rotation.y=rand()*3.14;d.scale.set(k,k,k)},false);
 }
 // Bigger bushes in groups on the lawns (scale model).
 for(const [x,z,s,red] of [[8.9,21.4,.62],[9.2,22.6,.5,1],[4.6,24.6,.55],[8.4,28.6,.5,1],[17.8,5.0,.6],[22.6,8.9,.62,1],[24,9.4,.5],[31.0,10.1,.55],[27.2,6.2,.55,1],[34.9,-1.4,.7],[35.2,3.0,.6],[-20.2,42.6,.8],[-24.2,40.4,.7],[-24,46.6,.75],[-15.4,46.8,.6,1],[-20.6,47.6,.7],[1.4,30.2,.5],[5.6,35.4,.5,1],[13.6,10.3,.45,1]])for(let i=0;i<5;i++)shrub(x+(rand()-.5)*1.3,z+(rand()-.5)*1.1,s*(.75+rand()*.4),!!red&&rand()<.7);
 // Low planting along the tower walls, on the dark strip between the paving and the stone (render-06, 10); doors stay clear.
 const wallRow=(from,to,skip,point)=>{for(let t=from;t<to;t+=.72){
  if(t>skip[0]&&t<skip[1])continue;
  const [x,z]=point(t+rand()*.2);if(onSteps(x,z,.3))continue;
  shrub(x,z,.25+rand()*.1,false,.02);if(rand()<.35)for(let i=0;i<4;i++)bloom(x+(rand()-.5)*.6,.3+rand()*.2,z+(rand()-.5)*.6,petals[t%7<4?1:0]);
 }};
 wallRow(9.2,34,[18.2,26],t=>[-2.45,t]);wallRow(21,26.6,[0,0],t=>[t,-2.45]);wallRow(-24.6,-4.6,[0,0],t=>[t,35.5]);
 shrubs.count=si;flowers.count=fi;add(shrubs,false);add(flowers,false);flowers.frustumCulled=false;onSeason(s=>{flowers.count=s.leaf.value>.5?fi:0});   // not `visible`: that belongs to js/construction.js

 // Thujas in square stone tubs stand either side of both doors (owner, 2026-11-17: clear of the entrances).
 const planters=[[-1.6,17.4],[-1.6,26.8],[7.8,-1.6],[21.6,-1.6]];
 many(new THREE.CylinderGeometry(.52,.42,.68,4).rotateY(Math.PI/4),new THREE.MeshStandardMaterial({color:0xb9ad9b,roughness:.88}),planters,([x,z],d)=>d.position.set(x,.36,z),false);
 const thujaPalette=[0x2c4d36,0x355c3e,0x3f6845,0x274430];
 many(bushGeometry(rand,60,.5,true),shrubMaterial({cover:.5,dry:.15},smallLeaves()),planters.flatMap(p=>[[1.18,.48,.62],[1.78,.41,.66],[2.38,.31,.62],[2.90,.20,.52]].map(l=>[...p,...l])),([x,z,y,rx,ry],d,mesh,i)=>{
  const k=.88+rand()*.22;d.position.set(x,y,z);d.rotation.set(0,rand()*6.28,0);d.scale.set(rx*k,ry*k,rx*k);mesh.setColorAt(i,tone.set(thujaPalette[i%4]).multiplyScalar(2.1+rand()*.5))});

 // ── Benches: two on the plaza, one on the path, two on the playground. Timber slats on a dark frame with armrests (render-15).
 const wood=new THREE.MeshStandardMaterial({color:0xa9805d,roughness:.75});
 const darkMetal=new THREE.MeshStandardMaterial({color:0x353b3a,metalness:.6,roughness:.4});
 const SLATS=[...[-.23,-.115,0,.115,.23].map(z=>[0,.52,z,1.8,.04,.09,0]),...[0,1,2,3].map(i=>[0,.64+i*.115,-.29-i*.03,1.8,.09,.035,-.25])];
 const FRAME=[-.78,.78].flatMap(x=>[[x,.25,.24,.05,.5,.05,0],[x,.25,-.24,.05,.5,.05,0],[x,.48,0,.05,.04,.56,0],[x,.8,-.345,.05,.62,.04,-.25],[x,.74,-.04,.05,.035,.56,0],[x,.62,.22,.05,.24,.04,0]]);
 const benches=[...BENCHES,[4.5,30.2,-.75],[-11.6,46.6,2.75],[8.6,46.9,Math.PI*1.25]];   // [x, z, turn]: the seat looks along its +z
 const pivot=new THREE.Object3D(),piece=new THREE.Object3D();
 for(const [parts,material] of [[SLATS,wood],[FRAME,darkMetal]]){
  const mesh=new THREE.InstancedMesh(block,material,benches.length*parts.length);
  benches.forEach(([x,z,turn],i)=>{pivot.position.set(x,0,z);pivot.rotation.y=turn;pivot.updateMatrix();parts.forEach(([px,y,pz,sx,sy,sz,tilt],j)=>{piece.position.set(px,y,pz);piece.rotation.set(tilt,0,0);piece.scale.set(sx,sy,sz);piece.updateMatrix();mesh.setMatrixAt(i*parts.length+j,piece.matrix.premultiply(pivot.matrix))})});
  add(mesh);
 }
 many(new THREE.CylinderGeometry(.22,.2,.78,14),darkMetal,benches.map(([x,z,a])=>[x+Math.cos(a)*1.4,z-Math.sin(a)*1.4]),([x,z],d)=>d.position.set(x,.42,z));   // litter bins

 // ── Playground (render-06, 10): warm sand rubber with pointed yellow-green leaves, three slatted towers with a steel slide,
 //    a jumping disc, red domes, pull-up bars.
 const scaled=(t,k)=>{t.map.repeat.set(k,k);t.roughnessMap.repeat.set(k,k);return t},epdm=scaled(epdmTextures('#cf9562','rgba(226,190,160,0.34)','rgba(92,54,40,0.30)',19),.55),spot=scaled(epdmTextures('#dcdad2','rgba(255,255,255,0.30)','rgba(70,66,56,0.24)',37),.5);
 add(new THREE.Mesh(flat(padLine,.1),new THREE.MeshStandardMaterial({map:epdm.map,roughnessMap:epdm.roughnessMap,roughness:.95})),false);
 add(new THREE.Mesh(kerbOf(padLine,.08,.105),new THREE.MeshStandardMaterial({color:0xa9a297,roughness:.9,side:THREE.DoubleSide})),false);
 {
  const leaves=[   // [colour, chain]
   [0xb3b56c,[[[1.9,38.0],[4.6,40.2],[6.8,43.2],[8.0,47.4]],[[8.0,47.4],[5.0,46.2],[2.7,43.6],[1.6,40.8],[1.9,38.0]]]],
   [0xd9cc83,[[[2.6,46.0],[-.6,47.6],[-5.2,47.9]],[[-5.2,47.9],[-3.0,45.8],[2.6,46.0]]]],
   [0xb3b56c,[[[-8.6,38.0],[-12.4,38.4],[-15.8,40.4]],[[-15.8,40.4],[-13.4,42.0],[-10.6,41.0],[-8.6,38.0]]]],
   [0xd9cc83,[[[-9.2,46.9],[-10.8,45.0],[-11.4,42.6]],[[-11.4,42.6],[-9.0,43.8],[-9.2,46.9]]]]
  ].map(([c,chain])=>{const g=flat(lineOf(chain),.104),n=g.attributes.position.count,a=new Float32Array(n*3);tone.set(c);for(let i=0;i<n;i++)tone.toArray(a,i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g});
  add(new THREE.Mesh(mergeGeometries(leaves),groundLayer(new THREE.MeshStandardMaterial({vertexColors:true,map:spot.map,roughnessMap:spot.roughnessMap,roughness:.95}),6)),false);
  many(new THREE.SphereGeometry(1,28,12,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0xa04a42,roughness:.85}),[[4.3,41.9,.55],[2.3,39.5,.42],[8.7,45.4,.45]],([x,z,r],d)=>{d.position.set(x,.09,z);d.scale.set(r,r*.62,r)});
  for(const [r,h,c] of [[1.15,.16,0x6d3344],[.74,.2,0xd9c24a],[.36,.24,0x6d3344]]){const disc=new THREE.Mesh(new THREE.CylinderGeometry(r,r+.05,h,40),new THREE.MeshStandardMaterial({color:c,roughness:.85}));disc.position.set(5.9,.1+h/2,39.9);add(disc)}
 }
 const boxes=[],WOOD=0xcfb3a2,ROOF=0x9d6b65,part=(x,y,z,sx,sy,sz,rx=0,rz=0,c=WOOD)=>boxes.push([x,y,z,sx,sy,sz,c,rx,0,rz]);
 function playTower(x,z,h){   // tall posts, upright slats, a slatted roof with a ridge
  const R=1.3,top=h+1.75;
  for(const dx of [-R,R])for(const dz of [-R,R]){part(x+dx,(top+.25)/2,z+dz,.15,top+.25,.15);part(x+dx,top+.3,z+dz,.2,.1,.2)}
  part(x,h,z,2*R,.1,2*R);part(x,h*.5,z,2*R,.08,2*R*.5);
  for(let d=-R+.16;d<R-.05;d+=.17){
   const cut=1.05+.25*Math.sin(d*3);
   for(const s of [-1,1]){part(x+d,h+cut/2-.1,z+s*R,.085,cut,.04);if(s<0||h>3)part(x+d,h*.42,z+s*R,.085,h*.62,.04)}
   part(x-R,h+cut/2-.1,z+d,.04,cut,.085);if(d>0)part(x+R,h+cut/2-.1,z+d,.04,cut,.085);
  }
  for(const s of [-1,1]){
   for(let q=0;q<8;q++){const t=(q+.5)/8;part(x+s*R*1.08*t,top+.95-.85*t,z,.13,.035,2*R+.25,0,-s*.55,ROOF)}
   for(const e of [-1,1])part(x+s*R*.54,top+.49,z+e*R,1.65,.1,.07,0,-s*.55);
   part(x,h*.5,z+s*R,Math.hypot(2*R,h*.8),.09,.05,0,s*Math.atan2(h*.8,2*R));part(x,top,z+s*R,2*R,.1,.06);part(x+s*R,top,z,.06,.1,2*R);
  }
 }
 playTower(.8,45.2,3.3);playTower(-.4,40.5,2.8);playTower(-4.8,42.9,2.3);
 part(.2,3.05,42.85,.95,.08,2.15,-.23);part(-2.6,2.55,41.7,2.0,.08,.95,0,.25);                       // bridges
 for(const s of [-.47,.47]){part(.2+s,3.75,42.85,.05,.07,2.15,-.23);part(-2.6,3.2,41.7+s,2.0,.07,.05,0,.25)}
 part(-6.75,1.15,42.9,.08,2.9,1.2,0,-.42);for(let i=0;i<7;i++)part(-7.25+i*.15,.3+i*.33,42.9,.1,.06,1.2);   // a climbing board
 blocks(boxes,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.8}));
 const steel=new THREE.MeshStandardMaterial({color:0xb4babd,metalness:.7,roughness:.3,side:THREE.DoubleSide});
 const slide=new THREE.CatmullRomCurve3([[1.9,3.85,45.2],[3.0,3.7,45.5],[4.3,3.1,46.5],[5.5,2.4,46.4],[6.1,1.75,45.2],[6.4,1.15,44.0],[7.1,.72,43.0],[8.2,.5,42.2]].map(p=>new THREE.Vector3(...p)));
 add(new THREE.Mesh(new THREE.TubeGeometry(slide,90,.47,18,false),steel));
 blocks([[4.5,1.25,46.55],[6.3,.42,44.4]].map(([x,y,z])=>[x,y,z,.09,2*y,.09]),darkMetal);
 {   // pull-up bars of three heights and a pair of parallel bars
  const bars=[];for(const [x,z,h] of [[-15.6,40.2,2.5],[-14.0,40.9,2.2],[-12.4,41.6,1.8],[-10.8,42.3,1.5]])bars.push([x,h/2+.05,z,.09,h,.09,0x343a3a]);
  for(const [x,z,h] of [[-14.8,40.55,2.42],[-13.2,41.25,1.75],[-11.6,41.95,1.45]])bars.push([x,h,z,1.75,.05,.05,0x343a3a,0,-.41,0]);
  for(const s of [0,.62]){bars.push([-18.6+s*.4,1.2,39.0-s*.9,2.0,.05,.05,0xa86446,0,-.41,0]);for(const e of [-.9,.9])bars.push([-18.6+s*.4+e*.917,.65,39.0-s*.9+e*.4,.07,1.15,.07,0x343a3a])}
  blocks(bars,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.6,metalness:.3}));
 }

 // ── The plot line (render-06, the scale model): clipped hedges between low light walls, no railings. On the east side a gate.
 {
  const stone=new THREE.MeshStandardMaterial({color:0xe0e0e0,roughness:.8}),walls=[],caps=[],hedge=[];
  // [x0,z0,x1,z1,'wall'|'hedge']
  const runs=[
   [FX,FZ,FX,14.6,1],[FX,14.6,FX,21.8,0],[FX,21.8,FX,25.6,1],[FX,25.6,FX,32.9,0],[FX,32.9,FX,37,1],[FX,37,FX,45.4,0],[FX,45.4,FX,NZ,1],
   [FX,FZ,13,FZ,1],[13,FZ,20.4,FZ,0],[20.4,FZ,25,FZ,1],[25,FZ,33.6,FZ,0],[33.6,FZ,WX,FZ,1],
   [FX,NZ,8,NZ,1],[8,NZ,-3,NZ,0],[-3,NZ,-7,NZ,1],[-7,NZ,-21.5,NZ,0],[-21.5,NZ,EX,NZ,1],
   [WX,FZ,WX,8.6,1],[WX,8.6,WX,-3.2,0],[WX,-3.2,WX,-6,1],[EX,NZ,EX,45,1],[EX,45,EX,38.8,0]];
  for(const [x0,z0,x1,z1,wall] of runs){
   const x=(x0+x1)/2,z=(z0+z1)/2,lx=Math.abs(x1-x0),lz=Math.abs(z1-z0),t=.24;
   if(wall){walls.push([x,.46,z,lx+t,.92,lz+t]);caps.push([x,.95,z,lx+t+.08,.07,lz+t+.08])}
   else{walls.push([x,.14,z,lx||t,.28,lz||t]);hedge.push([x,z,lx,lz])}
  }
  blocks(walls,stone);blocks(caps,new THREE.MeshStandardMaterial({color:0x4a4b4a,roughness:.7}));
  // A clipped hedge: closed walls of small leaves, single shoots standing out of them.
  const clipped=hedge.map(([x,z,lx,lz])=>{const w=Math.max(.72,lx),d=Math.max(.72,lz),h=.98,g=new THREE.BoxGeometry(w,h,d),u=g.attributes.uv;for(let i=0;i<24;i++)u.setXY(i,u.getX(i)*(i<8?d:w),u.getY(i)*(i>7&&i<16?d:h));return g.translate(x,.12+h/2,z)});
  add(new THREE.Mesh(mergeGeometries(clipped),snowOn(new THREE.MeshStandardMaterial({map:hedgeTexture(),color:0x768e5e,roughness:.95}),{cover:.6,dry:.2,scale:4})));
  const shoots=hedge.flatMap(([x,z,lx,lz])=>{const L=Math.max(lx,lz),n=Math.round(L*(touch?7:16));return Array.from({length:n},()=>{const t=(rand()-.5)*L,o=(rand()-.5)*.72,top=rand()<.55,side=rand()<.5?-.36:.36,a=top?o:side;return [x+(lx?t:a),top?1.1:.2+rand()*.9,z+(lx?a:t)]})});
  many(white(new THREE.PlaneGeometry(.26,.26)),shrubMaterial({cover:.5,dry:.2,scale:4},smallLeaves()),shoots,([x,y,z],d,mesh,i)=>{d.position.set(x,y,z);d.rotation.set(-1+rand()*1.2,rand()*6.28,rand()*6);mesh.setColorAt(i,tone.set(0x5f7a48).multiplyScalar(.75+rand()*.5))},false);
  const gate=[];for(const z of [35.9,38.7])gate.push([EX,.85,z,.12,1.7,.12]);for(let z=36.1;z<38.6;z+=.14)gate.push([EX,.8,z,.025,1.35,.025]);for(const y of [.2,1.45])gate.push([EX,y,37.3,.05,.05,2.7]);
  blocks(gate,darkMetal);
 }

 // ── The drive round the yard of the neighbours: asphalt without markings, pavements along the plot; behind it their light wall with
 //    piers, a lawn and big trees (render-06). The north and west legs lead to the existing exits.
 {
  const asp=asphaltTextures(),X0=12.4,X1=18.2,Z0=13.4,Z1=19.3,XW0=37.9,XW1=41.6,ZN0=44.6,ZN1=49.8,asphalt=groundLayer(new THREE.MeshStandardMaterial({color:0xb4b4bc,map:asp.map,roughnessMap:asp.roughnessMap,roughness:.92}),4);
  const outer=[[X0,Z0],[XW0,Z0],[XW0,2],[XW1,2],[XW1,ZN1],[X0,ZN1]],yard=[[X1,Z1],[XW0,Z1],[XW0,ZN0],[X1,ZN0]];
  const shape=new THREE.Shape(outer.map(([x,z])=>new THREE.Vector2(x,-z)));shape.holes.push(new THREE.Path(yard.map(([x,z])=>new THREE.Vector2(x,-z))));
  add(new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI/2).translate(0,.022,0),asphalt),false);
  const kerb=0x85878c,k=(x0,z0,x1,z1)=>[(x0+x1)/2,.07,(z0+z1)/2,Math.abs(x1-x0)+.14,.14,Math.abs(z1-z0)+.14,kerb];
  const lines=[k(X0,Z0,X0,ZN1),k(X0,Z0,XW0,Z0),k(XW0,Z0,XW0,2),k(X1,Z1,XW0,Z1),k(X1,Z1,X1,ZN0),k(XW0,Z1,XW0,ZN0),k(X1,ZN0,XW0,ZN0)];
  blocks(lines,groundLayer(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.88}),5),false);
  const pave=new THREE.MeshStandardMaterial({color:COOL,map:paveTex,bumpMap:paveBump,bumpScale:.024,roughness:.92});
  add(new THREE.Mesh(mergeGeometries([flat([[FX,FZ],[WX+1.4,FZ],[WX+1.4,Z0],[X0,Z0],[X0,ZN1],[FX,ZN1]],.05),flat([[WX,-6],[XW0,-6],[XW0,FZ],[WX,FZ]],.05)]),groundLayer(pave,5)),false);
  const YX0=X1+.5,YX1=XW0-1.4,YZ0=Z1+.5,YZ1=ZN0-.5;
  add(new THREE.Mesh(flat([[YX0,YZ0],[YX1,YZ0],[YX1,YZ1],[YX0,YZ1]],.06),grassMat),false);
  add(new THREE.Mesh(flat([[YX1,Z1],[XW0,Z1],[XW0,ZN0],[YX1,ZN0]],.05),groundLayer(pave,5)),false);
  const wall=[],piers=[],rails=[],sand=0xd8c3a0;
  for(const [x0,z0,x1,z1] of [[YX0,YZ0,YX1,YZ0],[YX0,YZ0,YX0,YZ1],[YX1,YZ0,YX1,YZ1],[YX0,YZ1,YX1,YZ1]]){
   const lx=x1-x0,lz=z1-z0,L=lx+lz,n=Math.round(L/6);wall.push([(x0+x1)/2,.8,(z0+z1)/2,lx||.18,1.6,lz||.18,sand]);
   rails.push([(x0+x1)/2,2.02,(z0+z1)/2,lx||.04,.04,lz||.04]);for(let t=.2;t<L;t+=.22)rails.push([x0+(lx?t:0),1.82,z0+(lx?0:t),.02,.46,.02]);
   for(let i=0;i<=n;i++)piers.push([x0+lx*i/n,z0+lz*i/n]);
  }
  blocks([...wall,...piers.map(([x,z])=>[x,1.05,z,.5,2.1,.5,0xe3d3b6])],new THREE.MeshStandardMaterial({color:0xffffff,roughness:.85}));
  many(new THREE.ConeGeometry(.42,.24,4).rotateY(Math.PI/4),new THREE.MeshStandardMaterial({color:0xe9e1d2,roughness:.8}),piers,([x,z],d)=>d.position.set(x,2.22,z));
  blocks(rails,darkMetal,false);
  createCars(group,[[40.6,27,Math.PI/2],[40.6,34.5,-Math.PI/2]],4242);
 }

 // ── Low lights along the paths, lamps where render-06 has them.
 const bollardPos=[[-.6,10.4],[-.9,14.6],[-.4,20],[.9,28.2],[3.9,33.8],[14.2,1.2],[24.0,.6],[28.6,2.2],[33.6,9.6],[1.0,2.8],[5.2,-1.0],[12.8,3.0],[-6,36.3],[-13,36.3],[-20,36.3]];
 many(new THREE.CylinderGeometry(.07,.08,.75,10),darkMetal,bollardPos,([x,z],d)=>d.position.set(x,.4,z));
 const capMat=new THREE.MeshStandardMaterial({color:0xfff1d8,emissive:0xffcf8a,emissiveIntensity:0});
 many(new THREE.CylinderGeometry(.075,.075,.12,10),capMat,bollardPos,([x,z],d)=>d.position.set(x,.84,z),false);
 const lamps=[[8.4,14.6],[15.2,8.9],[-.2,24.9],[9.7,44.0],[-16.4,38.0],[5.4,34.4],[26.6,1.6]];

 // Soft baked contact shadows under benches and tubs (1 draw call).
 many(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:contactShadowTexture(),transparent:true,opacity:.52,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6}),
  [...benches.map(([x,z,a])=>[x,z,2.2,1,a]),...planters.map(([x,z])=>[x,z,1.25,1.25,0])],([x,z,sx,sz,a],d)=>{d.position.set(x,onRubber(x,z)?.115:.045,z);d.rotation.y=a;d.scale.set(sx,1,sz)},false);

 const features=createCourtyardFeatures(group,{cx,cz,bollards:bollardPos,lamps});
 for(const o of group.children.slice(before))o.userData.yard=true;
 function setNight(strength){   // follows the sun, not the clock: in June it is still light at 19:30
  capMat.emissiveIntensity=.05+3.2*strength;
  features.setNight(strength);
 }
 return {setNight,update:features.update,jet:features.jet,fountain:new THREE.Box3(new THREE.Vector3(cx-3,.2,cz-3),new THREE.Vector3(cx+3,3.8,cz+3))};   // the moving water
}
