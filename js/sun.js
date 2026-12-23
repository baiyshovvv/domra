// Real solar position for the site: ул. Токтоналиева 113/119, Бишкек.
// Coordinates from Google Maps (42.841521, 74.591510). Kyrgyzstan is UTC+6 all year, no DST.
// Orientation from ГП.АР.pdf, sheets ГП-1/ГП-2 (north up: ул. Ташкумырская along the bottom, Токтоналиева on the right).
// Block «Б» is north-east, «А» south-west, the СКБ south-east, the courtyard north-west, both towers run north–south;
// in the GLB the towers run along z with the courtyard at +x,+z, so north is +Z and east is -X. (Until 2026-11-17 this
// said north +X / east -Z, which is a mirror image: the sun came from the wrong side.)
// Algorithm: NOAA general solar position (accuracy well under 1° — enough for lighting).

export const SITE={lat:42.841521,lon:74.591510,utcOffset:6};
const RAD=Math.PI/180;

function dayOfYear(date){const start=Date.UTC(date.getFullYear(),0,1);return Math.floor((Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())-start)/86400000)+1}

// Returns elevation and azimuth (degrees, azimuth clockwise from north) for a local clock hour.
export function solarPosition(date,hour,site=SITE){
 const y=date.getFullYear(),days=(y%4===0&&y%100!==0)||y%400===0?366:365;
 const g=2*Math.PI/days*(dayOfYear(date)-1+(hour-12)/24);
 const eqTime=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g));
 const decl=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g);
 const trueSolarMinutes=hour*60+eqTime+4*site.lon-60*site.utcOffset;
 const ha=(trueSolarMinutes/4-180)*RAD;
 const lat=site.lat*RAD;
 const cosZen=Math.sin(lat)*Math.sin(decl)+Math.cos(lat)*Math.cos(decl)*Math.cos(ha);
 const elevation=90-Math.acos(Math.max(-1,Math.min(1,cosZen)))/RAD;
 const azimuth=(Math.atan2(Math.sin(ha),Math.cos(ha)*Math.sin(lat)-Math.tan(decl)*Math.cos(lat))/RAD+180+360)%360;
 return {elevation,azimuth};
}

// Unit vector toward the sun in scene axes (north +Z, east -X, up +Y).
export function sunDirection(elevation,azimuth){
 const el=elevation*RAD,az=azimuth*RAD;
 return {x:-Math.cos(el)*Math.sin(az),y:Math.sin(el),z:Math.cos(el)*Math.cos(az)};
}

// Sunrise and sunset as local clock hours (geometric horizon with refraction, -0.833°).
export function sunTimes(date){
 const find=(from,to)=>{let a=from,b=to;const f=h=>solarPosition(date,h).elevation+.833;if(f(a)*f(b)>0)return null;for(let i=0;i<40;i++){const m=(a+b)/2;if(f(a)*f(m)<=0)b=m;else a=m}return (a+b)/2};
 return {sunrise:find(3,12.5),sunset:find(12.5,22)};
}
