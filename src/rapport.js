// Génération des livrables : synthèse HTML, courriels par pôle, fichiers CSV de routage et d'opportunités.
const fs = require('fs');
const path = require('path');

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const eur = (n) => (n === null || n === undefined ? '—' : `${Math.round(n).toLocaleString('fr-FR')} €`);
const pct = (x) => (x === null || x === undefined ? '—' : `${x >= 0 ? '+' : ''}${(x * 100).toFixed(1).replace('.', ',')} %`);
const dateFr = (iso) => (iso ? new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '—');
const csv = (rows) => rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';')).join('\n');

const STATUT = { en_vigueur: 'En vigueur', projet: 'Projet', jurisprudence: 'Jurisprudence', conjoncture: 'Conjoncture' };
const ANGLE_LIB = { economique: 'Économique', fiscal: 'Fiscal', social: 'Social / droit social', juridique: 'Juridique', dateApplication: "Date d'application" };

function sourceHtml(it) {
  const s = it.source || {};
  const lien = s.url ? ` — <a href="${esc(s.url)}" target="_blank" rel="noopener">lien</a>` : '';
  return `<div class="src">Source : ${esc(s.nom)}${s.reference ? ` — ${esc(s.reference)}` : ''}${lien}</div>`;
}

function carteActu(it, m, profils, poleNoms) {
  const top = profils.map((p) => ({ code: p.code, ...m[it.id][p.code] })).filter((x) => x.score >= 40)
    .sort((a, b) => b.score - a.score);
  const clients = top.length
    ? top.slice(0, 8).map((c) => `<span class="chip" title="${esc(c.motif || '')}">${c.code} · ${c.score}</span>`).join('') + (top.length > 8 ? `<span class="more">+${top.length - 8}</span>` : '')
    : '<span class="muted">Aucun client au-dessus du seuil de 40</span>';
  const angles = Object.entries(ANGLE_LIB).map(([k, lib]) => {
    const v = (it.angles || {})[k];
    const vide = !v || /^aucun/i.test(v);
    return `<tr class="${vide ? 'vide' : ''}"><th>${lib}</th><td>${esc(v || 'Aucun.')}</td></tr>`;
  }).join('');
  const poles = Object.entries(it.poles || {}).filter(([, w]) => w >= 0.5).map(([p]) => poleNoms[p]).join(', ');
  return `<article class="actu imp${it.importance}" id="${esc(it.id)}">
  <div class="tete"><span class="badge s-${it.statut}">${STATUT[it.statut] || ''}</span>
  <span class="badge">${'●'.repeat(it.importance)}${'○'.repeat(3 - it.importance)}</span>
  ${it.dateApplication ? `<span class="badge date">Application : ${dateFr(it.dateApplication)}</span>` : ''}
  <span class="badge">${it.secteurs.includes('*') ? 'Tous secteurs' : esc(it.secteurs.join(', '))}</span></div>
  <h3>${esc(it.titre)}</h3>
  <table class="angles">${angles}</table>
  <p class="action"><b>Action cabinet :</b> ${esc(it.action)}</p>
  <div class="pied"><div><b>Pôles :</b> ${esc(poles)}</div><div class="clients"><b>Clients concernés (score) :</b> ${clients}</div></div>
  ${sourceHtml(it)}
</article>`;
}

function trier(items, dateRef) {
  const { urgence } = require('./scoring');
  return [...items].sort((a, b) => (b.importance * urgence(b, dateRef)) - (a.importance * urgence(a, dateRef)));
}

function generer({ racine, semaine, items, profils, m, routage, poles, opps, journalCollecte, dateRef }) {
  const out = path.join(racine, 'out');
  fs.mkdirSync(path.join(out, 'routage'), { recursive: true });
  const poleNoms = Object.fromEntries(poles.map((p) => [p.id, p.nom]));
  const parId = Object.fromEntries(items.map((i) => [i.id, i]));
  const tries = trier(items, dateRef);
  const echeances = items.filter((i) => i.dateApplication && new Date(i.dateApplication) >= new Date(dateRef.getTime() - 15 * 864e5))
    .sort((a, b) => a.dateApplication.localeCompare(b.dateApplication));
  const sources = new Set(items.map((i) => i.source && i.source.nom));
  const exploitables = profils.filter((p) => p.exploitable);

  // ---------- Onglets
  const aRetenir = tries.filter((i) => i.importance === 3).map((i) => carteActu(i, m, exploitables, poleNoms)).join('');
  const ongletsPoles = poles.map((p) => {
    const liste = trier(routage[p.id].map((r) => parId[r.id]), dateRef);
    return { id: p.id, nom: `${p.nom} (${liste.length})`, html: `<p class="dest">Destinataires : ${esc(p.destinataires.join(', '))}</p>` + liste.map((i) => carteActu(i, m, exploitables, poleNoms)).join('') };
  });
  const carteClient = (c) => `<article class="client">
    <div class="ctete"><h3>Client ${c.code}</h3><span class="badge">${esc(c.libelleNaf)}</span><span class="badge">CA ${eur(c.ca)}</span><span class="badge">Évolution ${pct(c.croissance)}</span>${c.alerte && c.categorie === 'favorable' ? '<span class="badge t-alerte">Signal d\'alerte aussi</span>' : ''}<span class="score">Score ${c.score}</span></div>
    ${c.opportunites.map((o) => `<div class="opp">
      <div class="otete"><span class="badge ${o.nature === 'alerte' ? 't-alerte' : 't-' + o.type}">${o.nature === 'alerte' ? 'Alerte' : 'Mission ' + o.type}</span><span class="badge">${esc(poleNoms[o.pole])}</span><span class="badge">Pertinence ${o.pertinence}</span></div>
      <p><b>${esc(o.mission)}</b></p>
      <p class="signal">Signal FEC : ${esc(o.signal)}</p>
      <blockquote>${esc(o.amorce)}</blockquote>
      <p class="src">Actualité déclencheuse : <a href="#${esc(o.item)}" onclick="ouvrir('retenir')">${esc(parId[o.item].titre)}</a> — ${esc(parId[o.item].source.nom)}</p>
    </div>`).join('')}
  </article>`;
  const favorables = opps.filter((c) => c.categorie === 'favorable');
  const alertes = opps.filter((c) => c.categorie === 'alerte');
  const bloc = (titre, liste) => (liste.length ? `<h2>${titre} (${liste.length})</h2>${liste.map(carteClient).join('')}` : '');
  const oppHtml = `<p class="intro">Une piste naît du croisement entre une actualité de la semaine et un signal tiré des FEC du client. Seules les pistes de pertinence ≥ 45 sont retenues (3 au plus par client).</p>
    <div class="resume">${[1, 2, 3].map((k) => `<div class="kpi"><b>${favorables.filter((c) => c.priorite === k).length}</b><span>priorité ${k}${k === 1 ? ' (score ≥ 70)' : k === 2 ? ' (55-69)' : ' (45-54)'}</span></div>`).join('')}<div class="kpi"><b>${alertes.length}</b><span>clients en alerte seule</span></div></div>
    ${bloc('Priorité 1 — à contacter cette semaine', favorables.filter((c) => c.priorite === 1))}
    ${bloc('Priorité 2 — à contacter ce mois-ci', favorables.filter((c) => c.priorite === 2))}
    ${bloc('Priorité 3 — à évoquer au prochain rendez-vous', favorables.filter((c) => c.priorite === 3))}
    ${bloc('Clients en alerte (accompagnement à proposer)', alertes)}`;

  const entete = exploitables.map((p) => `<th title="${esc(p.libelleNaf)}">${p.code}<br><small>${p.naf}</small></th>`).join('');
  const lignes = tries.map((it) => `<tr><th class="lib"><a href="#${esc(it.id)}">${esc(it.titre.length > 70 ? it.titre.slice(0, 68) + '…' : it.titre)}</a></th>${exploitables.map((p) => {
    const s = m[it.id][p.code].score; return `<td style="background:rgba(196,80,40,${(s / 100).toFixed(2)})" class="${s >= 60 ? 'fort' : ''}">${s || ''}</td>`;
  }).join('')}</tr>`).join('');
  const matriceHtml = `<div class="scroll"><table class="matrice"><thead><tr><th></th>${entete}</tr></thead><tbody>${lignes}</tbody></table></div>`;

  const anomalies = profils.filter((p) => p.anomalies.length).map((p) => `<li><b>${p.code}</b> : ${esc(p.anomalies.join(' ; '))}</li>`).join('');
  const collecteHtml = journalCollecte ? `<ul>${journalCollecte.map((j) => `<li>${esc(j.source)} : ${esc(j.statut)}${j.erreur ? ` (${esc(j.erreur)})` : ` — ${j.nouveaux} nouvelle(s)`}</li>`).join('')}</ul>` : '<p>Collecte automatique non lancée pour cette édition.</p>';
  const methode = `
  <h3>Chaîne de traitement</h3>
  <ol><li><b>Collecte</b> : flux RSS (presse spécialisée, sources officielles), lecture des abonnements du cabinet (Lefebvre Dalloz : Feuillet rapide, BS, RJS, RJDA, BRDA, FRC) et données data.gouv.fr (option <code>--datagouv</code> : parc d'entreprises actives et fermées par code NAF, jeux de données du catalogue ; mêmes données accessibles dans Claude via le serveur MCP officiel).</li>
  <li><b>Synthèse</b> : chaque information est résumée selon cinq angles (économique, fiscal, social, juridique, date d'application). Les items collectés automatiquement sont classés par mots-clés, ou par Claude si une clé API est fournie.</li>
  <li><b>Scoring</b> : score client = 100 × secteur (NAF / convention collective) × urgence (délai avant application) × importance × exposition. L'exposition est calculée sur les FEC du client : poids de la masse salariale, part des titres-restaurant, clients professionnels, évolution du CA, EBE, loyers, commissions de livraison.</li>
  <li><b>Comparaison au secteur</b> : achats, personnel, EBE, résultat et emprunts de chaque client sont comparés aux moyennes de l'Observatoire des experts-comptables 2025 (56.10A, 56.10C), ou à la médiane Banque de France du secteur 56 pour les autres activités. Un écart de plus de 3 points déclenche une piste chiffrée (gain = écart × CA). Une valeur hors de toute plausibilité est marquée « à vérifier » et n'est pas utilisée.</li>
  <li><b>Routage</b> : une information est envoyée à un pôle si son poids pour ce pôle atteint 0,5. Un client est cité à partir d'un score de 40.</li></ol>
  <h3>Prévision et simulation</h3><ul>
  <li><b>Prévision (données)</b> : solde de trésorerie des 3 mois suivant le dernier mois comptabilisé. Un quart du flux du même mois de l'année précédente, ajusté de l'évolution du CA ; fourchette à 80 % tirée des erreurs passées (test rétrospectif sur l'historique). Alerte si le solde prévu passe sous un demi-mois de charges. Le quart a été choisi par le test : garder le flux de l'an dernier en entier se trompait plus que de supposer le solde inchangé.</li>
  <li><b>Simulation (hypothèses)</b> : effet sur l'EBE et la trésorerie d'une hausse des salaires, des matières, d'une baisse de fréquentation ou d'une hausse des prix. Elle ne prévoit rien : elle chiffre les hypothèses choisies.</li>
  <li>Les deux sont des aides à la décision, à valider par un professionnel avec le client.</li></ul>
  <h3>Fréquence</h3><p>Synthèse hebdomadaire le lundi ; alerte immédiate si une mesure d'importance 3 s'applique dans les 30 jours. Les revues de référence sont hebdomadaires ou bimensuelles : un rythme quotidien produirait du bruit, un rythme mensuel ferait manquer des échéances (acompte d'IS du 15 décembre, prime transport avant la paie de décembre, aide à l'apprentissage avant le 1er janvier).</p>
  <h3>Limites</h3><ul>
  <li>Les signaux FEC portent sur le dernier exercice disponible (2025), pas sur l'année en cours.</li>
  <li>Les titres-restaurant et les commissions de livraison sont repérés par libellés d'écritures : détection incomplète si les libellés sont pauvres.</li>
  <li>L'effectif est estimé (salaires bruts / 23 000 €) ; la DSN donnerait l'effectif réel.</li>
  <li>Les mesures du PLF 2027 et la réforme des titres-restaurant ne sont pas votées : leur score est minoré.</li>
  <li>Les pondérations sont fixées à dire d'expert ; à recaler après quelques semaines selon les retours des pôles.</li></ul>
  <h3>Qualité des FEC (à corriger)</h3><ul>${anomalies}</ul>
  <h3>Journal de collecte</h3>${collecteHtml}
  <h3>RGPD et secret professionnel</h3><ul>
  <li><b>Données personnelles en entrée</b> : les FEC contiennent des noms de salariés, de clients particuliers et de fournisseurs (libellés, comptes auxiliaires), ainsi que des salaires. Beaucoup de clients sont des entrepreneurs individuels : leurs chiffres sont eux-mêmes des données personnelles.</li>
  <li><b>Minimisation</b> : l'outil ne lit les libellés que pour reconnaître des mots-clés (titres-restaurant, plateformes) et ne conserve que des agrégats annuels par dossier. Aucun nom, aucune ligne d'écriture, aucun salaire individuel n'est stocké ni affiché.</li>
  <li><b>Pseudonymisation</b> : les clients sont désignés par leur code dossier. Ce n'est pas une anonymisation : le cabinet peut ré-identifier. Pour une diffusion hors cabinet, l'option <code>--pseudonymiser</code> remplace les codes par un pseudonyme.</li>
  <li><b>Traitement local</b> : la chaîne tourne sur le poste du cabinet. L'option Claude n'envoie que le texte des articles de presse collectés, jamais de donnée client.</li>
  <li><b>Profilage</b> : le score est un profilage au sens de l'article 4 du RGPD, mais aucune décision n'est automatisée : un collaborateur décide de chaque démarche (pas d'application de l'article 22).</li>
  <li><b>Base légale</b> : intérêt légitime du cabinet à proposer des missions à ses clients existants, dans le prolongement de la lettre de mission. À mentionner dans l'information des clients (lettre de mission ou politique de confidentialité), avec droit d'opposition.</li>
  <li><b>À faire par le cabinet</b> : inscrire le traitement au registre (art. 30), fixer une durée de conservation des sorties (proposée : 12 mois), limiter l'accès au dossier <code>out/</code> aux pôles destinataires, ne pas transférer les synthèses nominatives hors du cabinet.</li>
  <li><b>Secret professionnel</b> : les synthèses restent internes au cabinet, comme les données dont elles sont tirées.</li></ul>`;

  const onglets = [
    { id: 'retenir', nom: 'À retenir', html: aRetenir },
    ...ongletsPoles,
    { id: 'opportunites', nom: `Clients à signaux (${favorables.length} + ${alertes.length} en alerte)`, html: oppHtml },
    { id: 'matrice', nom: 'Matrice de pertinence', html: `<p class="intro">Score de chaque actualité pour chaque client (0-100). Une cellule vide signifie que le client n'est pas dans le champ.</p>${matriceHtml}` },
    { id: 'methode', nom: 'Méthode et limites', html: methode },
  ];

  const html = require('./page').page({ semaine, items, profils, m, poles, opps, dateRef, methodeHtml: methode,
    onData: (d) => fs.writeFileSync(path.join(out, 'data.json'), JSON.stringify(d)) });
  const fSynthese = path.join(out, `synthese_${semaine}.html`);
  fs.writeFileSync(fSynthese, html);

  // ---------- Courriels par pôle (HTML autonome) + fichier de routage
  const routageCsv = [['pole', 'destinataires', 'objet', 'fichier', 'nb_informations', 'nb_prioritaires']];
  for (const p of poles) {
    const liste = trier(routage[p.id].map((r) => parId[r.id]), dateRef);
    const corps = liste.map((it) => {
      const cl = exploitables.map((c) => ({ code: c.code, s: m[it.id][c.code].score })).filter((x) => x.s >= 40).sort((a, b) => b.s - a.s);
      return `<div style="border-left:4px solid ${it.importance === 3 ? '#b4472b' : '#d9a441'};padding:6px 12px;margin:14px 0">
<p style="margin:0;font-weight:600">${esc(it.titre)}</p>
<p style="margin:4px 0;color:#555">${esc(STATUT[it.statut])}${it.dateApplication ? ` · application ${dateFr(it.dateApplication)}` : ''}</p>
<p style="margin:4px 0">${esc((it.angles || {})[p.id === 'fiscal' ? 'fiscal' : p.id === 'juridique' ? 'juridique' : p.id === 'comptabilite' ? 'economique' : 'social'] || '')}</p>
<p style="margin:4px 0"><b>À faire :</b> ${esc(it.action)}</p>
<p style="margin:4px 0;font-size:13px">Clients : ${cl.length ? cl.map((c) => `${c.code} (${c.s})`).join(', ') : 'aucun au-dessus du seuil'}</p>
<p style="margin:4px 0;font-size:12px;color:#777">Source : ${esc(it.source.nom)}${it.source.reference ? ` — ${esc(it.source.reference)}` : ''}${it.source.url ? ` — ${esc(it.source.url)}` : ''}</p></div>`;
    }).join('');
    const f = `routage/${p.id}_${semaine}.html`;
    fs.writeFileSync(path.join(out, f), `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Prométhée – ${esc(p.nom)}</title></head><body style="font-family:Arial,sans-serif;max-width:720px;margin:auto;color:#222">
<h2>Prométhée — pôle ${esc(p.nom)} — semaine du ${dateFr(semaine)}</h2><p>${liste.length} information(s), dont ${liste.filter((i) => i.importance === 3).length} prioritaire(s).</p>${corps}</body></html>`);
    routageCsv.push([p.nom, p.destinataires.join(', '), `[Veille] ${p.nom} – semaine du ${dateFr(semaine)}`, f, liste.length, liste.filter((i) => i.importance === 3).length]);
  }
  fs.writeFileSync(path.join(out, 'routage.csv'), '﻿' + csv(routageCsv));

  // ---------- CSV : scores et opportunités
  const sc = [['information', 'client', 'naf', 'score', 'declencheur']];
  for (const it of tries) for (const p of exploitables) { const r = m[it.id][p.code]; if (r.score) sc.push([it.titre, p.code, p.naf, r.score, r.motif || '']); }
  fs.writeFileSync(path.join(out, 'scores_clients.csv'), '﻿' + csv(sc));
  const op = [['client', 'naf', 'score_client', 'priorite', 'categorie', 'mission', 'type', 'nature', 'pole', 'pertinence', 'ecart_secteur_euros_an', 'signal_fec', 'amorce_commerciale', 'actualite', 'source']];
  for (const c of opps) for (const o of c.opportunites) op.push([c.code, c.naf, c.score, c.priorite, c.categorie, o.mission, o.type, o.nature, poleNoms[o.pole], o.pertinence, o.gain || '', o.signal, o.amorce, parId[o.item].titre, `${parId[o.item].source.nom} ${parId[o.item].source.reference || ''}`]);
  fs.writeFileSync(path.join(out, 'clients_signaux_favorables.csv'), '﻿' + csv(op));
  // Contrôle des données : ratios aberrants et anomalies de FEC, à corriger avant d'appeler le client
  const ctl = [['client', 'naf', 'point', 'valeur', 'reference_secteur', 'action']];
  for (const p of profils) {
    for (const a of p.anomalies || []) ctl.push([p.code, p.naf, 'FEC', a, '', 'Demander un nouvel export FEC']);
    if (p.prevision && p.prevision.risque === 'decouvert') ctl.push([p.code, p.naf, 'Trésorerie', `${p.prevision.soldeActuel} € fin ${p.prevision.dernierMoisLib}`, '', 'Solde négatif : vérifier les relevés bancaires et les comptes 512 / 519 (découvert ou erreur d\'imputation)']);
    for (const l of (p.bench && p.bench.lignes) || []) if (l.verdict === 'à vérifier') ctl.push([p.code, p.naf, l.lib, `${(l.client * 100).toFixed(1).replace('.', ',')} % du CA`, `${(l.secteur * 100).toFixed(1).replace('.', ',')} %`, l.client < l.secteur ? 'Vérifier : exploitant sans salarié, ou charges mal imputées (comptes 60 / 64)' : 'Vérifier l\'imputation des comptes 60 / 64 et la durée de l\'exercice']);
  }
  fs.writeFileSync(path.join(out, 'controle_donnees.csv'), '﻿' + csv(ctl));
  return { fSynthese };
}

module.exports = { generer };
