// What makes the building site of js/construction.js look like the real one (drone film of the owner, December 2026): timber formwork
// round the columns and stiffening walls with starter bars over it, blue props, boards on the slabs, workers in helmets, a blue sheet
// over the edge of the pit, pines along the street, the crane's sign. An illustration: only the places of columns and walls follow the sheets.
// Everything below the ground is drawn with renderOrder −10 (the pit's lid, js/construction.js).
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createTrees} from './trees.js';
import {TOWER,TOWERS,SHEAR,SHEAR_WALLS,LIFT_SHAFT,PITS,sx,sz,sy} from './construction-data.js';

const H=2.9;   // height the formwork is drawn at; it is stretched to the storey
const TIMBER=[0xb5844f,0xa8733f,0xc79a63,0x96683c,0xbd8d58],PLY=0x4a3427,RUST=0x6e4630,BLUE=0x2b5fb4,DARK=0x2b3036;
let seed=4127;const r=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296},pick=a=>a[Math.floor(r()*a.length)];
const paint=(g,color)=>{g=g.index?g.toNonIndexed():g;g.deleteAttribute('uv');const c=new THREE.Color(color),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)c.toArray(a,i*3);return g.setAttribute('color',new THREE.BufferAttribute(a,3))};
const box=(x,y,z,w,h,d,color)=>paint(new THREE.BoxGeometry(w,h,d).translate(x,y+h/2,z),color);   // y — the underside

// A wall of the sheet between two points, relative to the middle of the tower: plywood, uprights, walers, bars on top.
function wallForm(out,[x1,y1,x2,y2],th,at){
 const [ax,az]=at(x1,y1),[bx,bz]=at(x2,y2),alongX=Math.abs(bx-ax)>Math.abs(bz-az),L=Math.hypot(bx-ax,bz-az)+th,cx=(ax+bx)/2,cz=(az+bz)/2;
 const put=(u,y,v,l,h,d,color)=>out.push(alongX?box(cx+u,y,cz+v,l,h,d,color):box(cx+v,y,cz+u,d,h,l,color));
 for(const s of [-1,1]){
  put(0,0,s*(th/2+.02),L,H,.035,PLY);
  const n=Math.max(2,Math.round(L/.42));for(let i=0;i<=n;i++)put(-L/2+L*i/n,0,s*(th/2+.09),.055,H+.05+r()*.35,.1,pick(TIMBER));
  for(const y of [.3,1,1.7,2.45])put((r()-.5)*.3,y,s*(th/2+.19),L+.3+r()*.5,.1,.1,pick(TIMBER));
 }
 for(let u=-L/2+.15;u<L/2;u+=.4)for(const s of [-1,1])put(u,H-.2,s*th*.3,.035,1+r()*.35,.035,RUST);
}
function columnForm(out,x,z,s=.8){
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const o=s/2+.02;out.push(box(x+dx*o,0,z+dz*o,dx?.035:s,H,dz?.035:s,PLY));
  for(const u of [-.3,0,.3])out.push(box(x+dx*(o+.06)+(dx?0:u),0,z+dz*(o+.06)+(dz?0:u),.07,H+r()*.3,.07,pick(TIMBER)));
  for(const y of [.3,.95,1.6,2.3])out.push(box(x+dx*(o+.14),y,z+dz*(o+.14),dx?.08:s+.55,.09,dz?.08:s+.55,pick(TIMBER)));
 }
 for(const [a,b] of [[-.28,-.28],[.28,-.28],[.28,.28],[-.28,.28],[0,-.28],[0,.28]])out.push(box(x+a,H-.2,z+b,.035,1.25,.035,RUST));
}
// Leaning props that hold the formwork.
function brace(out,x,z,dx,dz){const L=2.6,g=new THREE.CylinderGeometry(.035,.035,L,5);g.rotateZ(dx?-dx*.72:0);g.rotateX(dz?dz*.72:0);out.push(paint(g.translate(x+dx*.95,.98,z+dz*.95),BLUE))}

const pile=(out,x,z,w,h,l,color,turn=0,step=.11)=>{for(let y=0;y<h;y+=step)for(let u=-w/2;u<w/2;u+=step*1.25){const g=new THREE.BoxGeometry(step*1.1,step*.85,l*(.85+r()*.15));g.rotateY(turn+(r()-.5)*.04);g.translate(x+u*Math.cos(turn),y+step/2,z-u*Math.sin(turn));out.push(paint(g,Array.isArray(color)?pick(color):color))}};

function worker(bent){
 const p=[],vest=0xe8691d,skin=0xb98563,trousers=0x2a3442,limb=(ax,ay,az,bx,by,bz,w,color)=>{const a=new THREE.Vector3(ax,ay,az),d=new THREE.Vector3(bx,by,bz).sub(a),g=new THREE.CapsuleGeometry(w,d.length(),2,6);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize()));p.push(paint(g.translate(ax+d.x/2,ay+d.y/2,az+d.z/2),color))};
 const lean=bent?.34:.03,top=[0,1.38,lean];
 for(const s of [-1,1]){limb(s*.1,.88,0,s*.12,.48,.05,.085,trousers);limb(s*.12,.48,.05,s*.13,.08,-.02,.07,trousers);p.push(box(s*.13,0,.04,.1,.09,.27,0x1c1a18));
  limb(s*.24,1.36,lean,s*.3,1.1,lean+.1,.055,vest);limb(s*.3,1.1,lean+.1,s*.16,1.02,lean+.38,.045,0x37424f)}
 const body=new THREE.CapsuleGeometry(.17,.36,3,10);body.scale(1.15,1,.72);body.rotateX(lean*.75);p.push(paint(body.translate(0,1.14,lean*.5),vest));
 p.push(box(0,1.08,lean*.45,.41,.05,.27,0xd9dcc9));
 p.push(paint(new THREE.SphereGeometry(.105,10,8).translate(0,top[1]+.24,lean+.05),skin));
 p.push(paint(new THREE.SphereGeometry(.135,12,6,0,Math.PI*2,0,Math.PI/2).translate(0,top[1]+.27,lean+.05),0xf2c21a),paint(new THREE.CylinderGeometry(.165,.165,.018,12).translate(0,top[1]+.275,lean+.07),0xf2c21a));
 return mergeGeometries(p);
}

function sign(){
 const c=document.createElement('canvas');c.width=1024;c.height=170;const g=c.getContext('2d');
 g.fillStyle='#5a0f37';g.fillRect(0,0,1024,170);g.fillStyle='#fff';g.font='700 138px Manrope,Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('D O M R A',512,92);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return new THREE.MeshStandardMaterial({map:t,roughness:.6});
}
/** The company's name on both sides of the crane's arm. */
export function craneSign(){
 const g=new THREE.Group(),m=sign(),plate=new THREE.PlaneGeometry(9.6,1.6);
 for(const s of [1,-1]){const p=new THREE.Mesh(plate,m);p.position.set(8.6,.55,s*.86);p.rotation.y=s>0?0:Math.PI;g.add(p)}
 return g;
}

// levels(i): [{lo,hi,t0,t1}] of tower i — the storeys under and over the ground in the order they are cast.
/** A copy of a material with its shader. clone() alone writes the textures in userData out as PNG pictures: 50 ms. */
export function twin(m){
 const own=m.userData;m.userData={};const c=m.clone();m.userData=own;
 c.userData={uniforms:{...own.uniforms}};c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;return c;
}
export function createDetails(root,mat,{levels,lite=false,gone}){
 const X=TOWER.x,Y=TOWER.y,mx=(X[0]+X.at(-1))/2,my=(Y[0]+Y.at(-1))/2,at=(x,y)=>[mx-x,y-my],[a,b,c,d]=LIFT_SHAFT;
 const inner=[],outer=[],deck=[];
 const shaft=[[a,b,c,b],[a,d,c,d],[a,b,a,d],[c,b,c,d]];
 for(const w of SHEAR_WALLS)wallForm(inner,w,SHEAR,at);for(const w of shaft)wallForm(inner,w,.3,at);
 const onWall=(x,y)=>SHEAR_WALLS.some(([p,q,s,t])=>x>=Math.min(p,s)-.1&&x<=Math.max(p,s)+.1&&y>=Math.min(q,t)-.1&&y<=Math.max(q,t)+.1);
 for(const x of X)for(const y of Y)if(!onWall(x,y)){const [u,v]=at(x,y);columnForm(inner,u,v);brace(inner,u,v,r()<.5?-1:1,0);brace(inner,u,v,0,r()<.5?-1:1)}
 // The outer walls of the basement.
 const [x0,x1,y0,y1]=[X[0],X.at(-1),Y[0],Y.at(-1)],outside=[[x0,y0,x1,y0],[x0,y1,x1,y1],[x0,y0,x0,y1],[x1,y0,x1,y1]];
 for(const w of outside)wallForm(outer,w,.4,at);
 for(let k=0;k<9;k++){const [u,v]=at(x0+.6,y0+1.6+k*2.9),q=at(x1-.6,0)[0];brace(outer,u-.1,v,-1,0);brace(outer,q+.1,v,1,0)}
 for(let k=0;k<7;k++){const [u,v]=at(x0+1.8+k*3,y0+.6),q=at(0,y1-.6)[1];brace(outer,u,v,0,1);brace(outer,u,q,0,-1)}
 // On the slab: props in stacks, plywood, boards.
 pile(deck,-4.4,-3.2,1.5,.6,3,BLUE,.2);pile(deck,5.6,4.3,1.2,.5,3,BLUE,1.4);pile(deck,-2.6,8.6,1.4,.45,4,TIMBER,1.2);pile(deck,3.4,-9.4,1.6,.4,4,TIMBER,.15);
 for(let i=0;i<9;i++){const g=new THREE.BoxGeometry(1.22,.02,2.44);g.rotateY(r()*3);deck.push(paint(g.translate((r()-.5)*15,.02+i*.004,(r()-.5)*20),pick([0xc9a877,0xb8925c,0x5a4030])))}
 for(let i=0;i<26;i++){const g=new THREE.BoxGeometry(.12,.05,1.5+r()*2.4);g.rotateY(r()*3.1);deck.push(paint(g.translate((r()-.5)*18,.03+r()*.03,(r()-.5)*24),pick(TIMBER)))}
 const mesh=(list,parent=root)=>{const m=new THREE.Mesh(list.isBufferGeometry?list:mergeGeometries(list),mat);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;m.renderOrder=-10;parent.add(m);return m};
 const gi=mergeGeometries(inner),go=mergeGeometries(outer),gd=mergeGeometries(deck);
 // Workers: two poses, about a dozen on each tower and a few on the ground.
 const crew=[],P=[[-6.9,-9.6,1],[-3.3,-6.1,0],[1.5,-5,1],[7.7,-2.2,0],[8.9,6.2,1],[2.4,9.9,0],[-5.4,6.7,1],[-9,1.4,0],[-1.6,1.6,0],[5,-10.6,1],[6.3,1.7,1]].slice(0,lite?4:11);
 const towers=TOWERS.map(({dx,dy},i)=>{
  const g=new THREE.Group();g.position.set(sx(mx+dx),0,sz(my+dy));root.add(g);
  P.forEach(([x,z,k],j)=>crew.push({i,x:g.position.x+x,z:g.position.z+z,k,a:j*2.4+i}));
  return {forms:mesh(gi,g),basement:mesh(go,g),deck:mesh(gd,g),list:levels(i),y:0,on:false};
 });
 for(const [x,z,k,a] of [[14.6,3.4,0,2],[12.4,6.4,1,1.2],[24.5,24.6,0,-.6],[5.4,19.6,1,.4],[33.4,31.5,0,-1.4],[-13.6,-12.4,0,.8],[-6.6,-15.2,1,2.6],[-18,-20,0,1.4]])crew.push({i:-1,x,z,k,a});
 const men=[0,1].map(k=>{const m=new THREE.InstancedMesh(worker(k),mat,crew.length);m.castShadow=true;m.frustumCulled=false;m.renderOrder=-10;root.add(m);return m});
 // On the ground: timber, props and rolled sheets by the gate.
 const yard=[];pile(yard,14,29.5,2.4,.9,6,TIMBER,.06);pile(yard,2.6,35,2,.7,5,TIMBER,1.5);pile(yard,18.6,34.6,1.8,.8,3,BLUE,1.5);pile(yard,20.5,28,1.6,.5,5,RUST,.03,.07);
 for(const [x,z,s] of [[22.6,33.8,1.5],[13.4,35.6,1.1],[34.4,40.2,1.2]]){const g=new THREE.IcosahedronGeometry(1,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const k=1+.22*Math.sin(p.getX(i)*7+p.getZ(i)*5)+.12*Math.sin(p.getZ(i)*13);p.setXYZ(i,p.getX(i)*k*s*1.3,Math.max(0,p.getY(i)*k*s*.62),p.getZ(i)*k*s)}g.computeVertexNormals();yard.push(paint(g.translate(x,.02,z),0x2a6fd0))}
 const ground=mesh(yard);ground.position.y=.05;
 // The whole ground of the podium between the towers serves as a store till its own pit is dug: steel, timber, gravel, sheets.
 const store=[];pile(store,-19.5,-24,2.2,.5,9,RUST,.05,.07);pile(store,-16,-25,1.8,.4,9,RUST,-.04,.07);pile(store,-21.5,-11,2,.45,8,RUST,1.5,.07);
 pile(store,-4.5,-25.5,2.4,.9,6,TIMBER,.1);pile(store,-5,-17.5,2.2,.7,5,TIMBER,1.45);pile(store,-22,-3.4,1.8,.7,3,BLUE,.2);
 for(const [x,z,s,h,color] of [[-13,-29.4,3.2,.62,0x8d877c],[-8.6,-30,2.3,.62,0x9c9689],[-23,-17.6,1.2,.62,0x2a6fd0],[-1.6,-11,1.1,.62,0x2a6fd0]]){const g=new THREE.IcosahedronGeometry(1,3),p=g.attributes.position;for(let i=0;i<p.count;i++){const k=1+.1*Math.sin(p.getX(i)*7+p.getZ(i)*5)+.06*Math.sin(p.getZ(i)*13);p.setXYZ(i,p.getX(i)*k*s*1.2,Math.max(0,p.getY(i)*k*s*h),p.getZ(i)*k*s)}g.computeVertexNormals();store.push(paint(g.translate(x,.02,z),color))}
 for(const [x,z] of [[-24.8,-28],[-24.8,-22.5]])store.push(box(x,0,z,2.4,2.5,5,0x2c4a63),box(x+1.22,.2,z,.04,2,.9,0x1d2c38));
 const podium=mesh(store);podium.position.y=.05;
 // Blue sheets over both long edges of the pit beside tower А: folds, one white piece each.
 const sheets=[[PITS[0].foot[0][1],1],[28.6,-1]].map(([edge,side])=>{
  const from=PITS[0].foot[0][0]+.6,to=29.8,N=150,M=8,g=new THREE.PlaneGeometry(1,1,N,M).toNonIndexed(),p=g.attributes.position,col=new Float32Array(p.count*3),blue=new THREE.Color(0x1f66cc),white=new THREE.Color(0xd9dfe2);
  for(let i=0;i<p.count;i++){const u=p.getX(i)+.5,v=.5-p.getY(i),x=from+(to-from)*u,mid=(Math.floor(i/6)%N+.5)/N,fold=Math.sin(x*2.9)*.13+Math.sin(x*6.7+1)*.06+Math.sin(x*1.1)*.1;
   p.setXYZ(i,sx(x),.45-v*(6.4+Math.sin(x*.9)*.5+Math.sin(x*2.3)*.25),sz(edge)+side*(.42+fold*(.3+v)-(v<.13?1.1*(1-v/.13):0)));(mid>.34&&mid<.5?white:blue).toArray(col,i*3)}
  g.deleteAttribute('uv');g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();return g});
 const cover=new THREE.Mesh(mergeGeometries(sheets),twin(mat));cover.material.side=THREE.DoubleSide;
 cover.castShadow=cover.receiveShadow=true;cover.frustumCulled=false;cover.renderOrder=-10;root.add(cover);
 // Pines of the street, only while the site stands: afterwards the planting of the project takes their place.
 const pines=new THREE.Group();root.add(pines);
 if(!lite)createTrees(pines,Array.from({length:8},(_,i)=>({x:-27+i*7.4+(i%3)*.8,z:-41.9-(i%2)*.5,height:9.5+((i*37)%5)*.8,kind:'conifer'})),{spread:.86});

 const m=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),one=new THREE.Vector3(),pos=new THREE.Vector3(),sm=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k)};
 return {
  /** Where the timeline stands. */
  set(t){
   for(const w of towers){
    let n=-1;while(n+1<w.list.length&&w.list[n+1].t0<=t)n++;const l=w.list[n],end=w.list.at(-1);
    w.on=!!l&&t<end.t1+.012;w.deck.visible=w.on;w.forms.visible=w.basement.visible=false;if(!w.on)continue;
    const k=(t-l.t0)/(l.t1-l.t0),done=k>.86;w.y=sy(done?l.hi:l.lo);w.deck.position.y=w.y;
    const grow=sm(k/.12)*(1-sm((k-.68)/.14));if(grow<.02)continue;
    w.forms.visible=true;w.basement.visible=!!l.under;
    for(const f of [w.forms,w.basement]){f.position.y=sy(l.lo);f.scale.y=Math.max(.01,grow*(l.hi-l.lo-.65)/H)}
   }
   cover.visible=t>.13&&t<.236;ground.visible=t>.05&&t<gone;podium.visible=t>.15&&t<.25;pines.visible=t<gone;this.t=t;
  },
  /** The crew looks about while the machines work. */
  move(clock){
   const t=this.t;men.forEach((mesh,k)=>{let n=0;for(const c of crew){
    if(c.k!==k||(c.i<0?t<.05||t>gone||c.x<0&&(t<.15||t>.25):!towers[c.i].on))continue;
    q.setFromAxisAngle(up,c.a+Math.sin(clock*.5+c.a*3)*.5);m.compose(pos.set(c.x,c.i<0?.06:towers[c.i].y,c.z),q,one.setScalar(1.03));mesh.setMatrixAt(n++,m)}
    mesh.count=n;mesh.visible=n>0;mesh.instanceMatrix.needsUpdate=true});
  }
 };
}
