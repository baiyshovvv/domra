// Visits and flats looked at (owner, 2027-01-01): GoatCounter, without cookies and personal data. CODE is the name chosen at
// goatcounter.com (the address is CODE.goatcounter.com); while it is empty nothing is sent. Own visits: open the site once with ?nostats.
(()=>{
const CODE='';
try{if(/[?&]nostats/.test(location.search))localStorage.setItem('domra.nostats','1');if(localStorage.getItem('domra.nostats'))return}catch{}
const test=window.domraStats;   // a list put here by a check receives the addresses instead of the network
if(!test&&(!CODE||navigator.webdriver||/^(localhost|127\.|\[::1\])/.test(location.hostname)))return;
function send(p,event,t=''){
 const q=new URLSearchParams({p,t,s:screen.width,rnd:Math.random().toString(36).slice(2)});if(event)q.set('e','true');else q.set('r',document.referrer);
 const url=`https://${CODE}.goatcounter.com/count?${q}`;test?test.push(url):fetch(url,{mode:'no-cors',keepalive:true}).catch(()=>{});
}
send(location.pathname.replace(/index\.html$/,''),false,document.title);
const lang=document.documentElement.lang;if(lang!=='ru')send('lang-'+lang,true);
// js/main.js and js/sales.js tell what was opened: «3d-A-07-1», «flat-A-07-1», «pdf-…», «request-…»; the same thing counts once a visit.
const seen=new Set(),once=n=>{if(!seen.has(n)){seen.add(n);send(n,true)}};
addEventListener('domra-stat',e=>once(e.detail));
const BUTTONS={'film-start':'film','build-start':'construction','walk-tour':'walk-tour'};
addEventListener('click',e=>{const b=e.target.closest?.('button,a');if(!b)return;if(BUTTONS[b.id])once(BUTTONS[b.id]);else if(b.dataset.stroll)once('on-foot-'+b.dataset.stroll);else if(b.dataset.count)once(b.dataset.count)},true);
})();
