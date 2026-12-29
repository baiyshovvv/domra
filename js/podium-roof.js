// Landscaped roof terrace on the 3-storey podium, after the project renders:
// render-09 (wood decking, aluminium pergolas with timber slat soffits, dining set, lounge sofas,
// planters with grasses and burgundy shrubs), render-01/02 (greenery and cypress spires above the
// street parapet) and render-06 (roof from above). Evening: warm step and planter lights.
// The roof outline, its finish zones and the skylight are read from the model at runtime (the
// concrete paving and the dark wood decking meshes), so placements stay on the roof and clear of
// the towers, the skylight and the parapet posts. The layout itself is an artistic placement.
import {createShrubGeometry,shrubMaterial} from './shrub-geometry.js';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {contactShadowTexture} from './detail-noise.js';
import {leafCardTexture,seasonLeaves,snowOn,softCutout} from './season.js';

const FINISH=/DEREVO_OBSIVKA|POVERH_-BETON/;
const EDGE=1.7;            // clearance from the parapet line (stone posts are ~1.4 m deep)
const LIFT=.04;            // new surfaces start this far above the roof finish (no z-fighting)
// js/materials.js pulls the finish layers toward the camera with polygonOffset (up to -3/-12),
// which at a distance beats a 4 cm lift; the overlays pull harder so they always win.
const OVER={polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-24};

// Roof finish triangles (flat ones at the lowest level) and the raised skylight box.
function readRoof(root){
 root.updateMatrixWorld(true);
 const flat=[],high=[],a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
 root.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||Array.isArray(o.material)||!FINISH.test(o.material.name||''))return;
  const kind=/DEREVO/.test(o.material.name)?'wood':'concrete';
  const pos=o.geometry.attributes.position,idx=o.geometry.index,n=idx?idx.count:pos.count;
  for(let i=0;i<n;i+=3){
   const at=k=>idx?idx.getX(i+k):i+k;
   a.fromBufferAttribute(pos,at(0)).applyMatrix4(o.matrixWorld);b.fromBufferAttribute(pos,at(1)).applyMatrix4(o.matrixWorld);c.fromBufferAttribute(pos,at(2)).applyMatrix4(o.matrixWorld);
   const t={kind,y:Math.max(a.y,b.y,c.y),p:[a.x,a.z,b.x,b.z,c.x,c.z],ys:[a.y,b.y,c.y]};
   (t.y-Math.min(a.y,b.y,c.y)<.02?flat:high).push(t);
  }
 });
 if(!flat.length)return null;
 const y=Math.min(...flat.map(t=>t.y));
 const tris=flat.filter(t=>t.y<y+.1),raised=new THREE.Box3();
 // Any part of the finish standing more than 0.5 m above the roof is the skylight box.
 for(const t of [...flat,...high])for(let k=0;k<3;k++)if(t.ys[k]>y+.5)raised.expandByPoint(new THREE.Vector3(t.p[2*k],y,t.p[2*k+1]));
 const box=new THREE.Box3();for(const t of tris)for(let k=0;k<6;k+=2)box.expandByPoint(new THREE.Vector3(t.p[k],y,t.p[k+1]));
 // Which finish lies under a point (null = off the roof: tower, courtyard void or street).
 const finishAt=(x,z)=>{
  for(const {p,kind} of tris){
   const d=(p[3]-p[5])*(p[0]-p[4])+(p[4]-p[2])*(p[1]-p[5]);if(Math.abs(d)<1e-9)continue;
   const l1=((p[3]-p[5])*(x-p[4])+(p[4]-p[2])*(z-p[5]))/d,l2=((p[5]-p[1])*(x-p[4])+(p[0]-p[4])*(z-p[5]))/d;
   if(l1>=-1e-4&&l2>=-1e-4&&l1+l2<=1+1e-4)return kind;
  }
  return null;
 };
 return {y,box,raised,finishAt,tris};
}

function canvasTexture(size,draw,repeat=true){
 const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
 if(repeat)tex.wrapS=tex.wrapT=THREE.RepeatWrapping;return tex;
}
const rng=seed=>()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};

// 2 m repeat of 145 mm teak-tone terrace planks with crisp seams, grain, bump & roughnessMap (512x512).
function deckTextures(){
 const r=rng(4242),S=512,rows=14,h=S/rows;
 const mc=document.createElement('canvas');mc.width=mc.height=S;const mg=mc.getContext('2d');
 const bc=document.createElement('canvas');bc.width=bc.height=S;const bg=bc.getContext('2d');
 const rc=document.createElement('canvas');rc.width=rc.height=S;const rg=rc.getContext('2d');
 mg.fillStyle='#3d291a';mg.fillRect(0,0,S,S);
 bg.fillStyle='#262626';bg.fillRect(0,0,S,S);
 rg.fillStyle='#e8e8e8';rg.fillRect(0,0,S,S);
 for(let i=0;i<rows;i++){
  let x=-r()*S*.6;
  while(x<S){
   const len=S*(.45+r()*.5),t=r(),rv=162+Math.floor(r()*42);
   mg.fillStyle=`rgb(${156+t*36|0},${106+t*28|0},${68+t*20|0})`;mg.fillRect(x+1,i*h+1.6,len-2.2,h-3.2);
   bg.fillStyle=`rgb(${170+t*35|0},${170+t*35|0},${170+t*35|0})`;bg.fillRect(x+1,i*h+1.6,len-2.2,h-3.2);
   rg.fillStyle=`rgb(${rv},${rv},${rv})`;rg.fillRect(x+1,i*h+1.6,len-2.2,h-3.2);
   mg.strokeStyle='rgba(78,46,24,.20)';mg.lineWidth=1.1;
   bg.strokeStyle='rgba(120,120,120,.28)';bg.lineWidth=1;
   for(let k=0;k<4;k++){
    const yy=i*h+3+r()*(h-6),d1=r()*3-1.5,d2=r()*3-1.5;
    mg.beginPath();mg.moveTo(x+1,yy);mg.bezierCurveTo(x+len*.3,yy+d1,x+len*.6,yy+d2,x+len-2,yy);mg.stroke();
    bg.beginPath();bg.moveTo(x+1,yy);bg.bezierCurveTo(x+len*.3,yy+d1,x+len*.6,yy+d2,x+len-2,yy);bg.stroke();
   }
   x+=len;
  }
 }
 const map=new THREE.CanvasTexture(mc);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=4;
 const bumpMap=new THREE.CanvasTexture(bc);bumpMap.wrapS=bumpMap.wrapT=THREE.RepeatWrapping;bumpMap.anisotropy=4;
 const roughnessMap=new THREE.CanvasTexture(rc);roughnessMap.wrapS=roughnessMap.wrapT=THREE.RepeatWrapping;roughnessMap.anisotropy=4;
 return {map,bumpMap,roughnessMap};
}
// Large-format porcelain pavers on pedestals, 0.6 m, light warm grey with subtle tonal variation & soft seams.
function paverTexture(){
 const r=rng(777);
 return canvasTexture(512,(g,S)=>{
  g.fillStyle='#847f77';g.fillRect(0,0,S,S);const n=4,s=S/n;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
   const t=r(),w=(r()-.5)*8;
   g.fillStyle=`rgb(${194+t*22+w|0},${186+t*20+w*.5|0},${173+t*18|0})`;
   g.fillRect(i*s+2.5,j*s+2.5,s-5,s-5);
   g.fillStyle='rgba(255,252,246,.07)';g.fillRect(i*s+3,j*s+3,s-6,2);
  }
  for(let i=0;i<1400;i++){g.fillStyle=r()<.5?'rgba(255,255,255,.04)':'rgba(30,26,22,.04)';g.fillRect(r()*S,r()*S,2,2)}
 });
}
function leafTexture(){
 return leafCardTexture(256,(g,share)=>{
  const r=rng(9127);
  for(let i=0;i<48*share;i++){const a=r()*Math.PI*2,d=Math.sqrt(r())*99,size=13+r()*17;
   g.save();g.translate(128+Math.cos(a)*d,128+Math.sin(a)*d);g.rotate(r()*Math.PI*2);g.fillStyle=`rgba(255,255,255,${.75+r()*.25})`;
   g.beginPath();g.ellipse(0,0,size*.48,size,0,0,Math.PI*2);g.fill();g.restore();}
 });
}
// Ornamental grass clump: thin arching blades from the base, with plumes.
function grassTexture(){
 const r=rng(31337);
 return canvasTexture(256,(g,S)=>{
  for(let i=0;i<150;i++){const x0=S/2+(r()-.5)*44,lean=(r()-.5)*S*.95,top=S*(.06+r()*.3),t=r();
   g.strokeStyle=`rgb(${200+t*40|0},${205+t*35|0},${175+t*40|0})`;g.lineWidth=1.2+r()*1.3;
   g.beginPath();g.moveTo(x0,S);g.quadraticCurveTo(x0+lean*.2,S*.5,x0+lean*.5,top);g.stroke();
   if(r()<.22){g.fillStyle='rgba(246,236,214,.95)';g.beginPath();g.ellipse(x0+lean*.5,top+6,3,9,lean/S,0,Math.PI*2);g.fill()}}
 },false);
}
function glowTexture(){
 return canvasTexture(64,(g,S)=>{const gr=g.createRadialGradient(S/2,S/2,0,S/2,S/2,S/2);
  gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.35,'rgba(255,255,255,.5)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,S,S)},false);
}

// One merged geometry for many textured slabs; UVs in metres / repeat so the texture keeps scale.
function slabGeometry(slabs,repeat){
 const geos=slabs.map(([x,y,z,w,h,d])=>{
  const g=new THREE.BoxGeometry(w,h,d),uv=g.attributes.uv,n=g.attributes.normal;
  for(let i=0;i<uv.count;i++){
   const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i));
   const su=ax>.5?d:w,sv=ay>.5?d:h;uv.setXY(i,uv.getX(i)*su/repeat,uv.getY(i)*sv/repeat);
  }
  g.translate(x,y,z);return g;
 });
 return mergeGeometries(geos);
}

export function createPodiumRoof(group,modelBox){
 const roof=readRoof(group);
 if(!roof||!modelBox.containsBox(roof.box)){console.warn('podium-roof: roof finish not found');return {setNight(){}}}
 const {y:Y,box,raised,finishAt,tris}=roof;
 const rand=rng(20261117),dummy=new THREE.Object3D(),col=new THREE.Color();
 const add=(mesh,cast=true)=>{mesh.castShadow=cast;mesh.receiveShadow=true;group.add(mesh);return mesh};

 // Is a disc of radius r fully on the roof finish and clear of the skylight?
 const sky=raised.isEmpty()?null:raised.clone().expandByScalar(.7);
 const free=(x,z,r)=>{
  if(sky&&x>sky.min.x-r&&x<sky.max.x+r&&z>sky.min.z-r&&z<sky.max.z+r)return false;
  if(!finishAt(x,z))return false;
  for(let k=0;k<8;k++){const a=k*Math.PI/4;if(!finishAt(x+Math.cos(a)*r,z+Math.sin(a)*r))return false}
  return true;
 };

 // The concrete core between the street parapets and the two wood strips along the towers.
 const X0=box.min.x,Z0=box.min.z;
 let X1=X0+3;while(X1<box.max.x&&finishAt(X1+.25,Z0+10)==='concrete')X1+=.25;
 let Z1=Z0+3;while(Z1<box.max.z&&finishAt(X0+6,Z1+.25)==='concrete')Z1+=.25;
 const W=X1-X0,D=Z1-Z0,at=(u,v)=>[X0+u,Z0+v];

 // ── Surfaces: pavers over the concrete finish (its own outline, rounded corners included),
 //    raised teak decks on top.
 const P=Y+LIFT;                      // top of the new paving / decking over the finish
 // A copy of one finish zone lifted by LIFT, wound to face up, UVs in metres / repeat.
 function finishPlane(kind,repeat){
  const pos=[],uv=[],nrm=[];
  for(const {p,kind:k} of tris){if(k!==kind)continue;
   const flip=(p[3]-p[1])*(p[4]-p[0])-(p[2]-p[0])*(p[5]-p[1])<0;
   for(const i of flip?[0,4,2]:[0,2,4]){pos.push(p[i],P,p[i+1]);uv.push(p[i]/repeat,-p[i+1]/repeat);nrm.push(0,1,0)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(nrm,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));return g;
 }
 // The pavers write no depth and draw before the teak strip, so where the two finish zones overlap the
 // teak always covers them, whatever the GPU's depth precision (Safari still striped with offsets alone).
 const pavers=add(new THREE.Mesh(finishPlane('concrete',2.4),new THREE.MeshStandardMaterial({map:paverTexture(),roughness:.85,depthWrite:false,...OVER})),false);
 pavers.renderOrder=1;
 const DH=.1,DT=P+DH;                 // deck height and deck top
 const decks=[[3.6,3.6,13.6,12.2],[3.6,14.4,12.8,21.8],[3.6,24,13.6,D-2.2]]
  .filter(([u0,v0,u1,v1])=>{const [x,z]=at((u0+u1)/2,(v0+v1)/2);return free(x,z,Math.min(u1-u0,v1-v0)/2)})
  .map(([u0,v0,u1,v1])=>{const [x0,z0]=at(u0,v0),[x1,z1]=at(u1,v1);return {x0,z0,x1,z1,cx:(x0+x1)/2,cz:(z0+z1)/2}});
 const deckTex=deckTextures();
 // Raised decks on the paving with bump & roughnessMap.
 const deckMat=new THREE.MeshStandardMaterial({map:deckTex.map,bumpMap:deckTex.bumpMap,bumpScale:.018,roughnessMap:deckTex.roughnessMap,roughness:.78,...OVER});
 add(new THREE.Mesh(slabGeometry(decks.map(d=>[d.cx,P+DH/2,d.cz,d.x1-d.x0,DH,d.z1-d.z0]),2),deckMat),false);
 // The model's wood strips along the towers overlap the concrete zone, so the teak copy sits on its
 // own layer above the pavers (higher and pulled harder), otherwise the two stripe through each other.
 const stripMat=new THREE.MeshStandardMaterial({map:deckTex.map,bumpMap:deckTex.bumpMap,bumpScale:.018,roughnessMap:deckTex.roughnessMap,roughness:.78,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-32});
 const strip=finishPlane('wood',2);strip.translate(0,.015,0);
 add(new THREE.Mesh(strip,stripMat),false).renderOrder=2;

 // ── Instanced boxes: planters, furniture, pavilion coping and pergola frames share one mesh.
 const MAX_BOX=1400,boxes=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial({color:0xffffff,roughness:.76,metalness:.08}),MAX_BOX);
 let bn=0;const frame=new THREE.Object3D(),part=new THREE.Object3D(),m4=new THREE.Matrix4();
 // Box in a local frame: centre (x,y,z) relative to frame, size, colour, optional tilt about x.
 const putBox=(x,y,z,sx,sy,sz,color,tilt=0)=>{if(bn>=MAX_BOX)return;
  part.position.set(x,y,z);part.rotation.set(tilt,0,0);part.scale.set(sx,sy,sz);part.updateMatrix();
  boxes.setMatrixAt(bn,m4.multiplyMatrices(frame.matrix,part.matrix));boxes.setColorAt(bn++,col.set(color));};
 const setFrame=(x,y,z,yaw=0)=>{frame.position.set(x,y,z);frame.rotation.set(0,yaw,0);frame.scale.set(1,1,1);frame.updateMatrix()};

 // Lights (emissive strips #ffcf87), warm floor pools, and soft baked contact shadows.
 const lightBoxes=[],pools=[],shadows=[];
 const lamp=(x,y,z,sx,sy,sz)=>lightBoxes.push([x,y,z,sx,sy,sz]);
 const putShadow=(x,y,z,sx,sz,yaw=0)=>shadows.push([x,y+.014,z,sx,sz,yaw]);

 // ── Vegetation buffers
 const shrubs=[],grasses=[],cypresses=[],trees=[];
 const STONE=0xd8d0c4,CHARCOAL=0x4b4c4b,SOIL=0x3a2f26;

 // Raised planter (box with a soil top); returns nothing, fills vegetation along its length.
 function planter(x,z,len,wid,yaw,base,{color=STONE,h=.6,tree=false,cypress=0,shrubColors=[0x4c6b45,0x5f7d4f,0x6b2a3a],lights=true}={}){
  setFrame(x,base,z,yaw);
  putBox(0,h/2,0,len,h,wid,color);putBox(0,h+.015,0,len-.12,.03,wid-.12,SOIL);
  const top=base+h,c=Math.cos(yaw),s=Math.sin(yaw),world=(l,w)=>[x+l*c+w*s,z-l*s+w*c];
  const n=Math.max(2,Math.round(len/.55));
  for(let i=0;i<n;i++){
   const l=-len/2+.3+i*(len-.6)/(n-1),[wx,wz]=world(l,(rand()-.5)*(wid-.5)*.5);
   if(cypress&&i%cypress===Math.floor(cypress/2)){cypresses.push([wx,top,wz,.9+rand()*.35]);continue}
   if(i%2)shrubs.push([wx,top,wz,.3+rand()*.18,shrubColors[Math.floor(rand()*shrubColors.length)]]);
   else grasses.push([wx,top,wz,.85+rand()*.4]);
   if(wid>1.05){const [gx,gz]=world(l+.2,(rand()>.5?1:-1)*wid*.25);grasses.push([gx,top,gz,.7+rand()*.35])}
  }
  if(tree){const [tx,tz]=world((rand()-.5)*len*.3,0);trees.push([tx,top,tz,.68+rand()*.12]);lamp(tx+.25,top+.06,tz+.25,.1,.08,.1);pools.push([tx,top+.03,tz,1.4])}
  putShadow(x,base,z,len+.35,wid+.35,yaw);
  // Continuous warm LED strip along the lower base of planters (intensifies toward 19:30).
  if(lights){
   const [lx,lz]=world(0,wid/2+.02),[qx,qz]=world(0,wid/2+.55);
   lamp(lx,base+.06,lz,(len-.2)*Math.abs(c)+.035*Math.abs(s),.038,(len-.2)*Math.abs(s)+.035*Math.abs(c));
   for(const l of len>2.6?[-len/4,len/4]:[0]){const [px,pz]=world(l,wid/2+.55);pools.push([px,base,pz,2.0])}
  }
 }

 // ── Street planters along the two street-facing parapets (render-01/02): cypress spires,
 //    shrubs, grasses and a small tree in every other segment.
 function band(ax,az,bx,bz,yaw){
  const len=Math.hypot(bx-ax,bz-az),seg=3.6,step=4.2,n=Math.floor((len+.6)/step);
  let k=0;
  for(let i=0;i<n;i++){
   const t=(i*step+seg/2)/len,x=ax+(bx-ax)*t,z=az+(bz-az)*t;
   const ends=[-seg/2,seg/2].map(l=>[x+(bx-ax)/len*l,z+(bz-az)/len*l]);
   if(!free(x,z,EDGE+.5)||!ends.every(([ex,ez])=>free(ex,ez,EDGE+.45)))continue;
   const base=finishAt(x,z)==='concrete'?P:Y+.01;
   planter(x,z,seg,1.1,yaw,base,{tree:k%2===0,cypress:k%2?3:0});k++;
  }
 }
 const off=EDGE+.55;
 band(X0+off+1,Z0+off,box.max.x,Z0+off,0);                    // south parapet, along +x
 band(X0+off,Z0+off+4.2,X0+off,box.max.z,Math.PI/2);          // west parapet, along +z

 // ── Pergolas: architectural graphite frame, warm timber slat soffit, 4-sided warm LED perimeter (#ffcf87).
 const ALU=0x34383b,FRAME=0xa3a7a9,TIMBER=0xa9794a,COPPER=0xa86b49;
 function pergola(cx,cz,lx,lz,h=2.8){
  if(!free(cx,cz,.6))return;
  setFrame(cx,DT,cz,0);const hx=lx/2,hz=lz/2,p=.14,bh=.24;
  for(const [sx,sz] of [[-1,-1],[1,-1],[-1,1],[1,1]])putBox(sx*(hx-p/2),h/2,sz*(hz-p/2),p,h,p,FRAME);
  putBox(0,h+bh/2,-hz+p/2,lx,bh,p,FRAME);putBox(0,h+bh/2,hz-p/2,lx,bh,p,FRAME);
  putBox(-hx+p/2,h+bh/2,0,p,bh,lz-2*p,FRAME);putBox(hx-p/2,h+bh/2,0,p,bh,lz-2*p,FRAME);
  const n=Math.floor((lx-2*p)/.22);
  for(let i=0;i<n;i++)putBox(-hx+p+.1+i*(lx-2*p-.2)/(n-1),h+bh-.07,0,.13,.1,lz-2*p,TIMBER);
  // Warm LED strips tucked cleanly under all 4 perimeter beams.
  for(const sz of [-1,1])lamp(cx,DT+h-.02,cz+sz*(hz-p-.03),lx-2*p,.04,.045);
  for(const sx of [-1,1])lamp(cx+sx*(hx-p-.03),DT+h-.02,cz,.045,.04,lz-2*p);
  pools.push([cx,DT,cz,Math.min(lx,lz)*1.2]);
 }

 // ── Glass pavilion / skylight architectural coping (graphite + copper fascia) & warm interior evening glow.
 let pavilionGlowMat=null;
 const pb=raised;
 if(!pb.isEmpty()){
  const pcx=(pb.min.x+pb.max.x)/2,pcz=(pb.min.z+pb.max.z)/2;
  const plx=pb.max.x-pb.min.x,plz=pb.max.z-pb.min.z,ph=4.05;   // the rim sits on the parapet of the model: its top is 3.96 m above the paving (measured)
  setFrame(pcx,P,pcz,0);
  // Crisp dark-graphite crown coping + brushed-copper accent trim framing the top of the white pavilion parapet.
  const cw=plx+.36,cd=plz+.36,rimH=.22,rimT=.38;   // clear of the parapet: 6 cm nearer its copper line flickered
  putBox(0,ph,-cd/2+rimT/2,cw,rimH,rimT,ALU);putBox(0,ph,cd/2-rimT/2,cw,rimH,rimT,ALU);
  putBox(-cw/2+rimT/2,ph,0,rimT,rimH,cd-2*rimT,ALU);putBox(cw/2-rimT/2,ph,0,rimT,rimH,cd-2*rimT,ALU);
  putBox(0,ph-rimH/2-.04,-cd/2+.02,cw+.08,.07,.07,COPPER);putBox(0,ph-rimH/2-.04,cd/2-.02,cw+.08,.07,.07,COPPER);
  putBox(-cw/2+.02,ph-rimH/2-.04,0,.07,.07,cd+.08,COPPER);putBox(cw/2-.02,ph-rimH/2-.04,0,.07,.07,cd+.08,COPPER);
  // Warm LED soffit perimeter inside the pavilion + soft warm interior glow volume (0 PointLights).
  const gx=Math.max(1.2,plx-.4),gz=Math.max(1.2,plz-.4),gh=2.55;
  for(const sz of [-1,1])lamp(pcx,P+gh+.05,pcz+sz*(gz/2-.04),gx,.06,.06);
  for(const sx of [-1,1])lamp(pcx+sx*(gx/2-.04),P+gh+.05,pcz,.06,.06,gz);
  pavilionGlowMat=new THREE.MeshBasicMaterial({color:0xffcf87,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide});
  const glowBox=new THREE.Mesh(new THREE.BoxGeometry(gx,gh,gz),pavilionGlowMat);
  glowBox.position.set(pcx,P+gh/2+.08,pcz);add(glowBox,false);
  pools.push([pcx,P,pcz,Math.max(plx,plz)*1.15]);
 }

 // ── Furniture from boxes (render-09): warm teak frames, light cream cushions, DOMRA forest-green & terracotta pillows.
 const TEAK=0x8a6445,CUSHION=0xd8d1c6,PILLOW_GREEN=0x264b3c,PILLOW_TERRA=0xb05b38;
 function sofa(x,z,yaw,len=2.2){setFrame(x,DT,z,yaw);const d=.86;
  putBox(0,.2,0,len,.26,d,TEAK);putBox(-len/2+.06,.33,0,.12,.4,d,TEAK);putBox(len/2-.06,.33,0,.12,.4,d,TEAK);
  putBox(0,.4,.04,len-.24,.14,d-.12,CUSHION);putBox(0,.62,d/2-.13,len-.24,.42,.18,CUSHION,-.12);
  if(len>1.5){
   putBox(-len/4,.60,d/2-.30,.44,.32,.13,PILLOW_GREEN,-.24);
   putBox(len/4,.60,d/2-.30,.44,.32,.13,PILLOW_TERRA,-.24);
   if(len>2.0)putBox(0,.58,d/2-.32,.38,.26,.12,PILLOW_GREEN,-.22);
  }else{
   putBox(0,.59,d/2-.28,.38,.28,.12,PILLOW_TERRA,-.24);
  }
  putShadow(x,DT,z,len+.35,d+.35,yaw);
 }
 function coffeeTable(x,z,yaw,lx=1.4,lz=.8){setFrame(x,DT,z,yaw);putBox(0,.2,0,lx,.36,lz,TEAK);putBox(0,.43,0,lx*.42,.1,lz*.5,0x9b9890);putBox(0,.5,0,lx*.36,.06,lz*.4,0x55704a);putShadow(x,DT,z,lx+.32,lz+.32,yaw)}
 function diningSet(x,z,yaw,seats=3){setFrame(x,DT,z,yaw);const L=seats*.72;
  // Light oak, chairs with armrests, slatted backs and dark cushions, a runner and greenery on the table (render-09).
  const OAK=0xb98d5f,SEAT=0x3b4247;
  for(let i=0;i<6;i++)putBox(0,.74,-.4+i*.16,L,.04,.15,OAK);
  for(const a of [-1,1]){for(const b of [-1,1])putBox(a*(L/2-.12),.36,b*.38,.08,.72,.08,OAK);putBox(a*(L/2-.12),.68,0,.06,.08,.7,OAK)}
  putBox(0,.765,0,L*.8,.008,.3,0xd9d2c4);putBox(0,.82,0,.34,.11,.2,0x8f8a80);putBox(0,.91,0,.3,.1,.17,0x55704a);
  for(let i=0;i<seats;i++)for(const s of [-1,1])putBox(-L/2+.36+i*.72,.772,s*.33,.26,.012,.26,0xe9e5dc);
  // A chair at (cx,cz) with its back towards (bx,bz).
  const chair=(cx,cz,bx,bz)=>{const at=(a,b)=>[cx+bx*a+bz*b,cz+bz*a+bx*b],w=(a,b)=>[Math.abs(bx)*a+Math.abs(bz)*b,Math.abs(bz)*a+Math.abs(bx)*b];
   const box=(a,b,y,da,h,db,c)=>{const [x,z]=at(a,b),[sx,sz]=w(da,db);putBox(x,y,z,sx,h,sz,c)};
   for(const b of [-.23,.23]){box(-.21,b,.32,.04,.64,.04,OAK);box(.23,b,.43,.04,.86,.04,OAK);box(0,b,.65,.48,.035,.05,OAK)}
   box(0,0,.42,.46,.04,.44,OAK);box(-.01,0,.465,.43,.06,.41,SEAT);for(const y of [.62,.72,.82])box(.23,0,y,.025,.06,.44,OAK)};
  for(let i=0;i<seats;i++)for(const s of [-1,1])chair(-L/2+.36+i*.72,s*.72,0,s);
  for(const s of [-1,1])chair(s*(L/2+.45),0,s,0);
  putShadow(x,DT,z,L+1.4,2.2,yaw);
 }
 function lounger(x,z,yaw,base=DT){setFrame(x,base,z,yaw);
  // Teak frame on legs, a thick mattress in three parts, a raised back and a small green pillow.
  for(const s of [-1,1]){putBox(s*.33,.26,.1,.05,.09,1.9,TEAK);for(const l of [-.75,.95])putBox(s*.33,.11,l,.06,.22,.06,TEAK)}
  putBox(0,.26,1.02,.66,.08,.05,TEAK);
  for(const l of [.02,.51])putBox(0,.33,l+.16,.62,.1,.475,CUSHION);
  putBox(0,.53,-.42,.62,.1,.78,CUSHION,.6);putBox(0,.47,-.47,.66,.035,.82,TEAK,.6);putBox(0,.76,-.6,.4,.1,.2,PILLOW_GREEN,.6);putShadow(x,base,z,1.0,2.2,yaw)}

 // Deck A: lounge under the larger pergola; Deck B: dining; Deck C: second lounge and sun loungers.
 const [dA,dB,dC]=decks;
 if(dA){pergola(dA.cx,dA.cz+.6,5.6,4.6);sofa(dA.cx,dA.cz+2,0,2.4);sofa(dA.cx-1.9,dA.cz+.5,-Math.PI/2,.9);sofa(dA.cx+1.9,dA.cz+.5,Math.PI/2,.9);coffeeTable(dA.cx,dA.cz+.5,0);
  for(let i=0;i<3;i++)lounger(dA.x0+1.1+i*1.05,dA.z0+1.4,0);}
 if(dB){pergola(dB.cx,dB.cz,5,4);diningSet(dB.cx,dB.cz,0,3);}
 if(dC){pergola(dC.cx-1.2,dC.cz,5,3.8);sofa(dC.cx-1.2,dC.cz+1.2,0,2.2);sofa(dC.cx-3,dC.cz-.2,-Math.PI/2,1.6);coffeeTable(dC.cx-1.2,dC.cz-.1,0,1.2,.7);
  for(let i=0;i<2;i++)lounger(dC.x1-1.1-i*1.05,dC.cz,0);}

 // Deck edges: charcoal planters with burgundy hedges behind the seating (render-09) and step lights.
 const HEDGE=[0x6b2a3a,0x7d3346,0x5a2433,0x4c6b45];
 for(const d of decks){
  planter(d.cx,d.z1-.4,Math.min(5.4,d.x1-d.x0-1),.6,0,DT,{color:CHARCOAL,h:.55,shrubColors:HEDGE,lights:false});
  planter(d.x1-.35,d.cz,Math.min(4.6,d.z1-d.z0-2),.55,Math.PI/2,DT,{color:CHARCOAL,h:.5,lights:false});
  // Step lights on the deck fascia, every ~1.6 m along the open edges.
  for(let x=d.x0+.8;x<d.x1-.5;x+=1.6){lamp(x,P+DH/2,d.z0-.01,.24,.04,.02);pools.push([x,P,d.z0-.5,1.7])}
  for(let z=d.z0+.8;z<d.z1-.5;z+=1.6){lamp(d.x0-.01,P+DH/2,z,.02,.04,.24);lamp(d.x1+.01,P+DH/2,z,.02,.04,.24);pools.push([d.x0-.5,P,z,1.7],[d.x1+.5,P,z,1.7])}
 }

 // ── Island planters with small trees on the walkway east of the decks and beside the skylight.
 for(const [u,v,l,w] of [[W-4.2,5.5,2.6,1.6],[W-4.2,D-6,2.6,1.6],[W-4.6,D-11.5,2.2,1.4],[15.6,22,1.8,1.8],[16,7,1.8,1.8]]){
  const [x,z]=at(u,v);if(free(x,z,Math.max(l,w)/2+.3))planter(x,z,l,w,Math.PI/2,P,{color:CHARCOAL,tree:true,h:.65});
 }

 // ── The teak strips along the towers: tree planters alternating with pairs of sun loungers.
 let XA=X1;while(XA<box.max.x&&finishAt(XA+.25,Z0+10)==='wood')XA+=.25;
 let ZB=Z1;while(ZB<box.max.z&&finishAt(X0+6,ZB+.25)==='wood')ZB+=.25;
 const strips=[[(X1+XA)/2,Z0+4,(X1+XA)/2,Z1,Math.PI/2],[X0+4,(Z1+ZB)/2,X1,(Z1+ZB)/2,0]];
 for(const [ax,az,bx,bz,yaw] of strips){
  const len=Math.hypot(bx-ax,bz-az);let k=0;
  for(let t=0;t<=len;t+=3.4){const x=ax+(bx-ax)*t/len,z=az+(bz-az)*t/len;
   if(finishAt(x,z)!=='wood'||!free(x,z,1.6))continue;
   if(k++%2===0)planter(x,z,2.4,1.2,yaw,P,{color:CHARCOAL,tree:true,h:.6});
   // Pairs side by side along the strip, long axis across it.
   else for(const o of [-.55,.55])lounger(yaw?x:x+o,yaw?z+o:z,yaw,P);
  }
 }

 // ── Build vegetation meshes
 const shrubGeo=createShrubGeometry(),shrubMesh=new THREE.InstancedMesh(shrubGeo,shrubMaterial({cover:.8,dry:.45,scale:4}),Math.max(1,shrubs.length));
 shrubs.forEach(([x,y,z,r,c],i)=>{dummy.position.set(x,y+r*.6,z);dummy.rotation.set(0,rand()*6.28,0);dummy.scale.set(r*1.2,r,r*1.2);dummy.updateMatrix();shrubMesh.setMatrixAt(i,dummy.matrix);shrubMesh.setColorAt(i,col.set(c).multiplyScalar(.85+rand()*.25))});
 shrubMesh.count=shrubs.length;add(shrubMesh,false);

 const grassMat=softCutout(new THREE.MeshStandardMaterial({map:grassTexture(),side:THREE.DoubleSide,alphaTest:.3,roughness:1}));
 const grassGeo=new THREE.PlaneGeometry(1,1);grassGeo.translate(0,.5,0);
 const grassMesh=new THREE.InstancedMesh(grassGeo,grassMat,Math.max(1,grasses.length*3));
 let gi=0;const GRASS=[0xa39a76,0x8f8c68,0xb0a27e,0x7f8760];
 for(const [x,y,z,h] of grasses){const yaw=rand()*Math.PI;col.set(GRASS[Math.floor(rand()*GRASS.length)]);
  for(let k=0;k<3;k++){dummy.position.set(x,y-.02,z);dummy.rotation.set(0,yaw+k*Math.PI/3,0);dummy.scale.set(h*.95,h,1);dummy.updateMatrix();grassMesh.setMatrixAt(gi,dummy.matrix);grassMesh.setColorAt(gi++,col)}}
 grassMesh.count=gi;add(grassMesh,false);

 // Layered organic thujas / cypresses (multi-lobe InstancedMesh with scale, rotation & colour variation).
 const cyMesh=new THREE.InstancedMesh(shrubGeo,shrubMaterial({}),Math.max(1,cypresses.length*3));
 let cyi=0;
 cypresses.forEach(([x,y,z,s])=>{
  for(const [dy,rx,ry] of [[.55,.36,.68],[1.22,.28,.64],[1.80,.19,.52]]){
   dummy.position.set(x+(rand()-.5)*.05,y+dy*s,z+(rand()-.5)*.05);
   dummy.rotation.set((rand()-.5)*.14,rand()*6.28,(rand()-.5)*.14);
   dummy.scale.set(rx*s,ry*s,rx*s);dummy.updateMatrix();
   cyMesh.setMatrixAt(cyi,dummy.matrix);
   cyMesh.setColorAt(cyi++,col.set(0x2e5237).multiplyScalar(.84+rand()*.32));
  }
 });
 cyMesh.count=cyi;add(cyMesh,true);

 // Small leaf-card trees (same technique as the courtyard trees).
 const PER_TREE=110,GREEN=[0x56784a,0x6a8a55,0x4b6a43,0x7d9a62,0x88a066];
 const wood=new THREE.InstancedMesh(new THREE.CylinderGeometry(.045,.075,1,7),new THREE.MeshStandardMaterial({color:0x6b5a4d,roughness:1}),Math.max(1,trees.length*4));
 wood.name='terrace-wood';
 const leaves=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),softCutout(seasonLeaves(new THREE.MeshStandardMaterial({map:leafTexture(),side:THREE.DoubleSide,alphaTest:.42,roughness:1}),{twig:2.4})),Math.max(1,trees.length*PER_TREE));
 const crowns=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}),Math.max(1,trees.length));
 const up=new THREE.Vector3(0,1,0),s0=new THREE.Vector3(),s1=new THREE.Vector3();let wi=0,li=0;
 trees.forEach(([x,y,z,s],ti)=>{
  dummy.position.set(x,y+1.4*s,z);dummy.rotation.set(0,0,0);dummy.scale.set(s,2.8*s,s);dummy.updateMatrix();wood.setMatrixAt(wi++,dummy.matrix);
  for(let i=0;i<3;i++){const a=i*2.1+rand()*.5;s0.set(x,y+2.2*s,z);s1.set(x+Math.cos(a)*1.1*s,y+3.4*s,z+Math.sin(a)*1.1*s);
   dummy.position.copy(s0).add(s1).multiplyScalar(.5);dummy.quaternion.setFromUnitVectors(up,s1.clone().sub(s0).normalize());dummy.scale.set(.45*s,s0.distanceTo(s1),.45*s);dummy.updateMatrix();wood.setMatrixAt(wi++,dummy.matrix)}
  for(let i=0;i<PER_TREE;i++){const a=rand()*Math.PI*2,r=Math.sqrt(rand()),h=y+(3.2+(1-r*r)*1.5+(rand()-.5)*1)*s;
   dummy.position.set(x+Math.cos(a)*r*2*s,h,z+Math.sin(a)*r*2*s);const k=(.5+rand()*.35)*s;dummy.scale.set(k,k,1);dummy.rotation.set(rand()*Math.PI,rand()*Math.PI,rand()*Math.PI);dummy.updateMatrix();
   leaves.setMatrixAt(li,dummy.matrix);leaves.setColorAt(li++,col.set(GREEN[Math.floor(rand()*GREEN.length)]).multiplyScalar(.88+rand()*.22))}
  dummy.position.set(x,y+3.9*s,z);dummy.rotation.set(0,0,0);dummy.scale.set(1.8*s,1.2*s,1.8*s);dummy.updateMatrix();crowns.setMatrixAt(ti,dummy.matrix);
 });
 wood.count=wi;leaves.count=li;crowns.count=trees.length;add(wood);add(leaves,false);add(crowns);

 boxes.count=bn;add(boxes);

 // Soft baked contact shadows under terrace sofas, tables, loungers & planters (1 instanced draw call).
 if(shadows.length){
  const shMat=new THREE.MeshBasicMaterial({map:contactShadowTexture(),transparent:true,opacity:.46,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-7,polygonOffsetUnits:-36});
  const shMesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),shMat,shadows.length);
  shadows.forEach(([x,y,z,sx,sz,yaw],i)=>{dummy.position.set(x,y,z);dummy.rotation.set(0,yaw,0);dummy.scale.set(sx,1,sz);dummy.updateMatrix();shMesh.setMatrixAt(i,dummy.matrix)});
  shMesh.renderOrder=2;add(shMesh,false);
 }

 // ── Evening light: warm #ffcf87 emissive LED strips and additive light pools (0 real PointLights).
 const lightMat=new THREE.MeshStandardMaterial({color:0xfff3de,emissive:0xffcf87,emissiveIntensity:0});
 const lights=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),lightMat,Math.max(1,lightBoxes.length));
 lightBoxes.forEach(([x,y,z,sx,sy,sz],i)=>{dummy.position.set(x,y,z);dummy.rotation.set(0,0,0);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();lights.setMatrixAt(i,dummy.matrix)});
 lights.count=lightBoxes.length;add(lights,false);
 const poolMat=new THREE.MeshBasicMaterial({map:glowTexture(),color:0xffcf87,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-40});  // above the overlays
 const poolMesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),poolMat,Math.max(1,pools.length));
 pools.forEach(([x,y,z,s],i)=>{dummy.position.set(x,y+.012,z);dummy.rotation.set(-Math.PI/2,0,0);dummy.scale.set(s,s,1);dummy.updateMatrix();poolMesh.setMatrixAt(i,dummy.matrix)});
 poolMesh.count=pools.length;poolMesh.renderOrder=2;add(poolMesh,false);
 poolMesh.visible=false;

 function setNight(s){
  lightMat.emissiveIntensity=.08+3.6*s;
  poolMat.opacity=.72*s;poolMesh.visible=s>.01;
  if(pavilionGlowMat)pavilionGlowMat.opacity=.05+.36*s;
 }
 return {setNight};
}
