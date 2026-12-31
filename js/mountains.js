// Kyrgyz Ala-Too on the southern horizon, as seen from Bishkek behind the towers.
// Site orientation (ГП.АР.pdf, sheets ГП-1/ГП-2, see js/sun.js): north is +Z, so the range lies toward -Z.
// One heightfield (arc × distance), three bands as on photos from the city: low rolling adyr hills, a smooth rounded
// front range, then the high snow range with sharp peaks and gorges running toward the city.
// Scale: the crest (~4500 m) stands ~3.7 km above the city (~800 m); in the scene 1 m of real relief ≈ 0.3 scene m.
// Season follows the chosen date: the snow line (Bishkek: ~1400 m a.s.l. in January, ~3800 m in August) and the
// foothill colour (green in spring, golden in summer, beige in late autumn, snow-dusted in winter).
// The mesh carries only the shape; ground cover, fine relief, sunlight and the blue aerial haze are worked out per pixel
// (js/detail-noise.js), so nothing smears along the slopes. The range is far beyond fog.far and has its own haze.
import * as THREE from 'three';
import {detailNoise} from './detail-noise.js';

function hash2(x,y,seed){const h=Math.sin(x*127.1+y*311.7+seed*74.7)*43758.5453;return h-Math.floor(h)}
function noise2(x,y,seed){
 const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,ux=fx*fx*(3-2*fx),uy=fy*fy*(3-2*fy);
 const a=hash2(ix,iy,seed),b=hash2(ix+1,iy,seed),c=hash2(ix,iy+1,seed),d=hash2(ix+1,iy+1,seed);
 return a+(b-a)*ux+(c-a)*uy+(a-b-c+d)*ux*uy;
}
// Ridged multifractal: sharp crests, rounded valleys; each octave is weighted by the one above, so
// detail gathers on the ridges (as on real eroded ranges) and valley floors stay smooth.
function ridged2(x,y,seed){
 let v=0,w=1,a=.5,f=1,norm=0;
 for(let o=0;o<6;o++){
  let n=1-Math.abs(noise2(x*f,y*f,seed+o*13)*2-1);n*=n;
  v+=n*a*w;norm+=a;w=Math.min(1,n*1.6);f*=2.03;a*=.52;
 }
 return v/norm;
}
function fbm2(x,y,seed){let v=0,a=.5,f=1,n=0;for(let o=0;o<4;o++){v+=a*noise2(x*f,y*f,seed+o*7);n+=a;f*=2;a*=.5}return v/n}
const smooth=(e0,e1,x)=>e0<e1?THREE.MathUtils.smoothstep(x,e0,e1):1-THREE.MathUtils.smoothstep(x,e1,e0);
const softMax=(a,b,k)=>{const h=Math.max(0,Math.min(1,.5+.5*(b-a)/k));return a+(b-a)*h+k*h*(1-h)*.5};

const SCALE=.3,CITY=800;   // scene metres per real metre of relief; city altitude, m
// Snow line, m a.s.l., on the 15th of each month (north slopes of the Kyrgyz range seen from Bishkek).
// In summer it is drawn some 700 m lower than in life: the render of the company has white crests over green slopes (owner, 2026-12-31).
const SNOWLINE=[1400,1400,1800,2200,2450,2700,2900,2950,2800,2500,2000,1600];
// Grass by month: spring green, summer gold, autumn beige-brown, winter grey-beige.
const GRASS=['#8b8271','#8b8271','#7f7c5c','#66743f','#5f713a','#6d7440','#857a49','#8b7c4d','#8a7650','#816e51','#7f715b','#857b6b'].map(c=>new THREE.Color(c));

function monthBlend(table,date){
 const m=date.getMonth(),t=(date.getDate()-15)/30,n=t<0?(m+11)%12:(m+1)%12;
 return [table[m],table[n],Math.abs(t)];
}

// Height of the range, scene metres. s — along the arc, r — away from the city.
function rangeHeight(s,r,seed){
 // Adyrs: low rolling hills right behind the city.
 const adyr=85*smooth(1850,2400,r)*(.3+.7*fbm2(s/520,r/430,seed+5));
 // Spurs run from the crest toward the city with gorges between them; the warp makes them wind and branch.
 const warp=(fbm2(s/1500,r/1300,seed+21)-.5)*1100,bend=(fbm2(s/420,r/420,seed+22)-.5)*260,sw=s+warp+bend;
 const spur=ridged2(sw/1350,r/3600,seed),branch=ridged2(sw/520+r/1500,r/1150,seed+31),rib=ridged2(sw/190-r/700,r/420,seed+90);
 const front=300*smooth(2350,3050,r)*smooth(4300,3300,r)*(.25+.75*Math.pow(ridged2(sw/900,r/1500,seed+8),.8));
 const massif=.62+.44*fbm2(s/3800,0,seed+40);   // the crest rises and dips over several kilometres
 const rise=Math.pow(smooth(2850,5150,r),.85),fall=1-.45*smooth(5300,6400,r);
 let main=1500*massif*rise*fall*(.36+.46*Math.pow(spur,.9)+.18*branch)+70*rise*(rib-.4)+40*rise*(branch-.4);
 // Broad shoulders under the summits instead of thin horns: what stands above 800 m is pressed down a little.
 if(main>800)main=800+(main-800)*.85;
 return softMax(softMax(adyr,front,70),main,80);
}

// Height of the crest, scene metres, by direction (degrees from south, west is positive): the line the owner drew over the view to the south
// on 2026-12-31 (the range was too tall for Bishkek: in life the crest, some 40 km away, stands only 5–6° over the horizon), and at both
// ends the lines of 2026-12-30.
const CREST=[[-110,0],[-103,150],[-96,240],[-91,286],[-87.5,385],[-84,425],[-80,494],[-76.5,530],[-69.5,585],[-61,625],[-48,650],[-28,680],[-24,715],[-19,735],[-16,768],[-13,745],[-10,705],[-7,722],[-4,655],[-1,628],[2,642],[5,705],[8,750],[11,810],[14,880],[17,845],[20,805],[23,726],[26,610],[29,535],[32,524],[38,534],[41,536],[44,476],[47,432],[60,420],[76.5,405],[84,370],[89.5,325],[93,234],[96,140],[98.5,80],[103,25],[110,0]];
const SIZE=.75;   // the range is lower than its drawing by about this much; snow, rock and grass keep their places on the slope
function crestAt(deg){
 let i=1;while(i<CREST.length-1&&CREST[i][0]<deg)i++;
 const [a,h]=CREST[i-1],[b,g]=CREST[i];return h+(g-h)*THREE.MathUtils.clamp((deg-a)/(b-a),0,1);
}

function buildRange({r0,r1,arc,segments,rows,seed}){
 const R=5000,positions=[],field=[],heights=[],crest=[],angle=i=>(i/segments-.5)*arc;
 for(let i=0;i<=segments;i++){
  const column=[];for(let j=0;j<=rows;j++)column.push(rangeHeight(angle(i)*R,r0+(r1-r0)*j/rows,seed));
  heights.push(column);crest.push(Math.max(...column));
 }
 const near=Math.round(segments*2.5/THREE.MathUtils.radToDeg(arc));   // the crest is levelled over ±2.5°, single peaks stay
 for(let i=0;i<=segments;i++){
  const a=angle(i),s=a*R,around=crest.slice(Math.max(0,i-near),i+near+1),level=around.reduce((t,h)=>t+h,0)/around.length,
  top=crestAt(THREE.MathUtils.radToDeg(a)),k=Math.min(1,top/level,1.06*top/crest[i]);
  for(let j=0;j<=rows;j++){
   const r=r0+(r1-r0)*j/rows,h=heights[i][j]*k;
   positions.push(Math.sin(a)*r,h-18,-Math.cos(a)*r);field.push(s,r,h/SIZE);
  }
 }
 const stride=rows+1,indices=[];
 for(let i=0;i<segments;i++)for(let j=0;j<rows;j++){const a=i*stride+j,b=a+stride;indices.push(a,b,a+1,b,b+1,a+1)}
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geo.setAttribute('aField',new THREE.Float32BufferAttribute(field,3));   // along the range, away from the city, height
 geo.setIndex(indices);geo.computeVertexNormals();
 return geo;
}

// Ground cover, light and haze per pixel. Colours are linear reflectances; the sun is the real one (js/sun.js via
// js/time-of-day.js), so east faces catch the morning, west faces the evening and the snow turns pink at sunset.
function addLife(material,U){
 material.customProgramCacheKey=()=>'ala-too-4';
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,U);
  shader.vertexShader='attribute vec3 aField;\nvarying vec3 vField;\nvarying vec3 vWorld;\nvarying vec3 vWN;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n vField=aField;vWorld=(modelMatrix*vec4(transformed,1.)).xyz;vWN=normalize(mat3(modelMatrix)*objectNormal);');
  shader.fragmentShader=`varying vec3 vField;
varying vec3 vWorld;
varying vec3 vWN;
uniform sampler2D uNoise;
uniform vec3 uSunDir;
uniform vec3 uSunCol;
uniform vec3 uSkyCol;
uniform vec3 uGrass;
uniform float uSnowLine;
uniform float uTime;
`+shader.fragmentShader.replace('#include <opaque_fragment>',`
 float mh=vField.z;
 vec2 q=vec2(vField.x,vField.y+mh*.8);
 vec4 nA=texture2D(uNoise,q/1700.),nB=texture2D(uNoise,q/520.+.37),nC=texture2D(uNoise,q/150.+.71);
 // Fine relief on top of the mesh: gullies and ribs, stronger on the steep high part.
 vec3 away=normalize(vec3(vWorld.x,0.,vWorld.z)),along=vec3(-away.z,0.,away.x);
 float high=smoothstep(120.,520.,mh);
 vec2 g=((nA.gb-.5)*1.1+(nB.gb-.5)*1.3+(nC.gb-.5)*.9)*mix(.45,1.15,high);
 vec3 n=normalize(normalize(vWN)-along*g.x-away*g.y);
 float steep=1.-n.y,towardCity=dot(n,-away);
 // Ribs and gullies run down both sides of every spur like the twigs of a fir (the render of the company): on its flanks they
 // follow the arc, on faces turned to the city — the way to the crest.
 float flank=dot(vWN,along),front=abs(dot(vWN,away)),leaf=smoothstep(.35,.62,abs(flank)/(abs(flank)+front+.05));
 float sgn=flank<0.?-1.:1.,sway=(nA.r-.5)*150.;
 vec2 qF=vec2(vField.y+sgn*vField.x*.55+sway,vField.x),qC=vec2(vField.x+sway,vField.y);
 float ribF=texture2D(uNoise,qF/vec2(300.,1150.)).r*.62+texture2D(uNoise,qF/vec2(105.,420.)+.3).r*.38;
 float ribC=texture2D(uNoise,qC/vec2(300.,1150.)+.5).r*.62+texture2D(uNoise,qC/vec2(105.,420.)+.8).r*.38;
 float rib=smoothstep(.34,.64,mix(ribC,ribF,leaf));
 // Bare ground: meadow, spruce on shaded middle slopes, scree higher up, rock where it is steep.
 vec3 meadow=mix(uGrass,uGrass*vec3(.62,.72,.60),smoothstep(.40,.60,nA.r))*(.42+.5*nB.r);
 vec3 scree=vec3(.235,.21,.185)*(.75+.5*nC.r),rock=vec3(.15,.14,.135)*(.55+.9*nC.a);
 vec3 ground=mix(meadow,scree,smoothstep(260.,640.,mh+200.*(nA.r-.5)));
 float spruce=smoothstep(130.,220.,mh)*smoothstep(520.,380.,mh)*smoothstep(-.05,.3,towardCity+(nB.r-.5)*.7)*smoothstep(.44,.60,nA.r*.65+nC.r*.35);
 ground=mix(ground,vec3(.022,.040,.026)*(.7+.6*nC.r),spruce*.7);
 ground=mix(ground,rock,smoothstep(.30,.52,steep+(nC.a-.5)*.25)*smoothstep(60.,240.,mh));
 // Snow above the line (it tongues down the gullies and slides off the steep ribs); a thin dusting just below it.
 float line=uSnowLine+190.*(nA.r-.5)+90.*(nB.r-.5)-55.*towardCity;
 float hold=smoothstep(.74,.48,steep+(nC.a-.5)*.3);
 // Low on the slope it lies only in the gullies, higher only the sharpest ribs stay bare.
 float over=(mh-line)/480.,cover=smoothstep(-.24,.26,over+.16*high+(.5-rib)*mix(.2,.95,high)+(nB.r-.5)*.7+(nC.r-.5)*.8);
 float snow=cover*mix(hold,1.,.35)*mix(1.,.5,smoothstep(.6,1.,rib)*smoothstep(1.7,.6,over));
 ground*=mix(1.,.72+.5*rib,high);
 vec3 albedo=mix(ground,vec3(.84,.85,.87),snow);
 // Clouds: shadows sliding over the slopes from the west.
 float cloud=smoothstep(.50,.62,texture2D(uNoise,(vWorld.xz-vec2(uTime*14.,uTime*4.))/7000.).r);
 float sunUp=smoothstep(-.03,.06,uSunDir.y);
 // The range stands south of the city: when the sun is behind it, light bounced between the slopes still models them.
 float direct=max(dot(n,uSunDir),0.)*(1.-.65*cloud),side=max(dot(n,normalize(along*.75-away*.35+vec3(0.,.55,0.))),0.);
 float hollow=mix(.70,1.,smoothstep(.30,.62,nB.r))*mix(.78,1.,smoothstep(.3,.6,nA.r))*mix(1.,.72+.34*rib,high);
 vec3 lit=uSunCol*sunUp*(direct*1.25+side*.22)+uSkyCol*(.55+.45*n.y)*hollow;
 outgoingLight=albedo*lit;
#include <opaque_fragment>`).replace('#include <fog_fragment>',`
#ifdef USE_FOG
 // Aerial haze: thick and pale at the foot (the city's own haze), thin and blue on the high slopes.
 float far=smoothstep(1900.,5600.,length(vWorld.xz)),up=clamp(vWorld.y/680.,0.,1.);
 float haze=mix(.62,.17,smoothstep(0.,.62,up))+.20*far;
 float mist=texture2D(uNoise,vec2(vWorld.x/5200.+uTime*.0012,vWorld.y/900.+vWorld.z/9000.)).r;
 haze+=.22*smoothstep(.48,.66,mist)*smoothstep(.34,.04,up);
 haze=max(haze,1.-smoothstep(-12.,46.,vWorld.y));
 vec3 air=mix(fogColor,fogColor*vec3(.70,.84,1.02),smoothstep(.02,.35,up));
 gl_FragColor.rgb=mix(gl_FragColor.rgb,air,clamp(haze,0.,1.));
#endif`);
 };
}

export function createMountains(parent,mobile=false){
 // The nearest ridge is 1.85 km away. On a narrow screen its surface shader supplies the fine detail.
 const geometry=lite=>buildRange({r0:1850,r1:6400,arc:THREE.MathUtils.degToRad(220),segments:lite?450:900,rows:lite?85:170,seed:4});
 const range=new THREE.Mesh(geometry(mobile),new THREE.MeshLambertMaterial());
 function setMobile(on){
  if(on===mobile)return;
  const previous=range.geometry;range.geometry=geometry(on);previous.dispose();mobile=on;
 }
 range.renderOrder=.5;parent.add(range);
 const U={uNoise:{value:detailNoise()},uSunDir:{value:new THREE.Vector3(0,.5,-.8).normalize()},uSunCol:{value:new THREE.Color(1,.95,.88)},
  uSkyCol:{value:new THREE.Color(.5,.6,.75)},uGrass:{value:new THREE.Color()},uSnowLine:{value:700},uTime:{value:0}};
 addLife(range.material,U);
 const tint=new THREE.Color();
 // The date sets the snow line and the grass colour, the sun its light, fog and sky the shade and the haze.
 function update(fog,date,sun){
  if(date){
   const [s0,s1,w]=monthBlend(SNOWLINE,date),[g0,g1,gw]=monthBlend(GRASS,date);
   U.uSnowLine.value=((s0*(1-w)+s1*w)-CITY)*SCALE;U.uGrass.value.copy(g0).lerp(g1,gw);
  }
  if(sun){
   U.uSunDir.value.set(sun.dir.x,sun.dir.y,sun.dir.z).normalize();U.uSunCol.value.copy(sun.color).multiplyScalar(sun.power);
   U.uSkyCol.value.copy(fog).lerp(tint.set('#6f9bd6'),.45).multiplyScalar(1.5);
  }
 }
 function tick(seconds){U.uTime.value=seconds%100000}
 return {update,tick,setMobile};
}
