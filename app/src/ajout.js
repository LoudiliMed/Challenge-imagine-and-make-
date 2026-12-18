// Ajout d'une entreprise depuis le site : lecture de ses FEC dans le navigateur, puis calcul avec les mêmes
// modules que `node run.js` (copiés dans ./moteur). Rien n'est envoyé : les fichiers restent sur le poste,
// et seuls les agrégats par exercice sont gardés dans le stockage du navigateur.
import fec from './moteur/fec.js';
import profil from './moteur/profil.js';
import prevision from './moteur/prevision.js';
import scoring from './moteur/scoring.js';
import opportunites from './moteur/opportunites.js';
import page from './moteur/page.js';

export const CLE_AJOUTS = 'promethee-entreprises';

// Texte d'un fichier : UTF-8, ou Latin-1 si l'UTF-8 donne des caractères de remplacement (même règle que src/fec.js)
function texte(buf) {
  const utf = new TextDecoder('utf-8').decode(buf);
  return utf.includes('\uFFFD') ? new TextDecoder('latin1').decode(buf) : utf;
}

// Un fichier FEC par exercice : renvoie les exercices lus, triés, sans doublon, et les fichiers refusés
export async function lireFichiers(fichiers) {
  const lus = [], refus = [];
  for (const f of fichiers) {
    try {
      const t = texte(await f.arrayBuffer());
      const ind = fec.indicateurs(fec.lireTexteFEC(t));
      if (ind.debut === '99999999') throw new Error('aucune écriture datée lisible');
      lus.push({ fichier: f.name, ...ind, qualite: fec.controler(t) });
    } catch (e) {
      refus.push({ fichier: f.name, raison: e.message });
    }
  }
  return { exercices: fec.trierExercices(lus), refus };
}

// Calcul complet d'une entreprise ajoutée : profil, prévision, score de chaque actualité, missions
export function calculer(e, M) {
  const sect = M.secteurs.find((s) => s.naf === e.naf) || {};
  const p = profil.construireProfil({ code: e.code, naf: e.naf, libelleNaf: sect.libelle || e.naf }, e.exercices, M.secteurs, M.benchmarks);
  if (!p.exploitable) return { profil: p, client: null, scores: {}, opp: null };
  p.prevision = prevision.prevoir(e.exercices);
  p.qualite = fec.qualiteClient(e.exercices);
  const r = p.prevision && p.prevision.risque;
  p.declencheurs = { ...p.declencheurs, tension_tresorerie: r === 'eleve' ? 1 : r === 'surveiller' ? 0.6 : 0 };
  const m = scoring.matrice(M.items, [p], new Date(M.semaine));
  const scores = Object.fromEntries(Object.entries(m).map(([id, x]) => [id, { s: x[p.code].score, mo: x[p.code].motif || null }]));
  const opps = opportunites.detecter([p], m);
  return { profil: p, client: page.entreeClient(p), scores, opp: opps.length ? page.entreeOpp(opps[0]) : null };
}

// Ajoute à data.json les entreprises enregistrées sur ce poste, comme si la chaîne les avait calculées
export function fusionner(x, ajouts) {
  if (!x.moteur || !ajouts || !ajouts.length) return { ...x, locales: [] };
  const y = { ...x, clients: { ...x.clients }, items: x.items.map((i) => ({ ...i, clients: [...i.clients] })), opps: [...x.opps], locales: [] };
  for (const e of ajouts) {
    if (y.clients[e.code]) continue; // la chaîne du cabinet connaît déjà ce code : sa version l'emporte
    let r;
    try { r = calculer(e, x.moteur); } catch { continue; }
    if (!r.client) continue;
    y.clients[e.code] = { ...r.client, local: true, ajoute: e.ajoute };
    for (const it of y.items) {
      const sc = r.scores[it.id];
      if (sc && sc.s >= scoring.SEUIL_CLIENT) { it.clients.push({ code: e.code, s: sc.s, mo: sc.mo }); it.clients.sort((a, b) => b.s - a.s); }
    }
    if (r.opp) y.opps.push(r.opp);
    y.locales.push(e.code);
  }
  y.opps.sort((a, b) => a.prio - b.prio);
  y.nbClients = Object.keys(y.clients).length;
  return y;
}
