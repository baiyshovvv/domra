// Which of many things on the plan can matter at a point. Trees, lamps and the tint of the ground ask for the nearest street or house tens of
// thousands of times while the page opens; going through all of them each time took most of that second (docs/PERF-AUDIT.md).
/** `distance(item,x,z)`: metres to the item, growing by at most a metre per metre; `cap`: farther ones do not matter.
 *  → (x,z) ⇒ the items among which the nearest one is for sure (all of those within `cap` included, when none is nearer than it). */
export function createNear(items,distance,cap=Infinity,cell=28){
 const cells=new Map(),reach=cell*Math.SQRT2+1e-6;   // the diagonal: twice the way from the middle of a cell to its corner
 const among=cell<200?createNear(items,distance,cap,cell*8):()=>items;   // a big cell first, then the small one inside it
 return (x,z)=>{
  const i=Math.floor(x/cell),j=Math.floor(z/cell),key=i*65536+j;let list=cells.get(key);if(list)return list;
  const mx=(i+.5)*cell,mz=(j+.5)*cell,from=among(mx,mz),far=from.map(q=>distance(q,mx,mz));
  let limit=cap;for(const d of far)if(d<limit)limit=d;
  limit+=reach;cells.set(key,list=from.filter((q,k)=>far[k]<=limit));return list;
 };
}
