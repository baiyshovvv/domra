// Courtyard features from the renders (docs/LANDSCAPE.md, steps L4–L6):
// L4 multi-jet fountain in a stone basin (render-15, 16), L5 the curved timber pergola on black
// Y-columns with a wavy slatted bench (render-07), litter bins by the benches,
// L6 park lamps with flat heads (render-14, 15) and baked light pools for the evening.
// The general plan shows none of these, so their places are assumed: the fountain sits in the central
// bed of ГП-5, the pergola on the bed south of it; lamp spots come from courtyard.js (docs/LANDSCAPE.md §8).
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const time={value:0};

// Unlit water material: scrolling streaks along the jet, brighter and bluer at night.
function waterJetMaterial(opacity,speed){
 return new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,side:THREE.DoubleSide,
  uniforms:{uTime:time,uNight:{value:0},uOpacity:{value:opacity},uSpeed:{value:speed},
   uDay:{value:new THREE.Color('#e3edf1')},uGlow:{value:new THREE.Color('#cdf2ff')}},
  vertexShader:`varying vec2 vUv;
void main(){vUv=uv;vec4 p=vec4(position,1.);
#ifdef USE_INSTANCING
p=instanceMatrix*p;
#endif
gl_Position=projectionMatrix*modelViewMatrix*p;}`,
  fragmentShader:`uniform float uTime,uNight,uOpacity,uSpeed;uniform vec3 uDay,uGlow;varying vec2 vUv;
void main(){
 float streak=.55+.45*sin(vUv.x*42.-uTime*uSpeed+vUv.y*18.85);
 float fade=smoothstep(0.,.06,vUv.x)*(1.-.55*smoothstep(.75,1.,vUv.x));
 vec3 c=mix(uDay,uGlow*1.6,uNight);
 gl_FragColor=vec4(c,uOpacity*streak*fade*(1.+.4*uNight));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
 });
}

// Foam where the jets land: an animated noisy ring.
function foamMaterial(){
 return new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{uTime:time,uNight:{value:0}},
  vertexShader:`varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float uTime,uNight;varying vec2 vP;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){
 float a=atan(vP.y,vP.x),r=length(vP);
 float n=h(vec2(floor(a*40.+uTime*3.),floor(r*9.-uTime*2.)));
 float band=smoothstep(.0,.25,fract(r*1.3))*(1.-smoothstep(.6,1.,fract(r*1.3)));
 vec3 c=mix(vec3(.93,.96,.97),vec3(.75,.95,1.)*1.5,uNight);
 gl_FragColor=vec4(c,(.35+.45*n)*band);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
 });
}

function glowTexture(){
 const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
 const r=g.createRadialGradient(64,64,0,64,64,64);
 r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.55)');r.addColorStop(1,'rgba(255,255,255,0)');
 g.fillStyle=r;g.fillRect(0,0,128,128);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}

// 512x512 concentric water ripple bump texture for the fountain basin.
function waterRippleTexture(){
 const S=512,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');
 g.fillStyle='#808080';g.fillRect(0,0,S,S);
 for(let r=12;r<S/2;r+=11){
  const a=.18+.18*Math.sin(r*.24);
  g.strokeStyle=`rgba(230,242,248,${a})`;g.lineWidth=3.5;
  g.beginPath();g.arc(S/2,S/2,r,0,Math.PI*2);g.stroke();
  g.strokeStyle=`rgba(42,56,66,${a*.75})`;g.lineWidth=2;
  g.beginPath();g.arc(S/2,S/2,r+4,0,Math.PI*2);g.stroke();
 }
 const tex=new THREE.CanvasTexture(c);tex.anisotropy=4;return tex;
}

// One block of the basin's stone, with its joint; and the mosaic seen through the water.
function basinTexture(){
 const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');let s=77;const r=()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296};
 g.fillStyle='#dcd5c9';g.fillRect(0,0,128,128);
 for(let i=0;i<1500;i++){g.fillStyle=r()<.5?'rgba(120,110,98,.20)':'rgba(255,252,245,.25)';g.fillRect(r()*128,r()*128,1+r()*2,1+r()*2)}
 g.fillStyle='rgba(74,66,56,.75)';g.fillRect(0,0,2,128);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(24,1);t.anisotropy=4;return t;
}
function mosaicTexture(){
 const S=512,N=48,k=S/N,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');let s=411;const r=()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296};
 g.fillStyle='#3f7f86';g.fillRect(0,0,S,S);
 for(let i=0;i<N;i++)for(let j=0;j<N;j++){
  const d=Math.hypot(i+.5-N/2,j+.5-N/2)/(N/2),t=r()*26-13,deep=1-.34*Math.min(1,d*d);   // the shade of the rim
  g.fillStyle=`rgb(${(44+t)*deep|0},${(126+t)*deep|0},${(136+t)*deep|0})`;g.fillRect(i*k+.8,j*k+.8,k-1.4,k-1.4);
 }
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}

export function createCourtyardFeatures(group,{cx,cz,benchR,darkMetal,bollards,lamps}){
 const dummy=new THREE.Object3D();
 const add=(mesh,shadow=true,parent=group)=>{mesh.castShadow=shadow;mesh.receiveShadow=true;parent.add(mesh);return mesh};
 const polar=(r,a,y=0)=>new THREE.Vector3(cx+Math.cos(a)*r,y,cz+Math.sin(a)*r);
 const stone=new THREE.MeshStandardMaterial({color:0xe9e2d6,roughness:.7});
 const black=new THREE.MeshStandardMaterial({color:0x1d2124,metalness:.55,roughness:.45});

 // ── L4 Fountain: stone basin with a seat-height rim, a central drum, a crown of jets,
 //    an outer ring of arcs and foam where they land. Modelled at 1.43:1 in a local group, then scaled
//    to a 5 m basin with a 0.7 m rim, the size measured against people and benches in render-15.
 const fountain=new THREE.Group();fountain.position.set(cx,0,cz);fountain.scale.set(.7,.95,.7);group.add(fountain);
 const addF=(mesh,shadow=true)=>add(mesh,shadow,fountain);
 const rippleTex=waterRippleTexture();
 const water=new THREE.MeshStandardMaterial({map:mosaicTexture(),bumpMap:rippleTex,bumpScale:.035,roughness:.07,metalness:.14,envMapIntensity:1.75,transparent:true,opacity:.92,emissive:0x6bc2d6,emissiveIntensity:0});
 const rim=new THREE.Mesh(mergeGeometries([   // straight walls of cut blocks under a flat coping (render-15)
  new THREE.CylinderGeometry(3.42,3.42,.62,96,1,true).translate(0,.31,0),
  new THREE.CylinderGeometry(3.52,3.52,.13,96,1,true).translate(0,.685,0),
  (g=>{const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,(i%97)/96,p.getY(i)>0?.5:.4);return g.rotateX(-Math.PI/2).translate(0,.75,0)})(new THREE.RingGeometry(3.02,3.52,96,1)),
  (g=>{g.scale(-1,1,1);const q=g.attributes.normal;for(let i=0;i<q.count;i++)q.setXYZ(i,-q.getX(i),-q.getY(i),-q.getZ(i));return g.translate(0,.55,0)})(new THREE.CylinderGeometry(3.02,3.02,.4,96,1,true))
 ]),new THREE.MeshStandardMaterial({map:basinTexture(),roughness:.78}));addF(rim);
 const pool=new THREE.Mesh(new THREE.CircleGeometry(3.1,72),water);pool.rotation.x=-Math.PI/2;pool.position.set(0,.38,0);addF(pool,false);
 const drum=new THREE.Mesh(new THREE.CylinderGeometry(.75,.85,.42,40),stone);drum.position.set(0,.5,0);addF(drum);
 const drumWater=new THREE.Mesh(new THREE.CircleGeometry(.66,32),water);drumWater.rotation.x=-Math.PI/2;drumWater.position.set(0,.72,0);addF(drumWater,false);
 // Warm evening basin glow ring (emissive/additive, 0 extra PointLights).
 const basinGlowMat=new THREE.MeshBasicMaterial({map:glowTexture(),color:0xffcf87,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false});
 const basinGlow=new THREE.Mesh(new THREE.PlaneGeometry(6.1,6.1),basinGlowMat);basinGlow.rotation.x=-Math.PI/2;basinGlow.position.set(0,.405,0);addF(basinGlow,false);

 const jetMat=waterJetMaterial(.62,7),arcMat=waterJetMaterial(.5,6);
 const crownCurve=new THREE.QuadraticBezierCurve3(new THREE.Vector3(.42,.72,0),new THREE.Vector3(.95,3.3,0),new THREE.Vector3(1.75,.4,0));
 const crown=new THREE.InstancedMesh(new THREE.TubeGeometry(crownCurve,20,.045,6,false),jetMat,18);
 for(let i=0;i<18;i++){dummy.position.set(0,0,0);dummy.rotation.set(0,i/18*Math.PI*2,0);dummy.scale.set(1,.9+(i%2)*.15,1);dummy.updateMatrix();crown.setMatrixAt(i,dummy.matrix)}
 addF(crown,false);
 const centre=new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(new THREE.Vector3(0,.72,0),new THREE.Vector3(0,3.7,0)),4,.07,8,false),jetMat);addF(centre,false);
 const arcCurve=new THREE.QuadraticBezierCurve3(new THREE.Vector3(3.05,.5,0),new THREE.Vector3(2.4,2.1,0),new THREE.Vector3(1.9,.4,0));
 const arcs=new THREE.InstancedMesh(new THREE.TubeGeometry(arcCurve,16,.035,6,false),arcMat,16);
 for(let i=0;i<16;i++){dummy.position.set(0,0,0);dummy.rotation.set(0,(i+.5)/16*Math.PI*2,0);dummy.scale.set(1,1,1);dummy.updateMatrix();arcs.setMatrixAt(i,dummy.matrix)}
 addF(arcs,false);
 const foamMat=foamMaterial();
 const foam=new THREE.Mesh(new THREE.RingGeometry(1.35,2.25,72,3),foamMat);foam.rotation.x=-Math.PI/2;foam.position.set(0,.4,0);addF(foam,false);

 // ── L5 Curved pergola facing the fountain: timber slats on a black steel frame, Y-columns,
 //    LED strip under the inner beam, and a wavy slatted bench beneath it.
 // South of the fountain on the bed by the south-west tower, so it frames the plaza instead of hiding it
 // from the courtyard side (render-07: backed by planting, facing the open paving).
 const PA=-Math.PI/2,R=7,a0=PA-.4,a1=PA+.4,TOP=3.05,HALF=1.25;
 const timber=new THREE.MeshStandardMaterial({color:0xa9744a,roughness:.7});
 const slatCount=20;
 const slats=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),timber,slatCount);
 for(let i=0;i<slatCount;i++){
  const a=a0+(i+.5)/slatCount*(a1-a0),p=polar(R,a,TOP);
  dummy.position.copy(p);dummy.rotation.set(0,-a+.42,0);dummy.scale.set(2*HALF+.5,.13,.2);dummy.updateMatrix();slats.setMatrixAt(i,dummy.matrix);
 }
 add(slats);
 const beamPts=r=>{const pts=[];for(let i=0;i<=24;i++)pts.push(polar(r,a0-.03+i/24*(a1-a0+.06),TOP+.12));return new THREE.CatmullRomCurve3(pts)};
 add(new THREE.Mesh(new THREE.TubeGeometry(beamPts(R+HALF),48,.12,6,false),black));
 add(new THREE.Mesh(new THREE.TubeGeometry(beamPts(R-HALF),48,.08,6,false),black));
 const ledMat=new THREE.MeshStandardMaterial({color:0xfff3df,emissive:0xffd9a0,emissiveIntensity:0});
 const ledPts=[];for(let i=0;i<=24;i++)ledPts.push(polar(R-HALF+.12,a0+i/24*(a1-a0),TOP-.02));
 add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ledPts),48,.03,4,false),ledMat),false);
 // Y-columns: a trunk splitting into two arms that hold the inner and outer beams.
 const col=new THREE.InstancedMesh(new THREE.CylinderGeometry(.075,.085,1,8),black,9);
 const up=new THREE.Vector3(0,1,0);let ci=0;
 const strut=(s,e)=>{dummy.position.copy(s).add(e).multiplyScalar(.5);dummy.quaternion.setFromUnitVectors(up,e.clone().sub(s).normalize());dummy.scale.set(1,s.distanceTo(e),1);dummy.updateMatrix();col.setMatrixAt(ci++,dummy.matrix)};
 for(const a of [a0+.07,(a0+a1)/2,a1-.07]){
  const fork=polar(R,a,2.05);strut(polar(R,a,0),fork);strut(fork,polar(R-HALF+.05,a,TOP+.1));strut(fork,polar(R+HALF-.05,a,TOP+.1));
 }
 add(col);
 // Wavy bench: vertical birch boards along the arc; the wave rises into a backrest in places.
 const benchWood=new THREE.MeshStandardMaterial({color:0xd8b48b,roughness:.65});
 const boards=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),benchWood,120);
 const rb=R-.55,b0=a0+.04,b1=a1-.04,nb=Math.round(rb*(b1-b0)/.075);
 let bi=0;
 for(let i=0;i<nb&&bi<120;i++){
  const a=b0+i/(nb-1)*(b1-b0),t=i/(nb-1);
  const h=.44+.08*Math.sin(t*Math.PI*6)+Math.max(0,Math.sin(t*Math.PI*2.2-.6))*.32;
  dummy.position.copy(polar(rb,a,h/2));dummy.rotation.set(0,-a,0);dummy.scale.set(.6,h,.045);dummy.updateMatrix();boards.setMatrixAt(bi++,dummy.matrix);
 }
 boards.count=bi;add(boards);

 // Litter bins next to the fountain benches (render-15).
 const bins=new THREE.InstancedMesh(new THREE.CylinderGeometry(.22,.2,.78,14),darkMetal,4);
 for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2+.33;dummy.position.copy(polar(benchR,a,.39));dummy.rotation.set(0,0,0);dummy.scale.set(1,1,1);dummy.updateMatrix();bins.setMatrixAt(i,dummy.matrix)}
 add(bins);

 // ── L6 Park lamps with flat heads, glowing lenses and baked light pools on the paving.
 const lampSpots=lamps.map(([x,z])=>new THREE.Vector3(x,0,z));
 const n=lampSpots.length;
 const poles=new THREE.InstancedMesh(new THREE.CylinderGeometry(.055,.075,4.2,10),black,n);
 const heads=new THREE.InstancedMesh(new THREE.BoxGeometry(.62,.09,.28),black,n);
 const lensMat=new THREE.MeshStandardMaterial({color:0xfff6e6,emissive:0xffd49a,emissiveIntensity:0});
 const lenses=new THREE.InstancedMesh(new THREE.PlaneGeometry(.5,.2),lensMat,n);
 lampSpots.forEach((p,i)=>{
  const yaw=Math.atan2(p.x-cx,p.z-cz);
  dummy.rotation.set(0,yaw,0);dummy.scale.set(1,1,1);dummy.position.set(p.x,2.1,p.z);dummy.updateMatrix();poles.setMatrixAt(i,dummy.matrix);
  const off=new THREE.Vector3(.22,0,0).applyEuler(dummy.rotation);
  dummy.position.set(p.x+off.x,4.24,p.z+off.z);dummy.updateMatrix();heads.setMatrixAt(i,dummy.matrix);
  dummy.position.y=4.19;dummy.rotation.set(Math.PI/2,0,-yaw);dummy.updateMatrix();lenses.setMatrixAt(i,dummy.matrix);
 });
 add(poles);add(heads);add(lenses,false);

 const poolMat=new THREE.MeshBasicMaterial({map:glowTexture(),color:0xffc77a,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8});
 const spots=[...lampSpots.map(p=>[p.x,p.z,5.2]),...bollards.map(([x,z])=>[x,z,1.8]),[...polar(R-.4,PA).toArray().filter((_,i)=>i!==1),4.5]];
 const pools=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),poolMat,spots.length);
 spots.forEach(([x,z,s],i)=>{dummy.position.set(x,.075,z);dummy.rotation.set(-Math.PI/2,0,0);dummy.scale.set(s,s,1);dummy.updateMatrix();pools.setMatrixAt(i,dummy.matrix)});
 add(pools,false);pools.renderOrder=2;

 // Two real lights only: the fountain glow and the warm pergola light.
 const fountainLight=new THREE.PointLight(0x9fdcff,0,11,1.6);fountainLight.position.set(cx,1.2,cz);group.add(fountainLight);
 const pergolaLight=new THREE.PointLight(0xffc98a,0,8,1.8);pergolaLight.position.copy(polar(R-.6,PA,2.6));group.add(pergolaLight);

 function setNight(s){
  water.emissiveIntensity=.42*s;basinGlowMat.opacity=.55*s;jetMat.uniforms.uNight.value=arcMat.uniforms.uNight.value=foamMat.uniforms.uNight.value=s;
  ledMat.emissiveIntensity=3*s;lensMat.emissiveIntensity=.1+3.4*s;poolMat.opacity=.5*s;
  fountainLight.intensity=9*s;pergolaLight.intensity=7*s;
 }
 function update(seconds){time.value=seconds%1000;pool.rotation.z=seconds*.08;drumWater.rotation.z=-seconds*.12;pool.updateMatrixWorld();drumWater.updateMatrixWorld()}
 return {setNight,update,jet:centre};
}
