// Jumelage : notes et favoris communs au PC et au téléphone de l'auteur (E5). Même fichier des deux côtés, sans accès à Electron ni à la page.
// Les deux appareils se retrouvent dans notes.json, dans un espace GitHub privé, séparé du livre public. Chacun garde « base », le dernier état commun : ce qui en diffère a changé ici, ou en face.
{const ESPACE='sapere-notes',FICHIER='notes.json',VIDE={fav:false,note:''},ID=/^[\w-]{1,80}$/;
const a=(o,k)=>Object.hasOwn(o,k),dort=ms=>new Promise(r=>setTimeout(r,ms)),propre=x=>({fav:!!x?.fav,note:typeof x?.note==='string'?x.note:''});
/* Deux textes nés du même. Un seul a changé : c'est lui. Les deux : rien n'est jeté, sauf une répétition. */
function fusion(base,ici,la){if(ici===la||la===base)return ici;if(ici===base)return la;if(!ici.trim())return la;if(!la.trim())return ici;if(ici.includes(la.trim()))return ici;if(la.includes(ici.trim()))return la;
 const ajout=base&&la.startsWith(base)?la.slice(base.length):la,s=ajout.replace(/^\n+/,'');return ici.replace(/\n+$/,'')+(base&&ajout!==la?'\n':'\n\n')+s}
/* Un favori n'a que deux états : s'il a changé des deux côtés, il a changé dans le même sens. */
const mele=(b,i,l)=>({fav:i.fav===l.fav?i.fav:i.fav===b.fav?l.fav:i.fav,note:fusion(b.note,i.note,l.note)});
/* ici : { id: {fav, note} } pour toutes les fiches de cet appareil. Une fiche inconnue ici reste telle quelle en ligne. */
function accorde(base,ici,la){const doc={...la},poser={},nb={...base};let envoi=false;
 for(const id in ici){if(!ID.test(id)||id==='__proto__')continue;const i=propre(ici[id]),l=a(la,id)?propre(la[id]):VIDE,m=mele(a(base,id)?propre(base[id]):VIDE,i,l);
  if(m.fav!==l.fav||m.note!==l.note){doc[id]=m;envoi=true}if(m.fav!==i.fav||m.note!==i.note)poser[id]={avant:i,apres:m};if(m.fav||m.note)nb[id]=m;else delete nb[id]}
 return{doc,poser,base:nb,envoi}}
const enB64=t=>{const o=new TextEncoder().encode(t);let s='';for(let i=0;i<o.length;i+=8192)s+=String.fromCharCode(...o.subarray(i,i+8192));return btoa(s)};
const deB64=t=>new TextDecoder().decode(Uint8Array.from(atob(t.replace(/\s/g,'')),c=>c.charCodeAt(0)));
const lisDoc=t=>{let j;try{j=JSON.parse(t)}catch{return null}if(!j||typeof j.serie!=='string'||!j.fiches||typeof j.fiches!=='object')return null;if(j.format>1)throw Error('Ces notes viennent d\'une version plus récente. Mettez Sapere à jour.');
 const o={};for(const id in j.fiches)if(ID.test(id)&&id!=='__proto__')o[id]=propre(j.fiches[id]);return{serie:j.serie,n:+j.n||0,fiches:o}};
/* etat : { serie, n, etag, sha, fiches, base }, gardé par l'appareil, sans la clé. lis() donne l'état des fiches ici ; pose(poser) les change et rend les identifiants refusés, parce qu'ils ont changé entre-temps. */
function jumeau({fetch,api='https://api.github.com',pause=1500}){
 async function gh(cle,chemin,o={}){let r;try{r=await fetch(api+chemin,{method:o.method||'GET',headers:{authorization:'Bearer '+cle,accept:'application/vnd.github+json','x-github-api-version':'2022-11-28',...(o.etag?{'if-none-match':o.etag}:{})},body:o.body&&JSON.stringify(o.body),cache:'no-store'})}catch{throw Object.assign(Error('Pas de connexion à Internet.'),{hors:1})}
  if(r.ok||r.status===304||o.nul?.includes(r.status))return r;
  if(r.status===401)throw Object.assign(Error('La clé du jumelage a été effacée ou a expiré. Refaites le jumelage depuis le PC.'),{cle:1});
  if(r.status===403||r.status===429){const m=await r.json().catch(()=>({}));if(r.status===429||/rate limit|abuse/i.test(m.message||''))throw Error('GitHub demande une pause. Sapere réessaiera.');throw Object.assign(Error('La clé du jumelage n\'a pas le droit d\'écrire les notes. Refaites le jumelage.'),{cle:1})}
  throw Error('GitHub ne répond pas pour le moment. Sapere réessaiera.')}
 const depot=l=>`/repos/${l}/${ESPACE}`;
 async function tour({cle,login,etat,lis,pose,valable=()=>true}){const f=`${depot(login)}/contents/${FICHIER}`;let s={base:{},...etat};
  for(let essai=0;essai<6;essai++){if(essai)await dort(pause*Math.min(essai,3));
   const r=await gh(cle,f,{etag:s.fiches&&s.etag,nul:[404]});let la,sha=null,etag=null;
   if(r.status===304){la={serie:s.serie,n:s.n,fiches:s.fiches};sha=s.sha;etag=s.etag}
   else if(r.status===404){if((await gh(cle,depot(login),{nul:[404]})).status===404)throw Object.assign(Error('L\'espace des notes est introuvable. Refaites le jumelage depuis le PC.'),{cle:1});la=null}
   else{let j=await r.json();sha=j.sha;etag=r.headers.get('etag');if(!j.content&&j.size)j=await(await gh(cle,`${depot(login)}/git/blobs/${sha}`)).json();la=lisDoc(deB64(j.content||''))}
   // Lecture en retard sur ce que cet appareil a déjà vu : on relit un peu plus tard.
   if(la&&la.serie===s.serie&&la.n<s.n){s={...s,etag:null};continue}
   // Espace neuf ou refait : plus rien de commun, donc tout est réuni et rien n'est effacé.
   if(!la||la.serie!==s.serie)s={...s,base:{}};
   la??={serie:crypto.randomUUID(),n:0,fiches:{}};
   // Le livre a été remis d'une sauvegarde pendant ce tour : l'état commun ne vaut plus, rien n'est envoyé.
   const ici=await lis();if(!valable())return{annule:1};const x=accorde(s.base,ici,la.fiches);let n=la.n;
   if(x.envoi){n++;const w=await gh(cle,f,{method:'PUT',body:{message:'Notes et favoris',content:enB64(JSON.stringify({format:1,serie:la.serie,n,fiches:x.doc})),...(sha?{sha}:{})},nul:[409,422]});
    // L'autre appareil vient d'écrire : on reprend avec sa version.
    if(!w.ok){s={...s,etag:null};continue}sha=(await w.json()).content?.sha||null;etag=null}
   const refus=Object.keys(x.poser).length?await pose(x.poser):[];for(const id of refus)if(a(s.base,id))x.base[id]=s.base[id];else delete x.base[id];
   return{etat:{serie:la.serie,n,etag,sha,fiches:x.doc,base:x.base},refus:refus.length,recus:Object.keys(x.poser).length-refus.length}}
  throw Error('Les deux appareils écrivent en même temps. Sapere réessaiera.')}
 /* Écrit un objet sans l'attacher à rien : dit si la clé peut écrire à cet endroit, sans rien changer. */
 const ecrit=async(cle,l,d)=>{const r=await gh(cle,`/repos/${l}/${d}/git/blobs`,{method:'POST',body:{content:'Sapere',encoding:'utf-8'},nul:[403,404,409]});return r.ok};
 async function verifie(cle,login){if(!await ecrit(cle,login,ESPACE))throw Error(`Cette clé n'ouvre pas « ${ESPACE} ». Dans « Repository access », choisissez « Only select repositories », puis ${ESPACE}.`);
  if(await ecrit(cle,login,`${login.toLowerCase()}.github.io`))throw Error(`Cette clé ouvre aussi votre livre. Refaites-en une avec « Only select repositories » et seulement ${ESPACE}.`)}
 /* Réunit les demandes : un seul tour à la fois, et un de plus si on l'a demandé entre-temps. */
 function relais(faire){let en=null,encore=false,min=null;const va=()=>{clearTimeout(min);min=null;if(en){encore=true;return en}return en=(async()=>{try{do{encore=false;await faire()}while(encore)}finally{en=null}})()};
  return{va,bientot:ms=>{clearTimeout(min);min=setTimeout(()=>va().catch(()=>{}),ms)},attend:()=>!!(min||en)}}
 return{tour,verifie,relais}}
/* Le code à scanner est une adresse : après #, rien n'est envoyé au site. */
const code=(site,login,cle)=>`${site}/#jumelage=${login}.${cle}`;
const lisCode=t=>{const m=String(t||'').trim().match(/(?:#jumelage=|^)([a-z\d](?:[a-z\d-]{0,38}))\.([\w]{20,255})$/i);return m&&{login:m[1],cle:m[2]}};
const J={jumeau,fusion,accorde,code,lisCode,ESPACE};if(typeof module==='object')module.exports=J;else window.JUMEAU=J}
