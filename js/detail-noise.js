// One small tileable noise texture shared by the mountains and the ground (built once, no download):
// R = soft fractal noise, G and B = its slope along u and v (0.5 = flat), A = ridged noise (sharp lines: gullies, ribs).
import * as THREE from 'three';

let texture;
export function detailNoise(){
 if(texture)return texture;
 const N=512;let seed=40417;const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
 const soft=new Float32Array(N*N),ridge=new Float32Array(N*N);
 let sumS=0,sumR=0;
 for(let p=4,a=.5;p<=256;p*=2,a*=.55){   // p cells across the tile; every octave tiles
  const grid=new Float32Array(p*p).map(rand),k=p/N;sumS+=a;sumR+=a;
  for(let y=0;y<N;y++){
   const fy=y*k,iy=Math.floor(fy),ty=fy-iy,v=ty*ty*ty*(ty*(ty*6-15)+10),r0=(iy%p)*p,r1=((iy+1)%p)*p;
   for(let x=0;x<N;x++){
    const fx=x*k,ix=Math.floor(fx),tx=fx-ix,u=tx*tx*tx*(tx*(tx*6-15)+10),x0=ix%p,x1=(ix+1)%p;
    const top=grid[r0+x0]+(grid[r0+x1]-grid[r0+x0])*u,bottom=grid[r1+x0]+(grid[r1+x1]-grid[r1+x0])*u,n=top+(bottom-top)*v;
    soft[y*N+x]+=a*n;ridge[y*N+x]+=a*(1-Math.abs(2*n-1));
   }
  }
 }
 const data=new Uint8Array(N*N*4),at=(x,y)=>soft[((y+N)%N)*N+(x+N)%N]/sumS;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=y*N+x,j=i*4;
  data[j]=255*soft[i]/sumS;
  data[j+1]=THREE.MathUtils.clamp(127.5+(at(x+1,y)-at(x-1,y))*1500,0,255);
  data[j+2]=THREE.MathUtils.clamp(127.5+(at(x,y+1)-at(x,y-1))*1500,0,255);
  data[j+3]=255*ridge[i]/sumR;
 }
 texture=new THREE.DataTexture(data,N,N,THREE.RGBAFormat);
 texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;
 texture.generateMipmaps=true;texture.anisotropy=8;texture.needsUpdate=true;
 return texture;
}

// Lawns, dry patches, trodden soil and fine grain on the flat ground, from the world position: no tiling to see from
// above. The material keeps its own colour (time of day) and vertex colours; this only varies them.
export function groundDetail(material){
 material.customProgramCacheKey=()=>'domra-ground-2';
 material.onBeforeCompile=shader=>{
  shader.uniforms.uNoise={value:detailNoise()};
  shader.vertexShader='varying vec3 vGround;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vGround=(modelMatrix*vec4(transformed,1.)).xyz;');
  shader.fragmentShader='varying vec3 vGround;\nuniform sampler2D uNoise;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 gp=vGround.xz;
 float far1=texture2D(uNoise,gp/610.).r,mid1=texture2D(uNoise,gp/170.+.3).r,near1=texture2D(uNoise,gp/41.+.6).r,grain=texture2D(uNoise,gp/7.3).a;
 vec3 lawn=diffuseColor.rgb*vec3(.63,.645,.52);
 vec3 dry=diffuseColor.rgb*vec3(.91,.82,.65),soil=diffuseColor.rgb*vec3(.98,.82,.72);
 vec3 mixed=mix(lawn,dry,smoothstep(.44,.56,far1*.5+mid1*.5)*.8);
 mixed=mix(mixed,soil,smoothstep(.51,.60,mid1*.45+near1*.55)*.75);
 diffuseColor.rgb=mixed*(.42+.70*near1+.42*grain);`);
 };
 return material;
}

// Ground layers (lawn 0, sidewalks 1, streets 2, footpaths 3, parking 4, its lines 5) lie 1–3 cm apart. From a flat's window the
// near plane is 10 cm and the depth buffer cannot tell them apart 100 m away: roads flickered (owner, 2026-12-22). The offset is
// counted in depth steps, so the order holds at any distance and is invisible up close.
export function groundLayer(material,n){return Object.assign(material,{polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-2*n,userData:{...material.userData,groundLayer:n}})}
