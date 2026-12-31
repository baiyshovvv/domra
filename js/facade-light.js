// Light that the facade gets from its surroundings, computed per pixel (owner, 2026-12-31). No extra textures or passes.
// - Glass and copper: the mirrored ray is followed to the other tower; where it meets it, the pane shows that tower (stone, belts,
//   copper, windows, lit by the present sun) instead of the open sky. Boxes of the towers — measured in the model, scene metres.
// - Stone: sunlight thrown back by the ground (half of what a wall sees is ground) and by the sunny side of the other tower.
// Off while a floor is open or the building is under construction (showBuildingShade in js/building-shade.js).
export const facadeMirror={value:1};

export const LIGHT_HEAD=`
uniform float facadeMirror;
const vec3 fA0=vec3(3.8,10.0,-34.0),fA1=vec3(27.7,67.0,-2.2),fB0=vec3(-26.1,10.0,2.0),fB1=vec3(-2.2,67.0,36.0);
vec3 facadeWorld(vec3 viewPos){return (vec4(-viewPos,0.0)*viewMatrix).xyz+cameraPosition;}
float fChord;   // how far the ray runs through the tower: little at its edges
// Distance along the ray to a tower standing in front of it, -1 when it goes by; n — the side it meets.
float facadeBox(vec3 o,vec3 r,vec3 lo,vec3 hi,out vec3 n){
 vec3 i=1.0/(r+vec3(1e-5)),a=(lo-o)*i,b=(hi-o)*i,t0=min(a,b),t1=max(a,b);
 float near=max(max(t0.x,t0.y),t0.z),far=min(min(t1.x,t1.y),t1.z);
 n=-sign(r)*step(t0.yzx,t0)*step(t0.zxy,t0);
 bool hit=near>0.5&&near<far;if(hit)fChord=far-near;return hit?near:-1.0;
}
// What the mirrored ray brings: the sky already found, or the other tower in the light of this hour.
vec3 facadeSeen(vec3 sky,vec3 o,vec3 r,vec3 toSun,vec3 sun,float lamps,float amount){
 vec3 n,m;float t=facadeBox(o,r,fA0,fA1,n),s=facadeBox(o,r,fB0,fB1,m);
 if(s>0.0&&(t<0.0||s<t)){t=s;n=m;}
 if(t<0.0||facadeMirror<0.5)return sky;
 vec3 p=o+r*t;float y=p.y-0.35,u=abs(n.x)>0.5?p.z:p.x;
 float sharp=step(0.9,amount)*(1.0-smoothstep(70.0,190.0,length(o-cameraPosition)+t));   // satin metal shows no detail
 float glass=mix(0.5,smoothstep(0.30,0.36,abs(fract(u/3.4)-0.5)*2.0),sharp);
 float belt=y>58.0?0.0:mix(0.09,1.0-step(1.0,mod(y-19.7,10.8)),sharp);
 vec3 light=sky*0.55+sun*max(dot(n,toSun),0.0)*0.3183;
 vec3 wall=mix(vec3(0.74,0.75,0.77),vec3(0.43,0.15,0.088)*1.2,step(63.0,y));
 vec3 pane=mix(sky*vec3(0.42,0.50,0.60)+vec3(1.0,0.62,0.30)*0.35*lamps,vec3(0.43,0.15,0.088)*light,0.22);
 if(amount<0.9)amount*=smoothstep(0.0,16.0,fChord);   // satin metal: no hard outline of the tower
 return mix(sky,mix(wall*light,pane,glass*(1.0-belt)*step(y,63.0)),amount);
}
// Sunlight that comes to a wall by way of the ground and of the other tower (irradiance).
vec3 facadeBounce(vec3 p,vec3 n,vec3 toSun,vec3 sun){
 float ground=0.20*max(toSun.y,0.0)*0.5*(1.0-n.y);
 vec3 c=p.z<0.0?vec3(-14.1,38.0,19.0):vec3(15.7,38.0,-18.1),d=c-p;float q=dot(d,d);d/=sqrt(q);
 float lit=dot(max(sign(-d)*toSun,0.0).xz,abs(d.xz));   // its sides that look at us and at the sun
 float tower=0.45*lit*max(dot(n,d),0.0)*min(1368.0/(3.1416*q),0.35)*step(10.0,p.y);
 return sun*(ground*vec3(1.0,0.97,0.90)+tower)*facadeMirror;
}
`;
/** For the chunk lights_fragment_maps of glass and copper: lamps — GLSL, 0…1; amount — how clear the mirror is. */
export const mirrorCode=(lamps,amount)=>`
#if NUM_DIR_LIGHTS > 0 && defined( USE_ENVMAP )
{
 vec3 fR=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
 radiance=facadeSeen(radiance,facadeWorld(vViewPosition),fR,inverseTransformDirection(directionalLights[0].direction,viewMatrix),directionalLights[0].color,${lamps},${amount});
}
#endif
`;
/** For the same chunk of stone. */
export const BOUNCE=`
#if NUM_DIR_LIGHTS > 0
irradiance+=facadeBounce(facadeWorld(vViewPosition),inverseTransformDirection(normal,viewMatrix),inverseTransformDirection(directionalLights[0].direction,viewMatrix),directionalLights[0].color);
#endif
`;
