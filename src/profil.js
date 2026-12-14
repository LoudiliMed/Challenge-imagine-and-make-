// Profil de chaque client à partir des indicateurs FEC : ratios du dernier exercice exploitable,
// évolution sur un an, et "déclencheurs" (intensité 0 à 1) utilisés par le scoring et les opportunités.

const clamp = (x) => Math.max(0, Math.min(1, x));
const ratio = (a, b) => (b ? a / b : 0);

function exercicesExploitables(exercices) {
  return exercices.filter((e) => !e.erreur && e.ca > 0);
}

// Ramène un exercice partiel (ex. FEC arrêté au 25/11) ou long (premier exercice) sur 12 mois.
function annualise(e) {
  const f = e.dureeJours && (e.dureeJours < 330 || e.dureeJours > 400) ? 365 / e.dureeJours : 1;
  return { ...e, facteur: f, caAn: e.ca * f };
}

function anomalies(code, exercices) {
  const out = [];
  for (const e of exercices) {
    if (e.erreur) out.push(`${e.fichier} : illisible (${e.erreur})`);
    else if (e.ca <= 0) out.push(`${e.fichier} : aucun chiffre d'affaires (exercice incomplet ou mal exporté)`);
    else if (e.dureeJours === null) out.push(`${e.fichier} : toutes les écritures portent la même date (${e.fin}) : EcritureDate non conforme`);
    else if (e.partiel) out.push(`${e.fichier} : exercice partiel (${e.dureeJours} jours), annualisé pour les comparaisons`);
  }
  return out;
}

// Comparaison aux ratios du secteur (config/benchmarks.json). Écart en points de CA.
// sens : +1 si une valeur haute est favorable (EBE, résultat), -1 sinon (matière, personnel, dette).
const INDICS = [
  { id: 'matiere', lib: 'Achats consommés', sens: -1 },
  { id: 'personnel', lib: 'Frais de personnel', sens: -1 },
  { id: 'ebe', lib: 'EBE', sens: 1 },
  { id: 'resultat', lib: 'Résultat', sens: 1 },
  { id: 'endettement', lib: 'Emprunts', sens: -1 },
];
function comparer(valeurs, ref) {
  if (!ref) return null;
  const lignes = INDICS.filter((i) => ref[i.id] != null && valeurs[i.id] != null).map((i) => {
    const ecart = valeurs[i.id] - ref[i.id];
    const pts = Math.abs(ecart) * 100;
    // Valeur hors de toute plausibilité (moins de 30 % ou plus de 2 fois la référence) : imputation à vérifier.
    const aberrant = i.sens < 0 && i.id !== 'endettement' && (valeurs[i.id] < 0.3 * ref[i.id] || valeurs[i.id] > 2 * ref[i.id]);
    const verdict = aberrant ? 'à vérifier' : pts < 3 ? 'proche' : ecart * i.sens > 0 ? 'mieux' : 'moins bien';
    return { id: i.id, lib: i.lib, client: +valeurs[i.id].toFixed(3), secteur: ref[i.id], ecart: +ecart.toFixed(3), verdict };
  });
  return { source: ref.source, echantillon: ref.echantillon, url: ref.url, lignes };
}

function construireProfil(client, exercices, secteurs, benchmarks) {
  const sect = secteurs.find((s) => s.naf === client.naf) || {};
  const ex = exercicesExploitables(exercices).map(annualise);
  const base = { code: client.code, naf: client.naf, libelleNaf: client.libelleNaf, ccn: sect.ccn || 'À vérifier',
    nbExercices: exercices.length, anomalies: anomalies(client.code, exercices) };
  if (!ex.length) return { ...base, exploitable: false, declencheurs: {} };

  const d = ex[ex.length - 1];
  const p = ex.length > 1 ? ex[ex.length - 2] : null;
  const croissance = p ? d.caAn / p.caAn - 1 : null;
  const tauxMasse = ratio(d.masseSalariale, d.ca);
  const tauxMatiere = ratio(d.achatsConso, d.ca);
  const tauxEbe = ratio(d.ebe, d.ca);
  const partTR = ratio(d.encaissementsTitresRestaurant, d.ca * 1.1); // encaissements TTC rapportés au CA HT
  const partLoyer = ratio(d.loyers, d.ca);
  const livraison = ex.slice(-2).reduce((s, e) => s + (e.commissionsLivraison || 0), 0);
  const resultatCumule = ex.reduce((s, e) => s + e.resultat, 0);
  const anciennete = Math.max(...exercices.map((e) => +String(e.fin || '0').slice(0, 4))) - Math.min(...exercices.map((e) => +String(e.debut || '9999').slice(0, 4))) + 1;

  const bm = benchmarks ? (benchmarks.secteurs[client.naf] || benchmarks.defaut) : null;
  const tauxResultat = ratio(d.resultat, d.ca);
  const tauxDette = ratio(d.emprunts || 0, d.ca);
  const bench = comparer({ matiere: tauxMatiere, personnel: tauxMasse, ebe: tauxEbe, resultat: tauxResultat, endettement: tauxDette }, bm);
  const ec = (id) => { const l = bench && bench.lignes.find((x) => x.id === id); return l && l.verdict !== 'à vérifier' ? l.ecart : 0; };

  const restauB2C = !['5629A', '5629B'].includes(client.naf);
  const declencheurs = {
    masse_salariale: clamp((tauxMasse - 0.15) / 0.3),
    titres_restaurant: clamp(partTR / 0.08),
    b2b: clamp((d.nbClientsB2B >= 5 ? 0.6 : 0) + (['5621Z', '5629A', '5629B'].includes(client.naf) ? 0.5 : 0)),
    b2c: restauB2C ? 1 : 0.2,
    difficulte: clamp((tauxEbe < 0 ? 0.6 : 0) + (croissance !== null && croissance < -0.15 ? 0.5 : 0) + (d.tresorerieFin < 0 ? 0.3 : 0)),
    croissance: clamp(croissance === null ? 0 : (croissance - 0.05) / 0.3),
    transmission: clamp((anciennete >= 5 ? 0.5 : 0) + (resultatCumule > 0 ? 0.3 : 0) + (d.caAn >= 300000 ? 0.2 : 0)),
    loyer: clamp((partLoyer - 0.04) / 0.08),
    livraison: livraison > 0 ? clamp(0.4 + livraison / 30000) : 0,
    service_a_table: ['5610A', '5630Z', '5510Z', '5621Z'].includes(client.naf) ? 1 : 0,
    grande_structure: clamp(d.etpEstimes / 50 + d.caAn / 5e6 - 0.2),
    beneficiaire: d.resultat > 0 ? 1 : 0,
    tension_matiere: clamp((tauxMatiere - 0.35) / 0.2),
    cloture_decembre: d.resultat > 0 && (String(d.fin).endsWith('1231') || String(d.debut).endsWith('0101')) ? 1 : 0,
    ecart_personnel: clamp((ec('personnel') - 0.03) / 0.1),
    ecart_matiere: clamp((ec('matiere') - 0.03) / 0.1),
    excedent_tresorerie: d.resultat > 0 ? clamp((ratio(d.tresorerieFin, d.ca) - 0.15) / 0.3) : 0,
    cloture_t3: /^\d{4}0[789]\d\d$/.test(String(d.fin)) ? 1 : 0,
  };
  for (const k of Object.keys(declencheurs)) declencheurs[k] = +declencheurs[k].toFixed(2);

  return {
    ...base, exploitable: true, exercice: `${d.debut}-${d.fin}`, anciennete,
    ca: Math.round(d.caAn), caPrecedent: p ? Math.round(p.caAn) : null, croissance: croissance === null ? null : +croissance.toFixed(3),
    ebe: Math.round(d.ebe * d.facteur), resultat: Math.round(d.resultat * d.facteur), tresorerie: d.tresorerieFin,
    tauxMasse: +tauxMasse.toFixed(3), tauxMatiere: +tauxMatiere.toFixed(3), tauxEbe: +tauxEbe.toFixed(3),
    partTitresRestaurant: +partTR.toFixed(3), partLoyer: +partLoyer.toFixed(3), commissionsLivraison: livraison,
    tauxResultat: +tauxResultat.toFixed(3), tauxDette: +tauxDette.toFixed(3), bench,
    nbClientsB2B: d.nbClientsB2B, etp: d.etpEstimes, investissements: d.investissements, pge: d.pge, resultatCumule,
    declencheurs,
  };
}

module.exports = { construireProfil };
