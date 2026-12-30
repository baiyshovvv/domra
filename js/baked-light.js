// Light of a flat computed ahead (tools/interiors/light/bake.py): soft shadows, pools of light under lamps, light bounced from
// walls and floor, daylight from the windows. Two pictures per flat, assets/interiors/light/<id>-*.webp: the rooms as cells of 8 cm
// (light from all sides and its main direction) and the floor in points of 2 cm. Lamps and sky are kept apart, so the evening
// comes on as before. In the flat this replaces the lamps' own even light and the sky's; the sun and its shadows stay live.
// Which flat has it: `baked` in the finish of its lighting file.
import * as THREE from 'three';

const DIR='assets/interiors/light/',SPOTS='#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )';
const HEAD=`uniform float bkOn,bkCell,bkFloorY;uniform highp sampler3D bkRooms;uniform sampler2D bkFloor;uniform vec3 bkMin,bkSize,bkLamp,bkSky;uniform vec4 bkTop;
 bool bkIn=false;vec3 bkP,bkN;
 vec3 bkGet(vec3 c,float part){c.y=clamp(c.y,.5,bkSize.y-.5)+part*bkSize.y;vec4 t=texture(bkRooms,vec3(c.xz/bkSize.xz,c.y/(bkSize.y*4.)));return t.rgb/max(t.a,.02);}
 bool bkHere(vec3 c){return all(greaterThan(c,vec3(-1.)))&&all(lessThan(c,bkSize+1.))&&texture(bkRooms,vec3(c.xz/bkSize.xz,clamp(c.y,.5,bkSize.y-.5)/(bkSize.y*4.))).a>.5;}   // a terrace or a neighbour inside the box is not the flat
 vec3 bkLight(vec3 c,float part,float top){   // light on a surface from the light of a cell and its direction
  vec3 a=bkGet(c,part),d=bkGet(c,part+1.)*2.-1.;a*=a*top;float r=min(length(d),.98);if(r<.02)return a*.25;
  float q=.5+.5*dot(bkN,d)/length(d),p=1.+2.*r,k=(1.-r)/(1.+r);return a*.25*(k+(1.-k)*(p+1.)*pow(q,p));
 }`;

// Ledges of the facade behind the glass lie level with the floor; the computed light ends in the middle of them, so they keep the light of the street.
const LEDGE='if(bkN.y>.8&&bkP.y<.055)bkIn=false;';
export function createBakedLight({renderer}){
 const chunk=THREE.ShaderChunk.lights_fragment_begin,able=chunk.includes(SPOTS)&&renderer.capabilities.isWebGL2;
 const U={bkOn:{value:0},bkCell:{value:.08},bkFloorY:{value:0},bkRooms:{value:null},bkFloor:{value:null},bkMin:{value:new THREE.Vector3()},
  bkSize:{value:new THREE.Vector3(1,1,1)},bkLamp:{value:new THREE.Color(0,0,0)},bkSky:{value:new THREE.Color(0,0,0)},bkTop:{value:new THREE.Vector4()}};
 const own={...U,bkOn:{value:0}};   // for the building's own surfaces: from inside only, else its facade would take the light of the rooms
 const DIR_INFO='getDirectionalLightInfo( directionalLight, directLight );';   // the second one has no shadows: it would shine through the walls
 const begin=chunk.replace(SPOTS,`if(bkIn)reflectedLight.directDiffuse=vec3(0.);\n${SPOTS}`).replace(DIR_INFO,DIR_INFO+'\n#if UNROLLED_LOOP_INDEX > 0\nif(bkIn)directLight.color=vec3(0.);\n#endif');
 let current=null,wanted=null,within=false;const building=new Set();

 async function pixels(url){
  const b=await createImageBitmap(await (await fetch(url)).blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});
  const c=document.createElement('canvas');c.width=b.width;c.height=b.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(b,0,0);b.close();
  return {w:c.width,h:c.height,d:g.getImageData(0,0,c.width,c.height).data};
 }
 /** Loads the light of a flat, or lets go of the last one (null). Resolves to true when it is there. */
 async function load(id){
  wanted=able?id:null;if(wanted===current)return !!current;
  U.bkOn.value=0;U.bkRooms.value?.dispose();U.bkFloor.value?.dispose();U.bkRooms.value=U.bkFloor.value=null;current=null;if(!wanted)return false;
  const [m,rooms,floor]=await Promise.all([fetch(`${DIR}${id}.json`).then(r=>r.json()),pixels(`${DIR}${id}-rooms.webp`),pixels(`${DIR}${id}-floor.webp`)]);
  if(wanted!==id)return false;
  // The picture holds slices by height, `perRow` in a row; eight fields: light, then its direction as three grey ones, for lamps and sky.
  const [nx,ny,nz]=m.size,rows=Math.ceil(ny/m.perRow),out=new Uint8Array(nx*nz*ny*4*4),src=rooms.d;
  for(let s=0,o=0;s<4;s++)for(let y=0;y<ny;y++){const px=(y%m.perRow)*nx,py=((s>>1)*4*rows+Math.floor(y/m.perRow))*nz,field=rows*nz;
   for(let z=0;z<nz;z++)for(let x=0;x<nx;x++,o+=4){const a=(py+z)*rooms.w+px+x;
    if(s&1)for(let k=0;k<3;k++)out[o+k]=src[(a+(k+1)*field*rooms.w)*4+1];else for(let k=0;k<3;k++)out[o+k]=src[a*4+k];out[o+3]=255}}
  // Columns outside the flat hold no light at all, over a terrace only the lowest four cells: marked by a zero alpha. The slices were packed each on its own, so each has
  // its own slight error, seen on walls as level stripes: every cell takes a share of the ones above and below.
  const layer=nx*nz*4,half=layer*ny,empty=new Uint8Array(nx*nz).fill(1),low=empty.slice();
  for(let s=0;s<4;s+=2)for(let y=0;y<ny;y++)for(let i=0,o=s*half+y*layer;i<nx*nz;i++,o+=4)if(out[o]+out[o+1]+out[o+2]>12){empty[i]=0;if(y<4)low[i]=0}
  for(let s=0;s<4;s++)for(let i=0;i<nx*nz;i++)for(let k=0;k<4;k++){let o=s*half+i*4+k,a=out[o],b=a;
   for(let y=0;y<ny;y++,o+=layer){const c=y<ny-1?out[o+layer]:b;if(empty[i]||low[i]&&y<4)out[o]=0;else if(k<3)out[o]=(a+2*b+c+2)>>2;a=b;b=c}}
  const t3=new THREE.Data3DTexture(out,nx,nz,ny*4);t3.minFilter=t3.magFilter=THREE.LinearFilter;t3.unpackAlignment=4;t3.needsUpdate=true;
  const t2=new THREE.DataTexture(new Uint8Array(floor.d.buffer),floor.w,floor.h);t2.minFilter=t2.magFilter=THREE.LinearFilter;t2.needsUpdate=true;
  U.bkRooms.value=t3;U.bkFloor.value=t2;U.bkCell.value=m.cell;U.bkMin.value.fromArray(m.min);U.bkSize.value.fromArray(m.size);U.bkTop.value.set(m.rooms[0],m.rooms[1],m.floor[0],m.floor[1]);
  current=id;return true;
 }
 /** The flat's materials take this light. Before their shaders are built. */
 function patch(root){root?.traverse(o=>patchMaterials([].concat(o.material||[])))}
 function patchMaterials(list,uniforms=U){
  const here=()=>uniforms===U||within;   // the building's surfaces: their usual shaders until one stands in the flat
  if(!able)return;
  for(const m of list){
   if(!m.isMeshStandardMaterial||m.userData.baked)continue;m.userData.baked=true;if(uniforms!==U)building.add(m);
   const before=m.onBeforeCompile,beforeKey=m.customProgramCacheKey(),paint=/^KRASKA/.test(m.name);
   m.onBeforeCompile=(sh,r)=>{before.call(m,sh,r);if(!here())return;Object.assign(sh.uniforms,uniforms);
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+HEAD)
     .replace('#include <lights_fragment_begin>',`if(bkOn>.5){bkP=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition;bkP.y-=bkFloorY;bkN=inverseTransformDirection(normal,viewMatrix);
      bkIn=bkHere((bkP+bkN*bkCell*.8-bkMin)/bkCell);
      ${paint?LEDGE:''}}\n${begin}`)
     .replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
     if(bkIn){
      vec3 c=(bkP+bkN*bkCell*.8-bkMin)/bkCell,lamps=bkLight(c,0.,bkTop.x),sky=bkLight(c,2.,bkTop.y);
      if(bkN.y>.8&&bkP.y<.055){vec2 t=(bkP.xz-bkMin.xz)/(bkCell*bkSize.xz);t.y=clamp(t.y,.001,.999)*.5;
       vec3 f=texture2D(bkFloor,t).rgb,g=texture2D(bkFloor,t+vec2(0.,.5)).rgb;if(dot(f+g,vec3(1.))>.01){lamps=f*f*bkTop.z;sky=g*g*bkTop.w;}}
      irradiance=lamps*bkLamp+sky*bkSky;iblIrradiance=vec3(0.);
      irradiance*=pow(dot(irradiance,vec3(.3333))+.03,-.24);   // as an eye gets used to a dim corner
      float lit=dot(irradiance,vec3(.3333));radiance*=min(1.,.12+lit*.45);   // no mirrored sky in dark corners
     }`)};
   m.customProgramCacheKey=()=>beforeKey+(here()?paint?'|baked-paint':'|baked':'');m.needsUpdate=true;
  }
 }
 /** On while the flat is shown; `y` — the height of its floor, `inside` — seen from within. */
 function show(on,inside=false,y=U.bkFloorY.value){U.bkOn.value=on&&current?1:0;own.bkOn.value=inside?U.bkOn.value:0;U.bkFloorY.value=y}
 /** Inside or out: the building's surfaces change their shaders. */
 function enter(on){if(within===on)return;within=on;for(const m of building)m.needsUpdate=true}
 /** Strength of the lamps (0–1, evening) and of the sky's light in the windows (its colour). */
 function level(lamps,sky,gain){U.bkLamp.value.setScalar(lamps*gain);U.bkSky.value.copy(sky)}
 return {load,patch,enter,patchBuilding:list=>patchMaterials(list,own),show,level,uniforms:U,get on(){return U.bkOn.value>0},get able(){return able}};
}
