#!/usr/bin/env node
// Chaîne complète : collecte -> synthèse -> scoring -> routage -> opportunités -> livrables.
// Usage :
//   node run.js                                  (édition de la semaine, sans collecte web)
//   node run.js --collecte                        (ajoute les flux RSS de config/sources.json)
//   node run.js --fec "/chemin/dossier FEC"       (recalcule les indicateurs à partir des FEC)
//   node run.js --datagouv                        (angle économique : parc d'entreprises et catalogue data.gouv.fr)
//   node run.js --semaine 2026-12-14
//   node run.js --semaine auto                     (lundi de la semaine en cours : pour l'automatisation)
const fs = require('fs');
const path = require('path');
const { construireProfil } = require('./src/profil');
const { matrice, router } = require('./src/scoring');
const { detecter } = require('./src/opportunites');
const { generer } = require('./src/rapport');

const R = __dirname;
const lire = (f) => JSON.parse(fs.readFileSync(path.join(R, f), 'utf8'));
const arg = (nom) => { const i = process.argv.indexOf(nom); return i > 0 ? process.argv[i + 1] : null; };

(async () => {
  const veille = lire('data/veille_semaine.json');
  const lundi = () => { const d = new Date(); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
  const semaine = arg('--semaine') === 'auto' ? lundi() : (arg('--semaine') || veille.semaine);
  const dateRef = new Date(semaine);
  const { secteurs } = lire('config/secteurs.json');
  const { poles } = lire('config/poles.json');
  const benchmarks = lire('config/benchmarks.json');

  // 1. Indicateurs FEC
  if (arg('--fec')) {
    const { execFileSync } = require('child_process');
    execFileSync('node', [path.join(R, 'src/fec.js'), arg('--fec'), path.join(R, 'data/indicateurs_fec.json')], { stdio: 'inherit' });
  }
  const fec = lire('data/indicateurs_fec.json');
  const clients = lire('data/clients.json');
  let profils = clients.map((c) => ({ ...construireProfil(c, fec[c.code] || [], secteurs, benchmarks), ...(c.source ? { source: c.source } : {}) }));
  // Prévision de trésorerie à 3 mois (src/prevision.js) et déclencheur associé
  const { prevoir } = require('./src/prevision');
  const { qualiteClient } = require('./src/fec');
  for (const p of profils) {
    p.prevision = prevoir(fec[p.code] || []);
    p.qualite = qualiteClient(fec[p.code] || []); // contrôle des FEC (norme A47 A-1), fait à la lecture des fichiers
    const r = p.prevision && p.prevision.risque;
    p.declencheurs = { ...p.declencheurs, tension_tresorerie: r === 'eleve' ? 1 : r === 'surveiller' ? 0.6 : 0 };
  }

  // RGPD : pour une diffusion hors cabinet, remplace les codes dossier par un pseudonyme (HMAC-SHA256).
  // Avec VEILLE_SEL défini, le cabinet retrouve le même pseudonyme à chaque édition ; sans, le lien est perdu.
  if (process.argv.includes('--pseudonymiser')) {
    const crypto = require('crypto');
    const sel = process.env.VEILLE_SEL || crypto.randomBytes(32).toString('hex');
    const pseudo = (code) => 'C-' + crypto.createHmac('sha256', sel).update(code).digest('hex').slice(0, 6).toUpperCase();
    profils = profils.map((p) => ({ ...p, code: pseudo(p.code), anomalies: p.anomalies }));
    console.log(`Codes clients pseudonymisés${process.env.VEILLE_SEL ? ' (sel du cabinet)' : ' (sel aléatoire, non réversible)'}.`);
  }

  // 2. Collecte et synthèse
  let items = veille.items;
  let journal = null;
  if (process.argv.includes('--collecte')) {
    const { collecter } = require('./src/collecte');
    const { analyser } = require('./src/analyse');
    const r = await collecter(R, { dateRef });
    journal = r.journal;
    console.log(`Collecte : ${r.nouveaux} nouvelle(s) information(s).`);
    const auto = lire('data/collecte_auto.json').filter((i) => !i.datePublication || i.datePublication >= new Date(dateRef - 7 * 864e5).toISOString().slice(0, 10));
    items = items.concat(await analyser(auto, poles, secteurs));
  }

  if (process.argv.includes('--datagouv')) {
    const { collecterDataGouv } = require('./src/datagouv');
    const r = await collecterDataGouv(R, { secteurs, dateRef });
    journal = (journal || []).concat(r.journal);
    items = items.concat(r.items);
    console.log(`data.gouv : ${r.items.length} fiche(s) économique(s).`);
  }

  // 3. Scoring, routage, opportunités
  const m = matrice(items, profils.filter((p) => p.exploitable), dateRef);
  const routage = router(items, poles);
  const opps = detecter(profils, m);

  // 4. Livrables
  fs.writeFileSync(path.join(R, 'out/profils_clients.json'), JSON.stringify(profils, null, 1));
  const { fSynthese } = generer({ racine: R, semaine, items, profils, m, routage, poles, opps, journalCollecte: journal, dateRef });
  // Ce dont le navigateur a besoin pour calculer une entreprise ajoutée sur le site à partir de son FEC
  // (secteurs, repères, et pour chaque actualité les seuls champs utilisés par le score)
  const fData = path.join(R, 'out/data.json');
  const donnees = JSON.parse(fs.readFileSync(fData, 'utf8'));
  donnees.moteur = { semaine, secteurs, benchmarks,
    items: items.map((i) => ({ id: i.id, dateApplication: i.dateApplication || null, statut: i.statut, ccn: i.ccn || null, secteurs: i.secteurs || [], declencheurs: i.declencheurs || [], importance: i.importance || 1 })) };
  fs.writeFileSync(fData, JSON.stringify(donnees));
  fs.copyFileSync(fSynthese, path.join(R, 'out/synthese.html')); // version simple, sans application ; out/index.html vient de app/ (npm run build)
  if (!fs.existsSync(path.join(R, 'out/app'))) fs.copyFileSync(fSynthese, path.join(R, 'out/index.html'));
  console.log(`Synthèse : ${path.relative(R, fSynthese)} (copie : out/synthese.html)`);
  // Alertes immédiates : texte en vigueur (pas un projet), importance 3, échéance dans les 30 jours (ou fraude sans date), clients concernés.
  const jours = (d) => (new Date(d) - new Date(new Date().toISOString().slice(0, 10))) / 864e5;
  const alertes = items.filter((i) => i.importance === 3 && i.statut !== 'projet' && (i.dateApplication ? jours(i.dateApplication) >= 0 && jours(i.dateApplication) <= 30 : i.auto))
    .map((i) => {
      const clients = Object.entries(m[i.id] || {}).filter(([, r]) => r.score >= 40).map(([c]) => c);
      return { id: i.id, titre: i.titre, date: i.dateApplication, action: i.action, poles: Object.entries(i.poles || {}).filter(([, w]) => w >= 0.5).map(([p]) => (poles.find((x) => x.id === p) || {}).nom || p), clients, source: i.source || {} };
    })
    .filter((a) => a.clients.length);
  fs.writeFileSync(path.join(R, 'out/alertes.json'), JSON.stringify(alertes, null, 1));
  console.log(`Alertes immédiates : ${alertes.length}`);
  // Calendrier des appels (abonnement Outlook / Google Agenda), publié à côté du site
  const { agenda } = require('./src/agenda');
  const site = process.env.SITE_URL || (process.env.GITHUB_REPOSITORY ? `https://${process.env.GITHUB_REPOSITORY.split('/')[0].toLowerCase()}.github.io/${process.env.GITHUB_REPOSITORY.split('/')[1]}/` : 'https://loudilimed.github.io/Challenge-imagine-and-make-/');
  const cal = agenda({ opps, semaine, url: site });
  fs.writeFileSync(path.join(R, 'out/appels.ics'), cal.ics);
  console.log(`Calendrier des appels : out/appels.ics (${cal.nb} créneau(x))`);
  const fav = opps.filter((c) => c.categorie === 'favorable');
  console.log(`Clients à signaux favorables : ${fav.length} (priorité 1 : ${fav.filter((c) => c.priorite === 1).length}, priorité 2 : ${fav.filter((c) => c.priorite === 2).length}) ; en alerte seule : ${opps.length - fav.length}`);
  for (const p of poles) console.log(`  ${p.nom.padEnd(14)} ${routage[p.id].length} information(s)`);
})();
