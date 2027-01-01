// Also the small drawing of the house that shows the floor of the flat.
// Names and areas on the drawn plan of a flat: the same rule for the window (js/sales.js) and the PDF (js/flat-pdf.js).
// Places - assets/plans/flats/labels.json (tools/sales/plans.py): the middle of a name and the free width there, in cm of the plan.
let data;
/** plan: address of the SVG; rooms: [[number, name, area text]]; k: pixels in a cm of the plan; f: type size; tr: translation.
 *  A name that does not fit becomes the number of the room in the list. */
export async function planLabels(plan,rooms,tr=s=>s){
 data??=fetch('assets/plans/flats/labels.json').then(r=>{if(!r.ok)throw Error('labels');return r.json()}).catch(e=>{data=null;throw e});
 const L=(await data)[plan.match(/([^/]+)\.svg/)[1]],[x0,y0,w,h]=L.box;
 return {w,h,place(k,f){
  const at=(x,y)=>({x:(x-x0)*k,y:(y-y0)*k});
  return [...L.rooms.map(q=>{
   const r=rooms.find(r=>r[0]===q.n),lines=[...tr(r[1]).split(' '),tr(r[2])],wide=(Math.max(...lines.map(s=>s.length))*.58+.5)*f;
   return {...at(q.x,q.y),n:q.n,room:q.r,lines,full:wide<=q.w*k};
  }),{...at(...L.door),lines:[tr('Вход')],full:true,door:true}];
 }};
}
/** The house from the corner of the streets, very simply: tower А on the left, Б on the right, the floors of the flat are copper. */
export function houseDrawing(tower,floors){
 const F=10,G=196,ink='#8b9a9c',wall='#e9e3d8',glass='#b9c8cb',copper='#a0602f',r=(x,y,w,h,c,more='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"${more}/>`;
 let s=`<path d="M0 ${G}H200" stroke="${ink}" stroke-width="1.5"/>`;
 for(const [t,x] of [['A',26],['B',112]]){
  for(let n=4;n<=17;n++){
   const on=t===tower&&floors.includes(n),y=G-n*F,top=n===17,a=top?x+3:x,w=top?56:62;
   s+=r(a,y,w,F,on?copper:wall);for(let i=0;i<5;i++)s+=r(a+4+i*(w-8)/5+1.2,y+2.2,(w-8)/5-2.4,F-4,on?'#f6dfb8':glass);
   if(!top&&(n-4)%3===0)s+=r(x-1,y+F-1.2,64,1.2,ink);
  }
  s+=r(x-1,G-17*F-7,64,6,t===tower&&floors.includes(17)?copper:'#b98a62');
 }
 s+=r(18,G-3*F,164,3*F,wall)+r(16,G-3*F-2,168,2.5,ink);for(let i=0;i<16;i++)s+=r(22.5+i*10,G-3*F+5,6,3*F-5,glass);
 for(const [x,h] of [[7,9],[193,11]])s+=`<path d="M${x} ${G}V${G-h}" stroke="${ink}" stroke-width="1.5"/><circle cx="${x}" cy="${G-h-5}" r="6.5" fill="#a9bda6"/>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 14 200 184">${s}</svg>`;
}
