// Evening outdoors: street lamps along the real streets of the district, their light on the ground and in the hazy air, and
// wet asphalt that mirrors the lit towers. All of it is drawn light (no lamps of three.js), so it costs little; by day it is off.
// The lamp places are an assumption: OSM has none here.
import * as THREE from 'three';
import {detailNoise} from './detail-noise.js';
import {season} from './season.js';

export const evening={value:0};   // 0 by day … 1 at night
const wet={value:0};
// Boxes the wet ground mirrors: the two towers and the podium between them (js/explorer.js TOWERS), as lit walls.
const WALLS='vec3 wetWall(vec3 p,vec3 r,vec3 lo,vec3 hi,inout float best){vec3 a=(lo-p)/r,b=(hi-p)/r,n=min(a,b),f=max(a,b);float t0=max(max(n.x,n.y),n.z),t1=min(min(f.x,f.y),f.z);'+
 'if(t0<0.||t0>t1||t0>best)return vec3(-1.);best=t0;vec3 q=p+r*t0;float s=n.x>n.z?q.z:q.x;return vec3(s,q.y,1.);}';

/** Asphalt that gets wet towards the evening: darker, with puddles. Before its shader is built. */
export function wetGround(material){
 const before=material.onBeforeCompile,key=material.customProgramCacheKey()+'|wet';
 material.customProgramCacheKey=()=>key;
 material.onBeforeCompile=(sh,r)=>{before.call(material,sh,r);
  Object.assign(sh.uniforms,{uWet:wet,wetNoise:{value:detailNoise()}});
  sh.vertexShader='varying vec3 vWet;\n'+sh.vertexShader.replace('#include <project_vertex>','vWet=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
  sh.fragmentShader='varying vec3 vWet;uniform float uWet;uniform sampler2D wetNoise;\n'+WALLS+'\n'+sh.fragmentShader
   .replace('#include <alphamap_fragment>',`float puddle=0.;
 if(uWet>0.){puddle=smoothstep(.49,.56,texture2D(wetNoise,vWet.xz/41.).r*.72+texture2D(wetNoise,vWet.xz/9.7+.3).r*.28);diffuseColor.rgb*=1.-uWet*(.34+.3*puddle);}
 #include <alphamap_fragment>`)
   .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
 roughnessFactor=mix(roughnessFactor,mix(.5,.09,puddle),uWet);`)
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 if(uWet>0.){
  vec3 V=normalize(cameraPosition-vWet);vec2 rip=(texture2D(wetNoise,vWet.xz/2.3).gb-.5)*mix(.5,.05,puddle);
  vec3 R=normalize(vec3(-V.x+rip.x,max(V.y,.02),-V.z+rip.y));float best=1e5;
  vec3 h=wetWall(vWet,R,vec3(3.5,0.,-34.8),vec3(28.,66.,-2.1),best),g=wetWall(vWet,R,vec3(-26.3,0.,2.7),vec3(-1.8,66.,35.4),best);if(g.z>0.)h=g;
  g=wetWall(vWet,R,vec3(-26.3,0.,-33.8),vec3(3.5,13.,2.7),best);if(g.z>0.)h=g;
  if(h.z>0.){
   float lit=smoothstep(.38,.62,texture2D(wetNoise,vec2(h.x/61.,h.y/230.)).r),pane=.45+.55*smoothstep(-.2,.7,sin(h.x*2.1));
   totalEmissiveRadiance+=vec3(1.,.60,.27)*(.10+.62*lit*pane)*uWet*(.04+.96*pow(1.-V.y,4.))*mix(.35,1.5,puddle);
  }
 }`);
 };
 return material;
}

// Light drawn over the picture: added, thinned by the haze, without a trace by day.
const glowMaterial=(vertexShader,fragmentShader,uniforms={})=>new THREE.ShaderMaterial({uniforms:{k:evening,...uniforms},vertexShader,fragmentShader,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
const TAIL='\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';

/** lamps: [x, height, z, strength]. `near` ones also get a beam. */
export function createEveningLights(group,renderer,streets,near){
 const root=new THREE.Group();root.name='evening';group.add(root);
 const all=[...near,...streets.map(l=>[l.x+l.dx*1.5,7.7,l.z+l.dz*1.5,1])],m=new THREE.Matrix4();
 // Poles of the district's lamps: thin, seen by day too.
 const metal=new THREE.MeshStandardMaterial({color:0x33383b,metalness:.4,roughness:.6}),close=streets.filter(l=>Math.hypot(l.x,l.z)<330);
 const pole=new THREE.InstancedMesh(new THREE.CylinderGeometry(.05,.09,7.8,5).translate(0,3.9,0),metal,close.length),arm=new THREE.InstancedMesh(new THREE.BoxGeometry(1.7,.08,.16).translate(.85,7.8,0),metal,close.length);
 close.forEach((l,i)=>{m.makeRotationY(Math.atan2(-l.dz,l.dx)).setPosition(l.x,0,l.z);pole.setMatrixAt(i,m);arm.setMatrixAt(i,m)});root.add(pole,arm);
 // Light on the ground.
 const pools=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),glowMaterial(
  'varying vec2 vP;varying float vFar;void main(){vP=uv*2.-1.;vec4 p=viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);vFar=-p.z;gl_Position=projectionMatrix*p;}',
  `varying vec2 vP;varying float vFar;uniform float k;void main(){float d=length(vP);if(d>1.)discard;float a=pow(1.-d,1.8)*.30+pow(1.-d,6.)*.22;gl_FragColor=vec4(vec3(1.,.62,.29)*a*k*exp(-vFar/900.),1.);`+TAIL),all.length);
 all.forEach(([x,h,z,s],i)=>{const r=h*2.7*Math.sqrt(s);m.makeScale(r,1,r).setPosition(x,.05,z);pools.setMatrixAt(i,m)});pools.renderOrder=2;Object.assign(pools.material,{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-10});root.add(pools);
 // The lamps themselves: a small light that never gets smaller than a pixel, only fainter — far ones do not blink.
 const at=new THREE.BufferGeometry();at.setAttribute('position',new THREE.Float32BufferAttribute(all.flatMap(([x,h,z])=>[x,h,z]),3));
 const view={value:1},bulbs=new THREE.Points(at,glowMaterial(
  'uniform float view;varying float vA;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;float s=2.6*view*projectionMatrix[1][1]/-p.z;gl_PointSize=clamp(s,2.5,96.);vA=min(1.,s*s/6.25)*exp(p.z/1400.);}',
  'varying float vA;uniform float k;void main(){float d=length(gl_PointCoord*2.-1.);if(d>1.)discard;float c=1.-smoothstep(.0,.22,d);gl_FragColor=vec4((vec3(1.,.66,.33)*pow(1.-d,3.)*.8+vec3(1.,.88,.66)*c*1.6)*vA*k,1.);'+TAIL,{view}));
 bulbs.frustumCulled=false;bulbs.renderOrder=5;const size=new THREE.Vector2();bulbs.onBeforeRender=(r,s,cam)=>{view.value=(cam.view?.enabled?cam.view.height:renderer.getDrawingBufferSize(size).y)/2};root.add(bulbs);
 // Beams in the frosty air under the lamps at the house: denser at the lamp, soft at the edges.
 const cone=new THREE.ConeGeometry(1,1,28,1,true).translate(0,-.5,0),beams=new THREE.InstancedMesh(cone,glowMaterial(
  'varying float vH,vE;void main(){vH=-position.y;mat4 w=modelViewMatrix*instanceMatrix;vec4 p=w*vec4(position,1.);vec3 n=normalize(mat3(w)*vec3(position.x,0.,position.z));vE=abs(dot(n,normalize(-p.xyz)));gl_Position=projectionMatrix*p;}',
  'varying float vH,vE;uniform float k;void main(){gl_FragColor=vec4(vec3(1.,.68,.36)*.13*pow(1.-vH,1.6)*vE*vE*k,1.);'+TAIL),near.length);
 near.forEach(([x,h,z],i)=>{m.makeScale(h*.5,h,h*.5).setPosition(x,h,z);beams.setMatrixAt(i,m)});beams.renderOrder=6;root.add(beams);
 const drawn=[pools,bulbs,beams];for(const o of drawn){o.raycast=()=>{};o.castShadow=o.receiveShadow=false}
 return {setNight(k){evening.value=k;wet.value=k*(season.snow.value>.3||season.leaf.value<.9?1:.6);for(const o of drawn)o.visible=k>.01}};
}
