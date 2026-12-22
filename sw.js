// Hors connexion : l'appli et les fiches déjà ouvertes restent lisibles. Une fiche ne change jamais sous le même nom.
const C='sapere-1';
self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil(clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith((async()=>{const c=await caches.open(C),fixe=u.pathname.includes('/fiches/')||u.pathname.includes('/lib/'),a=fixe&&await c.match(e.request);if(a)return a;
  try{const r=await fetch(e.request);if(r.ok&&r.status===200)c.put(e.request,r.clone());return r}catch(x){const v=await c.match(e.request,{ignoreSearch:true});if(v)return v;throw x}})())});
