// Lamps without waiting. The number of point lights is part of every lit shader of three.js: a lamp lit at dusk, a flat opened
// or left meant 80–90 new shaders, for the far city too, and the picture stopped for seconds (up to 11 s on a first visit).
// So the number never changes: lamps that are off are hidden and dark spare ones fill it up to POINTS (`fill`, before every
// frame). The first light of the list is no lamp but a note for the shader: how many lamps burn (they come right after it) and
// the ball that holds everything they reach; outside it, by day everywhere, the lamps cost one comparison.
// Every point light here must have a `distance` (0 means endless in three.js and is not used).
import * as THREE from 'three';

const POINTS=22;   // 6 in the yard and the street, up to 16 in a flat (the penthouse)
function patch(from,to,all=false){
 const s=THREE.ShaderChunk.lights_fragment_begin;
 if(!s.includes(from)){console.error('DOMRA: three.js lamp shader changed, lamps cost more');return}
 THREE.ShaderChunk.lights_fragment_begin=s.replace(from,to);
}
{
 const s=THREE.ShaderChunk.lights_fragment_begin,a=s.indexOf('	#pragma unroll_loop_start'),end='	#pragma unroll_loop_end',b=s.indexOf(end)+end.length;
 // A plain loop instead of 22 copies of the same code: the shader is also built faster.
 patch(s.slice(a,b),`	vec3 toLamps = pointLights[ 0 ].position - geometryPosition;
	if ( dot( toLamps, toLamps ) < pointLights[ 0 ].distance * pointLights[ 0 ].distance ) {
		int burning = int( pointLights[ 0 ].color.r + .5 );
		for ( int i = 1; i < NUM_POINT_LIGHTS; i ++ ) {
			if ( i > burning ) break;
			vec3 toLamp = pointLights[ i ].position - geometryPosition;
			if ( dot( toLamp, toLamp ) < pointLights[ i ].distance * pointLights[ i ].distance ) {
				pointLight = pointLights[ i ];
				getPointLightInfo( pointLight, geometryPosition, directLight );
				RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
			}
		}
	}`);
 // The two spotlights at the facade are always counted; unlit (`decay` of the note), they are passed over whole.
 const t=THREE.ShaderChunk.lights_fragment_begin,c=t.indexOf('	#pragma unroll_loop_start',t.indexOf('NUM_SPOT_LIGHTS > 0')),d=t.indexOf(end,c)+end.length;
 patch(t.slice(c,d),'	if ( pointLights[ 0 ].decay > .5 ) {\n'+t.slice(c,d)+'\n	}');
 patch(`receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct(`,`receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		if ( directLight.visible ) RE_Direct(`);
}

export function createLamps(scene,renderer){
 const lamp=()=>{const l=new THREE.PointLight(0xffffff,0,.01);l.userData.spare=true;return l};
 const note=lamp(),spares=new THREE.Group(),list=[],ball=new THREE.Sphere(),one=new THREE.Sphere(),at=new THREE.Vector3();
 for(let i=0;i<POINTS;i++)spares.add(lamp());
 scene.add(note);scene.children.unshift(scene.children.pop());scene.add(spares);
 let lit=false;   // the spotlights
 const collect=(o,l)=>{if(o.isPointLight&&!o.userData.spare)l.push(o);else if(o.isSpotLight)lit||=o.intensity>0;else if(o.visible)for(const c of o.children)collect(c,l);return l};
 // three.js sends all 23 lamps to the card for every material of every frame, a quarter of what a frame costs the processor by day.
 // The shaders read only the note and the burning ones, so only these are sent.
 let sent=POINTS+1,watched=false;
 function sendLess(){
  for(const p of renderer.info.programs){
   if(!p.isReady())continue;const all=p.getUniforms().map.pointLights;if(!all)continue;
   const kind=Object.getPrototypeOf(all),whole=kind.setValue;watched=true;
   kind.setValue=function(gl,value,textures){
    if(this.id!=='pointLights'){whole.call(this,gl,value,textures);return}
    for(const u of this.seq)if(u.id<sent)u.setValue(gl,value[u.id],textures);
   };
   return;
  }
 }
 /** Before every drawing and building of shaders. */
 return ()=>{
  if(!watched)sendLess();
  if(scene.children[scene.children.length-1]!==spares)scene.add(spares);   // last, so the burning lamps stand first
  list.length=0;lit=false;let n=0;ball.makeEmpty();
  for(const l of collect(scene,list)){
   l.visible=l.intensity>1e-4;if(!l.visible)continue;
   n++;l.getWorldPosition(at);one.set(at,l.distance);ball.isEmpty()?ball.copy(one):ball.union(one);
  }
  note.position.copy(n?ball.center:at.set(0,-500,0));note.distance=n?ball.radius:.01;note.intensity=n;note.decay=lit?1:0;
  sent=n+1;spares.children.forEach((l,i)=>l.visible=i<POINTS-n);
 };
}
