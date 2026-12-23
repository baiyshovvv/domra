// Inner courtyard laid out from the general plan (ГП.АР.pdf, sheets ГП-3 and ГП-5, M1:500) and
// dressed after the renders (Токтоналиева .pdf: render-06, 07, 08, 15, 16): an L-shaped paved yard
// between the two towers with kerbed lawn beds, the playground strip along the north-east tower,
// a fountain plaza (renders only, in the place of the central bed), benches and bollard lights.
// Measured plan, scene mapping and what is assumed: docs/LANDSCAPE.md, section 8.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {createCourtyardFeatures} from './courtyard-features.js';
import {createTrees} from './trees.js';
import {groundLayer} from './detail-noise.js';
import {onSeason,snowOn} from './season.js';

// Plan frame: w = metres west of the north-east tower's yard wall, n = metres north of the
// south-west tower's yard wall. In this GLB, west is +x and north is +z (see LANDSCAPE.md §8);
// both walls are 2.6 m from the model centre, and the model is ~3% (x) / ~10% (z) larger than
// the plan dimensions, so plan metres are stretched to keep beds and doors on the model's walls.
const WALL=2.6,KX=1.03,KZ=1.1;

function paverTexture(relief=false,fan=false){
 const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');
 g.fillStyle=relief?'#363636':'#817e78';g.fillRect(0,0,512,512);
 let s=7;const r=()=>{s=(s*16807)%2147483647;return s/2147483647};
 if(fan){
  // Wedges are laid in staggered radial courses around the fountain.
  for(let ring=0;ring<9;ring++){
   const inner=ring*45,outer=inner+44,n=Math.max(12,Math.round((inner+outer)*Math.PI/54));
   for(let i=0;i<n;i++){
    const a0=(i+(ring%2)*.5)/n*Math.PI*2,a1=(i+1+(ring%2)*.5)/n*Math.PI*2;
    const t=relief?180+Math.floor(r()*24):158+Math.floor(r()*37);
    g.fillStyle=relief?`rgb(${t},${t},${t})`:`rgb(${t},${t-5},${t-12})`;
    g.beginPath();g.arc(256,256,outer, a0+.007,a1-.007);g.arc(256,256,inner+2,a1-.007,a0+.007,true);g.closePath();g.fill();
   }
  }
 }else{
  // 2 m x 2 m repeat, 0.5 x 0.25 m stones with offset joints.
  for(let row=0;row<8;row++){const off=row%2?64:0;
   for(let col=-1;col<5;col++){const x=col*128+off,y=row*64;
    const t=relief?177+Math.floor(r()*28):165+Math.floor(r()*36);
    g.fillStyle=relief?`rgb(${t},${t},${t})`:`rgb(${t},${t-5},${t-12})`;
    g.fillRect(x+2,y+2,124,60);
    if(!relief){g.fillStyle='rgba(255,255,255,.08)';g.fillRect(x+3,y+3,120,2)}
   }}
 }
 const tex=new THREE.CanvasTexture(c);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
 if(relief)tex.colorSpace=THREE.NoColorSpace;
 return tex;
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
  // Linear RGB multiplier above 1 lifts the salmon base to a light raspberry pink.
  for(let i=0;i<mesh.count;i++){const k=.9+rand()*.2;mesh.setColorAt(i,tint.setRGB(1.45*k,.92*k,1.38*k))}
  mesh.instanceColor.needsUpdate=true;
 }

 // ── Shrubs (burgundy barberry and green box) and flowers along the bed edges
 const shrubGeo=new THREE.IcosahedronGeometry(1,2),pos=shrubGeo.attributes.position;
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
  const noise=1+.08*Math.sin(x*17+y*11)*Math.cos(z*19-y*7)+.035*Math.sin(x*37+z*31);
  pos.setXYZ(i,x*noise,y*noise*.85,z*noise);
 }
 pos.needsUpdate=true;shrubGeo.computeVertexNormals();
 const MAX_SHRUBS=300,MAX_FLOWERS=1800;
 const shrubs=new THREE.InstancedMesh(shrubGeo,snowOn(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.94}),{cover:.8,dry:.45,scale:4}),MAX_SHRUBS);
 const leafTex=foliageTexture();   // petal texture for the flower cards
 const flowerMat=new THREE.MeshStandardMaterial({map:leafTex,color:0xffffff,side:THREE.DoubleSide,alphaTest:.42,transparent:false,roughness:1});
 const flowers=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),flowerMat,MAX_FLOWERS);
 const shrubColors=[0x6b2a3a,0x7d3346,0x5a2433,0x4c6b45,0x5f7d4f];
 const petals=[0xe58fb4,0xf3d6e2,0xffffff,0xc77dbb,0xe4567f,0xf2c6a0];
 let si=0,fi=0;
 // Point at distance t along a bed edge, `inset` metres inside it.
 const edge=([u,v,w,d],t,inset)=>t<w?[u+t,v+inset]:t<w+d?[u+w-inset,v+t-w]:t<2*w+d?[u+w-(t-w-d),v+d-inset]:[u+inset,v+d-(t-2*w-d)];
 for(const bed of beds){
  const per=2*(bed[2]+bed[3]),n=Math.floor(per/.95);
  for(let i=0;i<n&&si<MAX_SHRUBS;i++){
   const [x,z]=edge(bed,i/n*per,.35),sz=.35+rand()*.25;
   dummy.position.set(x,.2+sz*.7,z);dummy.scale.set(sz*1.3,sz,sz*1.3);dummy.rotation.set(0,rand()*6.28,0);dummy.updateMatrix();
   shrubs.setMatrixAt(si,dummy.matrix);shrubs.setColorAt(si,new THREE.Color(shrubColors[Math.floor(rand()*shrubColors.length)]));si++;
  }
  // Continuous flowering drifts just inside the clipped hedge edge.
  for(let i=0;i<Math.min(300,Math.floor(per*7))&&fi<MAX_FLOWERS;i++){
   const depth=Math.min(.55+rand()*.8,Math.min(bed[2],bed[3])/2),[x,z]=edge(bed,rand()*per,depth);
   dummy.position.set(x,.37+rand()*.28,z);const k=.25+rand()*.2;dummy.scale.set(k,k,1);dummy.rotation.set(rand()*1.2,rand()*6.28,rand()*1.2);dummy.updateMatrix();
   flowers.setMatrixAt(fi,dummy.matrix);flowers.setColorAt(fi,new THREE.Color(petals[Math.floor(rand()*petals.length)]));fi++;
  }
 }
 shrubs.count=si;flowers.count=fi;add(shrubs);add(flowers,false);onSeason(s=>{flowers.visible=s.leaf.value>.5});

 // Columnar evergreens in planters flank the tower doors on ГП-5 and the mouth of the north strip.
 // The door pairs stand 3 m either side of the door (owner, 2026-11-17: at 1.5 m they hid the entrances).
 const planters=[[.9,22.4],[.9,28.4],[18.6,.9],[24.6,.9],[15.9,13.5],[15.9,18.5]].map(([w,n])=>at(w,n));
 const potMat=new THREE.MeshStandardMaterial({color:0xaaa398,roughness:.9});
 const coniferMat=snowOn(new THREE.MeshStandardMaterial({color:0x355b3c,roughness:1}));
 const pots=new THREE.InstancedMesh(new THREE.CylinderGeometry(.4,.32,.65,10),potMat,planters.length);
 const conifers=new THREE.InstancedMesh(new THREE.ConeGeometry(.56,2.8,8,3),coniferMat,planters.length);
 planters.forEach(([x,z],i)=>{
  dummy.rotation.set(0,rand()*6.28,0);dummy.scale.set(1,1,1);dummy.position.set(x,.4,z);dummy.updateMatrix();pots.setMatrixAt(i,dummy.matrix);
  dummy.position.y=2.03;dummy.scale.set(.8+rand()*.2,1,.8+rand()*.2);dummy.updateMatrix();conifers.setMatrixAt(i,dummy.matrix);
 });
 add(pots);add(conifers);

 // ── Benches round the fountain, backs to the planted corners (render-15)
 const wood=new THREE.MeshStandardMaterial({color:0xa9805d,roughness:.75});
 const darkMetal=new THREE.MeshStandardMaterial({color:0x353b3a,metalness:.6,roughness:.4});
 const benchR=3.7;
 const benchSeats=new THREE.InstancedMesh(new THREE.BoxGeometry(1.8,.12,.6),wood,4);
 const benchBacks=new THREE.InstancedMesh(new THREE.BoxGeometry(1.8,.5,.08),wood,4);
 const benchLegs=new THREE.InstancedMesh(new THREE.BoxGeometry(.08,.46,.5),darkMetal,8);
 const benchPivot=new THREE.Object3D(),benchPart=new THREE.Object3D();
 for(let i=0;i<4;i++){
  const a=Math.PI/4+i*Math.PI/2;benchPivot.position.set(cx+Math.cos(a)*benchR,0,cz+Math.sin(a)*benchR);benchPivot.rotation.y=-a-Math.PI/2;benchPivot.updateMatrix();
  const setPart=(target,index,x,y,z)=>{benchPart.position.set(x,y,z);benchPart.rotation.set(0,0,0);benchPart.scale.set(1,1,1);benchPart.updateMatrix();target.setMatrixAt(index,new THREE.Matrix4().multiplyMatrices(benchPivot.matrix,benchPart.matrix))};
  setPart(benchSeats,i,0,.48,0);setPart(benchBacks,i,0,.8,.28);
  setPart(benchLegs,i*2,-.75,.24,0);setPart(benchLegs,i*2+1,.75,.24,0);
 }
 add(benchSeats);add(benchBacks);add(benchLegs);

 // ── Playgrounds (ГП-5, item 4): the north strip 10.6 x 17.4 m along the north-east tower with
 //    the play towers, bridge and spiral tube slide (render-06, 10), and the west pad 16.3 x 8.3 m.
 const rubber=new THREE.MeshStandardMaterial({color:0xc27a5e,roughness:.95});
 const rubber2=new THREE.MeshStandardMaterial({color:0x7f9a6a,roughness:.95});
 const pads=[[4.6,17.1,15.2,34.5],[15.5,4.5,31.8,12.8]].map(([w0,n0,w1,n1])=>{const [x,z]=at(w0,n0);return [x,z,dw(w1-w0),dn(n1-n0)]});
 const rubberPads=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.08,1),rubber,pads.length);
 pads.forEach(([x,z,w,d],i)=>{dummy.rotation.set(0,0,0);dummy.position.set(x+w/2,.06,z+d/2);dummy.scale.set(w,1,d);dummy.updateMatrix();rubberPads.setMatrixAt(i,dummy.matrix)});
 add(rubberPads,false);
 const [px,pz]=at(9.9,26.5);
 const softSpots=new THREE.InstancedMesh(new THREE.CircleGeometry(1,40),rubber2,3);
 [[px+2.2,pz+3.6,2.2],[px-2.2,pz-5.4,1.6],[...at(21.6,7.4),2.3]].forEach(([x,z,r],i)=>{dummy.position.set(x,.105,z);dummy.rotation.set(-Math.PI/2,0,0);dummy.scale.set(r,r,1);dummy.updateMatrix();softSpots.setMatrixAt(i,dummy.matrix)});
 add(softSpots,false);
 // Timber parts of both play towers and the bridge share one instanced box.
 const playWood=new THREE.MeshStandardMaterial({color:0xcfa892,roughness:.8});
 const boxes=[];
 const part=(x,y,z,sx,sy,sz,rx=0,rz=0)=>boxes.push([x,y,z,sx,sy,sz,rx,rz]);
 function playTower(x,z,h){
  for(const [dx,dz] of [[-.8,-.8],[.8,-.8],[-.8,.8],[.8,.8]])part(x+dx,(h+1.4)/2,z+dz,.14,h+1.4,.14);
  part(x,h,z,1.8,.1,1.8);
  for(const s of [-1,1])part(x,h+1.75,z+s*.45,2.1,.06,1.3,s*.75);
  for(const s of [-1,1])part(x,h+.3,z+s*.88,1.8,.5,.05);
 }
 playTower(px-2.4,pz-2,1.6);playTower(px+1.6,pz-2.6,2.4);
 part(px-.4,2.0,pz-2.3,2.4,.08,.9,0,.33);
 part(px-2.4,.85,pz-.6,.6,1.9,.08,-.35);
 const playParts=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),playWood,boxes.length);
 boxes.forEach(([x,y,z,sx,sy,sz,rx,rz],i)=>{dummy.position.set(x,y,z);dummy.rotation.set(rx,0,rz);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();playParts.setMatrixAt(i,dummy.matrix)});
 add(playParts);
 const steel=new THREE.MeshStandardMaterial({color:0xb9bfc4,metalness:.75,roughness:.3});
 const pts=[];for(let i=0;i<=40;i++){const t=i/40,a=t*Math.PI*2.6;pts.push(new THREE.Vector3(px+1.6+Math.cos(a)*1.25+2.0,2.4*(1-t)+.35,pz-2.6+Math.sin(a)*1.25+1.2))}
 pts[0].set(px+2.5,2.4,pz-2.6);
 add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),80,.38,12,false),steel));

 // West pad equipment: swings, a climbing cube, a sandbox, springers, two benches and a low
 // fence with an opening towards the fountain. One instanced box mesh, colour per instance.
 const kit=[],KIT={wood:0xb98a62,steel:0x2f4a3f,red:0xc0473a,yellow:0xe0b13c,blue:0x3f78a8,sand:0xd9c49a,stone:0xd0c8bb};
 const kbox=(x,y,z,sx,sy,sz,c,rx=0,rz=0)=>kit.push([x,y,z,sx,sy,sz,c,rx,rz]);
 {
  const [x0,z0]=at(15.5,4.5),[x1,z1]=at(31.8,12.8);
  // Swings: two A-frames, a top bar, chains and seats.
  const sx=x0+3.6,sz=z1-2.2;
  for(const dx of [-1.6,1.6])for(const s of [-1,1])kbox(sx+dx,1.15,sz+s*.55,.09,2.4,.09,KIT.steel,s*.24);
  kbox(sx,2.3,sz,3.4,.1,.1,KIT.steel);
  for(const dx of [-.7,.7]){for(const c of [-.22,.22])kbox(sx+dx+c,1.4,sz,.03,1.8,.03,KIT.steel);kbox(sx+dx,.48,sz,.55,.05,.22,dx<0?KIT.red:KIT.blue)}
  // Climbing cube 2.4 m with bars on three levels.
  const cxk=x0+dw(6.1),czk=z0+dn(2.9);
  for(const a of [-1.2,1.2])for(const b of [-1.2,1.2])kbox(cxk+a,1.2,czk+b,.08,2.4,.08,KIT.yellow);
  for(const y of [.8,1.6,2.4])for(const a of [-1.2,1.2]){kbox(cxk,y,czk+a,2.4,.06,.06,KIT.yellow);kbox(cxk+a,y,czk,.06,.06,2.4,KIT.yellow)}
  kbox(cxk,2.42,czk,2.3,.05,.06,KIT.yellow);kbox(cxk,2.42,czk,.06,.05,2.3,KIT.yellow);
  // Sandbox with a timber border.
  const bxk=x1-4.4,bzk=z1-2.4;
  kbox(bxk,.13,bzk,2.8,.06,2.8,KIT.sand);
  for(const s of [-1,1]){kbox(bxk+s*1.45,.15,bzk,.18,.3,3.08,KIT.wood);kbox(bxk,.15,bzk+s*1.45,2.72,.3,.18,KIT.wood)}
  // Springers: a stem and a coloured body.
  [[x1-6.5,z0+1.6,KIT.red],[x1-4.6,z0+1.6,KIT.yellow],[x1-2.7,z0+1.6,KIT.blue]].forEach(([x,z,c])=>{kbox(x,.25,z,.08,.5,.08,KIT.steel);kbox(x,.6,z,.75,.3,.28,c)});
  // Benches facing the pad from its south edge.
  for(const x of [x0+9.4,x0+12.4]){kbox(x,.46,z0+.55,1.6,.08,.42,KIT.wood);kbox(x,.75,z0+.33,1.6,.36,.05,KIT.wood);for(const d of [-.7,.7])kbox(x+d,.23,z0+.5,.06,.46,.36,KIT.steel)}
  // Low fence (0.9 m): posts every ~1.6 m and two rails; open on the east side towards the fountain.
  const sides=[[x0,z0,x1,z0],[x1,z0,x1,z1],[x1,z1,x0,z1],[x0,z1,x0,z0+dn(5.2)],[x0,z0+dn(2.2),x0,z0]];
  for(const [ax,az,bx,bz] of sides){
   const L=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.round(L/1.6)),alongX=Math.abs(bx-ax)>Math.abs(bz-az);
   for(let i=0;i<=n;i++)kbox(ax+(bx-ax)*i/n,.45,az+(bz-az)*i/n,.06,.9,.06,KIT.steel);
   for(const y of [.35,.82])kbox((ax+bx)/2,y,(az+bz)/2,alongX?L:.04,.04,alongX?.04:L,KIT.steel);
  }
 }
 const kitMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.7,metalness:.1}),kit.length);
 kit.forEach(([x,y,z,sx,sy,sz,c,rx,rz],i)=>{dummy.position.set(x,y,z);dummy.rotation.set(rx,0,rz);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();kitMesh.setMatrixAt(i,dummy.matrix);kitMesh.setColorAt(i,new THREE.Color(c))});
 add(kitMesh);

 // ── Driveway outside the plot (ГП-3/ГП-5: asphalt проезд round the north-west corner), with a kerb on
 //    the plot line, a dashed centre line, guest parking bays along the far side and bollards on the line.
 {
  const drive=[[16.4,12.9],[40.4,12.9],[42.5,12.9],[42.5,42],[-2.5,42],[-2.5,36.1],[16.4,36.1]].map(([w,n])=>{const [x,z]=at(w,n);return new THREE.Vector2(Math.min(x,41.6),-z)});
  const asphalt=new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(drive)),groundLayer(new THREE.MeshStandardMaterial({color:0x4d5254,roughness:.95}),4));
  asphalt.rotation.x=-Math.PI/2;asphalt.position.y=.02;add(asphalt,false);
  const lines=[];
  const [kx0,kz0]=at(16.4,12.9),[kx1,kz1]=at(16.4,36.1),[kx2]=at(40.4,0),[kx3]=at(-.5,0);
  // Kerb along the plot line (west edge of the north strip, north edge of both parts).
  lines.push([kx0+.08,.1,(kz0+kz1)/2,.16,.2,kz1-kz0,0xcfc8bc],[(kx0+kx2)/2,.1,kz0-.08,kx2-kx0,.2,.16,0xcfc8bc],[(kx3+kx0)/2,.1,kz1+.08,kx0-kx3,.2,.16,0xcfc8bc]);
  // Dashed centre line: along the strip and round the corner.
  const midX=(kx0+41.6)/2-1.5,midZ=kz1+(at(0,42)[1]-kz1)/2;
  for(let z=kz0+1.5;z<midZ-1;z+=3)lines.push([midX,.035,z,.12,.01,1.5,0xe8e4da]);
  for(let x=kx3+1;x<midX-1;x+=3)lines.push([x,.035,midZ,1.5,.01,.12,0xe8e4da]);
  // Guest parking bays (2.5 m) on the far side of the strip.
  for(let z=kz0+2;z<=kz1-2;z+=2.5)lines.push([39.1,.035,z,5,.01,.1,0xe8e4da]);
  const marks=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),groundLayer(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.85}),5),lines.length);
  lines.forEach(([x,y,z,sx,sy,sz,c],i)=>{dummy.position.set(x,y,z);dummy.rotation.set(0,0,0);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();marks.setMatrixAt(i,dummy.matrix);marks.setColorAt(i,new THREE.Color(c))});
  add(marks,false);
 }

 // ── Parked cars in the guest bays of the driveway (bays from ГП-3/ГП-5 above; cars as on render-06, 08).
 //    About two bays in three taken, fixed pattern; low-poly: body, cabin and wheels as three instanced meshes.
 {
  let cs=4242;const r=()=>{cs=(1664525*cs+1013904223)>>>0;return cs/4294967296};
  const [,bz0]=at(16.4,12.9),[,bz1]=at(16.4,36.1),cars=[];
  for(let z=bz0+2;z+2.5<=bz1-2+1e-6;z+=2.5)if(r()<.68)cars.push([39.1+(r()-.5)*.25,z+1.25,r()<.5?0:Math.PI]);
  const PAINT=[0xf2f2f0,0x1d1f22,0x8e9499,0xb9bcc0,0x2f4a6b,0x6b1f24,0x3a3d40,0xd8d2c4];
  const body=new THREE.InstancedMesh(new RoundedBoxGeometry(4.5,.72,1.82,2,.16),new THREE.MeshStandardMaterial({roughness:.32,metalness:.55}),cars.length);
  const cabin=new THREE.InstancedMesh(new RoundedBoxGeometry(2.4,.6,1.6,2,.18),new THREE.MeshStandardMaterial({color:0x1b2026,roughness:.12,metalness:.4}),cars.length);
  const wheel=new THREE.InstancedMesh(new THREE.CylinderGeometry(.34,.34,.24,12).rotateX(Math.PI/2),new THREE.MeshStandardMaterial({color:0x151515,roughness:.8}),cars.length*4);
  const m=new THREE.Matrix4(),local=new THREE.Matrix4();
  cars.forEach(([x,z,yaw],i)=>{
   dummy.position.set(x,0,z);dummy.rotation.set(0,yaw,0);dummy.scale.set(1,1,1);dummy.updateMatrix();
   body.setMatrixAt(i,m.multiplyMatrices(dummy.matrix,local.makeTranslation(0,.66,0)));body.setColorAt(i,new THREE.Color(PAINT[Math.floor(r()*PAINT.length)]));
   cabin.setMatrixAt(i,m.multiplyMatrices(dummy.matrix,local.makeTranslation(-.25,1.31,0)));
   [[1.45,.82],[1.45,-.82],[-1.4,.82],[-1.4,-.82]].forEach(([wx,wz],k)=>wheel.setMatrixAt(i*4+k,m.multiplyMatrices(dummy.matrix,local.makeTranslation(wx,.34,wz))));
  });
  add(body);add(cabin);add(wheel,false);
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
  const hedges=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),snowOn(new THREE.MeshStandardMaterial({color:0x2f4a2a,roughness:1})),hedge.length);
  hedge.forEach(([x,z,sx,sz],i)=>{dummy.position.set(x,.5,z);dummy.scale.set(sx,1,sz);dummy.updateMatrix();hedges.setMatrixAt(i,dummy.matrix)});
  dummy.scale.set(1,1,1);
  add(pier);add(caps);add(rail);add(hedges);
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
 function setNight(strength){
  capMat.emissiveIntensity=.05+3.2*strength;
  features.setNight(strength);
 }
 return {setNight,update:features.update};
}
