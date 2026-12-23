// The apartment twin (data/apartments/<id>.json, tools/explorer/make-apartment-twin.sh): loaded for the apartment card
// and the tour points. Nothing of it is drawn in the 3D view (owner, 2026-11-18: no labels or dimensions in the scene).

const cache=new Map();   // which twin an apartment uses is its `twin` field in data/floors/<T-FF>.json
export function loadTwin(id){
 if(!id)return Promise.resolve(null);
 if(!cache.has(id))cache.set(id,fetch(`data/apartments/${id}.json`).then(r=>r.ok?r.json():null).catch(()=>null));
 return cache.get(id);
}
export const fmtM=mm=>(mm/1000).toLocaleString('ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2});
export const fmtArea=m2=>m2.toLocaleString('ru-RU',{minimumFractionDigits:2,maximumFractionDigits:2});
