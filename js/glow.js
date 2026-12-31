// Soft glow round everything bright in the evening: lit windows, lamps, garlands, the lamp shades of a flat.
// The finished picture is copied, its brightest parts are blurred over five sizes and laid back over it. No shader of the scene
// changes and edges stay as smooth as they were; by day nothing here runs. Not in the tier «Лёгкий».
import * as THREE from 'three';

const VERT='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
export function createGlow(renderer){
 const size=new THREE.Vector2(),zero=new THREE.Vector2(),scene=new THREE.Scene(),camera=new THREE.Camera();
 const material=(uniforms,fragmentShader,more={})=>new THREE.ShaderMaterial({uniforms,vertexShader:VERT,fragmentShader:'varying vec2 vUv;uniform sampler2D map;uniform vec2 px;\n'+fragmentShader,depthTest:false,depthWrite:false,toneMapped:false,...more});
 const u=()=>({map:{value:null},px:{value:new THREE.Vector2()}});
 // Warm light glows from a lower brightness than white: snow, clouds and pale stone must not.
 const bright=material({...u(),low:{value:.7}},`uniform float low;
  vec4 lit(vec2 o){vec3 c=texture2D(map,vUv+o*px).rgb;float l=max(c.r,max(c.g,c.b)),w=max(smoothstep(.05,.24,c.r-c.b),smoothstep(.95,1.,l)*.6);
   c*=smoothstep(low,1.,l)*w;return vec4(c,1.)/(1.+max(c.r,c.g));}   // one hot pixel weighs less: far lamps do not flicker
  void main(){vec4 s=lit(vec2(-1.,-1.))+lit(vec2(1.,-1.))+lit(vec2(-1.,1.))+lit(vec2(1.,1.));gl_FragColor=vec4(s.rgb/s.a,1.);}`);
 const down=material(u(),`void main(){vec3 c=texture2D(map,vUv).rgb*4.;
  for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,i==0||i==2?-1.:1.);c+=texture2D(map,vUv+o*px).rgb;}gl_FragColor=vec4(c/8.,1.);}`);
 const up=material({...u(),k:{value:1}},`uniform float k;void main(){vec3 c=vec3(0.);
  for(int i=0;i<4;i++){float s=i<2?-1.:1.,t=i==0||i==2?-1.:1.;c+=texture2D(map,vUv+vec2(s,t)*px*.5).rgb*2.;c+=texture2D(map,vUv+(i<2?vec2(s,0.)*float(1):vec2(0.,s))*px*(t)).rgb;}
  gl_FragColor=vec4(c/12.*k,1.);}`,{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor});
 const lay=material({...u(),k:{value:1}},'uniform float k;void main(){gl_FragColor=vec4(clamp(texture2D(map,vUv).rgb*k,0.,1.),0.);}',
  {blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcColorFactor});   // screen: never burns out to white
 const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),bright);quad.frustumCulled=false;scene.add(quad);
 let copy=null,levels=[],on=true,strength=0,inside=false;
 function fit(){
  renderer.getDrawingBufferSize(size);if(copy?.image.width===size.x&&copy.image.height===size.y)return;
  free();copy=new THREE.FramebufferTexture(size.x,size.y);copy.minFilter=copy.magFilter=THREE.LinearFilter;copy.generateMipmaps=false;
  for(let i=0,w=size.x/4,h=size.y/4;i<5;i++,w/=2,h/=2)levels.push(new THREE.WebGLRenderTarget(Math.max(2,Math.round(w)),Math.max(2,Math.round(h)),{type:THREE.HalfFloatType,depthBuffer:false}));
 }
 function free(){copy?.dispose();copy=null;levels.forEach(l=>l.dispose());levels=[]}
 function pass(m,from,to,w,h){quad.material=m;m.uniforms.map.value=from;m.uniforms.px.value.set(1/w,1/h);renderer.setRenderTarget(to);renderer.render(scene,camera)}
 // The finished picture kept for `stage.patch` (js/scene.js).
 const same=material(u(),'void main(){gl_FragColor=texture2D(map,vUv);}');let kept=null;
 function keep(){
  renderer.getDrawingBufferSize(size);
  if(kept?.image.width!==size.x||kept.image.height!==size.y){kept?.dispose();kept=new THREE.FramebufferTexture(size.x,size.y);kept.minFilter=kept.magFilter=THREE.NearestFilter;kept.generateMipmaps=false}
  renderer.setRenderTarget(null);renderer.copyFramebufferToTexture(zero,kept);
 }
 const putBack=()=>pass(same,kept,null,1,1);
 /** The glow of the last whole picture once more, over a part of it drawn anew. */
 const again=()=>{if(on&&strength>=.02&&levels.length)pass(lay,levels[0].texture,null,1,1)};
 /** After the picture is drawn to the canvas. */
 function draw(){
  if(!on||strength<.02)return;
  fit();const auto=renderer.autoClear,due=renderer.shadowMap.needsUpdate;renderer.shadowMap.needsUpdate=false;renderer.autoClear=false;
  renderer.setRenderTarget(null);renderer.copyFramebufferToTexture(zero,copy);
  bright.uniforms.low.value=inside?.86:.66;pass(bright,copy,levels[0],size.x,size.y);
  for(let i=1;i<levels.length;i++)pass(down,levels[i-1].texture,levels[i],levels[i-1].width,levels[i-1].height);
  for(let i=levels.length-1;i>0;i--){up.uniforms.k.value=.85;pass(up,levels[i].texture,levels[i-1],levels[i].width,levels[i].height)}
  lay.uniforms.k.value=strength*(inside?.22:.34);pass(lay,levels[0].texture,null,1,1);
  renderer.autoClear=auto;renderer.shadowMap.needsUpdate=due;
 }
 /** Builds its shaders, behind the loading screen. */
 function warm(){const k=strength;strength=Math.max(k,.02);draw();strength=k}
 return {draw,warm,keep,putBack,again,setOn(v){on=v;if(!v)free()},set(k,indoors){strength=k;inside=indoors}};
}
