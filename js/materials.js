// Enhanced building materials. The original materials are kept as the neutral comparison mode.
import * as THREE from 'three';
import {applyStone,applyCopper} from './facade-shader.js';
import {creaseNormals} from './facade-normals.js';

// Coplanar finish layers, higher number = drawn on top.
const ROOF_LAYERS=[['POVERH_-BETON',3],['DEREVO_OBSIVKA',2],['POVERH_-PLASTIK',1]];
// Every slab edge has the same fault: copper flashing and aluminium frame bottoms lie in the plane of the white paint
// (24k copper / 21k aluminium overlaps with KRASKA-13 at the storey levels, tools: coplanar scan of the GLB) and
// flickered brown/white along the foot of the glazing as the view moved. They are pushed behind the paint
// (negative = back). Measured at the 3-K A corner balcony: 0.098 % flickering pixels -> 0; apartment view 0.021 -> 0.
const FACADE_LAYERS=[['METALL-MED',-1],['METALL-ALUMINIJ',-2]];
// The podium's copper spandrels (4.1–5.1 m) lie in the paint plane too, and the push-back above hid them under the
// white paint: the courtyard and street walls of the podium lost their copper bands. Copper triangles below 9 m
// (model millimetres; the podium roof band starts at 8.9 m) go to a twin mesh whose copper is pulled forward instead.
const PODIUM_COPPER_TOP=9000;
// The source model has square holes cut through the copper belts of the lower storeys (the light inside of the wall showed
// through them). The belts repeat every STOREY, so the damaged ones are drawn from a whole one above:
// [foot of the damaged belt, foot of the whole belt], model millimetres.
const STOREY=3600,BELT=1000,BELT_FOOT=12500;
const MENDED=[[0,4],[1,4],[2,5],[3,4]].map(([bad,good])=>[BELT_FOOT+bad*STOREY,BELT_FOOT+good*STOREY]);

// Flat panels, panes and walls whose normals the export had averaged around their corners (js/facade-normals.js).
const CRISP=/STEKLO_GOLUBOE|METALL-MED|KRASKA-13/;

export function createMaterials(nightWindows){
 const updatedMaterials=[];const materialCache=new Map();let enhanced=true;

 function improve(root){
  const copperMeshes=[];
  root.traverse(obj=>{if(!obj.isMesh)return;
   nightWindows.prepare(obj);
   if(CRISP.test(obj.material.name||''))creaseNormals(obj.geometry);
   const old=obj.material;const list=Array.isArray(old)?old:[old];
   // The podium roof (≈9.9 m in the model) stacks the roof slab, the wood decking and the concrete
   // paving in one plane, which flickers (z-fighting). Pull the finish layers toward the camera in a
   // fixed order so one surface always wins; set on the original too, for the comparison mode.
   for(const mat of list){const layer=ROOF_LAYERS.find(([key])=>(mat.name||'').toUpperCase().includes(key));
    if(layer){mat.polygonOffset=true;mat.polygonOffsetFactor=-layer[1];mat.polygonOffsetUnits=-4*layer[1];}
    const face=FACADE_LAYERS.find(([key])=>(mat.name||'').toUpperCase().includes(key));
    if(face){mat.polygonOffset=true;mat.polygonOffsetFactor=-face[1];mat.polygonOffsetUnits=-4*face[1];}}
   const upgraded=list.map(upgrade);
   updatedMaterials.push({mesh:obj,original:old,enhanced:Array.isArray(old)?upgraded:upgraded[0]});
   obj.material=enhanced?(Array.isArray(old)?upgraded:upgraded[0]):old;
   if(!Array.isArray(old)&&(old.name||'').toUpperCase().includes('METALL-MED'))copperMeshes.push(obj);
  });
  copperMeshes.forEach(mendBelts);
  copperMeshes.forEach(splitPodiumCopper);
 }

 function mendBelts(mesh){
  const g=mesh.geometry,index=g.index,pos=g.attributes.position;if(!index)return;
  const feet=[...new Set(MENDED.flat())],parts=new Map(feet.map(y=>[y,[]])),bad=new Set(MENDED.map(([y])=>y)),keep=[];
  for(let i=0;i<index.count;i+=3){const t=[index.getX(i),index.getX(i+1),index.getX(i+2)],ys=t.map(v=>pos.getY(v));
   const lo=Math.min(...ys),hi=Math.max(...ys),foot=feet.find(y=>lo>y-20&&hi<y+BELT+20);
   if(foot!==undefined)parts.get(foot).push(...t);
   if(!bad.has(foot))keep.push(...t);}
  if(MENDED.some(([,good])=>!parts.get(good).length))return;   // another model: leave it as it is
  const from=[],lift=[];   // the new vertices: which one is copied, and how far down
  for(const [to,good] of MENDED){const at=new Map();
   for(const v of parts.get(good)){if(!at.has(v)){at.set(v,pos.count+from.length);from.push(v);lift.push(to-good)}keep.push(at.get(v))}}
  for(const key in g.attributes){const a=g.attributes[key],n=a.itemSize,out=new a.array.constructor((a.count+from.length)*n);
   out.set(a.array.subarray(0,a.count*n));
   from.forEach((v,i)=>{for(let k=0;k<n;k++)out[(a.count+i)*n+k]=a.array[v*n+k]+(key==='position'&&k===1?lift[i]:0)});
   g.setAttribute(key,new THREE.BufferAttribute(out,n,a.normalized));}
  g.setIndex(keep);
 }

 function splitPodiumCopper(mesh){
  const g=mesh.geometry,index=g.index,pos=g.attributes.position;if(!index)return;
  const keep=[],podium=[];
  for(let i=0;i<index.count;i+=3){const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2);
   (Math.max(pos.getY(a),pos.getY(b),pos.getY(c))<PODIUM_COPPER_TOP?podium:keep).push(a,b,c);}
  if(!podium.length)return;
  const pg=new THREE.BufferGeometry();for(const key in g.attributes)pg.setAttribute(key,g.attributes[key]);
  pg.setIndex(podium);pg.boundingBox=null;pg.boundingSphere=null;g.setIndex(keep);g.boundingSphere=null;
  const item=updatedMaterials.find(u=>u.mesh===mesh);
  const original=item.original.clone();original.polygonOffset=true;original.polygonOffsetFactor=-1;original.polygonOffsetUnits=-4;
  const twin=new THREE.Mesh(pg,enhanced?upgrade(original):original);
  twin.name=mesh.name+'_podium';twin.castShadow=mesh.castShadow;twin.receiveShadow=mesh.receiveShadow;
  twin.position.copy(mesh.position);twin.quaternion.copy(mesh.quaternion);twin.scale.copy(mesh.scale);
  mesh.parent.add(twin);
  updatedMaterials.push({mesh:twin,original,enhanced:upgrade(original)});
 }

 function upgrade(mat){
    if(materialCache.has(mat))return materialCache.get(mat);
    const m=mat.clone();const name=(mat.name||'').toUpperCase();
    // Colours below are sampled from the project renders (Токтоналиева .pdf).
    if(name.includes('STEKLO')){
     nightWindows.apply(m);
     // The exported glass has specularColor > 1, on top of the coating in applyGlass.
     // Keep one coating contribution so panes retain contrast in bright daylight.
     if(m.specularColor)m.specularColor.setRGB(1,1,1);
     m.roughness=.06;m.metalness=.0;m.envMapIntensity=1.35;
     // Light blue-grey glazing that reflects the sky; window panels show rooms behind it (glass-shader.js).
     if(name.includes('GOLUBOE')){m.color.set('#6f7f88');m.opacity=.9;m.roughness=.045;}
     if(name.includes('PROZRAC')){m.roughness=.05;m.envMapIntensity=1.2;}
    } else if(name.includes('KRASKA-13')||name.includes('KRASKA-01')){
     // Facade stone: pilasters, cornices and parapets.
     m.color.set('#e6e5e4');m.metalness=0;m.roughness=.72;m.envMapIntensity=.7;
     applyStone(m);
    } else if(name.includes('METALL-MED')){
     // Copper spandrel panels and roof crown.
     m.metalness=.72;m.roughness=.4;m.envMapIntensity=1.5;
     applyCopper(m);
    } else if(name==='METALL-ALUMINIJ'||name.includes('METALL-ALUMINIJ_STENA')){
     // Thin window frames and base trim: dark warm graphite.
     m.color.set('#514d49');m.metalness=.65;m.roughness=.34;m.envMapIntensity=1.0;
    } else if(name.includes('METALL-HROM')||name.includes('NERZAVEUS')){
     m.metalness=.56;m.roughness=.28;m.envMapIntensity=1.2;
    } else if(name.includes('POVERH_-FARFOR')){
     m.roughness=.66;
    }
    m.needsUpdate=true;materialCache.set(mat,m);return m;
 }

 function setEnhanced(on){enhanced=on;for(const item of updatedMaterials)item.mesh.material=on?item.enhanced:item.original}

 return {improve,setEnhanced,get enhanced(){return enhanced}};
}
