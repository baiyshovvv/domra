// Inner courtyard laid out from the general plan (ГП.АР.pdf, sheets ГП-3 and ГП-5, M1:500) and
// dressed after the renders (Токтоналиева .pdf: render-06, 07, 08, 15, 16): an L-shaped paved yard
// between the two towers with kerbed lawn beds, the playground strip along the north-east tower,
// a fountain plaza (renders only, in the place of the central bed), benches and bollard lights.
// Measured plan, scene mapping and what is assumed: docs/LANDSCAPE.md, section 8.
import * as THREE from 'three';
import {onSteps} from './building-base.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {createCourtyardFeatures} from './courtyard-features.js';
import {createTrees,getFoliageTexture} from './trees.js';
import {createCars} from './cars.js';
import {groundLayer,asphaltTextures,contactShadowTexture} from './detail-noise.js';
import {onSeason,snowOn} from './season.js';

// Plan frame: w = metres west of the north-east tower's yard wall, n = metres north of the
// south-west tower's yard wall. In this GLB, west is +x and north is +z (see LANDSCAPE.md §8);
// both walls are 2.6 m from the model centre, and the model is ~3% (x) / ~10% (z) larger than
// the plan dimensions, so plan metres are stretched to keep beds and doors on the model's walls.
const WALL=2.6,KX=1.03,KZ=1.1;

function paverTexture(relief=false,fan=false){
 const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');
 g.fillStyle=relief?'#2e2e2e':'#75726b';g.fillRect(0,0,512,512);
 let s=7;const r=()=>{s=(s*16807)%2147483647;return s/2147483647};
 if(fan){
  // Wedges are laid in staggered radial courses around the fountain.
  for(let ring=0;ring<9;ring++){
   const inner=ring*45,outer=inner+44,n=Math.max(12,Math.round((inner+outer)*Math.PI/54));
   for(let i=0;i<n;i++){
    const a0=(i+(ring%2)*.5)/n*Math.PI*2,a1=(i+1+(ring%2)*.5)/n*Math.PI*2;
    const t=relief?174+Math.floor(r()*34):148+Math.floor(r()*48),w=Math.floor((r()-.5)*10);
    g.fillStyle=relief?`rgb(${t},${t},${t})`:`rgb(${t+w},${t-4+Math.floor(w*.5)},${t-12})`;
    g.beginPath();g.arc(256,256,outer,a0+.008,a1-.008);g.arc(256,256,inner+2.2,a1-.008,a0+.008,true);g.closePath();g.fill();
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
 const tex=new THREE.CanvasTexture(c);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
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

function foliageTexture(){
 const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
 g.clearRect(0,0,256,256);
 let s=9127;const rand=()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296};
 for(let i=0;i<48;i++){
  const a=rand()*Math.PI*2,r=Math.sqrt(rand())*99,x=128+Math.cos(a)*r,y=128+Math.sin(a)*r;
  const size=13+rand()*17;
  g.save();g.translate(x,y);g.rotate(rand()*Math.PI*2);g.fillStyle=`rgba(255,255,255,${.75+rand()*.25})`;
  g.beginPath();g.ellipse(0,0,size*.48,size,0,0,Math.PI*2);g.fill();g.restore();
 }
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;return tex;
}

export function createCourtyard(group,box){
 const ox=(box.min.x+box.max.x)/2-WALL,oz=(box.min.z+box.max.z)/2-WALL;
 // Plan metres (w west, n north) -> scene [x, z]; dw/dn turn plan lengths into scene lengths.
 const at=(w,n)=>[ox+w*KX,oz+n*KZ],dw=w=>w*KX,dn=n=>n*KZ;
 let seed=97531;const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
 const dummy=new THREE.Object3D();
 const add=(mesh,shadow=true)=>{mesh.castShadow=shadow;mesh.receiveShadow=true;group.add(mesh);return mesh};

 // ── Paving (ГП-5 "покрытие из брусчатки"): the whole L between the walls and the site line —
 //    west part 40.4 x 12.9 m along the south-west tower, north strip 16.4 x 36.1 m along the other.
 const outline=[[-.5,-.5],[40.4,-.5],[40.4,12.9],[16.4,12.9],[16.4,36.1],[-.5,36.1]];
 const shape=new THREE.Shape(outline.map(([w,n])=>{const [x,z]=at(w,n);return new THREE.Vector2(x,-z)}));
 const paveTex=paverTexture(),paveBump=paverTexture(true);
 paveTex.repeat.set(.5,.5);paveBump.repeat.copy(paveTex.repeat);
 const paving=new THREE.Mesh(new THREE.ShapeGeometry(shape),groundLayer(new THREE.MeshStandardMaterial({map:paveTex,bumpMap:paveBump,bumpScale:.024,roughness:.92}),4));
 paving.rotation.x=-Math.PI/2;paving.position.y=.03;add(paving,false);

 // Fountain plaza (renders) inside the central bed of ГП-5 (8.3 x 8.9 m): a fan-laid circle
 // whose corners stay planted.
 const [cx,cz]=at(9.55,8.35),plazaR=4.2;
 const plazaTex=paverTexture(false,true);
 const plaza=new THREE.Mesh(new THREE.CircleGeometry(plazaR,64),new THREE.MeshStandardMaterial({map:plazaTex,bumpMap:paveBump,bumpScale:.014,roughness:.9}));
 plaza.rotation.x=-Math.PI/2;plaza.position.set(cx,.036,cz);add(plaza,false);
 const ring=new THREE.Mesh(new THREE.RingGeometry(plazaR,plazaR+.15,64),new THREE.MeshStandardMaterial({color:0x8d877f,roughness:.9}));
 ring.rotation.x=-Math.PI/2;ring.position.set(cx,.037,cz);add(ring,false);

 // ── Lawn beds with a 15 cm concrete kerb (ГП-6, section 9-9), plan metres [w0,n0,w1,n1].
 const lawn=snowOn(new THREE.MeshStandardMaterial({color:0x6a8a52,roughness:.97}),{cover:.9,dry:.6,scale:4});
 const kerb=new THREE.MeshStandardMaterial({color:0xd8d0c4,roughness:.85});
 const beds=[
  [.6,.3,3.4,19],[.3,28.2,2.6,34.3],                    // along the north-east tower
  [5.4,3.9,6.8,5.3],[12.3,3.9,13.7,5.3],[5.4,11.4,6.8,12.8],[12.3,11.4,13.7,12.8], // corners of the central bed
  [3.7,.3,10.1,2],                                        // along the south-west tower
  [5.2,14.9,12.6,17.1],                                   // between the plaza and the playground
  [5,34.5,12.6,36],                                       // north end of the playground strip
  [29,2.9,40,4.5],                                        // west, in front of the ТП / ПНС
 ].map(([w0,n0,w1,n1])=>{const [x,z]=at(w0,n0);return [x,z,dw(w1-w0),dn(n1-n0)]});
 const bedKerbs=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),kerb,beds.length);
 const bedLawns=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),lawn,beds.length);
 beds.forEach(([x,z,w,d],i)=>{
  dummy.rotation.set(0,0,0);dummy.position.set(x+w/2,.09,z+d/2);dummy.scale.set(w+.3,.18,d+.3);dummy.updateMatrix();bedKerbs.setMatrixAt(i,dummy.matrix);
  dummy.position.y=.11;dummy.scale.set(w,.2,d);dummy.updateMatrix();bedLawns.setMatrixAt(i,dummy.matrix);
 });
 add(bedKerbs,false);add(bedLawns,false);

 // ── Trees: the shared leaf-card generator (js/trees.js, also used for the street trees), placed on the
 //    tree symbols of ГП-5 that fall in beds; pink = flowering (render-08, 15, 16).
 const pink='blossom',green='deciduous';
 const trees=[
  [2,2.5,.85,green],[2,8.5,.8,pink],[2,14,.85,green],[1.5,30,.8,green],[1.5,33.4,.75,pink],
  [6.1,4.6,.8,pink],[13,4.6,.85,pink],[6.1,12.1,.85,pink],
  [5.9,16.2,.8,green],[11.9,16.2,.8,pink],[8.4,35.3,.8,green],[11.6,35.3,.75,pink],
  [31,3.7,.9,green],[35,3.7,.85,pink],[39,3.7,.9,green],
 ].map(([w,n,s,kind])=>{const [x,z]=at(w,n);return {x,z,y:.15,height:6.2*s,kind}});
 const {meshes:treeMeshes}=createTrees(group,trees);
 // trees.js blossoms are a pale salmon; the courtyard renders show raspberry-pink crowns, so tint them.
 for(const mesh of treeMeshes)if(mesh.userData.treeKind==='blossom'){
  const tint=new THREE.Color();
  // Linear RGB multiplier turns the salmon base into the raspberry of render-08.
  for(let i=0;i<mesh.count;i++){const k=.9+rand()*.2;mesh.setColorAt(i,tint.setRGB(1.35*k,.5*k,.98*k))}
  mesh.instanceColor.needsUpdate=true;
 }

 // ── Shrubs and flowers fill the beds (render-07, 08, 16): green mounds, burgundy perennials, drifts of raspberry and white
 const shrubGeo=new THREE.IcosahedronGeometry(1,2),pos=shrubGeo.attributes.position;
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
  const noise=1+.08*Math.sin(x*17+y*11)*Math.cos(z*19-y*7)+.035*Math.sin(x*37+z*31);
  pos.setXYZ(i,x*noise,y*noise*.85,z*noise);
 }
 pos.needsUpdate=true;shrubGeo.computeVertexNormals();
 // A bush is a dark core with leaf cards standing out of it; the normals point outwards, so it is lit as one soft volume.
 // Tall ones (thujas) use the same leaves.
 function bushGeometry(cards,size,upright=false){
  const p=[],nr=[],u=[],c=[],v=new THREE.Vector3(),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),o=new THREE.Vector3(),one=new THREE.Vector3();
  const put=(g,matrix,shade)=>{const s=g.index?g.toNonIndexed():g,P=s.attributes.position,U=s.attributes.uv;
   for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(matrix);p.push(v.x,v.y,v.z);
    if(shade===null){u.push(.5,.5);c.push(.32,.34,.32)}else{u.push(U.getX(i),U.getY(i));c.push(shade,shade,shade)}
    v.y=v.y*.8+.15;v.normalize();nr.push(v.x,v.y,v.z)}};
  put(new THREE.IcosahedronGeometry(1,1),m.makeScale(.74,.74,.74),null);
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
 const leafy=()=>new THREE.MeshStandardMaterial({color:0xffffff,map:getFoliageTexture(true),alphaTest:.3,side:THREE.DoubleSide,vertexColors:true,roughness:.92});
 const MAX_SHRUBS=520,MAX_FLOWERS=2600;
 const shrubs=new THREE.InstancedMesh(bushGeometry(46,.62),snowOn(leafy(),{cover:.55,dry:.2,scale:4}),MAX_SHRUBS);
 const leafTex=foliageTexture();   // petal texture for the flower cards
 const flowerMat=new THREE.MeshStandardMaterial({map:leafTex,color:0xffffff,side:THREE.DoubleSide,alphaTest:.42,transparent:false,roughness:1});
 const flowers=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),flowerMat,MAX_FLOWERS);
 const greens=[0x4f6f3c,0x5e7d45,0x44623a,0x6c8a4c,0x3d5a3c],reds=[0x7a2f42,0x6a2838];
 const petals=[[0xd81f6d,0xe8488c,0xc2185b],[0xffffff,0xf4eef6,0xe9e4f4],[0xf08fb8,0xe667a0,0xf7bdd6]];
 let si=0,fi=0;
 // Point at distance t along a bed edge, `inset` metres inside it.
 const edge=([u,v,w,d],t,inset)=>t<w?[u+t,v+inset]:t<w+d?[u+w-inset,v+t-w]:t<2*w+d?[u+w-(t-w-d),v+d-inset]:[u+inset,v+d-(t-2*w-d)];
 for(const bed of beds){
  const [u,v,w,d]=bed,step=.92,nx=Math.max(1,Math.round((w-.5)/step)),nz=Math.max(1,Math.round((d-.5)/step));
  // The whole bed is planted, lower towards the edge; one burgundy group in every few metres.
  for(let i=0;i<nx;i++)for(let j=0;j<nz&&si<MAX_SHRUBS;j++){
   const x=u+.25+(i+.5)*(w-.5)/nx+(rand()-.5)*.3,z=v+.25+(j+.5)*(d-.5)/nz+(rand()-.5)*.3;
   const rim=i===0||j===0||i===nx-1||j===nz-1,red=Math.sin(x*.9+z*.35)*Math.cos(z*.8-x*.3)>.52&&!rim;
   const sz=(rim?.36:.5)+rand()*.16;
   dummy.position.set(x,.2+sz*.45,z);dummy.scale.set(sz*1.35,sz*(red?1.25:.95),sz*1.35);dummy.rotation.set(0,rand()*6.28,0);dummy.updateMatrix();
   const pal=red?reds:greens;
   shrubs.setMatrixAt(si,dummy.matrix);shrubs.setColorAt(si,new THREE.Color(pal[Math.floor(rand()*pal.length)]).multiplyScalar(red?1.7:2.3));si++;
  }
  // Flowers in drifts of one colour, 2–3 m long, along the edge.
  const per=2*(w+d);
  for(let i=0;i<Math.min(420,Math.floor(per*13))&&fi<MAX_FLOWERS;i++){
   const t=rand()*per,drift=Math.floor(t/2.4+u);if((drift*7+Math.floor(v))%5===0)continue;   // gaps of plain green
   const [x,z]=edge(bed,t,Math.min(.05+rand()*.7,Math.min(w,d)/2)),pal=petals[Math.abs(drift)%3];
   dummy.position.set(x,.5+rand()*.34,z);const k=.2+rand()*.16;dummy.scale.set(k,k,1);dummy.rotation.set(-.9+rand()*1.1,rand()*6.28,rand()*1.2);dummy.updateMatrix();
   flowers.setMatrixAt(fi,dummy.matrix);flowers.setColorAt(fi,new THREE.Color(pal[Math.floor(rand()*3)]));fi++;
  }
 }
 // Low planting along the tower walls, on the dark strip between the paving and the stone (render-10); doors stay clear.
 const wallRow=(from,to,skip,point)=>{for(let t=from;t<to&&si<MAX_SHRUBS;t+=.72){
  if(t>skip[0]&&t<skip[1])continue;
  const [x,z]=point(t+rand()*.2),sz=.27+rand()*.1;
  if(onSteps(x,z,.3))continue;
  dummy.position.set(x,.08+sz*.5,z);dummy.scale.set(sz*1.3,sz,sz*1.3);dummy.rotation.set(0,rand()*6.28,0);dummy.updateMatrix();
  shrubs.setMatrixAt(si,dummy.matrix);shrubs.setColorAt(si,new THREE.Color(greens[Math.floor(rand()*5)]).multiplyScalar(2.3));si++;
  for(let i=0;i<5&&fi<MAX_FLOWERS;i++){const k=.16+rand()*.12;
   dummy.position.set(x+(rand()-.5)*.6,.3+rand()*.2,z+(rand()-.5)*.6);dummy.scale.set(k,k,1);dummy.rotation.set(-.9+rand(),rand()*6.28,rand());dummy.updateMatrix();
   flowers.setMatrixAt(fi,dummy.matrix);flowers.setColorAt(fi,new THREE.Color(petals[t%7<4?1:0][Math.floor(rand()*3)]));fi++}
 }};
 wallRow(19.4,27.8,[21.6,29],t=>at(-.15,t));wallRow(29.2,35.8,[0,0],t=>at(-.15,t));
 wallRow(10.6,40,[18,25.2],t=>at(t,-.15));
 shrubs.count=si;flowers.count=fi;add(shrubs,false);add(flowers,false);onSeason(s=>{flowers.visible=s.leaf.value>.5});

 // Columnar evergreens (thujas) in planters flank the tower doors on ГП-5 and the mouth of the north strip.
 // The door pairs stand 3 m either side of the door (owner, 2026-11-17: at 1.5 m they hid the entrances).
 const planters=[[.9,22.4],[.9,28.4],[18.6,.9],[24.6,.9],[15.9,13.5],[15.9,18.5]].map(([w,n])=>{const p=at(w,n);while(onSteps(...p,.45))p[n===.9?1:0]+=.1;return p});   // clear of the entrance steps
 const potMat=new THREE.MeshStandardMaterial({color:0xb9ad9b,roughness:.88});   // square stone tubs (render-08)
 const coniferMat=snowOn(leafy(),{cover:.5,dry:.15});
 const pots=new THREE.InstancedMesh(new THREE.CylinderGeometry(.52,.42,.68,4).rotateY(Math.PI/4),potMat,planters.length);
 const conifers=new THREE.InstancedMesh(bushGeometry(60,.5,true),coniferMat,planters.length*4);
 const thujaPalette=[0x2c4d36,0x355c3e,0x3f6845,0x274430];
 let ci=0;
 planters.forEach(([x,z],i)=>{
  dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.position.set(x,.36,z);dummy.updateMatrix();pots.setMatrixAt(i,dummy.matrix);
  const layers=[[1.18,.48,.62],[1.78,.41,.66],[2.38,.31,.62],[2.90,.20,.52]];
  for(const [y,rx,ry] of layers){
   const k=.88+rand()*.22;
   dummy.position.set(x+(rand()-.5)*.06,y,z+(rand()-.5)*.06);
   dummy.rotation.set((rand()-.5)*.15,rand()*6.28,(rand()-.5)*.15);
   dummy.scale.set(rx*k,ry*k,rx*k);dummy.updateMatrix();
   conifers.setMatrixAt(ci,dummy.matrix);
   conifers.setColorAt(ci++,new THREE.Color(thujaPalette[Math.floor(rand()*thujaPalette.length)]).multiplyScalar(2.1+rand()*.5));
  }
 });
 add(pots,false);add(conifers,true);

 // ── Benches round the fountain, backs to the planted corners (render-15)
 const wood=new THREE.MeshStandardMaterial({color:0xa9805d,roughness:.75});
 const darkMetal=new THREE.MeshStandardMaterial({color:0x353b3a,metalness:.6,roughness:.4});
 const benchR=3.7;
 // Timber slats on a dark frame with armrests (render-15). Each part: [x, y, z, sx, sy, sz, tilt].
 const SLATS=[...[-.23,-.115,0,.115,.23].map(z=>[0,.52,z,1.8,.04,.09,0]),...[0,1,2,3].map(i=>[0,.64+i*.115,-.29-i*.03,1.8,.09,.035,-.25])];
 const FRAME=[-.78,.78].flatMap(x=>[[x,.25,.24,.05,.5,.05,0],[x,.25,-.24,.05,.5,.05,0],[x,.48,0,.05,.04,.56,0],[x,.8,-.345,.05,.62,.04,-.25],[x,.74,-.04,.05,.035,.56,0],[x,.62,.22,.05,.24,.04,0]]);
 const unit=new THREE.BoxGeometry(1,1,1),benchWood=new THREE.InstancedMesh(unit,wood,4*SLATS.length),benchFrame=new THREE.InstancedMesh(unit,darkMetal,4*FRAME.length);
 const benchPivot=new THREE.Object3D(),benchPart=new THREE.Object3D();
 for(let i=0;i<4;i++){
  const a=Math.PI/4+i*Math.PI/2;benchPivot.position.set(cx+Math.cos(a)*benchR,0,cz+Math.sin(a)*benchR);benchPivot.rotation.y=-a-Math.PI/2;benchPivot.updateMatrix();
  for(const [mesh,parts] of [[benchWood,SLATS],[benchFrame,FRAME]])parts.forEach(([x,y,z,sx,sy,sz,tilt],j)=>{
   benchPart.position.set(x,y,z);benchPart.rotation.set(tilt,0,0);benchPart.scale.set(sx,sy,sz);benchPart.updateMatrix();
   mesh.setMatrixAt(i*parts.length+j,new THREE.Matrix4().multiplyMatrices(benchPivot.matrix,benchPart.matrix))});
 }
 add(benchWood);add(benchFrame);

 // ── Playgrounds (ГП-5, item 4): EPDM rubber granule coating in warm sand with yellow-green fields (render-10).
 const epdmMain=epdmTextures('#c39468','rgba(222,188,162,0.34)','rgba(92,54,40,0.30)',19);
 const epdmSpot=epdmTextures('#dcdad2','rgba(255,255,255,0.30)','rgba(70,66,56,0.24)',37);epdmSpot.map.repeat.set(1,1);epdmSpot.roughnessMap.repeat.set(1,1);
 const rubber=new THREE.MeshStandardMaterial({map:epdmMain.map,roughnessMap:epdmMain.roughnessMap,roughness:.95});
 const rubber2=groundLayer(new THREE.MeshStandardMaterial({vertexColors:true,map:epdmSpot.map,roughnessMap:epdmSpot.roughnessMap,roughness:.95}),6);
 const pads=[[4.6,17.1,15.2,34.5],[15.5,4.5,31.8,12.8]].map(([w0,n0,w1,n1])=>{const [x,z]=at(w0,n0);return [x,z,dw(w1-w0),dn(n1-n0)]});
 const rubberPads=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.08,1),rubber,pads.length);
 pads.forEach(([x,z,w,d],i)=>{dummy.rotation.set(0,0,0);dummy.position.set(x+w/2,.06,z+d/2);dummy.scale.set(w,1,d);dummy.updateMatrix();rubberPads.setMatrixAt(i,dummy.matrix)});
 add(rubberPads,false);
 const [px,pz]=at(9.9,26.5);
 // Flowing fields of yellow-green, pale sand and terracotta in the rubber, cut by the edges of the pads (render-10).
 {
  const FIELD={green:0xa2a35c,pale:0xe2cf9a,terra:0xb0603f},[p0,p1]=pads,[sx,sz]=at(22.8,7.8);
  const fields=[   // [pad, colour, points of a closed curve, x and z as shares of the pad]
   [p0,'pale',[[-.1,.02],[.45,.06],[.62,.24],[.42,.40],[.16,.46],[-.1,.38]]],
   [p0,'green',[[-.1,.06],[.36,.09],[.50,.24],[.33,.35],[.10,.40],[-.1,.33]]],
   [p0,'pale',[[1.1,.44],[.72,.47],[.44,.60],[.50,.80],[.78,.93],[1.1,.92]]],
   [p0,'green',[[1.1,.49],[.77,.52],[.55,.63],[.60,.77],[.82,.87],[1.1,.86]]],
   [p0,'terra',[[-.1,.70],[.14,.68],[.27,.80],[.20,.95],[.08,1.1],[-.1,1.1]]],
   [p1,'pale',[[-.1,.52],[.10,.50],[.22,.66],[.24,.86],[.14,1.1],[-.1,1.1]]],
   [p1,'pale',[[.30,.12],[.46,-.1],[.66,.06],[.68,.52],[.55,.86],[.36,.72]]],
   [p1,'green',[[.34,.18],[.47,.02],[.62,.12],[.63,.50],[.53,.75],[.39,.64]]],
   [p1,'terra',[[.80,-.1],[.78,.16],[.88,.32],[1.1,.34],[1.1,-.1]]]
  ];
  const position=[],color=[],uv=[],tone=new THREE.Color();
  for(const [[x,z,w,d],name,curve] of fields){
   const line=new THREE.CatmullRomCurve3(curve.map(([u,v])=>new THREE.Vector3(u*w,0,v*d)),true).getPoints(72);
   const edge=line.map(p=>new THREE.Vector2(THREE.MathUtils.clamp(p.x,0,w),-THREE.MathUtils.clamp(p.z,0,d)));
   const g=new THREE.ShapeGeometry(new THREE.Shape(edge)).toNonIndexed(),P=g.attributes.position;tone.set(FIELD[name]);
   const y=name==='green'?.108:.104;
   for(let i=0;i<P.count;i++){const X=x+P.getX(i),Z=z-P.getY(i);position.push(X,y,Z);color.push(tone.r,tone.g,tone.b);uv.push(X/2,Z/2)}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));g.setAttribute('color',new THREE.Float32BufferAttribute(color,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(position.map((_,i)=>i%3===1?1:0),3));
  add(new THREE.Mesh(g,rubber2),false);
  // Red rubber domes to climb and jump over (render-10).
  const domes=[[px-1.5,pz+5.6,.62],[px+.3,pz+6.6,.45],[px+3.4,pz-6.6,.5],[sx-5.9,sz+2.6,.5]];
  const dome=new THREE.InstancedMesh(new THREE.SphereGeometry(1,28,12,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0xa04a42,roughness:.85}),domes.length);
  domes.forEach(([x,z,r],i)=>{dummy.position.set(x,.09,z);dummy.rotation.set(0,0,0);dummy.scale.set(r,r*.62,r);dummy.updateMatrix();dome.setMatrixAt(i,dummy.matrix)});add(dome);
 }
 // Timber parts of both play towers and the bridge share one instanced box.
 const playWood=new THREE.MeshStandardMaterial({color:0xcbb09c,roughness:.8});
 const boxes=[];
 const part=(x,y,z,sx,sy,sz,rx=0,rz=0)=>boxes.push([x,y,z,sx,sy,sz,rx,rz]);
 // Slatted towers (render-10): posts, upright slats with a slanting top line, a slatted lean-to roof.
 function playTower(x,z,h){
  const R=.95,top=h+2.1;
  for(const [dx,dz] of [[-R,-R],[R,-R],[-R,R],[R,R]])part(x+dx,(top+(dx>0?.35:0))/2,z+dz,.13,top+(dx>0?.35:0),.13);
  part(x,h,z,2*R,.1,2*R);
  for(let i=1;i<10;i++){
   const d=-R+i*.19,cut=.95+.55*i/10;
   for(const s of [-1,1])part(x+d,h+cut/2-.12,z+s*R,.075,cut,.04);          // two sides, rising to one corner
   part(x-R,h+.36,z+d,.04,.95,.075);                                         // the low side; the fourth is the way on
   if(i%2)part(x+d,h*.5,z-R,.075,h,.04);
   part(x+d,top+.03+.35*i/10,z,.1,.05,2*R+.3);                               // roof
  }
  for(const s of [-1,1]){part(x,h*.52,z+s*R,Math.hypot(2*R,h*.8),.09,.05,0,s*Math.atan2(h*.8,2*R));part(x,top-.12,z+s*R,2*R,.09,.05,0,.18)}
 }
 playTower(px-2.4,pz-2,1.6);playTower(px+1.6,pz-2.6,2.4);
 part(px-.4,2.0,pz-2.3,2.4,.08,.9,0,.33);
 part(px-2.4,.85,pz-.6,.6,1.9,.08,-.35);
 const playParts=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),playWood,boxes.length);
 boxes.forEach(([x,y,z,sx,sy,sz,rx,rz],i)=>{dummy.position.set(x,y,z);dummy.rotation.set(rx,0,rz);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();playParts.setMatrixAt(i,dummy.matrix)});
 add(playParts);
 const steel=new THREE.MeshStandardMaterial({color:0xb4babd,metalness:.7,roughness:.3});
 const pts=[];for(let i=0;i<=40;i++){const t=i/40,a=t*Math.PI*2.6;pts.push(new THREE.Vector3(px+1.6+Math.cos(a)*1.25+2.0,2.4*(1-t)+.35,pz-2.6+Math.sin(a)*1.25+1.2))}
 pts[0].set(px+2.5,2.4,pz-2.6);
 add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),80,.38,12,false),steel));

 // West pad equipment in calm DOMRA eco-palette (warm wood, graphite, muted copper/terracotta, dark forest green).
 const kit=[],KIT={wood:0xb2835b,graphite:0x343a3a,copper:0xa86446,green:0x2b4d3e,sand:0xd4c3a3};
 const kbox=(x,y,z,sx,sy,sz,c,rx=0,rz=0)=>kit.push([x,y,z,sx,sy,sz,c,rx,rz]);
 const shadowQuads=[];
 for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2;shadowQuads.push([cx+Math.cos(a)*benchR,cz+Math.sin(a)*benchR,2.2,1.0,-a-Math.PI/2])}
 for(const [pxp,pzp] of planters)shadowQuads.push([pxp,pzp,1.25,1.25,0]);
 {
  const [x0,z0]=at(15.5,4.5),[x1,z1]=at(31.8,12.8);
  // Swings: centred in open play space (>=2.4 m from all fences, 4.5 m swing clearance along Z).
  // Closed symmetrical A-frames: legs meet exactly at crossbar y=H, with horizontal side braces & dual hangers.
  const sx=x0+3.9,sz=(z0+z1)/2,H=2.35,S=.72,L=Math.hypot(H,S),ang=Math.atan2(S,H),span=1.5;
  for(const dx of [-span,span]){
   for(const s of [-1,1])kbox(sx+dx,H/2,sz+s*(S/2),.095,L,.095,KIT.wood,-s*ang);
   kbox(sx+dx,.68,sz,.07,.07,2*S*(1-.68/H),KIT.graphite);
   kbox(sx+dx,H,sz,.16,.14,.16,KIT.graphite);
  }
  kbox(sx,H,sz,span*2+.36,.10,.10,KIT.graphite);
  for(const dx of [-.68,.68]){
   for(const c of [-.24,.24])kbox(sx+dx+c,(H+.52)/2,sz,.022,H-.52,.022,KIT.graphite);
   kbox(sx+dx,.52,sz,.56,.05,.24,dx<0?KIT.copper:KIT.wood);
  }
  // Climbing cube 2.4 m in graphite + warm timber rungs + forest-green accent top bars.
  const cxk=x0+7.8,czk=z0+dn(3.2);
  for(const a of [-1.2,1.2])for(const b of [-1.2,1.2])kbox(cxk+a,1.2,czk+b,.085,2.4,.085,KIT.graphite);
  for(const y of [.8,1.6,2.4])for(const a of [-1.2,1.2]){
   const c=y>2?KIT.copper:KIT.wood;
   kbox(cxk,y,czk+a,2.4,.06,.06,c);kbox(cxk+a,y,czk,.06,.06,2.4,c);
  }
  kbox(cxk,2.42,czk,2.3,.05,.06,KIT.green);kbox(cxk,2.42,czk,.06,.05,2.3,KIT.green);
  // Sandbox with a warm timber border.
  const bxk=x1-4.2,bzk=z1-2.4;
  kbox(bxk,.13,bzk,2.8,.06,2.8,KIT.sand);
  for(const s of [-1,1]){kbox(bxk+s*1.45,.15,bzk,.18,.3,3.08,KIT.wood);kbox(bxk,.15,bzk+s*1.45,2.72,.3,.18,KIT.wood)}
  // Springers in DOMRA eco-palette (copper, warm wood, forest green).
  [[x1-6.5,z0+1.6,KIT.copper],[x1-4.6,z0+1.6,KIT.wood],[x1-2.7,z0+1.6,KIT.green]].forEach(([x,z,c])=>{kbox(x,.25,z,.08,.5,.08,KIT.graphite);kbox(x,.6,z,.75,.3,.28,c)});
  // Benches facing the pad from its south edge.
  for(const x of [x0+9.4,x0+12.4]){
   for(const d of [-.165,-.055,.055,.165])kbox(x,.48,z0+.55+d,1.6,.04,.085,KIT.wood);
   for(const i of [0,1,2])kbox(x,.62+i*.115,z0+.32-i*.03,1.6,.09,.035,KIT.wood,-.25);
   for(const d of [-.7,.7])kbox(x+d,.23,z0+.5,.06,.46,.36,KIT.graphite);
   shadowQuads.push([x,z0+.55,2.0,.85,0]);
  }
  // Low fence (0.9 m): posts every ~1.6 m and two rails; open on the east side towards the fountain.
  const sides=[[x0,z0,x1,z0],[x1,z0,x1,z1],[x1,z1,x0,z1],[x0,z1,x0,z0+dn(5.2)],[x0,z0+dn(2.2),x0,z0]];
  for(const [ax,az,bx,bz] of sides){
   const len=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.round(len/1.6)),alongX=Math.abs(bx-ax)>Math.abs(bz-az);
   for(let i=0;i<=n;i++)kbox(ax+(bx-ax)*i/n,.45,az+(bz-az)*i/n,.06,.9,.06,KIT.graphite);
   for(const y of [.35,.82])kbox((ax+bx)/2,y,(az+bz)/2,alongX?len:.04,.04,alongX?.04:len,KIT.graphite);
  }
 }
 const kitMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.72,metalness:.12}),kit.length);
 kit.forEach(([x,y,z,sx,sy,sz,c,rx,rz],i)=>{dummy.position.set(x,y,z);dummy.rotation.set(rx,0,rz);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();kitMesh.setMatrixAt(i,dummy.matrix);kitMesh.setColorAt(i,new THREE.Color(c))});
 add(kitMesh);

 // Soft baked contact shadows under courtyard benches and planters (1 instanced draw call).
 const csMat=new THREE.MeshBasicMaterial({map:contactShadowTexture(),transparent:true,opacity:.52,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6});
 const csMesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),csMat,shadowQuads.length);
 shadowQuads.forEach(([x,z,sx,sz,yaw],i)=>{dummy.position.set(x,.045,z);dummy.rotation.set(0,yaw,0);dummy.scale.set(sx,1,sz);dummy.updateMatrix();csMesh.setMatrixAt(i,dummy.matrix)});
 add(csMesh,false);

 // ── Driveway outside the plot (ГП-3/ГП-5: asphalt проезд round the north-west corner), with a kerb on
 //    the plot line, a dashed centre line, guest parking bays along the far side and bollards on the line.
 {
  const drive=[[16.4,12.9],[40.4,12.9],[42.5,12.9],[42.5,42],[-2.5,42],[-2.5,36.1],[16.4,36.1]].map(([w,n])=>{const [x,z]=at(w,n);return new THREE.Vector2(Math.min(x,41.6),-z)});
  const asp=asphaltTextures();
  const asphalt=new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(drive)),groundLayer(new THREE.MeshStandardMaterial({map:asp.map,roughnessMap:asp.roughnessMap,roughness:.92}),4));
  asphalt.rotation.x=-Math.PI/2;asphalt.position.y=.02;add(asphalt,false);
  const lines=[];
  const [kx0,kz0]=at(16.4,12.9),[kx1,kz1]=at(16.4,36.1),[kx2]=at(40.4,0),[kx3]=at(-.5,0);
  // Kerb along the plot line (west edge of the north strip, north edge of both parts).
  lines.push([kx0+.08,.1,(kz0+kz1)/2,.16,.2,kz1-kz0,0xcfc8bc],[(kx0+kx2)/2,.1,kz0-.08,kx2-kx0,.2,.16,0xcfc8bc],[(kx3+kx0)/2,.1,kz1+.08,kx0-kx3,.2,.16,0xcfc8bc]);
  // Dashed centre line: slightly muted weathered light-grey.
  const midX=(kx0+41.6)/2-1.5,midZ=kz1+(at(0,42)[1]-kz1)/2,PAINT_MARK=0xcbc6bc;
  for(let z=kz0+1.5;z<midZ-1;z+=3)lines.push([midX,.035,z,.12,.01,1.5,PAINT_MARK]);
  for(let x=kx3+1;x<midX-1;x+=3)lines.push([x,.035,midZ,1.5,.01,.12,PAINT_MARK]);
  // Guest parking bays (2.5 m) on the far side of the strip.
  for(let z=kz0+2;z<=kz1-2;z+=2.5)lines.push([39.1,.035,z,5,.01,.1,PAINT_MARK]);
  const marks=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),groundLayer(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.88}),5),lines.length);
  lines.forEach(([x,y,z,sx,sy,sz,c],i)=>{dummy.position.set(x,y,z);dummy.rotation.set(0,0,0);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();marks.setMatrixAt(i,dummy.matrix);marks.setColorAt(i,new THREE.Color(c))});
  add(marks,false);
 }

 // ── Parked cars in the guest bays (~50% occupancy, shared realistic car generator with contact shadows).
 {
  let cs=4242;const r=()=>{cs=(1664525*cs+1013904223)>>>0;return cs/4294967296};
  const [,bz0]=at(16.4,12.9),[,bz1]=at(16.4,36.1),cars=[];
  for(let z=bz0+2;z+2.5<=bz1-2+1e-6;z+=2.5)if(r()<.50)cars.push([39.1+(r()-.5)*.22,z+1.25+(r()-.5)*.10,(r()<.5?0:Math.PI)+(r()-.5)*.06]);
  if(cars.length)createCars(group,cars,4242);
 }

 // ── Plot fence (render-06, 08: stone piers with a dark metal railing, a clipped hedge inside) on the plot line
 //    that the kerb above follows. Gate openings (2.4 m, middle of each run) are an assumption: the plan shows none.
 {
  const [fx0,fz0]=at(16.4,12.9),[,fz1]=at(16.4,36.1),[fx2]=at(40.4,0),[fx3]=at(-.5,0);
  // runs: [x0,z0,x1,z1, inside normal x, inside normal z]
  const runs=[[fx0,fz0,fx0,fz1,-1,0],[fx0,fz0,fx2,fz0,0,-1],[fx3,fz1,fx0,fz1,0,-1]];
  const piers=[],bars=[],hedge=[];
  for(const [x0,z0,x1,z1,nx,nz] of runs){
   const L=Math.hypot(x1-x0,z1-z0),ux=(x1-x0)/L,uz=(z1-z0)/L,gap0=L/2-1.2,gap1=L/2+1.2,along=Math.abs(ux)>.5;
   const P=t=>[x0+ux*t,z0+uz*t];
   const n=Math.max(2,Math.round(L/3.2));
   for(let i=0;i<=n;i++){const t=L*i/n;if(t>gap0+.3&&t<gap1-.3)continue;piers.push(P(t))}
   piers.push(P(gap0),P(gap1));
   for(const [a,b] of [[0,gap0],[gap1,L]]){
    const len=b-a,[cx,cz]=P((a+b)/2);
    for(const y of [.16,1.18])bars.push([cx,y,cz,along?len:.05,.05,along?.05:len]);   // bottom and top rails
    for(let t=a+.14;t<b-.1;t+=.14){const [px,pz]=P(t);bars.push([px,.66,pz,.022,1.0,.022])}   // pickets
    const [hx,hz]=P((a+b)/2);hedge.push([hx+nx*.55,hz+nz*.55,along?len:.7,along?.7:len]);
   }
  }
  const stone=new THREE.MeshStandardMaterial({color:0xe9e2d4,roughness:.7});
  const pier=new THREE.InstancedMesh(new THREE.BoxGeometry(.42,1.45,.42),stone,piers.length);
  piers.forEach(([x,z],i)=>{dummy.position.set(x,.725,z);dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();pier.setMatrixAt(i,dummy.matrix)});
  const caps=new THREE.InstancedMesh(new THREE.BoxGeometry(.52,.08,.52),stone,piers.length);
  piers.forEach(([x,z],i)=>{dummy.position.set(x,1.49,z);dummy.updateMatrix();caps.setMatrixAt(i,dummy.matrix)});
  const rail=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:0x26282a,roughness:.45,metalness:.6}),bars.length);
  bars.forEach(([x,y,z,sx,sy,sz],i)=>{dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();rail.setMatrixAt(i,dummy.matrix)});
  // A dense clipped hedge: leaves in two rows round a dark core (it was a plain green box).
  const core=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:0x1c2b1a,roughness:1}),hedge.length),rows=[];
  hedge.forEach(([x,z,sx,sz],i)=>{
   dummy.position.set(x,.42,z);dummy.scale.set(Math.max(.3,sx-.4),.76,Math.max(.3,sz-.4));dummy.updateMatrix();core.setMatrixAt(i,dummy.matrix);
   const along=sx>sz,L=along?sx:sz,n=Math.max(2,Math.round(L/.42));
   for(let k=0;k<n;k++)for(const y of [.34,.78]){const t=((k+.5)/n-.5)*(L-.3);rows.push([x+(along?t:0),y,z+(along?0:t)])}
  });
  const hedges=new THREE.InstancedMesh(bushGeometry(26,.78),shrubs.material,rows.length);
  rows.forEach(([x,y,z],i)=>{const k=.94+rand()*.14;dummy.position.set(x,y,z);dummy.rotation.set(0,rand()*6.28,0);dummy.scale.set(.36*k,.34*k,.36*k);dummy.updateMatrix();hedges.setMatrixAt(i,dummy.matrix);hedges.setColorAt(i,new THREE.Color(greens[i%5]).multiplyScalar(1.75+rand()*.3))});
  dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);
  add(pier);add(caps);add(rail);add(core);add(hedges,false);
 }

 // ── ТП and ПНС (ГП-5, items 6-7): small stone-clad service pavilions in the west corner.
 const service=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:0xd9d1c4,roughness:.8}),2);
 [[34.9,10.6,39.2,12.5,2.6],[32.8,5.1,39,9,3.2]].forEach(([w0,n0,w1,n1,h],i)=>{const [x,z]=at(w0,n0);dummy.rotation.set(0,0,0);dummy.position.set(x+dw(w1-w0)/2,h/2,z+dn(n1-n0)/2);dummy.scale.set(dw(w1-w0),h,dn(n1-n0));dummy.updateMatrix();service.setMatrixAt(i,dummy.matrix)});
 add(service);

 // ── Bollard lights round the plaza and along the paths by the towers
 const bollardPos=[];
 for(let i=0;i<4;i++){const a=i*Math.PI/2;bollardPos.push([cx+Math.cos(a)*(plazaR-.25),cz+Math.sin(a)*(plazaR-.25)])}
 for(const n of [3,7,11,15,19,23,27.5,31.5])bollardPos.push(at(4.1,n));
 for(const w of [12,16,20,25,30,35])bollardPos.push(at(w,2.5));
 // On the plot line facing the driveway.
 for(const n of [15.5,21,25,29,33])bollardPos.push(at(16.1,n));
 const posts=new THREE.InstancedMesh(new THREE.CylinderGeometry(.07,.08,.75,10),darkMetal,bollardPos.length);
 const capMat=new THREE.MeshStandardMaterial({color:0xfff1d8,emissive:0xffcf8a,emissiveIntensity:0});
 const caps=new THREE.InstancedMesh(new THREE.CylinderGeometry(.075,.075,.12,10),capMat,bollardPos.length);
 bollardPos.forEach(([x,z],i)=>{dummy.scale.set(1,1,1);dummy.rotation.set(0,0,0);dummy.position.set(x,.4,z);dummy.updateMatrix();posts.setMatrixAt(i,dummy.matrix);dummy.position.y=.84;dummy.updateMatrix();caps.setMatrixAt(i,dummy.matrix)});
 add(posts);add(caps,false);

 // Park lamps on the main paths (positions assumed: the plan shows no lighting).
 const lamps=[[4.2,6],[4.2,16],[3.6,29],[14.6,2.4],[27,2.4],[14.6,8.4],[14.6,13.6]].map(([w,n])=>at(w,n));
 const features=createCourtyardFeatures(group,{cx,cz,benchR,darkMetal,bollards:bollardPos,lamps});
 function setNight(strength){   // follows the sun, not the clock: in June it is still light at 19:30
  capMat.emissiveIntensity=.05+3.2*strength;
  features.setNight(strength);
 }
 return {setNight,update:features.update,jet:features.jet,fountain:new THREE.Box3(new THREE.Vector3(cx-2.6,.2,cz-2.6),new THREE.Vector3(cx+2.6,3.8,cz+2.6))};   // the moving water
}
