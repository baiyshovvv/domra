// True normals for the outside of the building. The export averaged them over whole panes, columns and panels (94 % of the glass
// and 71–84 % of the stone and copper were off by more than 15°), so flat glass mirrored the sky like a bent foil and columns
// had smears. Worked out again at load: faces that meet at less than `angle` stay smooth, sharper edges become sharp.
import * as THREE from 'three';

/** Replaces the normals of an indexed geometry; vertices on sharp edges are doubled with all their attributes. */
export function creaseNormals(g,angle=30){
 const pos=g.attributes.position,index=g.index;if(!index)return;
 const p=pos.array,ix=index.array,n=pos.count,faces=ix.length/3,limit=Math.cos(angle*Math.PI/180);
 // Same places get the same number (0.1 mm).
 let size=1;while(size<n*2)size*=2;
 const slot=new Int32Array(size).fill(-1),place=new Int32Array(n),K=v=>Math.round(v*10);
 for(let i=0;i<n;i++){
  const x=K(p[i*3]),y=K(p[i*3+1]),z=K(p[i*3+2]);
  let h=(Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791))&(size-1);
  for(;;h=(h+1)&(size-1)){const j=slot[h];
   if(j<0){slot[h]=i;place[i]=i;break}
   if(K(p[j*3])===x&&K(p[j*3+1])===y&&K(p[j*3+2])===z){place[i]=j;break}}
 }
 // Face normals with the length of the area, and the faces around every place.
 const fn=new Float32Array(faces*3),fl=new Float32Array(faces),start=new Int32Array(n+1);
 for(let f=0;f<faces;f++){
  const a=ix[f*3]*3,b=ix[f*3+1]*3,c=ix[f*3+2]*3;
  const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],wx=p[c]-p[a],wy=p[c+1]-p[a+1],wz=p[c+2]-p[a+2];
  const x=fn[f*3]=uy*wz-uz*wy,y=fn[f*3+1]=uz*wx-ux*wz,z=fn[f*3+2]=ux*wy-uy*wx;fl[f]=Math.hypot(x,y,z);
  for(let k=0;k<3;k++)start[place[ix[f*3+k]]+1]++;
 }
 for(let i=0;i<n;i++)start[i+1]+=start[i];
 const around=new Int32Array(ix.length),fill=start.slice(0,n);
 for(let i=0;i<ix.length;i++)around[fill[place[ix[i]]]++]=i/3|0;
 // A corner takes the faces turned less than `angle` away from its own; corners of one vertex that agree share it.
 const normals=[],from=[],first=new Int32Array(n).fill(-1),next=[],out=new Uint32Array(ix.length);
 for(let i=0;i<ix.length;i++){
  const f=i/3|0,v=ix[i],q=place[v],L=fl[f]||1,fx=fn[f*3]/L,fy=fn[f*3+1]/L,fz=fn[f*3+2]/L;let x=0,y=0,z=0;
  for(let k=start[q];k<start[q+1];k++){const o=around[k];if(fn[o*3]*fx+fn[o*3+1]*fy+fn[o*3+2]*fz>limit*fl[o]){x+=fn[o*3];y+=fn[o*3+1];z+=fn[o*3+2]}}
  const l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l;
  let j=first[v];while(j>=0&&normals[j*3]*x+normals[j*3+1]*y+normals[j*3+2]*z<.9995)j=next[j];
  if(j<0){j=from.length;from.push(v);normals.push(x,y,z);next.push(first[v]);first[v]=j}
  out[i]=j;
 }
 for(const name in g.attributes){
  if(name==='normal')continue;
  const a=g.attributes[name],s=a.itemSize,src=a.array,dst=new src.constructor(from.length*s);
  for(let i=0;i<from.length;i++)for(let k=0;k<s;k++)dst[i*s+k]=src[from[i]*s+k];
  g.setAttribute(name,new THREE.BufferAttribute(dst,s,a.normalized));
 }
 g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(normals),3));
 g.setIndex(new THREE.BufferAttribute(out,1));
}
