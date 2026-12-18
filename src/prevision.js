// Prévision de trésorerie à 3 mois, par client, à partir des FEC.
//
// Ce que l'on anticipe : le solde de trésorerie (comptes 51 et 53) à la fin des 3 mois qui suivent
// le dernier mois comptabilisé, et le risque qu'il passe sous un seuil de sécurité.
//
// Méthode (volontairement simple et explicable) :
//   flux prévu du mois m = 25 % × flux observé le même mois de l'année précédente
//                         × (1 + évolution du CA sur les 12 derniers mois, bornée à ±30 %)
//   (si l'historique ne couvre pas ce mois : 25 % de la moyenne des flux des 12 derniers mois)
//   Pourquoi 25 % : sur 993 tests rétrospectifs (28 clients), reprendre le flux de l'an dernier tel quel
//   se trompait de 31,5 k€ en moyenne à 3 mois, plus que la prévision naïve « solde inchangé » (22,6 k€).
//   Les flux mensuels d'un restaurant se répètent mal d'une année sur l'autre ; n'en garder qu'un quart
//   ramène l'erreur à 22,5 k€ tout en gardant le sens de la saison (AMORTI, réglé par ce test).
//   solde prévu = dernier solde connu + cumul des flux prévus
//   fourchette à 80 % = solde prévu ± 1,28 × écart-type des erreurs passées × √h
// Les erreurs passées sont mesurées par un test rétrospectif : on rejoue la même méthode sur
// l'historique (prévision faite au mois t, comparée au solde réel de t+1, t+2, t+3).
//
// Seuil de sécurité : un demi-mois de charges décaissables (comptes 60 à 64).
// Risque : « découvert » si le solde est déjà négatif (à vérifier sur les relevés),
// « élevé » si le solde prévu passe sous 0, « à surveiller » s'il passe sous le seuil, « faible » sinon.
// Fiabilité : erreur moyenne passée à 3 mois comparée aux charges d'un mois (bonne < 1, moyenne < 2, faible au-delà).
// Le détail (fiab) donne, par horizon, l'erreur moyenne, celle de la prévision naïve et le taux de mois réels
// tombés dans la fourchette à 80 % calculée avant coup.
// C'est une aide à la décision : le collaborateur la valide avec le client (relevés bancaires,
// échéances connues, saisonnalité réelle) avant toute recommandation.

const H = 3;
const AMORTI = 0.25; // part de l'effet « même mois l'an dernier » gardée dans la prévision (voir l'en-tête)
const nomMois = (m) => new Date(`${m.slice(0, 4)}-${m.slice(4, 6)}-15`).toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' });
const moisPlus = (m, k) => { const d = new Date(Date.UTC(+m.slice(0, 4), +m.slice(4, 6) - 1 + k, 1)); return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}`; };

// Série continue : un point par mois, avec le solde de fin de mois
function serie(exercices) {
  const pts = [];
  for (const e of exercices.filter((x) => x.mensuel && x.mensuel.length)) {
    let solde = e.tresorerieOuverture || 0;
    for (const x of e.mensuel) {
      solde += x.flux;
      const i = pts.findIndex((p) => p.m === x.m);
      const p = { m: x.m, flux: x.flux, ca: x.ca, charges: x.charges, solde };
      if (i >= 0) pts[i] = p; else pts.push(p);
    }
  }
  return pts.sort((a, b) => a.m.localeCompare(b.m));
}

// Prévision des flux des h mois suivant l'indice t (inclus), avec les seules données connues à t
function prevoirFlux(pts, t, h, a = AMORTI) {
  const connus = pts.slice(0, t + 1);
  const par = Object.fromEntries(connus.map((p) => [p.m, p]));
  const d12 = connus.slice(-12), p12 = connus.slice(-24, -12);
  const ca12 = d12.reduce((s, p) => s + p.ca, 0), caP = p12.reduce((s, p) => s + p.ca, 0);
  const evol = p12.length === 12 && caP > 0 ? Math.max(-0.3, Math.min(0.3, ca12 / caP - 1)) : 0;
  const moy = d12.reduce((s, p) => s + p.flux, 0) / Math.max(1, d12.length);
  const res = [];
  for (let k = 1; k <= h; k++) {
    const m = moisPlus(connus[connus.length - 1].m, k);
    const an1 = par[moisPlus(m, -12)];
    res.push({ m, flux: a * (an1 ? an1.flux * (1 + evol) : moy) });
  }
  return { flux: res, evol };
}

// Trésorerie semaine par semaine (lundi = clé AAAAMMJJ) : 13 semaines connues, 13 semaines prévues.
// Même méthode que la prévision mensuelle : flux de la même semaine un an plus tôt (52 semaines)
// × (1 + évolution du CA), sinon flux moyen des 13 dernières semaines. Sert au graphique en briques.
const jourPlus = (s, k) => { const d = new Date(Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8) + k)); return d.toISOString().slice(0, 10).replace(/-/g, ''); };
function hebdo(exercices, evol) {
  const pts = [];
  for (const e of exercices.filter((x) => x.hebdo && x.hebdo.length)) {
    let solde = e.tresorerieOuverture || 0;
    for (const x of e.hebdo) {
      solde += x.flux;
      const i = pts.findIndex((p) => p.s === x.s);
      if (i >= 0) pts[i] = { s: x.s, flux: pts[i].flux + x.flux, solde }; else pts.push({ s: x.s, flux: x.flux, solde });
    }
  }
  pts.sort((a, b) => a.s.localeCompare(b.s));
  if (pts.length < 26) return null;
  const par = Object.fromEntries(pts.map((p) => [p.s, p]));
  const d13 = pts.slice(-13), moy = d13.reduce((t, p) => t + p.flux, 0) / 13;
  let solde = pts[pts.length - 1].solde;
  const prev = [];
  for (let k = 1; k <= 13; k++) {
    const s = jourPlus(pts[pts.length - 1].s, 7 * k), an1 = par[jourPlus(s, -364)];
    solde += AMORTI * (an1 ? an1.flux * (1 + evol) : moy);
    prev.push({ s, solde: Math.round(solde) });
  }
  return { histo: d13.map((p) => ({ s: p.s, solde: Math.round(p.solde) })), prev };
}

function prevoir(exercices) {
  const pts = serie(exercices);
  if (pts.length < 12) return null;
  const n = pts.length - 1;
  // Test rétrospectif : erreurs sur le flux cumulé à 1, 2, 3 mois
  // Pour mesurer la fiabilité sans tricher, chaque test n'utilise que ce qui était connu au mois t :
  // la fourchette à 80 % vient des seules erreurs dont le mois cible était déjà passé (au moins 6),
  // et l'on compare à la prévision naïve « solde inchangé » (flux nul).
  // On mesure aussi la méthode d'origine (flux de l'an dernier gardé à 100 %) pour montrer ce que la correction a apporté.
  const err = { 1: [], 2: [], 3: [] }, naif = { 1: [], 2: [], 3: [] }, brut = { 1: [], 2: [], 3: [] }, dans = { 1: [0, 0], 2: [0, 0], 3: [0, 0] }, faits = [];
  const sd = (a) => (a.length > 1 ? Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length) : null);
  for (let t = 11; t + H <= n; t++) {
    const pr = prevoirFlux(pts, t, H).flux, pb = prevoirFlux(pts, t, H, 1).flux;
    let cumP = 0, cumR = 0, cumB = 0;
    for (let k = 1; k <= H; k++) {
      cumP += pr[k - 1].flux; cumR += pts[t + k].flux; cumB += pb[k - 1].flux; brut[k].push(cumR - cumB);
      const e = cumR - cumP, connues = faits.filter((x) => x.k === k && x.t + k <= t).map((x) => x.e);
      if (connues.length >= 6) { dans[k][1]++; if (Math.abs(e) <= 1.28 * sd(connues)) dans[k][0]++; }
      faits.push({ t, k, e }); err[k].push(e); naif[k].push(cumR);
    }
  }
  const mae = (a) => (a.length ? Math.round(a.reduce((s, x) => s + Math.abs(x), 0) / a.length) : null);
  const fiab = { tests: err[H].length, h: [1, 2, 3].map((k) => ({ k, mae: mae(err[k]), naif: mae(naif[k]), brut: mae(brut[k]),
    biais: err[k].length ? Math.round(err[k].reduce((s, x) => s + x, 0) / err[k].length) : null, dans: dans[k][0], n: dans[k][1] })) };
  const sigma1 = sd(err[1]) ?? Math.abs(pts.slice(-12).reduce((s, p) => s + Math.abs(p.flux), 0) / 12);
  const mae3 = err[3].length ? err[3].reduce((s, x) => s + Math.abs(x), 0) / err[3].length : null;

  const { flux, evol } = prevoirFlux(pts, n, H);
  let solde = pts[n].solde;
  const prev = flux.map((f, k) => {
    solde += f.flux;
    const marge = 1.28 * (sd(err[k + 1]) ?? sigma1 * Math.sqrt(k + 1));
    return { m: f.m, central: Math.round(solde), bas: Math.round(solde - marge), haut: Math.round(solde + marge) };
  });
  const chargesMois = pts.slice(-12).reduce((s, p) => s + p.charges, 0) / 12;
  const seuil = Math.round(chargesMois / 2);
  const minC = Math.min(...prev.map((p) => p.central));
  const risque = pts[n].solde < 0 ? 'decouvert' : minC < 0 ? 'eleve' : minC < seuil ? 'surveiller' : 'faible';
  const ratio = mae3 === null ? null : mae3 / Math.max(1, chargesMois);
  const fiabilite = ratio === null ? 'inconnue' : ratio < 1 ? 'bonne' : ratio < 2 ? 'moyenne' : 'faible';
  return {
    dernierMois: pts[n].m, dernierMoisLib: nomMois(pts[n].m), soldeActuel: Math.round(pts[n].solde),
    histo: pts.slice(-12).map((p) => ({ m: p.m, solde: Math.round(p.solde) })),
    prev, seuil, risque, fiabilite, minCentral: minC, evolCA: +evol.toFixed(3), erreurMoyenne3m: mae3 === null ? null : Math.round(mae3), nbTests: err[3].length,
    chargesMois: Math.round(chargesMois), fiab,
    hebdo: hebdo(exercices, evol),
  };
}

module.exports = { prevoir, serie, hebdo, nomMois };
