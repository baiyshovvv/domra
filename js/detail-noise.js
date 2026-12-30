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
 material.customProgramCacheKey=()=>'domra-ground-6';
 material.onBeforeCompile=shader=>{
  shader.uniforms.uNoise={value:detailNoise()};
  shader.vertexShader='varying vec3 vGround;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vGround=(modelMatrix*vec4(transformed,1.)).xyz;');
  shader.fragmentShader='varying vec3 vGround;\nuniform sampler2D uNoise;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 gp=vGround.xz;
 float far1=texture2D(uNoise,gp/610.).r,mid1=texture2D(uNoise,gp/170.+.3).r,near1=texture2D(uNoise,gp/41.+.6).r,grain=texture2D(uNoise,gp/7.3).a;
 vec3 lawn=diffuseColor.rgb*vec3(.63,.645,.52);
 vec3 dry=diffuseColor.rgb*vec3(.91,.82,.65),soil=diffuseColor.rgb*vec3(.98,.82,.72);
 vec3 mixed=mix(lawn,dry,smoothstep(.44,.56,far1*.5+mid1*.5)*.8);
 mixed=mix(mixed,soil,smoothstep(.485,.575,mid1*.45+near1*.55)*.8);
 // Keep the planted ground around DOMRA green; retain dusty variation farther into the district.
 float planted=1.0-smoothstep(2.0,40.0,length(max(abs(gp)-vec2(46.,55.),0.))+(near1-.5)*70.);
 float clump=texture2D(uNoise,gp/2.3+.2).r,wild=texture2D(uNoise,gp/13.+.8).r;
 vec3 garden=diffuseColor.rgb*mix(vec3(.64,.77,.50),vec3(.88,.88,.66),smoothstep(.42,.58,mid1*.55+near1*.45))*(.56+.56*near1+.36*grain);
 diffuseColor.rgb=mix(mixed*(.42+.70*near1+.42*grain),garden,planted)*(.40+.62*clump+.56*wild);`);
 };
 return material;
}

// Ground layers (lawn 0, sidewalks 1, streets 2, footpaths 3, parking 4, its lines 5) lie 1–3 cm apart. From a flat's window the
// near plane is 10 cm and the depth buffer cannot tell them apart 100 m away: roads flickered (owner, 2026-12-22). The offset is
// counted in depth steps, so the order holds at any distance and is invisible up close.
export function groundLayer(material,n){return Object.assign(material,{polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-2*n,userData:{...material.userData,groundLayer:n}})}

let asphaltCache,shadowTexCache;
// Shared 512x512 procedural fine-grain asphalt map + roughnessMap (0.85–0.95).
export function asphaltTextures(){
 if(asphaltCache)return asphaltCache;
 const S=512;let s=8191;const r=()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296};
 const mc=document.createElement('canvas');mc.width=mc.height=S;const mg=mc.getContext('2d');
 const rc=document.createElement('canvas');rc.width=rc.height=S;const rg=rc.getContext('2d');
 mg.fillStyle='#575552';mg.fillRect(0,0,S,S);
 rg.fillStyle='#e2e2e2';rg.fillRect(0,0,S,S);
 for(let i=0;i<36;i++){
  const x=r()*S,y=r()*S,rad=30+r()*80,dark=r()<.5;
  // Soft-edged and wrapped round the tile: hard discs showed as a pattern of circles on the driveway.
  for(const dx of [-S,0,S])for(const dy of [-S,0,S]){
   const X=x+dx,Y=y+dy;if(X+rad<0||X-rad>S||Y+rad<0||Y-rad>S)continue;
   const gr=mg.createRadialGradient(X,Y,0,X,Y,rad),c=dark?'36,35,33':'112,109,104';
   gr.addColorStop(0,`rgba(${c},.09)`);gr.addColorStop(1,`rgba(${c},0)`);mg.fillStyle=gr;mg.fillRect(X-rad,Y-rad,2*rad,2*rad);
  }
  rg.fillStyle=dark?'rgba(216,216,216,0.22)':'rgba(242,242,242,0.22)';
  rg.beginPath();rg.arc(x,y,rad,0,Math.PI*2);rg.fill();
 }
 for(let i=0;i<7500;i++){
  const x=r()*S,y=r()*S,sz=1+r()*1.8,v=54+Math.floor(r()*46),rv=217+Math.floor(r()*26);
  mg.fillStyle=`rgb(${v+2},${v+1},${v-1})`;mg.fillRect(x,y,sz,sz);
  rg.fillStyle=`rgb(${rv},${rv},${rv})`;rg.fillRect(x,y,sz,sz);
 }
 const map=new THREE.CanvasTexture(mc);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(.16,.16);map.anisotropy=4;
 const roughnessMap=new THREE.CanvasTexture(rc);roughnessMap.wrapS=roughnessMap.wrapT=THREE.RepeatWrapping;roughnessMap.repeat.set(.16,.16);roughnessMap.anisotropy=4;
 return (asphaltCache={map,roughnessMap});
}

// Shared soft radial contact shadow texture (256x256, baked gradient, 0 lights).
export function contactShadowTexture(){
 if(shadowTexCache)return shadowTexCache;
 const S=256,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');
 const gr=g.createRadialGradient(S/2,S/2,S*.12,S/2,S/2,S*.5);
 gr.addColorStop(0,'rgba(16,20,22,0.58)');
 gr.addColorStop(.52,'rgba(16,20,22,0.32)');
 gr.addColorStop(.82,'rgba(16,20,22,0.10)');
 gr.addColorStop(1,'rgba(16,20,22,0)');
 g.fillStyle=gr;g.fillRect(0,0,S,S);
 shadowTexCache=new THREE.CanvasTexture(c);shadowTexCache.colorSpace=THREE.SRGBColorSpace;
 return shadowTexCache;
}
