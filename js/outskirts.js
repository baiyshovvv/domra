// The city beyond the OSM context (js/surroundings.js covers 700 m): gently uneven ground that rises toward the
// Ala-Too foothills (Bishkek slopes up to the south, ~1.5 %), low private houses, microdistrict blocks and
// tree masses out to the haze. Generated, not mapped: it only has to read as Bishkek at 0.7–2 km in the fog.
// North is +Z, south −Z (js/sun.js).
import * as THREE from 'three';
import {mergeVertices,mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {facadeMaterial,cityNight} from './city-buildings.js';
import {groundDetail} from './detail-noise.js';
import {season,snowOn} from './season.js';
import {groundTint} from './district.js';

function hash2(x,y,seed){const h=Math.sin(x*127.1+y*311.7+seed*74.7)*43758.5453;return h-Math.floor(h)}
function noise2(x,y,seed){
 const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);
 const a=hash2(ix,iy,seed),b=hash2(ix+1,iy,seed),c=hash2(ix,iy+1,seed),d=hash2(ix+1,iy+1,seed);
 return a+(b-a)*ux+(c-a)*uy+(a-b-c+d)*ux*uy;
}
function fbm2(x,y,seed){let v=0,a=.5,f=1,n=0;for(let o=0;o<4;o++){v+=a*noise2(x*f,y*f,seed+o*7);n+=a;f*=2;a*=.5}return v/n}
const R0=700,R1=1950;   // R0: RADIUS in tools/surroundings/build.py
const ramp=r=>THREE.MathUtils.smoothstep(r,R0,R0+170);
// Ground height (m). Always ≥ 0 so the flat site ground never shows through; 0 at the OSM edge.
export function outskirtsHeight(x,z){
 const r=Math.hypot(x,z);if(r<=R0)return 0;
 const broad=fbm2(x/950,z/950,3)*16,local=fbm2(x/240,z/240,9)*5,south=Math.max(0,-z)*.016;
 return ramp(r)*(broad+local+south);
}

export function createOutskirts(parent,groundMaterial){
 const group=new THREE.Group();group.name='outskirts';parent.add(group);
 // ── Ground from the site out to the hills: one polar grid (it replaces the flat site ground, js/landscape.js keeps only
 // the far plane beyond R1), so the OSM district and the outskirts share one surface with no seam at 700 m.
 // Within the district the colour mixes lawns, dusty yards and bare beige ground as in Bishkek, not one even green.
 const seg=288,rows=96,pos=[],col=[],uv=[],idx=[];
 for(let i=0;i<=seg;i++){const a=i/seg*Math.PI*2;
  for(let j=0;j<=rows;j++){const r=R1*Math.pow(j/rows,1.8),x=Math.cos(a)*r,z=Math.sin(a)*r;
   pos.push(x,outskirtsHeight(x,z)-.05,z);uv.push(x,-z);   // y −0.05: the old site ground level, under roads and paving
   // Multiplies the site ground colour (time of day): lawns, dry patches, built-up grey-beige.
   const f=fbm2(x/180,z/180,21),dry=fbm2(x/420,z/420,23),yard=fbm2(x/55,z/55,25),city=THREE.MathUtils.smoothstep(r,75,140);
   const g=.86+.22*f,tint=Math.max(THREE.MathUtils.smoothstep(dry,.5,.7),city*THREE.MathUtils.smoothstep(yard,.42,.62)*.9);
   const zone=r<R0+40?groundTint(x,z):[1,1,1];
   const m=[g*(1+.14*tint),g*(1+.03*tint),g*(1-.2*tint)].map((v,c)=>1+(v*zone[c]-1)*city);   // the site lawn (r < 75 m) stays as it was
   const far=THREE.MathUtils.smoothstep(r,330,700);   // the ground under the far trees is darker: single crowns on a bright field looked like beads
   col.push(...m.map((v,c)=>v*(1-.06*city)*(1-far*[.42,.3,.38][c])));
  }}
 for(let i=0;i<seg;i++)for(let j=0;j<rows;j++){const a=i*(rows+1)+j,b=a+rows+1;idx.push(a,b,a+1,b,b+1,a+1)}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 geo.setIndex(idx);geo.computeVertexNormals();
 // Same material as the site lawn (grass texture, colour shared, so time of day recolours it), plus the colour field.
 const groundMat=snowOn(groundDetail(new THREE.MeshStandardMaterial({map:groundMaterial.map,roughness:.98,vertexColors:true})),{dry:.6});groundMat.color=groundMaterial.color;
 const ground=new THREE.Mesh(geo,groundMat);ground.receiveShadow=true;ground.renderOrder=.3;group.add(ground);   // after the houses that cover it

 let s=9157;const rand=()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296};
 const dummy=new THREE.Object3D(),tmp=new THREE.Color();
 // Houses and blocks: unit boxes, roof faces darker via vertex colour (instance colour = walls).
 // The city lies all around, the camera sees a part of it: every kind of object is split into 8 sectors by direction, and
 // three.js skips the sectors out of view. The order inside a sector stays random (setDensity).
 function sectors(list,geometry,material,place,done){
  const parts=Array.from({length:8},()=>[]);
  list.forEach((item,i)=>parts[Math.min(7,Math.floor((Math.atan2(item[1],item[0])/Math.PI+1)*4))].push([item,i]));
  for(const part of parts){
   if(!part.length)continue;
   const mesh=new THREE.InstancedMesh(geometry,material,part.length);
   part.forEach(([item,i],k)=>{place(item,i);dummy.updateMatrix();mesh.setMatrixAt(k,dummy.matrix);mesh.setColorAt(k,tmp)});
   mesh.computeBoundingSphere();mesh.castShadow=mesh.receiveShadow=false;group.add(mesh);done?.(mesh);
  }
 }
 const box=new THREE.BoxGeometry(1,1,1).translate(0,.5,0);
 {const n=box.getAttribute('normal'),c=[];for(let i=0;i<n.count;i++){const top=n.getY(i)>.5;c.push(top?.62:1,top?.6:1,top?.58:1)}box.setAttribute('color',new THREE.Float32BufferAttribute(c,3))}
 const built=[];
 // Microdistricts: clusters of 5- and 9-storey slabs and a few new towers.
 for(let k=0;k<58;k++){
  const a=rand()*Math.PI*2,r=R0+100+rand()*950,cx=Math.cos(a)*r,cz=Math.sin(a)*r,turn=rand()*Math.PI,slabs=4+Math.floor(rand()*7);
  for(let m=0;m<slabs;m++){
   const tall=rand(),h=tall<.55?15:tall<.9?27:32+rand()*20,len=tall>.9?18+rand()*10:40+rand()*45,w=tall>.9?18+rand()*8:12;
   const ox=(rand()-.5)*180,oz=(rand()-.5)*180,yaw=turn+(rand()<.5?0:Math.PI/2);
   built.push([cx+ox*Math.cos(turn)-oz*Math.sin(turn),cz+ox*Math.sin(turn)+oz*Math.cos(turn),len,h,w,yaw,tall>.9?2:1]);
  }
 }
 // Private sector: low houses on a loose street grid, thinning with distance.
 const lots=new Set();
 for(let k=0;k<7600;k++){
  const a=rand()*Math.PI*2,r=R0+30+Math.pow(rand(),.8)*1030,row=Math.round(Math.sin(a)*r/27),lot=Math.round(Math.cos(a)*r/16),x=lot*16+(rand()-.5)*3,z=row*27+(rand()-.5)*3,key=row*1000+lot;
  if(lots.has(key)||fbm2(x/300,z/300,31)<.36)continue;lots.add(key);   // rows along the streets, one house on a plot   // gaps: parks, fields, wide streets
  const yaw=(rand()<.3?Math.PI/2:0)+(rand()-.5)*.1;
  built.push([x,z,8+rand()*7,3.6+rand()*3,7+rand()*5,yaw,0]);
 }
 const WALL=[[0xc9c1b2,0xbdb6aa,0xd2c8b6,0xb7b2a8],[0xd8d2c6,0xc8c4bb,0xbfb5a5,0xd5cfc2],[0xe2ddd3,0xd9cdb8,0xcfc8bc]];
 const keep=built.filter(([x,z,len,h,w])=>Math.hypot(x,z)>R0+Math.max(len,w)/2+8);
 sectors(keep,box,facadeMaterial(),([x,z,len,h,w,yaw,type])=>{   // same windows and plinth as the OSM district
  const y=outskirtsHeight(x,z)-.6;
  dummy.position.set(x,y,z);dummy.rotation.set(0,yaw,0);dummy.scale.set(len,h+.6,w);
  const p=WALL[type];tmp.setHex(p[Math.floor(rand()*p.length)]);
 });
 // Pitched roofs of the private houses: tin and slate in the colours seen from above in Bishkek.
 const low=keep.filter(b=>b[6]===0),gable=new THREE.BufferGeometry();
 {const A=[-.55,0,-.58],B=[.55,0,-.58],C=[.55,0,.58],D=[-.55,0,.58],E=[-.42,1,0],F=[.42,1,0],p=[];
  for(const t of [[D,C,F],[D,F,E],[B,A,E],[B,E,F],[A,D,E],[C,B,F]])for(const v of t)p.push(...v);
  gable.setAttribute('position',new THREE.Float32BufferAttribute(p,3));gable.computeVertexNormals()}
 const ROOF=[0x6c4c41,0x78574a,0x5a615d,0x62676a,0x74695c,0x4c565e,0x8a8d8c,0x5b4c45];
 sectors(low,gable,snowOn(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.7,metalness:.1}),{cover:.65}),([x,z,len,h,w,yaw],i)=>{
  dummy.position.set(x,outskirtsHeight(x,z)+h-.05,z);dummy.rotation.set(0,yaw,0);dummy.scale.set(len,1.6+(i%5)*.25,w);
  tmp.setHex(ROOF[(i*7)%ROOF.length]);
 });
 // Tree masses: Bishkek is a very green city — street rows and yard trees between the houses.
 // One crown = a lumpy rounded mass on a short trunk; lobes and the darker underside come from vertex colours.
 // Near ones: three lumps of different size on a trunk, so the outline is not a ball.
 const makeTree=()=>{
  const parts=[[0,.12,0,.8],[.42,-.28,.2,.6],[-.38,-.22,-.28,.64]].map(([x,y,z,k],i)=>makeCrown(1).rotateY(i*2.1).scale(k,k,k).translate(x,y,z));
  const trunk=new THREE.CylinderGeometry(.07,.11,1.2,4,1,true).deleteAttribute('uv').translate(0,-1.1,0);
  trunk.setAttribute('color',new THREE.Float32BufferAttribute(Array.from({length:trunk.attributes.position.count},()=>[.62,.42,.42]).flat(),3));
  return mergeGeometries([...parts,trunk]);
 };
 const makeCrown=detail=>{
  const crown=mergeVertices(new THREE.IcosahedronGeometry(1,detail).deleteAttribute('normal').deleteAttribute('uv'));
  const p=crown.getAttribute('position'),c=[];
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),lump=noise2(x*2.3+z*1.1+9,y*2.3+z*1.7+4,51),fine=noise2(x*6+z*3+20,y*6-z*4+30,52);
   const k=.55+.62*lump+.30*fine;p.setXYZ(i,x*k,y*k*(y<0?.8:1),z*k);
   const v=(.42+.40*THREE.MathUtils.smoothstep(y,-.9,.7))*(.62+.55*lump+.3*fine);c.push(v,v,v);
  }
  crown.setAttribute('color',new THREE.Float32BufferAttribute(c,3));crown.computeVertexNormals();return crown};
 const trees=[];
 for(let k=0;k<6200;k++){
  const a=rand()*Math.PI*2,r=R0+10+Math.pow(rand(),.85)*1180,x=Math.cos(a)*r,z=(Math.round(Math.sin(a)*r/27-.5)+.5)*27;   // between the rows of houses
  if(fbm2(x/260,z/260,41)<.3||Math.hypot(x,z)<R0+8)continue;
  // Small groups along a direction, like street rows and yard trees.
  const dir=rand()<.75?0:Math.PI/2,n=1+Math.floor(rand()*5);
  for(let q=0;q<n;q++)trees.push([x+Math.cos(dir)*q*6.5+(rand()-.5)*3,z+Math.sin(dir)*q*6.5+(rand()-.5)*3,2.6+rand()*2.8]);
 }
 const leafMat=new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true,alphaToCoverage:true,blending:THREE.NoBlending});   // as softCutout in js/season.js
 // Leaves let light through: the shaded side of a crown is dark green, never black.
 leafMat.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=mix(3.4,1.1,cityNight);')
   // Clumps of leaves: light and dark spots, so a crown is not one smooth ball
   .replace('#include <color_fragment>',`#include <color_fragment>
 float lp=length(fwidth(vLeaf)),l1=lN(vLeaf*1.5),l2=lN(vLeaf*4.3);
 diffuseColor.rgb*=.78+.62*l1+.42*(l2-.35)*(1.-smoothstep(.12,.5,lp));
 // Seasons (js/season.js): yellow and rust crowns, then a grey-brown haze of bare branches with gaps
 float cl=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)),ch=lH(floor(vTreeAt));
 diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(2.3,1.45,.25),vec3(2.1,.75,.2),ch*ch)*cl,uAutumn*uLeaf*(.7+.3*ch));
 diffuseColor.rgb=mix(vec3(1.12,1.,.9)*cl*1.2,diffuseColor.rgb,uLeaf);
 float gap=lN(vLeaf*3.1)*.6+lN(vLeaf*8.7)*.4,cut=.47*(1.-uLeaf);
 #ifdef SHADOWMAP_TYPE_BASIC
 if(gap<cut)discard;
 #else
 // Bare crowns: a soft haze, thinner at the edge and ever more even with the distance. Hard holes glittered as white dots.
 if(cut>.001){float w=.07+lp*.9,hole=mix(smoothstep(cut-w,cut+w,gap),.62,smoothstep(.15,.8,lp));
  diffuseColor.a=mix(1.,hole*smoothstep(.0,.62,abs(dot(normalize(vNormal),normalize(vViewPosition)))),min(1.,cut*4.));if(diffuseColor.a<.06)discard;}
 else if(lp<.6){diffuseColor.a=smoothstep(-.1,.1,abs(dot(normalize(vNormal),normalize(vViewPosition)))-.55*gap*(1.-lp/.6));if(diffuseColor.a<.06)discard;}   // leafy edge
 #endif`);
  sh.uniforms.cityNight=cityNight;sh.uniforms.uLeaf=season.leaf;sh.uniforms.uAutumn=season.autumn;sh.fragmentShader=`varying vec3 vLeaf;varying vec3 vTreeAt;uniform float cityNight,uLeaf,uAutumn;
float lH(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float lN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(lH(i),lH(i+vec3(1,0,0)),f.x),mix(lH(i+vec3(0,1,0)),lH(i+vec3(1,1,0)),f.x),f.y),mix(mix(lH(i+vec3(0,0,1)),lH(i+vec3(1,0,1)),f.x),mix(lH(i+vec3(0,1,1)),lH(i+vec3(1,1,1)),f.x),f.y),f.z);}
`+sh.fragmentShader;
  sh.vertexShader='varying vec3 vLeaf;varying vec3 vTreeAt;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vLeaf=(instanceMatrix*vec4(transformed,1.)).xyz;vTreeAt=instanceMatrix[3].xyz+.5;')};
 const levels=[];
 // detail 2: rounder crowns, up to 480 m from the complex; 1: plain ones up to 600 m; 0: the simplest beyond (owner, 2027-01-01).
 function addCrowns(list,detail,district=false){
  sectors(list,detail===2?makeTree():makeCrown(detail),leafMat,([x,z,rad])=>{
   const tall=rand()<.16,w=district?(tall?.5:.78+rand()*.5):1;   // some poplars
   dummy.position.set(x,outskirtsHeight(x,z)+rad*(district&&tall?1.75:1.35),z);dummy.rotation.set(0,rand()*6.28,0);dummy.scale.set(rad*w,rad*(district&&tall?1.65:1.02+rand()*.4),rad*w);
   tmp.setHSL(.19+rand()*.1,.2+rand()*.13,.27+rand()*.12);
  },mesh=>{mesh.castShadow=district;levels.push(mesh)});
 }
 addCrowns(trees,0);
 // Phones draw only part of the far trees (they are placed in random order, so the city only thins out).
 return {group,
  // Trees of the OSM district beyond 360 m (js/surroundings.js), shuffled so that thinning is even.
  addDistrictTrees(list){const l=list.map(t=>[t.x,t.z,t.height*.36]);for(let i=l.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[l[i],l[j]]=[l[j],l[i]]}
   const ring=(a,b)=>l.filter(([x,z])=>{const d=Math.hypot(x,z);return d>=a&&d<b});addCrowns(ring(0,480),2,true);addCrowns(ring(480,600),1,true);addCrowns(ring(600,9e3),0,true)},
  setDensity(k){for(const m of levels)m.count=Math.floor(m.instanceMatrix.count*k)},stats:{houses:keep.length,trees:trees.length}};
}
