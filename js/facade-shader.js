// Procedural facade surfaces matched to the project renders (Токтоналиева .pdf):
// warm travertine stone and satin bronze (copper) panels.
// Patterns are computed in the shader from model-space position (millimetres),
// so they do not depend on the GLB's UV layout and need no texture downloads.
// Heights below are model metres, measured from Domra-final-v2.glb: floor slabs every 3.6 m
// (undersides at 13.3 + 3.6k), wide cornice bands every 10.8 m (tops at 20.7, 31.5, 42.3, 53.1),
// podium roof at 9.9, copper spandrels 1 m tall starting at 12.5 + 3.6k (podium: 4.1).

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

function inject(material,key,parts){
 material.onBeforeCompile=shader=>{
  shader.uniforms.domraUplight=facadeUplight;
  shader.vertexShader='varying vec3 vDomraPos;\nvarying vec3 vDomraNormal;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvDomraPos=position;vDomraNormal=normal;');
  shader.fragmentShader=NOISE+shader.fragmentShader;
  for(const [chunk,code] of Object.entries(parts))
   shader.fragmentShader=shader.fragmentShader.replace(`#include <${chunk}>`,`#include <${chunk}>\n${code}`);
 };
 material.customProgramCacheKey=()=>key;
}

// Warm cream travertine: soft cloudy tone, fine horizontal slab joints, ambient shading
// in recesses and under cornices, a little grime only at the very base, night uplights.
export function applyStone(material){
 inject(material,'domra-stone-v3',{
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
   float sTone=(sCloud-0.5)*0.07+(sVein-0.5)*0.035+(sPore-0.5)*0.025;
   // Warmer, cleaner cream than the base colour; a faint honey drift across slabs.
   diffuseColor.rgb*=vec3(1.0,0.975,0.93)*(1.0+sTone)*(1.0-sJoint*0.3);
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.03,0.99,0.93),sCloud*0.8);
   // Soft grime only on the first half metre above the ground.
   diffuseColor.rgb*=mix(0.86,1.0,smoothstep(0.0,0.6,sY));
   // Ambient occlusion: faces looking down, a soft band under every slab and deeper under cornices.
   float sDown=max(-vDomraNormal.y,0.0);
   float sUnderSlab=sY>10.0?exp(-mod(13.3-sY,3.6)/0.35):0.0;
   float sUnderBand=sY>10.0?exp(-mod(19.7-sY,10.8)/0.7):exp(-mod(8.9-sY,8.9)/0.6);
   float sAO=(1.0-0.45*sDown)*(1.0-0.16*sUnderSlab*sSide)*(1.0-0.26*sUnderBand*sSide);
  `,
  roughnessmap_fragment:`roughnessFactor=clamp(roughnessFactor-0.08+(sPore-0.5)*0.12+sJoint*0.15,0.0,1.0);`,
  normal_fragment_maps:`normal=domraBump(normal,-sJoint*0.003+(sPore-0.5)*0.0006*sFine,vViewPosition);`,
  emissivemap_fragment:`
   // Warm uplights at the foot of the pilasters: ground floor, tower base on the podium roof
   // and above each wide cornice band. Light falls off upward; reflects the stone colour.
   if(domraUplight>0.0){
    float sBase=sY<9.9?0.05:(sY<20.7?9.9:20.7+floor((sY-20.7)/10.8)*10.8);
    float sH=sY-sBase;
    float sReach=sBase<1.0?1.8:1.3;
    float sWash=smoothstep(0.0,0.12,sH)*exp(-sH/sReach)*(1.0-smoothstep(sReach*1.6,sReach*2.4,sH));
    totalEmissiveRadiance+=vec3(1.0,0.56,0.22)*diffuseColor.rgb*sWash*sSide*domraUplight*0.85;
   }
  `,
  aomap_fragment:`
   // Warm bounce light from the cream walls and paving keeps shaded stone creamy, not grey.
   reflectedLight.indirectDiffuse*=sAO*vec3(1.85,1.74,1.58);reflectedLight.indirectSpecular*=sAO*0.6;reflectedLight.directDiffuse*=mix(1.0,sAO,0.35);
  `
 });
}

// Satin brushed bronze: fine horizontal brushing, soft vertical gradient across each panel,
// gentle tone patches and a view-dependent sheen; deeper and browner than flat copper paint.
export function applyCopper(material){
 inject(material,'domra-copper-v2',{
  map_fragment:`
   vec3 cP=vDomraPos*0.001;
   float cFine=clamp(1.0-fwidth(cP.y)*60.0,0.0,1.0);
   float cBrush=mix(0.5,domraNoise(vec3(cP.x*3.0,cP.y*140.0,cP.z*3.0)),cFine);
   float cPatch=domraFbm(cP*0.7);
   float cT=clamp(mod(cP.y-(cP.y>10.0?12.5:4.1),3.6),0.0,1.0);
   // Pull the orange toward brown bronze: darken and partly desaturate.
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(0.3,0.59,0.11))),0.28);
   diffuseColor.rgb*=vec3(0.84,0.72,0.62)*(0.86+0.24*cT)*(0.95+0.1*cPatch+(cBrush-0.5)*0.06);
  `,
  roughnessmap_fragment:`roughnessFactor=clamp(0.38+(cBrush-0.5)*0.1+(cPatch-0.5)*0.08,0.0,1.0);`,
  metalnessmap_fragment:`metalnessFactor=0.75;`,
  normal_fragment_maps:`
   normal=domraBump(normal,(cBrush-0.5)*0.00012,vViewPosition);
   // Satin sheen: the bronze lightens and warms toward grazing angles.
   float cSheen=pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0),2.0);
   diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.35,1.22,1.08),cSheen*0.6);
  `
 });
}
