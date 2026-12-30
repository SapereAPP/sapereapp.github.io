// Hors connexion : l'appli et les fiches déjà ouvertes restent lisibles. Une fiche ne change jamais sous le même nom.
const C='sapere-1',ATTENTE=4e3;
/* Réseau trop lent pour la page : pendant trente secondes, tout vient du téléphone, pour ne pas mélanger deux versions. */
let garde=0;
self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith((async()=>{const c=await caches.open(C),fixe=u.pathname.includes('/fiches/')||u.pathname.includes('/lib/'),page=e.request.mode==='navigate',a=(fixe||!page&&Date.now()<garde)&&await c.match(e.request,{ignoreSearch:!fixe});if(a)return a;
  /* Serveur en panne : la copie gardée vaut mieux que sa page d'erreur. */
  const panne=r=>r.status>=500||r.status===429,secours=()=>c.match(e.request,{ignoreSearch:true});
  let tard=false;const net=(async()=>{const r=await(fixe?fetch(e.request):fetch(page?u.href:e.request,{cache:'no-cache'}));if(r.ok&&r.status===200&&!tard){const x=r.clone();e.waitUntil(c.put(e.request,x).catch(()=>{}))}return r})();
  try{const v=page&&await c.match(e.request,{ignoreSearch:true});if(!v){const r=await net;return panne(r)&&await secours()||r}
   const r=await Promise.race([net,new Promise(ok=>setTimeout(ok,ATTENTE))]);if(r){if(!panne(r))return r;garde=Date.now()+3e4;return v}tard=true;garde=Date.now()+3e4;net.catch(()=>{});return v}
  catch(x){const v=await c.match(e.request,{ignoreSearch:true});if(v)return v;throw x}})())});
