// Version du site, pour téléphone : le livre partagé vient de livre.json, les fiches personnelles, favoris et notes restent dans ce navigateur.
window.SAPERE_LIB='lib/';window.SAPERE='web';
let base=null;/* Connexion à la base du navigateur. Un iPhone peut la couper en arrière-plan : elle est alors rouverte, et l'opération refaite une fois. */
{const NOM=s=>/^[\w-]+\.(pdf|jpg)$/.test(s)?s:null,ouvre=()=>base??=new Promise((ok,ko)=>{const r=indexedDB.open('sapere',1);r.onupgradeneeded=()=>{for(const n of['fiches','perso','blobs'])r.result.createObjectStore(n)};r.onsuccess=()=>{const d=r.result;d.onclose=()=>base=null;d.onversionchange=()=>{d.close();base=null};ok(d)};r.onerror=()=>{base=null;ko(Error('Ce navigateur ne peut rien enregistrer (navigation privée ?)'))}});
 const tx1=async(n,f,m)=>{const d=await ouvre();return new Promise((ok,ko)=>{const t=d.transaction(n,m),r=f(t.objectStore(n));t.oncomplete=()=>ok(r?.result);t.onabort=t.onerror=e=>ko(Object.assign(Error('enregistrement impossible, mémoire du téléphone pleine ?'),{nom:(t.error||e.target?.error)?.name}))})};
 const tx=async(n,f,m='readwrite')=>{try{return await tx1(n,f,m)}catch(e){if(!['InvalidStateError','UnknownError','TransactionInactiveError'].includes(e.nom||e.name))throw e;base=null;try{return await tx1(n,f,m)}catch(x){throw x.nom||!/transaction/i.test(x.message)?x:Error('la mémoire du téléphone ne répond pas. Fermez Sapere, puis rouvrez-la.')}}};
 const tous=async n=>{const o={};await tx(n,s=>{const c=s.openCursor();c.onsuccess=()=>{const x=c.result;if(x){o[x.key]=x.value;x.continue()}}},'readonly');return o};
 let L={},suivre=[];const adr={};window.SAPERE_BLOB=id=>adr[id]||'fiches/'+encodeURIComponent(id);
 const garde=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
 /* lus : dernière lecture réussie, gardée si la base ne répond pas. rangD : une lecture dépassée par une plus récente est oubliée. */
 let lus={mes:{},perso:{}},rangD=0;async function diffuse(){const n=++rangD;let{mes,perso}=lus;try{const b=await tous('blobs');for(const k in b)if(k!=='avant'&&k!=='corbeille')adr[k]??=URL.createObjectURL(b[k]);const m=await tous('fiches'),p=await tous('perso');if(n<rangD)return;lus={mes,perso}={mes:m,perso:p}}catch{}if(n<rangD)return;
  const t={};for(const k in L)t[k]={...L[k],...perso[k]};Object.assign(t,mes);suivre.forEach(f=>f({docs:Object.entries(t).map(([id,x])=>({id,data:()=>x}))}))}
 const infos={role:'lecteur',web:1};
 async function sync(){const r=await fetch('livre.json',{cache:'no-cache'});if(!r.ok)throw Error('Le livre ne répond pas pour le moment.');const j=await r.json(),o={};for(const[k,f]of Object.entries(j.fiches||{}))if(NOM(f.pdf))o[k]={...f,partage:1};
  const vues=garde('vues',null),n=vues?Object.keys(o).filter(k=>!vues.includes(k)).map(k=>o[k].titre):[];L=o;infos.source=String(j.auteur||'');infos.windows=!!j.windows;infos.nombre=Object.keys(o).length;infos.maj=+j.maj||0;try{localStorage.setItem('vues',JSON.stringify(Object.keys(o)))}catch{}
  await diffuse();if(n.length)dispatchEvent(new CustomEvent('nouvelles',{detail:n}));hors();return infos}
 /* Deux changements rapprochés sur une même fiche (favori puis note) passent l'un après l'autre : sinon le second efface le premier. */
  /* E6. Le livre entier est gardé dans le téléphone : l'appli d'abord, puis les images et les PDF manquants, trois à la fois. Un fichier de fiches/ ne change jamais sous le même nom. Une fiche retirée du livre est effacée. */
 const CACHE='sapere-1',APPLI=['./','index.html','app.js','local.js','coffre.js','data.js','pictos.js','figtree.woff2','livre.json','manifest.webmanifest','logo2-192.png','lib/pdf.js/3.11.174/pdf.min.js','lib/pdf.js/3.11.174/pdf.worker.min.js','lib/pdf-lib/1.17.1/pdf-lib.min.js'];
 let enHors=false;const ditH=o=>{infos.hors={...infos.hors,...o};dispatchEvent(new CustomEvent('hors',{detail:infos.hors}))};
 async function hors(force){if(enHors||!window.caches)return;enHors=true;try{const c=await caches.open(CACHE),F=Object.values(L),ici=()=>c.keys().then(l=>new Set(l.map(r=>new URL(r.url).pathname))),ch=n=>new URL('fiches/'+n,location).pathname,la=await ici(),bon=f=>[f.pdf,f.vignette].every(n=>!NOM(n)||la.has(ch(n))),compte=()=>F.filter(bon).length;
  ditH({n:compte(),total:F.length,erreur:null,attente:false,cours:false});
  for(const u of APPLI)if(!la.has(new URL(u,location).pathname)){const r=await fetch(u);if(r.ok)await c.put(u,r)}
  const manque=[...F.map(f=>f.vignette),...F.map(f=>f.pdf)].filter(n=>NOM(n)&&!la.has(ch(n)));
  if(manque.length){if(navigator.connection?.saveData&&!force)return ditH({attente:true});ditH({cours:true});
   const suis=async()=>{for(let n;n=manque.shift();){const r=await fetch('fiches/'+n);if(r.status===404)continue;if(!r.ok)throw Error('le livre ne répond pas.');await c.put('fiches/'+n,r);la.add(ch(n));ditH({n:compte()})}};await Promise.all([suis(),suis(),suis()]);navigator.storage?.persist?.().catch?.(()=>{})}
  if(F.length){const gardes=new Set(F.flatMap(f=>[f.pdf,f.vignette]).filter(NOM).map(ch));for(const k of await c.keys()){const p=new URL(k.url).pathname;if(p.includes('/fiches/')&&!gardes.has(p))await c.delete(k)}}
  }catch(e){ditH({erreur:e.name==='QuotaExceededError'?'il n\'y a plus de place sur ce téléphone.':navigator.onLine===false||e instanceof TypeError?'pas de connexion.':e.message})}finally{enHors=false;ditH({cours:false})}}
 window.SAPERE_HORS=hors;addEventListener('online',()=>hors());
let tour=Promise.resolve();const db={lot:L=>tour=tour.catch(()=>{}).then(async()=>{await tx('fiches',s=>{for(const[id,o]of L){const r=s.get(id);r.onsuccess=()=>{if(r.result)s.put({...r.result,...o},id);else s.transaction.abort()}}});await diffuse()}),collection:()=>({onSnapshot(f,ko){suivre.push(f);sync().catch(e=>{diffuse();dispatchEvent(new CustomEvent('partage-erreur',{detail:e.message}))})}}),doc:p=>{const id=p.split('/')[1];return{
  set:x=>tx('fiches',s=>s.put(x,id)).then(diffuse),
  update:x=>tour=tour.catch(()=>{}).then(async()=>{const a=(await tous('fiches'))[id];if(a)await tx('fiches',s=>s.put({...a,...x},id));else{const v=(await tous('perso'))[id]||{};for(const k of['fav','note','ordre'])if(k in x)v[k]=x[k];await tx('perso',s=>s.put(v,id))}await diffuse()}),
  delete:()=>tx('fiches',s=>s.delete(id)).then(diffuse)}}};
 const assets={upload:async b=>{navigator.storage?.persist?.();const id=crypto.randomUUID()+(b.type==='application/pdf'?'.pdf':'.jpg');await tx('blobs',s=>s.put(b,id));adr[id]=URL.createObjectURL(b);return{id}},delete:id=>tx('blobs',s=>s.delete(id))};
 const downloads={save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e5)}};
 /* Sauvegarde sur téléphone : favoris, notes et fiches personnelles. Le livre mis de côté reste dans ce navigateur, sous la clé avant. */
 let ouvert=null;const lisB=async n=>{const b=(await tx('blobs',s=>s.get(n),'readonly'));return b?new Uint8Array(await b.arrayBuffer()):null};
 const emballe=async()=>COFFRE.fait({fiches:await tous('fiches'),perso:await tous('perso'),recu:true,version:'site'},lisB),avant=()=>tx('blobs',s=>s.get('avant'),'readonly');
 async function remets(s){const r=await emballe();await tx('blobs',x=>x.put(new Blob([r.octets],{type:'application/zip'}),'avant'));localStorage.setItem('avant',Date.now());for(const[n,b]of s.blobs)await tx('blobs',x=>x.put(new Blob([b],{type:n.endsWith('.pdf')?'application/pdf':'image/jpeg'}),n));
  const{mes,perso}=COFFRE.separe(s,L),d=await ouvre();await new Promise((ok,ko)=>{const t=d.transaction(['fiches','perso'],'readwrite');for(const[n,o]of[['fiches',mes],['perso',perso]]){const x=t.objectStore(n);x.clear();for(const k in o)x.put(o[k],k)}t.oncomplete=ok;t.onabort=t.onerror=()=>ko(Error('Restauration impossible, mémoire du téléphone pleine ? Rien n\'a été changé.'))});await diffuse()}
 const etatC=()=>({derniere:garde('sauvegarde',0),avant:garde('avant',0),web:1});
 window.SAPERE_COFFRE=async a=>{
  if(a==='sauver'){const r=await emballe();COFFRE.lis(r.octets);await downloads.save({filename:COFFRE.nomDe(),data:new Blob([r.octets],{type:'application/zip'})});localStorage.setItem('sauvegarde',Date.now());return{...etatC(),fait:COFFRE.nomDe(),manque:r.manque.length}}
  if(a==='ouvrir'){const f=await new Promise(ok=>{const i=document.createElement('input');i.type='file';i.accept='.zip,application/zip';i.onchange=()=>ok(i.files[0]);i.oncancel=()=>ok(null);document.body.append(i);i.hidden=true;i.click();setTimeout(()=>i.remove(),6e5)});if(!f)return{annule:1};ouvert=null;ouvert=COFFRE.lis(new Uint8Array(await f.arrayBuffer()));return{...COFFRE.resume(ouvert),fichier:f.name}}
  if(a==='restaurer'){if(!ouvert)throw Error('Choisissez d\'abord une sauvegarde.');const s=ouvert;await remets(s);ouvert=null}
  if(a==='revenir'){const b=await avant();if(!b)throw Error('Aucun livre n\'est mis de côté.');await remets(COFFRE.lis(new Uint8Array(await b.arrayBuffer())))}
  return etatC()};
 /* Corbeille : 30 jours, dans ce navigateur. Les fichiers restent dans blobs jusqu'à l'effacement. */
 let tourB=Promise.resolve();window.SAPERE_CORBEILLE=(a,x)=>tourB=tourB.catch(()=>{}).then(async()=>{let k,l=await tx('blobs',s=>s.get('corbeille'),'readonly')||[];const ecrit=async n=>{await tx('blobs',s=>s.put(n,'corbeille'));l=n};
  if(a==='jeter'){k=crypto.randomUUID();await ecrit([{k,id:x.id,genre:x.genre,quand:Date.now(),fiche:x.fiche},...l])}
  if(a==='retirer')await ecrit(l.filter(y=>y.k!==x.k));
  const g=l.filter(y=>a!=='vider'&&Date.now()-y.quand<30*864e5);if(g.length<l.length){const parti=l.filter(y=>!g.includes(y));await ecrit(g);const sert=new Set([...Object.values(await tous('fiches')),...g.map(y=>y.fiche)].flatMap(f=>[f.pdf,f.vignette]));for(const n of parti.flatMap(y=>[y.fiche.pdf,y.fiche.vignette]))if(n&&!sert.has(n))await tx('blobs',s=>s.delete(n))}
  return{k,liste:l}});
 window.SAPERE_PARTAGE=async a=>a==='sync'?sync():infos;
 window.claude={use:async n=>({db,assets,downloads})[n]??null};
 navigator.serviceWorker?.register('sw.js').catch(()=>{});
 let der=Date.now();const revient=()=>{if(document.visibilityState==='visible'&&Date.now()-der>3e5){der=Date.now();sync().catch(()=>{})}};document.addEventListener('visibilitychange',revient);setInterval(revient,6e5)}
