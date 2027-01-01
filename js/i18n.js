// Kyrgyz and English (owner, 2027-01-01). Loaded only when one of them is chosen (the snippet at the top of index.html and
// builders.html), so the Russian page is untouched. The page writes Russian as before; this file watches it and replaces every text by
// data/i18n/<lang>.json. In the keys a number is «#»: «Башня А, 7 этаж» → «Башня А, # этаж»; «#2» in a translation is the second number.
// A phrase that is not in the file is tried in pieces (by « · », «. », «: », «, »), then stays Russian: see domraMissing() in the console.
(()=>{
const lang=document.documentElement.lang,ready=fetch(`data/i18n/${lang}.json`).then(r=>r.json());
const RU=/[А-Яа-яЁё]/,NUM=/\d+(?:[\u00a0\u202f ]\d{3}(?!\d))*(?:[.,]\d+)?/g,SEPS=[' · ',' / ','. ','; ',': ',' — ',', ',' ('],ATTRS=['aria-label','title','alt','placeholder'],missing=new Set();let D={};
const number=v=>lang==='en'?v.replace(/,(\d{1,2})$/,'.$1').replace(/[\u00a0\u202f ](?=\d{3})/g,','):v;
const plain=s=>lang==='en'?s.replace(NUM,number):s;
function look(s){
 if(!RU.test(s))return plain(s);
 const n=[],key=s.replace(NUM,x=>{n.push(x);return '#'});let v=D[key],i=0;
 if(v!=null)return v.replace(/#(\d)?/g,(_,k)=>number(n[k?k-1:i++]??''));
 if(/[.:]$/.test(s)){v=look(s.slice(0,-1));if(v!=null)return v+s.at(-1)}
 for(const sep of SEPS){const p=s.split(sep);if(p.length<2)continue;const t=p.map(look);if(t.every(x=>x!=null))return t.join(sep)}
 return null;
}
function tr(s){
 if(!s)return s;
 if(!RU.test(s))return plain(s);
 const [,a,core,b]=s.match(/^(\s*)([\s\S]*?)(\s*)$/),k=core.replace(/[ \t\n\u00a0]+/g,' '),v=look(k);
 if(v==null){missing.add(k.replace(NUM,'#'));return s}
 return a+v+b;
}
const texts=new WeakMap(),attrs=new WeakMap();   // what was written here: not to be translated again
function text(n){const v=n.data;if(texts.get(n)===v||/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode?.nodeName))return;const t=tr(v);texts.set(n,t);if(t!==v)n.data=t}
function attr(e,a){const v=e.getAttribute(a);if(!v)return;let own=attrs.get(e);if(!own)attrs.set(e,own={});if(own[a]===v)return;const t=tr(v);own[a]=t;if(t!==v)e.setAttribute(a,t)}
function walk(n){
 if(n.nodeType===3)return text(n);if(n.nodeType!==1)return;
 for(const a of ATTRS)if(n.hasAttribute(a))attr(n,a);for(const c of [...n.childNodes])walk(c);
}
window.domraMissing=()=>[...missing];
window.domraText=ready.then(d=>{
 D=d;window.domraT=tr;walk(document.documentElement);
 new MutationObserver(l=>{for(const m of l)if(m.type==='childList')m.addedNodes.forEach(walk);else if(m.type==='attributes')attr(m.target,m.attributeName);else text(m.target)})
  .observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTRS});
}).catch(e=>console.warn('i18n',e));
})();
