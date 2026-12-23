// Facade glazing matched to the renders: sky reflections that grow at grazing angles and,
// behind the glass, a fake apartment per window panel (interior mapping): light ceiling,
// walls, wooden floor and a curtain band near the glass. At dusk the rooms light up
// (warm/cool lamp glow, gradual switch-on) through the existing windowDark uniform.
// Everything is computed in one material from per-panel vertex data prepared in
// night-windows.js, so there are no extra meshes, textures or draw calls.
//
// windowCoord (vec4): x,y = position inside the panel 0…1 (across, up);
// z = panel width in metres, negative when the panel runs along model X (positive = along Z), 0 = no room;
// w = floor(panel height in cm) + per-panel random seed 0…1.
// windowGlow (vec4): rgb = lamp colour × intensity (0 for rooms that stay dark), a = switch-on order.

// 1 while the camera stands in an apartment (explorer.js): the panes around it are clear, not mirrors.
export const glassInside={value:0};

const VERTEX_HEAD=`
attribute vec4 windowGlow;attribute vec4 windowCoord;
varying vec4 vWindowGlow;varying vec4 vWindowCoord;varying vec3 vRoomRay;
`;
// Ray from the camera through this point, expressed in the panel's room frame (metres):
// x across the panel, y up, z into the building. Linear in position, so it interpolates exactly.
const VERTEX_BODY=`
vWindowGlow=windowGlow;vWindowCoord=windowCoord;vRoomRay=vec3(0.0,0.0,1.0);
if(windowCoord.z!=0.0){
 vec3 gAxis=windowCoord.z<0.0?vec3(1.0,0.0,0.0):vec3(0.0,0.0,1.0);
 vec3 gIn=-normal*(vec3(1.0,0.0,1.0)-gAxis);
 if(dot(gIn,gIn)>0.25){
  mat3 gM=mat3(modelMatrix);
  vec3 gT=normalize(gM*gAxis),gB=normalize(gM*vec3(0.0,1.0,0.0)),gN=normalize(gM*normalize(gIn));
  vec3 gRay=(modelMatrix*vec4(transformed,1.0)).xyz-cameraPosition;
  vRoomRay=vec3(dot(gRay,gT),dot(gRay,gB),dot(gRay,gN));
 } else vWindowCoord.z=0.0;
}
`;

const FRAGMENT_HEAD=`
uniform float windowDark;uniform float glassInside;
varying vec4 vWindowGlow;varying vec4 vWindowCoord;varying vec3 vRoomRay;
float glassHash(float n){return fract(sin(n*91.3458)*47453.5453);}
`;

// After color_fragment: panels with a room are opaque (the room is drawn in the shader);
// loose glass (balustrades, canopies) keeps the material opacity.
const FRAGMENT_COLOR=`
float gRoom=vWindowCoord.z!=0.0&&vRoomRay.z>0.0?1.0:0.0;
float gFrame=0.0;
float gClear=glassInside*(1.0-smoothstep(12.0,16.0,length(vViewPosition)));
if(gClear>0.5)gRoom=0.0;
diffuseColor.a=mix(diffuseColor.a,0.07,gClear);
// Metres per pixel on the panel (taken outside any branch so derivatives stay defined).
float gPx=max(max(fwidth(vWindowCoord.x*abs(vWindowCoord.z)),fwidth(vWindowCoord.y*floor(vWindowCoord.w)*0.01)),0.002);
// 1 close up, 0 when a pane is only a few pixels: room detail and contrast fade out with distance.
float gDetail=1.0-smoothstep(0.012,0.05,gPx);
if(gRoom>0.5){
 diffuseColor.a=1.0;
 // Thin dark mullions: panel border plus vertical divisions about every 1.4 m.
 float gW=abs(vWindowCoord.z),gH=floor(vWindowCoord.w)*0.01;
 vec2 gUV=clamp(vWindowCoord.xy,0.0,1.0);
 vec2 gEdge=min(gUV,1.0-gUV)*vec2(gW,gH);
 float gE=min(gEdge.x,gEdge.y);
 float gN=max(1.0,floor(gW/1.4+0.5));
 float gM=abs(fract(gUV.x*gN+0.5)-0.5)*gW/gN;
 gE=min(gE,gN>1.0?gM:1.0);
 // Antialiased line; once thinner than a pixel it fades instead of widening.
 float gAA=gPx;
 gFrame=(1.0-smoothstep(0.022-gAA*0.5,0.022+gAA*0.5,gE))*min(1.0,0.044/gAA);
 diffuseColor.rgb=mix(diffuseColor.rgb*0.1,vec3(0.035,0.035,0.038),gFrame);
}
`;

// After emissivemap_fragment (normal and view direction are known here).
const FRAGMENT_EMISSIVE=`
vec3 gView=normalize(vViewPosition);
float gNdV=clamp(dot(normal,gView),0.0,1.0);
float gGraze=pow(1.0-gNdV,5.0);
float gReflBoost=1.0;vec3 gReflTint=vec3(1.0);
if(gRoom>0.5){
 float gSeed=fract(vWindowCoord.w);
 float gW=abs(vWindowCoord.z),gH=floor(vWindowCoord.w)*0.01;
 // Room box in metres, the window sits in its front wall, top near the ceiling.
 float gRoomW=max(gW,2.6+gSeed*1.6),gRoomH=max(gH+0.05,2.75),gRoomD=3.6+glassHash(gSeed*7.0)*2.4;
 float gOffX=(gRoomW-gW)*glassHash(gSeed*13.0);
 vec3 gRo=vec3((gOffX+clamp(vWindowCoord.x,0.0,1.0)*gW)/gRoomW,(gRoomH-gH-0.05+clamp(vWindowCoord.y,0.0,1.0)*gH)/gRoomH,0.0);
 vec3 gRd=vRoomRay/vec3(gRoomW,gRoomH,gRoomD);
 gRd+=vec3(1e-5)*sign(gRd+1e-9);
 vec3 gT=(step(0.0,gRd)-gRo)/gRd;
 float gHit=min(min(gT.x,gT.y),gT.z);
 vec3 gP=gRo+gRd*gHit;
 // Surface colours: warm white ceiling, greige walls, oak floor.
 vec3 gWall=mix(vec3(0.74,0.69,0.62),vec3(0.66,0.66,0.64),glassHash(gSeed*3.0));
 vec3 gCol;float gLight;
 if(gHit==gT.z){
  gCol=gWall*0.92;gLight=0.42;
 } else if(gHit==gT.y){
  if(gRd.y>0.0){gCol=vec3(0.93,0.91,0.87);gLight=1.1;}
  else{gCol=vec3(0.50,0.40,0.30);gLight=0.6;}
 } else {gCol=gWall;gLight=0.6;}
 // Daylight enters through the window and fades toward the back of the room.
 float gDay=1.0-smoothstep(0.0,0.8,windowDark);
 // By day only a few soft, low-contrast shapes show (pale ceiling, darker floor), close to a flat
 // average tone; at distance the room becomes that flat tone and dims so reflection dominates.
 vec3 gFlat=vec3(0.42,0.40,0.37);
 vec3 gDaySurf=mix(gFlat,gCol*gLight*mix(1.0,0.6,gP.z),0.45*gDetail)*mix(0.55,1.0,gDetail);
 // Lamp near the ceiling centre at night.
 float gLit=smoothstep(vWindowGlow.a*0.7,vWindowGlow.a*0.7+0.3,windowDark);
 float gLamp=1.0/(1.0+5.0*dot(gP-vec3(0.5,0.98,0.5),gP-vec3(0.5,0.98,0.5)));
 vec3 gInterior=gDaySurf*gDay*0.27*vec3(1.0,0.97,0.93)+gCol*vWindowGlow.rgb*gLit*(0.22+1.5*gLamp);
 // Curtains hang 25 cm behind the glass on one or both sides; some windows have a sheer.
 float gCz=0.25/gRoomD;
 if(gRd.z>0.0){
  vec3 gC=gRo+gRd*(gCz/gRd.z);
  float gU=(gC.x*gRoomW-gOffX)/gW;
  float gL=0.06+0.3*glassHash(gSeed*19.0),gR=0.06+0.3*glassHash(gSeed*23.0);
  float gSide=step(gU,gL)+step(1.0-gR,gU);
  vec3 gCurtCol=mix(vec3(0.86,0.81,0.72),vec3(0.62,0.60,0.58),step(0.7,glassHash(gSeed*29.0)));
  vec3 gCurt=mix(gFlat*1.1,gCurtCol,0.5*gDetail)*mix(0.55,1.0,gDetail)*gDay*0.27*vec3(1.0,0.97,0.93)+gCurtCol*vWindowGlow.rgb*gLit*1.1;
  float gSheer=step(0.75,glassHash(gSeed*37.0))*0.35;
  gInterior=mix(gInterior,gCurt,clamp(gSide+gSheer,0.0,1.0)*step(gCz,gP.z)*step(gC.y,1.0)*step(0.0,gC.y));
 }
 // Light through glass: transmission falls as reflection rises at grazing angles.
 float gF=0.06+0.94*gGraze;
 totalEmissiveRadiance+=gInterior*(1.0-gF)*(1.0-gFrame);
 // Coated glazing reflects more than bare glass at normal incidence (F0 ≈ 0.04 → ≈ 0.10).
 gReflBoost=mix(mix(mix(3.0,2.5,gDetail),1.0,gGraze),0.35,gFrame);
 // The low-e coating gives reflections a cool sky-blue cast, as on the renders.
 gReflTint=vec3(0.84,0.95,1.1);
}
gReflBoost*=1.0-0.8*gClear;
`;

const FRAGMENT_LIGHTS=`
reflectedLight.indirectSpecular*=gReflBoost*gReflTint;
`;

export function applyGlass(material,windowDark){
 material.onBeforeCompile=shader=>{
  shader.uniforms.windowDark=windowDark;shader.uniforms.glassInside=glassInside;
  shader.vertexShader=VERTEX_HEAD+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+VERTEX_BODY);
  shader.fragmentShader=FRAGMENT_HEAD+shader.fragmentShader
   .replace('#include <color_fragment>','#include <color_fragment>\n'+FRAGMENT_COLOR)
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+FRAGMENT_EMISSIVE)
   .replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+FRAGMENT_LIGHTS);
 };
 material.customProgramCacheKey=()=>'domra-glass-interior-v3';
}
