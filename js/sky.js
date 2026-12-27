// Sky for the 3D scene.
// createSkyDome(): a sky sphere behind everything, drawn after the solid objects so its clouds are not worked out where
// something covers them, coloured by the real view
// direction, so its horizon always sits on the 3D horizon. At the horizon it turns into exactly
// the scene fog colour (mixed at the same point of the shader as three.js fog), so the fogged
// ground, the mountain haze and the sky meet without a seam at every hour.
// Clouds are a fixed (seeded) noise texture projected onto a flat cloud layer: they shrink and
// flatten towards the horizon by perspective, are lit on the sun side and darker underneath.
// createSky(): the 2D canvas behind the WebGL canvas, now only a plain gradient seen while loading.
import * as THREE from 'three';

const col=c=>new THREE.Color(c);
const mix=(a,b,t)=>col(a).lerp(col(b),THREE.MathUtils.clamp(t,0,1));
const smooth=(e0,e1,x)=>THREE.MathUtils.smoothstep(x,e0,e1);
function rng(seed){return ()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}}

// Tileable fractal value noise, built once: R = cloud shapes, G = fine detail / warp.
function buildCloudTexture(){
 const N=256,r=rng(20260615),grid=new Float32Array(N*N);for(let i=0;i<grid.length;i++)grid[i]=r();
 // One octave of smooth value noise with period p cells (p divides N, so it tiles), added in place.
 const acc=new Float32Array(N*N*2),sw=new Float32Array(N);
 function octave(p,amp,ch,ox,oy){
  const step=p/N,m=p-1;
  for(let x=0;x<N;x++){const f=(x+ox)*step,t=f-Math.floor(f);sw[x]=t*t*(3-2*t)}
  for(let y=0;y<N;y++){
   const fy=(y+oy)*step,yi=Math.floor(fy),ty=fy-yi,v=ty*ty*(3-2*ty),r0=(yi&m)*N,r1=((yi+1)&m)*N;
   for(let x=0;x<N;x++){
    const xi=Math.floor((x+ox)*step),x0=xi&m,x1=(xi+1)&m,u=sw[x];
    const a=grid[r0+x0]+(grid[r0+x1]-grid[r0+x0])*u,b=grid[r1+x0]+(grid[r1+x1]-grid[r1+x0])*u;
    acc[(y*N+x)*2+ch]+=amp*(a+(b-a)*v);
   }
  }
 }
 // R: cloud shapes (6 octaves from 4 cells), G: fine detail / warp (4 octaves from 16 cells).
 let n0=0,n1=0;
 for(let o=0,p=4,a=.5;o<6;o++,p*=2,a*=.5){octave(p,a,0,0,0);n0+=a}
 for(let o=0,p=16,a=.5;o<4;o++,p*=2,a*=.5){octave(p,a,1,97,31);n1+=a}
 const data=new Uint8Array(N*N*4);
 for(let i=0;i<N*N;i++){data[i*4]=255*acc[i*2]/n0;data[i*4+1]=255*acc[i*2+1]/n1;data[i*4+3]=255}
 const tex=new THREE.DataTexture(data,N,N,THREE.RGBAFormat);
 tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.magFilter=THREE.LinearFilter;tex.minFilter=THREE.LinearMipmapLinearFilter;
 tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true;
 return tex;
}

const vertexShader=/* glsl */`
varying vec3 vDir;
void main(){
 vDir=position;
 // Rotation only: the sky is infinitely far, it never moves with the camera position.
 gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
 gl_Position.z=gl_Position.w;   // on the far plane: behind everything
}`;

const fragmentShader=/* glsl */`
uniform vec3 uZenith,uMid,uLow,uWarmCol,uSunCol,uSunDir,uCloudLit,uCloudShade;
uniform float uWarm,uNight,uCloudAlpha,uGlow;
uniform sampler2D uClouds;
uniform vec3 fogColor;
varying vec3 vDir;
#include <common>
#include <dithering_pars_fragment>
float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float clouds(vec2 p){
 vec2 w=texture2D(uClouds,p*.31+.13).gg-.5;            // domain warp: soft, wind-drawn shapes
 p+=w*.09;
 return texture2D(uClouds,p).r*.74+texture2D(uClouds,p*2.3+.41).g*.15+texture2D(uClouds,p*5.9+.77).g*.075+texture2D(uClouds,p*14.3+.19).g*.035;
}
void main(){
 vec3 d=normalize(vDir);float h=d.y;
 // Gradient by elevation angle: haze colour at the horizon, clearer blue, deep zenith.
 vec3 sky=mix(uLow,uMid,smoothstep(.0,.09,h));       // haze only in a narrow band
 sky=mix(sky,uZenith,smoothstep(.22,1.,h));
 // Sun glow and the warm band along the horizon on the sun's side (golden hour, dusk).
 float cs=max(dot(d,uSunDir),0.);
 vec2 sunXZ=normalize(uSunDir.xz+vec2(1e-4));
 float side=dot(normalize(d.xz+vec2(1e-4)),sunXZ)*.5+.5;
 sky=mix(sky,uWarmCol,uWarm*exp(-max(h,0.)*13.)*(.25+.75*side*side));
 sky+=uSunCol*uGlow*(.12*pow(cs,12.)+.35*pow(cs,90.)+.9*pow(cs,1500.));
 // The sun's disc at its real position (js/sun.js), drawn ~2x its true 0.53° so it reads on a phone screen.
 sky+=uSunCol*uGlow*2.2*smoothstep(.99975,.99988,cs);
 // Faint stars.
 if(uNight>.01){
  vec3 q=floor(d*1500.);float s=hash(q);
  sky+=vec3(.75,.8,1.)*uNight*step(.9993,s)*(s-.9993)*1100.*smoothstep(.03,.3,h);
 }
 // Clouds on a flat layer: perspective makes them smaller and flatter towards the horizon.
 if(h>.0){
  vec2 p=d.xz/(h+.16)*.17;   // the layer bends down with the Earth: clouds near the horizon stay heaps, not streaks
  float c=clouds(p);
  // ~30% cover overhead, sparser towards the horizon where perspective would stack them up.
  float lo=.455+.09*(1.-smoothstep(.02,.30,h));
  float a=smoothstep(lo,lo+.13,c);
  if(a>0.){
   // Volume from two samples towards the sun: where the cloud gets denser towards the sun,
   // this side faces away from it and is in shade; thick cores are darker (cloud bases).
   float s1=clouds(p+sunXZ*.02),s2=clouds(p+sunXZ*.06);
   float lit=clamp(.70+(c-s1)*6.+(c-s2)*4.,0.,1.);
   float core=smoothstep(.58,.86,c);
   vec3 cc=mix(uCloudShade,uCloudLit,lit*(1.-.4*core));
   cc+=uSunCol*uGlow*pow(cs,10.)*(1.-a)*.8;              // bright rims around the sun
   float fade=smoothstep(.01,.12,h);                       // thin out into the horizon haze
   sky=mix(sky,cc,a*fade*uCloudAlpha);
  }
 }
 gl_FragColor=vec4(sky,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 // Same place and colour as three.js fog, so the horizon equals the fogged ground exactly.
 gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,1.-smoothstep(-.01,.045,h));
 #include <dithering_fragment>
}`;

export function createSkyDome(fogColor){
 const uniforms={
  uZenith:{value:new THREE.Color()},uMid:{value:new THREE.Color()},uLow:{value:new THREE.Color()},
  uWarmCol:{value:new THREE.Color()},uSunCol:{value:new THREE.Color()},uSunDir:{value:new THREE.Vector3(0,1,0)},
  uCloudLit:{value:new THREE.Color()},uCloudShade:{value:new THREE.Color()},
  uWarm:{value:0},uNight:{value:0},uCloudAlpha:{value:1},uGlow:{value:1},
  uClouds:{value:buildCloudTexture()},
  ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog)   // fogColor is filled in by three.js, in the right colour space
 };
 const material=new THREE.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:THREE.BackSide,depthWrite:false,toneMapped:false,dithering:true,fog:true});
 const mesh=new THREE.Mesh(new THREE.SphereGeometry(1,48,24),material);
 mesh.renderOrder=1;mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.castShadow=mesh.receiveShadow=false;
 // sunDir: real sun direction (scene axes); colours are the time-of-day palette strings.
 function update(sunDir,skyColor,horizonColor,sunColor){
  const elevation=THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(sunDir.y,-1,1)));
  const day=smooth(-6,8,elevation),warm=smooth(-10,-5,elevation)*(1-smooth(2,22,elevation)),night=1-smooth(-13,-4,elevation);
  const low=fogColor.clone();
  uniforms.uLow.value.copy(low);
  uniforms.uMid.value.copy(mix(skyColor,'#86acd6',.12*day)).lerp(low,.08*(1-warm));
  uniforms.uZenith.value.copy(mix(skyColor,'#1d3b70',.42*day+.25*(1-day)));
  uniforms.uWarmCol.value.copy(mix(horizonColor,'#f3b884',.65));
  uniforms.uSunCol.value.copy(col(sunColor));
  uniforms.uSunDir.value.copy(sunDir).normalize();
  uniforms.uWarm.value=warm*.75;uniforms.uNight.value=night;
  uniforms.uGlow.value=smooth(-8,0,elevation)*(.45+.4*warm);
  uniforms.uCloudLit.value.copy(mix('#ffffff','#ffdcbb',warm)).lerp(col('#46536e'),1-day);
  uniforms.uCloudShade.value.copy(mix('#aab7c9','#8a88a6',warm)).lerp(col('#1c2639'),1-day);
  uniforms.uCloudAlpha.value=.84*day+.35*(1-day);
 }
 return {mesh,update};
}

export function createSky(skyCanvas){
 const ctx=skyCanvas.getContext('2d',{alpha:false});
 let last='';
 // Only visible before the first WebGL frame: a plain gradient in the palette colours.
 function render(dateKey,hour,elevation,top,horizon){
  const key=top+horizon;if(key===last)return;last=key;
  skyCanvas.width=16;skyCanvas.height=256;
  const g=ctx.createLinearGradient(0,0,0,256);g.addColorStop(0,top);g.addColorStop(1,horizon);
  ctx.fillStyle=g;ctx.fillRect(0,0,16,256);
 }
 return {render};
}
