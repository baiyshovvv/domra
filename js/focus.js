// Focus mode of the Apartment Explorer: the chosen apartment sharp, the rest of its floor a soft, slightly darker background.
// - Darkening is done by the building shader itself (explorer.js `maskShader`, the top-down mask of the other apartments).
// - The blur is one screen pass: the scene is drawn into a buffer with its depth; each pixel's world position, rebuilt from
//   the depth, is tested against the same mask, and only those pixels are blurred (≈2 px). The chosen apartment, the facade,
//   the other floors and the page itself are never blurred, and nothing is blurred with CSS.
// - The chosen apartment's wall tops (`setEdges`) are drawn after that pass in a scene of their own: sharp and not tone-mapped.
// - Light variant: no buffer and no blur, only the darkening. `?focus=lite` forces it; it also takes over for the rest of the
//   visit when frames run slower than ~22 FPS with the blur on (the loop is capped at 30).
import * as THREE from 'three';

export function createFocus(renderer,mask){
 const lite=/[?&]focus=lite\b/.test(location.search);let active=false,blur=!lite,edges=null;
 const overlay=new THREE.Scene();
 const rt=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,samples:4,depthTexture:new THREE.DepthTexture(1,1)});
 const pass=new THREE.ShaderMaterial({
  uniforms:{tColor:{value:rt.texture},tDepth:{value:rt.depthTexture},px:{value:new THREE.Vector2()},invProj:{value:new THREE.Matrix4()},camWorld:{value:new THREE.Matrix4()},
   domraMask:mask.tex,domraMaskBox:mask.box,domraMaskBand:mask.band},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`uniform sampler2D tColor,tDepth,domraMask;uniform vec2 px;uniform mat4 invProj,camWorld;uniform vec4 domraMaskBox;uniform vec2 domraMaskBand;varying vec2 vUv;
   void main(){
    float d=texture2D(tDepth,vUv).r;vec4 c=texture2D(tColor,vUv);
    if(d<1.){vec4 v=invProj*vec4(vec3(vUv,d)*2.-1.,1.);vec3 w=(camWorld*(v/v.w)).xyz;vec2 t=(w.xz-domraMaskBox.xy)/domraMaskBox.zw;
     if(w.y>domraMaskBand.x&&w.y<domraMaskBand.y&&all(greaterThan(t,vec2(0.)))&&all(lessThan(t,vec2(1.)))&&texture2D(domraMask,t).r>.5){
      vec2 a=vec2(px.x,0.)*2.,b=vec2(0.,px.y)*2.;   // 1-2-1 kernel, taps 2 px apart: a soft ≈2 px blur
      c=(4.*c+2.*(texture2D(tColor,vUv+a)+texture2D(tColor,vUv-a)+texture2D(tColor,vUv+b)+texture2D(tColor,vUv-b))
       +texture2D(tColor,vUv+a+b)+texture2D(tColor,vUv+a-b)+texture2D(tColor,vUv-a+b)+texture2D(tColor,vUv-a-b))/16.;}}
    gl_FragColor=c;gl_FragDepth=d;   // the scene's depth, so the wall-top lines drawn next are hidden where they should be
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
  depthTest:true,depthWrite:true,depthFunc:THREE.AlwaysDepth});
 const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),pass);quad.frustumCulled=false;
 const quadScene=new THREE.Scene();quadScene.add(quad);
 const size=new THREE.Vector2();let last=0,since=0,sum=0,count=0,slow=0;

 // Average frame interval over 2 s windows, after a 3 s warm-up (the apartment loads and its shaders compile then);
 // hitches and pauses (>250 ms) and hidden pages are ignored; two slow windows in a row switch the blur off.
 function watch(){
  const now=performance.now(),dt=now-last;last=now;
  if(!blur||document.hidden||dt>250||now-since<3000)return;
  sum+=dt;count++;if(sum<2000)return;
  slow=sum/count>45?slow+1:0;
  if(slow>=2){blur=false;rt.dispose();console.info(`DOMRA: focus blur off, darkening only (${(sum/count).toFixed(0)} ms/frame)`)}
  sum=count=0;
 }
 // Called by the stage instead of its own render while the focus is on; false = not on, render as usual.
 function render(scene,camera){
  if(!active)return false;
  mask.dim.value=blur?.56:.8;   // −20 % on screen: the buffer is linear (before tone mapping), the screen is not
  const info=renderer.info;info.reset();info.autoReset=false;
  renderer.getDrawingBufferSize(size);
  if(blur){
   if(rt.width!==size.x||rt.height!==size.y)rt.setSize(size.x,size.y);
   renderer.setRenderTarget(rt);renderer.render(scene,camera);renderer.setRenderTarget(null);
   pass.uniforms.px.value.set(1/size.x,1/size.y);pass.uniforms.invProj.value.copy(camera.projectionMatrixInverse);pass.uniforms.camWorld.value.copy(camera.matrixWorld);
   renderer.render(quadScene,camera);
  }else renderer.render(scene,camera);
  if(edges){edges.material.resolution.copy(size).divideScalar(renderer.getPixelRatio());   // line width in screen points, the same at any sharpness
   const ac=renderer.autoClear;renderer.autoClear=false;renderer.render(overlay,camera);renderer.autoClear=ac}
  info.autoReset=true;watch();return true;
 }
 function setEdges(line){
  if(edges){overlay.remove(edges);edges.geometry.dispose();edges.material.dispose()}
  edges=line;if(line)overlay.add(line);
 }
 // Quality tier (js/quality.js): the blur is used on Desktop only; the darkening and the lines stay on every tier.
 function setBlur(on){blur=on&&!lite;slow=sum=count=0;if(!blur)rt.dispose()}
 function setActive(on){active=on;last=since=performance.now();sum=count=slow=0}
 /** The buffer the next focus frame is drawn to (for warming shaders up). */
 const target=()=>active&&blur?rt:null;
 return {target,render,setEdges,setActive,setBlur,overlay,get active(){return active},get blur(){return blur},get edges(){return edges?edges.geometry.attributes.instanceStart.count:0}};
}
