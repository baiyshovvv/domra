// Apartment Explorer, stage "Tower -> Floor" (docs/EXPLORER.md).
// States: off -> towers (pick А or Б) -> tower (hover/pick a floor 4–17) -> floor (section cut + floor plan)
// -> apartment (one apartment in 3D, built from the source ArchiCAD model: tools/apartments/README.md).
// The GLB is never modified: the cut is done with clipping planes on the building materials, limited
// to the chosen tower's box (clipIntersection), so the other tower and the site stay whole.
import * as THREE from 'three';
import {createLoader,dequantize,optUrl} from './gltf.js';
import {Line2} from 'three/addons/lines/Line2.js';
import {LineGeometry} from 'three/addons/lines/LineGeometry.js';
import {LineMaterial} from 'three/addons/lines/LineMaterial.js';
import {LineSegments2} from 'three/addons/lines/LineSegments2.js';
import {LineSegmentsGeometry} from 'three/addons/lines/LineSegmentsGeometry.js';
import {createFocus} from './focus.js';
import {loadTwin,fmtM,fmtArea} from './apartment-twin.js';
import {createInterior} from './interior.js';
import {createBakedLight} from './baked-light.js';
import {createRoomReflections} from './room-reflections.js';
import {createCommonWalls} from './common-walls.js';
import {createDissolve} from './transitions.js';
import {glassInside} from './glass-shader.js';
import {BASE_DROP} from './building-base.js';
import {roomLens,createWalker,doorShader,doors} from './walk.js';
import {createFootsteps} from './footsteps.js';
import {peopleAhead} from './people.js';

// Measured in the scene (docs/EXPLORER.md): scene height = drawing level + 1.05 m, less the drop of the model onto the ground.
const FLOOR_MIN=4,FLOOR_MAX=17,STOREY=3.6,FLOOR4_TOP=14.55-BASE_DROP;
// The plan and the zones float above the floor finishes (sanitary bases and thresholds stand up to 10 cm above the
// slab and used to poke through a plan laid 3 cm high).
const ZONE_LIFT=.15;
export const floorTop=n=>FLOOR4_TOP+(n-FLOOR_MIN)*STOREY;
const TOWERS={
 A:{label:'А',box:new THREE.Box3(new THREE.Vector3(3.5,0,-34.82),new THREE.Vector3(28,66,-2.12))},   // south-west
 B:{label:'Б',box:new THREE.Box3(new THREE.Vector3(-26.3,0,2.67),new THREE.Vector3(-1.8,66,35.38))},  // north-east
};
// Structural grid of a tower in the scene: axes 1→4 run west→east (scene −X), А→Д south→north (+Z).
// The model is ≈3 % (x) and ≈10 % (z) larger than the drawings (docs/LANDSCAPE.md §8), so the 21.6 × 27.2 m
// grid is stretched by the same factors and centred in the tower box. Checked against the columns on the cut.
const KX=1.03,KZ=1.1,GRID_U=21.6,GRID_V=27.2;
function gridFrame(tower){
 const c=TOWERS[tower].box.getCenter(new THREE.Vector3());
 return {x1:c.x+GRID_U*KX/2,zA:c.z-GRID_V*KZ/2,sx:-KX,sz:KZ};   // plan (u,v) -> scene x=x1+sx*u, z=zA+sz*v
}
export function planToScene(tower,u,v){const g=gridFrame(tower);return [g.x1+g.sx*u,g.zA+g.sz*v]}

export function createExplorer({camera,controls,renderer,views,group,host,buildingMaterials,crown={pots:[],materials:[]},modelOffset=new THREE.Vector3(),daylight=null,renderFrame=()=>renderer.render(group.parent,camera),prepare=async()=>{},resting=()=>true,free:idle=()=>true,indoor=()=>{},smallPictures,hold:holdPicture=()=>{},onState=()=>{}}){
 // `quiet`: a flat is being built ahead of time (stock), without the panel, the sign and the flights; `kept`: such a flat, put away.
 let quiet=false,kept=null,onBuilt=null;const breathe=(ms=0)=>new Promise(r=>setTimeout(r,ms));const hold=on=>{if(!quiet)holdPicture(on)};
 let state='off',tower=null,floor=null,apt=null,inside=false,hoverTower=null,hoverFloor=null;
 // Inside, a wall seen exactly edge-on has an endless slope: its depth offset drew it as a thin line over the whole room.
 // Browsers with this extension limit the offset (about 1 cm at 2.5 m); the others keep the faint line.
 const gl=renderer.getContext(),clampExt=gl.getExtension('EXT_polygon_offset_clamp'),plainOffset=gl.polygonOffset.bind(gl);
 // Outside, a layer pushed back (copper behind the paint, js/materials.js) sank behind the window frames where a wall is seen at a
 // sharp angle, and the belts of every storey flickered at the edge of the tower: never more than 6 cm at the distance of the view. Nor does one
 // pulled forward (window frames) come through the glass in front of it (an open floor needs the full offsets: walls in one plane).
 const sunk=u=>Math.max(Math.abs(u)*1.2e-7,.06*camera.near/Math.max(100,camera.position.distanceToSquared(controls.target)));
 if(clampExt)gl.polygonOffset=(f,u)=>inside?clampExt.polygonOffsetClampEXT(f,u,f<0||u<0?-2e-4:2e-4):f>0?clampExt.polygonOffsetClampEXT(f,u,sunk(u)):floor==null?clampExt.polygonOffsetClampEXT(f,u,-sunk(u)):plainOffset(f,u);
 const ui=document.getElementById('explorer');
 const dissolve=createDissolve(host,renderer.domElement,renderFrame);

 // ── Section cut: y above the cut AND inside the tower box is clipped. Disabled = cut far above.
 const planes=[new THREE.Plane(new THREE.Vector3(0,-1,0),1e5),new THREE.Plane(new THREE.Vector3(-1,0,0),0),
  new THREE.Plane(new THREE.Vector3(1,0,0),0),new THREE.Plane(new THREE.Vector3(0,0,-1),0),new THREE.Plane(new THREE.Vector3(0,0,1),0)];
 renderer.localClippingEnabled=true;
 for(const m of [...buildingMaterials,...crown.materials]){m.clippingPlanes=planes;m.clipIntersection=true;m.clipShadows=true;m.needsUpdate=true}
 const commonWalls=createCommonWalls({group,modelOffset,planes,buildingMaterials});
 // While the cut is open, opaque surfaces are drawn one-sided. The source model is exported double-sided and has
 // coplanar layers at the floor (slab top under the floor finish, wall bottoms on the slab); the cut exposes them and
 // their back faces fought in the depth buffer (docs/APARTMENT-FIX.md §1). Closed buildings keep their own sides.
 const sides=new Map();
 function oneSided(on){
  if(on&&!sides.size){for(const m of buildingMaterials)if(!m.transparent&&m.side!==THREE.FrontSide){sides.set(m,m.side);m.side=THREE.FrontSide;m.needsUpdate=true}}
  else if(!on&&sides.size){sides.forEach((s,m)=>{m.side=s;m.needsUpdate=true});sides.clear()}
 }
 function setCut(t,y){
  oneSided(!!t);
  if(!t){planes[0].constant=1e5;return}
  const b=TOWERS[t].box.clone().expandByScalar(.6);
  planes[0].constant=y;planes[1].constant=b.min.x;planes[2].constant=-b.max.x;planes[3].constant=b.min.z;planes[4].constant=-b.max.z;
 }

 // ── Highlights: the real outline of a floor (or the whole tower), not a box. data/floors/outlines.json holds every
 // slab edge traced from the model (tools/explorer/floor-outlines.js). A faint gold skin follows the facade 4 cm out
 // with a thin gold line at the floor and at the floor above. Depth-tested, so walls, windows and the cut plan in front
 // of it stay in front; the 4 cm gap and a polygon offset keep it from fighting with the facade.
 let outlines=null;fetch('data/floors/outlines.json').then(r=>r.ok?r.json():null).then(j=>{outlines=j}).catch(()=>{});
 const GOLD=0xf3c98a,SKIN_OUT=.04;
 const skinMat=new THREE.MeshBasicMaterial({color:0xe6a74c,transparent:true,opacity:.14,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
 const lineMat=new LineMaterial({color:GOLD,linewidth:2.5,transparent:true,opacity:.95,depthWrite:false});
 const band=new THREE.Group();band.visible=false;band.renderOrder=5;group.add(band);let bandKey='';
 function outlineOf(t,n){   // slab edge of floor n, offset outward; the tower box if the data is missing
  const raw=outlines?.[t]?.[n];
  if(!raw){const b=TOWERS[t].box;return [[b.min.x,b.min.z],[b.max.x,b.min.z],[b.max.x,b.max.z],[b.min.x,b.max.z]]}
  return raw.map((p,i)=>{   // counter-clockwise in (x,z): the outward normal of edge d is (dz,−dx)
   const a=raw[(i+raw.length-1)%raw.length],c=raw[(i+1)%raw.length];
   const n1=new THREE.Vector2(p[1]-a[1],-(p[0]-a[0])).normalize(),n2=new THREE.Vector2(c[1]-p[1],-(c[0]-p[0])).normalize();
   const m=n1.clone().add(n2);if(m.lengthSq()<1e-6)m.copy(n1);m.normalize();
   const k=SKIN_OUT/Math.max(.35,m.dot(n1));return [p[0]+m.x*k,p[1]+m.y*k];
  });
 }
 function ring(pts,y){
  const pos=[];pts.concat([pts[0]]).forEach(([x,z])=>pos.push(x,y,z));
  const g=new LineGeometry();g.setPositions(pos);const l=new Line2(g,lineMat);l.computeLineDistances();l.renderOrder=6;return l;
 }
 function skin(pts,y0,y1){
  const pos=[];
  for(let i=0;i<pts.length;i++){const [ax,az]=pts[i],[bx,bz]=pts[(i+1)%pts.length];   // outward-facing quads
   pos.push(ax,y0,az,ax,y1,az,bx,y1,bz, ax,y0,az,bx,y1,bz,bx,y0,bz)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  const m=new THREE.Mesh(g,skinMat);m.renderOrder=5;return m;
 }
 function showBand(t,y0,y1,n){
  if(!t){band.visible=false;return}
  const key=[t,y0,y1,n,!!outlines].join();
  if(key!==bandKey){
   band.children.forEach(o=>o.geometry.dispose());band.clear();bandKey=key;
   const pts=outlineOf(t,n??7);   // the whole tower: the typical floor's outline
   band.add(skin(pts,y0,y1),ring(pts,y0+.01),ring(pts,y1-.01));
  }
  renderer.getSize(lineMat.resolution);band.visible=true;
 }

 // ── Floor plan sheets (assets/plans/plans.json, ГП.АР.pdf): which sheet a floor is on, for the panel.
 let plans=null;
 fetch('assets/plans/plans.json').then(r=>r.ok?r.json():null).then(j=>{plans=j}).catch(()=>{});
 function showPlan(t,n){
  const sheet=plans?.find(p=>p.block===t&&p.floors.includes(n));
  setInfo(t,n,sheet);
  // The drawing itself is not laid on the floor: the floor shows digital data only (apartment zones from the model,
  // the apartment twin's rooms and dimensions). The sheet stays named in the panel as the source.
 }

 // ── Apartment outlines (data/floors/<block>-<floor>.json, digitised from ГП.АР; demo: А-06 only).
 // Areas shown are the explication's (`area`); the outline runs along the walls and is only a highlight.
 let FLOOR_DATA=new Set();   // floors with checked apartment data (data/floors/index.json; no 404s for the rest)
 fetch('data/floors/index.json').then(r=>r.ok?r.json():null).then(j=>{if(j)FLOOR_DATA=new Set(j.floors);if(state==='floor')showApartments(tower,floor)}).catch(()=>{});
 const floorJsons=new Map();
 function floorJson(id){
  if(!floorJsons.has(id))floorJsons.set(id,fetch(`data/floors/${id}.json`).then(r=>r.ok?r.json():null).catch(()=>{floorJsons.delete(id);return null}));
  return floorJsons.get(id);
 }
 const APT_COLORS=[0xe07a5f,0x5b8fd6,0x6dbf8b,0xe8b04a];
 let aptGroup=null,floorData=null,ghostFloor=null;
 function showApartments(t,n){
  commonWalls.show(t,n);
  if(aptGroup){group.remove(aptGroup);aptGroup.traverse(o=>{o.geometry?.dispose();if(o.userData.bare){o.material.dispose();return}[].concat(o.material??[]).forEach(m=>{m.map?.dispose();m.dispose()})});aptGroup=null}
  floorData=null;
  const id=n==null?null:`${t}-${String(n).padStart(2,'0')}`;if(id!==ghostFloor){dropGhosts();ghostFloor=id}
  if(n==null)return;if(!FLOOR_DATA.has(id))return;
  floorJson(id).then(d=>{
   if(!d||state!=='floor'||tower!==t||floor!==n)return;
   ahead(d,()=>state==='floor'&&tower===t&&floor===n);floorData=d;aptGroup=new THREE.Group();const y=floorTop(n)+ZONE_LIFT;
   d.apartments.forEach((a,i)=>{
    // Outline measured on the model walls (source OBJ mm) when present, else digitised from the scan.
    const pts=a.outlineObj?a.outlineObj.map(([X,Y])=>new THREE.Vector2(modelOffset.x-X/1000,-(modelOffset.z+Y/1000)))
     :a.outline.map(([u,v])=>{const [x,z]=planToScene(t,u,v);return new THREE.Vector2(x,-z)});
    // The whole outline answers the pointer, unseen; the floors themselves light up (layFloors).
    const area=new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts)).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({side:THREE.DoubleSide,colorWrite:false,depthWrite:false}));
    area.position.y=y;area.userData.area=i;
    aptGroup.add(area);
   });
   if(!quiet)layFloors(d,aptGroup,n);
   if(d.modelFloor&&!quiet)showReconstruction(d,aptGroup);
   group.add(aptGroup);setZoneHover(null);setInfo(t,n,plans?.find(p=>p.block===t&&p.floors.includes(n)));foresee(0,100);
  }).catch(()=>{});
 }

 // Zones are for choosing only: hovered = brighter, the matching row gets .is-hover.
 let zoneHover=null;const zoneRay=new THREE.Raycaster();
 function zoneUnder(ev){
  if(!aptGroup?.visible)return null;
  const r=host.getBoundingClientRect();camera.updateMatrixWorld();
  zoneRay.setFromCamera(new THREE.Vector2((ev.clientX-r.left)/r.width*2-1,-(ev.clientY-r.top)/r.height*2+1),camera);
  const h=zoneRay.intersectObjects(aptGroup.children.filter(o=>o.userData.area!=null),false)[0];return h?h.object.userData.area:null;
 }
 function setZoneHover(i){
  zoneHover=i;if(i!=null)foresee(i);
  aptGroup?.children.forEach(o=>{const {bare,apt}=o.userData;if(!bare)return;const lit=apt===i,m=o.material;
   m.emissive.copy(bare.emissive);m.emissiveIntensity=bare.emissiveIntensity+(lit?1.1:0)});
  document.querySelectorAll('.explorer-apt-item[data-apt]').forEach(r=>r.classList.toggle('is-hover',+r.dataset.apt===i));
 }

 // ── One apartment in 3D (data/floors/*.json `model`). The GLB has the same coordinates and root transform as
 // Domra-final-v2.glb, so it takes the building's offset and lands exactly on its floor. The building is cut at
 // the floor surface; the apartment stands 1 cm higher so its parquet does not fight with the slab.
 let aptModel=null,modelRequest=0;const gltfLoader=createLoader();
 // Apartment GLBs are kept as downloaded bytes for the last 12 used (≈0.3–1.5 MB each), so coming back to an apartment or
 // a floor parses from memory instead of downloading again (the local server forbids HTTP caching). Parsed scenes are not
 // kept: they are disposed when left, so the graphics memory holds only what is shown. Same arguments as `loader.load`.
 const glbCache=new Map();
 function glbBytes(url,how){
  let bytes=glbCache.get(url);
  if(bytes)glbCache.delete(url);
  else bytes=fetch(url,how).then(r=>{if(!r.ok)throw new Error(`${r.status} ${url}`);return r.arrayBuffer()});
  glbCache.set(url,bytes);if(glbCache.size>12)glbCache.delete(glbCache.keys().next().value);
  return bytes;
 }
 function loadGLB(src,onLoad,_progress,onError){
  const url=optUrl(src),bytes=glbBytes(url);   // compressed copy (js/gltf.js)
  bytes.then(b=>gltfLoader.parse(b,url.replace(/[^/]*$/,''),g=>{dequantize(g.scene);onLoad(g)},onError),e=>{glbCache.delete(url);onError?.(e)});
 }
 // While one looks at an open floor, what its flats need comes into the browser's own store, so that a flat opens without waiting
 // for the line: descriptions and people always, the light maps (1.2 MB a flat) not on phones.
 function ahead(d,here){
  if(quiet||navigator.connection?.saveData)return;
  const get=async u=>{const r=await fetch(u,{priority:'low'});return r.ok?r:null},heavy=!touch();
  setTimeout(async()=>{try{
   const maps=[];
   for(const a of d.apartments)if(a.model&&here())await glbBytes(optUrl(a.model),{priority:'low'}).catch(()=>glbCache.delete(optUrl(a.model)));
   for(const id of d.apartments.map(a=>a.interior).filter(Boolean)){
    if(!here())return;const layout=await (await get(`data/interiors/${id}.json`)).json(),b=layout.lightsFile&&(await (await get(layout.lightsFile)).json()).finish;
    if(b?.baked){const light=b.baked.low&&d.clearHeight<b.ceilingHeight?b.baked.low:b.baked.id;await (await get(`assets/interiors/light/${light}.json`))?.blob();maps.push(light)}
   }
   if(here())await peopleAhead();
   if(heavy)for(const id of maps)for(const part of ['rooms','floor']){if(!here())return;await (await get(`assets/interiors/light/${id}-${part}.webp`))?.blob()}
  }catch{}},900);
 }
 // One flat at a time is built: the chosen one or, while one looks at an open floor, the likeliest next (`foresee`), unseen.
 // `built`: everything is in the scene, hidden; `warm`: its shaders and pictures are on the card, it can be shown at once;
 // `room`: so can the view from inside.
 let job=null;
 const modelRoot=a=>aptModel.getObjectByName(a.model.split('/').pop().replace('.glb',''))||aptModel.children[0];
 function drop(){
  job=null;walkKey='';twin=null;focus.setEdges(null);bakedLight.show(false);interior.clear();
  if(aptModel){group.remove(aptModel);aptModel.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(o.userData.finish||o.name==='finish-ceiling')return;[].concat(o.material).forEach(m=>{m.map?.dispose();m.dispose()})}});aptModel=null}
 }
 function build(a,start){
  const run=job={a,floor,shown:false,warm:false,room:false,built:null},mine=()=>job===run;
  run.built=start.then(async()=>{
   if(!mine())return false;
   const others=loadGhosts(a);let lit=null;
   const furnished=interior.show(a.interior||null,floorTop(floor)+.014,floorData?.clearHeight).then(()=>{if(!mine())return;interior.visible=false;   // on the parquet
    lit=bakedLight.load(interior.finish?.baked?.id||null).catch(err=>console.error('baked light',err))}).catch(err=>console.error('apartment interior',err));
   const [gltf,t]=await Promise.all([new Promise((done,fail)=>loadGLB(a.model,done,undefined,fail)),loadTwin(a.twin||null),furnished]);
   if(!mine())return false;
   twin=t;aptModel=gltf.scene;aptModel.visible=false;aptModel.position.copy(modelOffset);aptModel.position.y+=.01+modelLift();
   aptModel.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;if(isCeiling(o))o.visible=false;if(o.material.name==='Стекло')o.castShadow=false;   // sun comes in through the windows
    if(!o.material.transparent)o.material.side=THREE.FrontSide;   // same reason as oneSided(): no back faces fighting at the cut
    if(o.material.name==='Фаянс')o.material.side=THREE.DoubleSide;   // tubs of tower B, floors 5 and 7–16: part of their faces look inwards
    if(a.reconstructed&&LEAF.test(o.material.name))doorShader(o.material);
    if(!/Медь/.test(o.material.name))Object.assign(o.material,{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4})}});   // its walls are the building's own faces, in the same planes: this copy always wins
   group.add(aptModel);aptModel.userData.inside=a.inside;
   floorFromContour(a);await breathe();if(!mine())return false;
   applyFinish(a);await breathe();if(!mine())return false;
   wallTops(a);await Promise.all([lit,interior.loaded,others]);if(!mine())return false;
   const furniture=group.getObjectByName('interior');
   if(interior.finish?.reflections){room.patch(aptModel);room.patch(furniture)}
   if(interior.finish?.baked){bakedLight.patch(aptModel);bakedLight.patch(furniture);bakedLight.patchBuilding([...buildingMaterials].filter(m=>ROOM_SIDE.test(m.name||'')))}
   return true;
  }).catch(err=>{console.error('apartment model',err);return false});
  return run;
 }
 function reveal(a){
  aptModel.visible=interior.visible=true;showGhosts(a);apartmentLimits(true);setBaked();clearBuilding(a,interior.cleared,modelRoot(a));renderer.shadowMap.needsUpdate=true;
  setInfo(tower,floor,plans?.find(p=>p.block===tower&&p.floors.includes(floor)));
 }
 const readyFor=a=>!!a&&job?.a===a&&job.floor===floor&&job.warm;
 function showModel(a){
  if(kept){kept=null;commonWalls.visible=true;drop()}
  modelRequest++;clearTimeout(foreseen);setLoading(!!a&&!readyFor(a));   // first: its snapshot is the view as it was
  setInside(false,false);if(!a){apartmentLimits(false);showGhosts(null)}
  if(!a||job?.a!==a||job.floor!==floor)drop();
  if(!a)return;
  const run=job||build(a,painted()),mine=()=>job===run&&state==='apartment'&&apt===a;run.shown=true;
  if(run.warm){reveal(a);views.flyTo(topPose());readyInside(run);return}
  painted().then(()=>{if(mine())hold(true);return run.built}).then(async ok=>{
   if(!mine())return;if(!ok){setLoading(false);onBuilt?.(false);return}
   reveal(a);if(quiet)place(topPose());
   await prepare(focus.target(),mine,{fresh:true});if(!mine())return;
   run.warm=true;hold(false);await painted();if(!mine())return;
   if(quiet){onBuilt?.(true);return}
   if(!inside){setLoading(false);views.flyTo(topPose())}
   readyInside(run);
  });
 }
 // ── The next step gets ready while one looks at the present one, so that a click opens it at once: on the towers — the look of
 // an open floor, on a floor — the flat under the pointer (the first one on touch screens), in a flat — the view from inside.
 // Nothing of it is seen, and it stops as soon as something else is chosen; what is not ready by then comes behind the sign.
 let foreseen=0;
 function foresee(i,ms=160){
  clearTimeout(foreseen);if(quiet||state!=='floor'||navigator.connection?.saveData)return;
  foreseen=setTimeout(async()=>{
   const a=floorData?.apartments[i];if(state!=='floor'||!a?.model||readyFor(a)||job?.a===a&&job.floor===floor)return;
   if(!resting()||loader.classList.contains('is-on')){foresee(zoneHover??i);return}
   drop();const run=build(a,Promise.resolve()),free=()=>job===run&&!run.shown&&state==='floor';
   if(!await run.built||!free())return;
   await prepare(()=>focus.target(),free,{fresh:true,resting,dress:on=>{
    if(aptGroup)aptGroup.visible=!on;aptModel.visible=interior.visible=ghosts.visible=on;focus.setActive(on);planes[0].constant=on?apartmentCut():floorTop(floor)+1.2}});
   if(free())run.warm=true;
  },ms);
 }
 const insideOnly=on=>{for(const n of ['finish-cove','finish-entrance']){const o=aptModel?.getObjectByName(n);if(o)o.visible=on}};
 async function readyInside(run){
  const free=()=>job===run&&state==='apartment'&&!inside&&!quiet;if(run.room||!aptModel.userData.inside)return;
  do await breathe(200);while(free()&&!resting());if(!free())return;
  await walkMap(true);await breathe();await steps.prime();if(!free())return;
  const {eye,look,down}=aptModel.userData.inside,e=objToScene(eye[0],eye[1],EYE),pose=eyePose(e,objToScene(look[0],look[1],EYE).sub(e),down),view=camera.clone();
  view.position.setFromSpherical(new THREE.Spherical(pose.distance,pose.phi,pose.theta)).add(pose.target);view.lookAt(pose.target);view.near=.1;view.fov=insideFov();view.updateProjectionMatrix();view.updateMatrixWorld();
  await prepare(null,free,{fresh:true,resting,eye:view,dress:on=>{
   setCut(on?null:tower,apartmentCut());bakedLight.enter(on);copperBack(on);insideOnly(on);ghosts.visible=!on}});
  if(free())run.room=true;
 }
 // Begins on the opening page already, once the camera stands still (js/main.js).
 let swatch=null;   // the floors of an open storey (layFloors), a hand's breadth of each
 async function readyFloor(){
  const free=()=>!cutReady&&!quiet&&(state==='off'||state==='towers'||state==='tower')&&idle();if(swatch||!free())return;
  const {wood,tile}=interior.bareFloors();swatch=new THREE.Group();swatch.visible=false;
  for(const m of [wood,tile]){const o=new THREE.Mesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),m);o.position.copy(TOWERS.A.box.getCenter(new THREE.Vector3())).setY(floorTop(7)+.2);o.receiveShadow=true;swatch.add(o)}
  group.add(swatch);await breathe(300);
  await prepare(null,free,{fresh:true,resting,dress:on=>{setCut(on?tower||'A':null,floorTop(7)+1.2);indoor(on);swatch.visible=on}});
  if(free())cutReady=true;
  group.remove(swatch);swatch.children.forEach(o=>o.geometry.dispose());swatch=null;
 }
 // Loading sign in the middle of the view: painted before the work starts; its ring is a transform animation, which the
 // browser keeps turning while the page is busy. The picture is held (js/scene.js prepare) until walls, furniture and their
 // shaders are ready; then the apartment is drawn once, the sign goes and the camera flies.
 const loader=document.createElement('div');loader.className='apt-loader';loader.setAttribute('role','status');host.append(loader);
 function setLoading(on){if(quiet)return;if(!on)hold(false);loader.classList.toggle('is-on',on);loader.classList.remove('is-brief');
  if(!on)return;
  const shot=document.createElement('canvas');shot.width=renderer.domElement.width;shot.height=renderer.domElement.height;
  hold(false);renderFrame();shot.getContext('2d').drawImage(renderer.domElement,0,0);   // same task as the drawing: the buffer is cleared after it is shown
  loader.innerHTML='<b></b><i></i><span>Готовим квартиру</span>';loader.prepend(shot);
 }
 const painted=()=>new Promise(done=>{const t=setTimeout(done,150);requestAnimationFrame(()=>requestAnimationFrame(()=>{clearTimeout(t);done()}))});   // the timer: a hidden tab draws no frames
 const isCeiling=o=>o.name==='ceiling'||o.parent?.name==='ceiling';
 // Floors 5 and 7–16 have no partitions in the source model: their apartments are a reconstruction (data/floors `modelFloor`,
 // docs/TYPICAL-FLOORS.md) built once at floor 7 and lifted to the chosen floor; in the floor view they are cut like the building.
 // «Стены оболочки» in their GLB is the rooms' side of the facade: never drawn itself, applyFinish paints with it.
 const doorColour=m=>{const own=m.name==='Двери'&&[...buildingMaterials].find(b=>/SOSNA_GORIZONTAL/.test(b.name||''));if(own)m.color.copy(own.color)};   // doors as on the modelled floors
 const modelLift=()=>floorData?.modelFloor?floorTop(floor)-floorTop(floorData.modelFloor):0;
 // The flats of an open floor lie on their parquet, bathrooms and loggias on tiles, instead of bare white slabs. Every flat has
 // a shade of its own; under the pointer its floor lights up.
 const at=([X,Y])=>new THREE.Vector2(modelOffset.x-X/1000,-(modelOffset.z+Y/1000)),inWalls=a=>[...(a.ceilObj?.outer||[]),...(a.floorObj?.outer||[])].map(l=>new THREE.Shape(l.map(at)));
 function flatFloor(shapes){
  const geo=new THREE.ShapeGeometry(shapes).rotateX(-Math.PI/2),p=geo.attributes.position,uv=geo.attributes.uv;for(let k=0;k<p.count;k++)uv.setXY(k,p.getX(k)/1.2,-p.getZ(k)/1.2);return geo;
 }
 function layFloors(d,g,n){
  const base=interior.bareFloors(),y=floorTop(n);
  const lay=(shapes,kind,h,i)=>{
   const geo=flatFloor(shapes);
   const tint=new THREE.Color(APT_COLORS[i%4]),m=new THREE.Mesh(geo,base[kind].clone());m.material.color.multiply(new THREE.Color(1,1,1).lerp(tint,.22));
   m.position.y=y+h;m.receiveShadow=true;m.userData={bare:base[kind],apt:i};m.raycast=()=>{};g.add(m)};
  d.apartments.forEach((a,i)=>{
   const own=inWalls(a);if(own.length)lay(own,'wood',.014,i);
   if(a.interior)fetch(`data/interiors/${a.interior}.json`).then(r=>r.json()).then(l=>{
    const rects=[...(l.tiles||[]),...(l.outdoor?.floor||[])];if(aptGroup!==g||!rects.length)return;
    lay(rects.map(([a,b,c,e])=>new THREE.Shape([[a,b],[c,b],[c,e],[a,e]].map(at))),'tile',.02,i);setZoneHover(zoneHover)}).catch(()=>{});
  });
 }
 daylight?.onNight(()=>setZoneHover(zoneHover));
 function showReconstruction(d,g){
  const parts=new THREE.Group(),here=()=>aptGroup===g&&state==='floor';parts.visible=false;g.add(parts);   // shown together, once their shaders are there
  // Their walls lie in the very planes of the building's and the common walls and of each other: without an order they flicker.
  Promise.all(d.apartments.map((a,i)=>a.model&&new Promise(done=>loadGLB(a.model,gltf=>{
   done();if(aptGroup!==g)return;   // the floor was left meanwhile
   const m=gltf.scene;m.position.copy(modelOffset);m.position.y+=.01+modelLift();
   m.traverse(o=>{if(!o.isMesh)return;if(isCeiling(o)||/Паркет|оболочки/.test(o.material.name)){o.visible=false;return}
    doorColour(o.material);
    Object.assign(o.material,{clippingPlanes:planes,clipIntersection:true,clipShadows:true,side:o.material.transparent?o.material.side:THREE.FrontSide},o.material.transparent?null:{polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-10-10*i});o.castShadow=o.receiveShadow=true});
   parts.add(m);
  },undefined,err=>{done();console.error('apartment reconstruction',err)})))).then(()=>here()&&prepare(null,here,{fresh:true,dress:on=>{parts.visible=on}}))
   .then(()=>{if(aptGroup===g){parts.visible=true;renderer.shadowMap.needsUpdate=true}});
 }
 // The floor is drawn from the interior contour traced from the apartment's walls (`floorObj`,
 // tools/explorer/apartment-floors.js, 2–4 cm in from the wall faces), not from the GLB's own floor, which follows the
 // cut outline and ran under the walls, onto the slab edge and the balconies. Same parquet material, 14 mm above the
 // building's own floor surface (floorTop), so the two never share a depth.
 function floorFromContour(a){
  const root=aptModel.getObjectByName(a.model.split('/').pop().replace('.glb',''))||aptModel.children[0];let mat=null;
  aptModel.traverse(o=>{if(o.isMesh){if(o.material.name==='Паркет')mat=o.material;o.visible=!!a.reconstructed&&!/Паркет|оболочки/.test(o.material.name)&&!isCeiling(o);if(a.reconstructed)doorColour(o.material)}});   // see showModel; a reconstruction has no walls in the building, so its own are drawn
  if(!mat||!a.floorObj)return;
  aptModel.updateMatrixWorld(true);
  const toShape=([X,Y])=>{const p=root.localToWorld(new THREE.Vector3(X,0,-Y));return new THREE.Vector2(p.x,-p.z)};
  const inside=(pt,poly)=>{let h=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a.y>pt.y)!==(b.y>pt.y)&&pt.x<(b.x-a.x)*(pt.y-a.y)/(b.y-a.y)+a.x)h=!h}return h};
  // The contour stops at door leaves and jambs: white strips showed there once a door opened. `ceilObj` goes 8 cm into the
  // walls and across the doorways, but misses rooms in the 4-room flats of tower A: both are laid, in one plane, with the slits
  // under the leaves (≤10 cm wide) closed.
  const span=(h,k)=>Math.max(...h.map(p=>p[k]))-Math.min(...h.map(p=>p[k])),slit=h=>Math.min(span(h,0),span(h,1))<=100&&Math.max(span(h,0),span(h,1))<=1100;
  const holes=a.floorObj.holes.filter(h=>!slit(h)).map(h=>h.map(toShape)),shapes=[...(a.ceilObj?.outer||[]),...a.floorObj.outer].map((o,n)=>{
   const sh=new THREE.Shape(o.map(toShape));if(n>=(a.ceilObj?.outer.length||0))holes.filter(h=>inside(h[0],sh.getPoints())).forEach(h=>sh.holes.push(new THREE.Path(h)));return sh});
  const g=new THREE.ShapeGeometry(shapes);g.rotateX(-Math.PI/2);   // (x, −z) plane → floor, normal up
  const pos=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i)/1.2,-pos.getZ(i)/1.2);   // parquet repeats every 1.2 m, as built
  const floorMesh=new THREE.Mesh(g,interior.floorMaterial(a)||mat);floorMesh.receiveShadow=true;floorMesh.name='floor';   // furnished: the concept's light oak
  floorMesh.position.set(-aptModel.position.x,floorTop(floor)+.014-aptModel.position.y,-aptModel.position.z);   // world coordinates inside aptModel
  aptModel.add(floorMesh);
 }
 // The apartment view keeps the building's own floor: its facade, windows, balconies, walls and doors are the source model's
 // (floor 6 has its interior modelled). Only what is above the apartment goes: the cut sits 25 cm under the next floor,
 // below the slab above. The apartment GLB is not drawn (its walls are the same faces as the building's and would fight
 // with them); it gives the floor contour's frame, the camera fit and the inside data. Inside, nothing is cut at all.
 const apartmentCut=()=>floorTop(floor)+STOREY-.25;
 // ── Finish of the reference apartment (`finish` in its lighting file, data/interiors/lighting/<id>.json). The building's
 // wall paint is the facade's KRASKA-13, travertine-shaded, so inside it reads grey stone. Here the apartment GLB's own wall
 // faces that face its rooms (a corner inside the floor contour or within 12 cm of it; the facade's outer skin is 25+ cm out) are
 // drawn in warm white in front of the building's; a flat ceiling at the finish height is seen from below only.
 // Apartments without a finish keep the building's look.
 // An object of the model that the drawing does not have (layout `remove`: a washing machine inside a bath tub): its triangles go.
 function stripBox([x0,y0,x1,y1,h,only],toRoot){   // `only` — of this material
  const v=new THREE.Vector3(),low=floorTop(floor);
  aptModel.traverse(o=>{if(!o.isMesh||o.material.name==='Фаянс'||only&&!o.material.name.startsWith(only)||!o.geometry.index)return;
   const P=o.geometry.attributes.position,I=o.geometry.index.array,keep=[];
   const within=i=>{v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);const y=v.y-low;v.applyMatrix4(toRoot);return v.x>=x0&&v.x<=x1&&-v.z>=y0&&-v.z<=y1&&y<h/1000};
   for(let i=0;i<I.length;i+=3)if(!(within(I[i])&&within(I[i+1])&&within(I[i+2])))keep.push(I[i],I[i+1],I[i+2]);
   if(keep.length<I.length)o.geometry.setIndex(keep)});
 }
 // Furniture that is part of the building model itself (layout `clear`: desks with office chairs in the penthouses):
 // its triangles leave the building, once per apartment; walls and slabs are larger than the box and stay.
 const cleared=new Set();
 function clearBuilding(a,boxes,root){
  if(!boxes.length||cleared.has(a.interior))return;cleared.add(a.interior);
  const low=floorTop(floor),v=new THREE.Vector3(),world=boxes.map(([x0,y0,x1,y1,h])=>{
   const b=new THREE.Box3().setFromPoints([[x0,y0],[x1,y1]].map(([X,Y])=>root.localToWorld(new THREE.Vector3(X,0,-Y))));b.min.y=low-.02;b.max.y=low+h/1000;return b});
  group.traverse(o=>{
   if(!o.isMesh||!o.geometry.index||![].concat(o.material).some(m=>buildingMaterials.has(m)))return;
   const g=o.geometry,P=g.attributes.position,I=g.index.array,inv=o.matrixWorld.clone().invert();if(!g.boundingBox)g.computeBoundingBox();
   for(const w of world){
    const b=w.clone().applyMatrix4(inv);if(!b.intersectsBox(g.boundingBox))continue;
    const within=i=>b.containsPoint(v.fromBufferAttribute(P,i));let n=0;
    for(let i=0;i<I.length;i+=3)if(within(I[i])&&within(I[i+1])&&within(I[i+2])){I[i+1]=I[i+2]=I[i];n++}   // a triangle of one point draws nothing
    if(n)g.index.needsUpdate=true;
   }});
 }
 function applyFinish(a){
  const f=interior.finish;if(!f||!aptModel||job?.a!==a||!a.floorObj||aptModel.getObjectByName('finish'))return;
  const root=aptModel.getObjectByName(a.model.split('/').pop().replace('.glb',''))||aptModel.children[0];
  aptModel.updateMatrixWorld(true);const toRoot=new THREE.Matrix4().copy(root.matrixWorld).invert();
  for(const box of [...interior.removed,...interior.cleared])stripBox(box,toRoot);
  const loops=a.floorObj.outer,GROW=120;
  const far=loops.map(l=>{const xs=l.map(p=>p[0]),ys=l.map(p=>p[1]);return [Math.min(...xs)-GROW,Math.min(...ys)-GROW,Math.max(...xs)+GROW,Math.max(...ys)+GROW]});
  const near=(X,Y)=>loops.some((l,at)=>{const e=far[at];if(X<e[0]||Y<e[1]||X>e[2]||Y>e[3])return false;let h=false,d=1e9;for(let i=0,j=l.length-1;i<l.length;j=i++){const [ax,ay]=l[i],[bx,by]=l[j];
   if((ay>Y)!==(by>Y)&&X<(bx-ax)*(Y-ay)/(by-ay)+ax)h=!h;const ex=bx-ax,ey=by-ay,t=Math.max(0,Math.min(1,((X-ax)*ex+(Y-ay)*ey)/(ex*ex+ey*ey||1)));d=Math.min(d,Math.hypot(X-ax-t*ex,Y-ay-t*ey))}
   return h||d<GROW});
  const group=new THREE.Group();group.name='finish';
  const ch=Math.min(f.ceilingHeight,(floorData?.clearHeight??Infinity)-40);
  const floorY=floorTop(floor)+.014,ceilY=floorTop(floor)+ch/1000;
  const {walls:wallMat,ceiling:ceilMat,doors:doorMat}=interior.finishMaterials(floorY,ceilY);
  if(f.doors&&doorMat)doorShader(doorMat);
  const v=new THREE.Vector3(),va=new THREE.Vector3(),vb=new THREE.Vector3(),vc=new THREE.Vector3(),vn=new THREE.Vector3();
  aptModel.traverse(o=>{
   if(!o.isMesh||isCeiling(o))return;
   if(f.doors&&doorMat&&o.material.name==='Двери'){
    const g=o.geometry.clone(),P=g.attributes.position,N=g.attributes.normal,k=5/o.matrixWorld.getMaxScaleOnAxis()/1000,grown=new Float32Array(P.count*3);   // 5 mm larger, over the plaster and the old leaf
    const at=i=>`${P.getX(i).toFixed(4)},${P.getY(i).toFixed(4)},${P.getZ(i).toFixed(4)}`,sum=new Map();   // one direction per corner: no cracks the light old door shines through
    for(let i=0;i<P.count;i++){const q=at(i);if(!sum.has(q))sum.set(q,new THREE.Vector3());sum.get(q).add(v.fromBufferAttribute(N,i).normalize())}
    for(let i=0;i<P.count;i++)v.fromBufferAttribute(P,i).addScaledVector(vn.copy(sum.get(at(i))).normalize(),k).toArray(grown,i*3);
    g.setAttribute('position',new THREE.BufferAttribute(grown,3));
    const mesh=new THREE.Mesh(g,doorMat);o.updateMatrix();mesh.matrix.copy(o.matrix);mesh.matrixAutoUpdate=false;mesh.receiveShadow=true;mesh.name='finish-doors';mesh.userData.finish=true;o.parent.add(mesh);o.material.color.set(f.doors);
    return;
   }
   if(!/^Стены/.test(o.material.name))return;
   const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,pos=g.attributes.position,m=new THREE.Matrix4().multiplyMatrices(toRoot,o.matrixWorld),back=m.clone().invert(),keepP=[],keepU=[];
   for(let t=0;t<pos.count;t+=3){let hit=false;for(let k=0;k<3&&!hit;k++){v.fromBufferAttribute(pos,t+k).applyMatrix4(m);hit=near(v.x,-v.z)}   // a long wall is two long triangles: any corner near the rooms
    if(!hit)continue;
    va.fromBufferAttribute(pos,t).applyMatrix4(m);vb.fromBufferAttribute(pos,t+1).applyMatrix4(m);vc.fromBufferAttribute(pos,t+2).applyMatrix4(m);
    vn.subVectors(vb,va).cross(v.subVectors(vc,va)).normalize();
    const useZ=Math.abs(vn.x)>Math.abs(vn.z);   // box-projected world-space UVs (2 m tile) for seamless decorative plaster
    const pts=[va,vb,vc];
    for(let k=0;k<3;k++){keepU.push((useZ?pts[k].z:pts[k].x)/2000,pts[k].y/2000);const q=pts[k].addScaledVector(vn,2.5).applyMatrix4(back);keepP.push(q.x,q.y,q.z)}   // plaster stands 2.5 mm off the model's wall: a depth offset either let the old wall through or drew thin lines
   }
   if(g!==o.geometry)g.dispose();if(!keepP.length)return;
   const w=new THREE.BufferGeometry();w.setAttribute('position',new THREE.Float32BufferAttribute(keepP,3));w.setAttribute('uv',new THREE.Float32BufferAttribute(keepU,2));w.computeVertexNormals();   // flat faces: the model's smoothed normals shaded walls in triangles around the doors
   const mesh=new THREE.Mesh(w,wallMat);o.updateMatrix();mesh.matrix.copy(o.matrix);mesh.matrixAutoUpdate=false;mesh.receiveShadow=true;o.parent.add(mesh);mesh.userData.finish=true;
  });
  for(const [x0,y0,x1,y1,h] of f.rails||[]){   // lower rails of door leaves the apartment model lacks triangles of (tools/interiors/walnut.py)
   const [p,q]=[[x0,y0],[x1,y1]].map(([X,Y])=>root.localToWorld(new THREE.Vector3(X,0,-Y)));
   const mesh=new THREE.Mesh(new THREE.BoxGeometry(p.distanceTo(q),h/1000,.012),doorMat);mesh.position.set((p.x+q.x)/2,floorY+h/2000,(p.z+q.z)/2).sub(aptModel.position);
   mesh.rotation.y=Math.atan2(p.z-q.z,q.x-p.x);mesh.receiveShadow=true;mesh.userData.finish=true;group.add(mesh);   // `finish`: not an obstacle for walking
  }
  const toShape=([X,Y])=>{const p=root.localToWorld(new THREE.Vector3(X,0,-Y));return new THREE.Vector2(p.x,-p.z)};
  for(const [A,B,[nx,ny],from=0] of interior.finish.panels||[]){   // a wall the apartment model lacks (LOST in tools/interiors/walnut.py)
   const [p,q,n]=[A,B,[A[0]+nx,A[1]+ny]].map(([X,Y])=>root.localToWorld(new THREE.Vector3(X,0,-Y))),L=p.distanceTo(q),low=floorY+from/1000,g=new THREE.PlaneGeometry(L,ceilY-low),uv=g.attributes.uv;
   for(let i=0;i<4;i++)uv.setXY(i,uv.getX(i)*L/2,uv.getY(i)*(ceilY-low)/2);
   const mesh=new THREE.Mesh(g,wallMat);mesh.position.set((p.x+q.x)/2,(low+ceilY)/2,(p.z+q.z)/2).sub(aptModel.position);mesh.rotation.y=Math.atan2(n.x-p.x,n.z-p.z);
   mesh.receiveShadow=true;group.add(mesh);
  }
  for(const [[x0,y0],[x1,y1]] of f.doorways||[]){   // the door in such a wall: lining through its thickness and a solid leaf (DOORWAY in tools/interiors/walnut.py)
   const box=(u0,u1,v0,v1,h0,h1)=>{   // u — along x, v — across, mm from the opening's corner; h from the floor
    const [p,q]=[[x0+u0,y0+v0],[x0+u1,y0+v1]].map(([X,Y])=>root.localToWorld(new THREE.Vector3(X,0,-Y)));
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(Math.abs(p.x-q.x),(h1-h0)/1000,Math.abs(p.z-q.z)),doorMat);
    mesh.position.set((p.x+q.x)/2,floorY+(h0+h1)/2000,(p.z+q.z)/2).sub(aptModel.position);mesh.receiveShadow=true;mesh.userData.finish=true;group.add(mesh)};
   const W=x1-x0,D=y1-y0;box(-50,48,-14,D+14,0,2110);box(W-48,W+50,-14,D+14,0,2110);box(48,W-48,-14,D+14,2040,2110);box(52,W-52,20,60,8,2036);
  }
  // Floor 17 has no `ceilObj`, and its floor contour is a 2 cm staircase that stops short of the slanted glazing: `indoorObj` runs along the glass.
  const shapes=[...(a.ceilObj?.outer||(a.indoorObj?[a.indoorObj]:[])),...a.floorObj.outer].map(l=>new THREE.Shape(l.map(toShape))),cg=new THREE.ShapeGeometry(shapes);cg.rotateX(-Math.PI/2);
  // `ceilObj` runs 8 cm into the walls and over the fixtures the floor contour goes around (tools/explorer/apartment-floors.js);
  // the floor contour adds the rooms it misses (4-room flats of tower A).
  const ceiling=new THREE.Mesh(cg,ceilMat);   // normal up, back side drawn: seen from below only
  // Clear height of the building model on this floor (`clearHeight`, data/floors/<T-FF>.json): on floors 5, 8, 11, 14, 16
  // of tower A its ceiling face is 2.59 m above the floor, not 3.39 m; the finish ceiling stays just under it.
  ceiling.position.set(-aptModel.position.x,ceilY-aptModel.position.y,-aptModel.position.z);ceiling.receiveShadow=true;
  ceiling.name='finish-ceiling';group.add(ceiling);aptModel.add(group);
  applyTrim(a);tintDoors();
  const fl=aptModel.getObjectByName('floor');if(fl)fl.material=interior.floorMaterial(a)||fl.material;
 }
 // Dark perimeter baseboards (1 draw call) and living-room ceiling cove LED + warm wall-wash (2 draw calls, inside only).
 function applyTrim(a){
  const f=interior.finish;if(!f||(!f.baseboard&&!f.cove&&!f.moldings)||!aptModel||job?.a!==a||!a.floorObj)return;
  const finishGroup=aptModel.getObjectByName('finish');if(!finishGroup)return;
  const prev=finishGroup.getObjectByName('finish-trim');
  if(prev){prev.traverse(o=>{if(o.isMesh)o.geometry.dispose()});finishGroup.remove(prev)}
  const ch=Math.min(f.ceilingHeight,(floorData?.clearHeight??Infinity)-40);
  const floorY=floorTop(floor)+.014,ceilY=floorTop(floor)+ch/1000;
  const mats=interior.finishMaterials(floorY,ceilY);if(!mats)return;
  const root=aptModel.getObjectByName(a.model.split('/').pop().replace('.glb',''))||aptModel.children[0];
  aptModel.updateMatrixWorld(true);
  const toW=([X,Y])=>{const p=root.localToWorld(new THREE.Vector3(X,0,-Y));return [p.x,p.z]};
  const pip=(X,Y,poly)=>{let h=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [ax,ay]=poly[i],[bx,by]=poly[j];if((ay>Y)!==(by>Y)&&X<(bx-ax)*(Y-ay)/(by-ay)+ax)h=!h}return h};
  const inApt=(X,Y)=>a.floorObj.outer.some(l=>pip(X,Y,l))&&!(a.floorObj.holes||[]).some(l=>pip(X,Y,l));
  const segDist=(px,py,ax,ay,bx,by)=>{const ex=bx-ax,ey=by-ay,t=Math.max(0,Math.min(1,((px-ax)*ex+(py-ay)*ey)/(ex*ex+ey*ey||1)));return Math.hypot(px-ax-t*ex,py-ay-t*ey)};
  const cutOuts=[];
  for(const d of twin?.doors||[])if(d.line)cutOuts.push({line:d.line,pad:150});
  for(const line of f.doorways||[])cutOuts.push({line,pad:150});
  for(const [x0,y0,x1,y1] of f.bare||[])cutOuts.push({line:[[x0,y0],[x1,y1]],pad:60});   // floor edge without a wall behind it
  for(const w of twin?.windowsObj?.panes||[])if((w.sill??0)<200)cutOuts.push({line:w.line,pad:175});
  const isOpening=(X,Y)=>cutOuts.some(({line:[[ax,ay],[bx,by]],pad})=>segDist(X,Y,ax,ay,bx,by)<pad);
  const trim=new THREE.Group();trim.name='finish-trim';
  trim.position.set(-aptModel.position.x,-aptModel.position.y,-aptModel.position.z);
  const pushQuad=(pos,uv,a0,a1,b1,b0,v0=0,v1=1)=>{
   pos.push(...a0,...a1,...b1,...a0,...b1,...b0);
   uv.push(0,v0,0,v1,1,v1,0,v0,1,v1,1,v0);
  };
  if(f.baseboard){
   const bPos=[],bUv=[],BH=.085,BD=.015;
   const allLoops=[...a.floorObj.outer,...(a.floorObj.holes||[])];
   for(const loop of allLoops){
    for(let i=0;i<loop.length;i++){
     const p0=loop[i],p1=loop[(i+1)%loop.length],lenMm=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]);
     if(lenMm<30)continue;
     const steps=Math.max(1,Math.ceil(lenMm/180));
     let runStart=-1;
     const emitRun=(s0,s1)=>{
      const A=[p0[0]+(p1[0]-p0[0])*s0,p0[1]+(p1[1]-p0[1])*s0],B=[p0[0]+(p1[0]-p0[0])*s1,p0[1]+(p1[1]-p0[1])*s1];
      if(Math.hypot(B[0]-A[0],B[1]-A[1])<30)return;
      const mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2,dx=B[0]-A[0],dy=B[1]-A[1],dl=Math.hypot(dx,dy);
      let nx=-dy/dl,ny=dx/dl;if(!inApt(mx+nx*45,my+ny*45)){nx=-nx;ny=-ny}
      const [ax,az]=toW(A),[bx,bz]=toW(B),[ax2,az2]=toW([A[0]+nx*BD*1000,A[1]+ny*BD*1000]),[bx2,bz2]=toW([B[0]+nx*BD*1000,B[1]+ny*BD*1000]);
      // Front face (into room) + top bevel cap
      const fCross=(bx2-ax2)*(az2-az)-(bz2-az2)*(ax2-ax);
      const y0=floorY,y1=floorY+BH;
      if(fCross<0){
       pushQuad(bPos,bUv,[ax2,y0,az2],[ax2,y1,az2],[bx2,y1,bz2],[bx2,y0,bz2]);
       pushQuad(bPos,bUv,[ax2,y1,az2],[ax,y1,az],[bx,y1,bz],[bx2,y1,bz2]);
      }else{
       pushQuad(bPos,bUv,[bx2,y0,bz2],[bx2,y1,bz2],[ax2,y1,az2],[ax2,y0,az2]);
       pushQuad(bPos,bUv,[bx2,y1,bz2],[bx,y1,bz],[ax,y1,az],[ax2,y1,az2]);
      }
     };
     for(let k=0;k<=steps;k++){
      const blocked=k===steps||isOpening(p0[0]+(p1[0]-p0[0])*(k+.5)/steps,p0[1]+(p1[1]-p0[1])*(k+.5)/steps);
      if(!blocked&&runStart<0)runStart=k/steps;
      else if(blocked&&runStart>=0){emitRun(runStart,k/steps);runStart=-1}
     }
    }
   }
   if(bPos.length){
    const bg=new THREE.BufferGeometry();bg.setAttribute('position',new THREE.Float32BufferAttribute(bPos,3));bg.setAttribute('uv',new THREE.Float32BufferAttribute(bUv,2));bg.computeVertexNormals();
    const bm=new THREE.Mesh(bg,mats.baseboard);bm.receiveShadow=true;bm.name='finish-baseboard';bm.userData.finish=true;trim.add(bm);
   }
  }
  if(f.cove){
   const lPos=[],lUv=[],wPos=[],wUv=[];
   for(const [x0,y0,x1,y1] of f.cove){   // straight sides of the rooms, the room on the left of each (tools/interiors/walnut.py)
    const p0=[x0,y0],p1=[x1,y1],mx=(x0+x1)/2,my=(y0+y1)/2;
    const dx=p1[0]-p0[0],dy=p1[1]-p0[1],dl=Math.hypot(dx,dy);
    let nx=-dy/dl,ny=dx/dl;if(!inApt(mx+nx*50,my+ny*50)){nx=-nx;ny=-ny}
    const [ax,az]=toW([p0[0]+nx*24,p0[1]+ny*24]),[bx,bz]=toW([p1[0]+nx*24,p1[1]+ny*24]);
    const [axW,azW]=toW([p0[0]+nx*32,p0[1]+ny*32]),[bxW,bzW]=toW([p1[0]+nx*32,p1[1]+ny*32]);
    // Thin luminous LED strip tucked right below the ceiling
    pushQuad(lPos,lUv,[ax,ceilY-.026,az],[ax,ceilY-.004,az],[bx,ceilY-.004,bz],[bx,ceilY-.026,bz]);
    // Soft warm indirect wall-wash ribbon fading downward from ceiling (v=1 top → v=0 bottom)
    pushQuad(wPos,wUv,[axW,ceilY-.36,azW],[axW,ceilY-.006,azW],[bxW,ceilY-.006,bzW],[bxW,ceilY-.36,bzW],0,1);
   }
   const coveGroup=new THREE.Group();coveGroup.name='finish-cove';coveGroup.visible=inside;
   if(lPos.length){
    const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(lPos,3));lg.setAttribute('uv',new THREE.Float32BufferAttribute(lUv,2));lg.computeVertexNormals();
    const lm=new THREE.Mesh(lg,mats.coveLed);lm.name='finish-cove-led';lm.userData.finish=true;coveGroup.add(lm);
   }
   if(wPos.length){
    const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(wPos,3));wg.setAttribute('uv',new THREE.Float32BufferAttribute(wUv,2));
    const wm=new THREE.Mesh(wg,mats.coveWash);wm.name='finish-cove-wash';wm.userData.finish=true;wm.renderOrder=3;coveGroup.add(wm);
   }
   trim.add(coveGroup);
  }
  if(f.moldings){
   // Architectural boiserie wall molding frames in the living room (1 single merged mesh = +1 draw call).
   const mPos=[],mUv=[];
   const emitBar=(ax,az,bx,bz,nxW,nzW,y0,y1,depth)=>{
    const ax2=ax+nxW*depth,az2=az+nzW*depth,bx2=bx+nxW*depth,bz2=bz+nzW*depth;
    // Check orientation so front face normal points along (nxW, nzW) into the room
    const ex=bx-ax,ez=bz-az;
    const ccw=ez*nxW-ex*nzW>0;
    const pA0=ccw?[ax2,y0,az2]:[bx2,y0,bz2],pA1=ccw?[ax2,y1,az2]:[bx2,y1,bz2],pB1=ccw?[bx2,y1,bz2]:[ax2,y1,az2],pB0=ccw?[bx2,y0,bz2]:[ax2,y0,az2];
    const wA0=ccw?[ax,y0,az]:[bx,y0,bz],wA1=ccw?[ax,y1,az]:[bx,y1,bz],wB1=ccw?[bx,y1,bz]:[ax,y1,az],wB0=ccw?[bx,y0,bz]:[ax,y0,az];
    pushQuad(mPos,mUv,pA0,pA1,pB1,pB0);   // front face
    pushQuad(mPos,mUv,pA1,wA1,wB1,pB1);   // top bevel
    pushQuad(mPos,mUv,wA0,pA0,pB0,wB0);   // bottom bevel
    pushQuad(mPos,mUv,wA0,wA1,pA1,pA0);   // left cap
    pushQuad(mPos,mUv,pB0,pB1,wB1,wB0);   // right cap
   };
   const addFrame=(A,B,nx,ny,y0,y1)=>{
    const [ax,az]=toW([A[0]+nx*4,A[1]+ny*4]),[bx,bz]=toW([B[0]+nx*4,B[1]+ny*4]);
    const [axN,azN]=toW([A[0]+nx*1004,A[1]+ny*1004]);
    const nxW=axN-ax,nzW=azN-az,nl=Math.hypot(nxW,nzW)||1,unx=nxW/nl,unz=nzW/nl;
    const tx=bx-ax,tz=bz-az,L=Math.hypot(tx,tz);if(L<.25)return;
    const utx=tx/L,utz=tz/L;
    // Two-step neoclassical molding profile: outer crisp bead (24 mm × 14 mm) + recessed inner fillet (10 mm × 7 mm)
    const addRect=(ins,bw,dep)=>{
     const x0=ax+utx*ins,z0=az+utz*ins,x1=bx-utx*ins,z1=bz-utz*ins,lo=y0+ins,hi=y1-ins;
     emitBar(x0,z0,x1,z1,unx,unz,hi-bw,hi,dep);                     // top rail
     emitBar(x0,z0,x1,z1,unx,unz,lo,lo+bw,dep);                     // bottom rail
     emitBar(x0,z0,x0+utx*bw,z0+utz*bw,unx,unz,lo+bw,hi-bw,dep);    // left stile
     emitBar(x1-utx*bw,z1-utz*bw,x1,z1,unx,unz,lo+bw,hi-bw,dep);    // right stile
    };
    addRect(0,.024,.014);
    addRect(.024,.011,.007);
   };
   const addPair=(A,B,nx,ny)=>{
    addFrame(A,B,nx,ny,floorY+.84,Math.min(ceilY-.30,floorY+2.64));
    addFrame(A,B,nx,ny,floorY+.20,floorY+.68);
   };
   for(const [A,B,[nx,ny]] of f.moldings)addPair(A,B,nx,ny);   // places per apartment: data/interiors/lighting/<id>.json
   if(mPos.length){
    const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.Float32BufferAttribute(mPos,3));mg.setAttribute('uv',new THREE.Float32BufferAttribute(mUv,2));mg.computeVertexNormals();
    const mm=new THREE.Mesh(mg,mats.molding);mm.receiveShadow=true;mm.name='finish-moldings';mm.userData.finish=true;trim.add(mm);
   }
  }
  finishGroup.add(trim);
 }

 // ── Focus: the other apartments of the floor slightly darker (and softly blurred, js/focus.js); the chosen one untouched.
 // Their walls, doors and fixtures are faces of the building model, shared with the whole tower, so a material can not
 // change for them alone. Instead a top-down mask of their rooms (their `floorObj`, 12 cm wider so it takes the wall faces;
 // the chosen apartment cut out) is given to the building shader: there, between this floor's slab and the cut, the colour
 // is darkened. Facade, glazing, frames and balcony metal are not in the mask (filtered by material), so the silhouette of
 // the floor stays as it is. Floors without partitions in the model (reconstruction) get the other apartments' own GLBs,
 // opaque and darkened the same way.
 const MASK_RES=.04,MASK_GROW=.12;
 const mask={tex:{value:null},box:{value:new THREE.Vector4()},band:{value:new THREE.Vector2()},mode:{value:0},dim:{value:.8}};
 const focus=createFocus(renderer,mask);
 // Building materials by the ArchiCAD names; same roles as tools/apartments/build.py: glazing, frames and railings,
 // copper and dark trims keep their own look; the rest (paint, laminate, wood doors, sanitary ware, chrome) is interior.
 const FACADE=/STEKLO|ALUMINIJ|ZELEZO|NERZAV|CINK|MED|GDLM/i,GHOST_MATS=new Set(['Стены','Двери','Фаянс','Хром','Паркет']);
 function maskShader(m){   // darken what is in the mask
  const prev=m.onBeforeCompile,prevKey=m.customProgramCacheKey;
  m.onBeforeCompile=(s,r)=>{prev?.call(m,s,r);
   Object.assign(s.uniforms,{domraMask:mask.tex,domraMaskBox:mask.box,domraMaskBand:mask.band,domraMaskMode:mask.mode,domraMaskDim:mask.dim});
   s.vertexShader='varying vec3 vDomraMaskW;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvDomraMaskW=(modelMatrix*vec4(transformed,1.)).xyz;');
   s.fragmentShader='varying vec3 vDomraMaskW;uniform sampler2D domraMask;uniform vec4 domraMaskBox;uniform vec2 domraMaskBand;uniform float domraMaskMode,domraMaskDim;\n'+
    s.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    bool domraIn=false;
    if(domraMaskMode>.5){vec2 t=(vDomraMaskW.xz-domraMaskBox.xy)/domraMaskBox.zw;
     domraIn=vDomraMaskW.y>domraMaskBand.x&&vDomraMaskW.y<domraMaskBand.y&&all(greaterThan(t,vec2(0.)))&&all(lessThan(t,vec2(1.)))&&texture2D(domraMask,t).r>.5;}`)
     .replace('#include <dithering_fragment>','#include <dithering_fragment>\n    if(domraIn)gl_FragColor.rgb*=domraMaskDim;');
  };
  m.customProgramCacheKey=()=>(prevKey?.call(m)??'')+'|mask';m.needsUpdate=true;
 }
 for(const m of buildingMaterials)if(!FACADE.test(m.name||'')&&!m.transparent)maskShader(m);
 for(const m of buildingMaterials)if(/STEKLO_PROZRACNOE|SOSNA_GORIZONTAL|STEKLO_GOLUBOE|METALL-ALUMINIJ/.test(m.name||''))doorShader(m);   // door leaves and their panes: open in front of the walker
 const mctx=document.createElement('canvas').getContext('2d');
 function newMaskTexture(){mask.tex.value?.dispose();mask.tex.value=new THREE.CanvasTexture(mctx.canvas);
  Object.assign(mask.tex.value,{flipY:false,generateMipmaps:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter})}
 newMaskTexture();
 const objToXZ=([X,Y])=>[modelOffset.x-X/1000,modelOffset.z+Y/1000];   // same root transform as the building
 function drawMask(t,n,chosen){
  const b=TOWERS[t].box,c=mctx.canvas,w=Math.ceil((b.max.x-b.min.x)/MASK_RES),h=Math.ceil((b.max.z-b.min.z)/MASK_RES);
  if(c.width!==w||c.height!==h){c.width=w;c.height=h;newMaskTexture()}   // a GPU texture keeps its first size: a new one per size
  mask.box.value.set(b.min.x,b.min.z,c.width*MASK_RES,c.height*MASK_RES);mask.band.value.set(floorTop(n)-.03,floorTop(n)+STOREY);   // from the slab top (their floors too)
  const path=a=>{mctx.beginPath();for(const loop of a.floorObj.outer)loop.forEach((p,i)=>{const [x,z]=objToXZ(p);mctx[i?'lineTo':'moveTo']((x-b.min.x)/MASK_RES,(z-b.min.z)/MASK_RES)});mctx.closePath()};
  mctx.lineJoin='round';mctx.fillStyle=mctx.strokeStyle='#fff';
  for(const a of floorData.apartments)if(a!==chosen&&a.floorObj){path(a);mctx.fill();mctx.lineWidth=2*MASK_GROW/MASK_RES;mctx.stroke()}
  mctx.globalCompositeOperation='destination-out';   // never the chosen apartment's own wall faces (2–4 cm off its contour)
  if(chosen.floorObj){path(chosen);mctx.fill();mctx.lineWidth=2*.06/MASK_RES;mctx.stroke()}mctx.globalCompositeOperation='source-over';
  mask.tex.value.needsUpdate=true;
 }
 // Reconstructed floors only: the other apartments' GLBs (≈1 MB each), loaded once per floor visit.
 const ghosts=new THREE.Group();ghosts.visible=false;group.add(ghosts);const ghostOf=new Map();
 function showGhosts(a){
  mask.mode.value=a?1:0;ghosts.visible=!!a;focus.setActive(!!a);
  if(!a)return;
  drawMask(tower,floor,a);
  for(const o of floorData.apartments){const g=ghostOf.get(o.model);if(g)g.visible=o!==a}
 }
 /** Resolves when they are in place (hidden until showGhosts). */
 function loadGhosts(a){
  const wait=[];if(!floorData.modelFloor)return;   // floors 4, 6, 17: the building has their partitions
  for(const o of floorData.apartments){
   const g=ghostOf.get(o.model);if(g){g.visible=o!==a;continue}
   if(!o.model||!o.floorObj)continue;ghostOf.set(o.model,new THREE.Group());
   wait.push(new Promise(done=>loadGLB(o.model,gltf=>{
    done();const holder=ghostOf.get(o.model);if(!holder)return;   // the floor was left meanwhile
    gltf.scene.position.copy(modelOffset);gltf.scene.position.y+=.01+modelLift();
    let wood=null;gltf.scene.traverse(m=>{if(!m.isMesh)return;
     if(isCeiling(m)||!GHOST_MATS.has(m.material.name)){m.visible=false;return}
     doorColour(m.material);m.material=m.material.clone();Object.assign(m.material,{clippingPlanes:planes,clipIntersection:true,side:THREE.FrontSide});maskShader(m.material);
     m.castShadow=false;m.receiveShadow=true;
     if(m.material.name==='Паркет'){m.visible=false;wood??=m.material}   // the model's own floor runs out through the facade
    });
    if(wood){const f=new THREE.Mesh(flatFloor(inWalls(o)),wood);f.position.y=floorTop(floorData.floor)+.012;f.receiveShadow=true;holder.add(f)}
    holder.add(gltf.scene);holder.visible=job?.a!==o;ghosts.add(holder);
   },undefined,err=>{done();console.error('apartment ghost',err)})));
  }
  return Promise.all(wait);
 }
 function dropGhosts(){
  showGhosts(null);
  ghostOf.forEach(g=>g.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose()}}));ghostOf.clear();ghosts.clear();
 }
 // Wall tops of the chosen apartment: a thin graphite line along the top edges of its walls, partitions included. The walls
 // drawn are the building's; the apartment GLB has the same faces, so the edges are taken from it:
 // - partitions stop at the ceiling: the outline of their top faces (edges used by one top triangle only), 5 mm above them;
 //   where a wall goes on to the slab, its last 30 cm are in the GLB's ceiling part: the top edges of those faces;
 // - walls that go on up to the slab are cut by the section: where their faces meet the cut, 6 mm in front of each face.
 // So no line shares a depth with the surface it marks. The lines are also drawn 4 cm nearer the eye along each pixel's ray
 // (same place on screen): the reference flat's warm wall copies (applyFinish) are depth-offset forward and would cover them. Left out: the caps the build put on the apartment's outline (they
 // stand inside the walls it shares with its neighbours) and anything below 2.3 m (window sills).
 const EDGE_COLOR=0x30343a,EDGE_PX=1.5;
 function wallTops(a){
  focus.setEdges(null);if(!aptModel||!a.outlineObj)return;
  const root=aptModel.getObjectByName(a.model.split('/').pop().replace('.glb',''))||aptModel.children[0];
  aptModel.updateMatrixWorld(true);const toRoot=new THREE.Matrix4().copy(root.matrixWorld).invert();
  const ol=a.outlineObj,mid=new THREE.Vector3(),onOutline=(p,q)=>{mid.addVectors(p,q).multiplyScalar(.5).applyMatrix4(toRoot);const X=mid.x,Y=-mid.z;
   return ol.some(([ax,ay],i)=>{const [bx,by]=ol[(i+1)%ol.length],ex=bx-ax,ey=by-ay,t=Math.max(0,Math.min(1,((X-ax)*ex+(Y-ay)*ey)/(ex*ex+ey*ey||1)));return Math.hypot(X-ax-t*ex,Y-ay-t*ey)<30})};   // mm
  const cut=apartmentCut()-.004,low=floorTop(floor)+2.3,UP=.005,OFF=.006,out=[];
  const v=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()],n=new THREE.Vector3(),e=new THREE.Vector3();
  const push=(p,q)=>{if(!onOutline(p,q))out.push(p.x,p.y,p.z,q.x,q.y,q.z)};
  aptModel.traverse(o=>{
   if(!o.isMesh||o.userData.finish)return;
   const ceil=isCeiling(o);if(!ceil&&o.material.name!=='Стены')return;   // the ceiling part holds the walls' last 30 cm up to the slab
   const pos=o.geometry.attributes.position,idx=o.geometry.index,count=idx?idx.count:pos.count,tops=new Map();
   const key=p=>`${Math.round(p.x*1e3)},${Math.round(p.y*1e3)},${Math.round(p.z*1e3)}`;
   for(let t=0;t<count;t+=3){
    for(let k=0;k<3;k++)v[k].fromBufferAttribute(pos,idx?idx.getX(t+k):t+k).applyMatrix4(o.matrixWorld);
    n.subVectors(v[1],v[0]).cross(e.subVectors(v[2],v[0])).normalize();
    if(!ceil&&n.y>.9&&v[0].y>low&&v[0].y<cut){   // a top face: count its edges; the ones used once are its outline
     for(let k=0;k<3;k++){const p=v[k],q=v[(k+1)%3],ka=key(p),kb=key(q),id=ka<kb?ka+'|'+kb:kb+'|'+ka,r=tops.get(id);
      if(r)r.n++;else tops.set(id,{n:1,p:p.clone().setY(p.y+UP),q:q.clone().setY(q.y+UP)})}
     continue}
    if(Math.abs(n.y)>.5)continue;
    if(ceil){   // top edge of a wall face (the vertex left is lower), in front of the face
     for(let k=0;k<3;k++){const p=v[k],q=v[(k+1)%3];if(Math.abs(p.y-q.y)<.001&&v[(k+2)%3].y<p.y-.01&&p.y>low&&p.y<cut)push(p.clone().addScaledVector(n,OFF),q.clone().addScaledVector(n,OFF))}
     continue}
    const pts=[];
    for(let k=0;k<3;k++){const p=v[k],q=v[(k+1)%3],dp=p.y-cut,dq=q.y-cut;if((dp<0)!==(dq<0))pts.push(p.clone().lerp(q,dp/(dp-dq)).addScaledVector(n,OFF))}
    if(pts.length===2)push(pts[0],pts[1]);
   }
   tops.forEach(r=>{if(r.n===1)push(r.p,r.q)});
  });
  if(!out.length)return;
  const g=new LineSegmentsGeometry();g.setPositions(out);
  const m=new LineMaterial({color:EDGE_COLOR,linewidth:EDGE_PX,toneMapped:false});
  m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('vec4 end = modelViewMatrix * vec4( instanceEnd, 1.0 );',
   '$& start.xyz-=normalize(start.xyz)*.04;end.xyz-=normalize(end.xyz)*.04;')};   // 4 cm toward the eye along its own ray: same place on screen
  m.customProgramCacheKey=()=>'wall-tops';
  focus.setEdges(new LineSegments2(g,m));
 }
 // The whole apartment in frame: distance from its bounding sphere and the narrower of the two fields of view.
 // Dollhouse view of the chosen apartment: from outside the tower, three-quarters to its facade, 40° off vertical so the
 // rooms and the furniture show over the cut walls; framed on the apartment's own floor, and on wide screens shifted so
 // it sits in the part of the view the side panel leaves free.
 function topPose(){
  const box=new THREE.Box3().setFromObject(aptModel),c=box.getCenter(new THREE.Vector3()),s=box.getSize(new THREE.Vector3());
  const t=TOWERS[tower].box.getCenter(new THREE.Vector3()),v=THREE.MathUtils.degToRad(camera.fov/2),h=Math.atan(Math.tan(v)*camera.aspect),half=Math.min(v,h);
  const wide=camera.aspect>1.2,theta=Math.atan2(c.x-t.x,c.z-t.z)+.55,distance=Math.hypot(s.x,s.z)/2/Math.tan(half)*(wide?.95:1.12);
  const target=new THREE.Vector3(c.x,floorTop(floor)+.6,c.z);
  if(wide&&!touch())target.addScaledVector(new THREE.Vector3(Math.cos(theta),0,-Math.sin(theta)),-distance*.09);   // panel on the left
  return {target,phi:.61,theta,distance};
 }
 // The overview camera stops ~40 m from its target; a single apartment needs it closer, only while it is shown.
 let baseLimits=null;
 function apartmentLimits(on){
  if(on)views.limit(null);
  if(on&&!baseLimits){baseLimits={min:controls.minDistance};controls.minDistance=6}
  else if(!on&&baseLimits){controls.minDistance=baseLimits.min;baseLimits=null}
 }

 // ── Inside the apartment: eye height, drag to look around, click the floor to walk there.
 // The orbit target sits 5 cm in front of the eye, so orbiting is looking around; the camera limits are
 // loosened while inside and restored on the way out. One warm lamp under the ceiling lights the rooms.
 const EYE=1.6,LOOK=.05;let saved=null,lamp=null,tighten=0,night=0;
 const walker=createWalker({camera,controls,host}),coarse=matchMedia('(pointer:coarse)'),steps=createFootsteps();let walkKey='',underfoot=()=>'parquet';
 for(const type of ['pointerdown','pointerup','keydown'])addEventListener(type,()=>{if(inside)steps.wake()},true);
 // The entrance is a solid door on the drawings (ДГ-1), but its leaf in the model has a glass pane (744 × 1772 mm, 24–70 mm
 // outside the twin's door line) and the empty storey showed through it: a solid panel in the leaf's colour covers the pane.
 function entrancePanel(within,rings){
  const line=(twin?.doors||[]).find(d=>d.line&&/вход/.test(d.to))?.line,leaf=[...buildingMaterials].find(b=>/SOSNA_GORIZONTAL/.test(b.name||''));
  if(!line||!leaf||aptModel.getObjectByName('finish-entrance'))return;
  const [[x1,z1],[x2,z2]]=line.map(objToXZ),x=(x1+x2)/2,z=(z1+z2)/2,alongX=Math.abs(x1-x2)>Math.abs(z1-z2);
  const inner=[1,-1].find(k=>rings.some(l=>within(x+(alongX?0:.35*k),z+(alongX?.35*k:0),l)));if(!inner)return;
  const panel=new THREE.Mesh(new THREE.BoxGeometry(alongX?.8:.056,1.79,alongX?.056:.8),new THREE.MeshStandardMaterial({color:leaf.color,roughness:.6}));
  panel.name='finish-entrance';panel.receiveShadow=true;panel.visible=inside;
  panel.position.set(x-(alongX?0:.048*inner),floorTop(floor)+1.086,z-(alongX?.048*inner:0)).sub(aptModel.position);aptModel.add(panel);
 }
 // The walking map (js/walk.js) from the apartment GLB (same faces as the building's), the furniture and the doors of the twin.
 // Built on entering and again when furniture or the twin has arrived since.
 const LEAF=/Двери|Стекло|Рамы|Хром/;
 function walkMap(early=false){
  if(!inside&&!early||!aptModel||!apt?.floorObj)return;
  const key=[aptModel.uuid,floor,interior.parts,!!twin].join();if(key===walkKey)return;walkKey=key;
  const meshes=[];
  aptModel.traverse(o=>{if(!o.isMesh||o.userData.finish||isCeiling(o)||/^(floor|finish)/.test(o.name)||o.material.name==='Паркет')return;
   meshes.push({mesh:o,door:LEAF.test(o.material.name)})});
  for(const m of [...interior.meshes(),...crown.pots])meshes.push({mesh:m});
  const openings=[...(twin?.doors||[]).filter(d=>d.line&&!/вход/.test(d.to)).map(d=>d.line),...(interior.finish?.doorways||[]),...(interior.outdoor?.doors||[])].map((line)=>{const [[ax,ay],[bx,by],height=2400]=line,glazed=interior.outdoor?.doors.includes(line);const [x1,z1]=objToXZ([ax,ay]),[x2,z2]=objToXZ([bx,by]);
   const X=Math.abs(x1-x2)/2,Z=Math.abs(z1-z2)/2,alongX=X>Z;if(X>.1&&Z>.1&&glazed)return {x:(x1+x2)/2,z:(z1+z2)/2,hx:X,hz:Z,leafX:X+.02,leafZ:Z+.02,top:height/1000-2.03};   // a pane at an angle
   return {x:(x1+x2)/2,z:(z1+z2)/2,hx:alongX?X:.2,hz:alongX?.2:Z,leafX:alongX?X-(glazed?0:.05):.16,leafZ:alongX?.16:Z-(glazed?0:.05),top:glazed?height/1000-2.03:0}});
  const rings=apt.floorObj.outer.map(l=>l.map(objToXZ)),holes=(apt.floorObj.holes||[]).map(l=>l.map(objToXZ)),box=new THREE.Box3();
  const tiled=interior.tiles.map(([x0,y0,x1,y1])=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(objToXZ));   // bathrooms the floor contour misses
  [...rings,...tiled].flat().forEach(([x,z])=>box.expandByPoint(new THREE.Vector3(x,0,z)));box.expandByScalar(.3);
  const rows=new Map();   // where a line of the map crosses each outline: worked out once a line, not for every cell
  const within=(x,z,l)=>{
   let row=rows.get(l);
   if(row?.z!==z){row={z,xs:[]};rows.set(l,row);for(let i=0,j=l.length-1;i<l.length;j=i++){const [ax,az]=l[i],[bx,bz]=l[j];if((az>z)!==(bz>z))row.xs.push((bx-ax)*(z-az)/(bz-az)+ax)}}
   let h=false;for(const c of row.xs)if(x<c)h=!h;return h};
  entrancePanel(within,rings);
  const lie=l=>l.map(([x0,y0,x1,y1])=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(objToXZ)),stone=[...tiled,...lie(interior.outdoor?.floor||[])],wool=lie(interior.rugs);
  underfoot=()=>{const {x,z}=camera.position,on=l=>l.some(r=>within(x,z,r));return on(wool)?'rug':on(stone)?'tile':'parquet'};
  return walker[early?'prepare':'build']({meshes,box,floorY:floorTop(floor),openings,inside:(x,z)=>tiled.some(l=>within(x,z,l))||rings.some(l=>within(x,z,l))&&!holes.some(l=>within(x,z,l))});
 }
 // Light computed ahead (js/baked-light.js): lamps with the evening, sky with the day.
 // The building's own surfaces seen from the rooms take it too: paint, doors, frames, sanitary ware.
 const ROOM_SIDE=/^(KRASKA|POVERH|METALL-(HROM|ALUMINIJ|MED)|DEREVO)/;
 const bakedLight=createBakedLight({renderer}),SKY_DAY=new THREE.Color(1,.97,.93),SKY_NIGHT=new THREE.Color(.5,.68,1),skyNow=new THREE.Color();
 function setBaked(){const b=interior.finish?.baked;bakedLight.show(!!b,inside,floorTop(floor??1));if(!b)return;
  skyNow.lerpColors(SKY_DAY,SKY_NIGHT,night).multiplyScalar(THREE.MathUtils.lerp(b.sky,b.sky*.04,night));bakedLight.level(Math.max(interior.evening,b.day??.3),skyNow,b.lamps)}
 const lampPower=()=>26+54*(1-night);   // by day it also stands in for the daylight bounced around the rooms
 daylight?.onNight(k=>{night=k;if(lamp)lamp.intensity=lampPower()});
 function objToScene(x,y,h){   // source OBJ metres (x east, y north) at height h above this floor -> scene
  const root=aptModel.getObjectByName(apt.model.split('/').pop().replace('.glb',''))||aptModel.children[0];
  const p=root.localToWorld(new THREE.Vector3(x*1000,0,-y*1000));p.y=floorTop(floor)+.01+h;return p;
 }
 function eyePose(eye,dir,down=0){   // down — radians below the horizon
  dir=dir.clone().setY(0).normalize();
  const to=dir.clone().multiplyScalar(Math.cos(down)).setY(-Math.sin(down));
  return {target:eye.clone().addScaledVector(to,LOOK),phi:Math.PI/2-down,theta:Math.atan2(-dir.x,-dir.z),distance:LOOK};
 }
 // Inside, the facade copper is cladding seen from behind: it shares planes with the wall paint (the lintels over the
 // windows) and showed through in speckles. While inside it is pushed back in depth; outside nothing changes.
 const copper=()=>[...buildingMaterials,...(aptModel?[...new Set(aptModel.children.flatMap(c=>{const l=[];c.traverse(o=>{if(o.isMesh)l.push(o.material)});return l}))]:[])].filter(m=>/MED|Медь/.test(m.name||''));
 const copperSaved=new Map();
 function copperBack(on){
  if(on)for(const m of copper()){if(!copperSaved.has(m))copperSaved.set(m,[m.polygonOffset,m.polygonOffsetFactor,m.polygonOffsetUnits]);Object.assign(m,{polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:4})}
  else{copperSaved.forEach(([o,f,u],m)=>Object.assign(m,{polygonOffset:o,polygonOffsetFactor:f,polygonOffsetUnits:u}));copperSaved.clear()}
 }
 // The building's own doors stand in the same planes and show at the edges: inside they take the finish colour.
 const doorSaved=new Map();
 function tintDoors(){
  doorSaved.forEach((c,m)=>m.color.copy(c));doorSaved.clear();
  const c=inside&&interior.finish?.doors;if(!c)return;
  for(const m of buildingMaterials)if(/SOSNA_GORIZONTAL/.test(m.name||'')){doorSaved.set(m,m.color.clone());m.color.set(c)}
 }
 const touch=()=>document.documentElement.classList.contains('is-touch'),hideUI=on=>document.body.classList.toggle('ui-hidden',on&&inside&&touch());
 // Phones and tablets (css/touch.css): the way in and out of the flat, and a button that brings the hidden panels back.
 const NOTE='<svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8v4h3l4 3.5v-11L6 8z"/><path class="waves" d="M13 7.5a3.6 3.6 0 0 1 0 5M15.4 5.2a7 7 0 0 1 0 9.6"/><path class="mute" d="m13.2 8 4 4m0-4-4 4"/></svg>';
 const bar=document.createElement('div');bar.className='apt-bar';
 bar.innerHTML=`<button type="button" class="apt-enter" data-inside>Войти в квартиру</button><button type="button" class="apt-exit" data-inside aria-label="Выйти из квартиры">← Выйти</button><button type="button" class="apt-sound" data-steps>${NOTE}</button><button type="button" class="apt-menu" aria-label="Показать или скрыть меню"><i></i></button>`;
 for(const type of ['pointerdown','pointerup'])bar.addEventListener(type,e=>e.stopPropagation());   // not a tap on the scene
 bar.querySelector('.apt-menu').addEventListener('click',()=>hideUI(!document.body.classList.contains('ui-hidden')));host.append(bar);steps.show();
 // Reflections of the room itself (js/room-reflections.js); drawn again when the clock has stood still for a moment.
 const room=createRoomReflections({renderer,scene:group.parent}),roomLight=()=>[Math.round((daylight?.hour??0)*6),Math.round((daylight?.sun?.elevation??0)/2)].join();let roomKey='',roomSince=0;
 function setRoom(on){
  const f=on&&interior.finish?.reflections;if(!f){room.set(null);return}
  const y=floorTop(floor),[x0,y0,x1,y1]=f.box.map(v=>v/1000),box=new THREE.Box3().setFromPoints([objToScene(x0,y0,0),objToScene(x1,y1,0)]);
  box.min.y=y;box.max.y=y+(interior.finish.ceilingHeight||3000)/1000;const at=objToScene(f.at[0]/1000,f.at[1]/1000,0);at.y=y+1.4;room.set({at,box});roomKey='';
 }
 function followRoom(){
  const k=roomLight(),now=performance.now();if(k!==roomKey){if(roomKey&&room.on){roomKey=k;roomSince=now;return}roomKey=k;roomSince=0}
  if(now-roomSince>400)room.update(k);
 }
 // `led`: the guided walk holds the camera. Its map of the flat and the sound of steps (0.3 s together) wait until the visitor goes on foot.
 let led=false;
 function onFoot(on){walker.enable(on);document.body.classList.toggle('is-walking',on);hideUI(on);if(on){steps.wake();walkMap()}else steps.rest()}
 function setInside(on,fly=true){   // `fly` as a number: how long the crossfade on the way out takes, ms
  if(on===inside||on&&!aptModel?.userData.inside)return;
  if(on&&fly===true&&job?.room){dissolve.run(()=>setInside(true,false),360);return}   // all is ready: no sign
  if(on||fly)setLoading(on&&fly);inside=on;glassInside.value=on?1:0;copperBack(on);bakedLight.enter(on);setBaked();setRoom(on);
  insideOnly(on);tintDoors();
  if(state==='apartment'){setCut(on?null:tower,apartmentCut());showGhosts(on?null:apt)}   // inside: the whole building, with its real ceiling
  clearTimeout(tighten);if(!on)led=false;if(!quiet&&!led)onFoot(on);
  if(on){
   saved={fov:camera.fov,near:camera.near,min:controls.minDistance,max:controls.maxDistance,minP:controls.minPolarAngle,maxP:controls.maxPolarAngle,zoom:controls.enableZoom,rot:controls.rotateSpeed};
   const c=new THREE.Box3().setFromObject(aptModel).getCenter(new THREE.Vector3());
   if(!interior.finish){lamp=new THREE.PointLight(0xffe7c8,lampPower(),16,2);lamp.position.set(c.x,floorTop(floor)+3,c.z);group.add(lamp)}   // a finished flat has its own lamps per room
   const {eye,look,down}=aptModel.userData.inside,e=objToScene(eye[0],eye[1],EYE),l=objToScene(look[0],look[1],EYE);
   const enter=()=>{
    camera.near=.1;insideLens();   // stops keep 15 cm from furniture; every centimetre here costs depth precision outside
    controls.minDistance=.01;controls.maxDistance=.2;controls.minPolarAngle=.35;controls.maxPolarAngle=2.6;controls.enableZoom=false;controls.rotateSpeed=-.35;
    const pose=eyePose(e,l.sub(e),down);if(quiet)place(pose);else views.flyTo(pose,{view:'explorer',duration:0,guard:false});
   };
   // The first step inside needs shaders of its own (nothing is cut there): same sign, only when it takes a while.
   if(fly){loader.classList.add('is-brief');hold(true);
    painted().then(()=>{if(!inside||!saved)return;enter();views.update(performance.now());camera.updateMatrixWorld();   // from the new place: what is seen there is what gets ready
     return prepare(focus.target(),()=>inside,{fresh:true}).then(()=>{if(inside){followRoom();setLoading(false);if(job)job.room=true}})})}
   else enter();
  }else{
   const leave=()=>{
    if(saved){
     camera.near=saved.near;camera.fov=saved.fov;camera.updateProjectionMatrix();
     // Jump while the old permissive limits are active, then restore the exterior limits.
     controls.minDistance=0;controls.maxDistance=Infinity;
     if(fly&&aptModel)views.flyTo(topPose(),{view:'explorer',duration:0,guard:false});
     Object.assign(controls,{minDistance:saved.min,maxDistance:saved.max,minPolarAngle:saved.minP,maxPolarAngle:saved.maxP,enableZoom:saved.zoom,rotateSpeed:saved.rot});saved=null;
     controls.update();
    }
   };
   if(fly)dissolve.run(leave,fly===true?280:fly);else{dissolve.cancel();leave()}
   if(lamp){group.remove(lamp);lamp.dispose();lamp=null}
  }
  if(state==='apartment'){setInfo(tower,floor,plans?.find(p=>p.block===tower&&p.floors.includes(floor)));syncUI()}
 }
 // The overview lens (38° vertical) is a telephoto inside a room: about 58° across on a laptop and 18° on a phone,
 // so rooms read smaller than they are. Inside, the lens covers 75° across (a normal interior photo), at most 90° up.
 const insideFov=()=>roomLens(camera.fov,camera.aspect);
 function insideLens(){
  camera.fov=insideFov();
  camera.updateProjectionMatrix();
 }
 const floorRay=new THREE.Raycaster();
 function walk(ev){
  const r=host.getBoundingClientRect();camera.updateMatrixWorld();
  floorRay.setFromCamera(new THREE.Vector2((ev.clientX-r.left)/r.width*2-1,-(ev.clientY-r.top)/r.height*2+1),camera);
  walkMap();
  // A door leaf that has dissolved in front of the viewer (js/walk.js) does not stop the click.
  const open=({point:p})=>doors.on.value&&Math.hypot(p.x-camera.position.x,p.z-camera.position.z)<2&&doors.boxes.value.some(b=>b.z>0&&Math.abs(p.x-b.x)<b.z&&Math.abs(p.z-b.y)<b.w);
  let hit=floorRay.intersectObject(aptModel,true).find(h=>h.object.visible&&(h.object.name==='floor'||!open(h)));
  if(hit?.object.name!=='floor'){   // by name: a finished flat's floor has its own material. Bathrooms outside the floor contour have tiles only
   const point=floorRay.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-floorTop(floor)-.014),new THREE.Vector3());
   if(!point||hit&&hit.distance<point.distanceTo(camera.position)-.03)return;
   const on=interior.tiles.some(([x0,y0,x1,y1])=>{const [ax,az]=objToXZ([x0,y0]),[bx,bz]=objToXZ([x1,y1]);return (point.x-ax)*(point.x-bx)<=0&&(point.z-az)*(point.z-bz)<=0});
   if(!on)return;hit={point};
  }
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&walker.goTo(hit.point.x,hit.point.z))return;
  const eye=new THREE.Vector3(hit.point.x,floorTop(floor)+.01+EYE,hit.point.z);   // no way on foot (a loggia behind its glazing): jump
  dissolve.run(()=>views.flyTo(eyePose(eye,controls.target.clone().sub(camera.position)),{view:'explorer',duration:0,guard:false}));
 }
 const typeName=t=>(touch()?t.replace(/\.?\s*КВ\./i,''):t).replace(/"([^"]+)"/,'«$1»');
 let note=null,twin=null;const interior=createInterior({group,modelOffset,renderer,daylight,smallPictures});daylight?.onNight(setBaked);   // the apartment twin feeds the card and the tour points; nothing of it is drawn in 3D
 function pickApartment(i){   // its place in the floor's file, or its type («B2-2kB»)
  if(typeof i==='string')i=floorData?.apartments.findIndex(a=>a.variant===i);
  const a=floorData?.apartments[i];if(state!=='floor'&&state!=='apartment'||!a)return;
  if(!a.model){note=`3D-модель квартиры ${a.type.replace(/"([^"]+)"/,'«$1»')} готовится — пока доступен план этажа.`;
   setInfo(tower,floor,plans?.find(p=>p.block===tower&&p.floors.includes(floor)));return}
  note=a.reconstructed?'Перегородки, двери и сантехника — реконструкция по листу, не модель архитектора: на этом этаже их нет в исходной модели.':null;
  const go=()=>{
   state='apartment';apt=a;setCut(tower,apartmentCut());showBand(null);
   if(aptGroup)aptGroup.visible=false;
   showModel(a);
   setInfo(tower,floor,plans?.find(p=>p.block===tower&&p.floors.includes(floor)));syncUI();
  };
  readyFor(a)?dissolve.run(go,360):go();
 }

 // ── Camera: look at a tower or a floor from outside the complex (away from the other tower).
 // Distances are set for a wide screen; an upright phone sees a narrow strip, so the camera steps back.
 const stepBack=most=>Math.min(most,Math.max(1,1.05/camera.aspect));
 const towersPose=()=>({target:new THREE.Vector3(0,32,0),phi:1.15,theta:.34,distance:175*stepBack(2)});
 function poseFor(t,n){
  const c=TOWERS[t].box.getCenter(new THREE.Vector3()),theta=Math.atan2(c.x,c.z);
  if(n==null)return {target:new THREE.Vector3(c.x,38,c.z),phi:1.22,theta,distance:115*stepBack(1.5)};
  return {target:new THREE.Vector3(c.x,floorTop(n),c.z),phi:.72,theta,distance:Math.max(controls.minDistance,48)*stepBack(2)};
 }

 // ── UI (markup from index.html, docs/EXPLORER.md DOM contract); everything is optional.
 function setInfo(t,n,sheet){
  const info=document.getElementById('explorer-info');if(!info)return;
  info.replaceChildren();if(n==null)return;
  const el=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls;if(text!=null)e.textContent=text;return e};
  info.append(el('div','explorer-info-title',`Блок «${TOWERS[t].label}», ${n}-й этаж`+(sheet?` · план: ГП.АР, лист ${sheet.sheet}`:' · план этажа готовится')));
  if(sheet?.floors.length>1)info.append(el('div','explorer-floor-type',`Одна планировка на этажах ${sheet.floors.join(', ')} (лист ${sheet.sheet})`));
  if(floorData){const list=el('div','explorer-info-apartments');
   floorData.apartments.forEach((a,i)=>{const row=el('div','explorer-apt-item');
    row.append(el('span','explorer-apt-type',typeName(a.type)),el('span','explorer-apt-badge',a.model?'3D':'скоро'),
     el('span','explorer-apt-area',`${a.area.toLocaleString('ru-RU',{minimumFractionDigits:1})} м²`));
    row.dataset.apt=i;row.tabIndex=0;row.setAttribute('role','button');row.setAttribute('aria-pressed',String(apt===a));row.style.cursor='pointer';
    row.title=a.model?'Показать квартиру в 3D':'3D-модель готовится';if(!a.model)row.classList.add('is-unavailable');if(i===zoneHover)row.classList.add('is-hover');
    list.append(row)});
   info.append(list);
   if(floorData.reconstruction&&!apt)info.append(el('div','explorer-info-note',touch()?'Перегородки — реконструкция по листу.':floorData.reconstruction+'.'));
   if(note)info.append(el('div','explorer-info-note',touch()&&apt?.reconstructed?'Перегородки — реконструкция по листу.':note));
   if(state==='floor'&&!apt)info.append(el('div','explorer-info-hint','Выберите квартиру — в списке или на плане'));
   if(apt?.inside&&aptModel){const b=el('button','explorer-back-btn explorer-inside-btn',inside?'Вид сверху':'Вид изнутри');b.type='button';b.dataset.inside='';
    if(inside){const line=el('div','explorer-inside-line'),s=el('button','explorer-back-btn explorer-sound-btn');s.type='button';s.dataset.steps='';s.innerHTML=NOTE;line.append(b,s);info.append(line);steps.show()}else info.append(b);if(inside)info.append(el('div','explorer-info-hint',coarse.matches?'Ведите пальцем — осмотреться · кружок внизу — идти · касание пола — дойти':'W A S D или стрелки — идти, Shift — быстрее · тяните мышью — осмотреться · клик по полу — дойти'))}
   if(apt&&twin)info.append(twinCard(el));
   else if(apt?.tour?.length&&inside)info.append(tourButtons(el,apt.tour));
   else if(apt?.rooms&&!inside)info.append(roomsCard(el,apt));}
 }
 function tourButtons(el,tour){
  const t=el('div','explorer-twin-tour');t.style.cssText='display:flex;flex-wrap:wrap;gap:4px;margin-top:10px';
  tour.forEach((p,i)=>{const b=el('button','explorer-back-btn',p.rooms.join(' / '));b.type='button';b.dataset.tour=i;b.style.cssText='padding:4px 8px;font-size:12px';t.append(b)});
  return t;
 }
 // Without a twin: the explication's rooms only (names and areas from the sheet; no sizes are claimed).
 function roomsCard(el,a){
  const box=el('div','explorer-twin');box.style.cssText='margin-top:10px;font-size:12px;line-height:1.45';
  const head=el('div','explorer-twin-head',`Помещения · площадь по экспликации (${floorData?.source||'ГП.АР'})`);head.style.cssText='opacity:.7;margin-bottom:4px';box.append(head);
  for(const r of a.rooms){const row=el('div','explorer-twin-room');row.style.cssText='display:flex;gap:8px;justify-content:space-between';
   row.append(el('span','explorer-twin-name',`${r.n}. ${r.name}`),el('span','explorer-twin-area',`${fmtArea(r.area)} м²`));box.append(row)}
  return box;
 }
 // Rooms of the chosen apartment from its twin: explication area, clear sizes (≈ and grey when model and drawing do not
 // agree), and the tour points while inside.
 function twinCard(el){
  const box=el('div','explorer-twin');box.style.cssText='margin-top:10px;font-size:12px;line-height:1.45';
  if(inside&&twin.tour?.length){box.append(tourButtons(el,twin.tour));return box}   // inside: only the rooms to go to (the table is in the view from above)
  const head=el('div','explorer-twin-head',`Помещения · площадь по экспликации, размеры в свету`);head.style.cssText='opacity:.7;margin-bottom:4px';box.append(head);
  for(const r of twin.rooms){
   const dims=['x','y'].map(ax=>twin.dimensions.filter(d=>d.room===r.n&&d.axis===ax)[0]).filter(Boolean);
   const row=el('div','explorer-twin-room');row.style.cssText='display:flex;gap:8px;justify-content:space-between';
   const sz=el('span','explorer-twin-size',dims.map(d=>d.status==='confirmed'?fmtM(d.model_mm):`≈${fmtM(d.drawing_mm)}`).join(' × '));
   if(dims.some(d=>d.status!=='confirmed')){sz.style.opacity='.55';sz.title='Не подтверждено: '+dims.filter(d=>d.status!=='confirmed').map(d=>`чертёж ${d.drawing_mm} мм, модель ${d.model_mm??'—'} мм`).join('; ')}
   row.append(el('span','explorer-twin-name',`${r.n}. ${r.name}`),el('span','explorer-twin-area',`${fmtArea(r.area.m2)} м²`),sz);box.append(row);
  }
  const nc=twin.dimensions.filter(d=>d.status==='confirmed').length;
  const foot=el('div','explorer-twin-foot',nc<twin.dimensions.length?'≈ — размер уточняется по чертежам':'');foot.style.cssText='opacity:.6;margin-top:4px';box.append(foot);
  return box;
 }
 function goTour(i){
  const p=(twin?.tour||apt?.tour)?.[i];if(!p||!inside)return;hideUI(true);   // the twin's tour, else the floor data's (tools/apartments/make_tours.py)
  walker.stop();
  const e=objToScene(p.eye[0]/1000,p.eye[1]/1000,EYE),l=objToScene(p.look[0]/1000,p.look[1]/1000,EYE);
  dissolve.run(()=>views.flyTo(eyePose(e,l.sub(e),(p.look_down_deg||0)*Math.PI/180),{view:'explorer',duration:0,guard:false}));
 }
 function syncUI(){
  if(quiet)return;
  document.body.dataset.explorer=state==='apartment'?'floor':state;   // the panel looks the same as on the floor view
  if(state==='floor')document.body.dataset.explorerMode='plan';else if(state==='apartment')document.body.dataset.explorerMode=inside?'inside':'apartment';
  else delete document.body.dataset.explorerMode;
  if(ui)ui.hidden=state==='off';
  document.querySelectorAll('[data-tower]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tower===tower)));
  document.querySelectorAll('[data-floor]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.floor===floor)));
  // Keep the chosen floor visible in the scrolling list (scrollTop, so the page itself never scrolls).
  const list=document.getElementById('explorer-floors'),cur=list?.querySelector(`[data-floor="${floor}"]`);
  if(list&&cur)list.scrollTop=cur.offsetTop-list.offsetTop-(list.clientHeight-cur.offsetHeight)/2;
  const crumbs=document.getElementById('explorer-crumbs');
  if(crumbs){
   const parts=[`<button type="button" class="explorer-crumb" data-crumb="towers">Башни</button>`];
   if(tower)parts.push(`<button type="button" class="explorer-crumb" data-crumb="tower">${touch()?'':'Башня '}${TOWERS[tower].label}</button>`);
   if(floor!=null)parts.push(apt?`<button type="button" class="explorer-crumb" data-crumb="floor">Этаж ${floor}</button>`:`<span class="explorer-crumb" data-crumb="floor">Этаж ${floor}</span>`);
   if(apt)parts.push(`<span class="explorer-crumb">${typeName(apt.type)}</span>`);
   crumbs.innerHTML=parts.join('<span class="explorer-crumb-sep" aria-hidden="true">›</span>');
  }
  onState({state,tower,floor,apartment:apt?floorData.apartments.indexOf(apt):-1});
 }

 function open(){apt=null;showModel(null);state='towers';tower=null;floor=null;setCut(null);showBand(null);showPlan(null,null);showApartments(null,null);
  views.flyTo(towersPose());syncUI();readyFloor()}
 function close(){apt=null;showModel(null);state='off';tower=null;floor=null;setCut(null);showBand(null);showPlan(null,null);showApartments(null,null);syncUI()}
 // ── A flat ready ahead of time, for the walk (js/scroll-tour.js). stock() builds it from above and from inside behind a
 // still picture (js/main.js prepareWalk) and puts it away: it stays in memory, hidden, until showKept(). Opening the
 // Explorer by hand drops it.
 const WALK_FADE=900;   // ms: the walk's crossfades are slower than those of the Explorer
 const place=p=>{controls.target.copy(p.target);camera.position.setFromSpherical(new THREE.Spherical(p.distance,p.phi,p.theta)).add(p.target);controls.update();camera.updateMatrixWorld()};
 const until=async(ready,alive,ms=20000)=>{for(const end=performance.now()+ms;!ready();await new Promise(r=>setTimeout(r,50)))if(!alive()||performance.now()>end)return false;return alive()};
 // `view` — where the visitor stands on entering; frame() draws one whole picture, light() sets the hour and the lamps of a step (js/main.js).
 async function stock({tower:t,floor:n,apartment:i,view},{alive,frame,light,indoor}){
  if(state!=='off')return false;
  quiet=true;tower=t;floor=n;state='floor';indoor();
  if(!await until(()=>FLOOR_DATA.size,alive))return false;
  showApartments(t,n);if(!await until(()=>floorData,alive))return false;
  const built=new Promise(r=>{onBuilt=r});pickApartment(i);
  if(!await Promise.race([built,until(()=>false,alive,30000)])||!alive())return false;
  if(!await until(()=>twin&&[...ghostOf.values()].every(g=>g.children.length),alive))return false;
  if(view)aptModel.userData.inside=view;
  light('above');await prepare(focus.target(),alive,{fresh:true});if(!alive())return false;
  frame();light('inside');setInside(true,false);
  await prepare(focus.target(),alive,{fresh:true});if(!alive())return false;
  frame();light('none');putAway();quiet=false;return true;
 }
 function unstock(){if(!quiet)return;setInside(false,false);close();quiet=false}   // interrupted: nothing is left behind
 function putAway(){
  if(inside)setInside(false,false);
  kept={tower,floor,apt,twin,note};setCut(null);showGhosts(null);apartmentLimits(false);walkKey='';
  aptModel.visible=interior.visible=commonWalls.visible=false;
  state='off';tower=floor=apt=twin=note=null;renderer.shadowMap.needsUpdate=true;syncUI();
 }
 // The walk leads the camera itself: it gets the view from above and the visitor's place in the flat.
 function showKept(){
  if(!kept)return null;
  ({tower,floor,apt,twin,note}=kept);kept=null;state='apartment';
  dissolve.run(()=>{
   setCut(tower,apartmentCut());showGhosts(apt);apartmentLimits(true);aptModel.visible=interior.visible=commonWalls.visible=true;
   renderer.shadowMap.needsUpdate=true;setInfo(tower,floor,plans?.find(p=>p.block===tower&&p.floors.includes(floor)));syncUI();
  },WALK_FADE);
  const {eye,look,down}=aptModel.userData.inside;
  return {top:topPose(),eye:objToScene(eye[0],eye[1],EYE),look:objToScene(look[0],look[1],EYE),down};
 }
 // The phone was turned: the same view again, fitted to the new shape of the screen.
 let shape=camera.aspect>1;
 // Called once the camera knows that shape: at the window's own `resize` it does not yet, and the room stayed zoomed in.
 function refit(){
  if(inside&&saved){camera.fov=saved.fov;insideLens()}
  const wide=camera.aspect>1;if(wide===shape)return;shape=wide;
  if(inside||state==='off')return;
  const pose=state==='towers'?towersPose():state==='tower'?poseFor(tower):state==='floor'?poseFor(tower,floor):aptModel&&topPose();
  if(pose)views.flyTo(pose,{duration:500});
 }
 function pickTower(t){if(!TOWERS[t])return;apt=null;showModel(null);state='tower';tower=t;floor=null;setCut(null);showBand(null);showPlan(null,null);showApartments(null,null);views.flyTo(poseFor(t));syncUI();readyFloor()}
 function pickFloor(n){
  if(!tower||n<FLOOR_MIN||n>FLOOR_MAX)return;
  if(!cutReady&&!quiet)setLoading(true);   // the picture as it was, for readyCut
  apt=null;note=null;showModel(null);state='floor';floor=n;setCut(tower,floorTop(n)+1.2);showBand(null);showApartments(tower,n);showPlan(tower,n);views.flyTo(poseFor(tower,n));syncUI();readyCut();   // apartments before the plan: they reset the list the plan's info shows
 }
 // The first open floor needs shaders of its own (one-sided walls, inner parts): built behind a copy of the picture, once.
 let cutReady=false;
 function readyCut(){
  if(cutReady||quiet)return;cutReady=true;loader.classList.add('is-on','is-brief');loader.querySelector('span').textContent='Открываем этаж';hold(true);
  const mine=modelRequest;painted().then(()=>prepare(focus.target(),()=>modelRequest===mine,{fresh:true})).then(()=>{if(modelRequest===mine)setLoading(false)});
 }
 function back(){if(inside)setInside(false);else if(state==='apartment')pickFloor(floor);else if(state==='floor')pickTower(tower);else if(state==='tower')open();else if(state==='towers'){close();views.select('front')}}

 // ── Hover and click on the towers (ray against the tower boxes, not the 1.4M-triangle model).
 const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),hit=new THREE.Vector3();
 function under(ev){
  const r=host.getBoundingClientRect();ndc.set((ev.clientX-r.left)/r.width*2-1,-(ev.clientY-r.top)/r.height*2+1);
  camera.updateMatrixWorld();ray.setFromCamera(ndc,camera);let best=null;
  for(const [t,{box}] of Object.entries(TOWERS)){
   // In the floor view everything above the chosen floor is cut away, so the chosen tower ends at its floor:
   // the empty space above the cut neither highlights nor picks a floor and the plan stays clear.
   const b=box.clone();b.min.y=FLOOR4_TOP;b.max.y=(state==='floor'||state==='apartment')&&t===tower?floorTop(floor):floorTop(FLOOR_MAX)+STOREY;
   if(ray.ray.intersectBox(b,hit)){const d=hit.distanceTo(ray.ray.origin);if(!best||d<best.d)best={t,d,y:hit.y}}
  }
  if(!best)return null;
  const n=Math.max(FLOOR_MIN,Math.min(FLOOR_MAX,FLOOR_MIN+Math.floor((best.y-FLOOR4_TOP)/STOREY+1e-3)));
  return {tower:best.t,floor:n};
 }
 function hover(h){
  hoverTower=h?.tower??null;hoverFloor=h?.floor??null;host.style.cursor=h?'pointer':'';
  if(state==='towers'&&h)showBand(h.tower,FLOOR4_TOP,floorTop(FLOOR_MAX)+STOREY);
  else if((state==='tower'||state==='floor'||state==='apartment')&&h&&h.tower===tower&&h.floor!==floor&&(floorAhead(h),true))showBand(tower,floorTop(h.floor),floorTop(h.floor)+STOREY,h.floor);
  else showBand(null);
 }
 // The storey under the pointer: its description and, where the building has no partitions, the flats' models.
 let aheadTimer=0,aheadOf='';
 function floorAhead({tower:t,floor:n}){
  const id=`${t}-${String(n).padStart(2,'0')}`;if(id===aheadOf)return;aheadOf=id;
  clearTimeout(aheadTimer);if(!FLOOR_DATA.has(id)||navigator.connection?.saveData)return;
  aheadTimer=setTimeout(()=>floorJson(id).then(d=>{if(d?.modelFloor)for(const a of d.apartments)if(a.model)glbBytes(optUrl(a.model),{priority:'low'}).catch(()=>glbCache.delete(optUrl(a.model)))}),150);
 }
 let down=null;
 host.addEventListener('pointerdown',e=>{down=e.target.tagName==='CANVAS'?{x:e.clientX,y:e.clientY}:null;   // a tap on a panel is not a tap on the scene behind it
  if(inside&&touch()&&!document.body.classList.contains('ui-hidden')&&e.target.tagName==='CANVAS'){down=null;hideUI(true)}});   // the first tap on the scene only closes the menu
 host.addEventListener('pointermove',e=>{if(state==='off'||inside||e.buttons)return;
  if(state==='floor'){const z=zoneUnder(e);if(z!==zoneHover)setZoneHover(z);if(z!=null){showBand(null);host.style.cursor='pointer';return}}
  hover(under(e))});
 host.addEventListener('pointerleave',()=>{if(state!=='off')hover(null)});
 host.addEventListener('pointerup',e=>{
  if(state==='off'||!down||Math.hypot(e.clientX-down.x,e.clientY-down.y)>6)return;down=null;
  if(inside){walk(e);return}
  if(state==='floor'){const z=zoneUnder(e);if(z!=null){pickApartment(z);return}}
  const h=under(e);if(!h)return;
  if(state==='towers')pickTower(h.tower);
  else if(h.tower!==tower)pickTower(h.tower);
  else if(h.floor!==floor||state==='apartment')pickFloor(h.floor);
 });

 // Panel buttons (delegated, so the markup can change freely).
 document.addEventListener('pointerover',e=>{const row=state==='floor'&&e.target.closest?.('.explorer-apt-item[data-apt]');if(row)foresee(+row.dataset.apt)});
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-tower],[data-floor],[data-crumb],[data-apt],[data-inside],[data-tour],#explorer-back');if(!b||state==='off')return;
  if(b.dataset.tour!=null){goTour(+b.dataset.tour);return}
  if(b.dataset.inside!=null){setInside(!inside);return}
  if(b.dataset.apt!=null){pickApartment(+b.dataset.apt);return}
  if(b.dataset.tower)pickTower(b.dataset.tower);
  else if(b.dataset.floor)pickFloor(+b.dataset.floor);
  else if(b.dataset.crumb==='towers')open();
  else if(b.dataset.crumb==='tower'&&tower)pickTower(tower);
  else if(b.dataset.crumb==='floor'&&floor!=null)pickFloor(floor);
  else if(b.id==='explorer-back')back();
 });
 addEventListener('keydown',e=>{if(e.key==='Escape'&&state!=='off')back();else if(e.key==='Enter'&&e.target.dataset?.apt!=null)pickApartment(+e.target.dataset.apt)});

 syncUI();
 return {update(dt){if(!inside)return;if(led){followRoom();return}walkMap();const {x,z}=camera.position,went=walker.update(dt);steps.walked(went?Math.hypot(camera.position.x-x,camera.position.z-z):0,dt,underfoot);followRoom()},walker,steps,room,open,close,refit,readyFloor,stock,unstock,showKept,putAway:()=>dissolve.run(putAway,WALK_FADE),stepIn:()=>dissolve.run(()=>{led=true;setInside(true,false)},1100,false,.16),stayInside(){led=false;onFoot(true)},stepOut:()=>setInside(false,WALK_FADE),get kept(){return !!kept},get ready(){return {floor:cutReady,flat:!!job?.warm,room:!!job?.room}},pickTower,pickFloor,pickApartment,setInside,back,render:focus.render,focus,get evening(){return interior.evening},get state(){return {state,tower,floor,apartment:apt?.type??null,inside}}};
}
