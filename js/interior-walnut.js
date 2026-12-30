 // Kit 'walnut' for js/interior.js: dark walnut, copper and DOMRA green accents across all rooms (Antigravity's design).
 // Whatever is not listed here comes from the 'premium' kit unchanged.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {kits,rb,cyl,legs,mulberry,premiumLite,withLite} from './interior-furniture.js';

function walnutTexture(){
 const c=document.createElement('canvas');c.width=256;c.height=512;const g=c.getContext('2d'),rnd=mulberry(61);
 const b=document.createElement('canvas');b.width=256;b.height=512;const bg=b.getContext('2d');
 g.fillStyle='#573926';g.fillRect(0,0,256,512);
 bg.fillStyle='#909090';bg.fillRect(0,0,256,512);
 for(let i=0;i<140;i++){
  const x=rnd()*256,lw=.8+rnd()*2.4,dark=rnd()<.6,a=.07+rnd()*.16;
  const d1=rnd()*12-6,d2=rnd()*12-6,d3=rnd()*8-4;
  g.strokeStyle=dark?`rgba(28,16,9,${a})`:`rgba(138,96,62,${a*.75})`;g.lineWidth=lw;
  g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+d1,170,x+d2,340,x+d3,512);g.stroke();
  bg.strokeStyle=dark?'rgba(105,105,105,0.35)':'rgba(180,180,180,0.22)';bg.lineWidth=lw;
  bg.beginPath();bg.moveTo(x,0);bg.bezierCurveTo(x+d1,170,x+d2,340,x+d3,512);bg.stroke();
 }
 const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=4;
 const bump=new THREE.CanvasTexture(b);bump.wrapS=bump.wrapT=THREE.RepeatWrapping;bump.anisotropy=4;
 return {map,bump};
}

function slatWallTexture(){
 const W=1024,H=512,slats=32,sw=W/slats,rnd=mulberry(97);
 const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
 const b=document.createElement('canvas');b.width=W;b.height=H;const bg=b.getContext('2d');
 const r=document.createElement('canvas');r.width=512;r.height=256;const rg=r.getContext('2d');
 g.fillStyle='#140d09';g.fillRect(0,0,W,H);
 bg.fillStyle='#141414';bg.fillRect(0,0,W,H);
 rg.fillStyle='#f0f0f0';rg.fillRect(0,0,512,256);
 for(let i=0;i<slats;i++){
  const x0=i*sw,faceW=sw*.62,gap=(sw-faceW)/2,fx=x0+gap;
  const tone=.84+rnd()*.28,cr=Math.round(92*tone),cg=Math.round(60*tone),cb=Math.round(39*tone);
  const gr=g.createLinearGradient(fx,0,fx+faceW,0);
  gr.addColorStop(0,`rgb(${Math.max(0,cr-22)},${Math.max(0,cg-16)},${Math.max(0,cb-12)})`);
  gr.addColorStop(.22,`rgb(${Math.min(255,cr+10)},${Math.min(255,cg+7)},${Math.min(255,cb+5)})`);
  gr.addColorStop(.78,`rgb(${cr},${cg},${cb})`);
  gr.addColorStop(1,`rgb(${Math.max(0,cr-28)},${Math.max(0,cg-20)},${Math.max(0,cb-15)})`);
  g.fillStyle=gr;g.fillRect(fx,0,faceW,H);
  for(let k=0;k<7;k++){
   const gx=fx+2+rnd()*(faceW-4);
   g.strokeStyle=rnd()<.6?'rgba(26,14,8,0.22)':'rgba(148,104,68,0.14)';g.lineWidth=.8+rnd()*1.2;
   g.beginPath();g.moveTo(gx,0);g.bezierCurveTo(gx+rnd()*3-1.5,H*.33,gx+rnd()*3-1.5,H*.66,gx,H);g.stroke();
  }
  const bgr=bg.createLinearGradient(fx,0,fx+faceW,0);
  bgr.addColorStop(0,'#707070');bgr.addColorStop(.16,'#dcdcdc');bgr.addColorStop(.84,'#dcdcdc');bgr.addColorStop(1,'#606060');
  bg.fillStyle=bgr;bg.fillRect(fx,0,faceW,H);
  rg.fillStyle='#b8b8b8';rg.fillRect(fx/2,0,faceW/2,256);
 }
 const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
 const bump=new THREE.CanvasTexture(b);bump.anisotropy=8;
 const rough=new THREE.CanvasTexture(r);rough.anisotropy=4;
 return {map,bump,rough};
}

function slateTexture(){
 const c=document.createElement('canvas');c.width=256;c.height=512;const g=c.getContext('2d'),rnd=mulberry(109);
 const b=document.createElement('canvas');b.width=256;b.height=512;const bg=b.getContext('2d');
 g.fillStyle='#4e4841';g.fillRect(0,0,256,512);bg.fillStyle='#888888';bg.fillRect(0,0,256,512);
 for(let i=0;i<60;i++){
  const x=rnd()*256,y=rnd()*512,rx=20+rnd()*70,ry=30+rnd()*90;
  g.fillStyle=rnd()<.5?'rgba(95,88,78,0.16)':'rgba(38,34,30,0.18)';
  g.beginPath();g.ellipse(x,y,rx,ry,rnd()*3,0,Math.PI*2);g.fill();
 }
 for(let v=0;v<8;v++){
  let x=rnd()*256,y=0;
  g.strokeStyle=v%2?'rgba(196,184,166,0.22)':'rgba(30,27,24,0.28)';g.lineWidth=1+rnd()*2;
  bg.strokeStyle='rgba(155,155,155,0.25)';bg.lineWidth=1.5;
  g.beginPath();bg.beginPath();g.moveTo(x,y);bg.moveTo(x,y);
  while(y<512){const nx=x+rnd()*36-18,ny=y+28+rnd()*45;g.lineTo(nx,ny);bg.lineTo(nx,ny);x=nx;y=ny}
  g.stroke();bg.stroke();
 }
 const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=4;
 const bump=new THREE.CanvasTexture(b);bump.wrapS=bump.wrapT=THREE.RepeatWrapping;
 return {map,bump};
}

function boucleTexture(){
 const c=document.createElement('canvas');c.width=256;c.height=256;const g=c.getContext('2d'),rnd=mulberry(53);
 const b=document.createElement('canvas');b.width=256;b.height=256;const bg=b.getContext('2d');
 g.fillStyle='#f1ece3';g.fillRect(0,0,256,256);
 bg.fillStyle='#808080';bg.fillRect(0,0,256,256);
 for(let y=0;y<256;y+=4){
  g.fillStyle='rgba(206,195,180,0.22)';g.fillRect(0,y,256,1.2);
  bg.fillStyle='rgba(105,105,105,0.35)';bg.fillRect(0,y,256,1.2);
 }
 for(let i=0;i<520;i++){
  const x=rnd()*256,y=rnd()*256,r=.9+rnd()*1.9,bright=rnd()<.5;
  g.fillStyle=bright?'rgba(255,252,246,0.34)':'rgba(198,186,170,0.30)';
  g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  bg.fillStyle=bright?'rgba(175,175,175,0.45)':'rgba(92,92,92,0.45)';
  bg.beginPath();bg.arc(x,y,r,0,Math.PI*2);bg.fill();
 }
 const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(4,4);map.anisotropy=4;
 const bump=new THREE.CanvasTexture(b);bump.wrapS=bump.wrapT=THREE.RepeatWrapping;bump.repeat.set(4,4);bump.anisotropy=4;
 return {map,bump};
}

function rugTexture(){
 const S=512,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),rnd=mulberry(88);
 const b=document.createElement('canvas');b.width=b.height=S;const bg=b.getContext('2d');
 g.fillStyle='#e5dccd';g.fillRect(0,0,S,S);
 bg.fillStyle='#787878';bg.fillRect(0,0,S,S);
 for(let y=0;y<S;y+=6){
  const alt=(y/6)%2;
  g.fillStyle='rgba(176,161,141,0.34)';g.fillRect(0,y,S,2);
  bg.fillStyle='rgba(62,62,62,0.55)';bg.fillRect(0,y,S,2);
  for(let x=0;x<S;x+=10){
   const ox=(x+(alt?5:0))%S,tone=rnd();
   g.fillStyle=tone<.5?'rgba(246,240,231,0.44)':'rgba(202,189,170,0.36)';
   g.fillRect(ox,y+1.5,7,3.6);
   bg.fillStyle=tone<.5?'rgba(205,205,205,0.55)':'rgba(155,155,155,0.45)';
   bg.fillRect(ox,y+1.5,7,3.6);
  }
 }
 const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(5,4);map.anisotropy=8;
 const bump=new THREE.CanvasTexture(b);bump.wrapS=bump.wrapT=THREE.RepeatWrapping;bump.repeat.set(5,4);bump.anisotropy=8;
 return {map,bump};
}

// Linen: a fine even weave, no lengthwise stripes (they read as wooden slats).
function drapeTexture(){
 const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),rnd=mulberry(127);
 g.fillStyle='#d3c8b8';g.fillRect(0,0,128,128);
 for(let i=0;i<128;i+=2){g.fillStyle=`rgba(90,76,60,${.03+rnd()*.05})`;g.fillRect(i,0,1,128);g.fillStyle=`rgba(255,250,240,${.04+rnd()*.06})`;g.fillRect(0,i,128,1)}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(4,20);return t;
}

// Sheer curtain: denser where a fold turns edge-on, thinning out toward both sides, so it has no hard rectangle edge.
function tulleTexture(){
 const c=document.createElement('canvas');c.width=256;c.height=4;const g=c.getContext('2d'),W=256;
 for(let x=0;x<W;x++){const t=x/W,edge=Math.min(1,Math.min(t,1-t)/.16),fold=.5+.5*Math.cos(t*TULLE_FOLDS*Math.PI*4);
  g.fillStyle=`rgba(250,247,241,${edge*edge*(3-2*edge)*(.34+.42*fold)})`;g.fillRect(x,0,1,4)}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
const TULLE_FOLDS=6;

// Light marble with grey-gold veins: panels of the kitchen and the bathrooms (accent_panel, style 'calacatta').
function calacattaTexture(){
 const W=1024,H=512,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),rnd=mulberry(307);
 g.fillStyle='#ece7df';g.fillRect(0,0,W,H);
 for(let i=0;i<70;i++){const x=rnd()*W,y=rnd()*H,r=60+rnd()*170,q=g.createRadialGradient(x,y,0,x,y,r),k=rnd()<.5?'214,206,195':'250,247,242';
  q.addColorStop(0,`rgba(${k},.30)`);q.addColorStop(1,`rgba(${k},0)`);g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)}
 const vein=(x,y,a,len,w,col,al)=>{for(let i=0;i<len;i++){const nx=x+Math.cos(a)*9,ny=y+Math.sin(a)*9;a+=(rnd()-.5)*.55;a+=(-.62-a)*.03;
   g.strokeStyle=`rgba(${col},${al*(.35+.65*Math.abs(Math.sin(i*.09+w)))})`;g.lineWidth=w*(.5+rnd()*.8);g.beginPath();g.moveTo(x,y);g.lineTo(nx,ny);g.stroke();
   if(w>1.6&&w<9&&rnd()<.05)vein(nx,ny,a+(rnd()<.5?.7:-.7),14+rnd()*26,w*.4,col,al*.8);x=nx;y=ny}};
 g.lineCap='round';
 for(let i=0;i<7;i++){const x=-60+i*170+rnd()*60,y=H+20;for(const [w,al] of [[34,.035],[20,.05],[9,.07]])vein(x,y,-.8,80,w,'150,142,132',al);vein(x+rnd()*14,y,-.8,84,2.6,i%3?'128,120,111':'176,136,88',.55)}
 for(let i=0;i<16;i++)vein(rnd()*W,rnd()*H,-.6+rnd()*.5,18+rnd()*30,.9,'140,132,122',.35);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t;
}
// A second picture, upright: an arch, a stem with leaves and a sun in the same colours (wall_art, style 'stem').
function stemTexture(){
 const W=384,H=512,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),rnd=mulberry(401);
 g.fillStyle='#ece3d4';g.fillRect(0,0,W,H);
 g.fillStyle='#d9c6aa';g.beginPath();g.arc(W*.5,H*.46,W*.33,Math.PI,0);g.lineTo(W*.83,H*.88);g.lineTo(W*.17,H*.88);g.fill();
 g.fillStyle='#b4633d';g.beginPath();g.arc(W*.63,H*.33,W*.13,0,7);g.fill();
 g.strokeStyle='#2b2a22';g.lineWidth=3;g.beginPath();g.moveTo(W*.5,H*.86);g.bezierCurveTo(W*.44,H*.66,W*.56,H*.48,W*.46,H*.2);g.stroke();
 for(let i=0;i<9;i++){const t=.1+i*.095,y=H*(.86-.66*t),x=W*(.5-.05*Math.sin(t*5)),d=i%2?1:-1;g.save();g.translate(x,y);g.rotate(d*(.95-.35*t)+(d<0?Math.PI:0));
  g.fillStyle=i%3?'#24483b':'#3c6250';g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(38,-24,82-30*t,-4);g.quadraticCurveTo(38,16,0,0);g.fill();g.restore()}
 for(let i=0;i<2600;i++){g.fillStyle=rnd()<.5?'rgba(255,252,244,.07)':'rgba(60,44,30,.05)';g.fillRect(rnd()*W,rnd()*H,2,1)}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
}
// Shyrdak, the Kyrgyz felt carpet, as a wall hanging (wall_art, style 'shyrdak'): ram's horns cut out of felt and sewn into one another. Quiet colours.
function shyrdakTexture(){
 const W=1024,H=704,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d'),rnd=mulberry(612),WINE='#6e2a27',CREAM='#ddd0b8',DARK='#2e2421',OCHRE='#b07b3c';
 const seam=(path,fill,w=5)=>{g.beginPath();path();g.fillStyle=fill;g.fill();g.lineWidth=w;g.strokeStyle=CREAM;g.lineJoin='round';g.stroke();g.lineWidth=1.6;g.strokeStyle=OCHRE;g.stroke()};
 // One pair of horns growing up from (0,0), about 100 wide and 90 high
 const horns=()=>{for(const s of [1,-1]){g.moveTo(0,0);g.bezierCurveTo(s*4,-34,s*12,-66,s*36,-72);g.bezierCurveTo(s*66,-78,s*72,-36,s*46,-32);g.bezierCurveTo(s*30,-31,s*28,-50,s*41,-52);g.bezierCurveTo(s*30,-62,s*18,-44,s*22,-28);g.bezierCurveTo(s*28,-8,s*14,-2,0,0)}};
 g.fillStyle=DARK;g.fillRect(0,0,W,H);g.fillStyle=CREAM;g.fillRect(16,16,W-32,H-32);g.fillStyle=WINE;g.fillRect(24,24,W-48,H-48);
 // Border: a row of small horns between two cords
 const small=(x,y,a,fill)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(.56,.56);seam(horns,fill,6);g.restore()};
 for(let i=0;i<16;i++){const x=24+(W-48)*(i+.5)/16;small(x,78,0,i%2?CREAM:OCHRE);small(x,H-78,Math.PI,i%2?CREAM:OCHRE)}
 for(let i=0;i<9;i++){const y=96+(H-192)*(i+.5)/9;small(78,y,-Math.PI/2,i%2?OCHRE:CREAM);small(W-78,y,Math.PI/2,i%2?OCHRE:CREAM)}
 const x0=94,y0=94,w=W-188,h=H-188;g.fillStyle=CREAM;g.fillRect(x0,y0,w,h);g.fillStyle=DARK;g.fillRect(x0+7,y0+7,w-14,h-14);
 // Three diamonds with horns to the four sides, half diamonds between them
 for(let k=0;k<3;k++){const cx=x0+w*(k+.5)/3,cy=H/2,a=w/6-6,b=h/2-10;
  seam(()=>{g.moveTo(cx-a,cy);g.lineTo(cx,cy-b);g.lineTo(cx+a,cy);g.lineTo(cx,cy+b);g.closePath()},k%2?CREAM:WINE,8);
  for(let q=0;q<4;q++){g.save();g.translate(cx,cy);g.rotate(q*Math.PI/2);g.scale(q%2?.98:1.12,q%2?1.02:1.5);seam(horns,k%2?WINE:CREAM,4);g.restore()}
  seam(()=>{g.moveTo(cx-20,cy);g.lineTo(cx,cy-26);g.lineTo(cx+20,cy);g.lineTo(cx,cy+26);g.closePath()},OCHRE,4)}
 for(let k=0;k<4;k++)for(const s of [1,-1]){const cx=x0+w*k/3,cy=H/2-s*(h/2-10);g.save();g.beginPath();g.rect(x0+7,y0+7,w-14,h-14);g.clip();g.translate(cx,cy);g.scale(1.25,-s*1.35);seam(horns,OCHRE,4);g.restore()}
 // Felt: short fibres, no gloss
 for(let i=0;i<26000;i++){const x=rnd()*W,y=rnd()*H,a=rnd()*6.3,l=2+rnd()*5;g.strokeStyle=rnd()<.5?'rgba(255,246,230,.07)':'rgba(20,12,8,.09)';g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
}
// Low-pile wool, almost plain (rug, style 'wool').
function woolTexture(){
 const S=512,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),rnd=mulberry(503);
 g.fillStyle='#dcd2c2';g.fillRect(0,0,S,S);
 for(let i=0;i<9000;i++){const l=3+rnd()*5,a=rnd()*6.3,x=rnd()*S,y=rnd()*S;g.strokeStyle=rnd()<.5?'rgba(255,250,240,.10)':'rgba(120,102,80,.10)';g.lineWidth=1.2;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,1.4);t.anisotropy=8;return t;
}

function shadowTexture(){
 const S=256,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');
 g.clearRect(0,0,S,S);
 const cx=S/2,cy=S/2,gr=g.createRadialGradient(cx,cy,S*.14,cx,cy,S*.5);
 gr.addColorStop(0,'rgba(22,14,8,0.92)');
 gr.addColorStop(.52,'rgba(22,14,8,0.62)');
 gr.addColorStop(.82,'rgba(22,14,8,0.18)');
 gr.addColorStop(1,'rgba(22,14,8,0)');
 g.fillStyle=gr;g.fillRect(0,0,S,S);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}

function tvGlowTexture(){
 const c=document.createElement('canvas');c.width=128;c.height=16;const g=c.getContext('2d');
 const gr=g.createLinearGradient(0,0,128,0);
 gr.addColorStop(0,'rgba(255,204,136,0.0)');
 gr.addColorStop(.5,'rgba(255,212,150,0.95)');
 gr.addColorStop(1,'rgba(255,204,136,0.0)');
 g.fillStyle=gr;g.fillRect(0,0,128,16);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}

function artCanvasTexture(){
 const W=512,H=384,rnd=mulberry(211);
 const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
 const b=document.createElement('canvas');b.width=W;b.height=H;const bg=b.getContext('2d');
 // Warm textured gesso / linen ground
 const gr=g.createLinearGradient(0,0,W,H);
 gr.addColorStop(0,'#f2ebe0');gr.addColorStop(.55,'#e7dccb');gr.addColorStop(1,'#ddd0bc');
 g.fillStyle=gr;g.fillRect(0,0,W,H);
 bg.fillStyle='#808080';bg.fillRect(0,0,W,H);
 // Organic layered minimalist abstract composition in DOMRA palette (travertine, walnut, copper-terracotta, forest green)
 // Soft travertine architectural arch (background left)
 g.fillStyle='rgba(204,188,166,0.72)';
 g.beginPath();g.arc(W*.34,H*.68,H*.50,Math.PI,0);g.lineTo(W*.34+H*.50,H);g.lineTo(W*.34-H*.50,H);g.closePath();g.fill();
 // Deep DOMRA forest-green organic ridge (left-center)
 const gGreen=g.createLinearGradient(0,H*.34,W*.55,H);
 gGreen.addColorStop(0,'#265345');gGreen.addColorStop(1,'#193a30');
 g.fillStyle=gGreen;
 g.beginPath();g.moveTo(0,H*.78);g.bezierCurveTo(W*.16,H*.36,W*.40,H*.34,W*.56,H*.66);
 g.bezierCurveTo(W*.66,H*.84,W*.42,H,0,H);g.closePath();g.fill();
 // Warm copper-terracotta sweeping sun/arch form (right-center)
 const gCop=g.createLinearGradient(W*.42,H*.18,W*.86,H*.82);
 gCop.addColorStop(0,'#c46d46');gCop.addColorStop(1,'#964628');
 g.fillStyle=gCop;
 g.beginPath();g.arc(W*.64,H*.48,H*.30,0,Math.PI*2);g.fill();
 // Smoked walnut sculptural foreground horizon wave
 g.fillStyle='rgba(66,44,30,0.86)';
 g.beginPath();g.moveTo(W*.28,H);g.bezierCurveTo(W*.46,H*.66,W*.74,H*.56,W,H*.70);g.lineTo(W,H);g.closePath();g.fill();
 // Delicate champagne-gold / cream architectural contour lines
 g.strokeStyle='rgba(247,242,232,0.72)';g.lineWidth=3.5;
 g.beginPath();g.arc(W*.64,H*.48,H*.36,-Math.PI*.72,Math.PI*.22);g.stroke();
 g.strokeStyle='rgba(202,164,110,0.68)';g.lineWidth=2.5;
 g.beginPath();g.moveTo(W*.10,H*.82);g.bezierCurveTo(W*.34,H*.48,W*.62,H*.52,W*.90,H*.26);g.stroke();
 // Subtle painter impasto brush texture + woven canvas grain
 for(let i=0;i<220;i++){
  const x=rnd()*W,y=rnd()*H,len=16+rnd()*44;
  g.strokeStyle=rnd()<.5?'rgba(255,250,242,0.06)':'rgba(32,22,16,0.05)';g.lineWidth=1+rnd()*2.5;
  g.beginPath();g.moveTo(x,y);g.lineTo(x+len,y+rnd()*6-3);g.stroke();
  bg.strokeStyle=rnd()<.5?'rgba(175,175,175,0.22)':'rgba(92,92,92,0.22)';bg.lineWidth=1.5+rnd()*2;
  bg.beginPath();bg.moveTo(x,y);bg.lineTo(x+len,y+rnd()*4-2);bg.stroke();
 }
 for(let y=0;y<H;y+=4){bg.fillStyle='rgba(105,105,105,0.16)';bg.fillRect(0,y,W,1)}
 for(let x=0;x<W;x+=4){bg.fillStyle='rgba(155,155,155,0.14)';bg.fillRect(x,0,1,H)}
 const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
 const bump=new THREE.CanvasTexture(b);bump.anisotropy=4;
 return {map,bump};
}

function sconceGlowTexture(){
 const W=128,H=256,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
 g.clearRect(0,0,W,H);
 // Upper warm upward light cone + lower warm downward light cone (classic architectural up/down wall sconce wash)
 const drawCone=(cy,ry,alpha)=>{
  g.save();g.translate(W/2,cy);g.scale(1,ry/(W*.48));
  const gr=g.createRadialGradient(0,0,4,0,0,W*.48);
  gr.addColorStop(0,`rgba(255,214,154,${alpha})`);
  gr.addColorStop(.38,`rgba(255,198,128,${alpha*.52})`);
  gr.addColorStop(.75,`rgba(255,186,112,${alpha*.14})`);
  gr.addColorStop(1,'rgba(255,180,104,0)');
  g.fillStyle=gr;g.beginPath();g.arc(0,0,W*.48,0,Math.PI*2);g.fill();g.restore();
 };
 drawCone(H*.28,H*.28,.95);
 drawCone(H*.72,H*.28,.90);
 drawCone(H*.50,H*.20,.55);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}

function materials(){
 const m=(color,rough=.8,metal=0,extra={})=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal,...extra});
 const wal=walnutTexture(),slat=slatWallTexture(),slate=slateTexture(),bouc=boucleTexture(),rugT=rugTexture(),artT=artCanvasTexture(),knit=knitTexture(),crease=creaseTexture();
 return {...kits.premium.materials(),
  fabric:m('#ffffff',.94,0,{map:bouc.map,bumpMap:bouc.bump,bumpScale:.007}),
  fabric2:m('#e3d8c9',.94,0,{bumpMap:bouc.bump,bumpScale:.006}),
  linen:m('#f6f2ea',.90),
  bedLinen:m('#ddd5c7',.93,0,{map:crease.map,bumpMap:crease.bump,bumpScale:.05}),
  bedSheet:m('#ebe6dc',.93,0,{map:crease.map,bumpMap:crease.bump,bumpScale:.03}),
  bedThrow:m('#ffffff',.97,0,{map:knit.map,bumpMap:knit.bump,bumpScale:.05}),
  velvetCopper:m('#8f5338',.8,0,{bumpMap:bouc.bump,bumpScale:.003}),
  velvet:m('#24483b',.78,0,{bumpMap:bouc.bump,bumpScale:.003}),
  cushion:m('#a85635',.88,0,{bumpMap:bouc.bump,bumpScale:.006}),       // warm DOMRA copper-terracotta accent
  pillowGreen:m('#1e493c',.90,0,{bumpMap:bouc.bump,bumpScale:.006}),   // deep DOMRA forest-emerald accent
  pillowCopper:m('#ad5734',.88,0,{bumpMap:bouc.bump,bumpScale:.006}),  // warm DOMRA copper-terracotta pillow
  oakDark:m('#4c3424',.54),
  walnut:m('#ffffff',.46,.04,{map:wal.map,bumpMap:wal.bump,bumpScale:.008,envMapIntensity:.65}),
  walnutSlat:m('#ffffff',.85,0,{map:slat.map,bumpMap:slat.bump,bumpScale:.032,roughnessMap:slat.rough,envMapIntensity:.5}),
  slateStone:m('#ffffff',.82,0,{map:slate.map,bumpMap:slate.bump,bumpScale:.008,envMapIntensity:.65}),
  artCanvas:m('#ffffff',.88,0,{map:artT.map,bumpMap:artT.bump,bumpScale:.006,envMapIntensity:.35}),
  brass:m('#c8a76d',.28,.92),     // brushed champagne brass
  copper:m('#b8744c',.30,.88),    // DOMRA brushed bronze / copper trim
  screen:m('#0a0c0f',.10,.32),    // deep OLED glass
  rug:m('#ffffff',.98,0,{map:rugT.map,bumpMap:rugT.bump,bumpScale:.016}),
  rugEdge:m('#a79884',.98),
  calacatta:m('#ffffff',.24,0,{map:calacattaTexture(),envMapIntensity:.8}),
  artStem:m('#ffffff',.88,0,{map:stemTexture(),envMapIntensity:.35}),
  artShyrdak:m('#ffffff',.98,0,{map:shyrdakTexture(),envMapIntensity:.3}),
  rugWool:m('#ffffff',.97,0,{map:woolTexture()}),
  spotLens:m('#fff6e6',.4,0,{emissive:new THREE.Color('#ffd9a0'),emissiveIntensity:0,userData:{glowBase:.3,glow:3.2}}),
  paper:m('#e9e1d3',.85),
  leaf:m('#36522f',.72),          // deep natural botanical foliage
  ceramic:m('#f6f3ec',.22),       // fine glazed ceramic
  floorTile:m('#ffffff',.42,0,{map:floorTileTexture(),envMapIntensity:.6,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-4}),   // bathroom floors (layout.tiles)
  glass:m('#dfeae8',.05,0,{transparent:true,opacity:.2,depthWrite:false,envMapIntensity:1.2}),
  curtainDrape:m('#ffffff',.92,0,{map:drapeTexture(),side:THREE.DoubleSide}),
  curtainTulle:m('#ffffff',.95,0,{map:tulleTexture(),transparent:true,depthWrite:false,side:THREE.DoubleSide}),
  shade:m('#f7efe0',.86,0,{emissive:new THREE.Color('#ffb868'),emissiveIntensity:0,userData:{glowBase:.06,glow:1.35}}),
  sconceGlow:new THREE.MeshBasicMaterial({map:sconceGlowTexture(),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-8,userData:{glowBase:.04,glow:.58,real:.8}}),
  tvLed:m('#fff4e0',.35,0,{emissive:new THREE.Color('#ffbe70'),emissiveIntensity:0,userData:{glowBase:.28,glow:1.65}}),
  tvGlow:new THREE.MeshBasicMaterial({map:tvGlowTexture(),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6,userData:{glowBase:.08,glow:.38}}),
  shadowAO:new THREE.MeshBasicMaterial({map:shadowTexture(),transparent:true,opacity:.42,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-10}),
 };
}

// Surface through horizontal D-shaped sections [y, half width, back z, front z]: straight sides, elliptical front, closed on top.
function loft(sec,cap=false){
 const n=premiumLite?10:20,pos=[],uv=[],ix=[],m=n+3;
 for(const [y,w,zb,zf] of sec){
  const zc=zf-Math.min(w*1.35,(zf-zb)*.72),p=[[-w,zb]];
  for(let i=0;i<=n;i++){const t=Math.PI*(1-i/n);p.push([w*Math.cos(t),zc+(zf-zc)*Math.sin(t)])}
  p.push([w,zb]);for(const [x,z] of p){pos.push(x,y,z);uv.push(x,z)}
 }
 for(let r=0;r<sec.length-1;r++)for(let i=0;i<m;i++){const a=r*m+i,b=r*m+(i+1)%m;ix.push(a,b,a+m,b,b+m,a+m)}
 if(cap){const o=(sec.length-1)*m;for(let i=1;i<m-1;i++)ix.push(o,o+i,o+i+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 g.setIndex(ix);g.computeVertexNormals();return g;
}
// Bathroom floor: warm grey-beige porcelain tiles 600 × 600 mm with a fine joint (2 × 2 tiles; UVs are metres / 1.2).
function floorTileTexture(){
 const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d'),rnd=mulberry(83);
 g.fillStyle='#8d8479';g.fillRect(0,0,1024,1024);
 for(let a=0;a<2;a++)for(let b=0;b<2;b++){
  const x=a*512+2,y=b*512+2,t=.97+rnd()*.06;g.save();g.beginPath();g.rect(x,y,508,508);g.clip();
  g.fillStyle=`rgb(${Math.round(186*t)},${Math.round(176*t)},${Math.round(163*t)})`;g.fillRect(x,y,508,508);
  for(let i=0;i<26;i++){const r=50+rnd()*130,px=x+rnd()*508,py=y+rnd()*508,q=g.createRadialGradient(px,py,0,px,py,r),k=rnd()<.5?'150,140,127':'212,204,192';
   q.addColorStop(0,`rgba(${k},.16)`);q.addColorStop(1,`rgba(${k},0)`);g.fillStyle=q;g.fillRect(x,y,508,508)}
  for(let i=0;i<5;i++){let px=x+rnd()*508,py=y+rnd()*508;const dx=60+rnd()*50,dy=(rnd()-.5)*90;g.strokeStyle=`rgba(236,230,220,${.10+rnd()*.14})`;g.lineWidth=.8+rnd()*1.6;
   g.beginPath();g.moveTo(px,py);for(let k=0;k<6;k++){px+=dx*(.6+rnd()*.7);py+=dy*(.4+rnd());g.lineTo(px,py)}g.stroke()}
  g.restore();
 }
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t;
}

function aoQuad(w,d,y,x=0,z=0){
 const g=new THREE.PlaneGeometry(w,d);g.rotateX(-Math.PI/2);g.translate(x,y,z);return [g,'shadowAO'];
}

function pillowGeo(w,h,d,x,y,z,rx=0,ry=0,rz=0){
 const g=new RoundedBoxGeometry(w,h,d,premiumLite?1:2,Math.min(.065,w/2-.002,h/2-.002,d/2-.002));
 g.scale(1,1,.78);
 if(rx)g.rotateX(rx);if(ry)g.rotateY(ry);if(rz)g.rotateZ(rz);
 g.translate(x,y+h/2,z);return g;
}

// Bed textiles. Cotton: broad soft creases, height and a faint shade of the same creases (the baked light alone shows none).
let creases=null;
function creaseTexture(){
 if(creases)return creases;
 const S=512,rnd=mulberry(911),cv=[0,1].map(()=>{const c=document.createElement('canvas');c.width=c.height=S;return c}),[g,h]=cv.map(c=>c.getContext('2d'));
 g.fillStyle='#ffffff';g.fillRect(0,0,S,S);h.fillStyle='#808080';h.fillRect(0,0,S,S);
 const line=(k,col,w,x,y,a,l,b)=>{for(const ox of [-S,0,S])for(const oy of [-S,0,S]){k.strokeStyle=col;k.lineWidth=w;k.lineCap='round';k.beginPath();k.moveTo(x+ox,y+oy);
  k.quadraticCurveTo(x+ox+Math.cos(a)*l/2-Math.sin(a)*b,y+oy+Math.sin(a)*l/2+Math.cos(a)*b,x+ox+Math.cos(a)*l,y+oy+Math.sin(a)*l);k.stroke()}};
 for(let i=0;i<60;i++){
  const x=rnd()*S,y=rnd()*S,a=rnd()*Math.PI,l=30+rnd()*110,b=(rnd()-.5)*60,w=26+rnd()*46;
  for(let q=8;q>0;q--){line(h,'rgba(225,225,225,.04)',w*q/8,x,y,a,l,b);line(g,'rgba(108,102,94,.007)',w*q/8,x+w*.3,y+w*.3,a,l,b)}
 }
 const [map,bump]=cv.map(c=>{const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t});map.colorSpace=THREE.SRGBColorSpace;
 return creases={map,bump};
}
// Chunky knit: rows of small V stitches (UVs in metres, one tile = 20 cm).
function knitTexture(){
 const S=256,n=12,q=S/n,c=document.createElement('canvas'),b=document.createElement('canvas');c.width=c.height=b.width=b.height=S;
 const g=c.getContext('2d'),h=b.getContext('2d'),rnd=mulberry(37);
 g.fillStyle='#87583f';g.fillRect(0,0,S,S);h.fillStyle='#303030';h.fillRect(0,0,S,S);
 for(let y=-1;y<=n;y++)for(let x=0;x<n;x++)for(const s of [-1,1]){
  const cx=(x+.5+s*.23)*q,cy=(y+.5)*q,t=rnd();
  for(const [k,f] of [[g,`rgb(${156+t*12|0},${104+t*10|0},${76+t*8|0})`],[h,'#8c8c8c']]){k.save();k.translate(cx,cy);k.rotate(s*.5);k.fillStyle=f;k.beginPath();k.ellipse(0,0,q*.21,q*.6,0,0,7);k.fill();
   k.fillStyle=k===g?'rgba(255,226,200,.12)':'rgba(235,235,235,.6)';k.beginPath();k.ellipse(0,0,q*.09,q*.42,0,0,7);k.fill();k.restore()}
 }
 const tex=(k,col)=>{const t=new THREE.CanvasTexture(k);if(col)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(6,6);t.anisotropy=8;return t};
 return {map:tex(c,true),bump:tex(b)};
}
function sheetGeo(nu,nv,at,uv){   // a cloth grid: at(u,v) -> [x,y,z], u and v from 0 to 1
 const pos=[],tx=[],ix=[];
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu,v=j/nv;pos.push(...at(u,v));tx.push(...uv(u,v))}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+nu+1;ix.push(a,b,a+1,a+1,b,b+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(tx,2));g.setIndex(ix);g.computeVertexNormals();return g;
}
// Cloth over the mattress: flat on top, round over the edge, then hanging in folds that open toward the hem.
// hw — half width, top — height of the top, drop — how far it hangs, z0..z1 — along the bed; foot — it also hangs at the foot.
function drapeGeo(hw,top,drop,z0,z1,{lift=0,foot=0,quilt=0,nu=64,nv=56}={}){
 const R=.055+lift,arc=R*Math.PI/2,half=hw-R+arc+drop,len=z1-z0,s=3.4,f=premiumLite?.5:1;
 const fold=p=>.55*Math.sin(p*17+s)+.3*Math.sin(p*29+s*2.3)+.25*Math.sin(p*7.3+s*.7);
 const bend=(t,h,R)=>t<h-R?[t,0]:t<h-R+arc?[h-R+R*Math.sin((t-h+R)/R),R*(1-Math.cos((t-h+R)/R))]:[h,R+(t-h+R-arc)];   // [outward, down]
 return sheetGeo(Math.round(nu*f),Math.round(nv*f),(u,v)=>{
  const a=(u*2-1)*half,sg=a<0?-1:1,l=v*(len+(foot?arc-R+foot:0));
  const [ox,dx]=bend(Math.abs(a),hw,R),[oz,dz]=foot?bend(l,len,R):[l,0];
  let x=sg*ox,z=z0+oz,down=Math.max(dx,dz);const hx=Math.max(0,dx-R)/.24,hz=foot?Math.max(0,dz-R)/foot:0;
  x+=sg*hx*(.026+.024*fold(z+(sg>0?3:0)));z+=hz*(.026+.022*fold(x*1.1+9));
  down+=hx*.016*Math.sin(z*9+s)+hz*.012*Math.sin(x*8+s);
  // on top: the filling bulges, long soft waves run across
  const flat=Math.max(0,1-down/R),e=Math.min(1,(hw-Math.abs(x))/.22);
  const y=top+lift-down+flat*(e*.018+.007*Math.sin(x*5.1+z*3.7)+.006*Math.sin(x*9.7-z*6.1+2)+.004*Math.sin(z*17+x*5)
   -(quilt?quilt*Math.pow(Math.max(Math.abs(Math.cos(x*Math.PI/.42)),Math.abs(Math.cos((z-z0)*Math.PI/.42))),14):0));
  return [x,y,z];
 },(u,v)=>[(u*2-1)*half,v*len]);
}
// A stuffed pillow: full in the middle, thin at the seam, corners drawn out. Stands on its lower edge at y, leans back by rx.
function cushionGeo(w,h,d,x,y,z,rx=0,ry=0,rz=0,seed=1){
 const n=premiumLite?8:18,sides=[];
 for(const s of [1,-1]){
  const g=sheetGeo(n,n,(u,v)=>{
   const a=u*2-1,b=v*2-1,pinch=1-.07*(1-a*a)*b*b,pinchX=1-.07*(1-b*b)*a*a;
   const full=Math.pow(Math.max(0,(1-a**4)*(1-b**4)),.52),dent=.10*Math.exp(-((a*a)/.05+((b-.75)**2)/.10)),wr=.05*Math.sin(a*8+b*5+seed*3)*Math.sin(b*7-a*3+seed);
   return [a*w/2*pinchX,b*h/2*pinch-dent*h*.25*(1-Math.abs(b)*.2),s*d/2*full*(1-dent+wr)];
  },(u,v)=>[u*w,v*h]);
  if(s>0){const i=g.index.array;for(let k=0;k<i.length;k+=3){const t=i[k];i[k]=i[k+1];i[k+1]=t}g.computeVertexNormals()}
  sides.push(g);
 }
 for(const g of sides){g.rotateZ(rz);g.translate(0,h/2,0);g.rotateX(rx);g.rotateY(ry);g.translate(x,y,z)}
 return sides;
}
function bed(w,h,d,double){
 const headD=.13,headH=Math.max(double?1.16:1.05,h),zb=-d/2+headD,top=.56,hw=w/2-.02,out=[];
 out.push(aoQuad(w+.28,d+.26,.0115),
  [rb(w-.16,.09,d-.20,0,.01,0,.008),'walnut'],
  [rb(w-.09,.20,d-headD-.09,0,.10,headD/2-.045,.035),'fabric2'],
  [rb(w-.07,.255,d-headD-.08,0,.30,headD/2-.04,.055),'bedSheet'],
  [rb(w+.05,headH-.04,.045,0,.04,-d/2+.0225,.012),'walnut']);
 // headboard: soft upright channels in a thin walnut frame
 const nc=double?Math.round(w/.2):5,cw=(w+.01)/nc;
 for(let i=0;i<nc;i++)out.push([rb(cw-.002,headH-.30,.10,-(w+.01)/2+cw*(i+.5),.24,-d/2+.08,.045),'fabric']);
 // duvet, turned back below the pillows, and the throw across the foot
 const z0=zb+(double?.94:.80),z1=d/2-.03;
 out.push([drapeGeo(hw,top,.24,z0,z1,{foot:.22,quilt:.010}),'bedLinen'],
  [drapeGeo(hw+.014,top,.20,z0-.03,z0+.27,{lift:.022,nv:12}),'bedSheet'],
  [drapeGeo(hw+.022,top,.27,z1-.60,z1-.16,{lift:.022,nv:22}),'bedThrow']);
 const put=(list,m)=>{for(const g of list)out.push([g,m])};
 if(double){
  const pw=Math.min(.68,w/2-.08),px=w/4-.02;
  for(const s of [-1,1]){
   put(cushionGeo(pw,.48,.19,s*px,top-.02,zb+.24,-.24,0,s*.02,s+2),'bedSheet');
   put(cushionGeo(pw*.94,.42,.18,s*px*1.01,top-.02,zb+.43,-.34,s*-.05,s*-.03,s+5),'bedLinen');
  }
  for(const s of [-1,1])put(cushionGeo(.44,.42,.17,s*px*.72,top-.01,zb+.67,-.36,s*-.10,s*.05,s+8),'velvet');
  put(cushionGeo(.54,.28,.17,0,top,zb+.86,-.36,.05,0,11),'velvetCopper');
 }else{
  put(cushionGeo(w*.74,.44,.19,0,top-.02,zb+.24,-.26,0,.02,3),'bedSheet');
  put(cushionGeo(.42,.36,.15,.04,top-.01,zb+.48,-.38,-.08,.04,6),'velvet');
 }
 return out;
}

function pleatedCurtainGeo(w,h,d,waves,x0,z0){
 const segs=waves*(premiumLite?6:12),pos=[],uv=[],idx=[];
 for(let i=0;i<=segs;i++){
  const t=i/segs,x=x0+t*w,z=z0+Math.cos(t*waves*Math.PI*2)*(d*.45);
  pos.push(x,0,z,x,h,z);
  uv.push(t,0,t,1);
  if(i<segs){const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3)}
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 g.setIndex(idx);g.computeVertexNormals();return g;
}

function plant(w,h,d,potShare=.34,isLarge=true){
 const ph=h*potShare*.62,out=[
  aoQuad(w*.92,d*.92,.003),
  [cyl(w*.28,w*.22,ph,0,0,0,22),'pot'],
  [cyl(w*.295,w*.295,.022,0,ph-.022,0,22),'pot'],
  [cyl(w*.26,w*.26,.012,0,ph-.014,0,16),'walnut']
 ];
 const stemH=(h-ph)*.76,rnd=mulberry(Math.round(w*1000+h*100));
 out.push([cyl(.011,.016,stemH,0,ph,0,8),'walnut']);
 if(isLarge){
  const b1=cyl(.008,.011,stemH*.55,0,0,0,6);b1.rotateZ(.24);b1.translate(-w*.06,ph+stemH*.32,w*.03);out.push([b1,'walnut']);
  const b2=cyl(.008,.011,stemH*.5,0,0,0,6);b2.rotateZ(-.22);b2.rotateX(.15);b2.translate(w*.06,ph+stemH*.36,-w*.04);out.push([b2,'walnut']);
 }
 const count=premiumLite?(isLarge?12:8):(isLarge?24:14);
 for(let i=0;i<count;i++){
  const a=rnd()*Math.PI*2,rad=(.08+rnd()*.28)*w,y=ph+(h-ph)*(.26+rnd()*.72),sw=w*(.11+rnd()*.09);
  const g=new THREE.IcosahedronGeometry(sw,0);
  g.scale(1.35,.42+rnd()*.25,1.0);
  g.rotateZ((rnd()-.5)*.7);g.rotateY(a);
  g.translate(Math.cos(a)*rad,y,Math.sin(a)*rad);
  out.push([g,'leaf']);
 }
 return out;
}

const W={
 sofa(w,h,d){
  // Low-profile architectural cream boucle sofa on dark walnut plinth with DOMRA green & copper-terracotta pillows
  const arm=Math.min(.18,w*.09), inner=w-2*arm, seatH=.40, backD=.20, cushionW=inner/3;
  const out=[
   aoQuad(w+.26,d+.24,.0115),
   [rb(w-.04,.11,d-.06,0,.03,0,.018),'walnut'],
   ...legs(w,d-.06,.04,.12,.018,'black'),
   [rb(w-.02,.23,d-.04,0,.14,0,.065),'fabric'],
   [rb(w,h-.20,backD,0,.20,-d/2+backD/2,.085),'fabric2'],
   [rb(arm,h*.66,d-.04,-w/2+arm/2,.22,.02,.065),'fabric2'],
   [rb(arm,h*.66,d-.04,w/2-arm/2,.22,.02,.065),'fabric2'],
  ];
  for(let i=0;i<3;i++){
   const x=-inner/2+cushionW*(i+.5);
   out.push([rb(cushionW-.02,.15,d-backD-.10,x,seatH-.02,backD*.34,.065),'fabric']);
   out.push([rb(cushionW-.028,h-seatH-.06,.16,x,seatH,-d/2+backD+.05,.07),'fabric']);
  }
  // Natural tilted throw pillows: deep DOMRA forest green + copper-terracotta nestled into corners
  out.push([pillowGeo(.42,.34,.13,-inner/2+.28,seatH+.06,-d/2+backD+.17,-.24,.28,-.07),'pillowGreen']);
  out.push([pillowGeo(.36,.30,.12,-inner/2+.55,seatH+.05,-d/2+backD+.22,-.26,.12,.06),'pillowCopper']);
  out.push([pillowGeo(.42,.34,.13,inner/2-.30,seatH+.06,-d/2+backD+.17,-.24,-.26,.07),'pillowGreen']);
  out.push([pillowGeo(.36,.30,.12,inner/2-.56,seatH+.05,-d/2+backD+.22,-.26,-.10,-.06),'pillowCopper']);
  return out;
 },
 armchair(w,h,d,it){
  // Sculptural cream boucle club chair on continuous dark walnut plinth with DOMRA accent pillow
  const seatH=.40, accentKey=it?.accent==='copper'?'pillowCopper':'pillowGreen';
  return [
   aoQuad(w+.20,d+.20,.0115),
   [rb(w-.04,.12,d-.04,0,.04,0,.02),'walnut'],
   ...legs(w,d,.05,.09,.018,'black'),
   [rb(w-.02,.24,d-.02,0,.16,0,.075),'fabric'],
   [rb(w-.04,h-.20,.18,0,.20,-d/2+.09,.08),'fabric2'],
   [rb(.13,h*.60,d*.76,-w/2+.065,.28,-.01,.06),'fabric2'],
   [rb(.13,h*.60,d*.76,w/2-.065,.28,-.01,.06),'fabric2'],
   [rb(w-.24,.14,d-.20,0,seatH-.02,.04,.065),'fabric'],
   [pillowGeo(w*.50,.28,.13,0,seatH+.09,-d/2+.22,-.22,0,0),accentKey],
  ];
 },
 coffee_table(w,h,d){
  // Dark walnut cantilevered coffee table with brushed copper plinth band & minimal styling
  const out=[
   aoQuad(w+.20,d+.18,.0115),
   [rb(w,.048,d,0,h-.048,0,.018),'walnut'],
   [rb(w-.04,.014,d-.04,0,h-.062,0,.005),'copper'],
   [rb(w*.56,h-.095,d*.52,0,.032,0,.016),'walnut'],
   [rb(w*.58,.032,d*.54,0,0,0,.008),'copper'],
   [rb(.25,.024,.18,-w*.16,h+.002,.02,.005),'walnut'],
   [rb(.24,.020,.17,-w*.16,h+.003,.02,.003),'linen'],
   [cyl(.055,.068,.085,w*.20,h+.002,-.05,16),'ceramic'],
  ];
  if(!premiumLite){
   out.push([cyl(.075,.08,.014,w*.20,h+.002,.12,16),'copper']);
  }
  return out;
 },
 side_table(w,h,d){
  // Round cream marble disc on warm brushed copper pedestal base
  return [
   aoQuad(w+.14,d+.14,.003),
   [cyl(w*.48,w*.48,.032,0,h-.032,0,28),'marble'],
   [cyl(w*.49,w*.49,.012,0,h-.044,0,28),'copper'],
   [cyl(.022,.022,h-.072,0,.03,0,16),'copper'],
   [cyl(w*.30,w*.32,.03,0,0,0,24),'copper'],
  ];
 },
 tv_unit(w,h,d,it){
  // Dark walnut architectural media console with copper trim, matte black soundbar & ceramic accents
  const out=[
   aoQuad(w+.22,d+.18,.003),
   [rb(w,h-.09,d,0,.09,0,.018),'walnut'],
   [rb(w-.02,.012,d-.02,0,.078,0,.004),'copper'],
   ...legs(w,d,.08,.12,.016,'black'),
   [rb(w*.44,.042,.08,0,h+.002,-.02,.006),'black'],
  ];
  for(let i=1;i<5;i++)out.push([rb(.007,h-.14,.008,-w/2+w*i/5,.11,d/2+.003,.002),'black']);
  for(let i=0;i<4;i++)out.push([rb(w/5-.08,.008,.010,-w/2+w*(i+.5)/5,h-.06,d/2+.007,.003),'copper']);
  if(!premiumLite&&it?.style!=='bare'){
   out.push([cyl(.042,.052,.11,w/2-.16,h+.002,.04,14),'ceramic']);
   out.push([rb(.22,.026,.15,-w/2+.22,h+.002,.02,.004),'linen']);
  }
  return out;
 },
 tv_wall(w,h,d){
  // Accent slatted dark-walnut TV panel with flanking veined slate strips & vertical warm LED channels (low-poly + bump)
  const slatW=w*.78, ledW=.016, gap=.008, stoneW=(w-slatW-2*(ledW+gap))/2;
  const slatZ=d*.15, stoneZ=-d*.05, ledX=slatW/2+ledW/2+gap*.5, stoneX=slatW/2+ledW+gap+stoneW/2;
  const glowL=new THREE.PlaneGeometry(.24,h-.04);glowL.translate(-ledX,h/2,d*.52);
  const glowR=new THREE.PlaneGeometry(.24,h-.04);glowR.translate(ledX,h/2,d*.52);
  return [
   [rb(slatW,h,d*.7,0,0,slatZ,.004),'walnutSlat'],
   [rb(.018,h,d*.74,-slatW/2-.004,0,slatZ,.003),'walnut'],
   [rb(.018,h,d*.74,slatW/2+.004,0,slatZ,.003),'walnut'],
   [rb(stoneW,h,d*.5,-stoneX,0,stoneZ,.003),'slateStone'],
   [rb(stoneW,h,d*.5,stoneX,0,stoneZ,.003),'slateStone'],
   [rb(ledW,h-.02,d*.35,-ledX,0.01,d*.18,.002),'tvLed'],
   [rb(ledW,h-.02,d*.35,ledX,0.01,d*.18,.002),'tvLed'],
   [glowL,'tvGlow'],
   [glowR,'tvGlow'],
  ];
 },
 curtain(w,h,d,it){
  // Floor-length tailored taupe drape (outer wall jamb) + translucent white sheer tulle (inner window side)
  const flip=!!it?.flip, drapeW=w*.56, tulleW=w*.52;
  const drapeX=flip?-w/2:w/2-drapeW;
  const tulleX=flip?-w/2+drapeW-.04:-w/2;
  return [
   [rb(w,.018,.025,0,h-.018,0,.003),'black'],
   [pleatedCurtainGeo(drapeW,h-.02,d*.62,4,drapeX,d*.12),'curtainDrape'],
   [pleatedCurtainGeo(tulleW,h-.02,d*.36,TULLE_FOLDS,tulleX,-d*.16),'curtainTulle'],
  ];
 },
 rug(w,h,d,it){
  return [
   aoQuad(w+.14,d+.14,.002),
   [rb(w,.006,d,0,0,0,.003),'rugEdge'],
   [rb(w-.09,.009,d-.09,0,0,0,.003),it?.style==='wool'?'rugWool':'rug'],
  ];
 },
 floor_lamp(w,h,d){
  return [
   aoQuad(w+.10,d+.10,.003),
   [cyl(w*.34,w*.36,.032,0,0,0,24),'copper'],
   [cyl(.014,.014,h-.30,0,.032,0,14),'copper'],
   [cyl(w*.44,w*.38,.30,0,h-.30,0,28),'shade'],
   [cyl(.018,.018,.02,0,h,0,12),'copper'],
  ];
 },
 table_lamp(w,h,d){
  return [
   [cyl(w*.22,w*.32,h*.38,0,0,0,22),'ceramic'],
   [cyl(.010,.010,h*.18,0,h*.37,0,12),'copper'],
   [cyl(w*.38,w*.47,h*.42,0,h*.58,0,26),'shade'],
   [cyl(.015,.015,.02,0,h,0,10),'copper'],
  ];
 },
 pendant(w,h,d){
  // Architectural brushed-copper Sputnik / radial branch chandelier with warm glowing glass globes
  const drop=.56, hubY=-drop, r=Math.min(w,d)*.48, gr=Math.max(.052,Math.min(.072,w*.12));
  const out=[
   [cyl(.055,.055,.018,0,-.018,0,18),'copper'],
   [cyl(.006,.006,drop,0,hubY,0,10),'copper'],
   [cyl(.026,.026,.042,0,hubY-.021,0,16),'copper'],
  ];
  const arms=6;
  for(let i=0;i<arms;i++){
   const a=i*Math.PI*2/arms+.28, len=r*(i%2?.96:.78), dy=i%2?-.045:.035;
   const gx=Math.cos(a)*len, gz=Math.sin(a)*len, gy=hubY+dy;
   const armLen=Math.hypot(len,dy);
   const rod=cyl(.0045,.0045,armLen,0,0,0,8);
   rod.rotateZ(-(Math.PI/2-Math.atan2(dy,len)));
   rod.rotateY(-a);
   rod.translate(0,hubY,0);
   out.push([rod,'copper']);
   const bulb=new THREE.SphereGeometry(gr,premiumLite?10:14,premiumLite?8:12);
   bulb.translate(gx,gy,gz);
   out.push([bulb,'shade']);
  }
  return out;
 },
 plant_large(w,h,d){return plant(w,h,d,.34,true)},
 plant_small(w,h,d){return plant(w,h,d,.38,false)},
 keepsakes(w,h,d){   // on the TV unit: a kalpak on a stand and books
  const out=[],x=-w/2+.13,felt=new THREE.LatheGeometry([[.098,.10],[.094,.15],[.078,.22],[.052,.285],[.022,.325],[0,.333]].map(([r,y])=>new THREE.Vector2(r,y)),premiumLite?16:28),
   brim=new THREE.LatheGeometry([[.098,.10],[.113,.103],[.121,.135],[.119,.158],[.108,.156],[.097,.13]].map(([r,y])=>new THREE.Vector2(r,y)),premiumLite?16:28);
  felt.translate(x,0,0);brim.translate(x,0,0);
  out.push(aoQuad(.3,.24,.002,x),[cyl(.06,.065,.014,x,0,0,24),'walnut'],[cyl(.008,.008,.1,x,.012,0,10),'copper'],[cyl(.05,.05,.01,x,.1,0,18),'walnut'],[felt,'linen'],[brim,'oakDark']);
  for(let i=0;i<4;i++){const a=i*Math.PI/2+.5;for(const [r0,y0,r1,y1] of [[.0975,.155,.0795,.22],[.0795,.22,.0535,.285],[.0535,.285,.0235,.325]]){   // seams of the four gores
   const b=new THREE.BoxGeometry(.005,Math.hypot(r1-r0,y1-y0)+.004,.004);b.rotateX(-Math.atan2(r0-r1,y1-y0));b.translate(0,(y0+y1)/2,(r0+r1)/2);b.rotateY(a);b.translate(x,0,0);out.push([b,'oakDark'])}}
  out.push([cyl(.005,.009,.045,x,.325,0,8),'oakDark']);
  let y=0;for(const [bw,bh,bd,mat,r] of [[.25,.032,.17,'pillowGreen',.05],[.23,.026,.16,'fabric2',-.06],[.21,.03,.15,'pillowCopper',.1]]){   // books lying flat
   for(const [q,k,z,mm] of [[bw,bh,bd,mat],[bw-.012,bh-.01,bd+.002,'paper']]){const b=rb(q,k,z,0,(bh-k)/2,mm==='paper'?.003:0,.003);b.rotateY(r);b.translate(x+.33,y,0);out.push([b,mm])}y+=bh}
  return out;
 },
 wall_art(w,h,d,it){
  if(it?.style==='shyrdak'){   // a felt carpet hanging on a walnut rod
   const cloth=new THREE.PlaneGeometry(w,h-.05);cloth.translate(0,(h-.05)/2,d*.1+.007);
   return [[rb(w,h-.05,.012,0,0,d*.1,.004),'oakDark'],[cloth,'artShyrdak'],
    [(b=>{b.rotateZ(Math.PI/2);b.translate(w/2+.06,h-.035,d*.1);return b})(cyl(.011,.011,w+.12,0,0,0,14)),'walnut'],
    ...[-1,1].map(s=>[rb(.03,.03,.03,s*(w/2+.065),h-.05,d*.1,.01),'copper']),...[-1,0,1].map(s=>[rb(.012,.05,.02,s*w*.42,h-.055,d*.1,.003),'copper'])];
  }
  // Gallery framed canvas artwork: slim dark-walnut frame, brushed-copper inner liner, linen passe-partout, DOMRA abstract art
  const fw=.026, matW=.055, zBack=-d/2+.006, zMat=d*.10, zArt=d*.22;
  const artW=w-2*(fw+matW), artH=h-2*(fw+matW);
  const canvas=new THREE.PlaneGeometry(artW,artH);canvas.translate(0,h/2,zArt);
  const sh=new THREE.PlaneGeometry(w+.14,h+.14);sh.translate(0,h/2-.018,zBack-.004);
  return [
   [sh,'shadowAO'],
   [rb(w,fw,d,0,h-fw,0,.004),'walnut'],                       // top frame
   [rb(w,fw,d,0,0,0,.004),'walnut'],                          // bottom frame
   [rb(fw,h-2*fw,d,-w/2+fw/2,fw,0,.004),'walnut'],            // left frame
   [rb(fw,h-2*fw,d,w/2-fw/2,fw,0,.004),'walnut'],             // right frame
   [rb(w-2*fw,.007,d*.65,0,h-fw-.007,zMat,.002),'copper'],    // copper top fillet
   [rb(w-2*fw,.007,d*.65,0,fw,zMat,.002),'copper'],           // copper bottom fillet
   [rb(.007,h-2*fw,d*.65,-w/2+fw+.0035,fw,zMat,.002),'copper'],
   [rb(.007,h-2*fw,d*.65,w/2-fw-.0035,fw,zMat,.002),'copper'],
   [rb(w-2*fw-.012,h-2*fw-.012,.010,0,fw+.006,zMat-.002,.002),'linen'],   // museum passe-partout
   [canvas,it?.style==='stem'?'artStem':'artCanvas'],
  ];
 },
 wall_sconce(w,h,d,it){
  const zWall=-d/2+.010;
  if(it?.style==='cylinder'){
   // Minimalist cylindrical bronze/copper corridor sconce with warm up/down emissive lenses & wall wash (0 PointLights)
   const zCyl=d*.14, r=Math.min(.034,w*.32), ch=h*.84, cy=(h-ch)/2;
   const glow=new THREE.PlaneGeometry(.78,1.45);glow.translate(0,h/2,zWall+.004);
   return [
    [glow,'sconceGlow'],
    [rb(.046,ch*.42,.014,0,h/2-ch*.21,zWall,.008),'copper'],
    [rb(.020,.022,zCyl-zWall,0,h/2-.011,(zWall+zCyl)/2,.004),'copper'],
    [cyl(r,r,ch,0,cy,zCyl,20),'copper'],
    [cyl(r*.88,r*.88,.010,0,cy+ch,zCyl,18),'shade'],          // glowing top lens
    [cyl(r*.88,r*.88,.010,0,cy-.010,zCyl,18),'shade'],        // glowing bottom lens
   ];
  }
  // Architectural brushed-copper vertical wall sconce with frosted alabaster tube & up/down evening wall glow (0 PointLights)
  const zTube=d*.16, tubeH=h*.68, tubeY=(h-tubeH)/2;
  const glow=new THREE.PlaneGeometry(.76,1.38);glow.translate(0,h/2,zWall+.004);
  return [
   [glow,'sconceGlow'],
   [rb(.068,h*.52,.016,0,h*.24,zWall,.012),'copper'],         // slim vertical wall backplate
   [rb(.022,.024,zTube-zWall,0,h*.50-.012,(zWall+zTube)/2,.005),'copper'],   // wall bracket arm
   [cyl(.026,.026,tubeH,0,tubeY,zTube,20),'shade'],          // frosted alabaster vertical light tube (shares shade material)
   [cyl(.029,.029,.028,0,tubeY+tubeH,zTube,20),'copper'],     // top copper cap
   [cyl(.029,.029,.028,0,tubeY-.028,zTube,20),'copper'],      // bottom copper cap
   [cyl(.009,.009,h*.12,0,tubeY+tubeH+.028,zTube,10),'copper'],
   [cyl(.009,.009,h*.12,0,tubeY-.028-h*.12,zTube,10),'copper'],
  ];
 },
 // `back` in the layout (mm): how far the wall is behind the panel; a solid base fills it, so no gap shows from the side.
 slat_panel(w,h,d,it){
  const back=(it?.back||0)/1000;
  // Accent vertical dark-walnut slat wall panel with optional vertical warm LED edge strips (0 PointLights)
  const out=[
   [rb(w-.036,h,d*.82,0,0,0,.003),'walnutSlat'],
   [rb(.018,h,d*.9,-w/2+.009,0,0,.003),'walnut'],
   [rb(.018,h,d*.9,w/2-.009,0,0,.003),'walnut'],
  ];
  if(back)out.push([rb(w,h,back+d*.1,0,0,-d*.45-back/2,.001),'walnut']);
  if(it?.led){
   const lx=w/2-.003, glowL=new THREE.PlaneGeometry(.22,h-.04), glowR=new THREE.PlaneGeometry(.22,h-.04);
   const gz=back?.003-d/2-back:d*.52;   // the glow lies on the wall
   glowL.translate(-lx,h/2,gz);glowR.translate(lx,h/2,gz);
   out.push(
    [rb(.012,h-.02,d*.36,-lx,.01,d*.18,.002),'tvLed'],
    [rb(.012,h-.02,d*.36,lx,.01,d*.18,.002),'tvLed'],
    [glowL,'tvGlow'],
    [glowR,'tvGlow'],
   );
  }
  return out;
 },
 accent_panel(w,h,d,it){
  // Flat architectural stone or walnut accent wall slab (kitchen backsplash, bathroom feature wall)
  const mat=it?.style==='walnut'?'walnut':it?.style==='calacatta'?'calacatta':'slateStone';
  const back=(it?.back||0)/1000;
  return [[rb(w,h,d+back,0,0,-back/2,.003),mat]];
 },
 spotlight(){   // recessed downlight, hangs from h0 = the ceiling height
  return [[cyl(.046,.046,.012,0,-.027,0,20),'copper'],[cyl(.034,.034,.004,0,-.029,0,18),'spotLens']];
 },
 wall_shelf(w,h,d){
  // Three walnut shelves on copper rails with a light under each: books, vases, a bowl
  const out=[],step=h/3,rnd=mulberry(Math.round(w*1000));
  for(const s of [-1,1])out.push([rb(.014,h,.014,s*(w/2-.12),0,-d/2+.008,.003),'copper']);
  for(let i=0;i<3;i++){const y=i*step;
   out.push([rb(w,.032,d,0,y,0,.006),'walnut'],[rb(w-.10,.006,.010,0,y-.007,-d/2+.045,.002),'tvLed']);
   let x=-w/2+.09+(i%2?w*.42:0);const n=i===2?4:6;
   for(let k=0;k<n;k++){const t=.018+rnd()*.022,bh=.17+rnd()*.07;out.push([rb(t,bh,.14,x+t/2,y+.032,-.01,.002),['paper','pillowGreen','oakDark','pillowCopper','fabric2'][Math.floor(rnd()*5)]]);x+=t+.002}
   const vx=i%2?-w*.28:w*.26;
   if(i===0)out.push([cyl(.085,.045,.07,vx,y+.032,0,22),'ceramic']);
   else if(i===1)out.push([cyl(.03,.055,.20,vx,y+.032,0,20),'ceramic'],[cyl(.045,.045,.09,vx+.15,y+.032,.01,20),'copper']);
   else out.push([cyl(.05,.035,.12,vx,y+.032,0,20),'pot'],...plant(.26,.34,.26,.36,false).slice(1).map(([g,m])=>[g.translate(vx,y+.05,0),m]));
  }
  return out;
 },
 table_decor(w,h,d){   // a bowl with fruit and a vase with branches
  const out=[[cyl(.15,.07,.07,-w*.2,0,0,28),'ceramic'],[cyl(.032,.055,h*.45,w*.26,0,0,20),'pot']],rnd=mulberry(77);
  for(const [x,z,m] of [[-.05,.02,'pillowCopper'],[.045,.035,'pillowCopper'],[0,-.05,'leaf'],[.06,-.03,'pillowCopper']]){const g=new THREE.SphereGeometry(.036,14,10);g.translate(-w*.2+x,.085,z);out.push([g,m])}
  for(let i=0;i<4;i++){const a=i*1.7+.4,t=.16+rnd()*.12,len=h*.58,b=cyl(.003,.004,len,0,0,0,6);b.rotateZ(t);b.rotateY(a);b.translate(w*.26,h*.42,0);out.push([b,'oakDark']);
   for(let k=0;k<5;k++){const q=.4+k*.15,l=new THREE.IcosahedronGeometry(.026,0);l.scale(1.5,.35,.9);l.rotateY(a+k);l.translate(w*.26-Math.sin(t)*Math.cos(a)*len*q,h*.42+Math.cos(t)*len*q,Math.sin(t)*Math.sin(a)*len*q);out.push([l,'leaf'])}}
  return out;
 },
 counter_decor(w,h,d){   // boards against the wall, jars
  const b=rb(.24,.34,.02,-w*.3,0,0,.008);b.rotateX(-.10);b.translate(0,0,-d*.28);const c=rb(.17,.25,.018,-w*.12,0,0,.008);c.rotateX(-.10);c.translate(0,0,-d*.16);
  return [[b,'walnut'],[c,'oak'],[cyl(.045,.045,.15,w*.16,0,-d*.1,20),'ceramic'],[cyl(.046,.046,.015,w*.16,.15,-d*.1,20),'copper'],[cyl(.04,.04,.11,w*.31,0,-d*.05,20),'ceramic'],[cyl(.041,.041,.014,w*.31,.11,-d*.05,20),'copper']];
 },
 kitchen_base(w,h,d){
  // Dark-walnut lower kitchen cabinet with veined dark-slate worktop & slim brushed-copper pull
  return [
   [rb(w,.09,d-.06,0,0,-.02,.004),'oakDark'],
   [rb(w-.006,h-.13,d-.02,0,.09,0,.008),'walnut'],
   [rb(w,.042,d+.012,0,h-.042,.004,.008),'slateStone'],
   [rb(w-.022,h-.165,.014,0,.11,d/2-.003,.005),'walnut'],
   [rb(Math.min(.28,w*.50),.010,.016,0,h-.12,d/2+.010,.004),'copper'],
  ];
 },
 kitchen_sink(w,h,d){
  // Dark-walnut sink base with slate worktop, recessed bronze-toned basin & brushed-copper gooseneck faucet
  return [
   [rb(w,.09,d-.06,0,0,-.02,.004),'oakDark'],
   [rb(w-.006,h-.13,d-.02,0,.09,0,.008),'walnut'],
   [rb(w,.042,d+.012,0,h-.042,.004,.008),'slateStone'],
   [rb(w-.022,h-.165,.014,0,.11,d/2-.003,.005),'walnut'],
   [rb(Math.min(.28,w*.50),.010,.016,0,h-.12,d/2+.010,.004),'copper'],
   ...[-1,1].flatMap(s=>[   // dark rim around the copper basin
    [rb(w*.62,.014,d*.03,0,h-.004,.01+s*d*.285,.004),'oakDark'],
    [rb(w*.03,.014,d*.60,s*w*.295,h-.004,.01,.004),'oakDark']]),
   [rb(w*.58,.006,d*.56,0,h-.002,.01,.002),'copper'],
   [cyl(.014,.017,.26,0,h,-d*.30,12),'copper'],
   [rb(.018,.018,.16,0,h+.24,-d*.22,.007),'copper'],
   [cyl(.010,.010,.035,0,h+.21,-d*.15,10),'copper'],
  ];
 },
 kitchen_hob(w,h,d){
  // Dark-walnut range base with dark glass induction cooktop, matte black built-in oven & brushed-copper handle
  const out=[
   [rb(w,.09,d-.06,0,0,-.02,.004),'oakDark'],
   [rb(w-.006,h-.13,d-.02,0,.09,0,.008),'walnut'],
   [rb(w,.042,d+.012,0,h-.042,.004,.008),'slateStone'],
   [rb(w-.06,.009,d-.10,0,h+.002,0,.004),'black'],
   [rb(w-.07,.54,.016,0,.22,d/2-.002,.008),'black'],
   [rb(w-.13,.38,.008,0,.28,d/2+.007,.006),'screen'],
   [rb(w-.18,.012,.020,0,.71,d/2+.016,.004),'copper'],
  ];
  for(const [dx,dz] of [[-.13,-.11],[.13,-.11],[-.13,.11],[.13,.11]]){
   out.push([cyl(.068,.068,.004,dx,h+.009,dz,16),'copper']);
  }
  return out;
 },
 kitchen_wall(w,h,d){
  // Warm cream matte upper kitchen cabinet with brushed-copper lower pull & warm under-cabinet LED strip
  const wash=new THREE.PlaneGeometry(.7,w);wash.rotateZ(Math.PI/2);wash.translate(0,0,-d/2+.034);   // light on the backsplash, in front of the shell wall of rebuilt floors (25 mm); its upper half is behind the cabinet
  return [
   [rb(w-.006,h,d-.01,0,0,0,.008),'cabinet'],
   [rb(w-.018,h-.014,.014,0,.007,d/2-.002,.005),'cabinet'],
   [rb(Math.min(.26,w*.48),.009,.014,0,.035,d/2+.009,.003),'copper'],
   [rb(w-.04,.010,.018,0,-.011,-d/2+.04,.002),'tvLed'],
   [wash,'tvGlow'],
  ];
 },
 kitchen_tall(w,h,d){
  // Full-height warm cream kitchen pantry/appliance column with long brushed-copper pulls & built-in oven niche
  return [
   [rb(w,.09,d-.06,0,0,-.02,.004),'oakDark'],
   [rb(w-.006,h-.09,d-.02,0,.09,0,.010),'cabinet'],
   [rb(w-.022,h-.12,.014,0,.10,d/2-.003,.005),'cabinet'],
   [rb(w-.07,.52,.018,0,.92,d/2+.002,.008),'black'],
   [rb(w-.13,.36,.008,0,.98,d/2+.012,.006),'screen'],
   [rb(w-.18,.011,.018,0,1.40,d/2+.018,.004),'copper'],
   [rb(.012,.42,.018,w/2-.055,.32,d/2+.014,.004),'copper'],
   [rb(.012,.42,.018,w/2-.055,1.62,d/2+.014,.004),'copper'],
  ];
 },
 dining_table(w,h,d){
  // Dark-walnut architectural dining table with thick slab top & sculptural double trestle legs
  return [
   aoQuad(w+.22,d+.20,.003),
   [rb(w,.046,d,0,h-.046,0,.014),'walnut'],
   [rb(w-.16,.055,d-.18,0,h-.10,0,.008),'oakDark'],
   [rb(.09,h-.06,d*.62,-w*.31,0,0,.012),'walnut'],
   [rb(.09,h-.06,d*.62,w*.31,0,0,.012),'walnut'],
   [rb(.095,.024,d*.63,-w*.31,0,0,.005),'copper'],
   [rb(.095,.024,d*.63,w*.31,0,0,.005),'copper'],
   [cyl(.058,.064,.09,0,h+.002,0,16),'ceramic'],
  ];
 },
 dining_chair(w,h,d){
  // Dark-walnut dining chair with two-tone backrest (cream boucle upper + deep DOMRA forest-green lower)
  const seatH=.46, backH=h-seatH;
  return [
   aoQuad(w+.08,d+.08,.003),
   [rb(w-.04,.062,d-.05,0,seatH-.03,.02,.024),'fabric'],
   [rb(w-.04,backH*.56,.065,0,seatH,-d/2+.055,.024),'pillowGreen'],
   [rb(w-.04,backH*.46,.062,0,seatH+backH*.54,-d/2+.055,.024),'fabric'],
   ...legs(w-.04,d-.04,seatH-.03,.05,.018,'walnut'),
  ];
 },
 bed_double:(w,h,d)=>bed(w,h,d,true),
 bed_single:(w,h,d)=>bed(w,h,d,false),
 nightstand(w,h,d){
  // Dark-walnut architectural bedside table with recessed plinth & brushed-copper drawer pulls
  return [
   aoQuad(w+.14,d+.14,.003),
   [rb(w-.04,.06,d-.04,0,0,0,.006),'oakDark'],
   [rb(w,h-.06,d,0,.06,0,.014),'walnut'],
   [rb(w-.03,.006,.008,0,h*.54,d/2+.002,.002),'black'],
   [rb(w*.34,.010,.014,0,h*.76,d/2+.009,.004),'copper'],
   [rb(w*.34,.010,.014,0,h*.32,d/2+.009,.004),'copper'],
  ];
 },
 desk(w,h,d){
  // Dark-walnut writing desk with slim drawer apron, tapered legs & brushed-copper ferrules
  const out=[
   aoQuad(w+.18,d+.18,.003),
   [rb(w,.036,d,0,h-.036,0,.010),'walnut'],
   [rb(w-.08,.075,d-.08,0,h-.11,0,.008),'walnut'],
   [rb(.16,.009,.014,-w*.22,h-.075,d/2-.032,.003),'copper'],
   [rb(.16,.009,.014,w*.22,h-.075,d/2-.032,.003),'copper'],
   ...legs(w-.04,d-.04,h-.04,.05,.018,'walnut'),
   ...legs(w-.04,d-.04,.06,.05,.019,'copper'),
  ];
  if(!premiumLite){
   out.push([rb(.28,.014,.20,-w*.08,h+.002,0,.003),'linen']);
   out.push([cyl(.026,.028,.085,w*.32,h+.002,-d*.18,12),'copper']);
  }
  return out;
 },
 desk_chair(w,h,d){
  // Curved warm-taupe upholstered desk chair on dark-walnut legs with copper ferrules
  const seatH=.46;
  return [
   aoQuad(w+.10,d+.10,.003),
   [rb(w-.04,.068,d-.05,0,seatH-.03,.02,.028),'fabric'],
   [rb(w-.03,h-seatH-.04,.075,0,seatH,-d/2+.055,.034),'fabric2'],
   [rb(.06,h-seatH-.16,d*.55,-w/2+.04,seatH+.02,-.06,.024),'fabric2'],
   [rb(.06,h-seatH-.16,d*.55,w/2-.04,seatH+.02,-.06,.024),'fabric2'],
   ...legs(w-.06,d-.06,seatH-.03,.05,.017,'walnut'),
   ...legs(w-.06,d-.06,.06,.05,.018,'copper'),
  ];
 },
 vanity(w,h,d){
  // Fluted dark-walnut bathroom vanity with veined dark-slate stone top & brushed-copper bar pull (sink/faucet come from GLB)
  return [
   aoQuad(w+.14,d+.14,.003),
   [rb(w-.01,h-.11,d-.02,0,.08,0,.010),'walnut'],
   [rb(w-.024,h-.13,.018,0,.09,d/2-.002,.004),'walnutSlat'],
   [rb(w+.01,.036,d+.014,0,h-.036,.004,.008),'slateStone'],
   [rb(w*.54,.012,.020,0,h*.62,d/2+.014,.004),'copper'],
  ];
 },
 toilet(w,h,d){
  // Close-coupled white toilet: skirted oval pan, soft-close lid, slim cistern with a copper flush plate (ГП.АР, docs/REPORT-plumbing.md)
  const T=.165,zb=-d/2+T,zf=d/2,W=w/2,out=[
   aoQuad(w+.16,d+.12,.003),
   [loft([[0,W*.66,-d/2+.02,zf-.13],[.05,W*.66,-d/2+.02,zf-.13],[.17,W*.68,-d/2+.02,zf-.115],[.27,W*.82,-d/2+.02,zf-.055],[.345,W*.96,-d/2+.02,zf-.012],[.385,W*.975,-d/2+.02,zf-.006]]),'ceramic'],
   [loft([[.389,W*.97,zb+.02,zf-.004],[.395,W,zb+.015,zf],[.425,W,zb+.015,zf],[.437,W*.965,zb+.025,zf-.012],[.441,W*.86,zb+.05,zf-.05]],true),'ceramic'],
   [rb(w*.98,h-.385-.03,T,0,.385,-d/2+T/2,.022),'ceramic'],
   [rb(w,.032,T+.012,0,h-.032,-d/2+T/2+.004,.010),'ceramic'],
   [cyl(.026,.026,.008,0,h,-d/2+T/2,20),'copper'],
  ];
  return out;
 },
 shower(w,h,d,it){
  // Low slate-grey-edged white tray, clear glass on the open sides, copper column with a rain head on the back wall
  const g=it.glass||'',sideL=g.includes('L'),sideR=g.includes('R'),H=h-.05;
  const out=[
   [rb(w,.05,d,0,0,0,.010),'ceramic'],
   [rb(w-.10,.004,d-.10,0,.049,0,.001),'linen'],
   [cyl(.045,.045,.004,0,.053,-d*.25,20),'copper'],
   // column, rain head, hand shower, mixer
   [cyl(.011,.011,1.16,0,.95,-d/2+.06,10),'copper'],
   [rb(.022,.022,.34,0,2.09,-d/2+.22,.006),'copper'],
   [cyl(.12,.12,.012,0,2.068,-d/2+.38,28),'copper'],
   [rb(.24,.045,.045,0,.98,-d/2+.045,.012),'copper'],
   [cyl(.022,.016,.10,.075,1.36,-d/2+.075,12),'copper'],
   [cyl(.005,.005,.42,.075,.98,-d/2+.065,6),'copper'],
  ];
  const pane=(len,x,z,turn)=>{   // clear glass in a slim copper frame
   const q=turn?.014:len,r=turn?len:.014;
   out.push([rb(turn?.008:len,H,turn?len:.008,x,.05,z,.001),'glass'],[rb(q,.014,r,x,.05,z,.002),'copper'],[rb(q,.014,r,x,.036+H,z,.002),'copper']);
   for(const s of [-1,1])out.push([rb(.014,H,.014,x+(turn?0:s*(len/2-.007)),.05,z+(turn?s*(len/2-.007):0),.002),'copper']);
  };
  if(sideL)pane(d-.01,-w/2+.012,0,true);
  if(sideR)pane(d-.01,w/2-.012,0,true);
  if(g.includes('F'))pane(w*.55,-w/2+w*.275,d/2-.012,false);   // a fixed screen, the rest is the way in
  if(g.includes('D')){pane(w-.01,0,d/2-.012,false);out.push([rb(.014,.30,.030,w*.34,.98,d/2+.008,.005),'copper'])}   // a glass door with a handle
  return out;
 },
 washer(w,h,d){
  // White front-loading washing machine with a dark round door (stands over the model's plain box, plumbing.py)
  const z=d/2,disc=(r,t,y,k)=>{const g=new THREE.CylinderGeometry(r,r,t,premiumLite?18:36);g.rotateX(Math.PI/2);g.translate(0,y,z+t/2);return [g,k]};
  return [
   aoQuad(w+.12,d+.12,.003),
   [rb(w,h,d,0,0,0,.012),'ceramic'],
   [rb(w-.03,.004,.003,0,h-.135,z,.001),'black'],
   [rb(w*.30,.055,.004,w*.10,h-.098,z,.002),'screen'],
   [rb(.13,.07,.004,-w/2+.095,h-.105,z,.002),'linen'],
   [cyl(.024,.024,.001,0,0,0,8).rotateX(Math.PI/2).translate(w/2-.07,h-.07,z+.012),'mirror'],
   disc(.19,.018,.44,'mirror'),disc(.165,.026,.44,'ceramic'),disc(.135,.034,.44,'screen'),
   [rb(.018,.075,.02,.168,.4025,z+.018,.005),'mirror'],
   [rb(w-.02,.05,.003,0,.02,z,.001),'linen'],
  ];
 },
 tub_core(w,h,d){   // closes the holes of the model's own tub: a floor 3 mm under its bowl and four sides 3 mm outside
  const T=.006,H=h-.002;
  return [[rb(w-.01,.155,d-.01,0,0,0,.002),'ceramic'],
   ...[-1,1].flatMap(s=>[[rb(T,H,d+.006,s*(w/2+T/2),0,0,.001),'ceramic'],[rb(w+.006,H,T,0,0,s*(d/2+T/2),.001),'ceramic']])];
 },
 tub(w,h,d){
  // Built-in bath tub like the model's own: straight apron, oval bowl, copper filler at the head (w — its length along the wall)
  const bw=w/2-.075,bd=d/2-.07,n=premiumLite?20:40,P=.02;
  const s=new THREE.Shape();s.moveTo(-w/2,-d/2);s.lineTo(w/2,-d/2);s.lineTo(w/2,d/2);s.lineTo(-w/2,d/2);s.closePath();
  const ring=(a,b)=>Array.from({length:n},(_,i)=>{const t=i/n*Math.PI*2,c=Math.cos(t),q=Math.sin(t);return [a*Math.sign(c)*Math.abs(c)**.55,b*Math.sign(q)*Math.abs(q)**.55]});
  s.holes.push(new THREE.Path(ring(bw,bd).map(([x,y])=>new THREE.Vector2(x,y))));
  const top=new THREE.ShapeGeometry(s);top.rotateX(-Math.PI/2);top.translate(0,h,0);
  const lv=[[h,1,1],[h-.03,.985,.97],[h-.25,.93,.88],[h-.39,.86,.76],[h-.42,.76,.6],[h-.425,0,0]],pos=[],uv=[],ix=[];
  for(const [y,a,b] of lv)for(const [x,z] of ring(bw*a,bd*b)){pos.push(x,y,z);uv.push(x,z)}
  for(let r=0;r<lv.length-1;r++)for(let i=0;i<n;i++){const a=r*n+i,b=r*n+(i+1)%n;ix.push(a,a+n,b,b,a+n,b+n)}
  const bowl=new THREE.BufferGeometry();bowl.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));bowl.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));bowl.setIndex(ix);bowl.computeVertexNormals();
  return [
   aoQuad(w+.12,d+.12,.003),[top,'ceramic'],[bowl,'ceramic'],
   [rb(w,h-.001,.02,0,0,d/2-.01,.004),'ceramic'],[rb(.02,h-.001,d,-w/2+.01,0,0,.004),'ceramic'],[rb(.02,h-.001,d,w/2-.01,0,0,.004),'ceramic'],
   [rb(.20,.04,.04,0,h+.16,-d/2+.03,.010),'copper'],[rb(.035,.02,.17,0,h+.165,-d/2+.11,.006),'copper'],[cyl(.03,.03,.004,0,h-.424,0,16),'copper'],
  ];
 },
 towel_rail(w,h,d){
  // Brushed-copper heated ladder towel rail with folded DOMRA forest-green & cream linen bath towels
  const out=[
   [cyl(.012,.012,h,-w/2+.02,0,d/2-.02,10),'copper'],
   [cyl(.012,.012,h,w/2-.02,0,d/2-.02,10),'copper'],
  ];
  for(let i=0;i<6;i++){
   const y=.08+i*(h-.16)/5;
   const bar=cyl(.008,.008,w-.04,0,0,0,8);bar.rotateZ(Math.PI/2);bar.translate((w-.04)/2,y,d/2-.02);
   out.push([bar,'copper']);
  }
  // Draped DOMRA forest-green + crisp cream linen bath towels
  out.push(
   [rb(w*.74,.34,.044,0,h*.14,d/2+.008,.018),'pillowGreen'],
   [rb(w*.66,.20,.052,0,h*.36,d/2+.012,.018),'linen'],
  );
  return out;
 },
 wardrobe(w,h,d){
  // Built-in dark-walnut wardrobe with full-height doors, subtle vertical shadow reveals & long brushed-copper pulls
  const out=[
   aoQuad(w+.14,d+.14,.003),
   [rb(w-.012,h-.065,d-.02,0,.065,0,.010),'walnut'],
   [rb(w,.065,d-.05,0,0,-.02,.004),'oakDark'],
  ];
  const count=w>.9?2:1, pw=(w-.036)/count;
  for(let i=0;i<count;i++){
   const x=-w/2+.018+pw*(i+.5);
   out.push([rb(pw-.009,h-.11,.020,x,.075,d/2-.008,.006),'walnut']);
   out.push([rb(.012,.52,.022,x+(i%2?-.32:.32)*pw,.96,d/2+.014,.005),'copper']);
  }
  return out;
 },
 console(w,h,d){
  // Dark-walnut architectural hall console with veined dark-slate stone top & copper accents
  return [
   aoQuad(w+.16,d+.14,.003),
   [rb(w,.042,d,0,h-.042,0,.010),'slateStone'],
   [rb(w-.02,.15,d-.03,0,h-.192,0,.010),'walnut'],
   [rb(.055,h-.042,d-.03,-w/2+.038,0,0,.010),'walnut'],
   [rb(.055,h-.042,d-.03,w/2-.038,0,0,.010),'walnut'],
   [rb(.16,.011,.014,0,h-.12,d/2-.006,.004),'copper'],
   // Larger consoles carry a lamp, a plant or a TV from the layout.
   ...(w<1?[[rb(.22,.016,.15,w*.22,h+.002,0,.004),'slateStone'],[cyl(.038,.044,.065,w*.20,h+.018,-.02,14),'ceramic']]:[]),
  ];
 },
 bench(w,h,d){
  // Entryway bench: cream boucle seat on dark-walnut frame with copper ferrules
  return [
   aoQuad(w+.16,d+.16,.003),
   [rb(w,.14,d,0,h-.14,0,.055),'fabric'],
   [rb(w-.05,.055,d-.05,0,h-.20,0,.012),'walnut'],
   ...legs(w,d,h-.20,.07,.018,'walnut'),
  ];
 },
 mirror(w,h,d){
  // Backlit brushed-copper framed hall mirror
  return [
   [rb(w,h,d,0,0,0,.012),'copper'],
   [rb(w-.032,h-.032,.006,0,.016,d/2+.002,.003),'mirror'],
   [rb(w-.01,h-.01,.004,0,0,-d/2+.002,.005),'shade'],
  ];
 },
};

kits.walnut={materials,builders:{...kits.premium.builders,...withLite(W)},models:kits.premium.models};
