// Note de veille « par profil » : l'utilisateur choisit son rôle, puis voit uniquement
// ses tâches datées, ses clients à appeler et quelques informations. Le détail s'ouvre à la demande.
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dateFr = (iso) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

// Libellés courts des missions (affichés dans les listes)
const MISSION_COURTE = {
  'titres-restaurant': 'Passage aux titres-restaurant dématérialisés',
  'facturation-b2b': 'Mise en conformité facturation électronique',
  'e-reporting-caisse': 'Diagnostic e-reporting de la caisse',
  'cession-reprise': 'Évaluation et préparation de la transmission',
  'revue-paie-hcr': 'Audit de paie (grille HCR, SMIC, bulletin 2027)',
  'revue-paie-smic': 'Simulation du coût salarial 2027',
  'prime-transport': 'Prime transport exonérée avant fin d\'année',
  apprentissage: 'Recrutement d\'un apprenti avec aide de l\'État',
  'financement-croissance': 'Prévisionnel et dossier de financement',
  prevention: 'Point de trésorerie et plan d\'action',
  livraison: 'Rentabilité et sécurisation du canal livraison',
  'audit-bail': 'Audit du bail commercial',
  pourboires: 'Mise en place du reversement des pourboires',
  'diagnostic-personnel': 'Diagnostic de productivité (personnel au-dessus du secteur)',
  'ingenierie-carte': 'Ingénierie de la carte (coût matière au-dessus du secteur)',
  'excedent-tresorerie': 'Placement de la trésorerie et rémunération du dirigeant',
};

function page(ctx) {
  const { semaine, items, profils, m, poles, opps, dateRef, methodeHtml } = ctx;
  const clients = profils.filter((p) => p.exploitable);
  const polesDe = (it) => Object.entries(it.poles || {}).filter(([, w]) => w >= 0.5).map(([p]) => p);
  const jours = (it) => (it.dateApplication ? Math.round((new Date(it.dateApplication) - dateRef) / 864e5) : null);

  // Données envoyées à la page (aucun nom de tiers : codes dossiers et agrégats uniquement)
  const data = {
    poles: poles.map((p) => ({ id: p.id, nom: p.nom })),
    items: items.map((it) => ({
      id: it.id, sujet: it.statut === 'conjoncture' ? it.titre : it.titre.split(' : ')[0], titre: it.titre, imp: it.importance, statut: it.statut,
      date: it.dateApplication, j: jours(it), action: it.action, poles: polesDe(it),
      angles: it.angles, source: it.source,
      clients: clients.map((c) => ({ code: c.code, s: m[it.id][c.code].score, mo: m[it.id][c.code].motif || null })).filter((x) => x.s >= 40).sort((a, b) => b.s - a.s),
    })),
    clients: Object.fromEntries(clients.map((c) => [c.code, { act: c.libelleNaf, naf: c.naf, ca: c.ca, ev: c.croissance, ebe: c.ebe, te: c.tauxEbe, ms: c.tauxMasse, mat: c.tauxMatiere,
      tr: c.partTitresRestaurant, loy: c.partLoyer, etp: c.etp, b2b: c.nbClientsB2B, liv: c.commissionsLivraison, anc: c.anciennete, ex: c.exercice, ccn: c.ccn,
      bm: c.bench ? { src: c.bench.source, ech: c.bench.echantillon, url: c.bench.url, l: c.bench.lignes.map((l) => [l.lib, l.client, l.secteur, l.verdict]) } : null }])),
    opps: opps.map((c) => ({
      code: c.code, prio: c.priorite, cat: c.categorie,
      pistes: c.opportunites.map((o) => ({ m: MISSION_COURTE[o.regle] || o.mission, pole: o.pole, nature: o.nature, signal: o.signal, amorce: o.amorce, item: o.item, p: o.pertinence, g: o.gain || 0 })),
    })),
  };

  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Veille restauration – semaine du ${dateFr(semaine)}</title>
<meta name="claude:search" content="Note de veille hebdomadaire d'un cabinet d'expertise comptable pour un portefeuille de restaurants. On choisit son rôle (associé ou pôle) et l'on obtient sa liste de tâches datées, ses clients à appeler avec la mission à proposer, et quelques informations ; le détail de chaque actualité s'ouvre dans un panneau. Format tableau de bord personnel, liste de tâches.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400;500;700&display=swap" rel="stylesheet">
<style>
:root{color-scheme:light dark;--fond:light-dark(#e7e4df,#171513);--carte:light-dark(#fff,#211e1b);--encre:light-dark(#191714,#ece8e2);--doux:light-dark(#625c55,#a59e96);--ligne:light-dark(#d9d4cc,#3a3530);--acc:light-dark(#c8371e,#ef6a4f);--zebra:light-dark(#f4f1ed,#1c1a17)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}body{margin:0;background:var(--fond);color:var(--encre);font:16px/1.5 "Schibsted Grotesk",system-ui,sans-serif;overflow-x:clip}
button{font:inherit;color:inherit;cursor:pointer}button:focus-visible,a:focus-visible{outline:3px solid var(--acc);outline-offset:2px}a{color:inherit}
.w{max-width:880px;margin:0 auto;padding:0 20px}small{color:var(--doux);font-size:14px}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
</style></head><body>

<style>.agenda{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:16px;margin:0 0 8px}@media(max-width:700px){.agenda{grid-template-columns:1fr}}
.ech{display:grid;grid-template-columns:64px minmax(0,1fr);gap:10px;width:100%;text-align:left;background:var(--carte);border:0;border-bottom:1px solid var(--ligne);padding:9px 12px;min-height:44px}.ech:hover{background:var(--zebra)}.ech b{color:var(--acc);font-size:14px}.ech span{font-size:15px}
.cpt{background:var(--carte);padding:12px 14px;display:grid;grid-template-columns:1fr 1fr;gap:8px}.cpt div b{display:block;font-size:22px}.cpt small{font-size:13px}.cpt button{grid-column:1/-1;margin-top:4px}
.cmp td.v{font-weight:700}.cmp .mieux{color:#2f7d4a}.cmp .moins{color:var(--acc)}.cmp .verif{color:var(--doux);font-style:italic}
.piste{border-top:1px solid var(--ligne);padding:12px 0}.actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px}.actions select{font:inherit;font-size:15px;min-height:40px;padding:6px 8px;border:1px solid var(--ligne);border-radius:4px;background:var(--carte);color:var(--encre)}.actions a{display:inline-flex;align-items:center;min-height:40px;padding:6px 12px;border:1px solid var(--encre);border-radius:4px;text-decoration:none;font-weight:500}.gain{font-weight:700;color:#2f7d4a}
.etat{font-size:12px;font-weight:700;padding:2px 8px;border-radius:3px;background:var(--zebra);white-space:nowrap}.etat.signe{background:#2f7d4a;color:#fff}.etat.propose{background:var(--encre);color:var(--carte)}</style>
<style>#accueil{min-height:100vh;display:grid;place-items:center;padding:40px 0}.sur{color:var(--doux);margin:0 0 8px}
h1{font-size:clamp(32px,5vw,48px);line-height:1.05;margin:0 0 28px}.roles{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px}
.role{text-align:left;background:var(--carte);border:1px solid var(--ligne);border-radius:6px;padding:18px 20px;min-height:96px;transition:border-color .15s}
.role:hover{border-color:var(--encre)}.role b{display:block;font-size:20px}.role small{display:block;margin-top:4px}.role.assoc{background:var(--encre);color:var(--carte);border-color:var(--encre)}.role.assoc small{color:inherit;opacity:.75}</style>
<section id="accueil"><div class="w"><p class="sur">Note de veille · Portefeuille restauration · ${clients.length} dossiers</p>
<h1>Semaine du ${dateFr(semaine)}</h1>
<div class="agenda"><div><h2 class="grp" style="margin-top:0">À ne pas manquer</h2><div id="echeances"></div></div>
<div><h2 class="grp" style="margin-top:0">Suivi des propositions</h2><div id="suivi"></div></div></div>
<h2 class="grp">Par secteur d’activité</h2><div class="roles" id="secteurs"></div>
<div class="roles" style="margin-top:12px"><button class="role mat" id="ouvrirMat"><b>Matrice croisée des secteurs</b><small>Quelles actualités touchent quels secteurs, en un tableau</small></button><button class="role ent" id="ouvrirEnt"><b>Par entreprise</b><small>La fiche de chacun des ${clients.length} clients</small></button></div>
<h2 class="grp">Par pôle du cabinet</h2><div class="roles petits" id="roles"></div></div></section>

<style>#vue{display:none;padding:0 0 60px}#vue.on{display:block}.barre{position:sticky;top:0;z-index:5;background:var(--fond);border-bottom:1px solid var(--ligne)}
.barre .w{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-top:12px;padding-bottom:12px}.barre b{font-size:18px}
.lien{background:none;border:1px solid var(--ligne);border-radius:4px;padding:8px 12px;min-height:44px}
h2{font-size:24px;margin:34px 0 4px}h2 span{color:var(--doux);font-weight:400;font-size:17px}.aide{color:var(--doux);margin:0 0 12px}
.liste{background:var(--carte);border-top:2px solid var(--encre)}.ligne{display:grid;grid-template-columns:auto 76px minmax(0,1fr) auto;gap:14px;align-items:center;padding:14px 14px;border-bottom:1px solid var(--ligne)}
.ligne.faite{opacity:.45}.ligne.faite .txt b{text-decoration:line-through}
.coche{width:24px;height:24px;accent-color:var(--acc)}.date{font-weight:700;color:var(--acc);font-size:15px;line-height:1.2}.date small{display:block;font-weight:400}
.txt b{display:block;font-weight:500}.txt button{background:none;border:0;padding:0;color:var(--doux);font-size:14px;text-decoration:underline}
.nb{background:var(--zebra);border:0;border-radius:4px;padding:8px 12px;min-height:44px;white-space:nowrap;font-weight:500}
.cli{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:14px;width:100%;text-align:left;background:var(--carte);border:0;border-bottom:1px solid var(--ligne);padding:12px 14px;min-height:44px}.cli:hover{background:var(--zebra)}.cli .code{font-weight:700}
.cli .m{display:block;font-weight:500;margin-top:2px}.cli small{display:block}.cli>span>small:first-of-type{display:inline}.masque{display:none}.voirplus{display:block;width:100%;background:var(--carte);border:0;border-bottom:1px solid var(--ligne);padding:12px 14px;min-height:44px;text-align:left;color:var(--acc);font-weight:500}.tag{font-size:12px;font-weight:700;padding:2px 8px;border-radius:3px;background:var(--acc);color:#fff;white-space:nowrap;align-self:start}.tag.al{background:var(--encre);color:var(--carte)}
.info{display:block;width:100%;text-align:left;background:var(--carte);border:0;border-bottom:1px solid var(--ligne);padding:12px 14px;min-height:44px}.info:hover{background:var(--zebra)}
.plus{margin-top:8px}.vide{padding:16px 14px;color:var(--doux);background:var(--carte)}
@media(max-width:560px){.ligne{grid-template-columns:auto minmax(0,1fr);}.ligne .date{grid-column:2}.ligne .txt{grid-column:1/-1}.ligne .nb{grid-column:1/-1;justify-self:start}}</style>
<section id="vue"><div class="barre"><div class="w"><b id="titreRole"></b><button class="lien" id="changer">Changer de profil</button></div></div>
<div class="w">
<h2>Vos tâches <span id="nbT"></span></h2><p class="aide">Cochez quand c'est fait. Le bouton de droite montre les clients concernés.</p><div class="liste" id="taches"></div>
<h2>Vos clients à appeler <span id="nbC"></span></h2><p class="aide">Cliquez sur un client pour lire l'argumentaire et sa fiche.</p><div class="liste" id="appels"></div>
<div id="blocVig"><h2>Dossiers à surveiller <span id="nbV"></span></h2><p class="aide">Comptes en difficulté : proposer un accompagnement avant toute démarche commerciale.</p><div class="liste" id="vig"></div></div>
<h2>À savoir <span id="nbI"></span></h2><p class="aide">Pour information, sans action immédiate.</p><div class="liste" id="infos"></div>
<p class="aide" style="margin-top:28px"><button class="lien" id="methode">Comment cette note est construite</button></p>
</div></section>

<style>#ent{display:none;padding:0 0 60px}#ent.on{display:block}.rech{font:inherit;font-size:16px;width:100%;padding:10px 12px;min-height:44px;border:1px solid var(--ligne);border-radius:4px;background:var(--carte);color:var(--encre);margin:6px 0 12px}
.tab{width:100%;border-collapse:collapse;background:var(--carte);border-top:2px solid var(--encre)}.tab th{text-align:left;font-size:13px;font-weight:500;color:var(--doux);padding:10px 12px;border-bottom:1px solid var(--ligne)}
.tab td{padding:11px 12px;border-bottom:1px solid var(--ligne);vertical-align:top}.tab tbody tr{cursor:pointer}.tab tbody tr:hover{background:var(--zebra)}.num{text-align:right;white-space:nowrap}
.st{font-size:12px;font-weight:700;padding:2px 8px;border-radius:3px;white-space:nowrap}.st.a{background:var(--acc);color:#fff}.st.v{background:var(--encre);color:var(--carte)}.st.r{color:var(--doux);border:1px solid var(--ligne)}
.role.ent,.role.mat{border:2px solid var(--acc)}.role.ent b,.role.mat b{color:var(--acc)}.grp{font-size:15px;font-weight:500;color:var(--doux);margin:26px 0 10px}.roles.petits .role{min-height:0;padding:12px 16px}.roles.petits .role b{font-size:16px}.roles.petits .role small{display:none}.sect b{font-size:19px}#panneau.large{width:min(760px,100%)}
.kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:0 0 18px}.kpi div{background:var(--zebra);padding:8px 10px}.kpi b{display:block;font-size:18px}.kpi small{font-size:12px}
.tint th{font-size:12px}.tint td{font-size:14px}.niv{font-size:12px;font-weight:700;color:var(--acc)}
@media(max-width:600px){.cache-m{display:none}}</style>
<section id="sect" class="vue2"><div class="barre"><div class="w"><b id="titreSect"></b><button class="lien retour">Accueil</button></div></div>
<div class="w"><div class="kpi" id="kpiSect" style="margin-top:24px"></div>
<h2>Ce qui touche ce secteur <span id="nbS"></span></h2><p class="aide">Classé par part des clients du secteur concernés. Cliquez sur une ligne pour le détail.</p>
<div style="overflow-x:auto"><table class="tab"><thead><tr><th>Actualité</th><th class="num">Clients touchés</th><th>Échéance</th><th class="cache-m">À faire</th></tr></thead><tbody id="actSect"></tbody></table></div>
<h2>Les clients du secteur</h2><p class="aide">Cliquez sur un client pour sa fiche.</p>
<div style="overflow-x:auto"><table class="tab"><thead><tr><th>Client</th><th class="num">CA</th><th class="num">Évol.</th><th class="num">Sujets</th><th>Statut</th></tr></thead><tbody id="cliSect"></tbody></table></div></div></section>

<style>.vue2{display:none;padding:0 0 60px}.vue2.on{display:block}.mx{border-collapse:collapse;background:var(--carte);font-size:14px}.mx th,.mx td{border:1px solid var(--ligne);padding:8px 10px}
.mx thead th{font-weight:500;text-align:center;vertical-align:bottom;min-width:96px}.mx thead small{display:block;font-size:12px}.mx tbody th{text-align:left;font-weight:500;min-width:260px;position:sticky;left:0;background:var(--carte)}
.mx td{text-align:center;cursor:pointer;font-weight:500}.mx td.z{color:var(--doux);cursor:default;font-weight:400}.leg{display:flex;gap:14px;flex-wrap:wrap;align-items:center;font-size:14px;color:var(--doux);margin:0 0 12px}.leg i{display:inline-block;width:18px;height:14px;vertical-align:-2px;margin-right:4px;border:1px solid var(--ligne)}</style>
<section id="matv" class="vue2"><div class="barre"><div class="w"><b>Matrice croisée des secteurs</b><button class="lien retour">Accueil</button></div></div>
<div class="w" style="max-width:1180px"><h2>Actualités × secteurs d’activité</h2><p class="aide">Chaque case indique combien de clients du secteur sont concernés (par exemple 8/12). Plus la case est foncée, plus le secteur est touché. Cliquez sur une case pour le détail.</p>
<p class="leg"><span><i style="background:rgba(200,55,30,.85)"></i>plus de 2/3 des clients</span><span><i style="background:rgba(200,55,30,.45)"></i>entre 1/3 et 2/3</span><span><i style="background:rgba(200,55,30,.15)"></i>moins de 1/3</span><span>— non concerné</span></p>
<div style="overflow-x:auto"><table class="mx" id="mx"></table></div></div></section>

<section id="ent"><div class="barre"><div class="w"><b>Par entreprise</b><button class="lien" id="changer2">Changer de profil</button></div></div>
<div class="w"><h2>Les ${clients.length} clients</h2><p class="aide">Cliquez sur une ligne pour voir le tableau de ce qui peut intéresser ce client.</p>
<input class="rech" id="rech" type="search" placeholder="Rechercher un code client ou une activité" aria-label="Rechercher">
<div class="scroll" style="overflow-x:auto"><table class="tab"><thead><tr><th>Client</th><th class="cache-m">Activité</th><th class="num">CA</th><th class="num cache-m">Évol.</th><th class="num">Sujets</th><th>Statut</th><th>Suivi</th></tr></thead><tbody id="listeEnt"></tbody></table></div></div></section>

<style>#voile{position:fixed;inset:0;background:rgba(0,0,0,.4);display:none;z-index:10}#voile.on{display:block}
#panneau{position:fixed;top:0;right:0;bottom:0;width:min(560px,100%);background:var(--carte);z-index:11;transform:translateX(100%);transition:transform .2s;overflow-y:auto;padding:20px 22px 40px;box-shadow:-8px 0 30px rgba(0,0,0,.15)}
#panneau.on{transform:none}#panneau h3{font-size:22px;line-height:1.15;margin:8px 0 14px}.fermer{float:right}
.ang{border-collapse:collapse;width:100%;margin:6px 0 14px}.ang th{text-align:left;font-weight:500;color:var(--doux);font-size:14px;padding:6px 10px 6px 0;width:130px;vertical-align:top}.ang td{padding:6px 0;border-bottom:1px solid var(--ligne)}
.faire{background:var(--zebra);padding:10px 12px;margin:0 0 14px}.chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 14px}.chip{text-align:left;border:1px solid var(--ligne);background:var(--carte);border-radius:4px;padding:6px 10px;min-height:36px}
.chip i{font-style:normal;font-size:12px;color:var(--acc);margin-left:6px}blockquote{margin:8px 0 14px;padding:10px 14px;background:var(--zebra);border-left:3px solid var(--acc)}
.methode h3,.methode h4{font-size:17px;margin:16px 0 6px}.methode ul,.methode ol{padding-left:20px}</style>
<div id="voile"></div><aside id="panneau" aria-live="polite"></aside>

<script type="application/json" id="data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
<template id="tplMethode"><div class="methode">${methodeHtml}</div></template>
<script>{
const D=JSON.parse(document.getElementById('data').textContent);
const e=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
const nomPole=Object.fromEntries(D.poles.map(p=>[p.id,p.nom]));
const item=Object.fromEntries(D.items.map(i=>[i.id,i]));
const dc=iso=>new Date(iso).toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
const keur=n=>Math.round(n/1000).toLocaleString('fr-FR')+' k€';
const ev=x=>x==null?'':(x>=0?'+':'')+Math.round(x*100)+' %';
const lire=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(_){return null}};
const ecrire=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(_){}};
const cleFait='veille-faites-${semaine}';let faites=lire(cleFait)||{};

const ROLES=[{id:'associe',nom:'Associé',desc:'Vue d\\'ensemble : priorités et clients à appeler'},...D.poles.map(p=>({id:p.id,nom:'Pôle '+p.nom,desc:'Vos tâches et vos clients'}))];
$('roles').innerHTML=ROLES.map(r=>'<button class="role'+(r.id==='associe'?'':'')+'" data-r="'+r.id+'"><b>'+e(r.nom)+'</b><small>'+e(r.desc)+'</small></button>').join('');

function ouvrirRole(r){
  ecrire('veille-role',r);const role=ROLES.find(x=>x.id===r);$('titreRole').textContent=role.nom;
  const pourMoi=i=>r==='associe'?true:i.poles.includes(r);
  // Tâches : mesures à appliquer avec une date, ou prioritaires
  let t=D.items.filter(i=>pourMoi(i)&&i.action&&(r==='associe'?i.imp===3:(i.imp>=2&&(i.j===null?i.imp===3:i.j>-45&&i.j<120)||i.imp===3)));
  t.sort((a,b)=>(a.date||'9999').localeCompare(b.date||'9999'));
  $('nbT').textContent='('+t.length+')';
  $('taches').innerHTML=t.length?t.map(i=>'<div class="ligne'+(faites[i.id]?' faite':'')+'"><input type="checkbox" class="coche" data-f="'+i.id+'" '+(faites[i.id]?'checked':'')+' aria-label="Fait"><div class="date">'+(i.date?dc(i.date)+(i.j<0?'<small>en vigueur</small>':''):'Dès<br>maintenant')+'</div><div class="txt"><b>'+e(i.action)+'</b><button data-i="'+i.id+'">'+e(i.sujet)+' — détail</button></div><button class="nb" data-i="'+i.id+'">'+i.clients.length+' client'+(i.clients.length>1?'s':'')+' →</button></div>').join(''):'<div class="vide">Rien à faire cette semaine.</div>';
  // Clients à appeler
  let c=D.opps.filter(o=>o.cat==='favorable').map(o=>({o,p:o.pistes.find(x=>x.nature==='favorable'&&(r==='associe'||x.pole===r))})).filter(x=>x.p);
  if(r==='associe')c=c.filter(x=>x.o.prio===1);
  c.sort((a,b)=>b.p.p-a.p.p);
  $('nbC').textContent='('+c.length+')';
  $('appels').innerHTML=c.length?c.map(({o,p})=>{const cl=D.clients[o.code];return '<button class="cli" data-c="'+o.code+'"><span><span class="code">'+o.code+'</span> <small>'+e(cl.act)+'</small><b class="m">'+e(p.m)+'</b><small>'+e(p.signal)+'</small></span><span class="tag">'+(o.prio===1?'Cette semaine':o.prio===2?'Ce mois-ci':'Prochain RDV')+'</span></button>'}).join(''):'<div class="vide">Aucun client à appeler pour ce pôle cette semaine.</div>';
  // Vigilance (associé et comptabilité)
  const v=D.opps.filter(o=>o.pistes.some(x=>x.nature==='alerte'));
  $('blocVig').style.display=(r==='associe'||r==='comptabilite')?'':'none';
  $('nbV').textContent='('+v.length+')';
  $('vig').innerHTML=v.map(o=>{const a=o.pistes.find(x=>x.nature==='alerte');return '<button class="cli" data-c="'+o.code+'"><span><span class="code">'+o.code+'</span> <small>'+e(D.clients[o.code].act)+'</small><small>'+e(a.signal)+'</small></span><span class="tag al">Vigilance</span></button>'}).join('');
  // À savoir
  const ids=new Set(t.map(i=>i.id));const inf=D.items.filter(i=>pourMoi(i)&&!ids.has(i.id)).sort((a,b)=>b.imp-a.imp);
  $('nbI').textContent='('+inf.length+')';
  $('infos').innerHTML=inf.length?inf.map(i=>'<button class="info" data-i="'+i.id+'">'+e(i.titre)+'</button>').join(''):'<div class="vide">Rien d\\'autre cette semaine.</div>';
  ['taches','appels','vig'].forEach(id=>tronquer($(id),5));
  $('accueil').style.display='none';$('vue').classList.add('on');window.scrollTo(0,0);
}

function tronquer(box,n){const enf=[...box.children].filter(x=>!x.classList.contains('vide'));if(enf.length<=n+1)return;enf.slice(n).forEach(x=>x.classList.add('masque'));const b=document.createElement('button');b.className='voirplus';b.textContent='Voir les '+(enf.length-n)+' autres';b.onclick=()=>{enf.forEach(x=>x.classList.remove('masque'));b.remove();};box.appendChild(b);}
function panneau(html,large){$('panneau').classList.toggle('large',!!large);$('panneau').innerHTML='<button class="lien fermer" id="fermer">Fermer</button>'+html;$('panneau').classList.add('on');$('voile').classList.add('on');$('fermer').focus();}
function fermer(){$('panneau').classList.remove('on');$('voile').classList.remove('on');}
const LIB={economique:'Économique',fiscal:'Fiscal',social:'Social',juridique:'Juridique',dateApplication:'Application'};
function detailItem(id){const i=item[id];const s=i.source||{};
  panneau('<small>'+e(({en_vigueur:'En vigueur',projet:'Projet de texte',jurisprudence:'Jurisprudence',conjoncture:'Conjoncture'})[i.statut]||'')+'</small><h3>'+e(i.titre)+'</h3>'+
  (i.action?'<p class="faire"><b>À faire :</b> '+e(i.action)+'</p>':'')+
  '<table class="ang">'+Object.entries(LIB).map(([k,l])=>{const v=(i.angles||{})[k];return v&&!/^aucun/i.test(v)?'<tr><th>'+l+'</th><td>'+e(v)+'</td></tr>':''}).join('')+'</table>'+
  '<b>Clients concernés ('+i.clients.length+')</b><div class="chips">'+(i.clients.length?i.clients.map(x=>'<button class="chip" data-c="'+x.code+'">'+x.code+'<i>'+(x.s>=60?'fort':'moyen')+'</i></button>').join(''):'<small>Aucun</small>')+'</div>'+
  '<small>Source : '+e(s.nom)+(s.reference?' — '+e(s.reference):'')+(s.url?' — <a href="'+e(s.url)+'" target="_blank" rel="noopener">consulter</a>':'')+'</small>');}
const pc=x=>x==null?'—':Math.round(x*100)+' %';
function pourquoi(mo,cl){switch(mo){
 case 'masse_salariale':return 'Salaires = '+pc(cl.ms)+' du CA';case 'titres_restaurant':return 'Titres-restaurant ≈ '+pc(cl.tr)+' du CA';
 case 'b2b':return cl.b2b+' clients professionnels facturés';case 'b2c':return 'Ventes aux particuliers';
 case 'difficulte':return 'EBE '+(cl.ebe<0?'négatif':'positif')+', CA '+ev(cl.ev)+' sur un an';case 'croissance':return 'CA '+ev(cl.ev)+' sur un an';
 case 'transmission':return cl.anc+' ans d\\'historique, bénéficiaire';case 'loyer':return 'Loyer = '+pc(cl.loy)+' du CA';
 case 'livraison':return 'Commissions de livraison : '+Math.round(cl.liv).toLocaleString('fr-FR')+' €';case 'service_a_table':return 'Service à table, '+cl.etp+' ETP';
 case 'grande_structure':return cl.etp+' ETP estimés';case 'cloture_decembre':return 'Clôture au 31/12 et bénéficiaire';case 'cloture_t3':return 'Clôture au 3e trimestre';
 case 'tension_matiere':return 'Achats = '+pc(cl.mat)+' du CA';default:return 'Secteur '+cl.naf+' concerné';}}
function statut(code){const o=D.opps.find(x=>x.code===code);if(!o)return '<span class="st r">—</span>';if(o.cat==='favorable')return '<span class="st a">À appeler</span>'+(o.pistes.some(p=>p.nature==='alerte')?' <span class="st v">Vigilance</span>':'');return '<span class="st v">Vigilance</span>';}
function sujetsDe(code){return D.items.map(i=>{const x=i.clients.find(c=>c.code===code);return x?{i,s:x.s,mo:x.mo}:null}).filter(Boolean).sort((a,b)=>b.s-a.s);}
function listeEnt(){const q=$('rech').value.trim().toLowerCase();
 $('listeEnt').innerHTML=Object.entries(D.clients).filter(([k,c])=>!q||k.includes(q)||c.act.toLowerCase().includes(q)).sort((a,b)=>sujetsDe(b[0]).length-sujetsDe(a[0]).length)
 .map(([k,c])=>'<tr data-c="'+k+'"><td><b>'+k+'</b></td><td class="cache-m">'+e(c.act)+'</td><td class="num">'+keur(c.ca)+'</td><td class="num cache-m">'+ev(c.ev)+'</td><td class="num">'+sujetsDe(k).length+'</td><td>'+statut(k)+'</td><td>'+etatTag(k)+'</td></tr>').join('');}
$('rech').addEventListener('input',listeEnt);
const SECT={};Object.entries(D.clients).forEach(([k,c])=>{(SECT[c.naf]=SECT[c.naf]||{naf:c.naf,act:c.act,codes:[]}).codes.push(k);});
const SECTS=Object.values(SECT).sort((a,b)=>b.codes.length-a.codes.length);
const med=a=>{const t=a.filter(x=>x!=null).sort((x,y)=>x-y);return t.length?t[Math.floor((t.length-1)/2)]:null;};
const touche=(i,sc)=>i.clients.filter(x=>sc.codes.includes(x.code)).length;
$('secteurs').innerHTML=SECTS.map(sc=>'<button class="role sect" data-s="'+sc.naf+'"><b>'+e(sc.act)+'</b><small>'+sc.codes.length+' client'+(sc.codes.length>1?'s':'')+' · code NAF '+sc.naf+'</small></button>').join('');
function montrer(id){['accueil','vue','ent','sect','matv'].forEach(x=>{const el=$(x);if(x==='accueil')el.style.display=(id==='accueil'?'':'none');else el.classList.toggle('on',x===id);});window.scrollTo(0,0);}
function ouvrirSecteur(naf){const sc=SECT[naf];$('titreSect').textContent=sc.act+' · '+sc.codes.length+' clients';
 const cl=sc.codes.map(k=>D.clients[k]);const aAppeler=sc.codes.filter(k=>{const o=D.opps.find(x=>x.code===k);return o&&o.cat==='favorable';}).length;
 $('kpiSect').innerHTML='<div><small>Clients</small><b>'+sc.codes.length+'</b></div><div><small>CA médian</small><b>'+keur(med(cl.map(c=>c.ca)))+'</b></div><div><small>Évolution médiane</small><b>'+ev(med(cl.map(c=>c.ev)))+'</b></div><div><small>Salaires médians</small><b>'+pc(med(cl.map(c=>c.ms)))+'</b><small>du CA</small></div><div><small>À appeler</small><b>'+aAppeler+'</b></div>';
 const its=D.items.map(i=>({i,n:touche(i,sc)})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n||b.i.imp-a.i.imp);
 $('nbS').textContent='('+its.length+')';
 $('actSect').innerHTML=its.map(x=>'<tr data-i="'+x.i.id+'"><td><b>'+e(x.i.titre)+'</b></td><td class="num">'+x.n+'/'+sc.codes.length+'</td><td>'+(x.i.date?dc(x.i.date):'—')+'</td><td class="cache-m"><small>'+e(x.i.action||'')+'</small></td></tr>').join('');
 $('cliSect').innerHTML=sc.codes.sort((a,b)=>sujetsDe(b).length-sujetsDe(a).length).map(k=>{const c=D.clients[k];return '<tr data-c="'+k+'"><td><b>'+k+'</b></td><td class="num">'+keur(c.ca)+'</td><td class="num">'+ev(c.ev)+'</td><td class="num">'+sujetsDe(k).length+'</td><td>'+statut(k)+'</td></tr>';}).join('');
 montrer('sect');}
function ouvrirMatrice(){const its=D.items.filter(i=>i.clients.length>0).sort((a,b)=>b.clients.length-a.clients.length);
 $('mx').innerHTML='<thead><tr><th>Actualité</th>'+SECTS.map(sc=>'<th>'+e(sc.act.replace('Restauration ','Rest. '))+'<small>'+sc.codes.length+' client'+(sc.codes.length>1?'s':'')+'</small></th>').join('')+'</tr></thead><tbody>'+
 its.map(i=>'<tr><th>'+e(i.titre.length>70?i.titre.slice(0,68)+'…':i.titre)+'</th>'+SECTS.map(sc=>{const n=touche(i,sc),r=n/sc.codes.length;if(!n)return '<td class="z">—</td>';const a=r>2/3?.85:r>=1/3?.45:.15;return '<td data-i="'+i.id+'" style="background:rgba(200,55,30,'+a+');color:'+(a>.5?'#fff':'inherit')+'" title="'+n+' client(s) sur '+sc.codes.length+'">'+n+'/'+sc.codes.length+'</td>';}).join('')+'</tr>').join('')+'</tbody>';
 montrer('matv');}
document.querySelectorAll('#actSect,#cliSect,#mx').forEach(t=>t.addEventListener('click',ev2=>{const c=ev2.target.closest('[data-i],[data-c]');if(!c)return;if(c.dataset.i)detailItem(c.dataset.i);else ficheClient(c.dataset.c);}));
$('listeEnt').addEventListener('click',ev2=>{const tr=ev2.target.closest('tr');if(tr)ficheClient(tr.dataset.c);});
const ETATS=[['','À faire'],['appele','Appelé'],['propose','Proposition envoyée'],['signe','Signée'],['refus','Sans suite']];
const cleSuivi='veille-suivi';let suivi=lire(cleSuivi)||{};
function etatTag(code){const x=suivi[code];if(!x||!x.e)return '';const lib=ETATS.find(t=>t[0]===x.e)[1];return '<span class="etat '+x.e+'">'+e(lib)+'</span>';}
const VERD={'mieux':['mieux','Mieux que le secteur'],'moins bien':['moins','Moins bien que le secteur'],'proche':['','Dans la moyenne'],'à vérifier':['verif','Donnée à vérifier']};
function comparaison(cl){if(!cl.bm)return '';
 return '<b>Comparé au secteur</b><div style="overflow-x:auto"><table class="tab tint cmp"><thead><tr><th>Poste (en % du CA)</th><th class="num">Client</th><th class="num">Secteur</th><th>Lecture</th></tr></thead><tbody>'+
 cl.bm.l.map(([lib,c,sct,v])=>{const k=VERD[v]||['',''];return '<tr><td>'+e(lib)+'</td><td class="num v">'+pc(c)+'</td><td class="num">'+pc(sct)+'</td><td class="'+k[0]+'">'+e(k[1])+'</td></tr>';}).join('')+
 '</tbody></table></div><small>Source : '+e(cl.bm.src)+' — '+e(cl.bm.ech)+(cl.bm.url?' — <a href="'+e(cl.bm.url)+'" target="_blank" rel="noopener">consulter</a>':'')+'</small>';}
function mail(p){return 'mailto:?subject='+encodeURIComponent('Proposition : '+p.m)+'&body='+encodeURIComponent('Bonjour,\\n\\n'+p.amorce+'\\n\\nPouvons-nous en parler lors d’un rendez-vous de 30 minutes dans les deux semaines ?\\n\\nBien cordialement,\\n');}
const eur=n=>Math.round(n).toLocaleString('fr-FR')+' €';
function ficheClient(code){const cl=D.clients[code];const o=D.opps.find(x=>x.code===code);const sj=sujetsDe(code);const et=(suivi[code]||{}).e||'';
  panneau('<small>'+e(cl.act)+' · '+e(cl.ccn)+' · comptes clos en '+e(cl.ex.slice(9,13))+'</small><h3>Client '+code+'</h3>'+
  '<div class="kpi"><div><small>Chiffre d’affaires</small><b>'+keur(cl.ca)+'</b><small>'+ev(cl.ev)+' sur un an</small></div><div><small>EBE</small><b>'+pc(cl.te)+'</b><small>du CA</small></div><div><small>Effectif estimé</small><b>'+cl.etp+' ETP</b></div></div>'+
  comparaison(cl)+
  '<p style="margin-top:22px"><b>Missions à lui proposer</b></p>'+
  (o?'<div class="actions" style="margin:0 0 6px"><label for="selSuivi">Suivi</label><select id="selSuivi" data-suivi="'+code+'">'+ETATS.map(t=>'<option value="'+t[0]+'"'+(t[0]===et?' selected':'')+'>'+e(t[1])+'</option>').join('')+'</select></div>'+
   o.pistes.map(p=>'<div class="piste"><b>'+(p.nature==='alerte'?'Vigilance : ':'')+e(p.m)+'</b> <small>· '+e(nomPole[p.pole])+'</small><br><small>'+e(p.signal)+'</small>'+(p.g>0?'<br><span class="gain">Écart avec la moyenne du secteur : '+eur(p.g)+' par an</span>':'')+
   (p.nature==='favorable'?'<blockquote>'+e(p.amorce)+'</blockquote><div class="actions"><a href="'+e(mail(p))+'">Préparer l’e-mail</a></div>':'')+'</div>').join('')
   :'<p class="aide">Pas de mission identifiée cette semaine.</p>')+
  '<p style="margin-top:22px"><b>Ce qui peut l’intéresser ('+sj.length+')</b></p><div style="overflow-x:auto"><table class="tab tint"><thead><tr><th>Sujet</th><th>Pourquoi lui</th><th>Échéance</th><th>Niveau</th></tr></thead><tbody>'+
  (sj.length?sj.map(x=>'<tr data-i="'+x.i.id+'"><td><b>'+e(x.i.sujet)+'</b></td><td>'+e(pourquoi(x.mo,cl))+'</td><td>'+(x.i.date?dc(x.i.date):'—')+'</td><td class="niv">'+(x.s>=60?'Fort':'Moyen')+'</td></tr>').join(''):'<tr><td colspan="4">Aucun sujet au-dessus du seuil cette semaine.</td></tr>')+'</tbody></table></div>',true);
  $('panneau').querySelectorAll('tr[data-i]').forEach(tr=>{tr.style.cursor='pointer';tr.onclick=()=>detailItem(tr.dataset.i);});}
function accueil(){
 const ech=D.items.filter(i=>i.date&&i.j>=-7&&i.j<=75&&i.clients.length).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,5);
 $('echeances').innerHTML=ech.map(i=>'<button class="ech" data-i="'+i.id+'"><b>'+dc(i.date)+'</b><span>'+e(i.titre.length>72?i.titre.slice(0,70)+'…':i.titre)+' <small>· '+i.clients.length+' client'+(i.clients.length>1?'s':'')+'</small></span></button>').join('')||'<div class="vide">Aucune échéance proche.</div>';
 const fav=D.opps.filter(o=>o.cat==='favorable');const n=k=>fav.filter(o=>((suivi[o.code]||{}).e||'')===k).length;
 $('suivi').innerHTML='<div class="cpt"><div><b>'+n('')+'</b><small>clients à appeler</small></div><div><b>'+n('appele')+'</b><small>appelés</small></div><div><b>'+n('propose')+'</b><small>propositions envoyées</small></div><div><b>'+n('signe')+'</b><small>missions signées</small></div><button class="lien" id="export">Exporter le suivi (CSV)</button></div>';}
function exporter(){const l=[['client','activite','mission_principale','pole','ecart_secteur_euros_an','suivi','date_suivi']];
 D.opps.filter(o=>o.cat==='favorable').forEach(o=>{const p=o.pistes.find(x=>x.nature==='favorable');const x=suivi[o.code]||{};l.push([o.code,D.clients[o.code].act,p.m,nomPole[p.pole],p.g||'',(ETATS.find(t=>t[0]===(x.e||''))||['',''])[1],x.d||'']);});
 const txt='﻿'+l.map(r=>r.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(';')).join('\\n');
 const nom='suivi_propositions_${semaine}.csv';
 if(DL){DL.save({filename:nom,data:txt}).catch(()=>{});return;}
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/csv'}));a.download=nom;document.body.appendChild(a);a.click();a.remove();}
let DL=null;if(window.claude&&window.claude.use)window.claude.use('downloads').then(d=>{DL=d;}).catch(()=>{});
accueil();

document.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;
  if(b.dataset.r)ouvrirRole(b.dataset.r);else if(b.dataset.i)detailItem(b.dataset.i);else if(b.dataset.c)ficheClient(b.dataset.c);
  else if(b.id==='fermer')fermer();else if(b.id==='changer'){$('vue').classList.remove('on');$('accueil').style.display='';}
  else if(b.dataset.s)ouvrirSecteur(b.dataset.s);else if(b.id==='ouvrirMat')ouvrirMatrice();else if(b.classList.contains('retour'))montrer('accueil');
  else if(b.id==='ouvrirEnt'){$('accueil').style.display='none';$('ent').classList.add('on');listeEnt();window.scrollTo(0,0);}else if(b.id==='changer2'){$('ent').classList.remove('on');$('accueil').style.display='';}
  else if(b.id==='methode')panneau($('tplMethode').innerHTML);else if(b.id==='export')exporter();});
document.addEventListener('change',ev=>{const c=ev.target;if(c.dataset.suivi){suivi[c.dataset.suivi]={e:c.value,d:new Date().toISOString().slice(0,10)};ecrire(cleSuivi,suivi);accueil();if($('ent').classList.contains('on'))listeEnt();return;}if(c.dataset.f){faites[c.dataset.f]=c.checked;ecrire(cleFait,faites);c.closest('.ligne').classList.toggle('faite',c.checked);}});
$('voile').addEventListener('click',fermer);document.addEventListener('keydown',ev=>{if(ev.key==='Escape')fermer();});
const r0=lire('veille-role');if(r0&&ROLES.some(r=>r.id===r0))ouvrirRole(r0);
}</script>
</body></html>`;
}

module.exports = { page };
