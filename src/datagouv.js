// Angle économique à partir de data.gouv.fr.
// 1. API Recherche d'entreprises (service référencé sur data.gouv.fr, données Sirene/RNE) :
//    nombre d'entreprises actives et fermées par code NAF sur le territoire du cabinet.
//    L'historique est conservé d'une semaine à l'autre pour mesurer l'évolution du parc.
// 2. Catalogue data.gouv.fr (API v1) : jeux de données récents liés aux secteurs suivis.
// Les mêmes données sont accessibles dans Claude via le serveur MCP officiel https://mcp.data.gouv.fr/mcp.
const fs = require('fs');
const path = require('path');

const API_ENTREPRISES = 'https://recherche-entreprises.api.gouv.fr/search';
const API_CATALOGUE = 'https://www.data.gouv.fr/api/1/datasets/';
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const nafPoint = (naf) => `${naf.slice(0, 2)}.${naf.slice(2)}`; // 5610A -> 56.10A

async function compter(naf, etat, departement) {
  const url = `${API_ENTREPRISES}?activite_principale=${nafPoint(naf)}&etat_administratif=${etat}${departement ? `&departement=${departement}` : ''}&per_page=1`;
  const rep = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!rep.ok) throw new Error(`HTTP ${rep.status}`);
  const n = (await rep.json()).total_results;
  return { n, plafond: n >= 10000 }; // l'API plafonne le décompte à 10 000
}

async function catalogue(q) {
  const rep = await fetch(`${API_CATALOGUE}?q=${encodeURIComponent(q)}&page_size=3&sort=-last_update`, { signal: AbortSignal.timeout(15000) });
  if (!rep.ok) throw new Error(`HTTP ${rep.status}`);
  return (await rep.json()).data.map((d) => ({ titre: d.title, url: d.page, maj: (d.last_update || '').slice(0, 10), producteur: d.organization ? d.organization.name : '' }));
}

async function collecterDataGouv(racine, { secteurs, dateRef }) {
  const cfg = JSON.parse(fs.readFileSync(path.join(racine, 'config/sources.json'), 'utf8')).datagouv;
  const fHist = path.join(racine, 'data/datagouv_historique.json');
  const hist = fs.existsSync(fHist) ? JSON.parse(fs.readFileSync(fHist, 'utf8')) : [];
  const journal = [];
  const jour = dateRef.toISOString().slice(0, 10);

  // 1. Parc d'entreprises par NAF
  const releve = { date: jour, departement: cfg.departement, naf: {} };
  for (const naf of cfg.nafs) {
    try {
      const a = await compter(naf, 'A', cfg.departement); await pause(250);
      const c = await compter(naf, 'C', cfg.departement); await pause(250);
      releve.naf[naf] = { actives: a.n, fermees: c.n, plafond: a.plafond || c.plafond };
    } catch (e) { journal.push({ source: `data.gouv – Recherche d'entreprises ${naf}`, statut: 'échec', erreur: e.message }); }
  }
  const nbOk = Object.keys(releve.naf).length;
  if (nbOk) {
    journal.push({ source: "data.gouv – API Recherche d'entreprises", statut: 'ok', nouveaux: nbOk });
    fs.writeFileSync(fHist, JSON.stringify([...hist.filter((h) => h.date !== jour), releve], null, 1));
  }
  const precedent = hist.filter((h) => h.date < jour && h.departement === cfg.departement).pop();

  // 2. Catalogue
  const jeux = [];
  for (const q of cfg.requetesCatalogue) {
    try { jeux.push(...(await catalogue(q))); await pause(250); journal.push({ source: `data.gouv – catalogue « ${q} »`, statut: 'ok', nouveaux: 0 }); }
    catch (e) { journal.push({ source: `data.gouv – catalogue « ${q} »`, statut: 'échec', erreur: e.message }); }
  }

  if (!nbOk && !jeux.length) return { items: [], journal };

  // 3. Fiche « économique » de la semaine
  const lib = Object.fromEntries(secteurs.map((s) => [s.naf, s.libelle]));
  const lignes = Object.entries(releve.naf).map(([naf, v]) => {
    const p = precedent && precedent.naf[naf];
    const evol = p ? ` (${v.actives - p.actives >= 0 ? '+' : ''}${v.actives - p.actives} depuis le ${precedent.date})` : '';
    return `${lib[naf] || naf} : ${v.plafond ? '10 000 ou plus' : v.actives.toLocaleString('fr-FR')} entreprises actives${evol}, ${v.fermees == null ? 'fermées non relevées' : v.fermees.toLocaleString('fr-FR') + ' fermées au total'}`;
  });
  const vusJeux = new Set();
  const jeuxUniques = jeux.filter((j) => !vusJeux.has(j.url) && vusJeux.add(j.url)).slice(0, 6);
  const item = {
    id: `datagouv-parc-${cfg.departement}-${jour}`,
    titre: `Parc d'entreprises de la restauration dans le département ${cfg.departement} (data.gouv.fr)`,
    source: { nom: "data.gouv.fr – API Recherche d'entreprises (Sirene / RNE)", reference: `Relevé du ${jour}`, url: 'https://recherche-entreprises.api.gouv.fr' },
    datePublication: jour, statut: 'conjoncture', importance: 1,
    secteurs: Object.keys(releve.naf), poles: { comptabilite: 0.5, juridique: 0.3 },
    dateApplication: null,
    angles: {
      economique: `${lignes.join(' ; ')}.${precedent ? '' : ' Premier relevé : l\'évolution du parc sera calculée à partir de la semaine prochaine.'}${jeuxUniques.length ? ` Jeux de données récents à exploiter : ${jeuxUniques.map((j) => `${j.titre} (${j.producteur}, mis à jour le ${j.maj})`).join(' ; ')}.` : ''}`,
      fiscal: 'Aucun.', social: 'Aucun.',
      juridique: 'Les fermetures recensées incluent cessations volontaires et liquidations.',
      dateApplication: 'Sans objet.',
    },
    action: 'Comparer l\'évolution du parc local à celle du portefeuille ; repérer les reprises de fonds possibles.',
    declencheurs: ['transmission', 'difficulte'],
    liens: jeuxUniques,
  };
  return { items: [item], journal };
}

module.exports = { collecterDataGouv };
