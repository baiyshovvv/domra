// Light for the whole district, as in a drone photo: soft sun shadows out to 600 m and a gentler film curve.
// The sun's own shadow map (js/scene.js) covers only the complex and ~95 m around it: houses and trees beyond stood on the
// ground without shadows. A second, coarser map covers the district and is read only outside the first one. It belongs to a
// light of zero strength that three.js skips, so it adds no light; the map is redrawn only when the sun moves.
import * as THREE from 'three';

function patch(chunk,from,to){
 const s=THREE.ShaderChunk[chunk];
 if(!s.includes(from)){console.error(`DOMRA: three.js shader ${chunk} changed, city light is off`);return}
 THREE.ShaderChunk[chunk]=s.replace(from,to);
}
patch('lights_fragment_begin',`vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );`,
`vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1 && UNROLLED_LOOP_INDEX == 0
		if ( receiveShadow ) {
			vec3 nearMap = abs( vDirectionalShadowCoord[ 0 ].xyz / vDirectionalShadowCoord[ 0 ].w - .5 );
			if ( max( nearMap.x, max( nearMap.y, nearMap.z ) ) > .5 ) directLight.color *= getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] );
		}
		#endif
		#if NUM_DIR_LIGHT_SHADOWS < 2 || UNROLLED_LOOP_INDEX != 1
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
		#endif`);
// Film curve: ACES with lifted shadows and slightly calmer colour, so dark greens keep their detail next to the bright stone.
patch('tonemapping_pars_fragment',`color = ACESOutputMat * color;
	return saturate( color );`,`color = saturate( ACESOutputMat * color );
	color = mix( vec3( dot( color, vec3( .2126, .7152, .0722 ) ) ), color, .98 );
	return pow( color, vec3( .93 ) );`);

const REACH=640;
/** Add right after the sun: the shader expects the sun's map first and this one second. */
export function createCityShadow(scene,sun){
 const light=new THREE.DirectionalLight(0xffffff,0),dir=new THREE.Vector3(),drawn=new THREE.Vector3();
 light.name='city-shadow';light.castShadow=true;light.target=sun.target;
 const sh=light.shadow,cam=sh.camera;sh.mapSize.set(2048,2048);sh.bias=-.0006;sh.normalBias=.5;sh.autoUpdate=false;
 cam.left=cam.bottom=-REACH;cam.right=cam.top=REACH;cam.near=1;cam.far=2200;
 scene.add(light);
 let last=-Infinity;
 return {
  refresh(){drawn.set(0,0,0)},
  setSize(n){if(sh.mapSize.x===n)return;sh.mapSize.set(n,n);sh.map?.dispose();sh.map=null;drawn.set(0,0,0)},
  // Called every frame; while the time slider moves, at most every 0.4 s, and once more when it stops.
  follow(renderer){
   dir.copy(sun.position).sub(sun.target.position).normalize();
   const now=performance.now();if(dir.distanceToSquared(drawn)<1e-6||now-last<400&&drawn.lengthSq())return;
   last=now;drawn.copy(dir);light.position.copy(sun.target.position).addScaledVector(dir,1100);light.updateMatrixWorld();
   sh.needsUpdate=true;renderer.shadowMap.needsUpdate=true;
  }};
}
