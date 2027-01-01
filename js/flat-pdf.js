// One A4 page about a flat (owner, 2027-01-01), for the manager to send to a client. Drawn in the browser at the moment of the click, so the
// price, the status and the language are always those of the site (data/sales.json). The page is a picture inside a PDF with one live link.
// Pages of room photographs follow (assets/plans/photos): the files go into the PDF as they are, in full quality.
const W=1488,H=2105,K=595.28/W,INK='#102229',MUTED='#4a5c63',COPPER='#7d4a22',RULE='#d8cfc0';
const picture=src=>new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(Error(src));i.src=src});
/** The drawn plan: Safari and Firefox put an SVG on a canvas only when it has a size of its own. */
async function plan(src,w,h){
 const s=new DOMParser().parseFromString(src.startsWith('<')?src:await (await fetch(src)).text(),'image/svg+xml').documentElement,[,,vw,vh]=s.getAttribute('viewBox').split(/\s+/).map(Number),k=Math.min(w/vw,h/vh);
 s.setAttribute('width',vw*k);s.setAttribute('height',vh*k);
 const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(s)],{type:'image/svg+xml'}));try{return [await picture(url),vw*k,vh*k]}finally{URL.revokeObjectURL(url)}
}
/** f: {plan,name,area,where,status,house,price,som,terms:[[name,value]],rooms:[[number,name,area]],labels (js/plan-labels.js),notes:[],contact,url,photos:[[file,caption]]} — texts ready to print. */
export async function flatPdf(f,tr=s=>s){
 const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),shots=Promise.all(f.photos.map(photo));
 const ky=document.documentElement.lang==='ky';   // the project fonts have no ң ө ү
 const serif=s=>`400 ${ky?s*.84:s}px ${ky?'':'"Cormorant Garamond",'}Georgia,"Noto Serif",serif`,sans=(s,w=400)=>`${w} ${s}px ${ky?'system-ui,Roboto,':'Manrope,'}Arial,sans-serif`;
 const sample=f.name+f.where+'DOMRA 0123456789';
 const [view,[drawing,pw,ph],[house,hw,hh]]=await Promise.all([picture('assets/plans/pdf-top.jpg'),plan(f.plan,800,870),plan(f.house,250,230),...[serif(60),sans(24),sans(70,500),sans(24,600)].map(q=>document.fonts.load(q,sample))]);
 const put=(s,px,py,font,color=INK,align='left',max)=>{x.font=font;x.fillStyle=color;x.textAlign=align;x.fillText(s,px,py,max)};
 const wrap=(s,px,py,width,step)=>{let line='';for(const w of s.split(' ')){const t=line?line+' '+w:w;if(line&&x.measureText(t).width>width){x.fillText(line,px,py);py+=step;line=w}else line=t}x.fillText(line,px,py);return py+step};
 const rule=(x1,x2,y)=>{x.strokeStyle=RULE;x.lineWidth=2;x.beginPath();x.moveTo(x1,y);x.lineTo(x2,y);x.stroke()};
 x.fillStyle='#fbf8f2';x.fillRect(0,0,W,H);
 // the building
 const top=430,k=Math.max(W/view.width,top/view.height),sw=W/k,sh=top/k;x.drawImage(view,(view.width-sw)/2,(view.height-sh)/2,sw,sh,0,0,W,top);
 const g=x.createLinearGradient(0,0,0,top);g.addColorStop(0,'#0e1a2099');g.addColorStop(.5,'#0e1a2011');g.addColorStop(1,'#0e1a20d0');x.fillStyle=g;x.fillRect(0,0,W,top);
 x.letterSpacing='16px';put('DOMRA',80,112,serif(66),'#f3efe7');x.letterSpacing='0px';
 put(tr('Бишкек · Токтоналиева / Ташкумырская'),80,top-44,sans(26,500),'#f3efe7');
 // the flat
 put(`${f.name}, ${f.area}`,80,536,serif(72),INK,'left',W-160);put(f.where+(f.status?' · '+f.status:''),80,586,sans(28,500),COPPER);
 x.drawImage(drawing,80+(800-pw)/2,640+(870-ph)/2,pw,ph);
 const px=80+(800-pw)/2,py=640+(870-ph)/2,lf=Math.min(21,Math.max(17,pw/42));
 for(const q of f.labels.place(pw/f.labels.w,lf)){
  const X=px+q.x,Y=py+q.y;
  if(!q.full){x.beginPath();x.arc(X,Y,lf*.85,0,7);x.fillStyle='#fbf8f2';x.fill();x.strokeStyle=COPPER;x.lineWidth=2;x.stroke();put(String(q.n),X,Y+lf*.35,sans(lf,600),COPPER,'center');continue}
  const fonts=q.lines.map((s,i)=>sans(lf,i===q.lines.length-1&&!q.door?500:600)),step=lf*1.18,bw=Math.max(...q.lines.map((s,i)=>(x.font=fonts[i],x.measureText(s).width)))+lf*.7,bh=step*q.lines.length+lf*.35;
  x.fillStyle=q.door?'#fbf8f200':'#fbf8f2d9';x.beginPath();x.roundRect(X-bw/2,Y-bh/2,bw,bh,5);x.fill();
  q.lines.forEach((s,i)=>put(s,X,Y-bh/2+lf*.18+step*(i+.8),fonts[i],q.door||i===q.lines.length-1?COPPER:INK,'center'));
 }
 const L=950,R=W-80;let y=668;
 put(tr('Помещения'),L,y,sans(24,600));y+=22;const step=Math.min(48,560/f.rooms.length);
 for(const [n,name,area] of f.rooms){rule(L,R,y);put(String(n),L,y+step*.68,sans(Math.min(25,step*.6),600),COPPER);put(name,L+46,y+step*.68,sans(Math.min(25,step*.6)));put(area,R,y+step*.68,sans(Math.min(25,step*.6)),MUTED,'right');y+=step}rule(L,R,y);
 // where it is in the tower
 x.drawImage(house,L,1520-hh,hw,hh);
 f.floorLines.forEach((s,i)=>put(s[0].toUpperCase()+s.slice(1),L+hw+22,1520-hh/2+10+(i-(f.floorLines.length-1)/2)*46,i?sans(24):serif(46),i?MUTED:INK,'left',R-L-hw-22));
 // the price
 x.fillStyle='#efe9de';x.fillRect(0,1560,W,330);
 put(f.price,80,1676,sans(70,500));if(f.som)put(f.som,80,1728,sans(26),MUTED);
 x.font=sans(20);x.fillStyle=MUTED;x.textAlign='left';let ny=1786;for(const n of f.notes)ny=wrap(n,80,ny,700,28);
 y=1606;for(const [name,value] of f.terms){put(name,L,y+34,sans(26));put(value,R,y+34,sans(26,600),INK,'right');y+=62;rule(L,R,y-6)}
 // the link
 x.fillStyle='#0e1a20';x.fillRect(0,1890,W,H-1890);
 put(tr('Пройтись по этой квартире в 3D'),80,1976,serif(50),'#f3efe7');const shown=f.url.replace(/^https?:\/\//,'');put(shown,80,2030,sans(28,500),'#d4b58d','left',W-160);
 if(f.contact)put(f.contact,R,1976,sans(30,600),'#f3efe7','right');
 const sheet=async()=>new Uint8Array(await (await new Promise(r=>c.toBlob(r,'image/jpeg',.9))).arrayBuffer());
 const pages=[{jpg:await sheet(),photos:[],foot:H-1890}],all=(await shots).filter(Boolean);
 // the rooms: one large photograph and four small ones on a page
 for(let i=0;i<all.length;i+=5){
  x.fillStyle='#fbf8f2';x.fillRect(0,0,W,H);x.letterSpacing='10px';put('DOMRA',80,104,serif(44));x.letterSpacing='0px';put(`${f.name}, ${f.area}`,R,102,sans(26,500),MUTED,'right');
  const photos=[];let Y=150;
  all.slice(i,i+5).forEach((q,k)=>{
   const w=k?654:W-160,h=w*9/16,X=k&&k%2===0?80+654+20:80;
   photos.push({...q,x:X,y:Y,w,h});put(q.label,X,Y+h+38,sans(k?24:27,500));if(!k)Y+=h+78;else if(k%2===0)Y+=h+72});
  x.font=sans(20);x.fillStyle=MUTED;x.textAlign='left';wrap(tr('Фотографии — обработанные кадры 3D-модели. Мебель и отделка — дизайн-концепция, вид из окна передан приблизительно.'),80,H-84,900,28);
  put(tr('Открыть в 3D'),R,H-70,sans(26,600),COPPER,'right');
  pages.push({jpg:await sheet(),photos,foot:130});
 }
 return pdf(pages,f.url,`DOMRA ${f.name} ${f.area}`);
}
/** A photograph as it lies on the site, with its size; nothing if it cannot be had. */
async function photo([src,label]){
 try{const r=await fetch(src);if(!r.ok)throw Error(src);const b=await r.blob(),i=await createImageBitmap(b),q={label,bytes:new Uint8Array(await b.arrayBuffer()),pw:i.width,ph:i.height};i.close();return q}catch(e){console.warn('photo',e)}
}
/** The smallest PDF that holds a picture over each page, photographs on top of it and a link over its foot. */
function pdf(pages,url,title){
 const utf=[...title].map(q=>q.charCodeAt(0).toString(16).padStart(4,'0')).join('');
 const parts=[],at=[];let size=0;const add=p=>{const b=typeof p==='string'?new TextEncoder().encode(p):p;parts.push(b);size+=b.length};
 const object=(head,data)=>{at.push(size);add(`${at.length} 0 obj\n${head}\n`);if(data){add('stream\n');add(data);add('\nendstream\n')}add('endobj\n')};
 const jpeg=(b,w,h)=>object(`<</Type/XObject/Subtype/Image/Width ${w}/Height ${h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${b.length}>>`,b),n=v=>v.toFixed(2);
 // objects: 1 catalogue, 2 pages, 3 title, then for every page: itself, its drawing, its link, its picture, its photographs
 const first=[];let next=4;for(const p of pages){first.push(next);next+=4+p.photos.length}
 add('%PDF-1.4\n');
 object('<</Type/Catalog/Pages 2 0 R>>');object(`<</Type/Pages/Kids[${first.map(k=>k+' 0 R').join(' ')}]/Count ${pages.length}>>`);object(`<</Title<feff${utf}>>>`);
 pages.forEach((p,i)=>{
  const o=first[i],draw='q 595.28 0 0 841.89 0 0 cm /I Do Q'+p.photos.map((q,k)=>` q ${n(q.w*K)} 0 0 ${n(q.h*K)} ${n(q.x*K)} ${n((H-q.y-q.h)*K)} cm /P${k} Do Q`).join('');
  object(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595.28 841.89]/Contents ${o+1} 0 R/Resources<</XObject<</I ${o+3} 0 R${p.photos.map((_,k)=>`/P${k} ${o+4+k} 0 R`).join('')}>>>>/Annots[${o+2} 0 R]>>`);
  object(`<</Length ${draw.length}>>`,draw);
  object(`<</Type/Annot/Subtype/Link/Rect[0 0 595.28 ${n(p.foot*K)}]/Border[0 0 0]/A<</S/URI/URI(${url.replace(/[()\\]/g,'\\$&')})>>>>`);
  jpeg(p.jpg,W,H);p.photos.forEach(q=>jpeg(q.bytes,q.pw,q.ph));
 });
 const start=size;add(`xref\n0 ${at.length+1}\n0000000000 65535 f \n${at.map(a=>String(a).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size ${at.length+1}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${start}\n%%EOF`);
 return new Blob(parts,{type:'application/pdf'});
}
