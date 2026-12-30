// Seasons: the chosen date decides how many leaves the trees carry, how yellow they are and how much snow lies about.
// Typical Bishkek year (an assumption, not the weather of the day). Snow is only patches: lawns, roofs, evergreens;
// streets, pavements and the complex itself stay clear. In summer every material here looks exactly as without this file.
import * as THREE from 'three';
import {detailNoise} from './detail-noise.js';

// On the 15th of each month, January first; days between are blended.
const LEAF  =[0,0,.15,.7,1,1,1,1,1,.75,.2,0];
const AUTUMN=[0,0,0,0,0,0,0,0,.15,.85,1,1];
const SPRING=[0,0,.6,1,.2,0,0,0,0,0,0,0];   // fresh light green, every third tree in blossom
const SNOW  =[1,.85,.1,0,0,0,0,0,0,0,.15,.8];

export const season={leaf:{value:1},autumn:{value:0},spring:{value:0},snow:{value:0},date:null};
const listeners=[];let shown='';
/** fn(season) runs now and whenever the date changes the season. */
export function onSeason(fn){listeners.push(fn);fn(season)}
export function setSeason(date){
 const key=date.toDateString();if(key===shown)return;shown=key;season.date=date;
 const m=date.getMonth(),t=(date.getDate()-15)/30,n=t<0?(m+11)%12:(m+1)%12,w=Math.abs(t),at=table=>table[m]*(1-w)+table[n]*w;
 season.leaf.value=at(LEAF);season.autumn.value=at(AUTUMN);season.spring.value=at(SPRING);season.snow.value=at(SNOW);
 for(const fn of listeners)fn(season);
}

// Texture of a leaf card. draw(ctx,share) paints that share of the leaves; twigs appear behind them as they fall.
// The shadow pass reads the same texture, so a bare tree casts the shadow of a bare tree. Twigs have no blue: the shader
// below tells them from leaves by that.
export function leafCardTexture(size,draw){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 const g=canvas.getContext('2d'),texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 let share=-1;
 onSeason(({leaf})=>{
  const s=Math.round(leaf.value*20)/20;if(s===share)return;share=s;
  g.clearRect(0,0,size,size);if(s<.95)twigs(g,size);draw(g,s);texture.needsUpdate=true;
 });
 return texture;
}
function twigs(g,size){
 let seed=5309;const r=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
 g.lineCap='round';
 const grow=(x,y,a,len,w)=>{
  const x1=x+Math.cos(a)*len,y1=y+Math.sin(a)*len,v=150+r()*100|0;
  g.strokeStyle=`rgb(${v},${v},0)`;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+x1)/2+(r()-.5)*len*.3,(y+y1)/2+(r()-.5)*len*.3,x1,y1);g.stroke();
  if(w>size*.0036)for(let i=0;i<3;i++)grow(x1,y1,a+(r()-.5)*1.5,len*(.62+r()*.25),w*.64);
 };
 // One branch right across the card with shoots along it: stars of twigs round the middle looked like snowflakes.
 for(const back of [0,1]){
  let x=size*.5,y=size*.5,a=.5+back*Math.PI,w=size*.0125;
  for(let i=0;i<5;i++){
   const len=size*.088,x1=x+Math.cos(a)*len,y1=y+Math.sin(a)*len;
   g.strokeStyle='rgb(200,200,0)';g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x1,y1);g.stroke();
   for(const s of [-1,1])grow(x1,y1,a+s*(.55+r()*.5),size*(.11-.012*i)*(.8+r()*.5),w*.55);
   x=x1;y=y1;a+=(r()-.5)*.55;w*=.8;
  }
 }
}

/** Leaves and twigs with soft edges: the multisampling of the picture takes their share of a pixel, so a bare crown is a fine haze far
 *  away and not black crumbs. It leaves holes in the alpha of the see-through canvas; js/scene.js closes them after every frame.
 *  Not in the tier «Лёгкий»: no multisampling there. */
export function softCutout(material){
 Object.assign(material,{alphaToCoverage:true,blending:THREE.NoBlending});   // any blending here makes the whole frame 1.5 times dearer
 return patch(material,'soft',sh=>{
  sh.fragmentShader=sh.fragmentShader.replace('#include <alphatest_fragment>',`
 #ifdef SHADOWMAP_TYPE_BASIC
 #include <alphatest_fragment>
 #else
 {float edge=clamp((diffuseColor.a-alphaTest)/max(fwidth(diffuseColor.a),1e-4)+.5,0.,1.),tex=fwidth(vMapUv.x)*512.;
  diffuseColor.a=mix(edge,min(1.,diffuseColor.a*1.5),smoothstep(1.2,3.5,tex));if(diffuseColor.a<.06)discard;}
 #endif`);
 });
}

/** Leaf-card material: autumn colours by tree and brown twigs. Needs `map` from leafCardTexture. */
export function seasonLeaves(material,{twig=1}={}){
 const cut=material.alphaTest;onSeason(s=>{material.alphaTest=cut+(.2-cut)*(1-s.leaf.value)});   // thin twigs must not turn into solid cards far away
 return patch(material,'leaves'+twig,sh=>{
  sh.uniforms.uAutumn=season.autumn;sh.uniforms.uSpring=season.spring;sh.uniforms.uLeaf=season.leaf;
  sh.vertexShader='varying float vTree;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vTree=0.;
 #ifdef USE_INSTANCING
 vTree=fract(sin(dot(floor(instanceMatrix[3].xz*4.),vec2(12.99,78.23)))*43758.5);
 #endif`);
  sh.fragmentShader='varying float vTree;uniform float uAutumn,uLeaf,uSpring;\n'+sh.fragmentShader.replace('#include <alphamap_fragment>',`
 if(distance(vMapUv,vec2(.5))>.002){
  float leafLum=dot(vColor.rgb,vec3(.2126,.7152,.0722));
  vec3 fallen=mix(vec3(.66,.42,.06),vec3(.60,.20,.04),smoothstep(.35,1.,vTree))*(.35+2.6*leafLum)*sampledDiffuseColor.g;
  if(uSpring>0.&&vColor.g>vColor.r){   // the pink trees keep their own colour
   vec3 fresh=vTree>.66?mix(vec3(.80,.70,.70),vec3(.80,.52,.58),smoothstep(.75,.95,vTree))*(.55+1.6*leafLum):vec3(.40,.52,.12)*(.35+2.8*leafLum);
   diffuseColor.rgb=mix(diffuseColor.rgb,fresh*sampledDiffuseColor.g,uSpring*.85);
  }
  diffuseColor.rgb=mix(diffuseColor.rgb,fallen,uAutumn*(.75+.25*vTree));
  diffuseColor.rgb=mix(${twig.toFixed(2)}*vec3(.27,.245,.225)*(.6+1.*leafLum)*sampledDiffuseColor.g,diffuseColor.rgb,smoothstep(.3,.6,sampledDiffuseColor.b/max(sampledDiffuseColor.g,.01))*max(uLeaf,step(.035,distance(vMapUv,vec2(.5)))));   // the dot in the middle is bark
 }else diffuseColor.rgb=mix(dot(diffuseColor.rgb,vec3(.3,.6,.1))*vec3(.86,.76,.68),dot(diffuseColor.rgb,vec3(.3,.6,.1))*vec3(1.39,.885,.54),uLeaf);   // bark: greyer in winter
 #include <alphamap_fragment>`);
 });
}

/** Snow patches on the upward faces of a material. cover 0..1 — how much of them at the height of winter;
 *  dry 0..1 — how far its green turns to straw when the trees are bare; scale > 1 — smaller patches (planting beds). */
export function snowOn(material,{cover=.45,dry=0,scale=1}={}){
 return patch(material,`snow${cover}|${dry}|${scale}`,sh=>{
  Object.assign(sh.uniforms,{uSnow:season.snow,uLeaf:season.leaf,uSnowNoise:{value:detailNoise()}});
  sh.vertexShader='varying vec3 vSnowP;varying float vSnowUp;\n'+sh.vertexShader.replace('#include <project_vertex>',`{
  mat4 sm=modelMatrix;
  #ifdef USE_INSTANCING
  sm=sm*instanceMatrix;
  #endif
  vSnowP=(sm*vec4(transformed,1.)).xyz;vSnowUp=normalize(mat3(sm)*objectNormal).y;
 }
 #include <project_vertex>`);
  // After every other patch of the surface colour (they hang on color_fragment).
  sh.fragmentShader='varying vec3 vSnowP;varying float vSnowUp;uniform float uSnow,uLeaf;uniform sampler2D uSnowNoise;\n'+sh.fragmentShader.replace('#include <alphamap_fragment>',`
 ${dry?`diffuseColor.rgb=mix(diffuseColor.rgb,dot(diffuseColor.rgb,vec3(.3,.6,.1))*vec3(1.28,1.02,.68),${dry.toFixed(3)}*(1.-uLeaf));`:''}
 if(uSnow>.05){
  vec2 sp=(vSnowP.xz+vSnowP.y*.37)*${scale.toFixed(2)};
  float sn=texture2D(uSnowNoise,sp/67.).r*.5+texture2D(uSnowNoise,sp/17.+.4).r*.35+texture2D(uSnowNoise,sp/3.7+.7).r*.15+(texture2D(uSnowNoise,sp/.83).r-.5)*.09+(texture2D(uSnowNoise,sp.yx/389.+.2).r-.5)*.3;   // the last one hides the repeat every 67 m
  float lie=smoothstep(-.014,.03,.30+(.12+.16*${cover.toFixed(3)})*uSnow-sn)*smoothstep(.25,.6,vSnowUp);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.74,.78,.84)*(.86+.28*sn),lie*.94*smoothstep(.05,.15,uSnow));
 }
 #include <alphamap_fragment>`);
 });
}

function patch(material,name,change){
 const before=material.onBeforeCompile,key=material.customProgramCacheKey()+'|'+name;
 material.onBeforeCompile=(sh,renderer)=>{before.call(material,sh,renderer);change(sh)};
 material.customProgramCacheKey=()=>key;
 return material;
}
