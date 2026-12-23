// Sauvegarde du livre : un fichier .zip ordinaire, lisible sans Sapere, avec livre.json et les PDF. Le même code sert au programme Windows et au site.
{const T32=new Uint32Array(256).map((_,n)=>{for(let k=8;k--;)n=n&1?n>>>1^0xEDB88320:n>>>1;return n>>>0}),crc=b=>{let c=~0;for(let i=0;i<b.length;i++)c=T32[(c^b[i])&255]^c>>>8;return~c>>>0};
const NOM=/^[\w-]+\.(pdf|jpg)$/,ID=/^[\w-]{1,80}$/,te=new TextEncoder,ABIME='Ce fichier est abîmé ou incomplet. Rien n\'a été changé.',AUTRE='Ce fichier n\'est pas une sauvegarde de Sapere.';
/* Écrit un zip sans compression : les PDF n'y gagneraient rien. fichiers : [[nom, octets], …]. */
function zip(fichiers,quand=new Date){const jour=(quand.getFullYear()-1980)<<9|(quand.getMonth()+1)<<5|quand.getDate(),heure=quand.getHours()<<11|quand.getMinutes()<<5|quand.getSeconds()>>1,L=fichiers.map(([n,b])=>({n:te.encode(n),b,c:crc(b)}));
 const taille=L.reduce((s,f)=>s+76+2*f.n.length+f.b.length,22),o=new Uint8Array(taille),v=new DataView(o.buffer);let p=0;const e2=x=>{v.setUint16(p,x,true);p+=2},e4=x=>{v.setUint32(p,x,true);p+=4},eb=b=>{o.set(b,p);p+=b.length};
 const tete=f=>{e2(20);e2(0x800);e2(0);e2(heure);e2(jour);e4(f.c);e4(f.b.length);e4(f.b.length);e2(f.n.length);e2(0)};
 for(const f of L){f.p=p;e4(0x04034b50);tete(f);eb(f.n);eb(f.b)}const d=p;
 for(const f of L){e4(0x02014b50);e2(20);tete(f);e2(0);e2(0);e2(0);e4(0);e4(f.p);eb(f.n)}const t=p-d;
 e4(0x06054b50);e2(0);e2(0);e2(L.length);e2(L.length);e4(t);e4(d);e2(0);return o}
/* Relit un zip écrit par Sapere et contrôle chaque fichier. */
function dezip(o){const v=new DataView(o.buffer,o.byteOffset,o.byteLength),r=new Map;if(o.length<22||v.getUint32(0,true)!==0x04034b50)throw Error(AUTRE);
 try{let e=o.length-22;const min=Math.max(0,e-65535);while(e>=min&&v.getUint32(e,true)!==0x06054b50)e--;if(e<min)throw 0;let n=v.getUint16(e+10,true),p=v.getUint32(e+16,true);
  while(n--){if(v.getUint32(p,true)!==0x02014b50||v.getUint16(p+10,true)!==0)throw 0;const c=v.getUint32(p+16,true),t=v.getUint32(p+24,true),ln=v.getUint16(p+28,true),lx=v.getUint16(p+30,true)+v.getUint16(p+32,true),a=v.getUint32(p+42,true),nom=new TextDecoder().decode(o.subarray(p+46,p+46+ln));
   if(v.getUint32(a,true)!==0x04034b50)throw 0;const d=a+30+v.getUint16(a+26,true)+v.getUint16(a+28,true),b=o.subarray(d,d+t);if(b.length!==t||crc(b)!==c)throw 0;r.set(nom,b);p+=46+ln+lx}}catch{throw Error(ABIME)}return r}
/* o : fiches (id → fiche, avec note et favori), perso (favoris et notes posés sur un livre reçu), recu (appli qui reçoit un livre), version. lit(nom) rend les octets, ou null. */
async function fait({fiches,perso={},recu=false,version},lit){const manque=[],f=[],noms=new Set(Object.values(fiches).flatMap(x=>[x.pdf,x.vignette]).filter(n=>NOM.test(n||'')));
 for(const n of noms){const b=await lit(n);b?f.push(['fiches/'+n,b]):manque.push(n)}const quand=new Date;
 return{manque,octets:zip([['livre.json',te.encode(JSON.stringify({sapere:'sauvegarde',format:1,version,date:quand.getTime(),recu,manque,fiches,perso},null,1))],...f],quand)}}
function lis(octets){const z=dezip(octets),m=z.get('livre.json');if(!m)throw Error(AUTRE);let j;try{j=JSON.parse(new TextDecoder().decode(m))}catch{throw Error(ABIME)}
 if(j?.sapere!=='sauvegarde')throw Error(AUTRE);if(j.format!==1)throw Error('Cette sauvegarde vient d\'une version plus récente. Mettez Sapere à jour, puis réessayez.');
 const F={},P={},B=new Map,manque=new Set(Array.isArray(j.manque)?j.manque:[]);
 for(const[id,f]of Object.entries(j.fiches||{})){if(!ID.test(id)||id==='__proto__'||!f||typeof f.titre!=='string'||!NOM.test(f.pdf||'')||!['maurice','marcel','marius'].includes(f.projet))throw Error(ABIME);const{partage,...x}=f;
  for(const n of[f.pdf,f.vignette].filter(Boolean)){if(!NOM.test(n))throw Error(ABIME);const b=z.get('fiches/'+n);if(b)B.set(n,b);else if(!manque.has(n))throw Error(ABIME)}F[id]=x}
 for(const[id,x]of Object.entries(j.perso||{}))if(ID.test(id)&&id!=='__proto__'&&x){const o={};if(typeof x.fav==='boolean')o.fav=x.fav;if(typeof x.note==='string')o.note=x.note;if(Number.isFinite(x.ordre))o.ordre=x.ordre;P[id]=o}
 return{fiches:F,perso:P,blobs:B,recu:!!j.recu,date:+j.date||0,version:String(j.version||'').slice(0,12)}}
/* Livre à remettre, selon le livre reçu (id → fiche) : une fiche déjà reçue garde seulement son favori et sa note. */
function separe(s,deja={}){const mes={},perso={...s.perso};for(const[id,f]of Object.entries(s.fiches))if(Object.hasOwn(deja,id)){const o={};for(const k of['fav','note','ordre'])if(f[k]!==undefined)o[k]=f[k];perso[id]={...perso[id],...o}}else mes[id]=f;return{mes,perso}}
const resume=s=>{const l=[...Object.values(s.fiches),...Object.values(s.perso)];return{date:s.date,recu:s.recu,fiches:Object.keys(s.fiches).length,notes:l.filter(f=>f.note?.trim()).length,favoris:l.filter(f=>f.fav).length}};
const nomDe=(t=new Date,auto='')=>`Sapere_${auto}${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}.zip`;
const COFFRE={fait,lis,separe,resume,nomDe};if(typeof module==='object')module.exports=COFFRE;else window.COFFRE=COFFRE}
