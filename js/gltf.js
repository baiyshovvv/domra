// Loading of the compressed model copies (Codex, docs/REPORT-perf-assets.md): `Domra-final-v2.opt.glb` and
// `assets/apartments/opt/*.glb`, meshopt-compressed (building 59.5 → 11.8 MB, apartments 27.9 → 6.2 MB).
// - The decoder comes from the same three 0.160.1 addons path as the rest (no new CDN).
// - `?assets=src` loads the original uncompressed files instead, for comparison.
// - The building copy keeps float positions (gltfpack -noq, Codex P6): night-windows.js welds glass seams within 0.1 mm,
//   and a 1.08 mm quantization grid split large panes into window-sized pieces (2157 panels instead of 1856).
//   The apartments are quantized; their wall-top lines match the source files segment for segment.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

const ASSETS=new URLSearchParams(location.search).get('assets');
export const USE_OPT=ASSETS!=='src',BUILDING_OPT=USE_OPT;
export const createLoader=()=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
export const optUrl=url=>USE_OPT?url.replace(/^(assets\/apartments\/)([^/]+\.glb)$/,'$1opt/$2'):url;

// gltfpack stores positions as 16-bit integers with a scale and offset on the mesh node. Code that reads positions in the
// file's own millimetres (night-windows.js: window panels; explorer.js: wall tops) needs them back as they were: the node
// transform is baked into float attributes, so each mesh sits in its parent exactly as in the source file.
const GET=['getX','getY','getZ','getW'];
export function dequantize(root){
 root.traverse(o=>{
  if(!o.isMesh)return;const g=o.geometry;
  if(g.attributes.position.array instanceof Float32Array)return;   // not quantized (source files): leave as is
  for(const name of ['position','normal','uv']){
   const a=g.attributes[name];if(!a||a.array instanceof Float32Array)continue;
   const f=new Float32Array(a.count*a.itemSize);
   for(let i=0;i<a.count;i++)for(let k=0;k<a.itemSize;k++)f[i*a.itemSize+k]=a[GET[k]](i);   // getX… undo `normalized`
   g.setAttribute(name,new THREE.BufferAttribute(f,a.itemSize));
  }
  o.updateMatrix();g.applyMatrix4(o.matrix);
  o.position.set(0,0,0);o.quaternion.identity();o.scale.set(1,1,1);o.updateMatrix();
 });
 root.updateMatrixWorld(true);
}
