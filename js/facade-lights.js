// Evening uplighting of the stone columns after the scale model of the company (owner, 2026-12-31) and render-06, 07: a lamp at the foot of
// every column on the ground and above each wide belt, a narrow warm cone going up the stone and fading over about one storey.
// The cones are one instanced set of sheets 5 cm in front of the columns, added to the picture: no lamps of three.js, no shadow maps.
// A weak even wash of the stone at the same heights is a term of its material (js/facade-shader.js).
import * as THREE from 'three';
import {facadeUplight} from './facade-shader.js';

// Columns by the wall they stand on (S, N, E, W): [wall, middle along it, width, plane of the column], metres, measured on sections of the model.
const GROUND=[['S',-21.54,1.4,-34.53],['S',-18.14,0.8,-34.33],['S',-15.29,0.8,-34.33],['S',-11.86,1.4,-34.53],['S',-8.44,0.8,-34.33],['S',-5.59,0.8,-34.33],['S',-2.19,1.4,-34.53],['S',1.21,0.8,-34.33],['S',4.11,0.8,-34.33],['S',7.51,1.4,-34.52],['S',11.61,0.8,-34.32],['S',15.76,1.4,-34.52],['S',19.86,0.8,-34.32],['S',24.01,1.4,-34.52],['E',-29.34,1.4,-25.95],['E',-25.74,0.8,-25.75],['E',-22.69,0.8,-25.75],['E',-19.11,1.4,-25.95],['E',-15.54,0.8,-25.75],['E',-12.49,0.8,-25.75],['E',-8.89,1.4,-25.95],['E',-5.29,0.8,-25.75],['E',-2.29,0.8,-25.75],['E',1.31,1.4,-25.95],['E',4.91,0.8,-25.8],['E',7.96,0.8,-25.8],['E',11.51,1.4,-26],['E',15.26,0.8,-25.8],['E',19.01,1.4,-26],['E',22.76,0.8,-25.8],['E',26.51,1.4,-26],['N',-22.29,1.4,35.07],['N',-18.19,0.8,34.87],['N',-14.04,1.4,35.07],['N',-9.94,0.8,34.87],['N',-5.79,1.4,35.07],['W',-25.59,1.4,27.7],['W',-21.76,0.6,27.7],['W',-18.49,1.4,27.7],['W',-15.16,0.6,27.7],['W',-11.39,1.4,27.7],['N',19.89,0.6,-2.42],['N',24.01,1.4,-2.42],['W',-1.54,0.6,-2.1],['W',1.46,0.6,-2.1],['W',4.81,1.4,-2.1],['W',11.91,1.4,-2.1],['W',15.71,0.6,-2.1],['W',19.01,1.4,-2.1],['W',22.34,0.6,-2.1],['W',26.11,1.4,-2.1]];
const TOWERS=[['S',7.51,1.4,-34.52],['S',11.61,0.8,-34.32],['S',15.76,1.4,-34.52],['S',19.86,0.8,-34.32],['S',24.01,1.4,-34.52],['N',7.49,1.4,-2.42],['N',11.61,0.8,-2.62],['N',15.74,1.4,-2.42],['N',19.86,0.8,-2.62],['N',23.99,1.4,-2.42],['E',-26.54,1.4,3.8],['E',-22.29,0.8,4],['E',-18.49,1.4,3.8],['E',-14.69,0.8,4],['E',-10.44,1.4,3.8],['W',-28.99,0.7,27.25],['W',-25.59,1.4,27.7],['W',-21.79,0.8,27.5],['W',-18.49,1.4,27.7],['W',-15.19,0.8,27.5],['W',-11.39,1.4,27.7],['W',-7.94,0.7,27.25],['S',-22.29,1.4,2.97],['S',-18.19,0.8,3.17],['S',-14.04,1.4,2.97],['S',-9.94,0.8,3.17],['S',-5.81,1.4,2.97],['N',-22.29,1.4,35.07],['N',-18.19,0.8,34.87],['N',-14.04,1.4,35.07],['N',-9.94,0.8,34.87],['N',-5.79,1.4,35.07],['E',11.56,1.4,-26],['E',15.31,0.8,-25.8],['E',19.01,1.4,-26],['E',22.76,0.8,-25.8],['E',26.51,1.4,-26],['W',8.51,0.7,-2.55],['W',11.91,1.4,-2.1],['W',15.71,0.8,-2.3],['W',19.01,1.4,-2.1],['W',22.31,0.8,-2.3],['W',26.11,1.4,-2.1],['W',29.56,0.7,-2.55]];
const FEET=[10.25,21.05,31.85,42.65,53.45],HEIGHT=5.2,OUT=.05;   // tops of the belts
const DAY=.34;   // the lamps burn by day as well, as on the renders of the project (owner, 2026-12-31); in full sun they hardly show
const WALLS={S:[0,-1,Math.PI],N:[0,1,0],E:[-1,0,-Math.PI/2],W:[1,0,Math.PI/2]};

export function createFacadeLights(group){
 const strength={value:0},list=[...GROUND.map(c=>[...c,.42]),...FEET.flatMap(y=>TOWERS.map(c=>[...c,y+.02]))];
 const material=new THREE.ShaderMaterial({uniforms:{strength},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4,
  vertexShader:`varying vec2 vAt;
void main(){vAt=vec2(position.x*length(instanceMatrix[0].xyz),position.y*${HEIGHT.toFixed(1)});gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  // The lamp stands 22 cm in front of the stone and shines up: brightest just above it, narrow, wider and weaker with the height.
  fragmentShader:`uniform float strength;varying vec2 vAt;
void main(){
 float x=vAt.x,y=vAt.y,r=sqrt(x*x+y*y*.32+.05),beam=exp(-pow(x/(.10+.20*y),2.));
 float light=.062/(r*r*r)*beam*smoothstep(0.,.10,y)+.55*beam*exp(-y/1.5)*smoothstep(0.,.15,y);
 light*=1.-smoothstep(${(HEIGHT*.55).toFixed(2)},${HEIGHT.toFixed(2)},y);
 gl_FragColor=vec4(mix(vec3(1.,.50,.17),vec3(1.,.74,.38),clamp(light*.6,0.,1.))*light*strength,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`});
 const cones=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).translate(0,.5,0),material,list.length),d=new THREE.Object3D();
 list.forEach(([wall,along,width,plane,y],i)=>{const [nx,nz,turn]=WALLS[wall];
  d.position.set(nx?plane+nx*OUT:along,y,nz?plane+nz*OUT:along);d.rotation.set(0,turn,0);d.scale.set(width,HEIGHT,1);d.updateMatrix();cones.setMatrixAt(i,d.matrix)});
 cones.name='column lights';cones.renderOrder=3;cones.raycast=()=>{};cones.computeBoundingSphere();cones.visible=false;group.add(cones);
 let on=true;const fit=()=>{cones.visible=on&&strength.value>.004};
 // nightStrength: 0 by day, 1 at night (from time-of-day.js onNight listeners).
 // Fixtures come on a little after the street lamps, once the sky is properly dark.
 function setNight(s){
  const k=Math.min(1,Math.max(0,(s-.15)/.85));
  facadeUplight.value=k*k*(3-2*k);strength.value=Math.max(DAY,facadeUplight.value);fit();
 }
 /** Off while a floor is open: the walls above it are not drawn. */
 return {setNight,show(v){on=v;fit()}};
}
