// Procedural facade surfaces matched to the project renders (Токтоналиева .pdf):
// warm travertine stone and satin bronze (copper) panels.
// Patterns are computed in the shader from model-space position (millimetres),
// so they do not depend on the GLB's UV layout and need no texture downloads.
// Heights below are model metres, measured from Domra-final-v2.glb: floor slabs every 3.6 m
// (undersides at 13.3 + 3.6k), wide cornice bands every 10.8 m (tops at 20.7, 31.5, 42.3, 53.1),
// podium roof at 9.9, copper spandrels 1 m tall starting at 12.5 + 3.6k (podium: 4.1).

import {facadeMirror,LIGHT_HEAD,mirrorCode,BOUNCE} from './facade-light.js';

// Night uplighting of the stone pilasters (0 = off). Driven by js/facade-lights.js.
export const facadeUplight={value:0};

const NOISE=`
varying vec3 vDomraPos;
varying vec3 vDomraNormal;
uniform float domraUplight;
float domraHash(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float domraNoise(vec3 x){
 vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);
 return mix(mix(mix(domraHash(i),domraHash(i+vec3(1,0,0)),f.x),mix(domraHash(i+vec3(0,1,0)),domraHash(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(domraHash(i+vec3(0,0,1)),domraHash(i+vec3(1,0,1)),f.x),mix(domraHash(i+vec3(0,1,1)),domraHash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float domraFbm(vec3 p){return 0.5*domraNoise(p)+0.3*domraNoise(p*2.03)+0.2*domraNoise(p*4.11);}
// Small surface relief from a scalar height, in view space (metres).
vec3 domraBump(vec3 n,float h,vec3 viewPos){
 vec3 dpdx=dFdx(-viewPos),dpdy=dFdy(-viewPos);
 float dhx=dFdx(h),dhy=dFdy(h);
 vec3 r1=cross(dpdy,n),r2=cross(n,dpdx);float det=dot(dpdx,r1);
 return normalize(abs(det)*n-sign(det)*(dhx*r1+dhy*r2));
}
`;

// The side of the sky where the sun stands is brighter than the opposite one: faces turned away from it are darker even in the
// shade, so columns, flutes and corners keep their volume when the sun is low or behind the building.
const SIDE=`
 float dSide=1.0;
 #if NUM_DIR_LIGHTS > 0
 dSide=1.0+0.42*dot(normal,normalize(directionalLights[0].direction));
 #endif
`;

function inject(material,key,parts){
 material.onBeforeCompile=shader=>{
  shader.uniforms.domraUplight=facadeUplight;shader.uniforms.facadeMirror=facadeMirror;
  shader.vertexShader='varying vec3 vDomraPos;\nvarying vec3 vDomraNormal;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvDomraPos=position;vDomraNormal=normal;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+NOISE+LIGHT_HEAD);
  for(const [chunk,code] of Object.entries(parts))
   shader.fragmentShader=shader.fragmentShader.replace(`#include <${chunk}>`,`#include <${chunk}>\n${code}`);
 };
 material.customProgramCacheKey=()=>key;
}

// Warm cream travertine: soft cloudy tone, fine horizontal slab joints, ambient shading
// in recesses and under cornices, a little grime only at the very base, night uplights.
export function applyStone(material){
 inject(material,'domra-stone-v10',{
  map_fragment:`
   vec3 sP=vDomraPos*0.001;
   float sY=sP.y;
   float sCloud=domraFbm(sP*vec3(0.45,0.3,0.45));
   float sVein=domraNoise(sP*vec3(1.2,9.0,1.2));
   // Fine detail fades out with distance instead of turning into grey speckle.
   float sFine=clamp(1.0-fwidth(sP.y)*25.0,0.0,1.0);
   float sPore=mix(0.5,domraNoise(sP*38.0),sFine);
   float sSide=1.0-smoothstep(0.35,0.65,abs(vDomraNormal.y));
   float sRow=sY/0.9,sDist=min(fract(sRow),1.0-fract(sRow))*0.9;
   float sPix=fwidth(sY);
   float sJoint=(1.0-smoothstep(0.002,0.002+max(sPix,0.002),sDist))*sSide*clamp(1.0-sPix*30.0,0.0,1.0);
   float sTone=(sCloud-0.5)*0.10+(sVein-0.5)*0.055+(sPore-0.5)*0.07+(domraNoise(sP*7.0)-0.5)*0.05*sFine;
   // Warmer, cleaner cream than the base colour; a faint honey drift across slabs.
   diffuseColor.rgb*=vec3(0.965,0.975,1.0)*(1.0+sTone)*(1.0-sJoint*0.07);
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.02,0.99,0.96),sCloud*0.6);
   // Soft grime only on the first half metre above the ground.
   diffuseColor.rgb*=mix(0.86,1.0,smoothstep(0.0,0.6,sY));
   // Ambient occlusion: faces looking down, a soft band under every slab and deeper under cornices.
   float sDown=max(-vDomraNormal.y,0.0);
   float sUnderSlab=sY>10.0?exp(-mod(13.3-sY,3.6)/0.35):0.0;
   float sUnderBand=sY>10.0?exp(-mod(19.7-sY,10.8)/0.7):exp(-mod(8.9-sY,8.9)/0.6);
   float sAO=(1.0-0.45*sDown)*(1.0-0.10*sUnderSlab*sSide)*(1.0-0.48*sUnderBand*sSide);
   // The wide belts are stepped (lips at 0.30, 0.65 and 0.80 m above their foot in the model): a soft shadow under every lip.
   float sBelt=sY>58.0?sY-59.3:(sY>10.0?mod(sY-19.7,10.8):sY-8.9);
   vec3 sLip=vec3(0.30,0.65,0.80)-sBelt;
   float sStep=dot(step(0.0,sLip)*exp(-max(sLip,0.0)/0.045),vec3(1.0));
   sAO*=1.0-0.58*min(sStep,1.0)*step(0.0,sBelt)*sSide*clamp(1.0-sPix*5.0,0.0,1.0);
  `,
  roughnessmap_fragment:`roughnessFactor=clamp(roughnessFactor-0.08+(sPore-0.5)*0.12+sJoint*0.15,0.0,1.0);`,
  normal_fragment_maps:`normal=domraBump(normal,-sJoint*0.0006+(sPore-0.5)*0.0006*sFine,vViewPosition);`,
  emissivemap_fragment:`
   // Warm uplights at the foot of the pilasters: ground floor, tower base on the podium roof
   // and above each wide cornice band. Light falls off upward; reflects the stone colour.
   if(domraUplight>0.0){
    float sBase=sY<9.9?0.05:(sY<20.7?9.9:20.7+floor((sY-20.7)/10.8)*10.8);
    float sH=sY-sBase;
    float sReach=sBase<1.0?1.8:1.3;
    float sWash=smoothstep(0.0,0.12,sH)*exp(-sH/sReach)*(1.0-smoothstep(sReach*1.6,sReach*2.4,sH));
    totalEmissiveRadiance+=vec3(1.0,0.56,0.22)*diffuseColor.rgb*(sWash+0.10*exp(-sH/4.0))*sSide*domraUplight*0.36;   // the lamp itself and its light carried on by the wall
   }
  `,
  lights_fragment_maps:BOUNCE,
  aomap_fragment:SIDE+`
   // Warm bounce light from the cream walls and paving keeps shaded stone creamy, not grey.
   reflectedLight.indirectDiffuse*=sAO*dSide*mix(vec3(1.21,1.25,1.38),vec3(1.40,1.34,1.30),min(domraUplight,1.0));reflectedLight.indirectSpecular*=sAO*0.6;reflectedLight.directDiffuse*=0.84*mix(1.0,sAO,0.8);
  `
 });
}

// Dark brushed bronze in flat cassettes (owner, 2026-12-31: the crisp even panels of the second study with the deep colour of the
// company's renders). The hue is the one of the drawings: steel cassettes RAL 8002 (АР, sheets 28–31, table of outside finishes). 
// True normals come from js/facade-normals.js; the sheen is the mirrored sky and sun.
export function applyCopper(material){
 inject(material,'domra-copper-v12',{
  map_fragment:`
   vec3 cP=vDomraPos*0.001;
   float cPix=fwidth(cP.y),cFine=clamp(1.0-cPix*60.0,0.0,1.0);
   float cBrush=mix(0.5,domraNoise(vec3(cP.x*3.0,cP.y*140.0,cP.z*3.0)),cFine);
   float cPatch=domraFbm(cP*0.7);
   float cCrown=step(63.0,cP.y);
   float cT=mix(clamp(mod(cP.y-(cP.y>10.0?12.5:4.1),3.6),0.0,1.0),clamp((cP.y-64.6)/3.0,0.0,1.0),cCrown);
   // The shadow gap where a cassette meets the frame above and below it.
   float cGap=(1.0-smoothstep(0.035,0.05,min(cT,1.0-cT)))*(1.0-cCrown)*clamp(1.0-cPix*18.0,0.0,1.0);
   diffuseColor.rgb=vec3(0.335,0.150,0.102)*1.0*(0.97+0.06*cPatch+(cBrush-0.5)*0.05)*(1.0-0.50*cGap);
  `,
  roughnessmap_fragment:`roughnessFactor=clamp(0.34+(cBrush-0.5)*0.08+0.04*cCrown,0.0,1.0);`,
  metalnessmap_fragment:`metalnessFactor=0.88;`,
  normal_fragment_maps:`
   // A cassette is never dead flat: a faint bow from its foot to its top lets the mirrored sky slide over it.
   vec3 cUp=(viewMatrix*vec4(0.0,1.0,0.0,0.0)).xyz;
   normal=normalize(normal+cUp*(cT-0.5)*mix(0.20,0.16,cCrown));
   normal=domraBump(normal,(cBrush-0.5)*0.00012,vViewPosition);
  `,
  lights_fragment_maps:mirrorCode('min(domraUplight,1.0)','0.75'),
  // In the evening the uplights below and the lit windows play on the metal.
  emissivemap_fragment:`totalEmissiveRadiance+=vec3(1.0,0.60,0.30)*diffuseColor.rgb*domraUplight*mix(0.26,0.10,cT)*(1.0-0.5*cCrown);`,
  // Satin finish: the low sun slides over the panels instead of burning them out.
  aomap_fragment:SIDE+`
   reflectedLight.indirectDiffuse*=dSide;
   reflectedLight.directSpecular*=mix(0.28,0.2,cCrown);reflectedLight.directDiffuse*=mix(0.70,0.62,cCrown);
   // The crown is folded: each fold gets the light that its neighbour throws back, coloured twice by the metal (the orange
   // inner sides on the company's renders).
   #if NUM_DIR_LIGHTS > 0
   if(cCrown>0.5){
    vec3 cN=inverseTransformDirection(normal,viewMatrix),cM=abs(cN.x)>abs(cN.z)?vec3(cN.x,cN.y,-cN.z):vec3(-cN.x,cN.y,cN.z);
    float cFold=smoothstep(0.05,0.30,min(abs(cN.x),abs(cN.z)));
    reflectedLight.indirectDiffuse+=vec3(0.40,0.085,0.026)*cFold*(directionalLights[0].color*max(dot(cM,inverseTransformDirection(directionalLights[0].direction,viewMatrix)),0.0)*0.13+0.16*radiance);
   }
   #endif
   // Below the horizon metal mirrors trees and roofs, darker than the plain ground of the reflection map.
   float cSky=dot(reflect(-normalize(vViewPosition),normal),cUp);
   // The sky glows widely around the sun: every fold and cassette mirrors its own part of that glow, and this play of light is
   // what tells metal from painted wood.
   float cGlow=0.0;
   #if NUM_DIR_LIGHTS > 0
   cGlow=pow(0.5+0.5*dot(reflect(-normalize(vViewPosition),normal),normalize(directionalLights[0].direction)),5.0);
   #endif
   reflectedLight.indirectSpecular*=mix(1.0,1.05,smoothstep(-0.45,0.35,cSky))*(0.85+1.4*cGlow);
  `
 });
}
