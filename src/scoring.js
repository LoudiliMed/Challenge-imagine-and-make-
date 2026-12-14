// Score de pertinence (0-100) d'une actualité pour un client, et routage vers les pôles.
//
// score = 100 x secteur x urgence x importance x exposition
//   secteur    : 1 si le code NAF du client est visé, 0,7 si l'info vaut pour tous les secteurs, 0 sinon
//                (0 aussi si l'info vise une convention collective que le client n'applique pas)
//   urgence    : selon le délai avant la date d'application (1 dans les 31 jours)
//   importance : 1 -> 0,55 ; 2 -> 0,8 ; 3 -> 1
//   exposition : 0,35 + 0,65 x intensité du déclencheur le plus fort chez le client (calculée sur ses FEC)

const SEUIL_CLIENT = 40;
const SEUIL_POLE = 0.5;

function urgence(item, dateRef) {
  let u;
  if (!item.dateApplication) u = ['jurisprudence', 'conjoncture'].includes(item.statut) ? 0.8 : 0.6; // jurisprudence : applicable immédiatement
  else {
    const jours = (new Date(item.dateApplication) - dateRef) / 864e5;
    if (jours < -90) u = 0.5;
    else if (jours < 0) u = 0.85;
    else if (jours <= 31) u = 1;
    else if (jours <= 120) u = 0.9;
    else if (jours <= 365) u = 0.75;
    else u = 0.6;
  }
  return item.statut === 'projet' ? u * 0.85 : u;
}

function secteur(item, profil) {
  if (item.ccn && !String(profil.ccn).includes(item.ccn)) return 0;
  if (item.secteurs.includes(profil.naf)) return 1;
  return item.secteurs.includes('*') ? 0.7 : 0;
}

function exposition(item, profil) {
  if (!item.declencheurs || !item.declencheurs.length) return { valeur: 0.6, motif: null };
  let max = 0, motif = null;
  for (const d of item.declencheurs) {
    const v = (profil.declencheurs || {})[d] || 0;
    if (v > max) { max = v; motif = d; }
  }
  return { valeur: 0.35 + 0.65 * max, motif };
}

const IMPORTANCE = { 1: 0.55, 2: 0.8, 3: 1 };

function scorer(item, profil, dateRef) {
  const s = secteur(item, profil);
  if (!s) return { score: 0 };
  const e = exposition(item, profil);
  const score = Math.round(100 * s * urgence(item, dateRef) * IMPORTANCE[item.importance || 1] * e.valeur);
  return { score, motif: e.motif };
}

function matrice(items, profils, dateRef) {
  const m = {};
  for (const it of items) {
    m[it.id] = {};
    for (const p of profils) m[it.id][p.code] = scorer(it, p, dateRef);
  }
  return m;
}

function router(items, poles) {
  const parPole = {};
  for (const p of poles) parPole[p.id] = [];
  for (const it of items) {
    for (const [pole, poids] of Object.entries(it.poles || {})) {
      if (poids >= SEUIL_POLE && parPole[pole]) parPole[pole].push({ id: it.id, poids });
    }
  }
  return parPole;
}

module.exports = { scorer, matrice, router, urgence, SEUIL_CLIENT };
