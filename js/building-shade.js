// Soft shade around the building, counted ahead (tools/exterior/shade.py): how much sky, lit ground and walls every point of the
// air sees, in cells of 35 cm. Dims only the light from all sides (sky, bounce), so the courtyard, the terrace and the ground at the
// foot of the walls get their depth at any hour, and so do the stone and copper of the facade (recesses, columns, belts); the sun and its shadows stay live. One texture lookup.
import * as THREE from 'three';
import {facadeMirror} from './facade-light.js';

const DIR='assets/exterior/shade',U={shadeOn:{value:0},shadeMap:{value:null},shadeMin:{value:new THREE.Vector3()},shadeSize:{value:new THREE.Vector3(1,1,1)}};
const HEAD=`uniform float shadeOn;uniform highp sampler3D shadeMap;uniform vec3 shadeMin,shadeSize;
 float buildingShade(vec3 p,vec3 n){   // 1 — as open as a free-standing wall, roof or lawn
  vec3 c=(p+n*.38-shadeMin)/shadeSize,e=min(c,1.-c);float in_=smoothstep(0.,.06,min(e.x,e.z))*step(0.,1.-c.y);
  if(shadeOn<=0.||in_<=0.)return 1.;
  float open=texture(shadeMap,vec3(c.xz,max(c.y,.006))).r*.8/(.3625+.1375*n.y);
  return mix(1.,clamp(open,.12,1.),in_*shadeOn);
 }`;
U.shadeMap.value=new THREE.Data3DTexture(new Uint8Array([255]),1,1,1);U.shadeMap.value.format=THREE.RedFormat;U.shadeMap.value.needsUpdate=true;

/** Loads the shade; until then, and with an open floor, nothing changes. */
export async function loadBuildingShade(){
 const [m,b]=await Promise.all([fetch(DIR+'.json').then(r=>r.json()),fetch(DIR+'.webp').then(r=>r.blob()).then(b=>createImageBitmap(b,{colorSpaceConversion:'none'}))]);
 const [nx,ny,nz]=m.size,W=b.width,out=new Uint8Array(nx*ny*nz),c=document.createElement('canvas');c.width=W;c.height=nz;
 const g=c.getContext('2d',{willReadFrequently:true});
 for(let row=0;row*m.perRow<ny;row++){   // a strip at a time: the whole picture would take 40 MB on a phone
  g.drawImage(b,0,-row*nz);const d=g.getImageData(0,0,W,nz).data;
  for(let k=0;k<m.perRow&&row*m.perRow+k<ny;k++){let o=(row*m.perRow+k)*nz*nx;for(let z=0;z<nz;z++)for(let x=0,i=(z*W+k*nx)*4;x<nx;x++,i+=4)out[o++]=d[i]}
 }
 b.close();
 const t=new THREE.Data3DTexture(out,nx,nz,ny);t.format=THREE.RedFormat;t.minFilter=t.magFilter=THREE.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;
 U.shadeMap.value.dispose();U.shadeMap.value=t;U.shadeMin.value.fromArray(m.min);U.shadeSize.value.set(nx,ny,nz).multiplyScalar(m.cell);U.shadeOn.value=ready=1;
}
let ready=0;
/** Off while a floor is cut open: the cells inside the flats are dark. */
export function showBuildingShade(on){U.shadeOn.value=on?ready:0;facadeMirror.value=on?1:0}

/** Materials that take the shade. Before their shaders are built. */
export function shadeMaterials(list,deep=1){   // deep: how strongly recesses darken
 for(const m of list){
  if(!m.isMeshStandardMaterial||m.alphaTest>0||m.userData.shaded)continue;m.userData.shaded=true;
  const before=m.onBeforeCompile,key=m.customProgramCacheKey(),glass=/STEKLO/.test(m.name||'');
  m.onBeforeCompile=(sh,r)=>{before.call(m,sh,r);Object.assign(sh.uniforms,U);
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+HEAD).replace('#include <aomap_fragment>',`{
    float bs=buildingShade((vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition,inverseTransformDirection(normal,viewMatrix));${deep===1?'':`bs=pow(bs,${deep.toFixed(2)});`}
    reflectedLight.indirectDiffuse*=pow(vec3(bs),vec3(.92,1.,1.1));   // light left in a corner has met warm stone
    ${glass?'':'reflectedLight.indirectSpecular*=bs;'}
   }
   #include <aomap_fragment>`)};
  m.customProgramCacheKey=()=>key+'|shade'+deep;m.needsUpdate=true;
 }
}
