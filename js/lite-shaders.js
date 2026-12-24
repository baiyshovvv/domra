// Cheaper light for weak phones (quality tier «Лёгкий», js/quality.js). The tier draws shadows with THREE.BasicShadowMap, no
// other tier does, so its define marks the light version of every lit shader. Set once, when the page opens (js/scene.js):
// rebuilding all shaders in the middle of a visit froze the page for 9 s.
// - Shadows: 4 samples with a soft edge instead of the 9 blended ones of PCFSoft.
// - Matt surfaces (roughness from .6): no highlight of the sun, and the soft sky light stands in for the reflection.
// Changes three.js shader text: after an update of the library look for the message below in the console.
import * as THREE from 'three';

function patch(chunk,from,to){
 const s=THREE.ShaderChunk[chunk];
 if(!s.includes(from)){console.error(`DOMRA: three.js shader ${chunk} changed, the light tier is slower`);return}
 THREE.ShaderChunk[chunk]=s.replace(from,to);
}
patch('shadowmap_pars_fragment','shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );',`
			vec2 tx = 1.0 / shadowMapSize, st = shadowCoord.xy * shadowMapSize - .5, fr = fract( st ), at = ( floor( st ) + .5 ) * tx;
			shadow = mix(
				mix( texture2DCompare( shadowMap, at, shadowCoord.z ), texture2DCompare( shadowMap, at + vec2( tx.x, 0. ), shadowCoord.z ), fr.x ),
				mix( texture2DCompare( shadowMap, at + vec2( 0., tx.y ), shadowCoord.z ), texture2DCompare( shadowMap, at + tx, shadowCoord.z ), fr.x ), fr.y );`);
patch('lights_physical_pars_fragment','	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );',`
	#ifdef SHADOWMAP_TYPE_BASIC
	if ( material.roughness < .6 )
	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );`);
patch('lights_fragment_maps','		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );',`
		#if defined( SHADOWMAP_TYPE_BASIC ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
		if ( material.roughness >= .6 ) radiance += iblIrradiance * RECIPROCAL_PI; else
		#endif
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );`);
