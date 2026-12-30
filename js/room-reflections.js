// Reflections inside a flat: parquet, copper, worktops and lamps mirror the room itself, not the sky of js/scene.js.
// The room is drawn once into a small cube from its middle, when one steps in and when the light has changed. Only the mirrored
// part of the light changes; the soft light from all sides stays from the sky, so walls and shades keep their brightness.
// Which flat has it: `reflections` in the finish of its lighting file — `at` [x, y] the point, `box` [x0, y0, x1, y1] the room, source mm.
import * as THREE from 'three';

const SIZE=256;   // as the sky's: the size of the map is part of every shader
// How strongly a surface mirrors the room, and which share of its roughness counts for that. Lacquered wood shows windows as
// soft streaks (in that room only); its own roughness stays for the lamps, or each of them would leave a glaring spot on the floor.
const GLOSS={floor:[2,.42],'interior-walnut':[1.3,.5]};
const LOOKUP='vec4 envMapColor = textureCubeUV( envMap, reflectVec, roughness );\n\t\t\treturn envMapColor.rgb * envMapIntensity;';

export function createRoomReflections({renderer,scene}){
 const on={value:0},map={value:null},at={value:new THREE.Vector3()},lo={value:new THREE.Vector3()},hi={value:new THREE.Vector3()};
 const chunk=THREE.ShaderChunk.envmap_physical_pars_fragment,able=chunk.includes(LOOKUP);
 // Inside the box the mirrored ray is followed to the wall it meets, so a window shows where it stands (box projection).
 const patched='uniform float roomOn;uniform sampler2D roomMap;uniform vec3 roomAt,roomLo,roomHi;uniform vec2 roomGloss;\n'+chunk.replace(LOOKUP,`if(roomOn>.5){
   vec2 gloss=vec2(1.);float soft=0.;
   vec3 rp=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition;
   if(all(greaterThan(rp,roomLo-.05))&&all(lessThan(rp,roomHi+.05))){
    vec3 far=max((roomHi-rp)/reflectVec,(roomLo-rp)/reflectVec);
    reflectVec=normalize(rp+reflectVec*max(min(far.x,min(far.y,far.z)),.05)-roomAt);gloss=roomGloss;
   }else if(roughness<.12)soft=.34;   // a mirror in another room: only the light, not the living room
   vec3 seen=pow(textureCubeUV(roomMap,reflectVec,max(roughness*gloss.y,soft)).rgb,vec3(2.2));   // drawn as for the screen: back to light
   seen*=1.25/(1.12-min(seen,vec3(.96)))*.8;
   return seen*mix(envMapIntensity,1.,.5)*gloss.x;
  }
  ${LOOKUP}`);
 let cube=null,pmrem=null,target=null,room=null,key='',side=6;

 /** Materials of the flat that can mirror something. Before their shaders are built. */
 function patch(root){
  if(!able)return;
  root.traverse(o=>{for(const m of [].concat(o.material||[])){
   if(!m.isMeshStandardMaterial||m.userData.room||m.roughness>.75)continue;m.userData.room=true;
   const gloss=m.userData.gloss={value:new THREE.Vector2(...(GLOSS[o.name]||[1,1]))},before=m.onBeforeCompile,beforeKey=m.customProgramCacheKey();
   m.onBeforeCompile=(sh,r)=>{before.call(m,sh,r);Object.assign(sh.uniforms,{roomOn:on,roomMap:map,roomAt:at,roomLo:lo,roomHi:hi,roomGloss:gloss});
    sh.fragmentShader=sh.fragmentShader.replace('#include <envmap_physical_pars_fragment>',patched)};
   m.customProgramCacheKey=()=>beforeKey+'|room';m.needsUpdate=true;
  }});
 }
 /** The room: point and box in the scene, or null. */
 function set(r){room=able?r:null;on.value=0;key='';side=6;if(room){at.value.copy(room.at);lo.value.copy(room.box.min);hi.value.copy(room.box.max)}}
 /** Draws the room again if the light is another one (`light` — any key of it): the first time at once, later one side of the
  *  cube a frame with the old reflections still in place — all six together stopped the picture for 0.3 s. */
 function update(light){
  if(!room||light===key&&side>5)return;if(light!==key){key=light;side=0}
  const shown=on.value;on.value=0;
  // Six views are drawn on the canvas and copied into the cube: drawn into the cube itself they need other shaders (linear
  // colour, no film curve) — a second set for the whole scene, which stopped the page for 9 seconds on a first visit.
  if(!cube){cube=new THREE.CubeCamera(.1,3000,new THREE.WebGLCubeRenderTarget(SIZE));cube.coordinateSystem=renderer.coordinateSystem;cube.updateCoordinateSystem();pmrem=new THREE.PMREMGenerator(renderer)}
  cube.position.copy(room.at);cube.updateMatrixWorld(true);
  const people=[];scene.traverseVisible(o=>{if(o.name.startsWith('person'))people.push(o)});for(const p of people)p.visible=false;   // one of them may stand right at the point
  const auto=renderer.shadowMap.needsUpdate,box=cube.renderTarget,gl=renderer.getContext(),px=renderer.getPixelRatio(),view=renderer.getViewport(new THREE.Vector4());
  renderer.shadowMap.needsUpdate=false;renderer.setRenderTarget(box,0);renderer.setRenderTarget(null);   // the first call creates the cube
  renderer.setViewport(0,0,SIZE/px,SIZE/px);
  do{const i=side;renderer.render(scene,cube.children[i]);
   renderer.state.activeTexture(gl.TEXTURE0);renderer.state.bindTexture(gl.TEXTURE_CUBE_MAP,renderer.properties.get(box.texture).__webglTexture);
   gl.copyTexSubImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,0,0,0,0,0,SIZE,SIZE)}while(++side<6&&!shown);
  renderer.setViewport(view);renderer.shadowMap.needsUpdate=auto;for(const p of people)p.visible=true;
  if(side<6){on.value=shown;return}
  target=pmrem.fromCubemap(cube.renderTarget.texture,target);map.value=target.texture;on.value=1;
 }
 renderer.domElement.addEventListener('webglcontextrestored',()=>{on.value=0;key='';side=6});   // the cube is empty then
 return {patch,set,update,show(v){on.value=v&&room&&key?1:0},get on(){return on.value>0},get light(){return key}};
}
