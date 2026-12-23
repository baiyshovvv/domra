// Evening uplighting of the stone pilasters, as on renders 06 and 07: warm light washing up
// from the foot of each pilaster on the ground floor, at the tower bases on the podium roof
// and above every wide cornice band. The light itself is a shader term in the stone material
// (js/facade-shader.js), so it costs no extra lights, draw calls or shadow maps.
import {facadeUplight} from './facade-shader.js';

export function createFacadeLights(){
 // nightStrength: 0 by day, 1 at night (from time-of-day.js onNight listeners).
 // Fixtures come on a little after the street lamps, once the sky is properly dark.
 function setNight(strength){
  const k=Math.min(1,Math.max(0,(strength-.15)/.85));
  facadeUplight.value=k*k*(3-2*k);
 }
 return {setNight};
}
