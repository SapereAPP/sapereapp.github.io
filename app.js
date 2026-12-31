{
const $=i=>document.getElementById(i),A=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const ls={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const MO=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const PARTS={maurice:['Recettes','#9a4a12','_recettes'],marcel:['Savoirs','#1f5f66','_savoirs'],marius:['Vins','#5a1220','_vins']};
let PA=null,vue=[],db=null,assets=null,dl=null,F=[],part='',chem=[],cat='',fav=false,mois=new Date().getMonth()+1,fam='',cur=null,pend=[];
/* Collections : mode « Réorganiser », fiches cochées, collection en cours de création, retour à l'accueil. */
let org=false,sel=new Set,neuf=null,tire=false,acc='#livre',posAcc=0;
/* ---- pictogrammes et couleurs ---- */
/* Les noms en _ sont des traits fins : leur couleur est --c, blanche sur un fond foncé (voir .l dans index.html). Les produits restent des images en couleur. */
const GRISP=/^_[dvm]_|^_c_(tuile|terrine|farce)$/,TRAIT={_livre:'#1d5a85',_partage:'#4d5968',_sommaire:'#3f4a5a',_note:'#3f4a5a',_outils:'#9a4a12',_ordi:'#3f4a5a',_tel:'#3f4a5a',_savoirs:'#1f5f66',_chimie:'#1f5f66',_label:'#1f5f66',_couteau:'#1f5f66',_ustensile:'#1f5f66',_marche:'#1f5f66',_vins:'#7a1c30',_bulles:'#1f4d3a',_favoris:'#a82424',_viande:'#8e1b1b',_volaille:'#8e1b1b',_saisons:'#2f6b3a',_legumes:'#2f5d3a',_ok:'#2f6b3a',_fruits:'#a63d50',_mer:'#1d5a85',_maj:'#1d5a85',_hiver:'#2f5878',_printemps:'#8c2f55',_patisserie:'#8c2f55',_ete:'#a66300',_automne:'#8f3b14',_pain:'#7a4d22',_fromage:'#8a6400',_base:'#5a554e'},trait=k=>TRAIT[k]||(/^_s_/.test(k)||GRISP.test(k)?'#5a554e':/^_p_/.test(k)?'#8c2f55':'#9a4a12');
const src={},pic=k=>!PIC[k]?'':k[0]==='_'?`<svg class="pi l" viewBox="0 0 24 24" style="--c:${trait(k)}" aria-hidden="true"><g class="lis">${PIC[k]}</g>${PIC[k]}</svg>`:`<img class="pi" alt="" src="${src[k]??='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 128 128">'+PIC[k]+'</svg>')}">`;
const ecris=(e,h)=>{if(e.ecrit!==h)e.innerHTML=e.ecrit=h},dis=(e,t)=>{if(e.textContent!==t)e.textContent=t};
const pose=(e,k)=>{e.innerHTML=pic(k);e.style.display='contents'};
A('[data-pic]').forEach(e=>pose(e,e.dataset.pic));
// Une catégorie donne [foncé, moyen, clair, pictogramme], comme sur les fiches.
const style=f=>(STYLES.find(([p,r])=>p===f.projet&&r.test(sans(f.categorie||'')))||STYLES.find(([p,r])=>p===f.projet&&!r.source.replace('(?:)',''))||STYLES[0])[2];
const teint=c=>`--f:${c[0]};--m:${c[1]};--cl:${c[2]}`,peint=(e,c)=>{for(const[i,k]of['--f','--m','--cl'].entries())e.style.setProperty(k,c[i])};
const RUB={livre:['#1d5a85','#4aa3d8','#edf6fb'],favoris:['#8e1b1b','#d94a4a','#fbeeee'],outils:['#9a4a12','#e0843a','#fdf2e8']};
const SAI=[['_hiver','#2f5878','#5f9cc9','#edf4fa'],['_printemps','#8c2f55','#e0709a','#fdf0f4'],['_ete','#a66300','#efb920','#fff8e1'],['_automne','#8f3b14','#e0843a','#fdf2e8']],sais=m=>SAI[(m%12)/3|0];
const pl=(n,s)=>n+' '+s+(n>1?'s':'');
/* Le message passe devant les fenêtres ouvertes (popover) ; un navigateur ancien le garde à sa place habituelle. */
const devant=()=>{const e=$('toast');if(!e.showPopover||e.hidden)return;e.popover='manual';if(e.matches(':popover-open'))e.hidePopover();e.showPopover()};
const toast=(t,d=5000)=>{$('toast').textContent=t;$('toast').hidden=false;devant();clearTimeout(toast.t);toast.t=setTimeout(()=>$('toast').hidden=true,d)};
const sans=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/œ/g,'oe').replace(/’/g,"'");
const url=id=>window.SAPERE_BLOB?.(id)??'/_blob/'+encodeURIComponent(id);
const script=(u,g)=>window[g]?Promise.resolve(window[g]):new Promise((ok,ko)=>{const s=document.createElement('script');s.src=u;s.onload=()=>ok(window[g]);s.onerror=()=>ko(Error('Bibliothèque PDF inaccessible'));document.head.append(s)});
const CDN=window.SAPERE_LIB||'https://cdnjs.cloudflare.com/ajax/libs/';
async function pdfjs(){const p=await script(CDN+'pdf.js/3.11.174/pdf.min.js','pdfjsLib');p.GlobalWorkerOptions.workerSrc=CDN+'pdf.js/3.11.174/pdf.worker.min.js';return p}
async function ouvrir(buf){const t=(await pdfjs()).getDocument({data:new Uint8Array(buf.slice(0)),isEvalSupported:false});try{return await t.promise}catch(e){t.destroy().catch(()=>{});throw e}}
const ferme=d=>{try{d?.destroy().catch(()=>{})}catch{}};
const ABSENT='elle n\'est pas encore sur cet appareil. Ouvrez-la une fois avec une connexion, elle restera ensuite disponible.';
async function octets(f){let r;try{r=await fetch(url(f.pdf))}catch{throw Error(ABSENT)}if(!r.ok)throw Error(r.status===404?'PDF introuvable':await r.text().catch(()=>'')||'PDF introuvable');return r.arrayBuffer()}
async function dessine(page,l){const v=page.getViewport({scale:l/page.getViewport({scale:1}).width}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;await page.render({canvasContext:c.getContext('2d'),viewport:v}).promise;return c}

/* ---- rubriques ---- */
let ici='livre';
function decor(){peint(document.body,ici==='saisons'?sais(mois).slice(1):RUB[ici])}
/* L'adresse porte aussi la partie et le dossier ouverts (#livre/maurice/Pâtisserie/Les crèmes) : le bouton Retour marche. */
const adresse=(p,c=[])=>'#livre'+[p,...c].filter(Boolean).map(x=>'/'+encodeURIComponent(x)).join('');
function route(){let s;try{s=location.hash.slice(1).split('/').map(decodeURIComponent)}catch{s=[]}ici=['livre','favoris','saisons','outils'].find(x=>x===s[0])||'livre';part=ici==='livre'&&Object.hasOwn(PARTS,s[1]||'')?s[1]:'';chem=part?s.slice(2).filter(Boolean):[];sel.clear();neuf=null;if(ici!=='livre')org=false;else if(!chem.length)acc=adresse(part);const v=ici==='favoris'?'livre':ici;fav=ici==='favoris';A('section[id^=v-]').forEach(s=>s.hidden=s.id!=='v-'+v);if(ici==='outils')outil({quantites:'q',minuteur:'m',cuissons:'t',temperatures:'t'}[s[1]]||ls.get('outil','q'));A('aside nav a').forEach(a=>a.hash==='#'+ici||ici==='outils'&&a.dataset.o===ls.get('outil','q')?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));decor()}
addEventListener('hashchange',()=>{for(const i of['dalg','dv','dp','dq','ds','da','dm','dk','cb'])if($(i).open)$(i).close();const av=ici==='livre'&&(chem.length?2:1);route();const ap=ici==='livre'&&(chem.length?2:1);cat='';if(av!==1||ap!==1)$('q').value='';if(ici==='saisons'&&vieuxS)saisons();livre();scrollTo(0,av===2&&ap===1?posAcc:0)});route();

/* ---- livre ---- */
/* Dossier d'une fiche, sous la forme « Cuisine/Poisson ». Une fiche rangée avant la 1.6 prend sa catégorie. */
const dos=f=>f.dossier||f.categorie||'',SANSC='À ranger',segs=f=>{const s=dos(f).split('/').filter(Boolean);return s.length?s:[SANSC]},clair=d=>d.split('/').join(', ');
const lisDos=v=>v.split('/').map(x=>x.trim()).filter(Boolean).slice(0,6).join('/');
/* Noms de dossiers en capitales sans accents : remis en minuscules, avec leurs accents. */
const NOMS={'les pates en croutes':'Les pâtés en croûte','les pates':'Les pâtes','les cremes':'Les crèmes',vegetal:'Végétal','decoration sale':'Décoration salée','brunch petit dej':'Brunch et petit-déjeuner','huile et condiments':'Huiles et condiments','sauce emulsionner chaude':'Sauces émulsionnées chaudes','sauce emulsionner froide':'Sauces émulsionnées froides','les jus et fond de viandes':'Les jus et fonds de viande','les appelations et labels':'Les appellations et labels',patisserie:'Pâtisserie'};
const joli=s=>NOMS[sans(s).trim()]||(s===s.toUpperCase()?s[0]+s.slice(1).toLowerCase():s);
/* Couleur d'un dossier : celle du nom le plus précis qui en a une. */
const styleD=(p,c)=>{for(let i=c.length;i--;){const x=STYLES.find(([q,r])=>q===p&&r.source!=='(?:)'&&r.test(sans(c[i])));if(x)return x[2]}return style({projet:p,categorie:''})};
const tri=(a,b)=>(a.ordre??1e6)-(b.ordre??1e6)||dos(a).localeCompare(dos(b),'fr')||a.titre.localeCompare(b.titre,'fr');
/* Une collection est le premier niveau de dossier. Sans changer le format du livre, ses fiches portent son rang (rang) et sa couleur (coul), tous deux facultatifs. */
let MEMO=null;const memo=(k,f)=>MEMO?MEMO.has(k)?MEMO.get(k):(MEMO.set(k,f()),MEMO.get(k)):f();
const rangs=p=>memo('r'+p,()=>rangs1(p)),rangs1=p=>{const m=Object.create(null);for(const f of F)if(f.projet===p&&Number.isFinite(f.rang)){const k=segs(f)[0];m[k]=Math.min(m[k]??1e6,f.rang)}return m};
const range=p=>memo('g'+p,()=>range0(p)).slice(),range0=p=>{const m=rangs(p),n=Object.keys(m).length,r=f=>m[segs(f)[0]]??1e6;return F.filter(f=>f.projet===p).sort((a,b)=>n&&(r(a)-r(b)||segs(a)[0].localeCompare(segs(b)[0],'fr'))||tri(a,b))};
const COULC={brun:['Brun','#5b3a1e','#c8863a','#fbf5ea'],orange:['Orange','#9a4a12','#e0843a','#fdf2e8'],jaune:['Jaune','#9a7000','#f2c230','#fff8e1'],vert:['Vert','#2f5d3a','#6aa84f','#f1f7ec'],canard:['Bleu canard','#1f5f66','#4aa8a0','#e9f4f2'],bleu:['Bleu','#1d5a85','#4aa3d8','#edf6fb'],rose:['Rose','#8c2f55','#e0709a','#fdf0f4'],rouge:['Rouge','#8e1b1b','#d94a4a','#fbeeee'],bordeaux:['Bordeaux','#5a1220','#a63d50','#f8edef'],gris:['Gris','#3a3631','#a89f8e','#f6f5f2']};
/* Pictogramme choisi pour un dossier : chaque fiche porte, dans pics, celui de chaque niveau de son dossier (« _pain//_mer »). Facultatif, comme la couleur. */
const picoD=(p,ch)=>{const n=ch.length-1;for(const f of F){if(!f.pics||f.projet!==p)continue;const k=String(f.pics).split('/')[n];if(!k||!Object.hasOwn(PIC,k))continue;const s=segs(f);if(ch.every((x,i)=>s[i]===x))return k}return''};
const joinP=a=>{a=Array.from(a,x=>x||'');while(a.length&&!a.at(-1))a.pop();return a.join('/')||null};
const picsD=(p,d)=>{const c=d.split('/').filter(Boolean);return joinP(c.map((_,i)=>picoD(p,c.slice(0,i+1))))};
const metP=(t,n,k)=>{const a=String(t||'').split('/');a[n]=k;return joinP(a)};
/* R10. Pictogramme posé d'après le nom du dossier, tant qu'aucun n'est choisi : rien n'est enregistré, il suit donc le nom. s : nom sans accents ; b : nom avec accents (« pâté » n'est pas « pâte ») ; d : dossiers qui le contiennent. */
const NOMP=[
[s=>/emulsion/.test(s)&&/froid/.test(s)||/mayonnaise|vinaigrette/.test(s),'_s_froide'],[s=>/emulsion/.test(s)||/hollandaise|bearnaise|sabayon/.test(s),'_s_chaude'],
[s=>/sauces? meres?/.test(s),'_s_meres'],[s=>/sauce/.test(s)&&/poisson|crustace|coquillage|\bmer\b/.test(s),'_s_poisson'],[s=>/\bfumets?\b/.test(s)&&!/\bfonds?\b|\bjus\b/.test(s)||/\bfonds? de (poisson|crustace)/.test(s),'_s_fumet'],[s=>/\bbisques?\b/.test(s),'_s_bisque'],[s=>/sauce/.test(s)&&/fond|jus/.test(s),'_s_jus'],[s=>/sauce/.test(s)&&/blanch|creme|bechamel|veloute/.test(s)||/bechamel/.test(s),'_s_blanche'],[s=>/sauce/.test(s)&&/tomate|rouge/.test(s),'_s_tomate'],[s=>/sauce/.test(s)&&/vert|vierge|herbe/.test(s)||/pesto/.test(s),'_s_verte'],[s=>/sauce/.test(s),'_s_brune'],
[s=>/\bcharcut/.test(s),'_v_planche'],[s=>/saucisson|chorizo|salami|rosette/.test(s),'_v_saucisson'],[s=>/\bsaucisses?\b|merguez|chipolata/.test(s),'_v_saucisse'],[s=>/\bboudins?\b/.test(s),'_v_boudin'],[s=>/ballott?ine|galantine/.test(s),'_v_ballottine'],[s=>/foies? gras/.test(s),'_v_foiegras'],[s=>/rillette/.test(s),'_v_rillettes'],[s=>/\bjambon/.test(s),'_v_jambon'],[s=>/\blards?\b|\bbacon\b|pancetta|poitrine fumee/.test(s),'_v_lard'],[s=>/terrine/.test(s)&&!/croute/.test(s),'_v_terrine'],[(s,b)=>/croute/.test(s)||/pâtés?(?!\p{L})/u.test(b),'_c_terrine'],[s=>/farce/.test(s),'_c_farce'],
[s=>/fonds? de tarte|pates? (a foncer|a tarte|sablee|brisee|sucree|feuillete)|foncage|feuilletage/.test(s),'_p_pate'],[(s,b,d)=>/\bpates\b/.test(s)&&/patiss/.test(d),'_p_pate'],[s=>/\bpates\b/.test(s),'_pates'],
[s=>/\b(jus|fonds?|fumets?|bouillons?)\b|glaces? de viande|demi.glace/.test(s),'_s_jus'],[s=>/^(?!.*confiture.*chutney).*chutney/.test(s),'_m_chutney'],[s=>/confiture|marmelade/.test(s),'_m_confiture'],[s=>/huile|condiment|vinaigre|pickles/.test(s),'_s_huile'],[s=>/beurre/.test(s),'_s_beurre'],[s=>/\bbases?\b|liaison|\broux\b/.test(s),'_s_roux'],
[s=>/pommes? de terre|patate|puree|\bfrites?\b/.test(s),'_c_patate'],[s=>/\briz\b|risotto|cereale/.test(s),'_c_riz'],[s=>/decor/.test(s),'_d_decor'],[s=>/tuile/.test(s),'_c_tuile'],[s=>/herbe|aromat/.test(s),'_c_herbe'],[s=>/champignon/.test(s),'_c_champi'],[s=>/poele|sauter|saisir|cuisson/.test(s),'_c_poele'],
[s=>/creme|ganache|mousse|entremets/.test(s),'_p_creme'],[s=>/\btart(e|elette)s?\b/.test(s),'_p_tarte'],[s=>/chocolat|cacao/.test(s),'_p_choco'],[s=>/\bglaces?\b|sorbet/.test(s),'_p_glace'],
[s=>/\boeufs?\b/.test(s),'_oeuf'],[s=>/soupe|potage|veloute/.test(s),'_base'],[s=>/brunch|petits?.dej/.test(s),'_m_cafe'],[s=>/viennois/.test(s),'_matin'],[s=>/\bfruits?\b(?! de mer)/.test(s),'_fruits'],[s=>/technique|decoupe|taillage/.test(s),'_couteau'],[s=>/temperature/.test(s),'_temperatures'],[s=>/\bpoissons?\b|crustace|coquillage|fruits? de mer/.test(s),'_m_poisson'],[s=>/vegeta|\bvegan/.test(s),'_m_vegetal'],[s=>/accompagnement|\bgarnitures?\b/.test(s),'_m_garniture']];
const nomP=(p,ch)=>{if(p==='marius')return'';const n=ch.at(-1)||'',s=sans(n),b=n.normalize('NFC').toLowerCase(),d=sans(ch.slice(0,-1).join(' '));return NOMP.find(([r])=>r(s,b,d))?.[1]||''};
const choisiP=(p,ch,s)=>{const k=picoD(p,ch)||nomP(p,ch);return k?[s[0],s[1],s[2],k,s[4],1]:s};
const styleC=(p,nom,l)=>{const s=styleD(p,[nom]),k=l.find(f=>Object.hasOwn(COULC,f.coul||''))?.coul,t=COULC[k];return choisiP(p,[nom],t?[t[1],t[2],t[3],s[3],k]:s)},picC=s=>(s[4]||s[5])&&!GRISP.test(s[3])?pic(s[3]).replace(/--c:[^"]*/,'--c:'+s[0]):pic(s[3]);
/* Un sous-dossier prend la couleur de son propre nom s'il en a une (Poisson, bleu), sinon celle de sa collection. */
const styleS=(p,ch)=>memo('s'+p+'/'+ch.join('/'),()=>styleS1(p,ch)),styleS1=(p,ch)=>{for(let i=ch.length;--i;){const x=STYLES.find(([q,r])=>q===p&&r.source!=='(?:)'&&r.test(sans(ch[i])));if(x)return choisiP(p,ch,x[2])}const c=styleC(p,ch[0],parmi(range(p),[ch[0]]));return ch.length>1?choisiP(p,ch,c):c};
/* Pictogramme d'une fiche : celui de son dossier, choisi à la main ou posé d'après le nom. Sans dossier, ou si le dossier n'a que le pictogramme général de sa partie, celui de la catégorie. */
const picF=f=>{const c=style(f)[3];if(!f.dossier||!PARTS[f.projet])return c;const k=styleS(f.projet,segs(f))[3];return/^_(recettes|savoirs|vins)$/.test(k)?c:k};
const collections=p=>{const g=new Map,m=rangs(p);for(const f of range(p)){const k=segs(f)[0];(g.get(k)||g.set(k,[]).get(k)).push(f)}return[...g].map(([nom,l])=>({p,nom,l,st:styleC(p,nom,l),moi:l.every(f=>!f.partage)})).sort((a,b)=>(m[a.nom]??1e6)-(m[b.nom]??1e6)||a.nom.localeCompare(b.nom,'fr'))};
/* Une fiche qui entre dans une collection en prend le rang et la couleur. Seuls les champs qui changent sont écrits. */
const herite=(p,nom,d=nom)=>{const g=F.filter(f=>f.projet===p&&segs(f)[0]===nom);return{rang:rangs(p)[nom]??null,coul:g.find(f=>f.coul)?.coul??null,pics:picsD(p,d)}},net=(f,o)=>Object.fromEntries(Object.entries(o).filter(([k,v])=>(f[k]??null)!==(v??null)));
const COEUR='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20C5 15 3 11.500 3 8.500A4.700 4.700 0 0 1 12 6.500 4.700 4.700 0 0 1 21 8.500C21 11.500 19 15 12 20z"/></svg>';
const CHEV='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
const parmi=(l,c)=>l.filter(f=>{const s=segs(f);return c.every((x,i)=>s[i]===x)}),sous=(l,n)=>[...new Set(l.map(f=>segs(f)[n]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'));
function saison(){const V=PRODUITS.filter(p=>'lf'.includes(p.f)&&p.m.includes(MAI)),li=l=>l.slice(0,4).map(p=>court(p).toLowerCase()).join(', '),ar=V.filter(p=>!p.m.includes(prec(MAI))),fi=V.filter(p=>!p.m.includes(suit(MAI)));
 return ar.length?`En ${MO[MAI-1]} arrivent : ${li(ar)}.`:fi.length?`Dernier mois pour : ${li(fi)}.`:`${V.length} fruits et légumes se récoltent en ${MO[MAI-1]}.`}
const ICO=d=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`,PLUS=ICO('M12 5v14M5 12h14'),OK=ICO('M5 12.500l4.500 4.500L19 7.500');
const coucou=()=>{const h=new Date().getHours();return(h>=18||h<4?'Bonsoir':'Bonjour')+' chef'};
function carte(c){const ch=c.ch||[c.nom],v=c.l.filter(f=>f.vignette).slice(0,3).reverse();
 return`<div class="cx" data-f data-p="${c.p}" data-c="${esc(c.nom)}" data-d="${esc(ch.join('/'))}" style="${teint(c.st)}"><a href="${esc(adresse(c.p,ch))}" draggable="false"><span class="cv n${v.length}">${v.map(f=>`<img alt="" loading="lazy" draggable="false" src="${url(f.vignette)}">`).join('')||picC(c.st)}</span><span class="ba">${picC(c.st)}<span><b>${esc(c.nom)}</b><small>${pl(c.l.length,'fiche')}</small></span></span></a>${org&&c.moi?`<span class="ed"><button data-ed aria-label="Modifier ${esc(c.nom)}">${ICO('M4 20h4L19 9l-4-4L4 16z')}</button>${c.fixe?'':`<button data-gl aria-label="Déplacer ${esc(c.nom)}, avec les flèches du clavier ou en glissant">${ICO('M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01')}</button>`}</span>`:''}</div>`}
/* E1. Recettes dont un produit est de saison ce mois-ci. Un aromate ne compte que s'il est dans le titre ; un produit de toute l'année ne compte pas. */
const AROM=/^(?:ail|échalote|oignon|citron|cresson)$/i;
function deSaison(){const m=new Map;for(const p of PRODUITS)if(p.m.length<12&&p.m.includes(MAI))for(const f of avec(p))if(f.projet==='maurice'){const t=p.r.test(nettoie(texteP(f).split('\n')[0]));if(AROM.test(p.n)&&(!t||/^(?:ail|échalote)$/i.test(p.n)))continue;const v=m.get(f)||[];v.push([p,t]);m.set(f,v)}
 return[...m].map(([f,v])=>{v.sort((a,b)=>b[1]-a[1]||(a[0].f==='m')-(b[0].f==='m'));return{f,p:v[0][0],t:v.filter(x=>x[1]).length}}).sort((a,b)=>b.t-a.t||a.f.titre.localeCompare(b.f.titre,'fr')).slice(0,12)}
let szh='';function rangee(v){const l=v?deSaison():[],h=l.length?`<h2 class="inter">De saison en ${MO[MAI-1]}<small>${pl(l.length,'recette')}</small></h2><div class="sz" role="group" aria-label="Recettes de saison">${l.map(({f,p})=>`<button class="cx" data-f style="${teint(style(f))}" data-id="${esc(f.id)}"><span class="cv n1">${f.vignette?`<img alt="" loading="lazy" src="${url(f.vignette)}">`:picC(style(f))}</span><span class="ba"><b>${esc(f.titre)}</b><span class="pil">${esc(court(p))}</span></span></button>`).join('')}</div>`:'';if(h!==szh)$('dsz').innerHTML=szh=h;return l.map(x=>x.f.id)}
/* E4. Recherche : un mot se cherche au début des mots (« ail » ne trouve pas « travailler ») ; à défaut, n'importe où. Les titres passent d'abord, puis les ingrédients. */
const radical=m=>m.replace(/(eau|eu|al)x$/,'$1').replace(/^(.{4,})s$/,'$1'),echap=m=>m.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
/* Met en valeur les mots trouvés, accents compris : z donne, pour chaque lettre sans accent, sa place dans le texte. */
function marque(t,Q){let n='',z=[];[...t].reduce((i,c)=>{const x=sans(c);n+=x;for(let k=0;k<x.length;k++)z.push(i);return i+c.length},0);z.push(t.length);const on=new Set;for(const q of Q)for(const m of n.matchAll(new RegExp(q.source,'g'))){const d=m.index+(m[1]||'').length,e=m.index+m[0].length;for(let i=z[d];i<z[e];i++)on.add(i)}
 let o='',d=false;for(let i=0;i<t.length;i++){if(on.has(i)!==d){d=!d;o+=d?'<mark>':'</mark>'}o+=esc(t[i])}return o+(d?'</mark>':'')}
const NETS=new Map,netT=(i,t)=>{const x=NETS.get(i);if(x?.t===t)return x.n;const n=sans(t);NETS.set(i,{t,n});return n};
function cherche(base,mots){const D=f=>[f.titre,f.categorie+' '+dos(f),f.ingredients||'',f.note||'',(f.infos||'')+'\n'+(f.texte||'')],essai=Q=>{const G=[[],[],[],[],[]];for(const f of base){const T=D(f).map((x,i)=>netT(f.id+i,x)),tous=x=>Q.every(q=>q.test(x));if(!tous(T.join(' \n ')))continue;
   const g=tous(T[0])?0:tous(T[0]+' '+T[1])?1:tous(T[0]+' '+T[2])?2:T[3]&&Q.some(q=>q.test(T[3]))?3:4,i=g?0:T[0].search(Q[0]),ligne=()=>{const s=(g===2?D(f)[2]:g===3?D(f)[3]:D(f)[4]).split('\n');return s.find(l=>tous(sans(l)))||s.find(l=>Q.some(q=>q.test(sans(l))))||''};G[g].push({f,i,s:g<2?clair(dos(f)):ligne().trim()})}
  G[0].sort((a,b)=>a.i-b.i);return G};
 const mm=mots.map(radical);let Q=mm.map(m=>new RegExp('(^|[^a-z0-9])'+echap(m))),G=essai(Q);if(!G.some(g=>g.length)){Q=mm.map(m=>new RegExp('()'+echap(m)));G=essai(Q)}
 return{Q,G,l:G.flat().map(x=>x.f)}}
const bout=(s,Q)=>{if(s.length<=110)return s;const n=sans(s),i=Math.max(0,Math.min(...Q.map(q=>{const k=n.search(q);return k<0?1e6:k}))-35);return(i?'…':'')+s.slice(i,i+105).trim()+(i+105<s.length?'…':'')};
/* Le temps d'un dessin, rien ne change dans le livre : ce qui est calculé une fois sert pour toutes les cartes. */
/* Un dessin remplace les boutons : celui qui tenait le clavier le retrouve, reconnu à sa classe, à ses données et à celles de sa carte. */
const marqueF=e=>JSON.stringify([e.tagName,e.className,{...e.dataset},{...e.parentNode?.closest('[data-id],[data-c]')?.dataset}]);
const tient=f=>{const a=document.activeElement,z=a?.matches?.('button,a[href]')&&!a.id&&a.closest('[id]'),m=z&&marqueF(a);f();if(z&&!a.isConnected&&z.isConnected&&document.activeElement===document.body)A(a.tagName,z).find(e=>!e.disabled&&marqueF(e)===m)?.focus({preventScroll:true})};
function livre(){tient(()=>{MEMO=new Map;try{livre1()}finally{MEMO=null}})}
function livre1(){
 if(tire)return;queueMicrotask(encartT);
 const favs=F.filter(f=>f.fav).sort((a,b)=>a.titre.localeCompare(b.titre,'fr'));
 $('n-l').textContent=F.length||'';$('n-f').textContent=favs.length||'';
 $('fl').innerHTML=favs.map(f=>`<button data-id="${esc(f.id)}">${pic(picF(f))}<span>${esc(f.titre)}</span></button>`).join('')||'<p>Touchez le cœur d\'une fiche pour la garder ici.</p>';
 let l=[],u=[],D=[],tr=null;
 // Un dossier vidé ou renommé n'existe plus : on remonte d'un niveau.
 if(chem.length&&db){const t=range(part);let c=chem;while(c.length&&!(u=parmi(t,c)).length)c=c.slice(0,-1);if(c.length<chem.length){chem=c;if(!c.length)part=acc.split('/')[1]||'';history.replaceState(history.state,'',c.length?adresse(part,c):acc)}}
 const mien=F.some(f=>!f.partage);if(!mien||!db)org=false;
 const q=sans($('q').value.trim()).split(/\s+/).filter(Boolean),dans=!neuf&&chem.length>0,ouvert=dans||!!neuf,trouve=q.length>0&&!ouvert,maison=!fav&&!ouvert&&!trouve,coche=ouvert&&(org||!!neuf);
 for(const i of sel)if(!F.some(f=>f.id===i))sel.delete(i);
 if(neuf){const c=neuf.nom.split('/'),q=c.slice(0,-1),ici=f=>q.length&&q.every((x,i)=>segs(f)[i]===x);l=range(neuf.p).filter(f=>!f.partage&&segs(f).join('/')!==neuf.nom).sort((a,b)=>ici(b)-ici(a));const s=neuf.coul?COULC[neuf.coul].slice(1):q.length?styleS(neuf.p,c):styleD(neuf.p,c);peint($('ct'),s);{const k=neuf.pic||nomP(neuf.p,c)||s[3];$('ctp').innerHTML=picC([s[0],s[1],s[2],k,'',1])}$('ctt').textContent=c.at(-1);$('cts').textContent='Touchez les fiches à y ranger'}
 else if(dans){const n=chem.length,s=styleS(part,chem);l=u.filter(f=>segs(f).length<=n);D=sous(u,n).map(x=>{const ch=[...chem,x],k=parmi(u,ch);return{p:part,nom:x,ch,l:k,st:styleS(part,ch),moi:k.every(f=>!f.partage),fixe:true}});
  peint($('ct'),s);$('ctp').innerHTML=picC(s);$('ctt').textContent=chem.at(-1);$('cts').textContent=org?(l.length?'Touchez les fiches à déplacer':'Ouvrez un sous-dossier pour déplacer ses fiches'):(n>1?'Dans '+chem.slice(0,-1).join(', ')+' : ':'')+pl(u.length,'fiche')}
 else{const base=fav?favs:trouve?(part?[part]:Object.keys(PARTS)).flatMap(range):[];l=base;if(q.length){tr=cherche(base,q);l=tr.l}}
 const cs=fav?[...new Map(l.filter(f=>f.categorie).map(f=>[f.categorie,f]))]:[];if(!cs.some(([c])=>c===cat))cat='';if(cat)l=l.filter(f=>f.categorie===cat);
 $('cats').innerHTML=cs.length>1?`<button class="chip" data-c="" aria-pressed="${!cat}">${pic('_livre')}Toutes</button>`+cs.map(([c,f])=>`<button class="chip" data-f style="${teint(style(f))}" data-c="${esc(c)}" aria-pressed="${c===cat}">${pic(style(f)[3])}${esc(c)}</button>`).join(''):'';
 const range1=maison&&org;
 $('lt').textContent=fav?'Mes favoris':trouve?'Recherche':range1?'Réorganiser':coucou();$('ls').textContent=fav?pl(favs.length,'fiche')+' à portée de main':trouve?pl(l.length,'fiche')+(l.length>1?' trouvées':' trouvée'):range1?'Glissez une collection pour changer l\'ordre. Le crayon change son nom, sa couleur ou son pictogramme.':saison();
 const enListe=!!tr&&!fav;$('rech').hidden=!enListe;$('rech').innerHTML=enListe?['Dans le titre','Dans la collection','Dans les ingrédients','Dans vos notes','Ailleurs dans la fiche'].map((t,i)=>tr.G[i].length?`<h2>${t}</h2><div class="sr">${tr.G[i].map(({f,s})=>`<button data-id="${esc(f.id)}" data-f style="${teint(style(f))}"><b>${marque(f.titre,tr.Q)}</b>${s?`<small>${marque(bout(s,tr.Q),tr.Q)}</small>`:''}</button>`).join('')}</div>`:'').join(''):'';
 vue=l.map(f=>f.id);document.body.classList.toggle('org',org||!!neuf);
 $('tete').hidden=ouvert;$('ct').hidden=!ouvert;const plusS=(dans&&db&&chem.length<6&&chem[0]!==SANSC&&F.some(f=>f.projet===part&&!f.partage)?`<button class="cx neuf" data-neuf="${part}">${PLUS}<span>Nouveau sous-dossier</span></button>`:'');$('doss').innerHTML=D.length?D.map(carte).join('')+plusS:'';$('cte').hidden=!dans||!db||!u.length||u.some(f=>f.partage);if(dans)$('cte').setAttribute('aria-label','Modifier '+chem.at(-1));$('autres').hidden=!D.length||!l.length;$('ctb').setAttribute('aria-label',dans&&chem.length>1?'Retour à '+chem.at(-2):'Retour au livre');$('cherche').hidden=ouvert||range1;$('add').hidden=fav||range1;$('orgb').hidden=!maison||!mien||!db||!F.length;$('ctr').hidden=!!neuf||!mien;$('cta').hidden=coche;
 for(const b of[$('orgb'),$('ctr')]){b.classList.toggle('p',org);b.querySelector('span').textContent=org?'Terminé':'Réorganiser';b.querySelector('.i').style.display=org?'none':''}
 $('seg').hidden=fav||ouvert||!F.length;$('seg').innerHTML=[['','Tout'],...Object.entries(PARTS).map(([k,v])=>[k,v[0],v[2]])].map(([k,n,i])=>`<button class="chip" data-h="${adresse(k)}" aria-pressed="${part===k}">${i?pic(i):''}${n}</button>`).join('');
 $('accueil').hidden=!maison||!F.length;{const z=rangee(maison&&!org&&part!=='marcel'&&part!=='marius'&&!!db);if(maison)vue=z}
 const foc=document.activeElement?.closest('#cols [data-gl]')?.closest('.cx').dataset;
 if(maison)$('cols').innerHTML=(part?[part]:Object.keys(PARTS)).map(p=>{const c=collections(p),fixe=c.length<2||c.some(x=>!x.moi);if(!c.length&&!part)return'';
  return`<h2 class="inter">${PARTS[p][0]}<small>${pl(c.reduce((n,x)=>n+x.l.length,0),'fiche')}</small></h2><div class="cg">${c.map(x=>carte({...x,fixe})).join('')}${db&&F.some(f=>f.projet===p&&!f.partage)?`<button class="cx neuf" data-neuf="${p}">${PLUS}<span>Nouvelle collection</span></button>`:''}</div>${c.length?'':'<p class="mut">Aucune fiche ici pour l\'instant.</p>'}`}).join('');
 if(foc)A('.cx',$('cols')).find(x=>x.dataset.p===foc.p&&x.dataset.c===foc.c)?.querySelector('[data-gl]')?.focus({preventScroll:true});
 $('grid').innerHTML=(enListe?[]:l).map(f=>{const c=style(f),lieu=neuf?clair(dos(f)):dans?segs(f).slice(chem.length).join(', '):clair(dos(f)),m=[lieu,PA?.role==='auteur'&&f.prive?'non partagée':PA?.role==='lecteur'&&!f.partage?'à moi':''].filter(Boolean).join(', '),x=coche&&!f.partage,s=sel.has(f.id);return`<div class="fiche${x&&s?' pris':''}" data-f style="${teint(c)}" data-id="${esc(f.id)}"><button${x?` aria-pressed="${s}"`:coche?' disabled':''}><span class="im">${f.vignette?`<img loading="lazy" alt="" src="${url(f.vignette)}">`:''}</span><span class="bas">${m?`<span class="c">${dans?'':pic(picF(f))}${esc(m)}</span>`:''}<h3>${esc(f.titre)}</h3></span></button>${x?`<span class="cc" aria-hidden="true">${OK}</span>`:coche?'':`<button class="co" aria-pressed="${!!f.fav}" aria-label="Favori : ${esc(f.titre)}">${COEUR}</button>`}</div>`}).join('')+(D.length?'':plusS);
 barre();
 $('favide').hidden=!(db&&fav&&!favs.length);
 if(db){$('etat').textContent=trouve&&!l.length?'Aucune fiche ne correspond à cette recherche.':'';$('drop').hidden=fav||ouvert||F.length>0}
 $('etat').hidden=!$('etat').textContent;choix();
}
function barre(){const n=sel.size;$('cbar').hidden=!n&&!neuf;$('cbn').textContent=n?pl(n,'fiche')+(n>1?' choisies':' choisie'):'Aucune fiche choisie';$('cbo').textContent=neuf?'Ranger ici':'Déplacer';$('cbo').disabled=!n}
$('fl').onclick=e=>{const b=e.target.closest('button');if(b)voir(b.dataset.id)};
$('cats').onclick=e=>{const b=e.target.closest('button');if(b){cat=b.dataset.c;livre()}};
$('q').oninput=livre;$('rech').onclick=$('dsz').onclick=e=>{const b=e.target.closest('[data-id]');if(b){posAcc=scrollY;voir(b.dataset.id)}};
/* Les filtres de l'accueil remplacent l'adresse au lieu de l'empiler. */
$('seg').onclick=e=>{const b=e.target.closest('[data-h]');if(b)location.replace(b.dataset.h)};
$('ctb').onclick=()=>{if(neuf){neuf=null;sel.clear();livre();scrollTo(0,posAcc)}else location.hash=chem.length>1?adresse(part,chem.slice(0,-1)):acc};
$('orgb').onclick=$('ctr').onclick=()=>{org=!org;sel.clear();livre()};
const sousD=()=>{posAcc=scrollY;baptise({m:'sneuf',p:part,dans:chem.join('/')})};
$('cte').onclick=()=>{if(chem.length)baptise({m:'edit',p:part,nom:chem.at(-1),ch:chem.length>1?[...chem]:undefined})};
$('grid').onclick=e=>{if(e.target.closest('.neuf'))return sousD();const b=e.target.closest('.fiche');if(!b)return;const f=F.find(x=>x.id===b.dataset.id);
 if(org||neuf){if(chem.length||neuf){if(f.partage)return;const s=!sel.has(f.id);s?sel.add(f.id):sel.delete(f.id);b.classList.toggle('pris',s);b.firstElementChild.setAttribute('aria-pressed',s);return barre()}}
 if(!e.target.closest('.co'))return voir(f.id);maj(f,{fav:!f.fav});A('.fiche').find(x=>x.dataset.id===f.id)?.querySelector('.co').focus({preventScroll:true})};

/* ---- réorganiser ---- */
/* Plusieurs fiches changent d'un coup : l'écran change tout de suite, les écritures suivent une par une. En cas d'échec, ce qui n'est pas écrit revient comme avant. */
let gel=0,dern=null,suite=Promise.resolve();const ENVOI=new Set;
const uneFois=s=>String(s??'').replace(/^(.{10,}) \1$/,'$1');
/* Une entrée sans titre ou sans partie n'est pas une fiche : elle ne doit pas empêcher le livre de s'ouvrir. */
function recu(s){if(gel){dern=s;return}const o=cur?.id;F=s.docs.map(x=>({...x.data(),id:x.id})).filter(f=>typeof f.titre==='string'&&Object.hasOwn(PARTS,f.projet));for(const f of F)if(f.infos)f.infos=uneFois(f.infos);for(const e of ENVOI){const f=F.find(f=>f.id===e.id);if(f)Object.assign(f,e.o)}
 // La fiche ouverte vient d'être retirée du livre : elle se ferme, sauf en pleine cuisine.
 if(o){const n=F.find(f=>f.id===o);if(n){const a=cur;cur=n;suitN(a,n)}else if($('dv').open&&!$('dc').open){const t=cur.titre;noter();cur=null;$('dv').close();toast(`« ${t} » n'est plus dans le livre.`)}}tout()}
function applique(L,dit){L=L.map(([f,o])=>[f.id,net(f,o)]).filter(([,o])=>Object.keys(o).length);const av=L.map(([id,o])=>{const f=F.find(f=>f.id===id),a=Object.fromEntries(Object.keys(o).map(k=>[k,f[k]]));Object.assign(f,o);return a});
 if(!L.length){livre();return Promise.resolve()}gel++;tout();
 return encours=suite=suite.then(async()=>{let n=0,ko;try{if(db.lot)await db.lot(L);else for(const[id,o]of L){await db.doc('fiches/'+id).update(o);n++}}catch(e){ko=e;L.slice(n).forEach(([id],i)=>{const f=F.find(f=>f.id===id);if(f)Object.assign(f,av[n+i])})}
  gel--;if(!gel&&dern){const s=dern;dern=null;recu(s)}else tout();if(ko)toast('Le rangement n\'est pas enregistré en entier : '+ko.message);else if(dit)toast(dit)})}
const place=(f,d)=>({dossier:d,...herite(f.projet,d.split('/')[0],d)});
const classe=(p,noms)=>applique(noms.flatMap((n,i)=>F.filter(f=>f.projet===p&&!f.partage&&segs(f)[0]===n).map(f=>[f,{rang:i+1}])));
const noms=g=>[...g.querySelectorAll('.cx[data-c]')].sort((a,b)=>a.style.order-b.style.order).map(c=>c.dataset.c);
$('doss').onclick=e=>{const c=e.target.closest('.cx');if(c&&'neuf'in c.dataset)return sousD();if(c&&e.target.closest('[data-ed]'))baptise({m:'edit',p:c.dataset.p,nom:c.dataset.c,ch:c.dataset.d.split('/')})};
$('cols').onclick=e=>{const b=e.target.closest('button'),c=e.target.closest('.cx');if(!c)return;if(!b){posAcc=scrollY;return}if('neuf'in b.dataset){posAcc=scrollY;baptise({m:'neuf',p:b.dataset.neuf})}else if('ed'in b.dataset)baptise({m:'edit',p:c.dataset.p,nom:c.dataset.c})};
/* Glisser : les cartes changent d'ordre à l'écran (order), sans quitter la page, pour que le doigt garde sa prise. */
$('cols').onpointerdown=e=>{const h=e.target.closest('[data-gl]');if(!h||e.button||tire)return;e.preventDefault();const c=h.closest('.cx'),g=c.parentNode,L=[...g.querySelectorAll('.cx[data-c]')],r=c.getBoundingClientRect(),dx=e.clientX-r.left,dy=e.clientY-r.top;let x=e.clientX,y=e.clientY;
 L.forEach((k,i)=>k.style.order=i);g.querySelector('.neuf').style.order=L.length;tire=true;c.classList.add('leve');
 const pose=()=>{c.style.transform='none';const o=L.find(k=>k!==c&&(b=>x>b.left&&x<b.right&&y>b.top&&y<b.bottom)(k.getBoundingClientRect()));
  if(o){const T=L.slice().sort((a,b)=>a.style.order-b.style.order),n=T.indexOf(o);T.splice(T.indexOf(c),1);T.splice(n,0,c);T.forEach((k,i)=>k.style.order=i)}
  const b=c.getBoundingClientRect();c.style.transform=`translate(${x-dx-b.left}px,${y-dy-b.top}px) rotate(-2deg)`};
 const bouge=e=>{if(e.pointerId!==id)return;x=e.clientX;y=e.clientY;pose()},id=e.pointerId;
 const defile=()=>{if(!tire)return;const v=y<100?-9:y>innerHeight-90?9:0;if(v){scrollBy(0,v);pose()}requestAnimationFrame(defile)};
 const fin=e=>{if(e.pointerId!==id)return;for(const[n,f]of[['pointermove',bouge],['pointerup',fin],['pointercancel',fin]])removeEventListener(n,f);tire=false;const p=c.dataset.p;if(e.type==='pointercancel')return livre();classe(p,noms(g))};
 addEventListener('pointermove',bouge);addEventListener('pointerup',fin);addEventListener('pointercancel',fin);pose();requestAnimationFrame(defile)};
$('cols').onkeydown=e=>{const h=e.target.closest('[data-gl]'),d={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[e.key];if(!h||!d)return;e.preventDefault();const c=h.closest('.cx'),{p,c:n}=c.dataset,L=collections(p).map(x=>x.nom),i=L.indexOf(n);if(!L[i+d])return;L.splice(i,1);L.splice(i+d,0,n);classe(p,L)};
/* Nom et couleur. m : edit (collection existante), neuf (on choisira les fiches ensuite), sel (reçoit les fiches cochées), sous (sous-dossier pour les fiches cochées). */
let nm=null;
function baptise(o){nm=o;const so=o.m==='edit'&&o.ch?.length>1,c=o.m!=='edit'||so?null:collections(o.p).find(c=>c.nom===o.nom);nm.pere=so?o.ch.slice(0,-1):o.m==='sous'||o.m==='sneuf'?o.dans.split('/'):null;nm.coul=c?.st?.[4]||'';nm.pic=o.m==='edit'?picoD(o.p,o.ch||[o.nom]):'';nm.ouv=o.m==='edit'?nm.nom:'';{const k=nm.pic||nomP(nm.p,[...(nm.pere||[]),nm.ouv]);nm.fam=k[0]&&k[0]!=='_'?PRODUITS.find(x=>x.n===k)?.f||'':FAMP.find(([,,l])=>Object.hasOwn(l,k))?.[0]||''}$('dkt').textContent=c?'Modifier la collection':so?'Modifier le sous-dossier':nm.pere?'Nouveau sous-dossier dans '+nm.pere.at(-1):'Nouvelle collection';$('dkn').value=o.m==='edit'?o.nom:'';$('dkc').hidden=!!nm.pere;
 $('dkp').innerHTML=[['',['Couleur habituelle']],...Object.entries(COULC)].map(([k,t])=>`<button type="button" data-k="${k}" aria-label="${k?t[0]:'Auto, couleur habituelle'}" title="${t[0]}" aria-pressed="${k===nm.coul}" ${k?`style="--x:${t[2]};--y:${t[1]}"`:'class="auto"'}>${k?OK:'Auto'}</button>`).join('');tableau();verifie();$('dk').showModal();$('dk').scrollTop=0;$('dkn').focus();$('dki').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})}
/* Tableau des pictogrammes : les traits fins, puis les produits de Saisons par famille. */
const FAMP=[['s','Sauces',{_s_blanche:"Sauce blanche",_s_brune:"Sauce brune",_s_tomate:"Sauce tomate",_s_verte:"Sauce verte",_s_chaude:"Émulsionnée chaude",_s_froide:"Émulsionnée froide",_s_meres:"Sauces mères",_s_jus:"Jus et fonds",_s_fumet:"Fumets",_s_bisque:"Bisques",_s_poisson:"Sauces de poisson",_s_huile:"Huiles et condiments",_s_olive:"Bouteille et olive",_s_herbes:"Huile aux herbes",_s_vinaigre:"Huilier et vinaigrier",_s_bocal:"Bocal de condiments",_s_mortier:"Mortier et pilon",_s_beurre:"Beurres",_s_roux:"Bases et liaisons"}],['','Cuisine',{_recettes:'Couverts',_m_poisson:"Poisson et citron",_m_saumon:"Pavé de saumon",_m_plat:"Poisson au plat",_m_cafe:"Café et croissant",_m_pancakes:"Pancakes",_m_tartine:"Tartine de confiture",_m_garniture:"Bol de garnitures",_m_frites:"Cornet de frites",_m_gratin:"Gratin",_m_vegetal:"Aubergine et tomate",_m_brocoli:"Brocoli",_m_fourchette:"Fourchette et feuilles",_m_confiture:"Confiture",_m_etiquette:"Confiture à étiquette",_m_piment:"Chutney au piment",_m_chutney:"Chutney",_base:'Bol',_pates:'Pâtes',_oeuf:'Œuf',_fromage:'Fromage',_viande:'Viande',_volaille:'Volaille',_mer:'Poisson',_legumes:'Carotte',_fruits:'Pomme',_c_patate:"Pommes de terre",_c_riz:"Riz et risottos",_c_tuile:"Tuile dentelle",_d_decor:"Assiette décorée",_d_epices:"Tuile aux épices",_d_dressee:"Tuile dressée",_d_triangles:"Triangles croustillants",_d_fleur:"Fleur et pousses",_c_herbe:"Herbes",_c_poele:"Cuisson à la poêle",_c_champi:"Champignons",_vins:'Verre à vin',_bulles:'Raisin',_couteau:'Couteau',_ustensile:'Spatule',_outils:'Fouet',_feu:'Flamme',_rechauffe:'Micro-ondes'}],['c','Charcuterie',{_v_planche:"Planche de charcuterie",_v_saucisson:"Saucisson",_v_jambon:"Jambon",_v_saucisse:"Saucisse",_v_boudin:"Boudin",_v_terrine:"Terrine",_v_ballottine:"Ballottine",_v_rillettes:"Rillettes",_v_foiegras:"Foie gras",_v_lard:"Lard",_c_terrine:"Pâtés en croûte",_c_farce:"Farces"}],['p','Pâtisserie',{_patisserie:'Gâteau',_pain:'Blé',_matin:'Croissant',_p_creme:"Crèmes",_p_pate:"Pâtes à foncer",_p_tarte:"Tartes",_p_choco:"Chocolat",_p_glace:"Glaces"}],['r','Repères',{_livre:'Livre',_favoris:'Cœur',_savoirs:'Ampoule',_note:'Carnet',_label:'Médaille',_marche:'Parcours',_chimie:'Fiole',_temperatures:'Thermomètre',_minuteurs:'Minuteur',_quantites:'Balance',_horloge:'Horloge',_eclat:'Étincelles',_saisons:'Feuille',_hiver:'Flocon',_printemps:'Fleur',_ete:'Soleil',_automne:'Arbre',_lune:'Lune'}]];
/* Ce que « Auto » donnera : le pictogramme du nom, sinon celui de sa catégorie ou du dossier qui le contient. */
const autoP=()=>{const c=[...(nm.pere||[]),lisNom()||nm.ouv||''],s=sans(c.at(-1)),x=STYLES.find(([q,r])=>q===nm.p&&r.source!=='(?:)'&&s&&r.test(s));return nomP(nm.p,c)||x?.[2][3]||(nm.pere?styleS(nm.p,nm.pere):styleD(nm.p,['']))[3]};
const metAuto=()=>{const b=$('dki').querySelector('.auto');if(b){const k=autoP();b.innerHTML=pic(k)+'<small>Auto</small>'}};
function tableau(){const F1=FAMP.find(([k])=>k===nm.fam);$('dkg').innerHTML=[...FAMP.slice(0,4),['l','Légumes'],['f','Fruits'],['m','Mer'],['v','Viandes'],FAMP[4]].map(([k,t])=>`<button type="button" class="chip" data-g="${k}" aria-pressed="${k===nm.fam}">${t}</button>`).join('');
 const L=F1?Object.entries(F1[2]):PRODUITS.filter(x=>x.f===nm.fam).map(x=>[x.n,x.n]).sort((a,b)=>a[0].localeCompare(b[0],'fr'));
 $('dki').innerHTML=`<button type="button" class="auto" data-i="" aria-label="Auto, d'après le nom" title="Automatique, d'après le nom" aria-pressed="${!nm.pic}"></button>`+L.filter(([k])=>Object.hasOwn(PIC,k)).map(([k,t])=>`<button type="button" data-i="${esc(k)}" aria-label="${esc(t)}" title="${esc(t)}" aria-pressed="${k===nm.pic}">${pic(k)}</button>`).join('');metAuto()}
const lisNom=()=>$('dkn').value.replace(/\//g,' ').replace(/\s+/g,' ').trim();
function verifie(){const n=lisNom(),L=nm.pere?sous(parmi(range(nm.p),nm.pere),nm.pere.length):collections(nm.p).map(c=>c.nom),j=L.find(x=>sans(x)===sans(n)&&!(nm.m==='edit'&&x===nm.nom));
 $('dko').disabled=!n;$('dke').textContent=!j?'':nm.m==='edit'?`« ${j} » existe déjà : les fiches seront réunies.`:/neuf/.test(nm.m)?`« ${j} » existe déjà : les fiches choisies y seront rangées.`:`« ${j} » existe déjà : les fiches y seront rangées.`;$('dko').textContent=nm.m==='edit'?(j?'Réunir':'Enregistrer'):/neuf/.test(nm.m)?'Choisir les fiches':'Ranger ici';return j}
$('dkn').oninput=()=>{verifie();metAuto()};$('dkx').onclick=()=>$('dk').close();
$('dkp').onclick=e=>{const b=e.target.closest('button');if(!b)return;nm.coul=b.dataset.k;A('button',$('dkp')).forEach(x=>x.setAttribute('aria-pressed',x===b))};
$('dkg').onclick=e=>{const b=e.target.closest('button');if(!b)return;nm.fam=b.dataset.g;tableau();$('dki').scrollTop=0;$('dkg').querySelector('[aria-pressed=true]').focus()};
$('dki').onclick=e=>{const b=e.target.closest('button');if(!b)return;nm.pic=b.dataset.i;A('button',$('dki')).forEach(x=>x.setAttribute('aria-pressed',x===b))};
$('dkf').onsubmit=e=>{e.preventDefault();const j=verifie(),n=j||lisNom(),{m,p,pic:pk}=nm;if(!n)return;$('dk').close();
 // Le dossier ouvert change de nom : on y reste, à sa nouvelle adresse.
 if(m==='edit'){const c=nm.ch||[nm.nom];if(part===p&&chem.length>=c.length&&c.every((x,i)=>chem[i]===x)){chem=[...c.slice(0,-1),n,...chem.slice(c.length)];history.replaceState(history.state,'',adresse(part,chem))}}
 if(m==='edit'&&nm.pere){const{pere,ch}=nm;return applique(parmi(F.filter(f=>f.projet===p),ch).filter(f=>!f.partage).map(f=>[f,{dossier:[...pere,n,...segs(f).slice(ch.length)].join('/'),pics:metP(f.pics,ch.length-1,j?picoD(p,[...pere,n]):pk)}]),j?`Réunies dans « ${n} »`:'Sous-dossier enregistré')}
 if(m==='edit'){const l=F.filter(f=>f.projet===p&&segs(f)[0]===nm.nom),h=j?herite(p,j):{coul:nm.coul||null},k=j?picoD(p,[j]):pk;delete h.pics;return applique(l.map(f=>[f,{pics:metP(f.pics,0,k),...(n!==nm.nom?{dossier:[n,...segs(f).slice(1)].join('/')}:{}),...h}]),j?`Réunies dans « ${n} »`:'Collection enregistrée')}
 if(m==='neuf'||m==='sneuf'){neuf={p,nom:m==='sneuf'?nm.dans+'/'+n:n,coul:j||m==='sneuf'?'':nm.coul,pic:j?'':pk};sel.clear();livre();return scrollTo(0,0)}
 range2(m==='sous'?nm.dans+'/'+n:n,j||m==='sous'?null:nm.coul,j?'':pk)};
/* Range les fiches cochées dans le dossier d. */
function range2(d,coul,pk){const l=F.filter(f=>sel.has(f.id)&&!f.partage),n=l.length;sel.clear();return applique(l.map(f=>[f,{...place(f,d),...(coul?{coul}:{}),...(pk?{pics:metP(picsD(f.projet,d),d.split('/').length-1,pk)}:{})}]),pl(n,'fiche')+(n>1?' rangées':' rangée')+' dans « '+clair(d)+' »')}
$('cbo').onclick=()=>{if(neuf){const{nom,coul,pic}=neuf;neuf=null;range2(nom,coul,pic);return scrollTo(0,posAcc)}
 const l=F.filter(f=>sel.has(f.id)),ch=chemins(part);$('dmt').textContent='Déplacer '+pl(l.length,'fiche');
 $('dml').innerHTML=collections(part).map(c=>[c.nom,...ch.filter(d=>d.startsWith(c.nom+'/'))].map((d,i)=>{const la=l.every(f=>segs(f).join('/')===d),n=d.split('/').length-1;return`<button data-d="${esc(d)}"${la?' disabled':''} style="padding-left:${16+n*24}px">${i?'<i></i>':picC(c.st)}<span>${esc(d.split('/').pop())}</span>${la?'<small>ici</small>':''}</button>`}).join('')).join('')+`<button data-n="sous">${PLUS}<span>Nouveau sous-dossier dans ${esc(chem.at(-1))}</span></button><button data-n="sel">${PLUS}<span>Nouvelle collection</span></button>`;$('dm').showModal();$('dm').querySelector('.db').scrollTop=0};
$('dmx').onclick=()=>$('dm').close();
$('dml').onclick=e=>{const b=e.target.closest('button');if(!b)return;$('dm').close();if(b.dataset.d)range2(b.dataset.d);else baptise({m:b.dataset.n,p:part,dans:chem.join('/')})};

/* ---- lecture d'une fiche ---- */
/* Une fiche ouverte occupe une étape de l'historique : le bouton Retour la ferme, sans changer la page derrière. */
let jeton=0;if(history.state?.fiche||history.state?.cuisine||history.state?.base)history.replaceState(null,'');addEventListener('popstate',()=>{if($('dv').open&&history.state?.fiche!==jeton){if($('dalg').open)$('dalg').close();$('dv').close()}});
/* L12. Fiches de base : « 350 ml de sauce béchamel (voir sa fiche) » mène à la fiche Sauce béchamel, si elle est dans le livre. Le titre entier doit être dans la ligne ; « sauce » peut manquer si le reste suffit à la reconnaître. */
const motsT=t=>sans(t).replace(/[^a-z0-9]+/g,' ').trim().split(' ').map(m=>m.length>3?m.replace(/[sx]$/,''):m).join(' ');
const nomsB=f=>{const t=motsT(titreN(f.titre)),c=t.replace(/^sauce /,'');return[t,...(c!==t&&(c.includes(' ')||c.length>7)?[c]:[])].filter(x=>x.length>4)};
function baseDe(txt,sauf){const l=' '+motsT(String(txt))+' ',seule=q=>{const L=q?F.filter(f=>f.projet==='maurice'&&f.id!==sauf&&f.pdf&&q(' '+motsT(titreN(f.titre))+' ')):[];return L.length===1?L[0]:null};let m=null,n=0;for(const f of F){if(f.projet!=='maurice'||f.id===sauf||!f.pdf)continue;for(const x of nomsB(f))if(x.length>n&&l.includes(' '+x+' ')){m=f;n=x.length}}if(m)return m;
 const a=String(txt).match(/^(.{4,}?)\s*\(voir (?:sa|la) fiche\)/i),b=String(txt).match(/fiche (?:du |de la |de l['’]|des )(\p{L}{4,})/iu);return(a&&seule(t=>t.startsWith(' '+motsT(a[1])+' ')))||(b&&seule(t=>t.includes(' '+motsT(b[1])+' ')))||null}
/* Les remarques en phrase (« Temps indiqué hors préparation de la mayonnaise. ») ne comptent pas. */
const basesDe=f=>{const o=new Map;if(f?.projet==='maurice')for(const r of lignes(f.ingredients||'')){if(r.v==null&&!(r.no&&/fiche/i.test(r.no)))continue;const b=baseDe(r.nom||r.no,f.id);if(b)o.set(b.id,b)}return[...o.values()]};
const lienB=(txt,sauf,h)=>{const b=baseDe(txt,sauf);return b?`<button type="button" class="lf" data-base="${esc(b.id)}" aria-label="${esc(txt)} : ouvrir la fiche ${esc(b.titre)}">${h}</button>`:h};
const rangB=f=>{const l=basesDe(f);return l.length?`<b>${l.length>1?'Fiches de base':'Fiche de base'}</b>`+l.map(b=>`<button type="button" class="b" data-base="${esc(b.id)}">${pic(picF(b))}<span>${esc(b.titre)}</span></button>`).join(''):''};
/* Elle s'ouvre par-dessus : la recette, ses quantités et l'étape en cours ne bougent pas. Le bouton Retour la ferme aussi. */
async function ouvreB(id){const f=F.find(x=>x.id===id);if(!f||$('dbs').open)return;$('dbs').dataset.id=id;peint($('dbs'),style(f));pose($('bsi'),picF(f));$('bst').textContent=f.titre;$('bsp').textContent='Chargement de la fiche…';$('dbs').showModal();$('dbs').scrollTop=0;devant();history.pushState({...history.state,base:1},'');
 let d;const la=()=>$('dbs').open&&$('dbs').dataset.id===id;try{d=await ouvrir(await octets(f));const cs=[];for(let i=1;i<=d.numPages;i++){const c=await dessine(await d.getPage(i),Math.min(1800,Math.max(1200,900*devicePixelRatio)));c.setAttribute('role','img');c.setAttribute('aria-label',f.titre+', page '+i);cs.push(c)}if(la())$('bsp').replaceChildren(...cs)}catch(e){if(la())$('bsp').textContent='La fiche ne s\'affiche pas : '+e.message}finally{ferme(d)}}
$('bsx').onclick=()=>$('dbs').close();$('dbs').onclose=()=>{$('bsp').replaceChildren();if(history.state?.base)history.back()};
addEventListener('popstate',()=>{if($('dbs').open&&!history.state?.base)$('dbs').close()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-base]');if(b){e.preventDefault();ouvreB(b.dataset.base)}});
const noter=()=>{const v=$('vn').value;if(cur&&v!==(cur.note||''))return maj(cur,{note:v})};
/* La note s'enregistre pendant la frappe, quand l'appli passe à l'arrière-plan, et avant la fermeture (SAPERE_FIN, appelé par main.js). */
let frappe,encours;$('vn').oninput=()=>{clearTimeout(frappe);frappe=setTimeout(noter,600);hautN()};
/* La note est en haut de la fiche : quatre lignes au plus, « Voir la suite » au-delà, pour que « Cuisiner » reste à l'écran. b n'apparaît que si le texte dépasse. */
const hautN=()=>{const t=$('vn');t.style.height='auto';t.style.height=t.scrollHeight+4+'px'};
const coupeN=(p,b,o)=>{p.classList.toggle('cl',!o);b.hidden=!o&&p.scrollHeight<=p.clientHeight+2;b.textContent=o?'Réduire':'Voir la suite';b.setAttribute('aria-expanded',!!o)};
function montreN(ecrit){const v=$('vn').value.trim(),z=$('vno');z.hidden=!v&&!ecrit;$('vna').hidden=!z.hidden;$('vn').hidden=!ecrit;$('vnt').hidden=!!ecrit;$('vnm').textContent=ecrit?'Terminé':'Modifier';$('vnm').setAttribute('aria-label',ecrit?'Terminé, fermer la note':'Modifier la note');
 if(ecrit){$('vnp').hidden=true;hautN();const t=$('vn');t.focus({preventScroll:true});t.setSelectionRange(t.value.length,t.value.length)}else{$('vnt').textContent=v;coupeN($('vnt'),$('vnp'))}}
$('vna').onclick=()=>montreN(true);$('vnm').onclick=()=>{const e=$('vn').hidden;if(!e)noter();montreN(e);if(!e)($('vno').hidden?$('vna'):$('vnm')).focus({preventScroll:true})};
$('vnp').onclick=()=>coupeN($('vnt'),$('vnp'),$('vnt').classList.contains('cl'));$('k-np').onclick=()=>coupeN($('k-nt'),$('k-np'),$('k-nt').classList.contains('cl'));
/* La fiche ouverte vient de changer sur l'autre appareil. Une note en cours de frappe n'est jamais remplacée : ce qui arrive s'y ajoute. */
function suitN(a,n){if(!$('dv').open)return;const av=a.note||'',ap=n.note||'',t=$('vn');$('vf').textContent=n.fav?'Retirer des favoris':'Mettre en favori';if(av===ap)return;const v=t.value,d=t.selectionStart,e=t.selectionEnd;t.value=v===av?ap:JUMEAU.fusion(av,v,ap);if(t.hidden)montreN();else{t.setSelectionRange(d,e);hautN()}if($('dc').open&&!$('k-no').hidden)rappelN(n)}
/* Rappel dans la mise en place. La note en cours de frappe compte, même pas encore enregistrée. */
const rappelN=f=>{const v=String((f&&cur?.id===f.id?$('vn').value:f?.note)||'').trim();$('k-no').hidden=!v;$('k-nt').textContent=v;if(v)coupeN($('k-nt'),$('k-np'))};
addEventListener('resize',()=>{if($('dv').open&&!$('vnt').hidden&&$('vnt').classList.contains('cl'))coupeN($('vnt'),$('vnp'));if($('dc').open&&!$('k-no').hidden&&$('k-nt').classList.contains('cl'))coupeN($('k-nt'),$('k-np'))});addEventListener('visibilitychange',()=>{if(document.hidden)noter()});
window.SAPERE_FIN=async()=>{document.activeElement?.blur?.();if(CU?.bout&&!CU.garde&&texteR()){CU.garde=true;await gardeR(CU.id,texteR())}noter();await encours};
async function voir(id){const f=F.find(x=>x.id===id);if(!f)return;noter();cur=f;$('dv').scrollTop=0;{const i=vue.indexOf(id);$('vp').disabled=i<1;$('vs').disabled=i<0||i>=vue.length-1}$('vt').textContent=f.titre;peint($('dv'),style(f));pose($('vi'),picF(f));$('vn').value=f.note||'';$('vf').textContent=f.fav?'Retirer des favoris':'Mettre en favori';$('va').hidden=f.projet!=='maurice';$('vd').hidden=!dl;$('ve').hidden=!!f.partage;$('vq').hidden=PA?.role!=='auteur';$('vq').textContent=f.prive?'Partager cette fiche':'Ne pas partager';$('pages').textContent='Chargement de la fiche…';allergenes(f);boutons(f);{const h=rangB(f);$('vb').innerHTML=h;$('vb').hidden=!h}if(!$('dv').open){$('dv').showModal();jeton=Date.now();history.pushState({fiche:jeton},'')}montreN();
 let d;try{d=await ouvrir(await octets(f));const cs=[];for(let i=1;i<=d.numPages;i++)cs.push(await dessine(await d.getPage(i),Math.min(1800,Math.max(1200,900*devicePixelRatio))));if(cur?.id===id){$('pages').replaceChildren(...cs);cs.forEach((c,i)=>{c.setAttribute('role','img');c.setAttribute('aria-label',f.titre+', page '+(i+1))})}
  if(f.projet==='maurice'){const R=await lisEtapes(f,d).catch(()=>null);if(cur?.id===id)boutons(f,R)}}
 catch(e){if(cur?.id===id){$('vcu').hidden=true;$('pages').textContent='La fiche ne s\'affiche pas : '+e.message}}finally{ferme(d)}}
const maj=(f,o)=>encours=(async()=>{const av=Object.fromEntries(Object.keys(o).map(k=>[k,f[k]]));Object.assign(f,o);const en={id:f.id,o};ENVOI.add(en);livre();sommaire();try{const r=await db.doc('fiches/'+f.id).update(o,'note'in o?av.note||'':undefined);ENVOI.delete(en);const g=F.find(x=>x.id===f.id);if(g&&'note'in o&&typeof r?.note==='string'&&r.note!==o.note&&g.note===o.note){const a={...g};g.note=r.note;if(cur?.id===g.id)suitN(a,g)}}catch(e){ENVOI.delete(en);for(const g of new Set([f,F.find(x=>x.id===f.id)]))if(g)for(const k in o)if(g[k]===o[k])g[k]=av[k];livre();if(cur?.id===f.id){$('vf').textContent=cur.fav?'Retirer des favoris':'Mettre en favori';$('vq').textContent=cur.prive?'Partager cette fiche':'Ne pas partager';allergenes(cur)}toast('Modification non enregistrée : '+e.message)}})();
$('vx').onclick=()=>$('dv').close();
const pas=d=>{const i=vue.indexOf(cur?.id)+d;if(cur&&vue[i])voir(vue[i])};$('vp').onclick=()=>pas(-1);$('vs').onclick=()=>pas(1);
$('dv').onkeydown=e=>{if(/TEXTAREA|INPUT/.test(e.target.tagName))return;if(e.key==='ArrowLeft')pas(-1);if(e.key==='ArrowRight')pas(1)};
$('dv').onclose=()=>{noter();cur=null;$('pages').replaceChildren();if(jeton&&history.state?.fiche===jeton)history.back();jeton=0};
$('vf').onclick=()=>{maj(cur,{fav:!cur.fav});$('vf').textContent=cur.fav?'Retirer des favoris':'Mettre en favori'};
$('vd').onclick=async()=>{const f=cur;try{await dl.save({filename:f.fichier||'Fiche.pdf',data:new Blob([await octets(f)],{type:'application/pdf'})})}catch(e){toast('Téléchargement annulé')}};
$('va').onclick=()=>{const f=cur;$('dv').close();location.hash='outils/quantites';charge(f)};
$('ve').onclick=()=>{const f=cur;$('dv').close();pend=[{...f,edit:true}];revue()};

/* ---- allergènes ---- */
/* Les 14 allergènes de l'annexe II du règlement (UE) n° 1169/2011. Sapere les cherche dans la liste d'ingrédients de la fiche.
   Champ facultatif alg d'une fiche, posé quand l'auteur vérifie : o, présents ; n, écartés. Un allergène repéré qui n'est ni dans l'un ni dans l'autre est à vérifier. */
const ALG=[['gluten','Gluten',/\bfarines?\b(?! (?:de|d')\s?(?:riz|mais|sarrasin|pois|lentilles?|chataignes?|coco|soja|manioc|teff|millet))|\b(?:ble|seigle|orge|avoine|epeautre|petit epeautre|kamut|boulgour|couscous|chapelure|panko|malt|levain|bieres?|brioches?|biscuits?|speculoos|baguettes?|spaghettis?|tagliatelles?|macaronis?|lasagnes?|seitan|vermicelles?)\b|\bpains?\b|(?<!sucre )\bsemoule\b(?! de mais)|\bpates? (?:brisee|sablee|sucree|feuilletee|filo|phyllo|a choux?|a pate|a pain|a pizza|fraiches|seches)|\ben croute\b/],
['crustaces','Crustacés',/\b(?:crustaces?|carapaces?|crevettes?|gambas|homards?|langoustes?|langoustines?|crabes?|tourteaux?|ecrevisses?|araignees? de mer|etrilles?|bisque)\b/],
['oeufs','Œufs',/\b(?:oeufs?|ovoproduits?|mayonnaise|meringues?)\b/],
['poissons','Poissons',/\b(?:poissons?|saumon|truite|cabillaud|morue|merlu|merlan|colin|lieu (?:noir|jaune)|bar|loup de mer|daurades?|dorades?|soles meuniere|filets? de sole|turbot|barbue|lotte|baudroie|thon|sardines?|maquereaux?|anchois|harengs?|haddock|eglefin|rougets?|espadon|raie|sandre|brochet|saint-pierre|limande|carrelet|congre|nuoc-?mam|worcestershire|sauce anglaise|surimi|tarama)\b/],
['arachides','Arachides',/\b(?:arachides?|cacahuetes?)\b/],
['soja','Soja',/\b(?:soja|tofu|miso|edamames?|tamari|shoyu|tempeh)\b/],
['lait','Lait',/\blaits?\b(?! (?:de|d')\s?(?:coco|amandes?|soja|avoine|riz|noisettes?))|\bbeurres?\b(?! (?:de|d')\s?(?:cacao|cacahuetes?|arachides?))|\bcremes?\b(?! (?:de|d')\s?(?:marrons?|cassis|coco|soja|riz|avoine|tartre))|\b(?:fromages?|parmesan|chevre|gruyere|comte|beaufort|emmental|mozzarella|mascarpone|ricotta|roquefort|bleu d'auvergne|cheddar|feta|pecorino|cantal|reblochon|camembert|brie|cream cheese|yaourts?|yogourts?|babeurre|lactose|faisselle|petit-suisse|ghee)\b/],
['coques','Fruits à coque',/\bamandes?\b|\bnoisettes?\b(?<!beurre noisettes?)(?<!pommes? noisettes?)|\bnoix\b(?! (?:de|d')\s?(?:muscade|coco|saint|veau|jambon|beurre|boeuf|porc|ris))|\b(?:cajou|pecan|pistaches?|macadamia|pralines?|pralin|gianduja|massepain|frangipane|fruits a coques?)\b/],
['celeri','Céleri',/\bceleris?(?:-raves?)?\b/],['moutarde','Moutarde',/\bmoutardes?\b/],['sesame','Sésame',/\b(?:sesame|tahin[ei]?|gomasio|houmous)\b/],
['sulfites','Sulfites',/\b(?:sulfites?|vins?|vinaigres?|porto|sauternes|madere|marsala|xeres|vermouth|cidre|champagne|cremant|abricots secs|raisins secs|fruits secs)\b/],
['lupin','Lupin',/\blupins?\b/],['mollusques','Mollusques',/\b(?:mollusques?|huitres?|palourdes?|saint-jacques|calamars?|calmars?|encornets?|poulpes?|seiches?|bulots?|bigorneaux?|petoncles?|escargots?|couteaux de mer|moules (?:de bouchot|marinieres?|fraiches))\b|\b(?:kg|g|l|litres?) de moules\b/]];
/* Produits composés : leur étiquette peut cacher d'autres allergènes. */
const COMPO=[['chair à saucisse',/chair a saucisse/],['saucisse',/(?<!chair a )saucisses?\b/],['merguez',/merguez/],['chorizo',/chorizo/],['jambon',/\bjambon/],['bouillon',/\bbouillons?\b/],['fond',/\bfonds? (?:de (?:veau|volaille)|brun|blanc)/],['fumet',/\bfumet\b/],['chocolat',/\bchocolat/],['mélange d\'épices',/(?:quatre|cinq)-epices|\bcurry\b/],['levure chimique',/levure chimique/],['pesto',/\bpesto\b/],['colorant',/\bcolorants?\b/]];
/* Uniquement la liste d'ingrédients, demandé par Arthur : ni le titre, ni les étapes, ni les conseils. Un second encadré de quantités (« Dorure et gelée »), placé avant « Matériel », en fait partie. */
const listeI=f=>{const L=(f.texte||'').split('\n'),a=L.findIndex(l=>/^ingrédients/i.test(l)),m=L.findIndex(l=>/^matériel/i.test(l));return a>=0&&m>a?L.slice(a+1,m).join(' '):''};
const texteA=f=>sans([f.ingredients,listeI(f)].filter(Boolean).join(' ')).replace(/\s+/g,' ').replace(/blancs? de poireaux?|sole et voute|gout de noisettes?|couleur noisette|sans [a-z]+(?: ni [a-z]+)?/g,' ');
const lusA=f=>{const t=texteA(f);return ALG.filter(a=>a[2].test(t)).map(a=>a[0])};
/* Allergènes venus des fiches de base citées dans la liste (« Sauce mayonnaise (voir sa fiche) ») : pour chacun, le titre de la fiche. vus évite de tourner en rond. */
const herites=(f,vus=new Set)=>{const o=new Map;vus=new Set(vus).add(f.id);for(const b of basesDe(f))if(!vus.has(b.id))for(const k of bilan(b,vus).tous)if(!o.has(k))o.set(k,b.titre);return o};
const repere=(f,vus)=>{const l=new Set([...lusA(f),...herites(f,vus).keys()]);return ALG.map(a=>a[0]).filter(k=>l.has(k))},nomsA=l=>ALG.filter(a=>l.includes(a[0])).map(a=>a[1]);
function bilan(f,vus){const r=repere(f,vus),o=f.alg?.o||[],n=f.alg?.n||[],neufs=r.filter(k=>!o.includes(k)&&!n.includes(k)),i=sans(f.ingredients||'').replace(/\s+/g,' ');return{vu:!!f.alg,tous:ALG.map(a=>a[0]).filter(k=>o.includes(k)||neufs.includes(k)),neufs:f.alg?neufs:[],compo:COMPO.filter(c=>c[1].test(i)).map(c=>c[0]).slice(0,5)}}
/* « Moutarde : par la fiche Sauce mayonnaise. » Seulement ce que la liste de la recette ne dit pas elle-même. */
const originesA=(f,tous)=>{const p=lusA(f),g=new Map;for(const[k,t]of herites(f))if(tous.includes(k)&&!p.includes(k))(g.get(t)||g.set(t,[]).get(t)).push(k);return[...g].map(([t,l])=>` ${nomsA(l).join(', ')} : par la fiche « ${t} ».`).join('')};
function allergenes(f){const m=f.projet==='maurice';$('alg').hidden=!m;if(!m)return;const b=bilan(f),sien=!f.partage;$('algt').textContent=b.vu&&!b.neufs.length?'Allergènes':'Allergènes repérés';$('algl').innerHTML=nomsA(b.tous).map(n=>`<span>${n}</span>`).join('');
 $('algp').textContent=(b.vu?b.neufs.length?`${nomsA(b.neufs).join(', ')} : repéré depuis la dernière vérification, à contrôler.`:sien?'Vérifiés par vous.':'Vérifiés par l\'auteur du livre.':b.tous.length?'Lus dans la liste d\'ingrédients. À vérifier avant de servir.':'Aucun repéré dans la liste d\'ingrédients. Il peut y en avoir quand même : à vérifier avant de servir.')+originesA(f,b.tous)+(b.compo.length?` Regardez aussi l'étiquette : ${b.compo.join(', ')}.`:'');
 $('algb').hidden=!sien;$('algb').textContent=b.vu&&!b.neufs.length?'Modifier':'Vérifier et confirmer';$('algb').classList.toggle('p',false)}
let fa=null;$('algb').onclick=()=>{fa=cur;if(!fa)return;const b=bilan(fa),r=repere(fa);$('dal').innerHTML=ALG.map(([k,n])=>`<button type="button" class="chip" data-k="${k}" aria-pressed="${b.tous.includes(k)}">${n}${r.includes(k)?'<small>repéré</small>':''}</button>`).join('');$('dalg').showModal()};
$('dal').onclick=e=>{const b=e.target.closest('button');if(b)b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true')};$('dalx').onclick=()=>$('dalg').close();
$('dalo').onclick=()=>{const f=F.find(x=>x.id===fa?.id);if(!f)return $('dalg').close();const o=A('[aria-pressed=true]',$('dal')).map(b=>b.dataset.k),n=repere(f).filter(k=>!o.includes(k));maj(f,{alg:{o,n}});$('dalg').close();if(cur?.id===f.id)allergenes(cur);toast('Allergènes enregistrés')};

/* ---- import ---- */
/* Une ligne qui finit par « environ », « de » ou une virgule se poursuit sur la suivante. */
const PENDANT=/(?:(?:soit|de|à|compter|,) environ|[\s(](?:soit|de|du|des|d['’]|à|au|aux|et|ou|en|avec|pour|par|sur|dans|le|la|les|un|une)|[,(])$/i;
const propre=s=>s.replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu,'').replace(/[\s\u00a0\u202f]+/g,' ').trim();
/* Lignes d'un PDF, avec leur place et la hauteur de leurs lettres. */
async function extrait(d){const p1=await d.getPage(1),H=p1.getViewport({scale:1}).height,lig=[];
 for(let i=1;i<=d.numPages;i++){const tc=await(i===1?p1:await d.getPage(i)).getTextContent();let l=null;
  for(const t of tc.items){if(!t.str){if(t.hasEOL)l=null;continue}const y=H-t.transform[5],h=Math.hypot(t.transform[2],t.transform[3]);if(!t.str.trim()&&!l)continue;
   if(!l||Math.abs(l.y-y)>3){l={s:'',y,h:0,i};lig.push(l)}l.s+=t.str;if(t.str.trim())l.h=Math.max(l.h,h);if(t.hasEOL)l=null}}return{p1,H,lig}}
/* Encadré « Matériel », et encadrés de quantités placés entre les ingrédients et lui (« Dorure et gelée »). Les réglages du four (« 180 °C », « Cuisson : … ») n'en sont pas. */
async function materiel(d){const L=(await extrait(d)).lig.map(l=>({...l,s:propre(l.s)})).filter(l=>l.s),m=L.findIndex(l=>/^matériel/i.test(l.s));if(m<0)return{mat:[],plus:''};const T=L[m].h-.3,o=[],mixte=/^matériel$/i.test(L[m+1]?.s||'');
 for(const l of L.slice(m+(mixte?2:1))){const s=l.s;if(l.h>=T||mixte&&/^(feu|four|cuisson|températures?|conservation|repos|service)( et \p{L}+)?$/iu.test(s))break;o.length&&(/^[\p{Ll}(]/u.test(s)||PENDANT.test(o.at(-1)))?o[o.length-1]+=' '+s:o.push(s)}
 const mat=o.filter(s=>!/\s:\s|°C|\bTh\./.test(s)).flatMap(s=>s.length>75?s.split(/,\s+/):[s]).map(s=>s.replace(/\.$/,'').trim()).filter(Boolean).map(s=>s[0].toUpperCase()+s.slice(1));
 const a=L.findIndex(l=>/^ingrédients/i.test(l.s)),p=[];if(a>=0&&a<m){let q=null;for(const l of L.slice(a+1,m))if(l.h>=T){q=[l.s];p.push(q)}else if(q)PENDANT.test(q.at(-1))&&q.length>1||/^\p{Ll}/u.test(l.s)&&q.length>1?q[q.length-1]+=' '+l.s:q.push(l.s)}
 return{mat,plus:p.filter(q=>q.filter(s=>/^[\d½¼]/.test(s)).length>=2).map(q=>q[0]+' :\n'+q.slice(1).join('\n')).join('\n')}}
async function lire(file){
 const buf=await file.arrayBuffer(),d=await ouvrir(buf);try{const{p1,H,lig}=await extrait(d);
 lig.forEach(l=>l.s=propre(l.s));const L=lig.filter(l=>l.s),haut=L.filter(l=>l.i===1&&l.y<H*.25),mx=Math.max(0,...haut.map(l=>l.h)),ti=haut.filter(l=>l.h>mx-1);
 const titre=[...new Set(ti.map(l=>l.s.replace(/^(.{4,}) \1$/,'$1')))].join(' ')||file.name.replace(/\.pdf$/i,'').replace(/[_-]+/g,' '),ty=ti[0]?.y??0,ty2=ti.at(-1)?.y??0;
 const pas=haut.filter(l=>l.y<ty-4).map(l=>l.s).join(' '),infos=uneFois(haut.filter(l=>l.y>ty2+4&&l.y<ty2+30&&l.h<mx-2).map(l=>l.s).join(' '));
 const texte=L.map(l=>l.s).join('\n').slice(0,40000);
 // Le bandeau est en capitales espacées : le PDF rend « C U I S I N E », sans vraie séparation entre les mots.
 const mots=pas.split(' '),esp=mots.length>3&&pas.replace(/ /g,'').length/mots.length<2.6,lettres=x=>sans(x).replace(/[^a-z]/g,''),k=(esp?pas.replace(/ /g,''):pas).toLowerCase(),kl=lettres(k);
 const projet=/inform|savoir|^infos?/.test(kl)?'marcel':/^vins?($|[^a-z])/.test(sans(k))?'marius':/cuisine|patiss|boulang|petitdej|recette|^sauce/.test(kl)?'maurice':/lexique du métier[\s\S]*sources\s*:/i.test(texte)?'marcel':'maurice';
 let c=k.split(esp?/[–—·|-]/:/\s+[–—·|-]\s*|\s*[–—·|]\s+/).filter(x=>x.trim()).pop()?.trim()||'';
 if(k.includes('petit')&&/dej/.test(kl))c='petit-déjeuner';
 // « SAUCES – ÉMULSIONS FROIDES » : la famille reste écrite dans la catégorie, sinon « Poisson » ou « Tomate » seuls ne diraient plus que c'est une sauce.
 if(/^sauce/.test(kl)){const f=FAMS.find(x=>x[0].test(kl));c=f?'sauces – '+f[1]:/^sauces?$/.test(kl)?'sauces':'sauces – '+c}
 c=[...F.map(f=>f.categorie),...CATS].find(x=>x&&lettres(x)===lettres(c))||(c&&c[0].toUpperCase()+c.slice(1));
 let ingredients='';const a=L.findIndex(l=>/^ingrédients/i.test(l.s));
 if(projet!=='marius'&&a>=0){const o=[];for(const l of L.slice(a+1)){if(l.h>=L[a].h-.3)break;if(o.length&&PENDANT.test(o.at(-1))){o[o.length-1]+=' '+l.s;continue}/^\d|^[½¼]/.test(l.s)||!o.length?o.push(l.s):/^[A-ZÉÈÀŒ]/.test(l.s)?o.push(l.s):o[o.length-1]+=' '+l.s}ingredients=o.join('\n')}
 // Fiche sans encadré « Ingrédients » (« Poisson et purée », « Sauce vierge »…) : ce sont les encadrés placés avant « Matériel ».
 const mt=L.findIndex(l=>/^matériel/i.test(l.s));if(!ingredients&&projet==='maurice'&&mt>0){const T=L[mt].h-.3,o=[],i0=L.findIndex((l,i)=>i<mt&&l.y>ty2+30&&l.h>=T);if(i0>=0)for(let i=i0;i<mt;i++){const s=L[i].s,ti=L[i].h>=T;if(ti||/^\p{Lu}[^\d]*$/u.test(s)&&/^\d/.test(L[i+1]?.s||'')&&(i===i0+1||L[i-1].h<T))o.push(s+' :');else if(/^[\d½¼\p{Lu}]/u.test(s)||!o.length)o.push(s);else o[o.length-1]+=' '+s}if(o.some(l=>/^\d/.test(l)))ingredients=o.join('\n')}
 const cv=await dessine(p1,420);let pj=projet;if(!/cuisine|patiss|boulang|petitdej|recette|inform|savoir|^sauce|^infos?|^vins?/.test(kl)){const b=couleurB(cv);/* La couleur seule ne range jamais dans Vins une fiche dont le bandeau se lit : l'olive et le corail des sauces ressemblent aux vins blancs et rosés. */if(b&&!(b[0]==='marius'&&kl)){pj=b[0];if(b[1]&&style({projet:'maurice',categorie:c})[3]==='_recettes')c=b[1]}}
 const vig=await new Promise(r=>cv.toBlob(r,'image/jpeg',.85));
 return{fichier:file.name,blob:new Blob([buf],{type:'application/pdf'}),vig,projet:pj,categorie:c,titre,infos,texte,ingredients,pages:d.numPages}}finally{ferme(d)}}
/* Dossier proposé : celui qui est ouvert, sinon un dossier existant du même nom que la catégorie. */
const chemins=p=>[...new Set(F.filter(f=>f.projet===p).flatMap(f=>{const s=segs(f);return s.map((_,i)=>s.slice(0,i+1).join('/'))}))].sort((a,b)=>a.localeCompare(b,'fr'));
/* Une fiche remplacée reste dans son dossier. */
/* Sinon, la place se devine d'après le titre, les ingrédients et la catégorie, comparés aux noms des dossiers et aux fiches qu'ils contiennent. Un dossier n'est proposé que s'il se détache nettement ; sinon, on demande. */
const VIDES=new Set('les des une aux avec sans pour par sur dans chez base technique realiser maison environ gros gousse feuille kilo gramme litre cuillere soupe cafe sel fin poivre eau moulin table'.split(' '));
/* « pâté » et « pâte » ne sont pas le même mot : le é final est gardé. */
const motsD=t=>(sans((t||'').normalize('NFC').replace(/[éÉ](?=s?(?!\p{L}))/gu,'ee')).match(/[a-z]{3,}/g)||[]).map(m=>m.length>3?m.replace(/[sx]$/,''):m).filter(m=>!VIDES.has(m));
function devine(p){const L=F.filter(f=>f.projet===p.projet&&dos(f));if(!L.length)return'';const df={},sac=f=>{const m={};for(const w of motsD(f.titre))m[w]=2;for(const l of(f.ingredients||'').split('\n').slice(0,12))for(const w of motsD(l))m[w]??=.7;return m},S=L.map(sac),P=sac(p);for(const m of S)for(const w in m)df[w]=(df[w]||0)+1;
 const idf=w=>Math.log((L.length+1)/(df[w]||.5)),norme=m=>Math.sqrt(Object.entries(m).reduce((n,[w,v])=>n+(v*idf(w))**2,0))||1,NP=norme(P),k=sans(p.categorie||''),memec=L.filter(f=>sans(f.categorie||'')===k).length,R=[];
 const ti=new Set(motsD(p.titre)),ing=(p.ingredients||'').split('\n').slice(0,3).map(l=>new Set(motsD(l)));
 for(const d of chemins(p.projet)){if(d===SANSC)continue;const c=d.split('/'),n=motsD(c.at(-1)),nomme=sans(c.at(-1))===k;
  const q=!n.length?0:n.every(w=>ti.has(w))?1+.15*c.length:ing.some(i=>n.every(w=>i.has(w)))?(n.length>1?.8:.3):n.some(w=>ti.has(w))?.45:0;let v=0,m=0,nb=0;
  L.forEach((f,i)=>{if(segs(f).join('/')!==d)return;nb++;const s=S[i],g=sans(f.categorie||'')===k;let x=0;for(const w in P)if(s[w])x+=P[w]*s[w]*idf(w)**2;v=Math.max(v,x/NP/norme(s)*(g?1:.5));if(g)m++});
  // Un dossier qui ne contient que des sous-dossiers n'est jamais proposé.
  if(nb)R.push([d,(2*q+1.6*v+(memec>2?m/memec:0)+(nomme?1.1:0))*(m||nomme||!k?1:.5)])}
 R.sort((a,b)=>b[1]-a[1]);return R.length&&R[0][1]>=1&&R[0][1]-(R[1]?.[1]||0)>=.3?R[0][0]:''}
/* Mots de cuisine : [partie, catégories, début du titre, dossier]. Lus sans accents, avant toute comparaison ; ils ne servent que si le dossier existe. */
const REPERES=[
['maurice',/base|legume|viande|sauce|poisson|fromage|oeuf/,/^(sauces? )?(hollandaise|bearnaise|choron|foyot|maltaise|mousseline|beurre (blanc|nantais|rouge)|sabayon sale)/,/emulsion\S* chaud/],
['maurice',/base|legume|viande|sauce|poisson|oeuf/,/^(sauces? )?(mayonnaise|vinaigrette|aioli|rouille|tartare|remoulade|gribiche|cocktail|cesar|andalouse|ravigote|vierge|pesto)/,/emulsion\S* froid/],
['maurice',/./,/^(huile|pickles|condiment|vinaigre|chutney|moutarde|ketchup|beurre (aromatise|compose|maitre))/,/huile|condiment/],
['maurice',/base|viande|volaille|sauce|poisson/,/^(jus|fonds?|demi.glace|glace de|bouillon|fumet|consomme)\b/,/\bjus\b|\bfonds? de/],
['maurice',/base|sauce/,/./,/bases? et technique/],
['maurice',/legume|base|fromage/,/pommes? de terre|^pommes (anna|dauphine|duchesse|darphin|boulangere|pont|sautees|noisette|paille|allumette|fondantes)|^(frites|gratin dauphinois|aligot|rosti|gnocchi|truffade|tartiflette|ecrase de)/,/pommes? de terre/],
['maurice',/./,/^risotto/,/risotto/],
['maurice',/patiss|dessert/,/^(creme|ganache|chantilly|curd|namelaka|diplomate|mousseline|cremeux)/,/cremes?$/],
['maurice',/patiss|dessert|boulang/,/^pates? (?!a pate|de fruit)|^feuilletage|^pate a (?!pate|tartiner)/,/^les pates$/],
['maurice',/./,/^pates? a pate|^pate en croute(?! de)/,/pates en croute/],
['maurice',/viande|volaille|charcut/,/^(pates? en croute de|farce|terrine)/,/farce/],
['maurice',/viande|volaille|charcut/,/^(ballottine|galantine|rillettes|saucisse|saucisson|boudin|jambon|foie gras|andouill|mousse de foie|pate |lard|pancetta)/,/charcut/],
['maurice',/./,/^(muesli|granola|pancake|porridge|gaufre|oeufs? benedicte|scone|smoothie)/,/brunch|petit.dej/],
['maurice',/legume|base|fromage|poisson/,/^(tuile|chips|cracker|crumble|dentelle)/,/decoration sal/],
['marcel',/./,/^(la |le |les |l')?(decoupe|taille|decoupage|desoss|habill|levee?|lever|brid|affut|aiguis|gestes?|technique)/,/technique/],
['marcel',/./,/^(la |le |les |l')?(reaction|emulsion|gelific|coagul|caramelis|point de fumee|osmose|ferment|denatur|equilibre|oxydation|texturant|ph )/,/chimie/],
['marcel',/chimi|produit/,/^(la |le |les |l'|un |une )?(oeuf|lait|farine|beurre|sucre|sel|miel|huile|creme|fromage|riz|cacao|chocolat|vanille|epice|gelatine|levure|viande|poisson|legume|pomme)/,/produit/]];
/* Le bandeau, ensuite. Le dossier qui porte ce nom, un proche, ou un nouveau dossier au même endroit que les autres. */
const PROCHES=[['maurice',/legume/,/vegetal|legumes?$/],['maurice',/petit/,/brunch|petit.dej/],['maurice',/viande|volaille/,/^(les )?(viandes?|volailles?)/],['maurice',/poisson/,/poisson/],['maurice',/base|sauce/,/bases?\b|sauces? et fond/],['marcel',/chimi/,/chimie/],['marcel',/techni/,/technique/],['marcel',/label/,/label/],['marcel',/ustens/,/ustens/]];
const dernier=d=>sans(d.split('/').pop());
/* Familles de sauces de Maurice : [bandeau, nom dans la catégorie, dossier existant, nouveau dossier]. Il se crée à côté des autres sauces. */
const titreN=t=>sans(t).replace(/^(realiser|faire|preparer|reussir) (un|une|des|le|la|les|l') ?/,'');
const FAMS=[[/emul.*froid/,'émulsions froides',/emulsion\S* froid/,'Sauces émulsionnées froides'],[/emul.*chaud/,'émulsions chaudes',/emulsion\S* chaud/,'Sauces émulsionnées chaudes'],[/blanche/,'blanches',/sauces? .*blanche/,'Sauces blanches'],[/brune/,'brunes',/sauces? .*brune/,'Sauces brunes'],[/poisson/,'poisson',/sauces? .*poisson/,'Sauces pour poisson'],[/tomate/,'tomate',/sauces? .*tomate/,'Sauces tomate']];
function sauceP(p){const k=sans(p.categorie||'');if(p.projet!=='maurice'||!/^sauces? – /.test(k)||/^(jus|fonds?|demi.glace|glace de|fumet|consomme)\b/.test(sans(p.titre)))return'';const f=FAMS.find(x=>x[0].test(k));if(!f)return'';const l=chemins('maurice').filter(d=>d!==SANSC),x=l.find(d=>f[2].test(dernier(d)));if(x)return x;
 const h=l.find(d=>/sauces?\b.*\bfonds?\b|^(les |mes )?sauces$/.test(dernier(d)))||l.find(d=>sans(d)==='cuisine');return(h?h+'/':'')+f[3]}
/* Fumets, bisques et fonds de poisson : jamais dans « Les jus et fonds de viande ». Dossier existant à ce nom, sinon « Fumets et bisques », créé à côté des autres sauces. */
function mareeP(p){const t=titreN(p.titre),k=sans(p.categorie||''),b=/^bisques?\b/.test(t);if(p.projet!=='maurice'||!b&&!/^fumets?\b(?! (?:de |d')(?:champignon|legume|volaille|gibier|viande|veau|boeuf|cepe|morille))|^fonds? (?:de |d')(?:poisson|crustace|homard|langoust|crevette|ecrevisse)/.test(t)&&!/^sauces? – .*(?:fumet|bisque)/.test(k))return'';
 const l=chemins('maurice').filter(d=>d!==SANSC),x=l.find(d=>(b?/\bbisques?\b/:/\bfumets?\b/).test(dernier(d))&&!/viande/.test(dernier(d)));if(x)return x;
 const h=l.find(d=>/sauces?\b.*\bfonds?\b|^(les |mes )?sauces$/.test(dernier(d)))||l.find(d=>sans(d)==='cuisine');return(h?h+'/':'')+'Fumets et bisques'}
function repereP(p){const t=sans(p.titre).replace(/^(realiser|faire|preparer|reussir) (un|une|des|le|la|les|l') ?/,''),k=sans(p.categorie||''),l=chemins(p.projet).filter(d=>d!==SANSC);for(const[q,c,r,d]of REPERES){if(q!==p.projet||k&&!c.test(k)||!r.test(t))continue;const x=l.find(x=>d.test(dernier(x)));if(x)return x}return''}
function bandeauP(p){const k=sans(p.categorie||''),l=chemins(p.projet).filter(d=>d!==SANSC);if(!k)return'';const n=d=>parmi(range(p.projet),d.split('/')),plein=x=>{if(n(x).some(f=>segs(f).join('/')===x))return x;const o={};for(const f of n(x))o[dos(f)]=(o[dos(f)]||0)+1;return Object.keys(o).sort((a,b)=>o[b]-o[a])[0]||x};
 // Un dossier qui n'a que des sous-dossiers laisse la place au plus rempli d'entre eux.
 const x=l.find(d=>dernier(d)===k);if(x)return plein(x);
 for(const[q,c,d]of PROCHES)if(q===p.projet&&c.test(k)){const m=l.filter(x=>d.test(dernier(x)));if(m.length)return plein(m[0])}
 // Aucun dossier pour ce bandeau : un nouveau, dans « Cuisine » s'il existe (« Cuisine/Viandes », à côté de « Cuisine/Poisson »).
 const h=p.projet==='maurice'&&!/boulang|patiss|charcut/.test(k)&&l.find(d=>sans(d)==='cuisine');return(h?h+'/':'')+p.categorie}
/* Une place est toujours proposée quand le bandeau est lu : fiche déjà là, dossier ouvert, mots de cuisine, comparaison avec le livre, puis bandeau. */
const propose=p=>{if(jumelle(p))return dos(jumelle(p));if(!p.guet&&part===p.projet&&chem.length&&chem[0]!==SANSC)return chem.join('/');return mareeP(p)||sauceP(p)||repereP(p)||devine(p)||bandeauP(p)};
/* Fiche trouvée : son sous-dossier sur le PC donne la place, précisée si un dossier plus profond convient. */
const placeT=p=>{if(jumelle(p))return dos(jumelle(p));const c=p.guet.chemin.map(joli).join('/'),x=propose(p);return!c||x.startsWith(c+'/')?x:c};
/* Couleur du bandeau, quand son texte ne dit rien : la couleur foncée la plus présente en haut de la page, comparée à celles des catégories. */
const COULB={_pain:'Boulangerie',_patisserie:'Pâtisserie',_m_poisson:'Poisson',_volaille:'Viandes',_viande:'Viandes',_fromage:'Fromage',_legumes:'Légumes',_m_cafe:'Petit-déjeuner',_base:'Bases'};
function couleurB(cv){const h=Math.round(cv.height*.13),d=cv.getContext('2d').getImageData(0,0,cv.width,h).data,n={};let tot=0;for(let i=0;i<d.length;i+=16){tot++;if(d[i]+d[i+1]+d[i+2]>420)continue;const k=(d[i]>>3)+','+(d[i+1]>>3)+','+(d[i+2]>>3);(n[k]??=[0,0,0,0])[0]++;n[k][1]+=d[i];n[k][2]+=d[i+1];n[k][3]+=d[i+2]}
 const m=Object.values(n).sort((a,b)=>b[0]-a[0])[0];if(!m||m[0]/tot<.12)return null;const c=[1,2,3].map(i=>m[i]/m[0]);let r=null,e=26;for(const[p,,st]of STYLES){const v=[1,3,5].map(i=>parseInt(st[0].slice(i,i+2),16)),x=Math.hypot(...v.map((y,i)=>y-c[i]));if(x<e){e=x;r=[p,p==='maurice'?COULB[st[3]]||'':'']}}return r}
/* La catégorie donne la couleur de la fiche : elle suit le dossier choisi quand son propre nom a une couleur. Un dossier du dessus ne compte que pour une fiche sans catégorie : « Les sauces, fonds et condiments » ne change pas une fiche verte rangée dans « Huiles et condiments ». */
const catDe=(q,d,avant)=>{const c=d.split('/').slice(avant?-1:0),x=c.findLast(n=>STYLES.some(([p,r])=>p===q&&r.source!=='(?:)'&&r.test(sans(n))));return!x?avant:style({projet:q,categorie:avant})===styleD(q,[x])?avant:x};
const memes=(a,b)=>{if(a.byteLength!==b.byteLength)return false;a=new Uint8Array(a);b=new Uint8Array(b);return a.every((x,i)=>x===b[i])};
/* files : fichiers PDF. Pour un dossier entier, chacun porte .chemin, la liste des dossiers qui le contiennent. */
let nes=new Set,enRang=false,arret=false,enLecture=false;
async function importer(files,lot){
 if(enRang||enLecture||$('dbl').open)return toast('Un ajout est déjà en cours. Attendez qu\'il se termine.');
 if($('di').open)return toast('Terminez ou annulez d\'abord ce rangement, puis ajoutez ces fiches.');
 files=[...files].filter(f=>/pdf$/i.test(f.type)||/\.pdf$/i.test(f.name));if(!files.length)return toast(lot?'Aucun PDF dans ce dossier.':'Seuls les fichiers PDF peuvent être ajoutés. Pour un dossier, passez par « Ajouter ».');
 if(!db||!assets)return toast(window.SAPERE?'Le livre n\'est pas encore ouvert. Réessayez dans un instant.':'L\'enregistrement n\'est pas disponible ici. Il faut être connecté à son compte Claude.');
 pend=[];nes=new Set;enLecture=true;let doubles=0;const memesL=[];const rates=[],etat=t=>{$('etat').hidden=false;$('etat').textContent=t;if(lot)toast(t)};$('add').disabled=true;
 for(const[i,f]of files.entries()){etat(`Lecture de la fiche ${i+1} sur ${files.length}…`);try{const x=await lire(f.lis?await f.lis():f);x.dossier=f.chemin?.length?f.chemin.map(joli).join('/'):propose(x);
   // Le même PDF est déjà dans le livre : il change seulement de dossier.
   {const b=await x.blob.arrayBuffer();for(const g of F.filter(g=>!g.partage&&(g.fichier===x.fichier||sans(g.titre)===sans(x.titre))))if(memes(b,await octets(g).catch(()=>new ArrayBuffer(0)))){x.id0=g.id;break}}
   // Choisi seul, il n'a rien à changer : on le dit, sans poser de question.
   if(!lot&&x.id0){memesL.push(F.find(g=>g.id===x.id0));continue}
   // Le même PDF choisi deux fois n'entre qu'une fois.
   {let la=false;for(const g of pend)if(g.blob.size===x.blob.size&&memes(await g.blob.arrayBuffer(),await x.blob.arrayBuffer())){la=true;break}if(la){doubles++;continue}}
   pend.push(x)}catch(e){rates.push(f.name)}}
 enLecture=false;$('add').disabled=false;livre();$('toast').hidden=true;if(pend.length){if(await demande())revue(lot);else{pend=[];apercu.forEach(u=>URL.revokeObjectURL(u));apercu.clear();toast('Rien n\'a été ajouté.');return}}const ou=f=>[PARTS[f.projet][0],...segs(f)].join(' › '),dit=[memesL.length===1?`« ${memesL[0].titre} » est déjà dans le livre, à l'identique. Elle est dans ${ou(memesL[0])}.`:memesL.length&&`${memesL.length} fiches sont déjà dans le livre, à l'identique : ${memesL.slice(0,3).map(f=>`« ${f.titre} » dans ${ou(f)}`).join(', ')}${memesL.length>3?'…':'.'}`,rates.length&&'Lecture impossible : '+rates.join(', ')+'.',doubles&&pl(doubles,'PDF').replace('PDFs','PDF')+(doubles>1?' choisis':' choisi')+' en double, gardé'+(doubles>1?'s':'')+' une seule fois.'].filter(Boolean).join(' ');if(dit)toast(dit,memesL.length?12000:5000)}
/* Fiche du livre remplacée par p. Une fiche déjà écrite par le même ajout (nes) n'est jamais remplacée : deux PDF différents de même titre sont gardés tous les deux. */
const jumelle=(p,pris=nes)=>p.edit?null:F.find(f=>f.id===p.id0)||F.find(f=>!pris.has(f.id)&&!f.partage&&f.projet===p.projet&&sans(f.titre)===sans(p.titre));
const cibles=()=>{const pris=new Set(nes),m=new Map;for(const p of pend){const j=jumelle(p,pris);if(j)pris.add(j.id);m.set(p,j)}return m};
/* ---- L11. Corbeille : une fiche supprimée ou remplacée y reste 30 jours, avec sa note et son favori. genre : s supprimée, r remplacée. ---- */
let CORB=[];const nette=f=>{const{id,net,netV,partage,...o}=f;return o};
const corbeille=async(a,x)=>{if(!window.SAPERE_CORBEILLE)return{};const r=await window.SAPERE_CORBEILLE(a,x);CORB=r.liste;compteB();return r};
const jette=async(f,genre)=>(await corbeille('jeter',{id:f.id,genre,fiche:nette(f)})).k;
function compteB(){$('cbb').hidden=!db||!window.SAPERE_CORBEILLE;$('cbb').querySelector('small').textContent=CORB.length||''}
const quandB=t=>{const j=x=>new Date(x).setHours(0,0,0,0),n=Math.round((j(Date.now())-j(t))/864e5);return n<1?'aujourd\'hui':n<2?'hier':'le '+new Date(t).toLocaleDateString('fr-FR',{day:'numeric',month:'long'}).replace(/^1 /,'1er ')};
function dessineB(){$('cbl').innerHTML=(CORB.length?'<p class="int">Les fiches supprimées ou remplacées restent ici 30 jours, avec leur note et leur favori.</p>':'<p class="int">La corbeille est vide. Une fiche supprimée ou remplacée y reste 30 jours, avec sa note et son favori.</p>')+CORB.map(e=>{const f=e.fiche,r=e.genre==='r'&&F.some(x=>x.id===e.id),p=f.fav&&f.note?', en favori et avec une note':f.note?', avec une note':f.fav?', en favori':'';return`<div class="rg2"><img alt="" src="${f.vignette?url(f.vignette):''}"><div><b>${esc(f.titre)}</b><small>${e.genre==='r'?'Ancienne version, remplacée '+quandB(e.quand):'Supprimée '+quandB(e.quand)+p}<br>Encore ${pl(Math.max(1,Math.ceil(30-(Date.now()-e.quand)/864e5)),'jour')}</small></div><button class="b" data-k="${esc(e.k)}" aria-label="Remettre ${esc(f.titre)}${r?', ancienne version':''}">Remettre</button></div>`}).join('');$('cbv').hidden=!CORB.length;$('cbv').textContent='Vider la corbeille'}
$('cbb').onclick=async()=>{try{await corbeille()}catch(e){return toast('La corbeille ne s\'ouvre pas : '+e.message)}dessineB();$('cb').showModal();$('cb').scrollTop=0};$('cbx').onclick=()=>$('cb').close();
$('cbv').onclick=async()=>{const n=CORB.length;if($('cbv').textContent!=='Vider la corbeille'){$('cbv').disabled=true;try{await corbeille('vider');dessineB();$('cbx').focus();toast(n>1?`${n} fiches effacées pour de bon`:'Fiche effacée pour de bon')}catch(e){toast('La corbeille n\'est pas vidée : '+e.message)}$('cbv').disabled=false;return}$('cbv').textContent=n>1?`Effacer ces ${n} fiches pour de bon`:'Effacer cette fiche pour de bon'};
/* Une fiche remplacée échange sa place avec la version du livre ; la note et le favori du livre ne bougent pas. Sinon, la fiche revient telle qu'elle était. */
const VERS=['fichier','infos','texte','ingredients','pages','pdf','vignette'];
$('cbl').onclick=async e=>{const b=e.target.closest('[data-k]');if(!b||$('cbl').inert)return;const x=CORB.find(y=>y.k===b.dataset.k);if(!x)return;$('cbl').inert=true;const f=x.fiche,j=F.find(y=>y.id===x.id);let dit;
 try{if(x.genre==='r'&&j){const k=await jette(j,'r'),o={maj:Date.now()};for(const c of VERS)o[c]=f[c]??'';try{await db.doc('fiches/'+j.id).update(o)}catch(er){await corbeille('retirer',{k}).catch(()=>{});throw er}Object.assign(F.find(y=>y.id===x.id)||j,o);dit=`L'ancienne version de « ${j.titre} » est de retour. L'autre est dans la corbeille.`}
  else{const id=j||!x.id?Date.now().toString(36)+Math.random().toString(36).slice(2,8):x.id,o=nette(f),c=segs(f)[0];if(F.some(y=>y.projet===f.projet&&sans(y.titre).trim()===sans(f.titre).trim()))o.titre=libre(f);if(F.some(y=>y.projet===f.projet&&segs(y)[0]===c)){const h=herite(f.projet,c);for(const q of['rang','coul'])if(h[q]!=null)o[q]=h[q];else delete o[q];const s=segs(f),av=String(f.pics||'').split('/'),k=joinP(s.map((_,i)=>{const d=s.slice(0,i+1);return parmi(range(f.projet),d).length?picoD(f.projet,d):av[i]}));if(k)o.pics=k;else delete o.pics}await db.doc('fiches/'+id).set(o);if(!F.some(y=>y.id===id))F.push({id,...o});dit=`« ${o.titre} » est de retour dans le livre.`}
  await corbeille('retirer',{k:x.k});tout();toast(dit)}catch(er){toast('La fiche n\'est pas remise : '+er.message)}
 $('cbl').inert=false;dessineB();$('cbx').focus()};
/* L10. Une fiche déjà dans le livre n'est jamais remplacée sans demander. p.choix garde l'identifiant de celle qu'Arthur accepte de remplacer ; « Garder les deux » donne un titre libre à la nouvelle. */
const indecise=(p,j)=>!!j&&!p.edit&&p.id0!==j.id&&p.choix!==j.id;
const libre=p=>{const b=p.titre.trim().replace(/ \(\d+\)$/,''),pris=new Set([...F,...pend.filter(x=>x!==p)].filter(x=>x.projet===p.projet).map(x=>sans(x.titre).trim()));let n=2;while(pris.has(sans(`${b} (${n})`)))n++;return`${b} (${n})`};
async function demande(){for(;;){const m=cibles(),l=pend.filter(p=>indecise(p,m.get(p)));if(!l.length)return true;if(!await questionne(l,m))return false}}
function questionne(l,m){return new Promise(fini=>{const D=$('dbl'),R=new Map(l.map(p=>[p,'r'])),un=l.length===1;let ok=false;
 const jour=t=>t?new Date(t).toLocaleDateString('fr-FR',{day:'numeric',month:'long',...(new Date(t).getFullYear()!==new Date().getFullYear()?{year:'numeric'}:{})}).replace(/^1 /,'1er '):'',perso=j=>j.fav&&j.note?'En favori, avec une note':j.fav?'En favori':j.note?'Avec une note':'',garde=j=>j.fav&&j.note?'La note et le favori restent.':j.note?'La note reste.':j.fav?'Elle reste en favori.':'';
 const valide=()=>{for(const p of l){if(R.get(p)==='r')p.choix=m.get(p).id;else p.titre=libre(p)}ok=true;D.close()};
 const dessine=()=>{$('dblt').textContent=un?'Cette fiche est déjà dans le livre':`${l.length} fiches sont déjà dans le livre`;
  if(un){const p=l[0],j=m.get(p);$('dblc').innerHTML=`<h2>${esc(p.titre)}</h2><div class="duo2"><figure><img alt="" src="${j.vignette?url(j.vignette):''}"><figcaption><b>Dans le livre</b><span>${[j.maj&&'Rangée le '+jour(j.maj),perso(j)].filter(Boolean).join('<br>')}</span></figcaption></figure><figure class="n"><img alt="" src="${vigne(p)}"><figcaption><b>Nouvelle</b><span>${p.guet?'Fichier du '+jour(p.guet.quand):'PDF différent'}</span></figcaption></figure></div><button class="ch p" data-r="r"><b>Remplacer</b><span>${('La nouvelle prend sa place. '+garde(j)).trim()} L'ancienne va à la corbeille.</span></button><button class="ch" data-r="g"><b>Garder les deux</b><span>La nouvelle s'appellera « ${esc(libre(p))} ».</span></button>`;return}
  $('dblc').innerHTML=`<div class="tt"><button class="b" data-t="r">Tout remplacer</button><button class="b" data-t="g">Garder les deux partout</button></div>`+l.map((p,i)=>{const j=m.get(p),r=R.get(p);return`<div class="rg2"><img alt="" src="${vigne(p)}"><div><b>${esc(p.titre)}</b><small>${r==='r'?garde(j)||'La nouvelle prend sa place.':`La nouvelle : « ${esc(libre(p))} »`}</small></div><div class="sg" role="group" aria-label="${esc(p.titre)}"><button data-i="${i}" data-r="r" aria-pressed="${r==='r'}">Remplacer</button><button data-i="${i}" data-r="g" aria-pressed="${r==='g'}">Garder les deux</button></div></div>`}).join('')+'<button class="b p" data-ok>Continuer</button>'};
 $('dblc').onclick=e=>{const b=e.target.closest('button');if(!b)return;if('ok'in b.dataset)return valide();if(b.dataset.t){for(const p of l)R.set(p,b.dataset.t)}else{const p=l[b.dataset.i||0];R.set(p,b.dataset.r);if(un)return valide()}
  const y=D.scrollTop,q=b.dataset.t?`[data-t="${b.dataset.t}"]`:`[data-i="${b.dataset.i}"][data-r="${b.dataset.r}"]`;dessine();D.scrollTop=y;$('dblc').querySelector(q).focus({preventScroll:true})};
 $('dblx').onclick=()=>D.close();D.onclose=()=>{$('dblc').replaceChildren();fini(ok)};dessine();D.showModal();D.scrollTop=0;devant()})}
const cleT=p=>p.projet+'/'+sans(p.titre).trim(),remarques=()=>{const m=cibles(),n={};for(const p of pend)n[cleT(p)]=(n[cleT(p)]||0)+1;return pend.map(p=>!p.titre.trim()?'Donnez un titre à cette fiche.':m.get(p)?indecise(p,m.get(p))?'Déjà dans le livre : Sapere vous demandera quoi faire.':'Remplace la version déjà rangée. Le favori et les notes sont conservés.':!p.edit&&n[cleT(p)]>1?'Même titre qu\'une autre fiche de cet ajout : les deux seront gardées.':!p.edit&&p.dossier&&F.length&&!chemins(p.projet).includes(p.dossier)?'Nouveau dossier : il sera créé.':'')};
const OKS='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500"/></svg>',BASS='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
let enLot=false,coches=new Set,titreO=null;const apercu=new Map,vigne=p=>p.vig?apercu.get(p)??(apercu.set(p,URL.createObjectURL(p.vig)),apercu.get(p)):p.vignette?url(p.vignette):'';
const ou=p=>p.edit?dos(p):p.dossier||'';
/* Une place en couleur : le dossier en gras, ceux qui le contiennent au-dessus. */
const lieu=(q,d,x='',fl=BASS)=>{const c=d.split('/').filter(Boolean),k=c.length?styleS(q,c):null;return k?`<button class="lieu" data-f style="${teint(k)}" ${x}>${picC(k)}<span><small>${esc([q==='maurice'?'':PARTS[q][0],...c.slice(0,-1)].filter(Boolean).join(' › '))}</small>${esc(c.at(-1))}</span>${fl}</button>`:`<button class="lieu vi" ${x}>Choisir où la ranger${fl}</button>`};
function revue(lot=enLot){enLot=!!lot;const ed=!!pend[0]?.edit,n=pend.length;for(const p of coches)if(!pend.includes(p))coches.delete(p);
 const tr=!!pend[0]?.guet;$('it').textContent=ed?'Modifier la fiche':tr?motTrouve(pend):'Ranger '+pl(n,'fiche');$('idel').hidden=!ed;$('idel').textContent='Supprimer la fiche';$('ix').disabled=enRang=arret=false;$('ix').textContent='Annuler';$('il').inert=false;const J=cibles(),RM=remarques();
 if(lot&&!ed){const g=new Map;for(const p of pend){const k=p.projet+'/'+p.dossier;(g.get(k)||g.set(k,[]).get(k)).push(p)}const neuves=pend.filter(p=>!J.get(p)).length;
  $('il').innerHTML=`<p style="margin-bottom:14px">${pl(neuves,'nouvelle fiche').replace('nouvelle fiches','nouvelles fiches')}, ${n-neuves} déjà dans le livre. Les notes et les favoris sont conservés.</p>`+[...g.values()].map(l=>`<div class="lot card">${lieu(l[0].projet,l[0].dossier,`data-g="${pend.indexOf(l[0])}"`)}<ul>${l.map(p=>`<li>${esc(p.titre)}${p.id0?' <span>déjà là, rangée ici</span>':J.get(p)?' <span>remplace l\'ancienne version</span>':''}</li>`).join('')}</ul></div>`).join('')}
 else $('il').innerHTML=(tr&&!coches.size?`<p class="mut" style="margin:0 0 12px 4px">${n>1?'Vérifiez leur place, puis rangez. Touchez la croix pour en laisser une de côté.':'Vérifiez sa place, puis rangez. Touchez la croix pour la laisser de côté.'}</p>`:ed||n<2?'':coches.size?`<div class="coche">${pl(coches.size,'fiche')} ${coches.size>1?'cochées':'cochée'}<button class="b" data-a="place">${coches.size>1?'Choisir leur place':'Choisir sa place'}</button></div>`:`<div class="coche non"><span>Cochez les fiches qui vont au même endroit.</span><button class="b" data-a="tout">Tout cocher</button></div>`)+pend.map((p,i)=>`<div class="rf${tr?' tr':''}${coches.has(p)?' on':''}${ed||n<2?' seul':''}" data-i="${i}">${ed||n<2?'':`<button class="cq" role="checkbox" aria-checked="${coches.has(p)}" aria-label="Cocher ${esc(p.titre)}"><i>${OKS}</i></button>`}<img alt="" src="${vigne(p)}"><div>${ed||titreO===p||!p.titre.trim()?`<input data-k="titre" id="it${i}" aria-label="Titre de la fiche" value="${esc(p.titre)}">`:`<button class="ti" data-a="titre">${esc(p.titre)}</button>`}${lieu(p.projet,ou(p),'data-a="lieu"')}<p class="sm mut" data-m>${RM[i]}</p></div>${ed?'':tr?`<button class="cr" data-a="non" aria-label="Laisser ${esc(p.titre)} de côté"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`:`<button class="cr" data-a="titre" aria-label="Changer le titre de ${esc(p.titre)}"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg></button>`}</div>`).join('');
 pret1();if(!$('di').open)$('di').showModal()}
/* Rien ne se range sans titre ni sans place. */
function pret1(){const ed=pend[0]?.edit,n=pend.length,t=pend.filter(p=>!p.titre.trim()).length,s=ed?0:pend.filter(p=>!p.dossier).length;$('iok').textContent=ed?'Enregistrer':n>1?`Ranger les ${n} fiches`:'Ranger la fiche';$('iok').disabled=t+s>0;$('iatt').textContent=s?`${pl(s,'fiche')} ${s>1?'attendent encore leur':'attend encore sa'} place.`:t?'Il manque un titre.':''}
$('il').oninput=e=>{const r=e.target.closest('.rf');if(!r||e.target.dataset.k!=='titre')return;pend[r.dataset.i].titre=e.target.value;const l=remarques();A('.rf',$('il')).forEach((x,i)=>x.querySelector('[data-m]').textContent=l[i]);pret1()};
$('il').onkeydown=e=>{if(e.key==='Enter'&&e.target.dataset.k==='titre'&&!pend[0].edit&&e.target.value.trim()){e.preventDefault();titreO=null;const i=e.target.closest('.rf').dataset.i;revue();$('il').querySelector(`.rf[data-i="${i}"] .ti`)?.focus()}};
$('il').onclick=e=>{const b=e.target.closest('button');if(!b)return;const p=pend[b.closest('.rf')?.dataset.i],a=b.dataset.a;
 if(b.dataset.g){const q=pend[b.dataset.g];return choisirPlace(pend.filter(x=>x.projet===q.projet&&x.dossier===q.dossier))}
 if(a==='tout'){coches=new Set(pend);return revue()}if(a==='place')return choisirPlace([...coches]);if(!p)return;
 if(b.classList.contains('cq')){coches.has(p)?coches.delete(p):coches.add(p);const y=$('di').scrollTop;revue();$('di').scrollTop=y;$('il').querySelector(`.rf[data-i="${pend.indexOf(p)}"] .cq`)?.focus({preventScroll:true});return}
 if(a==='non')return ecarte(p);
 if(a==='lieu')return choisirPlace(coches.has(p)?[...coches]:[p]);
 if(a==='titre'){titreO=titreO===p&&p.titre.trim()?null:p;revue();const i=$('it'+pend.indexOf(p));i?.focus();i?.select()}};

/* ---- où ranger : l'arborescence, un geste pour choisir ---- */
let PL={l:[],p:'maurice',ouv:new Set,neuf:null};
/* Les dossiers donnés aux autres fiches du même ajout comptent déjà, même s'ils viennent d'être créés. */
const arbre=p=>[...new Set([...chemins(p),...pend.filter(x=>x.projet===p).flatMap(x=>{const c=ou(x).split('/').filter(Boolean);return c.map((_,i)=>c.slice(0,i+1).join('/'))})])].filter(d=>d!==SANSC);
function choisirPlace(l){if(!l.length)return;const p=l[0],d=ou(p);PL={l,p:p.projet,ouv:new Set(d?[d.split('/')[0]]:[]),neuf:null};$('qd').value='';$('drt').textContent=l.length>1?`Où ranger ces ${l.length} fiches ?`:'Où ranger cette fiche ?';places();$('dr').showModal();$('dr').scrollTop=0;$('drl').querySelector('[aria-current]')?.scrollIntoView({block:'center'})}
function places(){const{l,p}=PL,T=arbre(p),ici=l.every(x=>x.projet===p&&ou(x)===ou(l[0]))?ou(l[0]):null,q=sans($('qd').value.trim()).split(/\s+/).filter(Boolean),nb=d=>parmi(range(p),d.split('/')).length;
 $('drp').innerHTML=Object.entries(PARTS).map(([k,v])=>`<button class="chip" data-p="${k}" aria-pressed="${k===p}">${pic(v[2])}${v[0]}</button>`).join('');
 const der=q.length?[]:listeG('places').filter(x=>Array.isArray(x)&&x[0]===p&&T.includes(x[1])).slice(0,3),but=d=>lieu(p,d,`data-d="${esc(d)}"`,'');
 const form=c=>`<form class="nd" data-c="${esc(c)}"><label>Nom du nouveau dossier<input name="n" maxlength="60" autocomplete="off"></label>${c&&T.some(d=>d.startsWith(c+'/'))?`<label>Dans<select name="s">${T.filter(d=>d===c||d.startsWith(c+'/')).map(d=>`<option value="${esc(d)}">${esc(d.split('/').join(' › '))}</option>`).join('')}</select></label>`:''}<div class="row"><button class="b p">Créer et ranger ici</button><button class="b" type="button" data-x>Annuler</button></div></form>`;
 if(q.length){const r=T.filter(d=>q.every(m=>sans(d).includes(m))).sort((a,b)=>q.every(m=>sans(b.split('/').pop()).includes(m))-q.every(m=>sans(a.split('/').pop()).includes(m)));$('drl').innerHTML=r.length?`<div class="der">${r.map(but).join('')}</div>`:'<p class="card mut">Aucun dossier à ce nom. Effacez la recherche pour en créer un.</p>';return}
 const ord=collections(p).map(c=>c.nom),cs=[...new Set(T.map(d=>d.split('/')[0]))].sort((a,b)=>(ord.indexOf(a)+1||1e3)-(ord.indexOf(b)+1||1e3));
 $('drl').innerHTML=(der.length?`<p class="h5">Derniers choix</p><div class="der">${der.map(x=>but(x[1])).join('')}</div>`:'')+cs.map(c=>{const k=styleS(p,[c]),o=PL.ouv.has(c),li=(d,t,x='')=>`<button class="so${x}" data-d="${esc(d)}"${d===ici?' aria-current="true"':''}><span>${esc(t)}</span><small>${nb(d)||''}</small></button>`;
  return`<div class="co2" data-f style="${teint(k)}"><button class="t" data-o="${esc(c)}" aria-expanded="${o}">${picC(k)}<span>${esc(c)}</span><small>${nb(c)||''}</small>${o?BASS:CHEV}</button>${o?`<button class="so" data-d="${esc(c)}"${c===ici?' aria-current="true"':''}><span>Directement dans ${esc(c)}</span></button>`+T.filter(d=>d.startsWith(c+'/')).sort((a,b)=>a.split('/').join('\u0001').localeCompare(b.split('/').join('\u0001'),'fr')).map(d=>li(d,d.split('/').pop(),' n'+Math.min(4,d.split('/').length))).join('')+(PL.neuf===c?form(c):`<button class="so pl" data-n="${esc(c)}"><span>Nouveau dossier dans ${esc(c)}</span></button>`):''}</div>`}).join('')+(PL.neuf===''?`<div class="co2">${form('')}</div>`:'<button class="so pl" data-n=""><span>Nouvelle collection</span></button>')}
function range1(d){const{l,p}=PL;for(const x of l){x.categorie=catDe(p,d,x.projet===p?x.categorie:'')||d.split('/').pop();x.projet=p;x.dossier=d}
 ls.set('places',[[p,d],...listeG('places').filter(x=>Array.isArray(x)&&(x[0]!==p||x[1]!==d))].slice(0,12));$('dr').close();coches.clear();const y=$('di').scrollTop;revue();$('di').scrollTop=y;$('il').querySelector(`.rf[data-i="${pend.indexOf(l[0])}"] .lieu`)?.focus({preventScroll:true})}
$('drx').onclick=()=>$('dr').close();$('qd').oninput=places;$('drp').onclick=e=>{const b=e.target.closest('button');if(b){PL.p=b.dataset.p;PL.neuf=null;PL.ouv.clear();places()}};
$('drl').onclick=e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset;if('x'in D){PL.neuf=null;return places()}if('d'in D)return range1(D.d);
 if('o'in D){PL.neuf=null;PL.ouv.has(D.o)?PL.ouv.delete(D.o):PL.ouv.add(D.o);places();A('[data-o]',$('drl')).find(x=>x.dataset.o===D.o)?.focus({preventScroll:true});return}
 if('n'in D){PL.neuf=D.n;places();const f=$('drl').querySelector('.nd input');f.focus();f.closest('.nd').scrollIntoView({block:'nearest'})}};
$('drl').onsubmit=e=>{e.preventDefault();const f=e.target,n=f.n.value.replace(/\s*\/\s*/g,' - ').trim(),dans=f.s?.value??f.dataset.c;if(!n)return f.n.focus();const d=dans?dans+'/'+n:n;if(d.split('/').length>6)return toast('Six niveaux de dossiers au plus.');if(sans(n)===sans(SANSC))return toast('Choisissez un autre nom.');
 // Un nom déjà pris, à un accent ou une majuscule près, est le dossier existant.
 range1(arbre(PL.p).find(x=>sans(x)===sans(d))||d)};
/* ---- fiches trouvées toutes seules, sur PC : TR garde celles qui attendent, par empreinte ---- */
const TR=new Map;let GUETE=null,remis=new Set,flaire1=false;
const BANDEAU=/^(boulangerie|patisserie|petit ?-? ?dejeuner|cuisine|sauces?|recettes?|infos?|savoirs?|vins?)(\s*[–—·|-]\s*\S.*)?$/;
/* Un PDF de Téléchargements ressemble à une fiche s'il est en A4 debout, court, avec un bandeau en capitales (« CUISINE – POISSON », « PÂTISSERIE », « INFO – CHIMIE »…) au-dessus du titre. */
async function ressemble(buf){const d=await ouvrir(buf);try{if(d.numPages>4)return false;const v=(await d.getPage(1)).getViewport({scale:1});if(Math.abs(v.width-595)>6||Math.abs(v.height-842)>6)return false;
  const{lig,H}=await extrait(d),L=lig.filter(l=>l.i===1&&l.y<H*.25).map(l=>({...l,s:propre(l.s)})).filter(l=>l.s),mx=Math.max(0,...L.map(l=>l.h)),ty=L.find(l=>l.h>mx-1)?.y??0;
  return L.some(l=>{if(l.y>=ty-4)return false;const m=l.s.split(' '),t=m.length>3&&l.s.replace(/ /g,'').length/m.length<2.6?l.s.replace(/ /g,''):l.s;return t===t.toUpperCase()&&BANDEAU.test(sans(t).trim())})}finally{ferme(d)}}
/* De plusieurs versions d'une même fiche, seule la plus récente est proposée. */
const trouvees=()=>{const m=new Map;for(const t of TR.values()){const k=cleT(t);if(!m.has(k)||m.get(k).guet.quand<t.guet.quand)m.set(k,t)}return[...m.values()].sort((a,b)=>b.guet.quand-a.guet.quand)};
const ancienne=t=>{const j=jumelle(t,new Set);return j&&j.maj>=t.guet.quand};
const motTrouve=l=>{const n=l.length,r=l.filter(t=>jumelle(t,new Set)).length,x=n>1?'s':'';return r===n?`${n} fiche${x} modifiée${x} trouvée${x}`:r?`${n} fiches trouvées`:`${n} nouvelle${x} fiche${x} trouvée${x}`};
const ilya=t=>{const m=Math.floor((Date.now()-t)/6e4),h=Math.floor(m/60);return m<1?'à l\'instant':m<60?`il y a ${pl(m,'minute')}`:h<24?`il y a ${pl(h,'heure')}`:h<48?'hier':'le '+new Date(t).toLocaleDateString('fr-FR',{day:'numeric',month:'long',...(new Date(t).getFullYear()!==new Date().getFullYear()?{year:'numeric'}:{})})};
function encartT(){const l=trouvees(),v=!!l.length&&l.some(t=>!remis.has(t.guet.sha))&&!$('accueil').parentElement.hidden&&!$('tete').hidden&&!$('cherche').hidden&&!fav&&!$('q').value.trim()&&!enRang;$('nv').hidden=!v;if(!v)return;
 const D=[...new Set(l.map(t=>t.guet.dossier))];ecris($('nva'),l.slice(0,3).map(t=>`<img alt="" src="${t.guet.vu??=URL.createObjectURL(t.vig)}">`).join(''));dis($('nvt'),motTrouve(l));dis($('nvd'),`Dans ${D.length>1?D.slice(0,-1).join(', ')+' et '+D.at(-1):D[0]}, ${ilya(l[0].guet.quand)}`)}
async function guette(){if(!window.SAPERE_GUET||flaire1||enRang||enLecture||!db)return;flaire1=true;try{const g=await window.SAPERE_GUET();GUETE=g.off?null:g;if(g.off)return;dossiersT();
  const S=new Map(g.trouves.map(t=>[t.sha,t]));for(const[h,t]of TR)if(!S.has(h)||ancienne(t)){if(S.has(h))window.SAPERE_GUET('vus',{[h]:'vieux'}).catch(()=>{});URL.revokeObjectURL(t.guet.vu);TR.delete(h)}
  await pdfjs();
  for(const t of S.values()){if(TR.has(t.sha))continue;if(enRang||enLecture)break;let f;try{f=await window.SAPERE_GUET.lis(t)}catch{continue}
   let x=null;try{if(t.fiches||await ressemble(await f.arrayBuffer()))x=await lire(f)}catch{}
   if(!x){await window.SAPERE_GUET('vus',{[t.sha]:t.fiches?'ecarte':'non'});continue}
   x.guet=t;if(ancienne(x)){await window.SAPERE_GUET('vus',{[t.sha]:'vieux'});continue}
   TR.set(t.sha,x);encartT();await new Promise(r=>setTimeout(r,30))}}catch{}finally{flaire1=false;encartT()}}
function ecarte(p){const o=TR.get(p.guet.sha)||p,L=[p.guet.sha,...[...TR].filter(([,t])=>cleT(t)===cleT(o)&&t.guet.quand<=o.guet.quand).map(([h])=>h)];window.SAPERE_GUET('vus',Object.fromEntries(L.map(h=>[h,'ecarte']))).catch(e=>toast(e.message));for(const h of L){URL.revokeObjectURL(TR.get(h)?.guet.vu);TR.delete(h)}pend=pend.filter(x=>x!==p);coches.delete(p);if(titreO===p)titreO=null;encartT();if(pend.length)revue();else $('di').close();toast(`« ${p.titre} » est laissée de côté. « Ajouter » permet de la reprendre.`)}
$('nvo').onclick=async()=>{if(enRang||enLecture||$('dbl').open)return toast('Un ajout est déjà en cours. Attendez qu\'il se termine.');nes=new Set;pend=trouvees().map(t=>({...t}));for(const p of pend)p.dossier=placeT(p);if(!pend.length)return;if(await demande())revue(false);else pend=[]};
$('nvp').onclick=()=>{for(const h of TR.keys())remis.add(h);encartT();toast('Elles seront proposées à la prochaine ouverture de Sapere.')};
/* Fenêtre « Dossiers surveillés » */
function dossiersT(){$('da3').hidden=!GUETE;if(!GUETE)return;ecris($('dgl'),GUETE.dossiers.map((d,i)=>`<div class="li9">${pic(d.genre==='tele'?'_maj':/inform/i.test(d.nom)?'_savoirs':/somm?el|vin/i.test(d.nom)?'_vins':'_recettes')}<span><b>${esc(d.nom)}</b><small>${d.absent?'Introuvable pour le moment':d.genre==='tele'?'Seulement les PDF qui ressemblent à une fiche':d.fiches?(d.genre==='bureau'?'Sur le bureau, sous':'Sous')+'-dossiers compris':'Les PDF qui ressemblent à une fiche, sous-dossiers compris'}</small></span><button class="sw" role="switch" aria-checked="${d.actif}" data-i="${i}" aria-label="Surveiller ${esc(d.nom)}"><i></i></button></div>`).join(''))}
const regleT=async(a,x)=>{try{const g=await window.SAPERE_GUET(a,x);if(!g.annule){GUETE=g;dossiersT();guette()}}catch(e){toast(e.message)}};
$('dgl').onclick=async e=>{const b=e.target.closest('.sw');if(!b)return;const i=b.dataset.i,d=GUETE.dossiers[i];await regleT('regle',{id:d.id,actif:!d.actif});$('dgl').querySelector(`[data-i="${i}"]`)?.focus()};
$('dga').onclick=()=>regleT('ajouter');$('dgx').onclick=()=>$('dg').close();$('da3').onclick=()=>{$('da').close();dossiersT();$('dg').showModal()};
if(window.SAPERE_GUET){setTimeout(guette,1500);setInterval(guette,1e4);addEventListener('focus',guette)}
/* Annuler pendant le rangement : la fiche en cours se termine, les suivantes restent dehors. */
const arrete=()=>{arret=true;$('ix').disabled=true;$('ix').textContent='Arrêt…'};
$('ix').onclick=()=>enRang?arrete():$('di').close();$('di').oncancel=e=>{if(enRang){e.preventDefault();arrete()}};$('di').onclose=()=>{if(enRang)arret=true;if(TR.size||GUETE)setTimeout(guette,400);coches.clear();titreO=null;for(const u of apercu.values())URL.revokeObjectURL(u);apercu.clear()};
$('iok').onclick=async()=>{$('iok').disabled=true;
 if(pend[0].edit){const{id,projet,categorie,dossier}=pend[0],titre=pend[0].titre.trim(),f=F.find(f=>f.id===id);if(!titre||!f)return $('di').close();const o={titre,projet,categorie,...(dossier!==undefined&&dossier!==f.dossier?{dossier}:{})},c=segs({...f,...o});if(projet!==f.projet||c.join('/')!==segs(f).join('/'))Object.assign(o,net(f,herite(projet,c[0],c.join('/'))));await maj(f,o);$('di').close();return}
 if(!await demande())return revue();
 let n=0,depl=0;const tot=pend.length;enRang=true;arret=false;$('il').inert=true;$('iatt').textContent='';
 while(pend.length&&!arret){const p=pend[0];p.titre=p.titre.trim();$('iok').textContent=`Rangement ${n+1} sur ${tot}…`;
  try{if(p.id0&&F.some(f=>f.id===p.id0)){const j=F.find(f=>f.id===p.id0);if(j.dossier!==p.dossier||j.projet!==p.projet){const o={dossier:p.dossier,...net(j,{projet:p.projet,categorie:p.categorie,...herite(p.projet,p.dossier.split('/')[0],p.dossier)})};await db.doc('fiches/'+j.id).update(o);Object.assign(j,o)}depl++;pend.shift();continue}
   const a=await assets.upload(p.blob),v=await assets.upload(p.vig),jj=jumelle(p),j=indecise(p,jj)?null:jj,{blob,vig,id0,guet,choix,...o}=p;
   const x={...o,pdf:a.id,vignette:v.id,maj:Date.now()},h=herite(p.projet,segs(x)[0],segs(x).join('/'));if(j){if(j.projet!==x.projet||segs(j).join('/')!==segs(x).join('/'))Object.assign(x,net(j,h))}else for(const k in h)if(h[k]!=null)x[k]=h[k];
   if(j){const k=await jette(j,'r');try{await db.doc('fiches/'+j.id).update(x)}catch(e){await corbeille('retirer',{k}).catch(()=>{});throw e}nes.add(j.id);Object.assign(j,x)}
   else{const id=Date.now().toString(36)+Math.random().toString(36).slice(2,8);nes.add(id);await db.doc('fiches/'+id).set({...x,fav:false,note:''});if(!F.some(f=>f.id===id))F.push({id,...x})}
   if(p.guet)TR.delete(p.guet.sha);n++;pend.shift()}catch(e){toast(`« ${p.titre} » n'a pas été rangée : ${e.message}`);if(!$('di').open){enRang=false;pend=[];tout();return}revue();tout();devant();return}}
 const laisse=pend.length;enRang=false;pend=[];$('di').close();tout();toast([laisse&&'Rangement arrêté',n&&pl(n,'fiche')+(n>1?' ajoutées':' ajoutée'),depl&&pl(depl,'fiche')+' déjà là, dans '+(depl>1?'leurs dossiers':'son dossier'),laisse&&pl(laisse,'fiche')+(laisse>1?' laissées':' laissée')+' de côté'].filter(Boolean).join(', '))};
$('idel').onclick=async()=>{const b=$('idel');if(b.textContent!=='Confirmer la suppression'){b.textContent='Confirmer la suppression';return}
 const f=F.find(x=>x.id===pend[0].id);if(!f)return $('di').close();b.disabled=true;try{const k=await jette(f,'s');try{await db.doc('fiches/'+f.id).delete()}catch(e){await corbeille('retirer',{k}).catch(()=>{});throw e}F=F.filter(x=>x.id!==f.id);$('di').close();tout();toast('Fiche mise à la corbeille, pour 30 jours')}catch(e){toast('Suppression impossible : '+e.message)}b.disabled=false};
$('add').onclick=$('add2').onclick=$('cta').onclick=()=>window.SAPERE_DOSSIER?$('da').showModal():$('file').click();$('dax').onclick=()=>$('da').close();$('da2').onclick=()=>{$('da').close();$('file').click()};
$('da1').onclick=async()=>{$('da').close();try{const l=await window.SAPERE_DOSSIER();if(l)importer(l,true)}catch(e){toast(e.message)}};$('file').onchange=e=>{importer(e.target.files);e.target.value=''};
addEventListener('dragover',e=>{e.preventDefault();document.body.classList.add('over')});addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('over')});
addEventListener('drop',e=>{e.preventDefault();document.body.classList.remove('over');if(e.dataTransfer.files.length){if(!$('di').open)location.hash='livre';importer(e.dataTransfer.files)}});

/* ---- saisons ---- */
const FAM={l:["Légumes","_legumes"],f:["Fruits","_fruits"],v:["Viandes et gibier","_viande"],m:["Produits de la mer","_mer"]};
const motif=p=>{if(p.n==='Maigre')return/(?:\d|(?:^|[^\p{L}])(?:de|du|un|le))\s+maigres?(?![\p{L}-])/u;const n=(p.x||p.n).toLowerCase().replace(/[-]/g,'[- ]').split(' ').map(m=>m+'(?:s|x)?').join(' ');const alt=p.x?'|'+p.n.split(',')[0].toLowerCase().split(' ').map(m=>m+'(?:s|x)?').join(' '):'';const plus=PRODUITS.filter(q=>q!==p&&q.n.startsWith(court(p)+' ')).map(q=>q.n.slice(court(p).length+1).toLowerCase());if(p.n==='Céleri-branche')plus.push('rave');if(p.n==='Courge')plus.push('longue de nice');return new RegExp('(?:^|[^\\p{L}])(?:'+n+alt+')(?![\\p{L}-])'+(plus.length?'(?! (?:'+plus.join('|')+')s?(?!\\p{L}))':''),'u')};
/* Ce qui porte le nom d'un produit sans en être : pomme de terre, amidon de maïs, tomates mûres, citron vert… */
const nettoie=s=>s.toLowerCase().replace(/huile[^\n]*? ou (?:de |d['’])(?:noix|noisettes?)(?!\p{L})|(?:double |triple )?concentré de tomates?/gu,' ').replace(/pommes?(?: de terre| dauphines?| duchesses?| pont-neuf| anna| macaire| allumettes?| frites| noisettes?)|(?:amidon|fécule|farine|semoule|huile|sirop) de (?:maïs|noix|noisettes?|pommes?|châtaignes?)|encres? de seiches?|citrons? verts?|(?<=\p{L}{4,} )(?<!(?:avec|pour|sans) )mûres?(?!\p{L})/gu,' ').replace(/pépins? de raisins?|graines? de (?:courge|potiron|fenouil)|noix de (muscade|beurre|coco|cajou|pécan|veau|jambon|saint)|pâte à choux?|poudre de noisettes? de beurre|beurre noisette|fèves? (?:de cacao|(?:de )?tonka)|fond[s]? d'artichauts? en conserve/g,' ');
/* Un fond de veau n'est pas du veau ; la pomme de terre, effacée pour ne pas compter comme une pomme, se cherche dans le texte entier. */
const nettoieV=s=>s.toLowerCase().replace(/(?:fonds?|jus|bouillons?|graisse|gélatine|glace)(?: (?:brun|blanc|clair|lié|corsé))? (?:de |d')\p{L}+/gu,' ');
/* Texte où chercher les produits, titre en première ligne. « Céleri » seul veut dire céleri-branche, sauf si la fiche parle de céleri-rave : c'est alors lui. « Branche de céleri » reste une branche. */
const texteP=f=>{const s=f.titre+'\n'+(f.ingredients||(f.projet==='maurice'?f.texte:''));return/céleris?[- ]raves?(?!\p{L})/iu.test(s)?s.replace(/céleris?[- ]raves?(?!\p{L})/giu,'céleri-rave').replace(/(?<!(?:branches?|côtes?|tiges?) de )céleris?(?!\p{L}|[- ](?:raves?|branches?)(?!\p{L}))/giu,'céleri-rave'):s};
/* Produits trouvés dans chaque fiche, gardés tant que son titre et ses ingrédients ne changent pas. Jamais sur la fiche : elle serait enregistrée avec. */
const VUP=new Map,produitsF=f=>{const s=f.titre+'\n'+(f.ingredients||(f.projet==='maurice'?f.texte:''));let c=VUP.get(f.id);if(c?.s!==s)VUP.set(f.id,c={s,r:new Map});return c};
const avec=p=>{const r=p.r??=motif(p),e=p.f==='v'||/^Pomme de terre/.test(p.n);return F.filter(f=>{if(f.projet==='marius')return false;const c=produitsF(f);let v=c.r.get(p);if(v===undefined){c.t??=texteP(f);c.r.set(p,v=r.test(e?c.v??=nettoieV(c.t):c.n??=nettoie(c.t)))}return v})};
const CLE=['janv.','févr.','mars','avril','mai','juin','juil.','août','sept.','oct.','nov.','déc.'],suit=m=>m%12+1,prec=m=>(m+10)%12+1;
let MAI=new Date().getMonth()+1;
/* L'appli reste ouverte des jours, surtout au téléphone : le mois en cours suit le calendrier. */
const calendrier=()=>{const m=new Date().getMonth()+1;if(m===MAI)return;if(mois===MAI)mois=m;MAI=m;angle=null;tout()};setInterval(calendrier,6e4);addEventListener('visibilitychange',()=>{if(!document.hidden)calendrier()});
let affi=ls.get('saisons','mois');
const de=m=>(/^[aeiouâéè]/.test(MO[m-1])?"d'":'de ')+MO[m-1],jusq=m=>"Jusqu'en "+MO[m-1];
const fini=(p,m)=>{if(p.m.length===12)return 0;while(p.m.includes(suit(m)))m=suit(m);return m};
const periodes=p=>p.m.length===12?"toute l'année":p.m.filter(m=>!p.m.includes(prec(m))).sort((a,b)=>a-b).map(m=>{const f=fini(p,m);return f===m?'en '+MO[m-1]:de(m)+' à '+MO[f-1]}).join(' et ');
const court=p=>p.n.split(',')[0];
/* Roue des mois : elle tourne pour amener le mois choisi sous la flèche ; les noms restent droits (la variable --r anime l'ensemble). */
const TEINTES={_hiver:['#cfe3f3','#2f5878'],_printemps:['#fbd3e1','#a8386a'],_ete:['#ffe08a','#a66300'],_automne:['#f6c39a','#8f3b14']};
let angle=null;const parts12=T.map(m=>{const pt=(r,a)=>{a=(a-90)*Math.PI/180;return(r*Math.cos(a)).toFixed(1)+' '+(r*Math.sin(a)).toFixed(1)},a=(m-1)*30,d=12.4,arc=R=>`M${pt(100,a-d+1.5)}L${pt(R,a-d)}A${R} ${R} 0 0 1 ${pt(R,a+d)}L${pt(100,a+d-1.5)}A100 100 0 0 0 ${pt(100,a-d+1.5)}z`;return{p:arc(182),g:arc(194),t:pt(143,a).split(' '),o:pt(171,a).split(' ')}});
const maj1=s=>s[0].toUpperCase()+s.slice(1);
function tourne(n,saison){const r=$('mois');
 if(angle===null){angle=-(mois-1)*30;r.innerHTML=`<svg viewBox="-206 -264 412 468" role="group"><g class="tr">${T.map((m,i)=>{const x=parts12[i];return`<g data-m="${m}"><path class="s"/><g class="n" style="--x:${x.t[0]}px;--y:${x.t[1]}px"><text y="6" font-size="18">${CLE[i]}</text></g>${m===MAI?`<circle cx="${x.o[0]}" cy="${x.o[1]}" r="4.500"/>`:''}</g>`}).join('')}</g><g class="fl"><path d="M-78-258H78A14 14 0 0 1 92-244V-228A14 14 0 0 1 78-214H15L0-194L-15-214H-78A14 14 0 0 1-92-228V-244A14 14 0 0 1-78-258z"/><text y="-228" font-size="23"></text></g><g class="l ce" transform="translate(-28 -58) scale(2.33)"></g><text class="nb" y="42" font-size="24"></text><text class="de" y="64" font-size="15">ce mois-ci</text></svg>`}
 else{let d=(-(mois-1)*30-angle)%360;if(d>180)d-=360;if(d<-180)d+=360;angle+=d}
 r.style.setProperty('--r',angle);A('g[data-m]',r).forEach(g=>{const m=+g.dataset.m,on=m===mois,[cl,fo]=TEINTES[sais(m)[0]],q=g.querySelector('path');g.classList.toggle('on',on);q.setAttribute('d',parts12[m-1][on?'g':'p']);q.style.fill=q.style.stroke=on?fo:cl;const c=g.querySelector('circle');if(c)c.style.fill=on?'#fff':fo});
 r.querySelector('.fl path').style.fill=TEINTES[sais(mois)[0]][1];r.querySelector('.fl text').textContent=maj1(MO[mois-1]);{const c=r.querySelector('.ce');c.innerHTML=`<g class="lis">${PIC[saison]}</g>`+PIC[saison];c.style.setProperty('--c',trait(saison))}r.querySelector('.nb').textContent=pl(n,'produit');
 r.setAttribute('aria-valuenow',mois);r.setAttribute('aria-valuetext',MO[mois-1]+', '+pl(n,'produit'))}
const choisis=m=>{m=(m+11)%12+1;if(m!==mois){mois=m;saisons()}};
/* Ce qui contient q ; si rien ne le contient, ce dont les mots commencent par ceux de q, sans pluriel, accent ni trait d'union. */
const trouveN=(q,L,nom)=>{if(!q)return()=>true;const f=x=>sans(nom(x)).includes(q),m=motsT(q).split(' ').filter(Boolean);return!m.length||L.some(f)?f:x=>(h=>m.every(w=>h.includes(' '+w)))(' '+motsT(nom(x)))};
let vieuxS=true;const saisons=()=>tient(saisons1);function saisons1(){vieuxS=false;
 const q=sans($('qp').value.trim()),lu=trouveN(q,PRODUITS,p=>p.n+' '+(p.x||'')),ok=p=>(!fam||p.f===fam)&&lu(p),an=affi==='annee',s=sais(mois);
 const S=PRODUITS.filter(p=>p.m.includes(mois)),deb=p=>!p.m.includes(prec(mois)),fin=p=>!p.m.includes(suit(mois)),nom=l=>l.slice(0,6).map(p=>court(p).toLowerCase()).join(', ');
 const D=S.filter(p=>(fam||'lf').includes(p.f)&&deb(p)),Z=S.filter(p=>(fam||'lf').includes(p.f)&&fin(p));
 pose($('mp'),an?'_saisons':s[0]);$('mt').textContent=an?"Toute l'année":MO[mois-1][0].toUpperCase()+MO[mois-1].slice(1);
 $('ms').textContent=an?"Légumes et fruits : les mois de récolte seulement, sans la garde. Gibier : la chasse ouverte. La colonne teintée correspond "+(mois===MAI?'à ce mois-ci.':'au mois choisi.'):[D.length&&'Arrivent : '+nom(D)+'.',Z.length&&'Dernier mois pour : '+nom(Z)+'.'].filter(Boolean).join(' ')||pl(S.length,'produit')+' de saison, sans arrivée ni départ.';
 A('#vue button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===affi));
 if(!an){pose($('mp'),'_saisons');$('mt').textContent='Saisons'}$('mi').innerHTML=(mois===MAI?'':`<b>●</b> ${MO[MAI-1]} : mois en cours<br>`)+[D.length&&'<b>Arrivent :</b> '+nom(D)+'.',Z.length&&'<b>Dernier mois :</b> '+nom(Z)+'.'].filter(Boolean).join('<br>');
 $('v-saisons').classList.toggle('annuel',an);tourne(S.filter(ok).length,s[0]);
 $('fam').innerHTML=[['','Tout','_saisons'],...Object.entries(FAM).map(([k,v])=>[k,...v])].map(([k,n,i])=>`<button class="chip" data-f="${k}" aria-pressed="${k===fam}">${pic(i)}${{m:'Mer',v:'Viande'}[k]||n}</button>`).join('');
 const G=Object.entries(FAM).map(([k,v])=>[v,(an?PRODUITS:q?PRODUITS:S).filter(p=>p.f===k&&ok(p)).sort((a,b)=>an?a.n.localeCompare(b.n,'fr'):(b.m.includes(mois)-a.m.includes(mois))||(a.m.length===12)-(b.m.length===12)||(fin(b)||deb(b))-(fin(a)||deb(a))||a.n.localeCompare(b.n,'fr'))]).filter(([,l])=>l.length);
 const id=p=>PRODUITS.indexOf(p),nf=p=>{const n=avec(p).length;return n?`<span class="nf">${pl(n,'fiche')}</span>`:''};
 const etat=p=>!p.m.includes(mois)?`<small>${esc(periodes(p)[0].toUpperCase()+periodes(p).slice(1))}</small>`:p.m.length===12?"<small>Toute l'année</small>":fin(p)?'<small class="fin">Dernier mois</small>':deb(p)?`<small class="nou">Arrive</small>`:`<small>${jusq(fini(p,mois))}</small>`;
 $('prod').innerHTML=G.map(([v,l])=>an?`<div class="card anee"><div class="l t"><b>${v[0]}</b>${T.map(m=>`<span class="${m===mois?'ici':''}"><i class="lo1">${CLE[m-1]}</i><i class="co1">${MO[m-1][0].toUpperCase()}</i></span>`).join('')}</div>${l.map(p=>`<button class="l" data-p="${id(p)}" aria-label="${esc(p.n)}, ${esc(periodes(p))}"><b>${pic(p.n)}${esc(court(p))}</b>${T.map(m=>`<span class="m${m===mois?' ici':''}${p.m.includes(m)?' o'+(m===1||!p.m.includes(m-1)?' d':'')+(m===12||!p.m.includes(m+1)?' e':''):''}"></span>`).join('')}</button>`).join('')}</div>`:`<h2>${pic(v[1])}${v[0]} <span>${l.length}</span></h2><div class="tu">${l.map(p=>`<button data-p="${id(p)}">${pic(p.n)}<b>${esc(court(p))}</b>${etat(p)}${nf(p)}</button>`).join('')}</div>`).join('')||'<p class="card" style="margin-bottom:20px">Aucun produit ne porte ce nom dans le calendrier.</p>';
 decor()}
{const r=$('mois');let p=null,glisse=false;const ang=e=>{const b=r.firstChild.getBoundingClientRect(),k=b.width/412;return Math.atan2(e.clientY-b.top-264*k,e.clientX-b.left-206*k)*180/Math.PI};
 r.onpointerdown=e=>{if(e.button)return;p={a:ang(e),cumul:0,depart:angle};glisse=false};
 r.onpointermove=e=>{if(!p)return;let d=ang(e)-p.a;if(d>180)d-=360;if(d<-180)d+=360;p.a+=d;p.cumul+=d;if(!glisse&&Math.abs(p.cumul)<5)return;if(!glisse){glisse=true;r.setPointerCapture(e.pointerId);r.classList.add('prise')}
  angle=p.depart+p.cumul;const v=angle,m=((Math.round(-angle/30)%12)+12)%12+1;if(m!==mois){mois=m;saisons();angle=v}r.style.setProperty('--r',v)};
 const lache=()=>{if(!p)return;p=null;if(glisse){r.classList.remove('prise');void r.offsetWidth;tourne(+r.querySelector('.nb').textContent.split(' ')[0],sais(mois)[0]);setTimeout(()=>glisse=false,0)}};
 r.onpointerup=r.onpointercancel=lache;r.onclick=e=>{if(glisse)return;const g=e.target.closest('g[data-m]');if(g)choisis(+g.dataset.m)};
 r.onkeydown=e=>{const d={ArrowRight:mois+1,ArrowUp:mois+1,ArrowLeft:mois-1,ArrowDown:mois-1,Home:1,End:12}[e.key];if(d!==undefined){e.preventDefault();choisis(d)}};$('mav').onclick=()=>choisis(mois-1);$('map').onclick=()=>choisis(mois+1)}
/* Un clic sur Favoris ouvre la rubrique et la liste ; un autre replie la liste. */
const plie=v=>{const n=document.querySelector('aside nav');n.classList.toggle('plie',v);n.querySelector('a[href="#favoris"]').setAttribute('aria-expanded',!v)};/* Replié à chaque ouverture (Arthur, 25 décembre 2026) : rien n'est mémorisé. */plie(true);
document.querySelector('aside nav').addEventListener('click',e=>{if(e.target.closest('a[href="#favoris"]'))plie(ici==='favoris'&&!document.querySelector('aside nav').classList.contains('plie'))});
$('vue').onclick=e=>{const b=e.target.closest('button');if(b){affi=b.dataset.v;ls.set('saisons',affi);saisons()}};
$('fam').onclick=e=>{const b=e.target.closest('button');if(b){fam=b.dataset.f;saisons()}};$('qp').oninput=saisons;
function produit(p){const l=avec(p);peint($('dp'),RUB.livre);peint($('dp'),sais(p.m.includes(mois)?mois:p.m[0]).slice(1));$('dp').dataset.f='';pose($('pp'),p.n);$('pn').firstChild.textContent=p.n;$('pt').textContent=(p.f==='m'?'Recommandé ':'lf'.includes(p.f)?'Récolte ':p.m.length===12?'Disponible ':/^Dates de chasse/.test(p.t)?'Chasse ouverte ':'Proposé ')+periodes(p)+'.'+(p.t?' '+p.t:'');if('lf'.includes(p.f))$('pt').insertAdjacentHTML('beforeend','<span class="sm mut" style="display:block">'+({A:"Mois vérifiés sur les récoltes suivies par le ministère de l'Agriculture.",U:'Une seule source : mois à confirmer.'}[SRC[p.n]]||'Mois vérifiés sur plusieurs sources.')+'</span>');
 $('pm').innerHTML=T.map(m=>`<span class="${p.m.includes(m)?'o':''}">${CLE[m-1]}</span>`).join('');{const i=INFO[p.n];$('pl').textContent=i?i[0]:'';$('pq').textContent=i?i[5]:'';$('pi').innerHTML=i?[['Après la récolte',GARDE[p.n]],['Bien choisir',i[1]],['Conserver',i[2]],['En cuisine',i[3]],['Attention',i[4]]].filter(x=>x[1]).map(([t,x])=>`<div${t==='Attention'?' class=at':''}><b>${t}</b>${esc(x)}</div>`).join(''):'';$('dp').scrollTop=0}$('ph').textContent=l.length?'Dans le livre':'Aucune fiche du livre n\'utilise encore ce produit.';
 $('pf').innerHTML=l.map(f=>`<button class="b" data-id="${esc(f.id)}">${pic(picF(f))}${esc(f.titre)}</button>`).join('');$('dp').showModal()}
$('prod').onclick=e=>{const b=e.target.closest('[data-p]');if(b)produit(PRODUITS[b.dataset.p])};
$('px').onclick=()=>$('dp').close();$('pf').onclick=e=>{const b=e.target.closest('button');if(b){$('dp').close();vue=[];voir(b.dataset.id)}};

/* ---- teinte et onglets ---- */
const nuit=v=>{if(v)document.documentElement.dataset.t='nuit';else delete document.documentElement.dataset.t;$('nuit').setAttribute('aria-pressed',v);$('nuit').lastChild.textContent=v?'Mode jour':'Mode nuit';ls.set('teinte',v?'nuit':'jour')};
nuit(ls.get('teinte')==='nuit');$('nuit').onclick=()=>nuit(document.documentElement.dataset.t!=='nuit');
/* L'outil ouvert est dans l'adresse (#outils/minuteur) ; #outils seul rouvre le dernier utilisé. */
function outil(o){ls.set('outil',o);$('ot').textContent={q:'Quantités',m:'Minuteurs',t:'Cuissons'}[o];for(const x of['q','m','t'])$('o-'+x).hidden=x!==o}
$('mini').onclick=$('mini2').onclick=()=>location.hash='outils/minuteur';
/* Outils se déplie comme Favoris : un clic ouvre, un autre replie. */
const plieO=v=>$('no').setAttribute('aria-expanded',!v);plieO(true);
const etroit=matchMedia('(max-width:820px)');
$('no').addEventListener('click',e=>{const o=$('no').getAttribute('aria-expanded')==='true';if(etroit.matches){e.preventDefault();return plieO(o)}plieO(ici==='outils'&&o)});
/* Menu du téléphone : s'ouvre avec les trois barres, se ferme en choisissant, en touchant à côté, en le poussant vers la gauche ou avec Échap. */
$('hl').prepend(document.querySelector('.mq svg').cloneNode(true));
const menu=v=>{const R=document.documentElement;if(R.classList.contains('menu')===v)return;R.classList.toggle('menu',v);$('mb').setAttribute('aria-expanded',v);for(const e of[document.querySelector('main'),document.querySelector('.haut')])e.inert=v;if(v)$('menu').querySelector('a').focus({preventScroll:true});else $('mb').focus({preventScroll:true})};
$('mb').onclick=()=>menu(true);$('voile').onclick=()=>menu(false);etroit.onchange=()=>menu(false);
$('menu').addEventListener('click',e=>{if(e.target.closest('#fl button,#bp')||e.target.closest('nav a:not(#no)')&&!e.target.closest('.ch'))menu(false)});
document.querySelector('aside nav a[href="#favoris"] .ch').addEventListener('click',e=>{if(etroit.matches){e.preventDefault();e.stopPropagation();plie(!document.querySelector('aside nav').classList.contains('plie'))}});
addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
{let x=null,y;$('menu').addEventListener('touchstart',e=>{x=e.touches[0].clientX;y=e.touches[0].clientY},{passive:true});$('menu').addEventListener('touchend',e=>{const t=e.changedTouches[0];if(x!==null&&x-t.clientX>60&&Math.abs(t.clientY-y)<60)menu(false);x=null},{passive:true})}

/* ---- animation des boutons ---- */
/* Un bouton s'enfonce un peu sous le doigt, puis revient. Quelques pixels au plus, quelle que soit sa taille. Propriété scale : elle ne gêne ni transform ni la mise en page. */
{const calme=matchMedia('(prefers-reduced-motion:reduce)'),creux=e=>1-Math.min(.07,8/Math.max(e.offsetWidth,1));let t=null;
 const cible=e=>{const b=e.target.closest?.('button,a[href],summary');return b&&!b.disabled&&b.id!=='k-v'&&!calme.matches?b:null};
 /* Beaucoup de boutons sont redessinés quand on les touche : on retrouve alors le nouveau, au même rang dans la même zone. */
 const place=b=>{const z=b.parentNode.closest('[id]');return z&&{z,i:A('button,a[href]',z).indexOf(b),n:A('button,a[href]',z).length}};
 const enfonce=()=>{if(t&&!t.a){t.d=Date.now();t.a=t.b.animate([{scale:1},{scale:t.k}],{duration:70,easing:'ease-out',fill:'forwards'})}};
 const revient=(b,k)=>b.animate([{scale:k},{scale:1+(1-k)*.35,offset:.55},{scale:1}],{duration:260,easing:'ease-out'});
 const lache=()=>{if(!t)return;const x=t;clearTimeout(x.m);enfonce();t=null;setTimeout(()=>{x.a.cancel();let b=x.b;if(!b.isConnected&&x.p){const l=A('button,a[href]',x.p.z);b=l.length===x.p.n?l[x.p.i]:null}if(b?.isConnected)revient(b,x.k)},Math.max(0,80-(Date.now()-x.d)))};
 const annule=()=>{if(!t)return;clearTimeout(t.m);t.a?.cancel();t=null};
 addEventListener('pointerdown',e=>{annule();const b=e.button?null:cible(e);if(!b)return;t={b,k:creux(b),p:place(b),x:e.clientX,y:e.clientY};/* Au doigt, on attend un peu : le geste peut être un défilement. */if(e.pointerType==='touch')t.m=setTimeout(enfonce,60);else enfonce()},{capture:true,passive:true});
 addEventListener('pointermove',e=>{if(t&&Math.hypot(e.clientX-t.x,e.clientY-t.y)>10)annule()},{capture:true,passive:true});
 addEventListener('pointerup',lache,{capture:true,passive:true});for(const n of['pointercancel','blur'])addEventListener(n,annule,{capture:n!=='blur',passive:true});
 /* Au clavier aussi. */addEventListener('click',e=>{if(e.detail||!e.isTrusted)return;const b=cible(e);if(b)revient(b,creux(b))},{capture:true,passive:true})}

/* ---- quantités ---- */
/* Une fraction tapée est comprise : « 1/2 », « 1 1/2 », « ½ », « 2½ ». */
const nbr=s=>{const f=String(s).trim().match(/^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)(?!\d)/),g=!f&&String(s).trim().match(/^(\d*)\s*([½¼¾⅓⅔])/);return f?+f[3]?+(f[1]||0)+f[2]/f[3]:NaN:g?+g[1]+FRAC[g[2]]:nbr0(s)},nbr0=s=>parseFloat(String(s).replace(/[\s\u00a0\u202f]/g,'').replace(',','.'));
/* Nombre à l'écran. La quantité de la fiche (k = 1) reste telle quelle. Un kilo ou un litre garde ses grammes, 10 g près au-delà de dix. */
const ecr=(n,u='',k)=>{const a=p=>Math.round(n*p)/p,g=/^\s*(?:kg|l|litres?)$/i.test(u);return(k===1?a(1e3):g?a(n>=10?100:1e3):/^\s*[cd]l$/i.test(u)?a(n>=100?1:n>=10?10:100):n>=100?a(1):n>=10?a(2):n>=1?a(10):a(100)).toLocaleString('fr-FR')};
/* Une ligne devient { v, w, u, nom } : quantité, borne haute éventuelle, unité, produit. */
const FRAC={'½':.5,'¼':.25,'¾':.75,'⅓':1/3,'⅔':2/3},NB='(?:\\d+\\/\\d+|(?:\\d{1,3}(?:[ \\u00a0\\u202f]\\d{3})+|\\d+)(?:[.,]\\d+)?(?:\\s?[½¼¾⅓⅔])?|[½¼¾⅓⅔])';
const UN='(?:kg|mg|g|grammes?|ml|cl|dl|l|litres?|cuillères?(?: à | rases? à )(?:soupe|café)|cuillerées?(?: à (?:soupe|café))?|c\\.? ?à ?\\.?[sc]\\.?|pincées?|gousses?|feuilles?|branches?|brins?|sachets?|tranches?|bottes?|pièces?|tours?|traits?|gouttes?)(?![\\p{L}])';
const val=s=>{const f=s.match(/[½¼¾⅓⅔]/),x=s.replace(/[½¼¾⅓⅔]/,'').trim();if(x.includes('/')){const[a,b]=x.split('/');return a/b}return(x?nbr(x):0)+(f?FRAC[f[0]]:0)};
const R1=new RegExp('^('+NB+')(?:\\s*(?:à|-|–|ou)\\s*('+NB+'))?\\s*('+UN+')?\\s*(.*)$','iu'),R2=new RegExp('^([\\p{L}][^:]*?)\\s*:\\s*('+NB+'.*)$','u'),POIDS='(?:kg|g|ml|cl|dl|l|œufs?|jaunes?|blancs?)(?![\\p{L}\\d])',
 UPOIDS=new RegExp('^'+POIDS,'iu'),PARL='par (?:litre|l|kg|kilo|kilogramme|personne|pièce|portion|part)(?![\\p{L}])',RATIO=new RegExp('^(?:'+NB+')\\s*(?:%|parts? (?:de |d[\'’])|(?:[^,;()\\d]*\\s)?'+PARL+')','iu'),PAR=new RegExp('^[^,;()\\d]*\\s'+PARL,'iu'),
 COMPTE=new RegExp('(?:^|[\\s(])(?:'+NB+'|une?|deux|trois|quatre|cinq|six|huit|dix|douze)\\s+(?!'+POIDS+')[\\p{L}\'’ -]+?\\s(?:de |d[\'’])(?:environ )?$','iu');
const TITRE=/^(pour|pâte|crème|garniture|appareil|sauce|finition|montage|décor|biscuit|sirop|ganache|glaçage|marinade|farce|accompagnement|levain|poolish|dorure|insert|mousse|bouillon|jus)\b/i;
function ligne(l){l=l.trim().replace(/^[-•*]\s*/,'');const d=l.match(R2),m=(d?d[2]:l).match(R1);
 // « 25 % de beurre », « 1 part de farine », « 30 g par litre » : une proportion ne change pas avec les portions.
 if(m&&(RATIO.test(d?d[2]:l)||d&&/^(?:proportions?|variante|.* réparti)$/i.test(d[1])))return{no:l};
 if(!m)return/:$/.test(l)||(TITRE.test(l)&&!/\d/.test(l)&&l.length<60&&!/\.$/.test(l))?{ti:l.replace(/\s*:$/,'')}:{no:l};
 let r=m[4],nom=d?d[1]+(r?' '+r:''):r.replace(/^(environ )?(?:de |d['’]|du |des )(.*)$/i,(x,e,n)=>n+(e?' (environ)':''));return{v:val(m[1]),w:m[2]?val(m[2]):null,u:m[3]||'',nom:nom?nom[0].toUpperCase()+nom.slice(1):'Quantité'}}
const accord=(u,n)=>/^(kg|mg|g|ml|cl|dl|l|c\b.*)$/i.test(u)||!u?u:/^(cuill\S*)(.*)$/i.test(u)?u.replace(/^(cuill\S*?)s?(?=\s|$)/i,n>=2?'$1s':'$1'):u.replace(/s$/,'')+(n>=2?'s':'');
// Seuls les nombres suivis d'une unité de poids, de volume ou d'œufs changent dans le texte : « T55 », « 82 % » ou « 24 cm » restent tels quels.
// Quand la ligne compte des pièces, « de 150 g » est le poids d'une pièce : il ne change pas.
const compteP=u=>!/^(?:(?:kg|mg|g|ml|cl|dl|l)$|gramm|litre)/i.test(u||'');
// Un second ingrédient sur la même ligne suit aussi : « et 1 botte d'aneth », « soit 8 pièces », « (1 poulet de 1,9 kg) », où le poids d'un poulet reste le même.
const HORS=/^(?:cm|mm|m|min|mn|h|s|j|e|er|ème|fois|heures?|minutes?|secondes?|jours?|nuits?|semaines?|mois|ans?|étages?|par)(?!\p{L})/iu,plus=(m,a,n)=>a<2&&n>=2&&!/[sxz]$/i.test(m)?m+(/(?:eau|eu)$/i.test(m)?'x':'s'):m;
// « 5 à 6 gousses » : les deux nombres suivent. « soit une demi-pomme » aussi.
const R4=new RegExp('(?<![\\p{L}\\d.,])('+NB+')(?:(\\s*(?:à|ou|-|–)\\s*)('+NB+'))?(\\s*)([\\p{L}]*)','gu');
const ajuste=(t,k,u='g')=>k===1?t:t.replace(R4,(x,n,m,n2,e,mot,i)=>{const av=t.slice(0,i),ap=t.slice(i+x.length-mot.length),v=val(n2||n),dit=w=>ecr(val(n)*k,w,k)+(n2?m+ecr(v*k,w,k):'')+e;
 if(UPOIDS.test(ap)){if(COMPTE.test(av)||compteP(u)&&/(?:^|\s)(?:de |d['’])(?:environ )?$/i.test(av)&&!av.includes('(')||PAR.test(' '+ap))return x;const p=/^(?:œuf|jaune|blanc)/i.test(mot);return dit(p?'':mot)+(p?plus(mot,v,v*k):mot)}
 if(!mot||HORS.test(ap)||!/(?:(?:^|\s)(?:et|soit|plus|\+)\s+|\(|,\s+)(?:environ |soit )?$/i.test(av)||PAR.test(ap))return x;return dit('')+plus(mot,v,v*k)})
 .replace(/((?:^|\s)soit (?:environ )?|\((?:environ |soit )?)une? demi[- ](?!heure|journée)(\p{L}+)/giu,(x,a,mot)=>a+ecr(k/2,'',k)+' '+plus(mot,.5,k/2));
/* Une remarque (« Beurre : environ 200 g clarifié ») suit les portions, phrase par phrase. Une proportion ou une dose « par litre », « par tuile » ne change pas. */
const FIXE=/(?<!\p{L})(?:proportions?|parts?|par (?!rapport|exemple|ailleurs|dessus|dessous|contre)\p{L}+)(?!\p{L})/iu,remarque=(t,k)=>k===1?t:t.split(/(?<=[.;])(?=\s)/).map(p=>FIXE.test(p)?p:ajuste(p,k)).join('');
/* Toutes les lignes d'une liste : une ligne restée en suspens reprend la suivante, et un intitulé sans quantité devient un titre quand des quantités le suivent. */
const DENREE=/^(?:sel|poivre|huile|beurre|eau|sucre|farine|piment|muscade|quelques|un peu|fleur)(?!\p{L})/iu;
const INTITULE=/^(?:assaisonnement|cuisson|coloration|mouillement|liaison|crémage|réduction|dressage)(?: \([^)]*\))?$/i,COUPEE=(a,l)=>a.length>=40&&!/^\d|[.;:!?]$/.test(a)&&/^\p{Lu}[\p{L}-]*\.$/u.test(l);
function lignes(t){const o=[];for(const l of t.split('\n').map(l=>l.trim()).filter(Boolean))o.length&&(PENDANT.test(o.at(-1))||COUPEE(o.at(-1),l))?o[o.length-1]+=' '+l:o.push(l);const R=o.map(ligne);
 return R.map((r,i)=>r.no&&R[i+1]&&!R[i+1].ti&&INTITULE.test(r.no)?{ti:r.no}:r.no&&R[i+1]?.v!=null&&/^\p{Lu}[^\d.]*(?:\(environ [^)]*\))?$/u.test(r.no)&&r.no.length<60&&(!i||!DENREE.test(r.no))?{ti:r.no}:r)}
const oeufs=(r,k)=>{const n=r.v*k;if(r.u||r.w||Math.abs(n-Math.round(n))<.05)return'';const g=/^jaunes?\b/i.test(r.nom)?20:/^blancs?\b/i.test(r.nom)?30:/^œufs?\b/i.test(r.nom)?50:0;return g?`<small>Environ ${Math.round(n*g)} g, à ${g} g pièce</small>`:''};
/* Rendement annoncé dans le bandeau : « 20 tuiles », « Pour 8 personnes ». */
function rendement(f){for(const s of String(f.infos||'').split('·')){if(/\d\s*(min|h|°|%|kcal|j)(?![\p{L}])/iu.test(s))continue;const m=s.match(/((?:\d{1,3}(?:[ \u00a0\u202f]\d{3})+|\d+)(?:[.,]\d+)?)(?:\s*à\s*\d+)?\s+([\p{L}]+)/u);if(m)return[m[1],m[2]]}return['1','recette']}
const EX={id:'',nom:'Pâte à crêpes',ing:'500 g de farine\n4 œufs\n1 l de lait entier\n60 g de beurre\n5 g de sel fin',q1:'4',q2:'10',un:'portions',ex:1};
let S=(o=>o&&typeof o.ing==='string'?{id:'',nom:'Liste collée',un:'portions',...o}:{...EX})(ls.get('quantites'));if(S.ing===EX.ing&&!S.id)S={...EX,...S,nom:EX.nom,ex:1};
/* Les moules rond et carré ont disparu (1.24.0). Un réglage enregistré avec eux garde ses quantités ; migre() le dira en portions dès que le livre est là. */
const fmtQ=x=>(Math.round(x*100)/100).toLocaleString('fr-FR'),MOULE=/^(?:Moule|Cadre) de /;let aMigrer=true;
if(S.mode&&S.mode!=='n'){S.k=S.k>0&&isFinite(S.k)?S.k:1;S.q1=S.id?'1':'4';S.un=S.id?'recette':'portions';S.q2=fmtQ(nbr(S.q1)*S.k);S.mig=1}delete S.mode;
if(!(S.k>0&&isFinite(S.k))){S.k=nbr(S.q2)/nbr(S.q1);if(!(S.k>0&&isFinite(S.k))){S.k=1;S.q2=S.q1}}
const libQ=(q,un)=>!q||un==='recette'?'':pluriel(q,un);
function migre(){if(!aMigrer||!F.length)return;aMigrer=false;const o=suivi();let n=0;for(const i in o)if(MOULE.test(o[i].l||'')){const f=F.find(f=>f.id===i),[q,un]=f?rendement(f):['1','recette'];o[i].l=o[i].k>0?libQ(fmtQ(nbr(q)*o[i].k),un):'';n++}if(n)ls.set('cuisine',o);
 if(S.mig){delete S.mig;const f=F.find(f=>f.id===S.id);if(f){[S.q1,S.un]=rendement(f);S.q2=fmtQ(nbr(S.q1)*S.k)}calc()}}
/* Fenêtre de choix : recherche, trois dernières recettes, puis une collection à déplier à la fois. */
const listeG=k=>{const l=ls.get(k,[]);return Array.isArray(l)?l:[]},recents=()=>listeG('recettes').map(i=>F.find(f=>f.id===i)).filter(Boolean).slice(0,3);
function choix(){if(!$('dq').open)return;const q=sans($('qr').value.trim()).split(/\s+/).filter(Boolean),R=range('maurice').concat(range('marcel').filter(f=>f.ingredients)),
 bt=(f,s)=>`<button data-id="${esc(f.id)}" data-f style="${teint(style(f))}" aria-pressed="${S.id===f.id}">${pic(picF(f))}<span>${esc(f.titre)}${s?`<small>${esc(s)}</small>`:''}</span></button>`,ou=f=>clair(dos(f)),tete=f=>f.projet==='marcel'?'Savoirs':segs(f)[0]||'Autres';
 if(!R.length)return $('cl').innerHTML='<p class="mut">Les recettes rangées dans le livre apparaîtront ici. En attendant, vous pouvez lire un PDF ou coller une liste.</p>';
 if(q.length){const nom=f=>f.titre+' '+f.categorie+' '+dos(f);let l=R.filter(f=>(h=>q.every(m=>h.includes(m)))(sans(nom(f))));if(!l.length)l=R.filter(trouveN(q.join(' '),[],nom));return $('cl').innerHTML=l.length?`<div class="rec">${l.map(f=>bt(f,ou(f))).join('')}</div>`:'<p class="mut">Aucune recette à ce nom.</p>'}
 const G=new Map,K=collections('maurice');for(const f of R){const k=tete(f);(G.get(k)||G.set(k,[]).get(k)).push(f)}const re=recents();
 $('cl').innerHTML=(re.length?`<h4>Dernières recettes</h4><div class="rec">${re.map(f=>bt(f)).join('')}</div><h4>Par collection</h4>`:'')+[...G].sort((a,b)=>(a[0]==='Savoirs')-(b[0]==='Savoirs')||K.findIndex(c=>c.nom===a[0])-K.findIndex(c=>c.nom===b[0])).map(([k,l,s=K.find(c=>c.nom===k)?.st||PARTS.marcel])=>`<details name="dq" data-f style="${teint(k==='Savoirs'?style(l[0]):s)}"${G.size===1?' open':''}><summary>${k==='Savoirs'?pic('_savoirs'):picC(s)}${esc(k)}<span>${l.length}</span>${CHEV}</summary><div class="li1">${l.map(f=>bt(f,segs(f).slice(1).join(', '))).join('')}</div></details>`).join('')}
A('[data-choisir]').forEach(b=>b.onclick=()=>{$('qr').value='';$('dq').showModal();choix();$('dq').querySelector('.db').scrollTop=0;if(etroit.matches)$('dqx').focus()});$('dqx').onclick=()=>$('dq').close();
$('qr').oninput=choix;
function prend(o){S={k:1,...o};$('ing').hidden=true;$('q1').value=S.q1;$('q2').value=S.q1;S.q2=S.q1;$('corr').setAttribute('aria-expanded',false);choix();calc()}
/* Un second encadré de quantités est ajouté sous la liste, sans être enregistré dedans. */
async function complete(f){let R;try{R=await lisEtapes(f)}catch{return}if(!R?.plus)return;while($('out').contains(document.activeElement))await new Promise(r=>setTimeout(r,300));if(S.id===f.id&&!S.plus){S.plus=R.plus;calc()}}
/* Une recette déjà ouverte en cuisine garde les portions qu'on y a choisies, et inversement. */
function repriseK(f){const a=suivi()[f.id];if(a?.pdf===f.pdf&&a.k>0&&isFinite(a.k)&&a.k!==1)facteur(a.k)}
function memoK(){const o=suivi(),a=S.id&&o[S.id];if(a&&S.k>0&&isFinite(S.k)){a.k=S.k;a.l=libQ(S.q2,S.un);ls.set('cuisine',o)}}
async function charge(f){ls.set('recettes',[f.id,...listeG('recettes').filter(i=>i!==f.id)].slice(0,8));const[n,un]=rendement(f);prend({id:f.id,nom:f.titre,ing:f.ingredients||'',q1:n,un});if(f.projet==='maurice'&&f.ingredients&&f.pdf)complete(f);repriseK(f);
 if(!f.ingredients&&f.pdf){$('ri').textContent='Lecture des ingrédients…';try{const x=await lire(new File([await octets(f)],'x.pdf'));if(x.ingredients){f.infos||=x.infos;f.partage?f.ingredients=x.ingredients:maj(f,{ingredients:x.ingredients});if(S.id===f.id){const[n,un]=rendement(f);prend({id:f.id,nom:f.titre,ing:x.ingredients,q1:n,un});repriseK(f)}return}}catch{}if(S.id===f.id){calc();montre()}}}
$('cl').onclick=e=>{const b=e.target.closest('button');if(b){$('dq').close();charge(F.find(f=>f.id===b.dataset.id));scrollTo(0,0)}};
const montre=()=>{$('ing').hidden=false;$('corr').setAttribute('aria-expanded',true)};
$('coller').onclick=()=>{$('dq').close();prend({id:'',nom:'Liste collée',ing:'',q1:'4',un:'portions'});montre();$('ing').focus()};
$('lirepdf').onclick=()=>$('file2').click();$('file2').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;$('dq').close();$('ri').textContent='Lecture du PDF…';toast('Lecture du PDF…');try{const x=await lire(f),[n,un]=rendement(x);prend({id:'',nom:x.titre,ing:x.ingredients,q1:n,un,projet:x.projet,categorie:x.categorie});if(!x.ingredients){montre();toast('Aucune liste « Ingrédients » trouvée dans ce PDF.')}}catch(er){calc();toast('Ce PDF ne peut pas être lu.')}};
$('corr').onclick=()=>{const o=$('ing').hidden;$('ing').hidden=!o;$('corr').setAttribute('aria-expanded',o);if(o)$('ing').focus()};
$('ing').oninput=()=>{S.ing=$('ing').value;if(S.ex){S.ex=0;S.nom='Liste collée'}calc()};
$('ing').onchange=()=>{const f=F.find(x=>x.id===S.id);if(f&&f.ingredients!==S.ing){if(f.partage){f.ingredients=S.ing;return}maj(f,{ingredients:S.ing});toast('Liste corrigée dans le livre')}};
let RL=[];
function calc(sauf){const k=S.k,ok=k>0&&isFinite(k),f=F.find(x=>x.id===S.id)||{projet:S.projet||'maurice',categorie:S.categorie||''},c=style(f);
 ls.set('quantites',S);$('res').hidden=!!S.ex;$('qv').hidden=!S.ex;peint($('res'),c);pose($('rp'),picF(f));$('rn').textContent=S.nom;$('cuq').hidden=!S.id||f.projet!=='maurice'||!f.id;if($('ing').value!==S.ing)$('ing').value=S.ing;
 for(const i of['q1','q2'])if($(i)!==document.activeElement)$(i).value=S[i];
 A('#ra [data-k]').forEach(b=>b.setAttribute('aria-pressed',Math.abs(b.dataset.k-k)<.001));
 $('l2').textContent=unite(S.q2,S.un);$('qo').hidden=!!S.id;$('q2').setAttribute('aria-label','Quantité voulue, '+S.un);
 $('coef').textContent=!ok?'Indiquez une quantité':k===1?'Quantités de la fiche':(S.id&&S.un!=='recette'?`Fiche : ${pluriel(S.q1,S.un)}, `:'')+'quantités × '+fmtQ(k);
 RL=lignes([S.ing,S.plus].filter(Boolean).join('\n'));const n=RL.filter(r=>r.v!=null).length;
 $('ri').textContent=n?pl(n,'ingrédient'):'Aucun ingrédient lu. Touchez « Corriger la liste ».';$('qa').hidden=!n;
 if(!ok)return;
 if(sauf!=null){A('#out [data-ti]').forEach(d=>d.textContent=ajuste(RL[d.dataset.ti].ti,k));A('#out [data-no]').forEach(d=>d.textContent=remarque(RL[d.dataset.no].no,k));A('#out .li[data-i]').forEach(d=>{const r=RL[d.dataset.i];rempli(d,r,k,+d.dataset.i===sauf)});return}
 $('out').innerHTML=RL.map((r,i)=>r.ti?`<div class="li ti" data-ti="${i}">${esc(ajuste(r.ti,k))}</div>`:r.no?`<div class="li no" data-no="${i}">${esc(remarque(r.no,k))}</div>`:`<div class="li" data-i="${i}"><label class="ne${r.w?' wi':''}"><input id="r${i}" inputmode="decimal" aria-label="${esc(r.nom)}, quantité"${r.w?' readonly':''}><span></span></label><span class="nm"></span></div>`).join('');
 A('#out .li[data-i]').forEach(d=>rempli(d,RL[d.dataset.i],k))}
/* Une ligne : la quantité adaptée, le produit, et la quantité de la fiche quand elle change. tape : la case où l'on écrit garde ce qu'on y tape. */
function rempli(d,r,k,tape){d.querySelector('.nm').innerHTML=lienB(r.nom,S.id,esc(ajuste(r.nom,k,r.u)))+(tape?'':oeufs(r,k))+(k===1?'':`<small>Fiche : ${esc((ecr(r.v,r.u,1)+(r.w?' à '+ecr(r.w,r.u,1):'')+' '+r.u).trim())}</small>`);if(!tape)d.querySelector('input').value=ecr(r.v*k,r.u,k)+(r.w?' à '+ecr(r.w*k,r.u,k):'');d.querySelector('.ne span').textContent=accord(r.u,r.v*k)}
const facteur=(k,sauf)=>{S.k=k;S.q2=fmtQ(nbr(S.q1)*k);calc(sauf);memoK()};
$('out').oninput=e=>{const i=+e.target.closest('.li').dataset.i,v=nbr(e.target.value);if(v>0&&RL[i].v)facteur(v/RL[i].v,i)};$('out').onchange=()=>calc(-1);$('out').addEventListener('focusin',e=>{if(e.target.matches('input:not([readonly])'))e.target.select()});
for(const i of['q1','q2']){$(i).oninput=()=>{S[i]=$(i).value;S.k=nbr(S.q2)/nbr(S.q1);calc();memoK()};$(i).onfocus=()=>$(i).select();
 /* Case laissée vide ou à zéro : on revient à la fiche, jamais à des quantités fausses. */$(i).onblur=()=>{if(!(S.k>0&&isFinite(S.k))){if(!(nbr(S.q1)>0))S.q1='4';facteur(1)}else calc()}}
$('ra').onclick=e=>{const b=e.target.closest('[data-k]');if(b)facteur(+b.dataset.k)};
/* « 1 personne », « 2 personnes » : l'unité seule, accordée. Les gros boutons avancent d'un pas utile : une personne, un demi-kilo, 10 ou 50 grammes. */
const unite=(q,u)=>nbr(q)>=2?pluriel(q,u).slice(String(q).length+1):/^(?:.{1,3}|bras|fois|noix|pois)$/i.test(u)?u:u.replace(/s$/,'');
const pasDe=(q,u)=>/^(?:g|ml)$/i.test(u)?nbr(q)>=400?50:10:/^(?:kg|l|litres?|recettes?)$/i.test(u)?.5:1;
const cran=(q,q1,u,sens)=>{const p=pasDe(q1,u),n=(nbr(q)||0)/p;return Math.max(p,(sens>0?Math.floor(n+1e-6)+1:Math.ceil(n-1e-6)-1)*p)};
A('[data-s]').forEach(b=>b.onclick=()=>facteur(cran(S.q2,S.q1,S.un,+b.dataset.s)/nbr(S.q1)));
$('cop').onclick=()=>navigator.clipboard.writeText(S.nom+'\n'+RL.map(r=>r.ti?ajuste(r.ti,S.k):r.no?remarque(r.no,S.k):[ecr(r.v*S.k,r.u,S.k)+(r.w?' à '+ecr(r.w*S.k,r.u,S.k):''),accord(r.u,r.v*S.k),ajuste(r.nom,S.k,r.u)].filter(Boolean).join(' ')).join('\n')).then(()=>toast('Quantités copiées'),()=>toast('Copie refusée par le navigateur'));

/* ---- minuteurs ---- */
const alerte=t=>window.SAPERE==='win'&&new Notification('Sapere',{body:t});
let M=(l=>Array.isArray(l)?l.filter(t=>t&&(t.fin>0||t.pause>0)):[])(ls.get('minuteurs',[])),ac=null;const sauve=()=>ls.set('minuteurs',M);
const hms=s=>{s=Math.max(0,Math.ceil(s));const h=s/3600|0,m=(s%3600)/60|0,z=n=>String(n).padStart(2,'0');return(h?h+':'+z(m):m)+':'+z(s%60)};
const reste=t=>t.pause??(t.fin-Date.now())/1e3;
/* Sonnerie : quatre notes fortes, répétées par tic() jusqu'à l'arrêt, deux minutes au plus. Tout passe par une seule commande de volume : couper est immédiat. */
let volume=null;const SONNE=new Map,DUREE=12e4;
const vibre=v=>{if(navigator.userActivation?.hasBeenActive!==false)navigator.vibrate?.(v)};
function bip(){vibre([350,120,350]);if(!ac||ac.state!=='running')return;if(!volume){const c=ac.createDynamicsCompressor();volume=ac.createGain();volume.connect(c).connect(ac.destination)}volume.gain.cancelScheduledValues(0);volume.gain.value=1;
 for(const[i,h]of[1047,1319,1047,1319].entries()){const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+.02+i*.22;o.type='triangle';o.frequency.value=h;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.9,t+.015);g.gain.setValueAtTime(.9,t+.13);g.gain.exponentialRampToValueAtTime(.0001,t+.2);o.connect(g).connect(volume);o.start(t);o.stop(t+.21)}}
const son=()=>{try{ac??=new AudioContext();if(ac.state!=='running')ac.resume()?.catch?.(()=>{})}catch{}};
/* Un navigateur n'accepte le son qu'après un geste : le premier de chaque ouverture suffit, s'il reste un minuteur. */
for(const g of['pointerdown','keydown'])addEventListener(g,()=>{if(M.length)son()},{capture:true,passive:true});
const tait=()=>{SONNE.clear();if(volume)volume.gain.value=0;vibre(0);sonnerie()};
/* Le bandeau d'arrêt se place dans la fenêtre ouverte devant les autres : ailleurs, il ne pourrait pas être touché. */
const fenetre=()=>document.elementFromPoint(2,innerHeight-2)?.closest('dialog[open]')||document.body;
function sonnerie(){const e=$('sonne'),l=M.filter(t=>SONNE.has(t.id));if(!l.length){if(!e.hidden){if(e.popover&&e.matches(':popover-open'))e.hidePopover();e.hidden=true;document.body.append(e)}return}
 const h=fenetre();if(e.parentNode!==h)h.append(e);e.hidden=false;if(e.showPopover){e.popover='manual';if(!e.matches(':popover-open'))e.showPopover()}
 const n=l.length>1?l.length+' minuteurs':l[0].n;if($('sn').textContent!==n)$('sn').textContent=n;$('so1').hidden=l.length>1}
const nomme=m=>'Minuteur '+(m<60||m%60&&m<90?m+' min':(m/60|0)+' h'+(m%60?' '+m%60:''));
/* Durées récentes, relancées d'un geste. Celles des étapes d'une recette et des repères de la page n'y sont pas. */
function retient(n,m){n=n===nomme(m)?'':n;if(!Number.isInteger(m)||m<1||A('button[data-t]').some(b=>b.dataset.nom===n&&+b.dataset.t===m))return;ls.set('durees',[{n,m},...recentes().filter(x=>x.n!==n||x.m!==m)].slice(0,5));durees()}
const recentes=()=>{const l=ls.get('durees',[]);return Array.isArray(l)?l.filter(x=>x&&typeof x.n==='string'&&x.m>0&&x.m<=1440):[]};
const durees=()=>tient(durees1);function durees1(){const l=recentes();$('rcs').hidden=!l.length;$('rcl').innerHTML=l.map((x,i)=>`<button class="chip" data-r="${i}">${pic('_reprise')}${x.n?esc(x.n)+', ':''}<b>${enH(x.m)}</b></button>`).join('')}
function lance(n,m,r){if(!(m>0)||m>1440)return toast('Indiquez une durée entre 1 minute et 24 heures');son();if(!r)retient(n||nomme(m),m);M.push({id:Date.now()+Math.random(),n:n||nomme(m),fin:Date.now()+m*6e4,d:m*60,...(r?{r}:{})});sauve();minut();$('tm').lastChild.scrollIntoView({block:'nearest',behavior:'smooth'})}
const CRAYON='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19z"/></svg>';
const minut=()=>tient(minut1);function minut1(){/* Un nom en cours de frappe est gardé quand la page se redessine. */const act=document.activeElement?.matches?.('#tm input')?document.activeElement:null,qui=act?.closest('.tm').dataset.id;if(act)renomme(act);
 $('tm').classList.toggle('solo',M.length===1);$('tm').innerHTML=M.map(t=>`<div class="tm" data-id="${t.id}"><label class="no1"><input value="${esc(t.n)}" aria-label="Nom du minuteur" maxlength="60">${CRAYON}</label><div class="an"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="90"/><circle cx="100" cy="100" r="90" pathLength="100"/></svg><div><output></output><span data-h></span></div></div><div class="bs"><button class="b" data-a="p">${t.pause!=null?'Reprendre':'Pause'}</button><button class="b" data-a="u">+ 1 min</button><button class="b" data-a="x">${reste(t)>0?'Arrêter':'Retirer'}</button></div></div>`).join('');if(qui){const c=[...$('tm').children].find(c=>c.dataset.id===qui)?.querySelector('input');c?.focus({preventScroll:true});c?.setSelectionRange(c.value.length,c.value.length)}tic()}
function tic(){for(const c of $('tm').children){const t=M.find(x=>x.id==c.dataset.id);if(!t)continue;const r=reste(t),o=c.querySelector('output'),h=r>0?hms(r):'Terminé';t.d??=Math.max(r,60);o.textContent=h;o.className=h.length>5?'lg':'';c.classList.toggle('fin',r<=0);const a=r>0?Math.min(100,r/t.d*100):100;c.querySelectorAll('circle')[1].style.strokeDasharray=a+' 100';c.querySelector('[data-h]').textContent=t.pause!=null?'En pause':(r>0?'Fin à ':'à ')+new Date(t.fin).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}
 {const p=[...M].sort((a,b)=>reste(a)-reste(b)).find(t=>t.pause==null);$('mini').hidden=$('mini2').hidden=!p;if(p){$('mini2').children[1].textContent=reste(p)>0?hms(reste(p)):'Terminé';$('mini2').setAttribute('aria-label','Ouvrir le minuteur, '+$('mini2').children[1].textContent);$('mini').children[1].textContent=p.n;$('mini').children[2].textContent=reste(p)>0?hms(reste(p)):'Terminé'}}
 /* Fini depuis plus de deux minutes, Sapere fermée : on le dit, sans sonner. */
 {let fini=false;const passes=[];for(const t of M)if(reste(t)<=0&&!t.ok){t.ok=1;fini=true;if(Date.now()-t.fin<DUREE)SONNE.set(t.id,Date.now()+DUREE);else passes.push(t.n);alerte(t.n+' : terminé')}if(passes.length)toast(passes.join(', ')+' : terminé'+(passes.length>1?'s':''),passes.length>1?12000:5000);if(fini){sauve();minut();return}
 for(const[i,f]of SONNE)if(Date.now()>f||!M.some(t=>t.id===i&&reste(t)<=0))SONNE.delete(i);if(SONNE.size){if(window.SAPERE==='win')son();if(Date.now()-(tic.b||0)>1450){tic.b=Date.now();bip()}}else if(!$('sonne').hidden)tait();sonnerie()}
 cuisineTic()}
setInterval(tic,500);
/* « 90 », « 90 min », « 1 h 30 », « 1,5 h » : en minutes. Le reste (« 30 s », « 1:30 ») ne se devine pas : NaN, et rien ne démarre. */
const dureeT=t=>{const s=sans(String(t)).replace(/\s+/g,' ').trim(),h=s.match(/^(\d+(?:[.,]\d+)?) ?h(?:eures?)?(?: ?(\d{1,2}) ?(?:min(?:utes?)?|mn|m)?)?$/),m=s.match(/^(\d+(?:[.,]\d+)?) ?(?:min(?:utes?)?|mn|m)?$/);return Math.round(h?nbr(h[1])*60+ +(h[2]||0):m?nbr(m[1]):NaN)};
$('tf').onsubmit=e=>{e.preventDefault();lance('',dureeT($('tv').value))};
A('[data-u]').forEach(b=>b.onclick=()=>{const v=dureeT($('tv').value)||0,s=+b.dataset.u,p=v+(s<0?-1:0)<10?1:v+(s<0?-1:0)<60?5:15;$('tv').value=Math.min(1440,Math.max(1,s>0?(Math.floor(v/p)+1)*p:(Math.ceil(v/p)-1)*p))+' min'});$('tv').onfocus=()=>$('tv').select();$('tv').onchange=()=>{const v=dureeT($('tv').value);if(v>0)$('tv').value=v+' min'};
A('button[data-t]').forEach(b=>b.onclick=()=>lance(b.dataset.nom,+b.dataset.t));
const renomme=c=>{const t=M.find(x=>x.id==c.closest('.tm')?.dataset.id);if(!t)return;const m=Math.round(t.d/60),n=c.value.trim()||nomme(m);c.value=n;if(n===t.n)return;const av=t.n===nomme(m)?'':t.n;t.n=n;sauve();if(!t.r&&!t.plus){ls.set('durees',recentes().filter(x=>x.n!==av||x.m!==m));retient(n,m);durees()}};
$('tm').onchange=e=>renomme(e.target);$('tm').addEventListener('focusin',e=>{if(e.target.tagName==='INPUT')e.target.select()});$('tm').onkeydown=e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT')e.target.blur()};
const ajoute1=t=>{t.d=(reste(t)>0?t.d:0)+60;t.plus=1;if(t.pause!=null)t.pause+=60;else t.fin=Math.max(t.fin,Date.now())+6e4;t.ok=0;SONNE.delete(t.id)};
$('so1').onclick=()=>{const t=M.find(t=>SONNE.has(t.id));tait();if(t){ajoute1(t);sauve();minut()}};
/* Arrêter coupe le son et retire les minuteurs qui sonnent : ils restent dans les durées récentes. */
$('sox').onclick=()=>{const l=[...SONNE.keys()];tait();M=M.filter(t=>!l.includes(t.id));sauve();minut()};
$('rcl').onclick=e=>{const b=e.target.closest('[data-r]'),x=b&&recentes()[b.dataset.r];if(x)lance(x.n,x.m)};
$('ess').onclick=()=>{son();setTimeout(()=>{if(ac?.state==='running'){bip();toast('Si vous n\'entendez rien, montez le volume de l\'appareil.')}else toast('Le son est bloqué sur cet appareil. Vérifiez ses réglages.')},250)};
$('tm').onclick=e=>{const a=e.target.dataset.a;if(!a)return;son();const t=M.find(x=>x.id==e.target.closest('.tm').dataset.id);
 if(a==='x')M=M.filter(x=>x!==t);if(a==='u')ajoute1(t);
 if(a==='p'&&(t.pause!=null||reste(t)>0)){if(t.pause!=null){t.fin=Date.now()+t.pause*1e3;delete t.pause}else t.pause=reste(t)}sauve();minut()};
$('te').innerHTML=TEMPS.map(([t,d])=>{const m=t.match(/^(\S+ °C) (.*)/);return`<div class="te"><div><b>${m[1]}</b> <span class="sm mut">${m[2]}</span></div><div>${d}</div></div>`}).join('');

/* ---- cuissons ---- */
/* Toucher un produit, puis un morceau : la température à cœur de chaque cuisson. Les valeurs et leurs sources sont dans data.js. */
let cuit=ls.get('cuisson',{});if(!Number.isInteger(cuit?.p)||!CUISSONS[cuit.p]?.m[cuit.m]?.d)cuit={p:0,m:0};
function cuissons(){const P=CUISSONS[cuit.p],m=P.m[cuit.m];
 $('ctu').innerHTML=CUISSONS.map((p,i)=>`<button data-p="${i}" aria-pressed="${i===cuit.p}">${pic(p.i)}<b>${esc(p.n)}</b></button>`).join('');
 peint($('cur'),P.c);$('cun').textContent=P.n;pose($('cui'),P.i);
 $('cum').hidden=P.m.length<2;$('cum').innerHTML=P.m.map((x,i)=>`<button class="chip" data-m="${i}" aria-pressed="${i===cuit.m}">${esc(x.n)}</button>`).join('');
 $('cud').innerHTML=m.d.map(([n,t,c,bas])=>`<div class="cd"><i style="background:${c}"></i><span>${esc(n)}</span><b>${esc(t)}<small>°C</small></b>${bas<(m.s||P.s)?`<em>Sous ${m.s||P.s} °C</em>`:''}</div>`).join('');
 $('cus').innerHTML=`<b>Sécurité : ${esc(P.t)}</b>${esc(P.x)}`;$('cus').className='cs'+(P.g?' g':'')}
$('ctu').onclick=e=>{const b=e.target.closest('[data-p]');if(!b)return;cuit={p:+b.dataset.p,m:0};ls.set('cuisson',cuit);cuissons();A('#ctu button')[cuit.p].focus({preventScroll:true});if(etroit.matches)$('cur').scrollIntoView({block:'start',behavior:'smooth'})};
$('cum').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;cuit.m=+b.dataset.m;ls.set('cuisson',cuit);cuissons();A('#cum button')[cuit.m].focus({preventScroll:true})};
cuissons();

/* ---- mode cuisine ---- */
/* Les étapes viennent du tableau « Étape, À faire, Durée, Temp. » de la fiche. Le PDF donne le texte dans l'ordre : numéro, consigne, durée, température.
   La lecture est refusée si un numéro manque ou se répète : la fiche s'affiche alors comme avant. */
async function etapes(d){const R=[];let xs=[],hh=0,fin=false,ph=null,e=null,by=null;
 for(let p=1;p<=d.numPages&&!fin;p++){const g=await d.getPage(p),H=g.view[3],cx=(await dessine(g,g.view[2])).getContext('2d'),tc=await g.getTextContent();
  const gras=n=>{try{return/bold|black/i.test(g.commonObjs.get(n).name)}catch{return false}};let yl=null;
  for(const t of tc.items){const s=t.str;if(!s)continue;const x=t.transform[4],y=H-t.transform[5],h=Math.hypot(t.transform[2],t.transform[3]),c=s.normalize('NFC').replace(/\s/g,'').toUpperCase();
   const col=['ÀFAIRE','DURÉE'].indexOf(c);if(col>=0||/^(ÉTAPE|TEMP(\.|ÉRATURE)?)$/.test(c)){if(col>=0)xs[col]=x-4;else if(c[0]==='T'&&xs[1]){xs[2]=x-4;hh=h}continue}
   if(!hh)continue;if(s.trim()&&h>hh*1.25){fin=true;break}
   if(by!==null&&Math.abs(y-by)<3){ph.t+=s;continue}
   if(x<xs[0]){if(!s.trim())continue;if(/^\s*\d{1,2}\s*$/.test(s)){e={n:+s,ph,s:[],du:'',te:''};by=yl=null;R.push(e)}else{const q=cx.getImageData(Math.min(g.view[2]-40,xs[2]+48),Math.round(y-2),1,1).data;ph={t:s,c:q[0]+q[1]+q[2]<600?`rgb(${q[0]},${q[1]},${q[2]})`:'#3f5f7a'};by=y;e=null}continue}
   if(!e)continue;if(x>=xs[1]){const c=x>=xs[2]?'te':'du';if(e[c]&&Math.abs(y-e.y)>3)e[c]+=' ';e[c]+=s;e.y=y}else{const a=e.s.at(-1);if(a&&yl!==null&&Math.abs(y-yl)>3&&!/[\s'’-]$/.test(a[0]))a[0]+=' ';e.s.push([s,gras(t.fontName)]);yl=y}}}
 const net=s=>propre(s).replace(/^[—–-]$/,'');for(const r of R){r.du=net(r.du);r.te=net(r.te);r.brut=propre(r.s.map(a=>a[0]).join(''));r.p=r.ph&&{t:propre(r.ph.t),c:r.ph.c}}
 return R.length>1&&R.every((r,i)=>r.brut.length>3&&(i?r.n===R[i-1].n+1||r.n===1&&r.ph!==R[i-1].ph:r.n===1))?R:null}
const ET={},lisEtapes=(f,d)=>ET[f.pdf]??=(async()=>{const g=d||await ouvrir(await octets(f));try{const R=await etapes(g);if(R)Object.assign(R,await materiel(g).catch(()=>({mat:[],plus:''})));return R}finally{if(!d)ferme(g)}})().catch(e=>{delete ET[f.pdf];throw e});
/* Quantités d'une consigne. « deux pâtons de 500 g » est le poids d'une pièce : il reste, et l'écran rappelle de multiplier le nombre de pièces.
   L'eau de la buée dépend du four, pas de la pâte, sauf si la fiche la compte dans ses ingrédients. */
const RQ=new RegExp('('+NB+')(?:(\\s*(?:à|-|–|ou)\\s*)('+NB+'))?(\\s*(?:kg|g|ml|cl|dl|l|œufs?|jaunes?|blancs?)(?![\\p{L}\\d]))','giu'),PIECE=/(?:^|\s)(?:pâton|boule|boulette|pièce|portion|part|bâtard|pain|pavé|disque|fond|morceaux?|tranche|quenelle|galette|bande|abaisse|steak|filet|boudin|bâton|carré|tartelette|coque|darne|suprême|escalope|médaillon|cuisse|magret|poulet|lobe|tuile|ballottine)s? (?:de |d['’](?:environ )?)$/i,MOTS=/(?:^|\s)(?:une?|deux|trois|quatre|cinq|six|huit|dix|douze) (?:œufs?|jaunes?|blancs?)(?![\p{L}])/iu;
/* Une dose par personne ou par pièce ne change pas. Une denrée comptée dans la liste (« 6 huîtres ») l'est aussi dans les étapes. */
const PARE=/^[^,;()\d.]*?\spar (?:litre|l|kg|kilo|personne|convive|couvert|assiette|pièce|portion|part|tuile|disque|pâton|cercle|moule|plaque|verre|verrine|ramequin|pot|bocal|tranche|face|côté)s?(?!\p{L})/iu,DANSUN=/(?<!\p{L})(?:cercle|emporte-pièce|empreinte|ramequin|verrine)(?!\p{L})[^.;]*\set y \p{L}+(?:er|ir|re) $/iu,
 NOMBRE=/(?<![\p{L}\d.,°\x03])(\d+(?:,\d+)?|[½¼¾])( \x01?)(\p{L}{4,})/gu,souche=m=>m.toLowerCase().replace(/[sx]$/,''),PASD=/^(?:œuf|jaune|blanc|gramme|litre|minute|heure|jour|nuit|semaine|moi|foi|pièce|morceau|tour|part|portion|personne|étape|degré|environ)$/;
const denrees=ing=>new Set([...ing.replace(/\s+/g,' ').matchAll(NOMBRE)].map(m=>souche(m[3])).filter(m=>!PASD.test(m)));
function consigne(e,k,ing){let t='',piece=k!==1&&MOTS.test(e.brut);for(const[s,g]of e.s)t+=g&&s.trim()?'\x01'+s+'\x02':s;t=t.replace(/\x02(\s*)\x01/g,'$1').replace(/[\s\u00a0\u202f]+/g,' ').trim();
 if(k!==1)t=t.replace(RQ,(x,a,m,b,u,i)=>{const av=t.slice(0,i).replace(/[\x01\x02]/g,'');const ap=t.slice(i+x.length).replace(/[\x01\x02]/g,'');if(PIECE.test(av)){piece=true;return x}if(DANSUN.test(av)||PARE.test(ap))return x;if(/lèchefrite|buée/i.test(e.brut)&&!ing.includes((a+u).replace(/\s+/g,' ')))return x;const v=val(b||a),w=/^\s*(?:œuf|jaune|blanc)/i.test(u)?u.replace(/\p{L}+/u,q=>plus(q,v,v*k)):u;return'\x03'+ecr(val(a)*k,u,k)+(b?m+ecr(v*k,u,k):'')+w+'\x04'});
 if(k!==1){const D=denrees(ing);if(D.size)t=t.replace(NOMBRE,(x,n,e,mot,i)=>{const av=t.slice(0,i).replace(/[\x01\x02]/g,'');if(!D.has(souche(mot))||/(?:^|\s)(?:en|à|ou|chaque|n°) $/i.test(av)||PARE.test(t.slice(i+x.length).replace(/[\x01\x02]/g,'')))return x;const v=val(n);return'\x03'+ecr(v*k,'',k)+e+plus(mot,v,v*k)+'\x04'})}
 if(t[0]!=='\x01')t=t.replace(/^(\p{Lu}[\p{L}]*(?:er|ir|re))(?=[\s,])/u,'\x01$1\x02');
 t=t.replace(/(\d) (?=°|%|(?:kg|g|ml|cl|dl|l|min|h|s|cm|mm)(?![\p{L}]))/gu,'$1\u00a0').replace(/ ([:;!?»])/g,'\u00a0$1');
 return{h:esc(t).replace(/\x01/g,'<b>').replace(/\x02/g,'</b>').replace(/\x03/g,'<mark>').replace(/\x04/g,'</mark>'),piece}}
/* « 25 min », « 1 h 30 », « 20 à 25 min » (le plus court, pour contrôler à temps). Pas de minuteur au-delà de quatre heures. */
function minutes(s){const m=s.replace(/\s*(?:environ|au minimum|au moins)\s*/i,'').match(/^(\d+)(?:\s*à\s*\d+)?\s*(min|h)(?:\s*(\d+))?(?:\s*à\s*\d+\s*(?:min|h)(?:\s*\d+)?)?$/);if(!m)return 0;const n=m[2]==='h'?m[1]*60+ +(m[3]||0):+m[1];return n<=240?n:0}
const enH=n=>n<60?n+' min':(n/60|0)+' h'+(n%60?' '+n%60:'');
const PHASES=[[/après|finition|dress|service|gelée|entretien/i,'_eclat'],[/cuisson|cuire|rôti|poch|four/i,'_feu'],[/nuit|repos|soir|froid|pousse|apprêt/i,'_lune'],[/matin|jour/i,'_ete'],[/prépa|mise en place|farce|façonn|taill/i,'_couteau'],[/(?:)/,'_recettes']];
const CHAUD={'#5b3a1e':'#b5541c','#8c2f55':'#c8325f','#1d5a85':'#c94c17','#8e1b1b':'#c0392b','#8a6400':'#b5541c','#2f5d3a':'#b84f22','#9a4a12':'#c0561a','#5a554e':'#a85a26'};
/* Avancement de chaque recette, sur cet appareil : étape, quantités choisies. Oublié si le PDF change, ou après un mois. */
const suivi=()=>{let o=ls.get('cuisine',{});if(typeof o!=='object'||Array.isArray(o))o={};const t=Date.now()-2592e6;for(const k in o)if(!(o[k]?.t>t))delete o[k];return o};
const avance=f=>{const a=suivi()[f.id];return a&&a.pdf===f.pdf&&a.n>0?a:null};
const pluriel=(q,u)=>q+' '+(nbr(q)>=2&&!/([sx]|^k?g|^[mcd]?l)$/i.test(u)?u+'s':u);
/* Portions réglées dans Quantités pour cette fiche ; à défaut, celles de la recette commencée ; sinon celles de la fiche. */
function dosage(f){const b=suivi()[f.id],a=b?.pdf===f.pdf&&b.k>0&&isFinite(b.k)?b:null;if(S.id===f.id&&S.k>0&&isFinite(S.k)&&(S.k!==1||!a))return{k:S.k,l:libQ(S.q2,S.un)};
 if(a)return{k:a.k,l:a.l};const[q,u]=rendement(f);return{k:1,l:libQ(q,u)}}
/* Le titre de phase est écrit en blanc : sa couleur, prise sur la fiche, est foncée juste assez pour rester lisible (contraste de 4,6). */
const fonce=c=>{let v=(/^#[\da-f]{6}$/i.test(c)?[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)):(String(c).match(/[\d.]+/g)||[]).slice(0,3).map(Number));if(v.length<3)return c;const L=v=>v.reduce((s,x,i)=>{x/=255;return s+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4)},0);while(1.05/(L(v)+.05)<4.6)v=v.map(x=>x*.98);return`rgb(${v.map(Math.round).join(',')})`};
let CU=null;
function boutons(f,R){$('vcu').hidden=f.projet!=='maurice'||R===null;$('vcn').hidden=f.projet!=='maurice'||R!==null;$('vc').disabled=!R;$('vc').lastChild.textContent=R?'Cuisiner':'Lecture des étapes…';const a=R&&avance(f);$('vr').hidden=!a||a.n>=R.length;if(a)$('vr').lastChild.textContent="Reprendre à l'étape "+(a.n+1)}
async function cuisine(f,n=-1){let R;try{R=await lisEtapes(f)}catch(e){return toast('La fiche ne se lit pas : '+e.message)}if(!R){toast('Les étapes de cette fiche ne se lisent pas : elle s\'affiche en PDF.');if(!$('dv').open)voir(f.id);return}
 if(!f.ingredients)try{const x=await lire(new File([await octets(f)],'x.pdf'));if(x.ingredients){f.infos||=x.infos;f.partage?f.ingredients=x.ingredients:maj(f,{ingredients:x.ingredients})}}catch{}
 if($('dc').open)return;$('k-ft').value='';const c=style(f);CU={id:f.id,pdf:f.pdf,R,n:Math.min(n,R.length-1),ing:[f.ingredients,R.plus].filter(Boolean).join('\n'),...dosage(f)};{const a=suivi()[f.id];CU.c=new Set(a?.pdf===f.pdf&&Array.isArray(a.c)?a.c:[])}CU.mat=R.mat||[];CU.mep=miseEnPlace();/* Avant la 1.24.0, le matériel se cochait aussi, à la suite des ingrédients : ces cases-là ne comptent plus. */CU.c=new Set([...CU.c].filter(i=>i<CU.mep.length));CU.pre=CU.mep.length+CU.mat.length>0;if(CU.n<0&&!CU.pre)CU.n=0;
 peint($('dc'),c);$('dc').style.setProperty('--h',CHAUD[c[0]]||c[0]);const cat=f.categorie||'Recette';$('k-p').textContent=/boulang|patiss|petit|cuisine/.test(sans(cat))?cat:'Cuisine – '+cat;$('k-t').textContent=f.titre;
 doseC();
 $('dc').classList.remove('ing');$('dc').append($('toast'));$('dc').showModal();devant();history.pushState({cuisine:1,fiche:jeton||undefined},'');etape();veille(true)}
/* Portions et liste des ingrédients, à l'ouverture puis à chaque changement de portions. */
function doseC(){const[q,u]=rendement(F.find(x=>x.id===CU.id)||{});CU.q1=q;CU.un=u;const v=fmtQ(nbr(q)*CU.k);$('k-pq').textContent=v;$('k-pu').textContent=unite(v,u);$('k-l').textContent=CU.k===1?'Quantités de la fiche':`Fiche : ${pluriel(q,u)}, quantités × ${fmtQ(CU.k)}`;CU.lib=CU.l||(CU.k===1?'':'× '+fmtQ(CU.k));
 $('k-il').innerHTML=lignes(CU.ing).map(r=>r.ti?`<div class="kl ti">${esc(ajuste(r.ti,CU.k))}</div>`:r.no?`<div class="kl no">${esc(remarque(r.no,CU.k))}</div>`:`<div class="kl"><b>${ecr(r.v*CU.k,r.u,CU.k)}${r.w?' à '+ecr(r.w*CU.k,r.u,CU.k):''} ${esc(accord(r.u,r.v*CU.k))}</b><span>${lienB(r.nom,CU.id,esc(ajuste(r.nom,CU.k,r.u)))}${oeufs(r,CU.k)}</span></div>`).join('')||'<div class="kl no">La liste des ingrédients n\'a pas été lue sur cette fiche.</div>';}
/* Changer les portions en pleine recette : l'étape et les cases cochées restent, tout le reste est recalculé. Quantités suit, sauf si une liste collée y est ouverte. */
$('k-po').onclick=e=>{const b=e.target.closest('[data-p]');if(!b||!CU)return;const v=cran($('k-pq').textContent,CU.q1,CU.un,+b.dataset.p),k=v/nbr(CU.q1);if(!(k>0&&isFinite(k)))return;
 annuleD();CU.k=k;CU.l=libQ(fmtQ(v),CU.un);const f=F.find(x=>x.id===CU.id);if(f&&(S.id||S.ex)){if(S.id!==f.id)prend({id:f.id,nom:f.titre,ing:f.ingredients||'',plus:CU.R.plus,q1:CU.q1,un:CU.un});facteur(k)}
 CU.mep=miseEnPlace();doseC();if(CU.n<0)listeC();else ecrisE();memoC()};
/* E2. Mise en place : ce qui se pèse se coche ; le matériel est montré, sans case. Une remarque (« Proportion : … ») ne se coche pas. */
function miseEnPlace(){const o=[];let ti='Ingrédients';for(const r of lignes(CU.ing)){if(r.ti){ti=ajuste(r.ti,CU.k);continue}if(r.no&&(/[\d:]|\.$/.test(r.no)||r.no.length>70))continue;o.push({g:ti,t:r.no?esc(r.no):esc(ajuste(r.nom,CU.k,r.u))+oeufs(r,CU.k),q:r.no?'':`${ecr(r.v*CU.k,r.u,CU.k)}${r.w?' à '+ecr(r.w*CU.k,r.u,CU.k):''} ${accord(r.u,r.v*CU.k)}`.trim()})}
 return o.map((x,i)=>({...x,i}))}
const memoC=()=>{const o=suivi();o[CU.id]={n:CU.n,k:CU.k,l:CU.l,pdf:CU.pdf,t:Date.now(),c:[...CU.c]};ls.set('cuisine',o)};
const pretC=()=>CU.mep.length>0&&CU.mep.every(x=>CU.c.has(x.i));
function compteC(){const M=CU.mep,n=M.filter(x=>CU.c.has(x.i)).length,mt=CU.mat.length;$('k-n').innerHTML='<b>Mise en place</b>'+(M.length?` ${n} sur ${M.length} prêt${n>1?'s':''}`:'');$('k-av').lastChild.textContent=pretC()?'Tout décocher':'Tout cocher';$('k-av').disabled=!M.length;$('k-b').childNodes[1].textContent=mt?'Voir le matériel':'Ingrédients';$('k-b').lastChild.textContent=mt||''}
function listeC(){let g=null;$('k-mp').innerHTML=(CU.mep.length?`<div>${CU.mep.map(x=>(x.g!==g?`<h3>${esc(g=x.g)}</h3>`:'')+`<button class="ck" role="checkbox" aria-checked="${CU.c.has(x.i)}" data-i="${x.i}"><i>${OK}</i><span>${x.t}</span><b>${esc(x.q)}</b></button>`).join('')}</div>`:'')+(CU.mat.length?`<div id="k-mt"><h3>Matériel</h3><ul>${CU.mat.map(m=>`<li>${esc(m)}</li>`).join('')}</ul></div>`:'');compteC()}
/* Le réglage des portions est dans la mise en place, puis en haut des ingrédients pendant les étapes. */
const placeP=mp=>{const e=$('k-po');if(mp){if(e.parentNode!==$('k-e'))$('k-bs').before(e)}else if(e.parentNode!==$('k-i'))$('k-l').before(e)};
function placeC(){placeP(true);
 $('k-g').innerHTML=CU.R.map(()=>'<i></i>').join('');for(const i of['k-ph','k-q','k-go','k-s','k-du','k-te','k-tx','k-pe'])$(i).hidden=true;{const f=F.find(x=>x.id===CU.id),h=rangB(f);$('k-bs').innerHTML=h;$('k-bs').hidden=!h;rappelN(f)}listeC();$('k-av').firstElementChild.style.display='none';$('k-ap').firstChild.textContent='Étape 1';$('k-e').scrollTop=0;memoC();cuisineTic(true)}
/* Tout est coché : l'étape 1 part seule après deux secondes, le temps d'annuler. Seul un geste sur une case la lance, jamais l'ouverture d'une recette déjà cochée. */
let depart=0;const annuleD=()=>{clearTimeout(depart);depart=0;$('k-dp').hidden=true},partD=()=>{annuleD();if(!CU||CU.n>=0||!pretC())return;$('k-dp').hidden=false;depart=setTimeout(()=>{if(!CU||CU.n>=0||!pretC()||$('dbs').open)return annuleD();vers(1)},2000)};
$('k-da').onclick=()=>{annuleD();$('k-ap').focus({preventScroll:true})};
$('k-mp').onclick=e=>{const b=e.target.closest('.ck');if(!b||!CU)return;const i=+b.dataset.i,v=!CU.c.has(i);v?CU.c.add(i):CU.c.delete(i);b.setAttribute('aria-checked',v);compteC();memoC();v?partD():annuleD()};
/* « Ciseler » reconnaît aussi « ciselez » et « ciselée ». Pour quelques verbes, le participe veut dire autre chose (« eau glacée ») : l'infinitif seul compte. */
const ECH=x=>esc(x).replace(/[.*+?^${}()|[\]\\\/]/g,'\\$&').replace(/&#39;|’/g,'(?:&#39;|’)').replace(/ /g,'[ \\u00a0]');
function formes(m){const w=m.toLowerCase(),v=w.match(/^(\p{L}{2,})(er|ir|re)$/u);let x=ECH(w);if(w==='frémissement')x='frémi(?:ssements?|ssante?s?|r)';else if(v&&!/^(?:foncer|monter|glacer|dorer|piquer|serrer|trancher|corser|lier|attacher|coucher)$/.test(w)){const b=v[1];x=v[2]==='er'?b+(b.endsWith('g')?'e?':'')+'(?:er|ée?s?|ez|ant)':v[2]==='ir'?b+'(?:ir|ie?s?|issez|issant)':/ui$/.test(b)?b+'(?:re|te?s?|sez|sant)':/end$/.test(b)?b+'(?:re|ue?s?|ez|ant)':w}else if(!v)x=x.split('[ \\u00a0]').map(p=>/[sxz]$/.test(p)||p.length<4?p:p+'s?').join('[ \\u00a0]');
 return new RegExp('(?<![\\p{L}\\d-])'+x+'(?![\\p{L}-])','giu')}
const GLO=GLOSSAIRE.map(([m,d,x])=>[m,d,x?new RegExp('(?<![\\p{L}\\d-])(?:'+x.replace(/\['’\]/g,'(?:&#39;|’)').replace(/ /g,'[ \\u00a0]')+')(?![\\p{L}-])','giu'):formes(m)]);
/* Tous les mots du lexique présents dans une étape, partout pareil. Le gras de la fiche est retiré : dans une étape, gras et pointillé veulent toujours dire « à toucher ». Les quantités surlignées restent. */
function definis(h){const T=h.replace(/<\/?b>/g,'').split(/(<[^>]+>)/),df=[];let q=0;return{h:T.map(x=>{if(x[0]==='<'){if(/^<mark/.test(x))q++;if(/^<\/mark/.test(x))q--;return x}if(q)return x;const C=[];
 for(const[m,d,re]of GLO)for(const y of x.matchAll(re)){const a=y.index,b=a+y[0].length;if(!C.some(c=>a<c.b&&b>c.a))C.push({a,b,m,d})}
 let o='',p=0;for(const c of C.sort((u,v)=>u.a-v.a)){o+=x.slice(p,c.a)+`<span class="df" role="button" tabindex="0" data-d="${df.length}" aria-expanded="false" style="--rang:${df.length}">${x.slice(c.a,c.b)}</span>`;df.push([c.m,c.d]);p=c.b}return o+x.slice(p)}).join(''),df}}
let ouvertD=0;const fermeDf=()=>{if($('k-df').hidden)return false;$('k-df').hidden=true;A('.df',$('k-tx')).forEach(b=>b.setAttribute('aria-expanded',false));return true};
$('k-tx').onclick=e=>{const b=e.target.closest('.df');if(!b||!CU)return;const o=b.getAttribute('aria-expanded')==='true';fermeDf();if(o)return;const[m,d]=CU.df[b.dataset.d],z=$('k-df');b.setAttribute('aria-expanded',true);$('k-dt').textContent=m;$('k-dd').textContent=maj1(d)+(/[.!?]$/.test(d)?'':'.');z.hidden=false;ouvertD=Date.now();
 /* Sous le mot, ou au-dessus s'il n'y a pas la place ; jamais hors de l'écran. */
 const r=b.getClientRects()[0],w=z.offsetWidth,H=z.offsetHeight,bas=r.bottom+10+H<innerHeight-8;z.style.left=Math.max(12,Math.min(r.left,innerWidth-w-12))+'px';z.style.top=Math.max(8,bas?r.bottom+10:r.top-H-10)+'px'};
$('k-tx').onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('.df')){e.preventDefault();e.target.click()}};
$('k-dx').onclick=()=>{const b=$('k-tx').querySelector('.df[aria-expanded=true]');fermeDf();b?.focus({preventScroll:true})};
$('dc').addEventListener('pointerdown',e=>{if(!e.target.closest('.df,#k-df'))fermeDf()});$('k-e').addEventListener('scroll',()=>{if(Date.now()-ouvertD>300)fermeDf()},{passive:true});
function etape(){annuleD();fermeDf();$('dc').classList.remove('bout');$('k-fi').hidden=true;$('k-n').hidden=$('k-ap').disabled=false;$('k-ap').lastElementChild.style.display='';const mp=CU.n<0;$('dc').classList.toggle('mep',mp);$('k-mp').hidden=!mp;if(mp)return placeC();placeP(false);$('k-bs').hidden=$('k-no').hidden=true;$('k-tx').hidden=false;$('k-av').firstElementChild.style.display='';$('k-av').lastChild.textContent='Précédent';$('k-b').childNodes[1].textContent='Ingrédients';ecrisE();$('k-tx').classList.add('arrive');$('k-av').disabled=!CU.n&&!CU.pre;$('k-ap').firstChild.textContent=CU.R[CU.n+1]?'Suivant':'Terminer';$('k-e').scrollTop=0;memoC();cuisineTic(true);ajusteTaille()}
function ecrisE(){fermeDf();$('k-b').lastChild.textContent=CU.lib;const{R,n,k}=CU,e=R[n],m=minutes(e.du),x=consigne(e,k,CU.ing.replace(/\s+/g,' '));
 $('k-g').innerHTML=R.map((_,i)=>`<i class="${i<n?'o':i===n?'c':''}"></i>`).join('');$('k-ph').hidden=!e.p;if(e.p){$('k-ph').style.background=fonce(e.p.c);$('k-ph').innerHTML=pic(PHASES.find(([r])=>r.test(e.p.t))[1])+`<span>${esc(e.p.t)}</span>`}
 $('k-n').innerHTML=`<b>Étape ${n+1}</b> sur ${R.length}`;{const y=definis(x.h);CU.df=y.df;$('k-tx').innerHTML=y.h}$('k-tx').className=e.brut.length>95?'lg':'';etapeI();$('k-q').hidden=!x.piece;$('k-q').textContent=`Le nombre de pièces est celui de la fiche : multipliez-le par ${(Math.round(k*100)/100).toLocaleString('fr-FR')}.`;
 for(const[i,v]of[['k-du',e.du],['k-te',e.te]]){$(i).hidden=!v;const b=$(i).lastChild;b.textContent=v;b.className=(v.length>9?'lg':'')+(i==='k-te'&&/\d/.test(v)?' ch':'')}
 $('k-go').hidden=!m;const s=R[n+1];$('k-s').hidden=!s;if(s){const y=consigne(s,k,CU.ing.replace(/\s+/g,' ')).h.replace(/<\/?(b|mark)>/g,'');$('k-s').innerHTML='<b>Ensuite :</b> '+y[0].toLowerCase()+y.slice(1)}
 ajusteTaille()}
/* C9. Ingrédients de l'étape, sous la consigne. Tout se joue sur les mots : au moindre doute, le nom seul, sans quantité ; et sans une seule quantité sûre, rien ne s'affiche.
   Quantité douteuse : produit utilisé en partie (« 40 g de beurre », « le reste du lait »), produit qui se partage (beurre, sel, eau…) et revient dans plusieurs étapes, ou écrit deux fois dans la liste sans que la phase dise lequel.
   Un produit entier qui revient d'étape en étape n'a sa quantité que les deux premières fois.
   motsT retire le « s » et le « x » de la fin : « tiers » s'écrit ici « tier », « noix » « noi », « sans » « san ».
   motI : le produit sans ses précisions, en mots simples. nomI : son nom à l'écran, sans précision non plus. */
const SANSQ=new Set('de d du des la le les l a au aux en et ou un une'.split(' ')),nomI=n=>n.replace(/\s*\([^)]*\)?/g,'').split(/[,;:.—]| – | soit | pour | selon | au maximum| d['’]environ| ou de | ou d['’]| et (?=fleur|sel|poivre)| à (?=\d|temp|chair|cuire|peau|la temp|la coupe|la poêle)| en (?!grains|feuilles|poudre)/)[0].trim(),
 /* Un produit en plusieurs mots n'en fait qu'un : le gros sel n'est pas du sel fin, ni la pomme de terre une pomme. */
 UNSEUL=[['gro sel','grossel'],['fleur de sel','fleursel'],['pomme de terre','pommeterre'],['noi de muscade','muscade'],['sucre glace','sucreglace'],['vinaigre de vin(?: blanc| rouge)?','vinaigre'],['jus de citron','juscitron'],['zeste de citron','zeste'],['lait de coco','laitcoco']].map(([a,b])=>[new RegExp('(?<= )'+a+'(?= )','g'),b]),motsE=t=>UNSEUL.reduce((t,[a,b])=>t.replace(a,b),' '+motsT(t)+' '),motI=n=>motsE(nomI(n)).trim().split(' ').filter(m=>m&&!SANSQ.has(m)),
 PARTAGE=/^(?:beurre|huile|sucre|sucreglace|grossel|fleursel|juscitron|laitcoco|cassonade|miel|farine|maizena|fecule|amidon|sel|poivre|piment|epice|quatre|cannelle|muscade|eau|glacon|lait|creme|vin|vinaigre|fond|bouillon|fumet|jus|oeuf|jaune|blanc|parmesan|fromage|comte|gruyere|moutarde|chapelure|levure|gelatine|chocolat|sirop|alcool|cognac|armagnac|rhum|porto|persil|ciboulette|cerfeuil|estragon|aneth|herbe|thym|laurier|zeste|citron|mayonnaise|chantilly|ail|echalote)$/,
 /* Mots trop vagues seuls : « la pâte », « la sauce », « le mélange » désignent le plus souvent ce qu'on vient de faire. */
 VAGUE=/^(?:pate|sauce|poudre|portion|piece|melange|liquide|fleur|noi|feuille|garniture|appareil|graine|base|moulin|tour|dorure|levain|puree|gelee|vert)$/,
 PARTIEL=/\b(?:demi|branche|gousse|brin|tige|moitie|tier|quart|reste|restante?|partie|noi|noisette|filet|trait|goutte|pincee|cuillere|cuilleree|louche|verre|peu|quelque|premiere?|seconde?|deuxieme|derniere?|autre|chaque) (?:(?:de|du|des|d|la|le|les|l) )*$/,COMBIEN=/(?:\d|½|¼|¾|\b(?:une?|deu|troi|quatre|cinq|six|huit)) (?:(?:kg|g|ml|cl|dl|l) )?(?:(?:de|d) )?$/,
 /* Ce n'est plus l'ingrédient qu'on apporte : on le retire, on le laisse, ou il est déjà dans la préparation. */
 PASSE=/\b(?:retirer|oter|enlever|egoutter|passer|presser|obtenir|reserver|laisser|recuperer|servir|jusqu|san|sur|sou|pour|contenir|recevoir|doit|doivent|eviter|avant|apre|des que|quand|lorsque|que|si|comme) (?:\p{L}+ ){0,3}$/u,
 VERBE=/(?:er|ir|ez)$|^(?:cuire|fondre|battre|mettre|prendre|faire|joindre|detendre|etendre|remettre|repandre|et|ou|avec|pui|dan)$/,SUITE=/^ (?:de|du|d|des|noisette|clarifie|manie|patissiere|anglaise|chantilly|epai|marie)(?= |$)/;
/* Part d'un produit dite par l'étape : « la moitié du lait », « deux tiers du vin », « 180 g de sucre », « le reste du lait ». */
const PARTDE=/(?:(deu|troi) )?\b(moitie|tier|quart) (?:de|du|des|d)(?: la| l)? $/,ENSUITE=/^ (?:\p{L}+ ){0,4}?en (?:verser|ajouter|prelever|incorporer) (?:la |le |l )?(?:(deu|troi) )?(moitie|tier|quart)(?= |$)/u,
 fracDite=m=>({f:(m[1]==='deu'?2:m[1]==='troi'?3:1)/{moitie:2,tier:3,quart:4}[m[2]]}),DIT=/(?<![\dv])(\d+(?:v\d+)?) (?:(kg|g|ml|cl|dl|l) )?(?:(?:de|d) )?$/,MESURE={g:['p',1],kg:['p',1000],ml:['v',1],cl:['v',10],dl:['v',100],l:['v',1000]};
const enTotal=(o,u)=>{if(o.u===u)return o.v;const a=MESURE[o.u],b=MESURE[u];return a&&b&&a[0]===b[0]?o.v*a[1]/b[1]:null};
function ingredientsE(R,ing){if(R.ci===ing)return R.pe;const o=[];let ti='';
 for(const x of lignes(ing)){if(x.ti){ti=x.ti;continue}if(x.v==null){if(!/[\d:]|\.$/.test(x.no)&&x.no.length<60)for(const n of x.no.split(/, | et /))o.push({r:null,n:nomI(n),ti});continue}
  /* « Lait entier et 150 ml de crème » : deux produits sur une ligne. */const d=x.nom.match(/^(.*?) et (\d.*)$/);o.push({r:x,n:nomI(d?d[1]:x.nom),ti});if(d){const y=ligne(d[2]);if(y.v!=null)o.push({r:y,n:nomI(y.nom),ti})}}
 const L=o.map(x=>({...x,n:x.n&&x.n[0].toUpperCase()+x.n.slice(1),m:motI(x.n)})).filter(x=>x.m[0]?.length>2),P=R.map(()=>[]),T=R.map(e=>motsE(e.brut.replace(/(\d)[,.](\d)/g,'$1v$2'))),mots=t=>motsT(t).split(' ').filter(m=>m.length>3&&!/^pour$/.test(m)),phase=(x,i)=>{const p=R[i].p?mots(R[i].p.t):[];return mots(x.ti).some(m=>p.includes(m))};
 for(const x of L){const J=L.filter(y=>y!==x&&y.m[0]===x.m[0]),dit=J.length&&x.m[1]&&!J.some(y=>y.m[1]===x.m[1]),court=VAGUE.test(x.m[0])&&x.m[1];
  const deux=(y,i)=>y.m[1]&&new RegExp(' '+y.m.slice(0,2).join(' (?:de |d |du |des |la |l |a |en )*')+' ').test(T[i]),autre=i=>J.some(y=>phase(y,i)&&!phase(x,i)||deux(y,i)&&!deux(x,i));
  const cherche=q=>{const la=new Map,oc=la.oc=new Map,note=(i,o)=>(oc.get(i)||oc.set(i,[]).get(i)).push(o);T.forEach((t,i)=>{for(const z of t.matchAll(new RegExp('(?<= )'+q.join(' (?:de |d |du |des |la |l |a |en )*')+'(?= )','g'))){const av=t.slice(0,z.index),ap=t.slice(z.index+z[0].length),n=av.match(/(\p{L}+) (?:de|du|des|d)(?: la| l)? $/u)?.[1];
    if(COMBIEN.test(av)){const d=av.match(DIT);note(i,d?{v:+d[1].replace('v','.'),u:d[2]||''}:{});if(!la.has(i))la.set(i,'n');continue}
    if(PARTIEL.test(av)){const m=av.match(PARTDE);note(i,m?fracDite(m):/\breste (?:de|du|des|d)(?: la| l)? $/.test(av)?{reste:1}:{});la.set(i,'p');continue}
    if(n&&!VERBE.test(n)||/ en $/.test(av)||PASSE.test(av)||SUITE.test(ap)&&!x.m.slice(1).some(m=>ap.split(' ').slice(1,4).includes(m)))continue;const e=ap.match(ENSUITE);note(i,e?fracDite(e):{plein:1});if(la.get(i)!=='p')la.set(i,'o')}});return la};
  const la=cherche(court?x.m.slice(0,2):x.m.slice(0,1)),fin=dit?cherche(x.m.slice(0,2)):null,mien=i=>!J.length||fin?.has(i)||x.ti&&phase(x,i)&&!J.some(y=>phase(y,i)),I=[...la.keys()].filter(mien),
   flou=[...la].some(([i,v])=>v!=='o'&&mien(i))||PARTAGE.test(x.m[0])&&I.length>1||J.length&&[...la.keys()].some(i=>!mien(i)&&!autre(i));
  /* « Incorporer le reste » juste après « un tiers de la crème » : c'est la même crème. */
  for(const[i,l]of[...la.oc])if(l.some(o=>o.f)&&T[i+1]&&!la.has(i+1)&&/ (?:incorporer|ajouter|verser) le reste(?! (?:de|du|des|d)(?= ))/.test(T[i+1])&&L.filter(y=>!VAGUE.test(y.m[0])&&new RegExp(' '+y.m[0]+' ').test(T[i])).length===1){la.set(i+1,'p');la.oc.set(i+1,[{reste:1}]);if(mien(i))I.push(i+1)}
  /* Ce que chaque étape prend, dans l'ordre : on ne calcule un reste que si tout ce qui précède est chiffré. */
  const Q=new Map,t=x.r;let pris=0,sur=true,chiffre=false;
  if(t&&!(J.length&&[...la.keys()].some(i=>!mien(i)&&!autre(i))))for(const i of[...la.keys()].filter(mien).sort((a,b)=>a-b)){const l=la.oc.get(i)||[],o=l[0]||{},seul=l.length===1,fois=f=>({...t,v:t.v*f,w:t.w?t.w*f:null,c:1});
   if(seul&&o.f){if(!chiffre){Q.set(i,fois(o.f));pris+=t.v*o.f}else sur=false}
   else if(seul&&o.v!=null){const n=enTotal(o,t.u);chiffre=true;if(n==null)sur=false;else pris+=n}
   else if(seul&&o.reste){if(sur&&pris>0&&pris<t.v*.999&&!t.w)Q.set(i,{...t,v:t.v-pris,c:1});pris=t.v}
   else if(!l.every(o=>o.plein))sur=false}
  /* Produit entier : une seule ligne dans la liste, aucune étape n'en dit une part, et une seule l'apporte à une préparation. Il garde alors sa quantité partout.
     L'eau, le sel et le poivre servent aussi à côté (eau de cuisson, assaisonnement) : ils sont exclus. « Un riz fondant » n'est pas une part. */
  const APPORT=/ (?:melanger|ajouter|verser|incorporer|mouiller|sabler|assaisonner|saler|reunir|delayer|detendre|suer|finir|monter|beurrer|etuver|poeler|napper|garnir|parsemer|saupoudrer|dorer|fouetter (?:la|le|les))(?= )/,
   entier=!!t&&!J.length&&!/^(?:eau|sel|grossel|fleursel|poivre)$/.test(x.m[0])&&[...la.oc].every(([i,l])=>l.every(o=>o.plein||o.v==null&&!o.f&&!o.reste&&la.get(i)==='n'&&MESURE[t.u]))&&[...la].filter(([i,v])=>v!=='n'&&APPORT.test(T[i])).length<2;
  for(const[i,v]of la){if(v==='n')continue;const s=mien(i);if(!s&&autre(i))continue;const nom=s?x.n:x.n.split(' ')[0];if(P[i].some(y=>y.n===nom))continue;
   const perdu=J.length&&[...la.keys()].some(k=>!mien(k)&&!autre(k));
   P[i].push({n:nom,r:!s||!t||perdu?null:Q.get(i)||(entier&&!new RegExp(' (?:sauf|san) (?:le |la |les |l )?'+x.m[0]).test(T[i])||!flou&&I.indexOf(i)<2?t:null)})}}
 R.ci=ing;return R.pe=P}
/* La liste d'ingrédients est toujours visible sur ordinateur : ce rappel ne sert que là où il faut l'ouvrir (voir #k-pe dans index.html). */
function etapeI(){let l=[];try{l=ingredientsE(CU.R,CU.ing)[CU.n]||[]}catch{}const k=CU.k,z=$('k-pe');z.hidden=!l.length;z.innerHTML=l.length?'<h3>Pour cette étape</h3>'+l.map(({n,r})=>`<div><b>${r?esc(`${ecr(r.v*k,r.u,r.c?0:k)}${r.w?' à '+ecr(r.w*k,r.u,r.c?0:k):''} ${accord(r.u,r.v*k)}`.trim()):''}</b><span>${esc(n)}</span></div>`).join(''):''}
/* La consigne rétrécit jusqu'à tenir à l'écran, sans descendre sous 22 pixels ; au-delà, elle défile. */
function ajusteTaille(){if(CU&&(CU.n<0||CU.bout))return;const z=$('k-e'),t=$('k-tx');t.style.fontSize='';let n=parseFloat(getComputedStyle(t).fontSize);while(z.scrollHeight>z.clientHeight+1&&n>22)t.style.fontSize=--n+'px'}
addEventListener('resize',()=>{if(CU)ajusteTaille()});
/* C11. Remarque datée : elle s'ajoute au bout de la note de la fiche, sur sa propre ligne, sans rien effacer. Elle suit donc le jumelage, et la mise en place la rappelle la fois suivante. */
const jourR=()=>new Date().toLocaleDateString('fr-FR',{day:'numeric',month:'long'}).replace(/^1 /,'1er '),texteR=()=>$('k-ft').value.replace(/\s+/g,' ').trim(),DATEE=/^\d{1,2}(?:er)? \p{L}{3,9} : /u;
const noteR=f=>cur?.id===f.id?$('vn').value:f.note||'';
function boutC(){annuleD();fermeDf();CU.bout=true;const n=noteR(F.find(f=>f.id===CU.id)).trim(),l=n.split('\n').filter(x=>DATEE.test(x));$('dc').classList.remove('ing');$('dc').classList.add('bout');for(const i of['k-ph','k-n','k-tx','k-pe','k-q','k-s'])$(i).hidden=true;$('k-fi').hidden=false;$('k-fj').textContent=jourR()+' :';$('k-fa').hidden=!n;/* Les trois dernières remarques datées, la plus récente d'abord ; sinon, la note. */$('k-fa').lastChild.textContent=l.length?l.slice(-3).reverse().join('\n'):n;
 $('k-g').innerHTML=CU.R.map(()=>'<i class="o"></i>').join('');$('k-av').firstElementChild.style.display=$('k-ap').lastElementChild.style.display='none';$('k-av').lastChild.textContent='Passer';$('k-av').disabled=false;$('k-ap').firstChild.textContent='Garder la remarque';$('k-ap').disabled=!texteR();$('k-e').scrollTop=0;/* Au doigt, le clavier ne s'ouvre pas tout seul. */(matchMedia('(pointer:coarse)').matches?$('k-e'):$('k-ft')).focus({preventScroll:true})}
/* Rend vrai quand la remarque est dans le livre. Le champ de la fiche ouverte derrière change en même temps : sinon, il remettrait l'ancienne note en se fermant. */
async function gardeR(id,t){noter();await encours;const f=F.find(f=>f.id===id);if(!f||!t)return false;const av=noteR(f),r=jourR()+' : '+t,pose=v=>{if(cur?.id===id){$('vn').value=v;montreN()}},n=(av.trimEnd()?av.trimEnd()+'\n':'')+r;pose(n);await maj(f,{note:n});const g=F.find(f=>f.id===id);if((g?.note||'').includes(r))return true;pose(g?.note??av);return false}
$('k-ft').oninput=()=>{if(CU?.bout&&!CU.garde)$('k-ap').disabled=!texteR()};
const garderC=async()=>{const c=CU,t=texteR();if(!c||c.garde||!t)return;c.garde=true;$('k-ap').disabled=$('k-av').disabled=true;const ok=await gardeR(c.id,t);if(CU!==c)return;if(ok){$('k-ft').value='';c.fini='Remarque ajoutée à vos notes';return $('dc').close()}c.garde=false;$('k-ap').disabled=$('k-av').disabled=false};
const vers=d=>{if(!CU)return;if(CU.n+d<(CU.pre?-1:0))return;if(CU.bout){if(d<0){CU.bout=CU.fini=false;etape();$('k-e').focus({preventScroll:true})}return}if(CU.n+d>=CU.R.length){const o=suivi();delete o[CU.id];ls.set('cuisine',o);CU.fini=true;return F.some(f=>f.id===CU.id)?boutC():$('dc').close()}CU.n+=d;etape();$('k-e').focus({preventScroll:true})};
$('k-ap').onclick=()=>CU?.bout?garderC():vers(1);$('k-av').onclick=()=>{if(CU?.bout){$('k-ft').value='';return $('dc').close()}if(CU?.n!==-1)return vers(-1);CU.c=new Set(pretC()?[]:CU.mep.map(x=>x.i));A('.ck',$('k-mp')).forEach(b=>b.setAttribute('aria-checked',CU.c.has(+b.dataset.i)));compteC();memoC();partD()};$('k-x').onclick=()=>$('dc').close();
const liste=v=>{$('dc').classList.toggle('ing',v);(v?$('k-f'):$('k-b')).focus({preventScroll:true})};$('k-b').onclick=()=>{if(CU?.n===-1){const m=$('k-mt')||$('k-mp');$('k-e').scrollTo({top:m.offsetTop-$('k-e').offsetTop-8,behavior:'smooth'})}else liste(true)};$('k-f').onclick=$('k-v').onclick=()=>liste(false);
$('dc').onkeydown=e=>{if(e.repeat||e.target===$('k-ft'))return;if(e.key==='ArrowRight')vers(1);if(e.key==='ArrowLeft')vers(-1)};$('dc').oncancel=e=>{if(e.target===$('dc')&&(fermeDf()||depart)){e.preventDefault();annuleD();return}if(e.target===$('dc')&&$('dc').classList.contains('ing')){e.preventDefault();liste(false)}};
/* Fermer ramène à la fiche. Le bouton Retour du téléphone ferme aussi le mode cuisine, sans quitter Sapere. */
$('dc').onclose=()=>{const c=CU;CU=null;annuleD();fermeDf();veille(false);document.body.append($('toast'));devant();if(history.state?.cuisine)history.back();{const t=c?.bout&&!c.garde&&texteR();$('k-ft').value='';if(t)gardeR(c.id,t).then(ok=>ok&&toast('Remarque ajoutée à vos notes'));else if(c?.fini)toast(c.fini===true?'Recette terminée':c.fini)}if($('dv').open&&cur)lisEtapes(cur).then(R=>boutons(cur,R),()=>{})};
addEventListener('popstate',()=>{if($('dc').open&&!history.state?.cuisine)$('dc').close()});
/* Minuteurs : ceux de l'étape et tous les autres restent visibles, quelle que soit l'étape. */
const cle=()=>CU.id+':'+CU.n,nomE=e=>{let t='';for(const m of e.brut.split(/[,;:.(]/)[0].trim().split(' ')){if((t+' '+m).length>38)break;t+=(t?' ':'')+m}return t.replace(/ (?:à|au|aux|de|du|des|d|en|et|la|le|les|sur|dans|par|un|une|avec|puis)$/i,'')};
$('k-go').onclick=()=>{if(!CU||CU.n<0)return;const e=CU.R[CU.n],r=cle(),t=M.find(t=>t.r===r&&reste(t)>0);if(t){son();if(t.pause!=null){t.fin=Date.now()+t.pause*1e3;delete t.pause}else t.pause=reste(t);sauve();return minut()}M=M.filter(t=>t.r!==r);lance(nomE(e),minutes(e.du),r)};
$('k-m').onclick=e=>{const b=e.target.closest('button');if(!b)return;M=M.filter(t=>t.id!=b.dataset.id);sauve();minut()};
function cuisineTic(neuf){if(!CU)return;const l=[...M].sort((a,b)=>reste(a)-reste(b)),z=$('k-m'),dit=t=>reste(t)>0?hms(reste(t)):'Terminé';
 if(neuf||z.dataset.l!==l.map(t=>t.id).join()){z.dataset.l=l.map(t=>t.id).join();z.innerHTML=l.map(t=>`<div><span>${esc(t.n)}</span><b></b><button data-id="${t.id}" aria-label="Arrêter : ${esc(t.n)}"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>`).join('');ajusteTaille()}
 l.forEach((t,i)=>{const d=z.children[i];d.children[1].textContent=dit(t);d.className=reste(t)<=0?'fin':''});
 if(CU.n<0)return;const r=cle(),t=M.find(t=>t.r===r&&reste(t)>0);$('k-go').classList.toggle('va',!!t);$('k-go').lastChild.textContent=t?(t.pause!=null?'Reprendre, ':'Pause, ')+hms(reste(t)):'Lancer '+enH(minutes(CU.R[CU.n].du))}
/* Écran allumé : par Windows dans l'application, par le navigateur sur téléphone. La demande est refaite au retour dans Sapere. */
let verrou=null,dite=false;async function veille(v){if(window.SAPERE_VEILLE)return window.SAPERE_VEILLE(v).catch(()=>{if(v)toast("L'écran peut se mettre en veille : Windows n'a pas accepté la demande.")});
 try{if(!v){const w=verrou;verrou=null;return await w?.release()}const w=await navigator.wakeLock.request('screen');if(CU)verrou=w;else await w.release()}catch{if(v&&!dite&&!document.hidden){dite=true;toast("Ce téléphone peut éteindre l'écran : allongez le verrouillage automatique dans ses réglages.")}}}
addEventListener('visibilitychange',()=>{if(CU&&!document.hidden&&!window.SAPERE_VEILLE)veille(true)});
$('vc').onclick=()=>{if(cur)cuisine(cur)};$('vr').onclick=()=>{const a=cur&&avance(cur);if(a)cuisine(cur,a.n)};
$('cuq').onclick=()=>{const f=F.find(x=>x.id===S.id);if(f)cuisine(f,avance(f)?.n??-1)};

/* ---- sommaire et export ---- */
/* L'ordre choisi autrefois dans Sommaire (champ ordre) reste enregistré et sert encore au tri et à l'export. */
function sommaire(){$('exp').hidden=!F.length||!dl}
const win=s=>s.normalize('NFC').replace(/[\u202f\u00a0]/g,' ').replace(/[^\x20-\x7e\xa1-\xff–—‘’“”œŒ€…]/g,'');
/* Un PDF protégé contre la copie s'affiche, mais ses pages ne se reprennent pas telles quelles : elles sont dessinées, à 200 points par pouce. */
async function redessine(out,b){const d=await ouvrir(b);try{for(let i=1;i<=d.numPages;i++){const g=await d.getPage(i),v=g.getViewport({scale:1}),c=await dessine(g,v.width/72*200),j=await new Promise(r=>c.toBlob(r,'image/jpeg',.9)),m=await out.embedJpg(await j.arrayBuffer());out.addPage([v.width,v.height]).drawImage(m,{x:0,y:0,width:v.width,height:v.height})}}finally{ferme(d)}}
async function relier(dit){const L=await script(CDN+'pdf-lib/1.17.1/pdf-lib.min.js','PDFLib'),{PDFDocument,StandardFonts,rgb}=L,out=await PDFDocument.create(),n=await out.embedFont(StandardFonts.Helvetica),g=await out.embedFont(StandardFonts.HelveticaBold);
 const li=[];for(const[k,v]of Object.entries(PARTS)){const l=range(k);if(l.length){li.push([v[0],v[1]]);l.forEach(f=>li.push(f))}}
 const PP=34,ns=Math.ceil(li.length/PP);let pg=ns+1;const nums=new Map;for(const x of li)if(!Array.isArray(x)){nums.set(x,pg);pg+=x.pages||1}
 for(let s=0;s<ns;s++){const p=out.addPage([595.28,841.89]);let y=770;p.drawText(s?'Sommaire (suite)':'Sommaire',{x:48,y,size:26,font:g});y-=42;
  for(const x of li.slice(s*PP,s*PP+PP)){if(Array.isArray(x)){const c=[1,3,5].map(i=>parseInt(x[1].slice(i,i+2),16)/255);p.drawText(x[0],{x:48,y,size:13,font:g,color:rgb(...c)})}else{let t=win(x.titre);while(n.widthOfTextAtSize(t,10.5)>430)t=t.slice(0,-2)+'…';p.drawText(t,{x:48,y,size:10.5,font:n});const z=String(nums.get(x));p.drawText(z,{x:547-n.widthOfTextAtSize(z,10.5),y,size:10.5,font:n})}y-=20}}
 const fs=li.filter(x=>!Array.isArray(x));for(const[i,f]of fs.entries()){dit(`Assemblage de la fiche ${i+1} sur ${fs.length}…`);try{const b=await octets(f);let d=null;try{d=await PDFDocument.load(b)}catch{}if(d)(await out.copyPages(d,d.getPageIndices())).forEach(p=>out.addPage(p));else await redessine(out,b)}catch(e){throw Error(`« ${f.titre} » : ${e.message}`)}}
 return out.save()}
$('exp').onclick=async()=>{$('exp').disabled=true;const dit=t=>$('expe').textContent=t;try{const o=await relier(dit);dit('');await dl.save({filename:'Sapere.pdf',data:new Blob([o],{type:'application/pdf'})})}catch(e){dit('Le livre n\'a pas été exporté : '+(e.message||'enregistrement annulé'))}$('exp').disabled=false};

/* ---- sauvegarde ---- */
const jourH=t=>new Date(t).toLocaleString('fr-FR',{day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit'}),jourS=t=>new Date(t).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
let CO=null,alerteC=false;function carteC(o){CO=o;const mt=(i,x)=>$(i).hidden=!x,w=o.web;mt('cof',true);$('cofp').textContent=w?'Un seul fichier avec vos notes, vos favoris et vos propres fiches.':'Un seul fichier avec vos fiches, vos notes, vos favoris et vos collections.';
 $('cofd').textContent=o.derniere?'Dernière sauvegarde : '+jourH(o.derniere)+'.':'Aucune sauvegarde pour l\'instant.';mt('cofa',!w);mt('cofr',o.avant);if(o.avant)$('cofr').title='Mis de côté le '+jourH(o.avant);
 $('cofs').textContent=!o.dossier?'Choisissez un dossier une seule fois, de préférence dans votre cloud ou sur une clé USB. Sapere s\'occupe du reste.':`Dans ${o.dossier}. `+(o.erreur?'':'Prochaine copie : '+(o.suite<=Date.now()?'dans quelques minutes':jourS(o.suite))+'. ')+(o.meme?'Ce dossier semble être sur le même disque que votre livre : s\'il tombe en panne, vous perdez les deux. Un dossier de votre cloud ou une clé USB protège mieux.':'');
 mt('cofe',o.erreur);$('cofe').textContent=o.erreur?'La copie n\'a pas pu se faire. '+o.erreur:'';mt('cofm',o.dossier);mt('cofx',o.dossier);$('cofc').textContent=o.dossier?'Changer de dossier':'Choisir un dossier';$('cofc').classList.toggle('p',!o.dossier);
 $('cofk').textContent=w?'Gardez ce fichier ailleurs que sur ce téléphone.':'Vos clés ne sont jamais dans le fichier.'+(o.auteur?' Pour changer de PC, copiez aussi Documents\\Sapere\\signature.json, et gardez-le pour vous.':'');
 if(o.erreur&&!alerteC){alerteC=true;toast('La copie automatique du livre n\'a pas pu se faire. Voir en bas du Livre.')}if(!o.erreur)alerteC=false}
const etatC=()=>window.SAPERE_COFFRE?.().then(carteC,()=>{});
const manqueC=n=>n?` ${pl(n,'fichier')} introuvable${n>1?'s':''} sur ce PC, le reste est complet.`:'';
/* Fenêtre de confirmation : titre, contenu, bouton, puis l'action. */
let suiteC=null;function confirmeC(t,h,b,f){$('dzt').textContent=t;$('dzc').innerHTML=h;$('dzo').textContent=b;$('dzo').disabled=false;suiteC=f;$('dz2').showModal()}
$('dzx').onclick=()=>$('dz2').close();$('dzo').onclick=async()=>{$('dzo').disabled=true;try{await suiteC()}finally{$('dz2').close()}};
const avertit=()=>'<p>Le livre actuel est mis de côté avant : « Revenir au livre d\'avant » le remettra.</p>'+(PA?.jum?'<p style="margin-top:8px">Le PC et le téléphone sont jumelés : les notes et les favoris des deux sont réunis, aucun n\'est effacé.</p>':'')+(PA?.role==='auteur'?'<p style="margin-top:8px"><b>Le livre partagé en ligne changera aussi.</b></p>':'');
async function remetC(a,dit){org=false;await noter();await encours;await suite;try{carteC(await window.SAPERE_COFFRE(a));location.hash='livre';toast(dit)}catch(e){toast(e.message);etatC()}}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-cof]');if(!b)return;const a=b.dataset.cof;
 if(a==='revenir')return confirmeC('Revenir au livre d\'avant ?',`<p>Il a été mis de côté le ${jourH(CO.avant)}. ${PA?.jum?'Les fiches changées depuis seront remplacées.':'Ce qui a changé depuis sera remplacé.'}</p>`+avertit(),'Revenir à ce livre',()=>remetC('revenir','Le livre d\'avant est revenu'));
 if(a==='sauver'||a==='maintenant'||a==='dossier'){await noter();await encours;await suite}
 const t=b.textContent;b.disabled=true;if(a!=='arreter'&&a!=='ouvrir')b.textContent='Copie en cours…';let o;try{o=await window.SAPERE_COFFRE(a)}catch(x){toast(x.message)}b.disabled=false;b.textContent=t;if(!o||o.annule)return CO&&carteC(CO);
 if(a==='ouvrir'){const n=F.filter(f=>!f.partage).length;return confirmeC('Restaurer cette sauvegarde ?',`<p><b>${esc(o.fichier)}</b><br>Faite le ${jourH(o.date)}</p><ul><li>${pl(o.fiches,'fiche')}${CO?.web||PA?.role==='lecteur'?'':`, contre ${n} dans le livre actuel`}</li><li>${pl(o.notes,'note')}</li><li>${pl(o.favoris,'favori')}</li></ul>`+avertit(),'Restaurer',()=>remetC('restaurer','Livre restauré'))}
 carteC(o);if(a==='sauver')toast('Livre sauvegardé : '+o.fait+'.'+manqueC(o.manque));else if(a==='arreter')toast('Copie automatique arrêtée. Les copies déjà faites restent en place.');else if(!o.erreur)toast('Copie faite et vérifiée.'+manqueC(o.manque))});
etatC();if(window.SAPERE==='win'){setTimeout(etatC,25e3);setInterval(etatC,3e5)}

/* ---- partage ---- */
const heure=t=>new Date(t).toLocaleString('fr-FR',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
/* E6. Avancement du livre gardé sur le téléphone. */
function horsC(h){$('s-hors').hidden=!h;if(!h)return;const fini=h.n>=h.total&&h.total>0;$('s-hors').querySelector('.d').classList.toggle('en',!fini);$('hoi').innerHTML=fini?OK:ICO('M12 4v11M7 10.500l5 5 5-5M5 20h14');$('hot').textContent=`${h.n} ${h.n>1?'fiches':'fiche'} sur ${h.total} sur ce téléphone`;
 $('hop').textContent=h.erreur?'Le téléchargement s\'est arrêté : '+h.erreur:fini?'Tout le livre s\'ouvre sans Internet. Les nouvelles fiches se téléchargent toutes seules.':h.attente?'Votre téléphone économise les données. Touchez le bouton pour tout télécharger maintenant.':h.cours?'Téléchargement en cours, vous pouvez continuer à cuisiner.':'Le téléchargement reprendra avec la connexion.';
 $('hob').hidden=fini||h.cours;$('hoa').hidden=matchMedia('(display-mode:standalone)').matches||navigator.standalone===true}
$('hob').onclick=()=>window.SAPERE_HORS?.(true);addEventListener('hors',e=>horsC(e.detail));
let sonde;function partage(o){if(o){const av=PA?.role;PA=o;if(av!==o.role)livre()}const p=PA||{},r=p.role,w=!!p.web,mt=(i,v)=>$(i).hidden=!v;
 $('bp').hidden=!PA;$('bp').lastChild.textContent=w?'Mon Sapere':r==='auteur'?(p.erreur?'Partage à vérifier':'Livre partagé'):r==='lecteur'?'Livre reçu':'Partager';
 $('dst').textContent=w?'Mon Sapere':'Partage du livre';horsC(p.hors);mt('dse',p.erreur);$('dse').textContent=p.erreur||'';
 const nu=!w&&r!=='auteur'&&r!=='lecteur';mt('s-seul',nu||p.sanscle);mt('s-suivre',nu);mt('s-auteur',r==='auteur');mt('s-win',r==='auteur');mt('s-lecteur',r==='lecteur');mt('s-tel',w);mt('s-pc',w&&p.windows);jumelle2(p);mt('sq',!w&&!nu);
 $('sa').textContent=(p.site||'').replace('https://','');$('sm').textContent=p.occupe?(p.avance||'Envoi')+'…':p.maj&&!p.erreur?`${pl(p.nombre,'fiche')} en ligne, publication du ${heure(p.maj)}.`:'';$('sr').disabled=!!p.occupe;
 $('sw').textContent=p.windows?`L'installateur${p.appli?' de la version '+p.appli.replace(/\.0$/,''):''} est en ligne. Le bouton de téléchargement est sur la page du livre, et les prochaines versions partiront toutes seules.`:"Choisissez l'installateur que vous avez reçu : la page du livre proposera de le télécharger, déjà réglé pour recevoir vos fiches.";
 $('sl').textContent=`Livre de ${p.source||'son auteur'} : ${pl(p.nombre||0,'fiche')}.`;$('sq').textContent=$('sq').dataset.ok?(r==='auteur'?'Confirmer : les fiches déjà en ligne y restent':'Confirmer : les fiches reçues disparaissent'):r==='auteur'?'Arrêter le partage depuis ce PC':'Ne plus recevoir ce livre';
 if(/^[a-z\d-]+$/i.test(p.source||''))$('spc').href=`https://github.com/${p.source}/${p.source.toLowerCase()}.github.io/releases/latest/download/Sapere_${p.source}.exe`;
 clearTimeout(sonde);if((p.occupe||p.jum)&&$('ds').open)sonde=setTimeout(etatPartage,p.occupe?1200:5000)}
/* E5. Jumelage : sur le PC, une clé à coller une fois, puis un code à montrer ; sur le téléphone, ce code à scanner. */
let jEsp=false,jCode='',jErr='';const ilyaJ=t=>{const m=Math.round((Date.now()-t)/6e4);return m<1?'à l\'instant':m<60?`il y a ${m} min`:heure(t)};
function jumelle2(p){const j=p.jum,w=!!p.web,mt=(i,v)=>$(i).hidden=!v,seul=!j&&!w;mt('s-jum',w||j||p.role==='auteur'&&!p.sanscle);if($('s-jum').hidden)return;const bon=j&&!j.erreur;
 $('jt').textContent=w?(j?'Jumelé avec le PC':'Jumeler avec mon PC'):j?'Jumelé avec le téléphone':'Jumeler mon téléphone';pose($('ji'),w?'_ordi':'_tel');
 $('jp').textContent=j?(j.hors?'Pas de connexion. Vos changements partiront tout seuls à son retour.':j.quand?`Notes et favoris communs. Vérifié ${ilyaJ(j.quand)}.`:'Première mise en commun…'):w?'Réservé à l\'auteur du livre. Vos notes et vos favoris seront les mêmes sur le PC et sur ce téléphone.':'Vos notes et vos favoris seront les mêmes sur ce PC et sur votre téléphone. Ils passent par un espace privé de votre compte GitHub : personne d\'autre ne les voit.';
 const er=jErr||(j&&!j.hors&&j.erreur)||'';mt('je',er);$('je').textContent=er;mt('j1',seul&&!jEsp);mt('j2',!w&&(seul&&jEsp||j?.cle));mt('j3',!w&&bon&&!jCode);mt('jq',!w&&j&&jCode);mt('j4',w&&!j||w&&j?.cle);mt('j5',j);
 {const e=$('s-lecteur').lastElementChild;jumelle2.t??=e.textContent;e.textContent=w&&p.jum?'Les nouvelles fiches arrivent toutes seules. Vos fiches ne sont visibles que sur cet appareil ; vos notes et vos favoris, sur votre PC et ici.':jumelle2.t}
 $('jx').textContent=$('jx').dataset.ok?'Confirmer : chaque appareil garde ses notes':'Arrêter le jumelage'}
const agitJ=async(b,a,x)=>{b.disabled=true;jErr='';try{const r=await window.SAPERE_PARTAGE('jum-'+a,x);partage(r);return r}catch(e){jErr=e.message;partage();return null}finally{b.disabled=false}};
$('j1b').onclick=async e=>{if(await agitJ(e.target,'espace')){jEsp=true;partage();$('jc').focus()}};
$('j2').onsubmit=async e=>{e.preventDefault();const c=$('jc').value;$('jc').value='';if(c&&await agitJ(e.submitter,'connecter',{cle:c})){jEsp=false;montreQ(e.submitter)}};
const charge1=u=>new Promise((ok,ko)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>{s.remove();ko(Error('Le lecteur de code ne s\'est pas chargé. Vérifiez la connexion.'))};document.head.append(s)});
async function montreQ(b){const r=await agitJ(b,'code');if(!r)return;try{if(!window.qrcode)await charge1('lib/qrcode-generator/2.0.4/qrcode.js')}catch(e){jErr=e.message;return partage()}jCode=r.code;const q=qrcode(0,'M');q.addData(jCode);q.make();const n=q.getModuleCount();let d='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x+4} ${y+4}h1v1h-1z`;
 $('jqi').innerHTML=`<svg viewBox="0 0 ${n+8} ${n+8}" role="img" aria-label="Code de jumelage à scanner" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;partage();$('jq').scrollIntoView({block:'nearest'})}
const cacheQ=()=>{jCode='';$('jqi').replaceChildren()};
$('j3').onclick=e=>montreQ(e.target);$('jqx').onclick=()=>{cacheQ();partage()};$('jqc').onclick=()=>navigator.clipboard.writeText(jCode).then(()=>toast('Code copié. Gardez-le pour vous.'),()=>toast('Copie refusée'));
$('jx').onclick=async e=>{const b=e.target;if(!b.dataset.ok){b.dataset.ok=1;return jumelle2(PA)}b.dataset.ok='';cacheQ();if(await agitJ(b,'quitter'))toast('Jumelage arrêté')};
/* Téléphone : l'image de la caméra reste dans le téléphone, elle est seulement lue ici. */
let cam=null;const stopQ=()=>{cam?.getTracks().forEach(t=>t.stop());cam=null;$('jv').srcObject=null;$('jvz').hidden=true;$('jsc').hidden=false};
const lisImg=(s,w,h)=>{const k=Math.min(1,1000/Math.max(w,h)),c=lisImg.c??=document.createElement('canvas');c.width=w*k;c.height=h*k;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(s,0,0,c.width,c.height);const d=g.getImageData(0,0,c.width,c.height);return jsQR(d.data,d.width,d.height,{inversionAttempts:'dontInvert'})?.data||''};
async function jumelleT(b,t){const c=JUMEAU.lisCode(t);stopQ();if(!c){jErr='Ce code n\'est pas celui d\'un jumelage Sapere.';return partage()}if(await agitJ(b,'connecter',{code:c}))toast('Téléphone jumelé avec le PC')}
$('jsc').onclick=async e=>{const b=e.target;b.disabled=true;jErr='';partage();try{if(!window.jsQR)await charge1('lib/jsqr/1.4.0/jsQR.js');let s;try{s=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1280},height:{ideal:1280}}})}catch{throw Error('L\'appareil photo ne s\'ouvre pas ici. Prenez une photo du code, ou collez-le.')}
  if(!$('ds').open){s.getTracks().forEach(t=>t.stop());return}cam=s;const v=$('jv');v.srcObject=s;$('jvz').hidden=false;b.hidden=true;await v.play().catch(()=>{});$('jvz').scrollIntoView({block:'center'});
  while(cam===s){await new Promise(r=>setTimeout(r,180));if(cam!==s)break;if(v.videoWidth){const t=lisImg(v,v.videoWidth,v.videoHeight);if(/#jumelage=/.test(t)){await jumelleT(b,t);break}}}}
 catch(x){jErr=x.message;$('jau').open=true;partage()}finally{b.disabled=false}};
$('jvx').onclick=stopQ;document.addEventListener('visibilitychange',()=>{if(document.hidden)stopQ()});
$('jph').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{if(!window.jsQR)await charge1('lib/jsqr/1.4.0/jsQR.js');const i=await createImageBitmap(f),t=lisImg(i,i.width,i.height);if(!t)throw Error('Aucun code lisible sur cette photo. Approchez-vous et recommencez.');await jumelleT($('jsc'),t)}catch(x){jErr=x.message;partage()}};
$('j4f').onsubmit=async e=>{e.preventDefault();const t=$('jco').value;$('jco').value='';if(t)await jumelleT(e.submitter,t)};
/* Code ouvert avec l'appareil photo : sur iPhone, Safari et l'appli de l'écran d'accueil ne partagent rien, il faut donc scanner depuis l'appli. */
function recuCode(){const c=window.SAPERE_CODE;if(c===undefined)return;delete window.SAPERE_CODE;for(const d of document.querySelectorAll('dialog[open]'))d.close();const ios=/iP(hone|ad|od)/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1,appli=navigator.standalone===true;
 if(ios&&!appli)return confirmeC('Ouvrez Sapere depuis votre écran d\'accueil','<p>Vous êtes dans Safari, qui ne partage pas ses notes avec l\'appli. Ouvrez Sapere avec son icône, touchez « Mon Sapere », puis « Scanner le code ».</p>','Compris',async()=>{});
 if(!c)return toast('Ce code de jumelage est incomplet.');confirmeC('Jumeler ce téléphone avec votre PC ?','<p>Les notes et les favoris des deux appareils seront réunis. Rien n\'est effacé.</p>','Jumeler',async()=>{if(await agitJ($('dzo'),'connecter',{code:c}))toast('Téléphone jumelé avec le PC');else toast(jErr)})}
addEventListener('code',recuCode);setTimeout(recuCode,900);addEventListener('jumelage',()=>etatPartage());$('ds').addEventListener('close',()=>{stopQ();cacheQ();jErr='';$('jx').dataset.ok=''});
const etatPartage=()=>window.SAPERE_PARTAGE?.().then(partage,()=>{});
const agit=async(b,a,x)=>{b.disabled=true;try{partage(await window.SAPERE_PARTAGE(a,x));return true}catch(e){partage({...PA,erreur:e.message});return false}finally{b.disabled=false}};
$('bp').onclick=()=>{partage();$('sq').dataset.ok='';$('ds').showModal();etatPartage()};$('dsx').onclick=()=>$('ds').close();
$('fc').onsubmit=async e=>{e.preventDefault();const c=$('cg').value;$('cg').value='';if(c)await agit(e.submitter,'connecter',{cle:c})};
$('fs').onsubmit=async e=>{e.preventDefault();if(await agit(e.submitter,'suivre',{source:$('cs').value}))toast('Livre reçu : '+pl(PA.nombre,'fiche'))};
$('sr').onclick=e=>agit(e.target,'publier');$('si').onclick=async e=>{const t=e.target.textContent;e.target.textContent='Envoi, quelques minutes…';await agit(e.target,'installateur');e.target.textContent=t};
$('sc').onclick=()=>navigator.clipboard.writeText(PA.site).then(()=>toast('Adresse copiée'),()=>toast('Copie refusée'));
$('sq').onclick=e=>{const b=e.target;if(!b.dataset.ok){b.dataset.ok=1;b.textContent=PA.role==='auteur'?'Confirmer : les fiches déjà en ligne y restent':'Confirmer : les fiches reçues disparaissent';return}b.dataset.ok='';agit(b,'quitter')};
$('vq').onclick=()=>{maj(cur,{prive:!cur.prive});$('vq').textContent=cur.prive?'Partager cette fiche':'Ne pas partager';toast(cur.prive?'Fiche retirée du livre partagé':'Fiche ajoutée au livre partagé')};
addEventListener('nouvelles',e=>{const n=e.detail;toast(n.length===1?'Nouvelle fiche : '+n[0]:n.length+' nouvelles fiches dans le livre');etatPartage()});
addEventListener('partage-erreur',()=>toast('Livre indisponible pour le moment. Vérifiez la connexion.'));
setTimeout(etatPartage,600);setInterval(etatPartage,6e4);

/* ---- mise à jour de l'application (Windows) ---- */
let guetMaj;function encart(o){const e=o.etat,v=o.version?.replace(/\.0$/,''),mt=(i,x)=>$(i).hidden=!x,mo=n=>Math.round(n/1e6);clearTimeout(guetMaj);mt('mj',e);if(!e)return;
 pose($('mji'),e==='faite'?'_ok':'_maj');$('mjt').textContent={prete:`Sapere ${v} est prête`,telecharge:'Téléchargement',installe:'Installation',faite:'Sapere est à jour'}[e];
 $('mjs').textContent={prete:'Vous avez la '+o.actuelle.replace(/\.0$/,''),telecharge:o.recu?`${mo(o.recu)} Mo sur ${mo(o.taille)}`:'Préparation…',installe:'Sapere se ferme puis se rouvre.',faite:`Version ${v} installée`}[e];
 mt('mjb',e==='telecharge');$('mjb').firstChild.style.width=o.taille?Math.min(100,(o.recu||0)/o.taille*100)+'%':0;mt('mje',o.erreur);$('mje').textContent=o.erreur||'';mt('mjo',e==='prete');$('mjo').textContent=o.erreur?'Réessayer':'Mettre à jour';
 const l=e==='prete'&&o.nouveautes?.length;mt('mjn',l);if(!l)mt('mjl',false);else if($('mjl').childElementCount!==l||$('mjl').dataset.v!==v){$('mjl').dataset.v=v;$('mjl').replaceChildren(...o.nouveautes.map(t=>{const x=document.createElement('li');x.textContent=t;return x}))}
 if(e==='telecharge')guetMaj=setTimeout(etatMaj,700)}
const etatMaj=()=>window.SAPERE_MAJ?.().then(encart,()=>{});
$('mjo').onclick=()=>{noter();window.SAPERE_MAJ('installer').then(encart,()=>{});setTimeout(etatMaj,300)};
$('mjn').onclick=()=>{const o=$('mjl').hidden;$('mjl').hidden=!o;$('mjn').setAttribute('aria-expanded',o);$('mjn').textContent=o?'Masquer les nouveautés':'Voir les nouveautés'};
if(window.SAPERE_MAJ){for(const t of[300,4000,9000])setTimeout(etatMaj,t);setInterval(etatMaj,15e3)}

/* ---- démarrage ---- */
function tout(){livre();if(ici==='saisons')saisons();else{vieuxS=true;/* Une seule fois, un peu après l'ouverture : le premier passage dans Saisons est alors immédiat. */if(F.length&&!tout.s)tout.s=setTimeout(()=>{if(vieuxS)saisons()},1200)}sommaire()}
calc();minut();durees();tout();
const hors=()=>{if(!db)$('etat').textContent=window.SAPERE?'Le livre met du temps à arriver. Vérifiez la connexion. Les saisons et les outils fonctionnent dès maintenant.':'Les fiches s\'affichent une fois connecté au compte Claude. Les saisons et les outils fonctionnent dès maintenant.'};
(async()=>{const t=setTimeout(hors,10000),u=n=>window.claude?.use?window.claude.use(n).catch(()=>null):Promise.resolve(null);
 u('downloads').then(d=>{dl=d;sommaire()});u('assets').then(a=>{assets=a});
 const d=await u('db');if(!d){clearTimeout(t);return hors()}
 d.collection('fiches').onSnapshot(s=>{clearTimeout(t);const un=!db;db=d;recu(s);migre();if(un)corbeille().catch(()=>{})},e=>{clearTimeout(t);$('etat').textContent='Le livre ne s\'ouvre pas : '+e.message})
})();
}
