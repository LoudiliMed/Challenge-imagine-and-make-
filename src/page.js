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
  'tension-tresorerie': 'Plan de trésorerie à 13 semaines (tension prévue)',
};

// Thèmes pour la matrice clients × thèmes (regroupe les actualités par grand sujet)
const THEMES = [
  ['paie', 'Paie et charges', /smic|hcr|bulletin|pass-|ij-atmp|atmp|prime-transport|apprentissage|versement-mobilite|code-ape|cp-maladie|pourboires/],
  ['tr', 'Titres-restaurant', /titres-restaurant/],
  ['fiscal', 'Fiscalité', /plf2027-(?!indemnites|pacte)|acompte-is|cca-taux|facturation/],
  ['social', 'Droit social', /licenciement|inaptitude|livreurs|indemnites-rupture/],
  ['bail', 'Bail et fonds', /bail|cession-fonds/],
  ['transmission', 'Transmission', /pacte-papin/],
  ['marche', 'Marché et rentabilité', /conjoncture|defaillances|couts-hotrec|rapide-parts|observatoire|datagouv|origine-poissons/],
  ['urgence', 'Fraude et sinistres', /doeth|inondations/],
];
const THEME_POLE = { social_paie: 'paie', fiscal: 'fiscal', droit_social: 'social', juridique: 'bail', comptabilite: 'marche' };
function themeDe(it) {
  const t = THEMES.find(([, , re]) => re.test(it.id));
  if (t) return t[0];
  const pole = Object.entries(it.poles || {}).sort((a, b) => b[1] - a[1])[0];
  return (pole && THEME_POLE[pole[0]]) || 'marche';
}

// Une entreprise telle que l'application la lit (agrégats uniquement). Partagé avec l'ajout d'entreprise dans le navigateur.
function entreeClient(c) {
  return { ...(c.source ? { src: c.source } : {}), act: c.libelleNaf, naf: c.naf, ca: c.ca, ev: c.croissance, ebe: c.ebe, te: c.tauxEbe, ms: c.tauxMasse, mat: c.tauxMatiere,
    tr: c.partTitresRestaurant, loy: c.partLoyer, etp: c.etp, b2b: c.nbClientsB2B, liv: c.commissionsLivraison, anc: c.anciennete, ex: c.exercice, ccn: c.ccn,
    pv: c.prevision || null,
    q: c.qualite ? { v: c.qualite.verdict, ex: c.qualite.ex.map((e) => ({ fin: e.fin, l: e.lignes, n: e.ecritures, e: e.ecart, d: e.desequilibrees, sn: e.sansNumero || 0, nv: e.nonValidees, mv: e.moisVides, du: !!e.dateUnique, di: e.datesInvalides, ma: e.montantsAnormaux, cm: e.colonnesManquantes, v: e.verdict })) } : null,
    sim: { ca: c.ca, ach: Math.round((c.tauxMatiere || 0) * c.ca), mas: Math.round((c.tauxMasse || 0) * c.ca), ebe: c.ebe },
    bm: c.bench ? { src: c.bench.source, ech: c.bench.echantillon, url: c.bench.url, l: c.bench.lignes.map((l) => [l.lib, l.client, l.secteur, l.verdict]) } : null };
}

// Une entreprise à signaux, telle que l'application la lit
function entreeOpp(c) {
  return {
    code: c.code, prio: c.priorite, cat: c.categorie,
    pistes: c.opportunites.map((o) => ({ m: MISSION_COURTE[o.regle] || o.mission, pole: o.pole, nature: o.nature, signal: o.signal, amorce: o.amorce, item: o.item, p: o.pertinence, g: o.gain || 0 })),
  };
}
function page(ctx) {
  const { semaine, items, profils, m, poles, opps, dateRef, methodeHtml } = ctx;
  const clients = profils.filter((p) => p.exploitable);
  const polesDe = (it) => Object.entries(it.poles || {}).filter(([, w]) => w >= 0.5).map(([p]) => p);
  const jours = (it) => (it.dateApplication ? Math.round((new Date(it.dateApplication) - dateRef) / 864e5) : null);

  // Données envoyées à la page (aucun nom de tiers : codes dossiers et agrégats uniquement)
  const data = {
    poles: poles.map((p) => ({ id: p.id, nom: p.nom })),
    themes: THEMES.map(([id, nom]) => ({ id, nom })),
    items: items.map((it) => ({
      id: it.id, sujet: it.statut === 'conjoncture' ? it.titre : it.titre.split(' : ')[0], titre: it.titre, imp: it.importance, statut: it.statut,
      date: it.dateApplication, j: jours(it), action: it.action, poles: polesDe(it),
      angles: it.angles, source: it.source, th: themeDe(it),
      clients: clients.map((c) => ({ code: c.code, s: m[it.id][c.code].score, mo: m[it.id][c.code].motif || null })).filter((x) => x.s >= 40).sort((a, b) => b.s - a.s),
    })),
    clients: Object.fromEntries(clients.map((c) => [c.code, entreeClient(c)])),
    opps: opps.map(entreeOpp),
  };
  // Données de la note pour l'application React (app/) : même contenu que la page, sans HTML
  if (ctx.onData) ctx.onData({ semaine, semaineLib: dateFr(semaine), nbClients: clients.length, methodeHtml, ...data });

  const hairline = require('fs').readFileSync(require('path').join(__dirname, 'vendor/hairline-dish.min.js'), 'utf8');
  return (`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Prométhée, semaine du ${dateFr(semaine)}</title>
<meta name="description" content="Note de veille du cabinet : ce qui change pour les clients restaurants, qui appeler et quelle mission proposer.">
<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 120 120%22%3E%3Crect width=%22120%22 height=%22120%22 rx=%2226%22 fill=%22%23064e3b%22/%3E%3Cg transform=%22translate%2860 60%29%22%3E%3Cpath d=%22M-42,0 Q0,-34 42,0 Q0,34 -42,0 Z%22 fill=%22none%22 stroke=%22%23f97316%22 stroke-width=%225%22 stroke-linejoin=%22round%22/%3E%3Cpath transform=%22translate%280 1%29 scale%280.46%29%22 d=%22M0,-34 C14,-18 24,-6 24,10 C24,26 13,36 0,36 C-13,36 -24,26 -24,10 C-24,-2 -16,-10 -10,-18 C-8,-8 -4,-4 2,-2 C4,-14 2,-24 0,-34 Z%22 fill=%22%23f97316%22/%3E%3C/g%3E%3C/svg%3E">
<meta name="claude:search" content="Note de veille hebdomadaire d'un cabinet d'expertise comptable pour un portefeuille de restaurants. On choisit son rôle (associé ou pôle) et l'on obtient sa liste de tâches datées, ses clients à appeler avec la mission à proposer, et quelques informations ; le détail de chaque actualité s'ouvre dans un panneau. Format tableau de bord personnel, liste de tâches.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>
/* Hallmark · v2.0.0 · redesign: polish · audit + passe unslop · genre modern-minimal · thème : sur mesure (Prométhée, émeraude et mandarine) · signature : la sphère des 30 clients */
:root{color-scheme:light dark;--fond:light-dark(#f7faf8,#06140f);--carte:light-dark(#fff,#0c1f18);--encre:light-dark(#052e22,#e6f4ee);--doux:light-dark(#4b6358,#9fbfb1);--ligne:light-dark(#dbe7e1,#1f3a30);--acc:light-dark(#c2410c,#fb923c);--zebra:light-dark(#eef6f2,#10291f);--marine:#064e3b;--bleu:#6ee7b7;--jaune:#f97316;--jaune2:#ea580c;--c-2f7d4a:#2f7d4a;--c-065f46:#065f46;--c-4b6358:#4b6358;--c-d1fae5:#d1fae5;--c-0f2e23:#0f2e23;--c-bbf7d0:#bbf7d0;--c-143a2d:#143a2d;--c-10b981:#10b981;--c-a7f3d0:#a7f3d0;--c-c2410c:#c2410c;--c-047857:#047857;--f-ui:Inter,system-ui,sans-serif;--f-titre:"Inter Tight",Inter,sans-serif;--blanc:#fbfdfc;--encre-f:#052e22;--trait:light-dark(var(--ombre),rgba(230,244,238,.10));--trait-fort:light-dark(rgba(5,46,34,.22),rgba(230,244,238,.22));--orbe:light-dark(#e1f3ea,#0f2e23);--ombre:var(--ombre);--voile:rgba(5,20,15,.4);--ombre-panneau:rgba(5,20,15,.15);--chaud:#c2410c;--ambre:#b45309;--vert:#047857;--r:14px}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
html{overflow-x:clip}*{box-sizing:border-box;min-width:0}body{margin:0;background:var(--fond);color:var(--encre);font:16px/1.55 var(--f-ui);overflow-x:clip}
button{font:inherit;color:inherit;cursor:pointer}button:focus-visible,a:focus-visible{outline:3px solid var(--acc);outline-offset:2px}a{color:inherit}
.w{max-width:880px;margin:0 auto;padding:0 20px}small{color:var(--doux);font-size:14px}h1,h2,h3,.role b,.barre b{font-family:var(--f-titre)}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
</style></head><body>

<style>.agenda{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr);gap:16px;margin:0 0 8px}@media(max-width:700px){.agenda{grid-template-columns:1fr}}
.ech{display:grid;grid-template-columns:64px minmax(0,1fr);gap:8px;width:100%;text-align:left;background:none;border:0;border-bottom:1px solid var(--ligne);padding:8px 4px;min-height:44px}.ech:last-child{border-bottom:0}.ech:hover{background:var(--zebra)}.ech b{color:var(--acc);font-size:14px}.ech span{font-size:15px}
.cpt{padding:4px 0;display:grid;grid-template-columns:1fr 1fr;gap:8px}.cpt div b{display:block;font-size:22px}.cpt small{font-size:13px}.cpt button{grid-column:1/-1;margin-top:4px}
.cmp td.v{font-weight:700}.cmp .mieux{color:var(--c-2f7d4a)}.cmp .moins{color:var(--acc)}.cmp .verif{color:var(--doux);font-style:italic}
.piste{border-top:1px solid var(--ligne);padding:12px 0}.actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px}.actions select{font:inherit;font-size:15px;min-height:40px;padding:8px 8px;border:1px solid var(--ligne);border-radius:4px;background:var(--carte);color:var(--encre)}.actions a{display:inline-flex;align-items:center;min-height:40px;padding:8px 12px;border:1px solid var(--encre);border-radius:4px;text-decoration:none;font-weight:500}.gain{font-weight:700;color:var(--c-2f7d4a)}
.etat{font-size:12px;font-weight:700;padding:2px 8px;border-radius:3px;background:var(--zebra);white-space:nowrap}.etat.signe{background:var(--c-2f7d4a);color:var(--blanc)}.etat.propose{background:var(--encre);color:var(--carte)}</style>
<style>#accueil{padding:0 0 60px}.sur{margin:0 0 8px;opacity:.85;font-size:15px}
.nav{background:var(--carte);border-bottom:1px solid var(--ligne)}.nav .w{display:flex;align-items:center;justify-content:space-between;gap:16px;min-height:64px;max-width:1100px}
.marque{display:flex;align-items:center;gap:12px;font:700 20px var(--f-titre);color:var(--encre);background:none;border:0;padding:0;text-align:left;line-height:1.1}.marque svg{flex:none;border-radius:9px}.marque small{display:block;font:500 12px var(--f-ui);color:var(--doux);margin-top:2px}.marque i{display:grid;place-items:center;width:34px;height:34px;border-radius:8px;background:var(--marine);color:var(--jaune);font-style:normal;font-size:14px}
.liens{display:flex;gap:8px;flex-wrap:wrap}.liens button{background:none;border:0;padding:8px 12px;border-radius:999px;font-weight:500;color:var(--encre);min-height:40px}.liens button:hover{background:var(--zebra)}
.hero{background:linear-gradient(115deg,var(--encre-f) 0%,var(--c-065f46) 45%,var(--bleu) 100%);color:var(--blanc);padding:56px 0 64px}.hero .w{max-width:1100px}
h1{font-size:clamp(34px,5vw,56px);line-height:1.08;margin:0 0 16px;font-weight:600;letter-spacing:-.01em}.hero p.chapo{font-size:18px;max-width:640px;opacity:.92;margin:0 0 32px}
.cherche{display:flex;align-items:center;gap:8px;background:var(--blanc);border-radius:999px;padding:8px 8px 8px 24px;max-width:520px;flex:1 1 320px}.cherche input{flex:1;border:0;background:none;font:inherit;font-size:17px;color:var(--encre-f);min-height:44px;outline:none}.cherche input::placeholder{color:var(--c-4b6358)}
.cherche button{width:48px;height:48px;border-radius:50%;border:0;background:var(--jaune);display:grid;place-items:center;color:var(--encre-f);font-size:20px}
.cta{display:flex;flex-wrap:wrap;gap:16px;align-items:center}.btn{border:0;border-radius:999px;padding:16px 24px;font-weight:600;font-size:16px;min-height:52px}.btn.j{background:var(--jaune);color:var(--encre-f)}.btn.j:hover{background:var(--jaune2)}.btn.b{background:var(--blanc);color:var(--encre-f)}.btn.b:hover{background:var(--c-d1fae5)}
.corps{max-width:1100px;margin-top:-28px}.corps .agenda>div,.carte{background:var(--carte);border-radius:var(--r);box-shadow:0 6px 24px var(--ombre);padding:16px 20px}
.corps .agenda{position:relative}.corps .agenda .grp{margin:0 0 8px}.roles{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px}
.role{text-align:left;background:var(--carte);border:1px solid var(--ligne);border-radius:var(--r);padding:16px 20px;min-height:96px;transition:border-color .15s,box-shadow .15s;box-shadow:0 2px 10px var(--ombre)}
.role:hover{border-color:var(--marine);box-shadow:0 8px 24px var(--ombre)}.role b{display:block;font-size:20px}.role small{display:block;margin-top:4px}.role.assoc{background:var(--encre);color:var(--carte);border-color:var(--encre)}.role.assoc small{color:inherit;opacity:.75}</style>
<style>
.nav{background:var(--fond);border-bottom:1px solid var(--ligne)}.nav .w{max-width:1240px;min-height:78px}.liens{gap:24px}.liens button{font-size:17px;background:none}
.hero{background:none;color:var(--encre);padding:76px 0 0;text-align:center}.hero .sur{opacity:1;color:var(--doux);font-size:16px;margin-bottom:16px}
.hero h1{font:600 clamp(40px,6.4vw,92px)/1.02 var(--f-titre);letter-spacing:-.035em;margin:0 auto 24px;max-width:1040px;color:var(--encre)}
.hero p.chapo{margin:0 auto 32px;font-size:clamp(17px,1.6vw,21px);opacity:.85;max-width:720px}
.cta{justify-content:center}
.pill{display:inline-flex;align-items:center;gap:16px;border:0;border-radius:999px;background:var(--jaune);color:var(--encre-f);font:600 18px var(--f-ui);height:60px;padding:0 28px 0 0}
.pill i{width:60px;height:60px;flex:none;border-radius:50%;background:var(--marine);color:var(--blanc);display:grid;place-items:center;font-style:normal;transition:background-color .2s}.pill:hover{background:var(--jaune2)}
.pill.clair{background:var(--carte);color:var(--encre);box-shadow:inset 0 0 0 1px var(--ligne)}.pill.clair:hover{box-shadow:inset 0 0 0 1px var(--marine)}
.pill.petit{height:48px;font-size:16px;padding-right:24px;gap:12px}.pill.petit i{width:48px;height:48px}
.hero .cherche{margin:28px auto 0;background:var(--carte);box-shadow:inset 0 0 0 1px var(--ligne)}.hero .cherche input{color:var(--encre)}.hero .cherche input::placeholder{color:var(--doux)}
.orbe{display:block;margin:56px auto 0;border:0;background:none;padding:0;width:min(780px,100%);cursor:pointer;color:var(--encre)}.orbe svg{width:100%;height:auto;display:block}.orbe span{display:block;color:var(--doux);font-size:14px;margin-top:12px}
.orbe .disque{fill:light-dark(var(--c-d1fae5),var(--c-0f2e23))}.orbe:hover .disque{fill:light-dark(var(--c-bbf7d0),var(--c-143a2d))}
.corps{margin-top:48px}
@media(max-width:760px){.liens,.nav .pill{display:none}}
.pill i{background:light-dark(var(--marine),var(--c-10b981));color:var(--blanc)}
</style>
<style>
@keyframes entree{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
@keyframes pop{from{opacity:0;transform:scale(.2)}to{opacity:1;transform:scale(1)}}
#accueil,#vue.on,#ent.on,.vue2.on{animation:entree .45s cubic-bezier(.2,.7,.2,1) both}
.hero .sur,.hero h1,.hero .chapo,.hero .cta,.hero .cherche,.orbe{animation:entree .7s cubic-bezier(.2,.7,.2,1) both}
.hero h1{animation-delay:.06s}.hero .chapo{animation-delay:.14s}.hero .cta{animation-delay:.22s}.hero .cherche{animation-delay:.3s}.orbe{animation-delay:.38s}
.orbe circle{animation:fondu .4s ease-out both}@keyframes fondu{from{opacity:0}to{opacity:1}}
#mBody.anim{animation:entree .35s cubic-bezier(.2,.7,.2,1) both}
.role,.carte,.corps .agenda>div,.pill,.btn,.lien,.onglets button{transition:transform .2s,box-shadow .2s,background .2s,border-color .2s}
.pill:active,.btn:active{transform:scale(.97)}
#panneau{transition:transform .35s cubic-bezier(.2,.7,.2,1)}#voile{transition:opacity .3s}
.pill i{background:var(--marine);color:var(--blanc)}
</style>
<style>
.nav{background:var(--fond);border-bottom:1px solid var(--trait)}
.corps .agenda>div,.carte,.cartegraph,.role{box-shadow:none;border:1px solid var(--trait)}
.role.ent,.role.mat{background:var(--marine);border-color:var(--marine)}
.pill{box-shadow:none}.pill.clair{background:transparent;box-shadow:inset 0 0 0 1px var(--trait-fort)}
.orbe .disque{fill:var(--orbe)}.orbe .bord{fill:none;stroke:var(--trait-fort)}
h1,h2,h3{text-wrap:balance;overflow-wrap:break-word;min-width:0}
</style>
<section id="accueil">
<nav class="nav"><div class="w"><button class="marque" id="maison"><svg viewBox="0 0 120 120" width="38" height="38" aria-hidden="true"><rect width="120" height="120" rx="26" fill="#052e22"/><g transform="translate(60 60)"><path d="M-42,0 Q0,-34 42,0 Q0,34 -42,0 Z" fill="none" stroke="#f97316" stroke-width="5" stroke-linejoin="round"/><path transform="translate(0 1) scale(0.46)" d="M0,-34 C14,-18 24,-6 24,10 C24,26 13,36 0,36 C-13,36 -24,26 -24,10 C-24,-2 -16,-10 -10,-18 C-8,-8 -4,-4 2,-2 C4,-14 2,-24 0,-34 Z" fill="#f97316"/></g></svg><span>Prométhée<small>Voir avant, agir à temps</small></span></button>
<div class="liens"><button id="navMat">Matrices</button><button id="navEnt">Par entreprise</button><button id="navMeth">Méthode</button></div><button class="pill petit" data-r="associe"><i><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg></i>Clients à appeler</button></div></nav>
<header class="hero"><div class="w"><p class="sur">Semaine du ${dateFr(semaine)}, ${clients.length} dossiers</p>
<h1>Qui appeler cette semaine, et pourquoi</h1>
<p class="chapo">Prométhée lit l’actualité, repère les clients touchés et prépare la mission.</p>
<div class="cta"><button class="pill" data-r="associe"><i><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg></i>Clients à appeler</button><button class="pill clair" id="ouvrirMat2"><i><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg></i>Matrices</button></div>
<form class="cherche" id="fCherche" role="search"><input id="qCherche" type="search" placeholder="Un client, un secteur, un sujet…" aria-label="Rechercher un client, un secteur ou un sujet"><button aria-label="Rechercher"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></button></form>
<button class="orbe" id="orbeBtn" aria-label="Ouvrir la matrice : qui appeler en premier"><svg id="orbe" viewBox="0 0 640 330" role="img" aria-hidden="true"></svg><span>Vos ${clients.length} clients, placés selon leur rentabilité et l’actualité qui les touche</span></button></div></header>
<div class="w corps">
<div class="agenda"><div><h2 class="grp" style="margin-top:0">À ne pas manquer</h2><div id="echeances"></div></div>
<div><h2 class="grp" style="margin-top:0">Suivi des propositions</h2><div id="suivi"></div></div></div>
<h2 class="grp">Par secteur d’activité</h2><div class="roles" id="secteurs"></div>
<div class="roles" style="margin-top:12px"><button class="role mat" id="ouvrirMat"><b>Matrices</b><small>Qui appeler, qui est touché par quoi, où sont les missions</small></button><button class="role ent" id="ouvrirEnt"><b>Par entreprise</b><small>La fiche de chacun des ${clients.length} clients</small></button></div>
<h2 class="grp">Par pôle du cabinet</h2><div class="roles petits" id="roles"></div></div></section>

<style>#vue{display:none;padding:0 0 60px}#vue.on{display:block}.barre{position:sticky;top:0;z-index:5;background:var(--marine);color:var(--blanc);border-bottom:0}.barre .lien{background:var(--jaune);border-color:var(--jaune);color:var(--encre-f)}
.barre .w{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-top:12px;padding-bottom:12px}.barre b{font-size:18px}
.lien{background:var(--carte);border:1px solid var(--ligne);border-radius:999px;padding:8px 16px;min-height:44px;font-weight:500}.lien:hover{border-color:var(--marine)}
h2{font-size:24px;margin:32px 0 4px}h2 span{color:var(--doux);font-weight:400;font-size:17px}.aide{color:var(--doux);margin:0 0 12px}
.liste{background:var(--carte);border-radius:var(--r);overflow:hidden;box-shadow:0 2px 12px var(--ombre)}.ligne{display:grid;grid-template-columns:auto 76px minmax(0,1fr) auto;gap:16px;align-items:center;padding:16px 16px;border-bottom:1px solid var(--ligne)}
.ligne.faite{opacity:.45}.ligne.faite .txt b{text-decoration:line-through}
.coche{width:24px;height:24px;accent-color:var(--acc)}.date{font-weight:700;color:var(--acc);font-size:15px;line-height:1.2}.date small{display:block;font-weight:400}
.txt b{display:block;font-weight:500}.txt button{background:none;border:0;padding:0;color:var(--doux);font-size:14px;text-decoration:underline}
.nb{background:var(--zebra);border:0;border-radius:4px;padding:8px 12px;min-height:44px;white-space:nowrap;font-weight:500}
.cli{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:16px;width:100%;text-align:left;background:var(--carte);border:0;border-bottom:1px solid var(--ligne);padding:12px 16px;min-height:44px}.cli:hover{background:var(--zebra)}.cli .code{font-weight:700}
.cli .m{display:block;font-weight:500;margin-top:2px}.cli small{display:block}.cli>span>small:first-of-type{display:inline}.masque{display:none}.voirplus{display:block;width:100%;background:var(--carte);border:0;border-bottom:1px solid var(--ligne);padding:12px 16px;min-height:44px;text-align:left;color:var(--acc);font-weight:500}.tag{font-size:12px;font-weight:700;padding:4px 8px;border-radius:999px;background:var(--jaune);color:var(--encre-f);white-space:nowrap;align-self:start}.tag.al{background:var(--encre);color:var(--carte)}
.info{display:block;width:100%;text-align:left;background:var(--carte);border:0;border-bottom:1px solid var(--ligne);padding:12px 16px;min-height:44px}.info:hover{background:var(--zebra)}
.plus{margin-top:8px}.vide{padding:16px 16px;color:var(--doux);background:var(--carte)}
@media(max-width:560px){.ligne{grid-template-columns:auto minmax(0,1fr);}.ligne .date{grid-column:2}.ligne .txt{grid-column:1/-1}.ligne .nb{grid-column:1/-1;justify-self:start}}</style>
<section id="vue"><div class="barre"><div class="w"><b id="titreRole"></b><button class="lien" id="changer">Accueil</button></div></div>
<div class="w">
<h2>Vos tâches <span id="nbT"></span></h2><p class="aide">Cochez quand c'est fait. Le bouton de droite montre les clients concernés.</p><div class="liste" id="taches"></div>
<h2>Vos clients à appeler <span id="nbC"></span></h2><p class="aide">Cliquez sur un client pour lire l'argumentaire et sa fiche.</p><div class="liste" id="appels"></div>
<div id="blocVig"><h2>Dossiers à surveiller <span id="nbV"></span></h2><p class="aide">Comptes en difficulté : proposer un accompagnement avant toute démarche commerciale.</p><div class="liste" id="vig"></div></div>
<h2>À savoir <span id="nbI"></span></h2><p class="aide">Pour information, sans action immédiate.</p><div class="liste" id="infos"></div>
<p class="aide" style="margin-top:28px"><button class="lien" id="methode">Comment cette note est construite</button></p>
</div></section>

<style>#ent{display:none;padding:0 0 60px}#ent.on{display:block}.rech{font:inherit;font-size:16px;width:100%;padding:8px 12px;min-height:44px;border:1px solid var(--ligne);border-radius:4px;background:var(--carte);color:var(--encre);margin:8px 0 12px}
.tab{width:100%;border-collapse:collapse;background:var(--carte);border-top:3px solid var(--marine)}.tab th{text-align:left;font-size:13px;font-weight:500;color:var(--doux);padding:8px 12px;border-bottom:1px solid var(--ligne)}
.tab td{padding:12px 12px;border-bottom:1px solid var(--ligne);vertical-align:top}.tab tbody tr{cursor:pointer}.tab tbody tr:hover{background:var(--zebra)}.num{text-align:right;white-space:nowrap}
.st{font-size:12px;font-weight:700;padding:2px 8px;border-radius:3px;white-space:nowrap}.st.a{background:var(--jaune);color:var(--encre-f);border-radius:999px}.st.v{background:var(--encre);color:var(--carte)}.st.r{color:var(--doux);border:1px solid var(--ligne)}
.role.ent,.role.mat{background:var(--marine);border-color:var(--marine);color:var(--blanc)}.role.ent small,.role.mat small{color:var(--c-a7f3d0)}.role.ent:hover,.role.mat:hover{background:var(--c-065f46)}.grp{font-size:15px;font-weight:500;color:var(--doux);margin:24px 0 8px}.roles.petits .role{min-height:0;padding:12px 16px}.roles.petits .role b{font-size:16px}.roles.petits .role small{display:none}.sect b{font-size:19px}#panneau.large{width:min(760px,100%)}
.kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:0 0 16px}.kpi div{background:var(--zebra);padding:8px 8px}.kpi b{display:block;font-size:18px}.kpi small{font-size:12px}
.tint th{font-size:12px}.tint td{font-size:14px}.niv{font-size:12px;font-weight:700;color:var(--acc)}
@media(max-width:600px){.cache-m{display:none}}</style>
<section id="sect" class="vue2"><div class="barre"><div class="w"><b id="titreSect"></b><button class="lien retour">Accueil</button></div></div>
<div class="w"><div class="kpi" id="kpiSect" style="margin-top:24px"></div>
<h2>Ce qui touche ce secteur <span id="nbS"></span></h2><p class="aide">Classé par part des clients du secteur concernés. Cliquez sur une ligne pour le détail.</p>
<div style="overflow-x:auto"><table class="tab"><thead><tr><th>Actualité</th><th class="num">Clients touchés</th><th>Échéance</th><th class="cache-m">À faire</th></tr></thead><tbody id="actSect"></tbody></table></div>
<h2>Les clients du secteur</h2><p class="aide">Cliquez sur un client pour sa fiche.</p>
<div style="overflow-x:auto"><table class="tab"><thead><tr><th>Client</th><th class="num">CA</th><th class="num">Évol.</th><th class="num">Sujets</th><th>Statut</th></tr></thead><tbody id="cliSect"></tbody></table></div></div></section>

<style>.vue2{display:none;padding:0 0 60px}.vue2.on{display:block}.mx{border-collapse:collapse;background:var(--carte);font-size:14px}.mx th,.mx td{border:1px solid var(--ligne);padding:8px 8px}
.mx thead th{font-weight:500;text-align:center;vertical-align:bottom;min-width:96px}.mx thead small{display:block;font-size:12px}.mx tbody th{text-align:left;font-weight:500;min-width:260px;position:sticky;left:0;background:var(--carte)}
.mx td{text-align:center;cursor:pointer;font-weight:500}.mx td.z{color:var(--doux);cursor:default;font-weight:400}.leg{display:flex;gap:16px;flex-wrap:wrap;align-items:center;font-size:14px;color:var(--doux);margin:0 0 12px}.leg i{display:inline-block;width:18px;height:14px;vertical-align:-2px;margin-right:4px;border:1px solid var(--ligne)}</style>
<section id="matv" class="vue2"><div class="barre"><div class="w"><b>Matrice croisée des secteurs</b><button class="lien retour">Accueil</button></div></div>
<div class="w" style="max-width:1180px"><h2>Actualités × secteurs d’activité</h2><p class="aide">Chaque case indique combien de clients du secteur sont concernés (par exemple 8/12). Plus la case est foncée, plus le secteur est touché. Cliquez sur une case pour le détail.</p>
<p class="leg"><span><i style="background:var(--chaleur-3)"></i>plus de 2/3 des clients</span><span><i style="background:var(--chaleur-2)"></i>entre 1/3 et 2/3</span><span><i style="background:var(--chaleur-1)"></i>moins de 1/3</span><span>0 : non concerné</span></p>
<div style="overflow-x:auto"><table class="mx" id="mx"></table></div></div></section>

<style>.hl{max-width:360px;margin:0 auto;--hl-hi:var(--marine);--hl-mid:var(--doux);--hl-lo:var(--trait-fort);--hl-edge:var(--marine)}
.onglets{display:flex;gap:8px;flex-wrap:wrap;margin:24px 0 8px}.onglets button{border:1px solid var(--ligne);background:var(--carte);border-radius:999px;padding:8px 16px;min-height:44px;font-weight:500}.onglets button.on{background:var(--marine);border-color:var(--marine);color:var(--blanc)}
.q{font:600 26px var(--f-titre);margin:16px 0 4px}.cartegraph{background:var(--carte);border-radius:var(--r);box-shadow:0 6px 24px var(--ombre);padding:16px}
#quad svg{width:100%;height:auto;display:block}#quad circle{cursor:pointer;stroke:var(--encre-f);stroke-opacity:.35;stroke-width:1.2}#quad circle:hover{stroke:var(--encre-f);stroke-width:3}#quad text{font:13px var(--f-ui);fill:var(--doux)}#quad .zone{font:600 15px var(--f-titre);paint-order:stroke;stroke:var(--carte);stroke-width:5px;stroke-linejoin:round}
.top5{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}.top5 button{border:1px solid var(--ligne);background:var(--carte);border-radius:999px;padding:8px 16px;min-height:40px}.top5 button b{margin-right:8px}
.hm{border-collapse:separate;border-spacing:4px;font-size:14px}.hm th{font-weight:500;color:var(--doux);font-size:13px;padding:4px 8px}.hm thead th{vertical-align:bottom;text-align:center;min-width:76px}.hm tbody th{text-align:left;white-space:nowrap;position:sticky;left:0;background:var(--carte)}.hm tbody th b{color:var(--encre);margin-right:8px}
.hm td{width:76px;height:34px;border-radius:8px;text-align:center;cursor:pointer;font-weight:600}.hm td.z{background:var(--zebra);color:transparent;cursor:default}
.mm td{min-width:120px;height:56px;line-height:1.25}.mm td small{display:block;font-size:12px;font-weight:500;color:inherit;opacity:.85}.mm tbody th{white-space:normal;min-width:220px;max-width:280px;font-size:14px}</style>
<style>.bloc{margin-top:24px;border:1px solid var(--ligne);border-radius:var(--r);padding:16px 16px}.etiq{display:inline-block;font-size:12px;font-weight:600;padding:4px 8px;border-radius:999px;margin-bottom:8px}
.etiq.prev{background:var(--marine);color:var(--blanc)}.etiq.simu{background:var(--jaune);color:var(--encre-f)}.risque{font-weight:700}.risque.eleve,.risque.decouvert{color:var(--acc)}.risque.surveiller{color:var(--c-c2410c)}.risque.faible{color:var(--c-047857)}
.tg svg{width:100%;height:auto;display:block}.tg text{font:12px var(--f-ui);fill:var(--doux)}.curseurs{display:grid;grid-template-columns:1fr;gap:8px;margin:8px 0}.curseurs label{display:grid;grid-template-columns:minmax(0,1fr) 64px;gap:4px 8px;align-items:center;font-size:14px}.curseurs input{grid-column:1/-1;width:100%;accent-color:var(--encre-f)}.curseurs output{text-align:right;font-weight:700}
.presets{display:flex;flex-wrap:wrap;gap:8px}.presets button{border:1px solid var(--ligne);background:var(--carte);border-radius:999px;padding:8px 12px;font-size:13px;min-height:34px}.res{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-top:8px}.res div{background:var(--zebra);border-radius:10px;padding:8px 8px}.res b{display:block;font-size:18px}.res small{font-size:12px}.avert{font-size:13px;color:var(--doux);margin:8px 0 0}</style>
<section id="mats" class="vue2"><div class="barre"><div class="w" style="max-width:1100px"><b>Matrices</b><button class="lien retour">Accueil</button></div></div>
<div class="w" style="max-width:1100px"><div class="onglets" role="tablist"><button data-tab="quad" class="on">Qui appeler en premier ?</button><button data-tab="themes">Qui est touché par quoi ?</button><button data-tab="missions">Où sont les missions ?</button><button data-tab="treso">Trésorerie à 3 mois</button><button data-tab="secteurs">Actualités × secteurs</button></div>
<div id="mBody"></div></div></section>

<section id="ent"><div class="barre"><div class="w"><b>Par entreprise</b><button class="lien" id="changer2">Accueil</button></div></div>
<div class="w"><h2>Les ${clients.length} clients</h2><p class="aide">Cliquez sur une ligne pour voir le tableau de ce qui peut intéresser ce client.</p>
<input class="rech" id="rech" type="search" placeholder="Rechercher un code client ou une activité" aria-label="Rechercher">
<div class="scroll" style="overflow-x:auto"><table class="tab"><thead><tr><th>Client</th><th class="cache-m">Activité</th><th class="num">CA</th><th class="num cache-m">Évol.</th><th class="num">Sujets</th><th>Statut</th><th>Suivi</th></tr></thead><tbody id="listeEnt"></tbody></table></div></div></section>

<style>#voile{position:fixed;inset:0;background:var(--voile);display:none;z-index:10}#voile.on{display:block}
#panneau{position:fixed;top:0;right:0;bottom:0;width:min(560px,100%);background:var(--carte);z-index:11;transform:translateX(100%);transition:transform .2s;overflow-y:auto;padding:20px 24px 40px;box-shadow:-8px 0 30px var(--ombre-panneau)}
#panneau.on{transform:none}#panneau h3{font-size:22px;line-height:1.15;margin:8px 0 16px}.fermer{float:right}
.ang{border-collapse:collapse;width:100%;margin:8px 0 16px}.ang th{text-align:left;font-weight:500;color:var(--doux);font-size:14px;padding:8px 8px 8px 0;width:130px;vertical-align:top}.ang td{padding:8px 0;border-bottom:1px solid var(--ligne)}
.faire{background:var(--zebra);padding:8px 12px;margin:0 0 16px}.chips{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 16px}.chip{text-align:left;border:1px solid var(--ligne);background:var(--carte);border-radius:4px;padding:8px 8px;min-height:36px}
.chip i{font-style:normal;font-size:12px;color:var(--acc);margin-left:8px}blockquote{margin:8px 0 16px;padding:12px 16px;background:var(--zebra);border:1px solid var(--trait);border-radius:12px}
.methode h3,.methode h4{font-size:17px;margin:16px 0 8px}.methode ul,.methode ol{padding-left:20px}</style>
<div id="voile"></div><aside id="panneau" aria-live="polite"></aside>

<script type="application/json" id="data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
<template id="tplMethode"><div class="methode"><div id="hlDish" class="hl" aria-label="Une antenne qui suit le pointeur, comme la veille suit l’actualité"></div><p class="aide" style="margin-top:4px">Comme cette antenne, Prométhée reste tournée vers l’actualité. Bougez la souris dessus.</p>${methodeHtml}</div></template>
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
  '<small>Source : '+e(s.nom)+(s.reference?', '+e(s.reference):'')+(s.url?', <a href="'+e(s.url)+'" target="_blank" rel="noopener">consulter</a>':'')+'</small>');}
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
function montrer(id){['accueil','vue','ent','sect','matv','mats'].forEach(x=>{const el=$(x);if(x==='accueil')el.style.display=(id==='accueil'?'':'none');else el.classList.toggle('on',x===id);});window.scrollTo(0,0);}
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
 its.map(i=>'<tr><th>'+e(i.titre.length>70?i.titre.slice(0,68)+'…':i.titre)+'</th>'+SECTS.map(sc=>{const n=touche(i,sc),r=n/sc.codes.length;if(!n)return '<td class="z">—</td>';const a=r>2/3?.85:r>=1/3?.45:.15;return '<td data-i="'+i.id+'" style="background:color-mix(in srgb, var(--marine) '+Math.round(a*100)+'%, transparent);color:'+(a>.5?'#fff':'inherit')+'" title="'+n+' client(s) sur '+sc.codes.length+'">'+n+'/'+sc.codes.length+'</td>';}).join('')+'</tr>').join('')+'</tbody>';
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
 '</tbody></table></div><small>Source : '+e(cl.bm.src)+', '+e(cl.bm.ech)+(cl.bm.url?', <a href="'+e(cl.bm.url)+'" target="_blank" rel="noopener">consulter</a>':'')+'</small>';}
function mail(p){return 'mailto:?subject='+encodeURIComponent('Proposition : '+p.m)+'&body='+encodeURIComponent('Bonjour,\\n\\n'+p.amorce+'\\n\\nPouvons-nous en parler lors d’un rendez-vous de 30 minutes dans les deux semaines ?\\n\\nBien cordialement,\\n');}
const eur=n=>Math.round(n).toLocaleString('fr-FR')+' €';
let ficheCode=null;
function ficheClient(code){ficheCode=code;const cl=D.clients[code];const o=D.opps.find(x=>x.code===code);const sj=sujetsDe(code);const et=(suivi[code]||{}).e||'';
  panneau('<small>'+e(cl.act)+' · '+e(cl.ccn)+' · comptes clos en '+e(cl.ex.slice(9,13))+'</small><h3>Client '+code+'</h3>'+
  '<div class="kpi"><div><small>Chiffre d’affaires</small><b>'+keur(cl.ca)+'</b><small>'+ev(cl.ev)+' sur un an</small></div><div><small>EBE</small><b>'+pc(cl.te)+'</b><small>du CA</small></div><div><small>Effectif estimé</small><b>'+cl.etp+' ETP</b></div></div>'+
  comparaison(cl)+blocTreso(code)+
  '<p style="margin-top:22px"><b>Missions à lui proposer</b></p>'+
  (o?'<div class="actions" style="margin:0 0 6px"><label for="selSuivi">Suivi</label><select id="selSuivi" data-suivi="'+code+'">'+ETATS.map(t=>'<option value="'+t[0]+'"'+(t[0]===et?' selected':'')+'>'+e(t[1])+'</option>').join('')+'</select></div>'+
   o.pistes.map(p=>'<div class="piste"><b>'+(p.nature==='alerte'?'Vigilance : ':'')+e(p.m)+'</b> <small>· '+e(nomPole[p.pole])+'</small><br><small>'+e(p.signal)+'</small>'+(p.g>0?'<br><span class="gain">Écart avec la moyenne du secteur : '+eur(p.g)+' par an</span>':'')+
   (p.nature==='favorable'?'<blockquote>'+e(p.amorce)+'</blockquote><div class="actions"><a href="'+e(mail(p))+'">Préparer l’e-mail</a></div>':'')+'</div>').join('')
   :'<p class="aide">Pas de mission identifiée cette semaine.</p>')+
  '<p style="margin-top:22px"><b>Ce qui peut l’intéresser ('+sj.length+')</b></p><div style="overflow-x:auto"><table class="tab tint"><thead><tr><th>Sujet</th><th>Pourquoi lui</th><th>Échéance</th><th>Niveau</th></tr></thead><tbody>'+
  (sj.length?sj.map(x=>'<tr data-i="'+x.i.id+'"><td><b>'+e(x.i.sujet)+'</b></td><td>'+e(pourquoi(x.mo,cl))+'</td><td>'+(x.i.date?dc(x.i.date):'—')+'</td><td class="niv">'+(x.s>=60?'Fort':'Moyen')+'</td></tr>').join(''):'<tr><td colspan="4">Aucun sujet au-dessus du seuil cette semaine.</td></tr>')+'</tbody></table></div>',true);
  $('panneau').querySelectorAll('tr[data-i]').forEach(tr=>{tr.style.cursor='pointer';tr.onclick=()=>detailItem(tr.dataset.i);});if(cl.pv||cl.sim)simuler(code);}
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


// ---------- Matrices
const ebeRef=cl=>{const l=cl.bm&&cl.bm.l.find(x=>x[0]==='EBE');return l?l[2]:0.084;};
let ongletMat='quad';
function ouvrirMats(t){ongletMat=t||ongletMat;document.querySelectorAll('.onglets button').forEach(b=>b.classList.toggle('on',b.dataset.tab===ongletMat));
 ({quad:matQuad,themes:matThemes,missions:matMissions,treso:matTreso,secteurs:matSecteurs})[ongletMat]();const mb=$('mBody');mb.classList.remove('anim');void mb.offsetWidth;mb.classList.add('anim');montrer('mats');}
function matQuad(){const pts=Object.entries(D.clients).map(([k,c])=>({k,c,x:Math.max(-20,Math.min(20,((c.te||0)-ebeRef(c))*100)),y:sujetsDe(k).length}));
 const ys=pts.map(p=>p.y).sort((a,b)=>a-b),ym=ys[Math.floor(ys.length/2)],ymax=Math.max(...ys)+1,cmax=Math.max(...pts.map(p=>p.c.ca||0));
 const W=760,H=460,L=56,R=20,T=20,B=48,X=x=>L+(x+20)/40*(W-L-R),Y=y=>T+(1-y/ymax)*(H-T-B),xm=X(0),yc=Y(ym);
 const zone=p=>p.x>=0?(p.y>=ym?'prio':'sain'):(p.y>=ym?'acc':'surv');
 const COUL={prio:'#f97316',acc:'#b45309',surv:'#9ca3af',sain:'#6ee7b7'};
 const LIB={prio:'À appeler en priorité',acc:'À accompagner',surv:'À surveiller',sain:'Sains : entretien annuel'};
 let g='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Clients selon la rentabilité et le nombre de sujets">'+
 '<rect x="'+xm+'" y="'+T+'" width="'+(W-R-xm)+'" height="'+(yc-T)+'" fill="#f97316" opacity=".14"/><rect x="'+L+'" y="'+T+'" width="'+(xm-L)+'" height="'+(yc-T)+'" fill="#b45309" opacity=".08"/>'+
 '<line x1="'+xm+'" x2="'+xm+'" y1="'+T+'" y2="'+(H-B)+'" stroke="currentColor" opacity=".25"/><line x1="'+L+'" x2="'+(W-R)+'" y1="'+yc+'" y2="'+yc+'" stroke="currentColor" opacity=".25"/>'+
 '<text class="zone" x="'+(W-R-8)+'" y="'+(T+22)+'" text-anchor="end" style="fill:var(--chaud)">'+LIB.prio+'</text><text class="zone" x="'+(L+8)+'" y="'+(T+22)+'" style="fill:var(--ambre)">'+LIB.acc+'</text>'+
 '<text class="zone" x="'+(L+8)+'" y="'+(H-B-10)+'">'+LIB.surv+'</text><text class="zone" x="'+(W-R-8)+'" y="'+(H-B-10)+'" text-anchor="end" style="fill:var(--vert)">'+LIB.sain+'</text>'+
 '<text x="'+((L+W-R)/2)+'" y="'+(H-12)+'" text-anchor="middle">Rentabilité (EBE) par rapport au secteur, en points de CA  →</text>'+
 '<text x="'+L+'" y="'+(H-B+18)+'">−20</text><text x="'+xm+'" y="'+(H-B+18)+'" text-anchor="middle">moyenne</text><text x="'+(W-R)+'" y="'+(H-B+18)+'" text-anchor="end">+20</text>'+
 '<text transform="translate(16 '+((T+H-B)/2)+') rotate(-90)" text-anchor="middle">Nombre de sujets qui le concernent  →</text>';
 pts.sort((a,b)=>(b.c.ca||0)-(a.c.ca||0)).forEach(p=>{const z=zone(p);g+='<circle data-c="'+p.k+'" cx="'+X(p.x).toFixed(1)+'" cy="'+(Y(p.y)+((parseInt(p.k.slice(-2),10)%7)-3)).toFixed(1)+'" r="'+(6+Math.sqrt((p.c.ca||0)/cmax)*12).toFixed(1)+'" fill="'+COUL[z]+'" fill-opacity=".9"><title>Client '+p.k+' · '+e(p.c.act)+' · '+LIB[z]+'</title></circle>';});
 g+='</svg>';
 const top=pts.filter(p=>zone(p)==='prio').sort((a,b)=>b.y-a.y||b.x-a.x).slice(0,6);
 $('mBody').innerHTML='<p class="q">Qui appeler en premier ?</p><p class="aide">Chaque point est un client ; sa taille dépend de son chiffre d’affaires. En haut à droite : rentable et très concerné par l’actualité, donc prêt à investir dans une mission. Cliquez sur un point.</p>'+
 '<div class="cartegraph" id="quad">'+g+'</div>'+(top.length?'<p style="margin:18px 0 0"><b>Les premiers à appeler</b></p><div class="top5">'+top.map(p=>'<button data-c="'+p.k+'"><b>'+p.k+'</b>'+e(p.c.act)+'</button>').join('')+'</div>':'');}
function chaleur(v){const a=Math.min(1,Math.max(0,v/100)),m=(x,y)=>Math.round(x+(y-x)*a),sombre=matchMedia('(prefers-color-scheme: dark)').matches&&document.documentElement.dataset.theme!=='light';return sombre?'background:rgb('+m(20,110)+','+m(60,231)+','+m(48,183)+');color:'+(a>0.5?'#052e22':'#e6f3fc'):'background:rgb('+m(209,6)+','+m(250,95)+','+m(229,70)+');color:'+(a>0.5?'#fff':'#052e22');}
function matThemes(){const T=D.themes.filter(t=>D.items.some(i=>i.th===t.id&&i.clients.length));
 const rows=Object.entries(D.clients).map(([k,c])=>{const sj=sujetsDe(k);return {k,c,cells:T.map(t=>{const x=sj.filter(s=>s.i.th===t.id);return {n:x.length,max:x.length?Math.max(...x.map(s=>s.s)):0};}),tot:sj.length};}).sort((a,b)=>b.tot-a.tot);
 $('mBody').innerHTML='<p class="q">Qui est touché par quoi ?</p><p class="aide">Le chiffre indique le nombre de sujets du thème qui concernent le client. Plus la case est foncée, plus l’enjeu est fort. Cliquez pour ouvrir la fiche.</p>'+
 '<div class="cartegraph" style="overflow-x:auto"><table class="hm"><thead><tr><th></th>'+T.map(t=>'<th>'+e(t.nom)+'</th>').join('')+'</tr></thead><tbody>'+
 rows.map(r=>'<tr><th><b>'+r.k+'</b>'+e(r.c.act.replace('Restauration ','Rest. '))+'</th>'+r.cells.map(c=>c.n?'<td data-c="'+r.k+'" style="'+chaleur((c.max-40)/60*100)+'">'+c.n+'</td>':'<td class="z">0</td>').join('')+'</tr>').join('')+'</tbody></table></div>';}
function matMissions(){const M={};
 D.opps.filter(o=>o.cat==='favorable').forEach(o=>o.pistes.filter(p=>p.nature==='favorable').forEach(p=>{const naf=D.clients[o.code].naf;(M[p.m]=M[p.m]||{});(M[p.m][naf]=M[p.m][naf]||{codes:[],g:0});M[p.m][naf].codes.push(o.code);M[p.m][naf].g+=p.g||0;}));
 const rows=Object.entries(M).map(([m,c])=>({m,c,n:Object.values(c).reduce((s,x)=>s+x.codes.length,0)})).sort((a,b)=>b.n-a.n);const S=SECTS.filter(sc=>rows.some(r=>r.c[sc.naf]));const nmax=Math.max(1,...rows.flatMap(r=>Object.values(r.c).map(x=>x.codes.length)));
 window.MISS=M;
 $('mBody').innerHTML='<p class="q">Où sont les missions ?</p><p class="aide">Nombre de clients à qui proposer chaque mission, par secteur. Quand c’est chiffré, l’écart avec la moyenne du secteur est indiqué en euros par an. Cliquez pour voir les clients.</p>'+
 '<div class="cartegraph" style="overflow-x:auto"><table class="hm mm"><thead><tr><th></th>'+S.map(sc=>'<th>'+e(sc.act.replace('Restauration ','Rest. '))+'</th>').join('')+'<th>Total</th></tr></thead><tbody>'+
 rows.map((r,i)=>'<tr><th>'+e(r.m)+'</th>'+S.map(sc=>{const x=r.c[sc.naf];return x?'<td data-mi="'+i+'" data-naf="'+sc.naf+'" style="'+chaleur(x.codes.length/nmax*100)+'">'+x.codes.length+' client'+(x.codes.length>1?'s':'')+(x.g>0?'<small>'+keur(x.g)+' / an</small>':'')+'</td>':'<td class="z">0</td>';}).join('')+'<td style="background:var(--zebra);font-weight:700">'+r.n+'</td></tr>').join('')+'</tbody></table></div>';
 window.MISSR=rows;}
function matSecteurs(){ouvrirMatrice();$('mBody').innerHTML='<p class="q">Quelles actualités touchent quels secteurs ?</p><p class="aide">Chaque case indique combien de clients du secteur sont concernés. Cliquez pour le détail.</p><div class="cartegraph" style="overflow-x:auto"><table class="mx">'+$('mx').innerHTML+'</table></div>';montrer('mats');}
$('mBody').addEventListener('click',ev2=>{const c=ev2.target.closest('[data-c],[data-i],[data-mi]');if(!c)return;
 if(c.dataset.mi!=null){const r=window.MISSR[+c.dataset.mi],x=r.c[c.dataset.naf];panneau('<small>'+e(SECT[c.dataset.naf].act)+'</small><h3>'+e(r.m)+'</h3>'+(x.g>0?'<p class="gain">Écart avec la moyenne du secteur : '+eur(x.g)+' par an au total</p>':'')+'<b>Clients ('+x.codes.length+')</b><div class="chips">'+x.codes.map(k=>'<button class="chip" data-c="'+k+'">'+k+'</button>').join('')+'</div>');return;}
 if(c.dataset.c&&c.tagName!=='BUTTON')ficheClient(c.dataset.c);else if(c.dataset.i)detailItem(c.dataset.i);});


// ---------- Prévision de trésorerie (données) et simulation (hypothèses)
const RISQ={eleve:'Tension prévue',surveiller:'À surveiller',faible:'Pas de tension prévue',decouvert:'Déjà négative : à vérifier'};
const nm=m=>new Date(m.slice(0,4)+'-'+m.slice(4,6)+'-15').toLocaleDateString('fr-FR',{month:'short'});
function tresoSVG(pv,delta){const W=640,Hh=220,L=56,R=12,T=14,B=30;const h=pv.histo,pr=pv.prev.map(p=>({...p,central:p.central+delta*(pv.prev.indexOf(p)+1)/12,bas:p.bas+delta*(pv.prev.indexOf(p)+1)/12,haut:p.haut+delta*(pv.prev.indexOf(p)+1)/12}));
 const vals=h.map(p=>p.solde).concat(pr.flatMap(p=>[p.bas,p.haut]),[0,pv.seuil]);const mn=Math.min(...vals),mx=Math.max(...vals),n=h.length+pr.length;
 const X=i=>L+i/(n-1)*(W-L-R),Y=v=>T+(1-(v-mn)/((mx-mn)||1))*(Hh-T-B);
 let g='<svg viewBox="0 0 '+W+' '+Hh+'" role="img" aria-label="Trésorerie des 12 derniers mois et prévision à 3 mois">';
 g+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(0)+'" y2="'+Y(0)+'" stroke="currentColor" opacity=".35"/><text x="'+(L-6)+'" y="'+(Y(0)+4)+'" text-anchor="end">0</text>';
 g+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+Y(pv.seuil)+'" y2="'+Y(pv.seuil)+'" stroke="#b45309" stroke-dasharray="4 4" opacity=".7"/><text x="'+(W-R)+'" y="'+(Y(pv.seuil)-5)+'" text-anchor="end" style="fill:var(--ambre)">seuil de sécurité</text>';
 const i0=h.length-1;const band=[[X(i0),Y(h[i0].solde)]].concat(pr.map((p,k)=>[X(i0+k+1),Y(p.haut)])).concat(pr.slice().reverse().map((p,k)=>[X(i0+pr.length-k),Y(p.bas)])).concat([[X(i0),Y(h[i0].solde)]]);
 g+='<polygon points="'+band.map(q=>q.map(v=>v.toFixed(1)).join(',')).join(' ')+'" fill="#6ee7b7" opacity=".35"/>';
 g+='<polyline fill="none" stroke="#052e22" stroke-width="2.5" points="'+h.map((p,i)=>X(i).toFixed(1)+','+Y(p.solde).toFixed(1)).join(' ')+'"/>';
 g+='<polyline fill="none" stroke="#052e22" stroke-width="2.5" stroke-dasharray="6 5" points="'+[[i0,h[i0].solde]].concat(pr.map((p,k)=>[i0+k+1,p.central])).map(q=>X(q[0]).toFixed(1)+','+Y(q[1]).toFixed(1)).join(' ')+'"/>';
 pr.forEach((p,k)=>{g+='<circle cx="'+X(i0+k+1).toFixed(1)+'" cy="'+Y(p.central).toFixed(1)+'" r="4" fill="#f97316" stroke="#052e22"/>';});
 h.concat(pr).forEach((p,i)=>{if(i%3===0||i>=i0)g+='<text x="'+X(i).toFixed(1)+'" y="'+(Hh-8)+'" text-anchor="middle">'+nm(p.m)+'</text>';});
 g+='<text x="'+(L-6)+'" y="'+(T+8)+'" text-anchor="end">'+keur(mx)+'</text><text x="'+(L-6)+'" y="'+(Hh-B)+'" text-anchor="end">'+keur(mn)+'</text></svg>';return g;}
function blocTreso(code){const cl=D.clients[code],pv=cl.pv;if(!pv)return '<div class="bloc"><span class="etiq prev">Prévision</span><p class="aide">Historique insuffisant (moins de 12 mois) pour prévoir la trésorerie.</p></div>';
 const fin=pv.prev[pv.prev.length-1];
 return '<div class="bloc"><span class="etiq prev">Prévision, d’après les données</span><p style="margin:2px 0 6px"><b>Trésorerie à 3 mois</b> · <span class="risque '+pv.risque+'">'+RISQ[pv.risque]+'</span></p>'+
 '<div class="tg" id="tg">'+tresoSVG(pv,0)+'</div>'+
 '<p class="avert">Dernier mois connu : '+e(pv.dernierMoisLib)+' ('+eur(pv.soldeActuel)+'). Prévu fin '+nm(fin.m)+' : '+eur(fin.central)+', fourchette à 80 % de '+eur(fin.bas)+' à '+eur(fin.haut)+'. '+
 'Méthode : mêmes mois de l’année précédente, ajustés de l’évolution du CA ('+ev(pv.evolCA)+'). Erreur moyenne passée à 3 mois : '+(pv.erreurMoyenne3m!=null?eur(pv.erreurMoyenne3m)+' (fiabilité '+pv.fiabilite+', '+pv.nbTests+' tests)':'non mesurable')+'. Aide à la décision, à valider avec les relevés et les échéances connues.</p></div>'+
 '<div class="bloc"><span class="etiq simu">Simulation, d’après vos hypothèses</span><p style="margin:2px 0 6px"><b>Et si… ?</b> Choisissez un scénario : l’effet est calculé sur les comptes du dernier exercice.</p>'+
 '<div class="presets"><button data-sc="2,0,0,0">SMIC et grille HCR (+2 % salaires)</button><button data-sc="0,5,0,0">Matières +5 %</button><button data-sc="0,0,-5,0">Fréquentation −5 %</button><button data-sc="0,0,0,2">Prix de vente +2 %</button><button data-sc="0,0,0,0">Remettre à zéro</button></div>'+
 '<div class="curseurs"><label>Salaires et charges<output id="o0">0 %</output><input type="range" min="-5" max="10" step="0.5" value="0" data-k="0"></label><label>Prix des matières<output id="o1">0 %</output><input type="range" min="-10" max="20" step="0.5" value="0" data-k="1"></label>'+
 '<label>Fréquentation (CA en volume)<output id="o2">0 %</output><input type="range" min="-20" max="20" step="0.5" value="0" data-k="2"></label><label>Prix de vente<output id="o3">0 %</output><input type="range" min="-5" max="10" step="0.5" value="0" data-k="3"></label></div>'+
 '<div class="res" id="simRes"></div><p class="avert">Simulation : elle ne prévoit pas ce qui va arriver, elle chiffre l’effet des hypothèses choisies (les achats suivent le volume, les autres charges sont supposées fixes). À discuter avec le client.</p></div>';}
function simuler(code){const cl=D.clients[code],b=cl.sim,v=[...document.querySelectorAll('.curseurs input')].map(i=>+i.value/100);
 v.forEach((x,k)=>{$('o'+k).textContent=(x>0?'+':'')+(x*100).toLocaleString('fr-FR')+' %';});
 const d=-b.mas*v[0]-b.ach*(1+v[2])*v[1]+(b.ca-b.ach)*v[2]+b.ca*(1+v[2])*v[3];const ebe=b.ebe+d,ca=b.ca*(1+v[2])*(1+v[3]);
 $('simRes').innerHTML='<div><small>Effet sur l’EBE annuel</small><b style="color:'+(d<0?'var(--acc)':'var(--vert)')+'">'+(d>=0?'+':'')+eur(d)+'</b></div><div><small>EBE simulé</small><b>'+eur(ebe)+'</b><small>'+pc(ca?ebe/ca:0)+' du CA</small></div>'+
 (cl.pv?'<div><small>Effet sur la trésorerie en 3 mois</small><b>'+(d>=0?'+':'')+eur(d/4)+'</b><small>fin '+nm(cl.pv.prev[2].m)+' : '+eur(cl.pv.prev[2].central+d/4)+'</small></div>':'');
 if(cl.pv)$('tg').innerHTML=tresoSVG(cl.pv,d);}
function matTreso(){const L2=Object.entries(D.clients).filter(([,c])=>c.pv).map(([k,c])=>({k,c,pv:c.pv})).sort((a,b)=>({decouvert:0,eleve:1,surveiller:2,faible:3}[a.pv.risque]-{decouvert:0,eleve:1,surveiller:2,faible:3}[b.pv.risque])||a.pv.minCentral-b.pv.minCentral);
 $('mBody').innerHTML='<p class="q">Qui risque une tension de trésorerie ?</p><p class="aide"><span class="etiq prev">Prévision</span> Solde prévu sur 3 mois après le dernier mois comptabilisé, d’après l’historique des FEC. Aide à la décision, à confirmer avec le client. Cliquez sur un client pour le graphique et la simulation.</p>'+
 '<div class="cartegraph" style="overflow-x:auto"><table class="tab"><thead><tr><th>Client</th><th>Dernier mois</th><th class="num">Solde</th><th class="num">Plus bas prévu</th><th class="num">Seuil</th><th>Lecture</th><th>Fiabilité</th></tr></thead><tbody>'+
 L2.map(x=>'<tr data-c="'+x.k+'"><td><b>'+x.k+'</b> <small>'+e(x.c.act.replace('Restauration ','Rest. '))+'</small></td><td>'+e(x.pv.dernierMoisLib)+'</td><td class="num">'+keur(x.pv.soldeActuel)+'</td><td class="num">'+keur(x.pv.minCentral)+'</td><td class="num">'+keur(x.pv.seuil)+'</td><td class="risque '+x.pv.risque+'">'+RISQ[x.pv.risque]+'</td><td>'+e(x.pv.fiabilite)+'</td></tr>').join('')+'</tbody></table></div>';}
document.addEventListener('input',ev2=>{if(ev2.target.closest('.curseurs'))simuler(ficheCode);});
document.addEventListener('click',ev2=>{const b=ev2.target.closest('[data-sc]');if(!b)return;const v=b.dataset.sc.split(',');document.querySelectorAll('.curseurs input').forEach((i,k)=>{i.value=v[k];});simuler(ficheCode);});
let antenne=null;function ouvrirMethode(){panneau($('tplMethode').innerHTML);if(antenne){antenne.destroy();antenne=null;}const el=$('hlDish');if(el&&window.HairlineDish)antenne=window.HairlineDish(el,{play:true,intensity:0.6,label:'Une antenne qui suit le pointeur'});}
function orbe(){const pts=Object.entries(D.clients).map(([k,c])=>({k,c,x:Math.max(-20,Math.min(20,((c.te||0)-ebeRef(c))*100)),y:sujetsDe(k).length}));
 const ys=pts.map(p=>p.y).sort((a,b)=>a-b),ym=ys[Math.floor(ys.length/2)],ymax=Math.max(...ys)+1,cmax=Math.max(...pts.map(p=>p.c.ca||0));
 const COUL=p=>p.x>=0?(p.y>=ym?'#f97316':'#10b981'):(p.y>=ym?'#b45309':'#9ca3af');
 let g='<path class="disque" d="M10,320 A310,310 0 0 1 630,320 Z"/><path class="bord" d="M10,320 A310,310 0 0 1 630,320"/><line x1="320" y1="40" x2="320" y2="320" stroke="currentColor" opacity=".15"/><line x1="60" y1="'+(320-ym/ymax*270)+'" x2="580" y2="'+(320-ym/ymax*270)+'" stroke="currentColor" opacity=".15"/>';
 pts.forEach(p=>{let x=320+p.x/20*250,y=320-p.y/ymax*270-8+((parseInt(p.k.slice(-2),10)%5)-2)*3;const d=Math.hypot(x-320,y-320);if(d>290){x=320+(x-320)*290/d;y=320+(y-320)*290/d;}
  g+='<circle style="animation-delay:'+(0.5+Math.random()*0.6).toFixed(2)+'s" cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="'+(5+Math.sqrt((p.c.ca||0)/cmax)*11).toFixed(1)+'" fill="'+COUL(p)+'" stroke="#052e22" stroke-opacity=".3"/>';});
 $('orbe').innerHTML=g;}
orbe();
// Recherche
$('fCherche').addEventListener('submit',ev2=>{ev2.preventDefault();const q=$('qCherche').value.trim();if(!q)return;const ql=q.toLowerCase();
 if(D.clients[q])return ficheClient(q);
 const sc=SECTS.find(x=>x.act.toLowerCase().includes(ql)||x.naf.toLowerCase()===ql.replace('.',''));if(sc)return ouvrirSecteur(sc.naf);
 const it=D.items.find(i=>i.titre.toLowerCase().includes(ql));if(it)return detailItem(it.id);
 $('rech').value=q;montrer('ent');listeEnt();});
document.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;
  if(b.dataset.r)ouvrirRole(b.dataset.r);else if(b.dataset.i)detailItem(b.dataset.i);else if(b.dataset.c)ficheClient(b.dataset.c);
  else if(b.id==='fermer')fermer();else if(b.id==='changer'){$('vue').classList.remove('on');$('accueil').style.display='';}
  else if(b.dataset.s)ouvrirSecteur(b.dataset.s);else if(b.id==='ouvrirMat'||b.id==='ouvrirMat2'||b.id==='navMat')ouvrirMats('quad');else if(b.dataset.tab)ouvrirMats(b.dataset.tab);else if(b.id==='maison')montrer('accueil');else if(b.id==='orbeBtn')ouvrirMats('quad');else if(b.id==='navMeth')ouvrirMethode();else if(b.id==='navEnt'){montrer('ent');listeEnt();}else if(b.classList.contains('retour'))montrer('accueil');
  else if(b.id==='ouvrirEnt'){$('accueil').style.display='none';$('ent').classList.add('on');listeEnt();window.scrollTo(0,0);}else if(b.id==='changer2'){$('ent').classList.remove('on');$('accueil').style.display='';}
  else if(b.id==='methode')ouvrirMethode();else if(b.id==='export')exporter();});
document.addEventListener('change',ev=>{const c=ev.target;if(c.dataset.suivi){suivi[c.dataset.suivi]={e:c.value,d:new Date().toISOString().slice(0,10)};ecrire(cleSuivi,suivi);accueil();if($('ent').classList.contains('on'))listeEnt();return;}if(c.dataset.f){faites[c.dataset.f]=c.checked;ecrire(cleFait,faites);c.closest('.ligne').classList.toggle('faite',c.checked);}});
$('voile').addEventListener('click',fermer);document.addEventListener('keydown',ev=>{if(ev.key==='Escape')fermer();});
// La page s'ouvre toujours sur l'accueil (le dernier profil n'est plus rouvert automatiquement).
}</script>
<script>/*HAIRLINE*/</script>
</body></html>`).replace('/*HAIRLINE*/', () => hairline);
}

module.exports = { page, entreeClient, entreeOpp, MISSION_COURTE };
