import * as THREE from 'three';

let foliageTexture;

function randomFactory(seed){
 return ()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
}

function getFoliageTexture(){
 if(foliageTexture)return foliageTexture;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
 const ctx=canvas.getContext('2d'),rand=randomFactory(87123);
 ctx.clearRect(0,0,512,512);
 // Separate leaves retain sky holes even after the alpha test; the centre stays opaque for bark UVs.
 for(let i=0;i<84;i++){
  const angle=rand()*Math.PI*2,radius=Math.sqrt(rand())*215;
  const x=256+Math.cos(angle)*radius,y=256+Math.sin(angle)*radius;
  const length=28+rand()*19,width=12+rand()*9,rotation=rand()*Math.PI*2;
  ctx.save();ctx.translate(x,y);ctx.rotate(rotation);
  const tone=207+Math.floor(rand()*48);ctx.fillStyle=`rgb(${tone-12},${tone},${tone-20})`;
  ctx.beginPath();ctx.moveTo(0,-length/2);
  ctx.quadraticCurveTo(width,-length/3,width,0);ctx.quadraticCurveTo(width,length/3,0,length/2);
  ctx.quadraticCurveTo(-width,length/3,-width,0);ctx.quadraticCurveTo(-width,-length/3,0,-length/2);
  ctx.fill();ctx.restore();
 }
 ctx.fillStyle='#f0f4e9';ctx.beginPath();ctx.ellipse(256,256,11,13,0,0,Math.PI*2);ctx.fill();
 foliageTexture=new THREE.CanvasTexture(canvas);
 foliageTexture.colorSpace=THREE.SRGBColorSpace;
 foliageTexture.generateMipmaps=true;
 foliageTexture.minFilter=THREE.LinearMipmapLinearFilter;
 foliageTexture.magFilter=THREE.LinearFilter;
 return foliageTexture;
}

function addGeometry(target,geometry,matrix,color,solid=false,crownCenter=null){
 const source=geometry.index?geometry.toNonIndexed():geometry;
 const position=source.getAttribute('position'),normal=source.getAttribute('normal'),uv=source.getAttribute('uv');
 const normalMatrix=new THREE.Matrix3().getNormalMatrix(matrix);
 const p=new THREE.Vector3(),n=new THREE.Vector3();
 for(let i=0;i<position.count;i++){
  p.fromBufferAttribute(position,i).applyMatrix4(matrix);target.positions.push(p.x,p.y,p.z);
  if(crownCenter){n.copy(p).sub(crownCenter).setY((p.y-crownCenter.y)*.7).normalize();}
  else n.fromBufferAttribute(normal,i).applyNormalMatrix(normalMatrix);
  target.normals.push(n.x,n.y,n.z);
  if(solid)target.uvs.push(.5,.5);else target.uvs.push(uv.getX(i),uv.getY(i));
  target.colors.push(color.r,color.g,color.b);
 }
 if(source!==geometry)source.dispose();
}

function treeGeometry(kind){
 const rand=randomFactory({deciduous:1207,blossom:2819,conifer:3907}[kind]||1207);
 const data={positions:[],normals:[],uvs:[],colors:[]};
 const barkColors=[new THREE.Color(0x5b4939),new THREE.Color(0x685543)];
 const leafColors=kind==='blossom'
  ?[0xcfaea9,0xe3c7be,0xb9908b,0x789071]
  :kind==='conifer'?[0x294c3b,0x365d47,0x456b50,0x244333]
  :[0x647a4f,0x75875a,0x8a9665,0x58704a,0x939c6e];
 const trunk=new THREE.CylinderGeometry(.025,.055,.55,7,1,false);
 addGeometry(data,trunk,new THREE.Matrix4().makeTranslation(0,.275,0),barkColors[0],true);trunk.dispose();
 const branchEnds=[];
 const branchCount=kind==='conifer'?5:4;
 for(let i=0;i<branchCount;i++){
  const angle=i/branchCount*Math.PI*2+rand()*.65;
  const startY=kind==='conifer'?.35+i*.07:.43+i*.045;
  const length=(kind==='conifer'?.18:.21)*(1-rand()*.18);
  const end=new THREE.Vector3(Math.cos(angle)*length,startY+.16+rand()*.07,Math.sin(angle)*length);
  branchEnds.push(end);
  const direction=end.clone().sub(new THREE.Vector3(0,startY,0));
  const branch=new THREE.CylinderGeometry(.009,.022,direction.length(),5,1,false);
  const matrix=new THREE.Matrix4();
  const orientation=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),direction.clone().normalize());
  matrix.compose(new THREE.Vector3(0,startY,0).add(end).multiplyScalar(.5),orientation,new THREE.Vector3(1,1,1));
  addGeometry(data,branch,matrix,barkColors[i%2],true);branch.dispose();
 }
 const card=new THREE.PlaneGeometry(1,1);
 const crownCenter=new THREE.Vector3(0,.69,0);
 const cardCount=120;
 for(let i=0;i<cardCount;i++){
  let center,width,height;
  if(kind==='conifer'){
   const y=.38+rand()*.60,tier=1-(y-.38)/.64;
   const radius=(.04+.18*tier)*Math.sqrt(rand()),angle=rand()*Math.PI*2;
   center=new THREE.Vector3(Math.cos(angle)*radius,y,Math.sin(angle)*radius);
   width=.12+rand()*.07;height=.12+rand()*.07;
  }else{
   const anchor=branchEnds[Math.floor(rand()*branchEnds.length)];
   const angle=rand()*Math.PI*2,radius=Math.sqrt(rand())*.18;
   center=anchor.clone().add(new THREE.Vector3(Math.cos(angle)*radius,(rand()-.45)*.53,Math.sin(angle)*radius));
   center.y=Math.max(.39,Math.min(.99,center.y));width=.12+rand()*.08;height=.12+rand()*.08;
  }
  const matrix=new THREE.Matrix4();
  const rotation=new THREE.Quaternion().setFromEuler(new THREE.Euler((rand()-.5)*2.8,rand()*Math.PI*2,(rand()-.5)*1.5));
  matrix.compose(center,rotation,new THREE.Vector3(width,height,1));
  const depth=center.distanceTo(crownCenter);
  const shade=Math.max(.60,Math.min(1,.51+center.y*.32+depth*.45+(rand()-.5)*.12));
  const color=new THREE.Color(leafColors[Math.floor(rand()*leafColors.length)]).multiplyScalar(shade);
  addGeometry(data,card,matrix,color,false,crownCenter);
 }
 card.dispose();
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(data.positions,3));
 geometry.setAttribute('normal',new THREE.Float32BufferAttribute(data.normals,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(data.uvs,2));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(data.colors,3));
 geometry.computeBoundingSphere();
 return geometry;
}

/** Creates one instanced draw call per tree kind. Heights are expressed in metres. */
export function createTrees(group,list,options={}){
 const texture=getFoliageTexture();
 const material=new THREE.MeshStandardMaterial({
  color:0xffffff,map:texture,alphaTest:.12,transparent:false,side:THREE.DoubleSide,
  vertexColors:true,roughness:.9,metalness:0
 });
 // The leaf cards carry rounded crown normals. DoubleSide flips them on back faces, which left half of every crown black
 // on its sunny side; keep the crown normal for both faces and let a little sunlight through the leaves.
 material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
   .replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=2.7;');
 };
 material.customProgramCacheKey=()=>'domra-leaves-3';
 const byKind={deciduous:[],blossom:[],conifer:[]};
 for(const tree of list)(byKind[tree.kind]||byKind.deciduous).push(tree);
 const meshes=[];let drawCalls=0,triangles=0;
 for(const [kind,trees] of Object.entries(byKind)){
  if(!trees.length)continue;
  const geometry=treeGeometry(kind),mesh=new THREE.InstancedMesh(geometry,material,trees.length);
  const dummy=new THREE.Object3D();
  trees.forEach((tree,index)=>{
   const height=tree.height||8,spread=options.spread??1;
   dummy.position.set(tree.x,tree.y||0,tree.z);dummy.rotation.y=(tree.rotation??index*2.399963);dummy.scale.set(height*spread,height,height*spread);dummy.updateMatrix();mesh.setMatrixAt(index,dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=true;mesh.receiveShadow=false;mesh.frustumCulled=true;
  mesh.userData.treeKind=kind;group.add(mesh);meshes.push(mesh);drawCalls++;
  triangles+=geometry.getAttribute('position').count/3*trees.length;
 }
 return {meshes,drawCalls,triangles,textureCount:1};
}

// Split district-wide instance batches on phones. Each tree keeps its original matrix
// and material; Three culls whole cells for the camera and for each shadow camera.
export function districtTreeCells(meshes){
 const trees=meshes.filter(mesh=>mesh.userData.treeKind);
 const cells=[];
 let active=false;
 return mobile=>{
  if(active===mobile)return;
  active=mobile;
  for(const tree of trees)tree.visible=!mobile;
  if(!mobile){
   for(const cell of cells){cell.removeFromParent();cell.dispose()}
   cells.length=0;return;
  }
  const matrix=new THREE.Matrix4();
  for(const tree of trees){
   const bins=new Map();
   for(let i=0;i<tree.count;i++){
    tree.getMatrixAt(i,matrix);
    const key=Math.floor(matrix.elements[12]/120)+','+Math.floor(matrix.elements[14]/120);
    if(!bins.has(key))bins.set(key,[]);
    bins.get(key).push(i);
   }
   for(const indices of bins.values()){
    const cell=new THREE.InstancedMesh(tree.geometry,tree.material,indices.length);
    indices.forEach((i,j)=>{tree.getMatrixAt(i,matrix);cell.setMatrixAt(j,matrix)});
    cell.castShadow=tree.castShadow;cell.receiveShadow=tree.receiveShadow;
    cell.computeBoundingSphere();tree.parent.add(cell);cells.push(cell);
   }
  }
 };
}
