// Lecture des FEC (format DGFiP) et calcul d'indicateurs par client et par exercice.
// Usage : node src/fec.js <dossier_racine_FEC> [sortie.json]
// Chaque sous-dossier = un code client ; chaque fichier "FEC *.txt" = un exercice.
const fs = require('fs');
const path = require('path');

const MOTS_TR = /(TICKET|TITRE|CHEQUE|CHQ).{0,6}(REST|DEJ)|EDENRED|SWILE|PLUXEE|SODEXO|BIMPLI|\bCONECS\b|APETIZ|\bUP\b|\bT\.?R\.?\b/i;
const MOTS_LIVRAISON = /UBER\s*EATS?|DELIVEROO|JUST\s*EAT|STUART/i;
const MOTS_PGE = /\bPGE\b|PRET GARANTI/i;
const MOTS_APPRENTI = /APPRENTI/i;
const MOTS_POURBOIRE = /POURBOIRE|TIPS?\b/i;

function decode(buf) {
  const utf = buf.toString('utf8');
  // Si le décodage UTF-8 produit des caractères de remplacement, le fichier est en Latin-1
  return utf.includes('�') ? buf.toString('latin1') : utf;
}

const num = (s) => {
  if (!s) return 0;
  const v = parseFloat(String(s).replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(v) ? v : 0;
};

function lireFEC(fichier) {
  return lireTexteFEC(decode(fs.readFileSync(fichier)));
}

// Lecture d'un FEC déjà décodé en texte (utilisée aussi par le navigateur : ajout d'une entreprise sur le site)
function lireTexteFEC(txt) {
  const lignes = txt.split(/\r?\n/).filter((l) => l.trim());
  if (lignes.length < 2) throw new Error('fichier vide ou sans écriture');
  const entete = lignes[0].replace(/^﻿/, '');
  const sep = entete.includes('\t') ? '\t' : '|';
  const cols = entete.split(sep).map((c) => c.trim());
  const i = (nom) => cols.findIndex((c) => c.toLowerCase() === nom.toLowerCase());
  if (i('CompteNum') < 0 || (i('Debit') < 0 && i('Montant') < 0)) throw new Error('colonnes CompteNum et Debit/Credit introuvables : ce n\'est pas un FEC');
  const idx = {
    journal: i('JournalCode'), date: i('EcritureDate'), compte: i('CompteNum'), lib: i('EcritureLib'),
    aux: i('CompAuxNum'), auxLib: i('CompAuxLib'), debit: i('Debit'), credit: i('Credit'),
    montant: i('Montant'), sens: i('Sens'),
  };
  const out = [];
  for (let k = 1; k < lignes.length; k++) {
    const c = lignes[k].split(sep);
    let d = num(c[idx.debit]), cr = num(c[idx.credit]);
    // Variante du format : colonnes Montant + Sens (D/C)
    if (idx.debit < 0 && idx.montant >= 0) {
      const m = num(c[idx.montant]);
      const s = (c[idx.sens] || '').trim().toUpperCase();
      d = s === 'D' || s === '+1' ? m : 0; cr = s === 'C' || s === '-1' ? m : 0;
    }
    out.push({
      j: (c[idx.journal] || '').trim(), date: (c[idx.date] || '').trim(), compte: (c[idx.compte] || '').trim(),
      lib: ((c[idx.lib] || '') + ' ' + (c[idx.auxLib] || '')).trim(), aux: (c[idx.aux] || '').trim(), d, cr,
    });
  }
  return out;
}

function indicateurs(lignes) {
  const r = { ca: 0, achatsConso: 0, chargesExt: 0, impotsTaxes: 0, salaires: 0, chargesSociales: 0, subventions: 0,
    produits: 0, charges: 0, treso: 0, emprunts: 0, capitauxPropres: 0, dettesFiscSoc: 0, investissements: 0,
    loyers: 0, energie: 0, interim: 0, encaissementsTR: 0, commissionsLivraison: 0, pge: false, apprentis: false,
    pourboires: false, clientsB2B: new Set(), ventesB2B: 0, dateMin: '99999999', dateMax: '00000000', tresoOuv: 0, mois: {}, semaines: {} };
  // Lundi de la semaine d'une date AAAAMMJJ (clé des flux hebdomadaires), avec un cache par date
  const lundis = new Map();
  const lundi = (d) => {
    if (!lundis.has(d)) {
      const t = new Date(Date.UTC(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6, 8)));
      t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7));
      lundis.set(d, t.toISOString().slice(0, 10).replace(/-/g, ''));
    }
    return lundis.get(d);
  };
  for (const l of lignes) {
    const c = l.compte, solde = l.cr - l.d; // solde créditeur
    const an = /^(AN|RAN|ANO|OUV)/i.test(l.j);
    if (!an && l.date) { if (l.date < r.dateMin) r.dateMin = l.date; if (l.date > r.dateMax) r.dateMax = l.date; }
    // Série mensuelle (prévision de trésorerie) : flux de trésorerie (51, 53), CA et charges décaissables par mois
    if ((c.startsWith('51') || c.startsWith('53')) && an) r.tresoOuv += l.d - l.cr;
    if (!an && /^\d{8}$/.test(l.date)) {
      const mm = (r.mois[l.date.slice(0, 6)] = r.mois[l.date.slice(0, 6)] || { flux: 0, ca: 0, charges: 0 });
      if (c.startsWith('51') || c.startsWith('53')) { mm.flux += l.d - l.cr; const k = lundi(l.date); r.semaines[k] = (r.semaines[k] || 0) + l.d - l.cr; }
      if (c.startsWith('70')) mm.ca += solde;
      if (/^6[0-4]/.test(c)) mm.charges -= solde;
    }
    if (c.startsWith('70')) r.ca += solde;
    if (c.startsWith('60')) r.achatsConso -= solde;
    if (c.startsWith('6061')) r.energie -= solde;
    if (c.startsWith('61') || c.startsWith('62')) r.chargesExt -= solde;
    if (c.startsWith('613')) r.loyers -= solde;
    if (c.startsWith('621')) r.interim -= solde;
    if (c.startsWith('63')) r.impotsTaxes -= solde;
    if (c.startsWith('641') || c.startsWith('644')) r.salaires -= solde;
    if (c.startsWith('645') || c.startsWith('646') || c.startsWith('647') || c.startsWith('648')) r.chargesSociales -= solde;
    if (c.startsWith('74')) r.subventions += solde;
    if (c.startsWith('7')) r.produits += solde;
    if (c.startsWith('6')) r.charges -= solde;
    if (c.startsWith('51') || c.startsWith('53')) r.treso -= solde;
    if (c.startsWith('164')) r.emprunts += solde;
    if (/^1[0-3]/.test(c)) r.capitauxPropres += solde;
    if (c.startsWith('43') || c.startsWith('44')) r.dettesFiscSoc += solde;
    if (!an && /^2[0-3]/.test(c)) r.investissements += l.d;
    if (!an && (c.startsWith('51') || c.startsWith('53') || c.startsWith('58') || c.startsWith('411')) && MOTS_TR.test(l.lib)) r.encaissementsTR += l.d;
    if (!an && c.startsWith('6') && MOTS_LIVRAISON.test(l.lib)) r.commissionsLivraison += l.d;
    if (MOTS_PGE.test(l.lib)) r.pge = true;
    if (c.startsWith('64') && MOTS_APPRENTI.test(l.lib)) r.apprentis = true;
    if (MOTS_POURBOIRE.test(l.lib)) r.pourboires = true;
    if (!an && c.startsWith('411') && l.aux && l.d > 0) { r.clientsB2B.add(l.aux); r.ventesB2B += l.d; }
  }
  const arr = (x) => Math.round(x);
  const masse = r.salaires + r.chargesSociales;
  const vaEbe = r.ca + r.subventions - r.achatsConso - r.chargesExt - r.impotsTaxes - masse;
  const jour = (d) => new Date(`${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`);
  const duree = r.dateMax > r.dateMin ? Math.round((jour(r.dateMax) - jour(r.dateMin)) / 864e5) + 1 : null;
  return {
    debut: r.dateMin, fin: r.dateMax, dureeJours: duree, partiel: duree !== null && duree < 330, ca: arr(r.ca), achatsConso: arr(r.achatsConso), chargesExternes: arr(r.chargesExt),
    loyers: arr(r.loyers), energie: arr(r.energie), interim: arr(r.interim), salaires: arr(r.salaires),
    chargesSociales: arr(r.chargesSociales), masseSalariale: arr(masse), ebe: arr(vaEbe), resultat: arr(r.produits - r.charges),
    tresorerieFin: arr(r.treso), tresorerieOuverture: arr(r.tresoOuv),
    mensuel: Object.keys(r.mois).sort().map((m) => ({ m, flux: arr(r.mois[m].flux), ca: arr(r.mois[m].ca), charges: arr(r.mois[m].charges) })),
    hebdo: Object.keys(r.semaines).sort().map((s) => ({ s, flux: arr(r.semaines[s]) })), emprunts: arr(r.emprunts), capitauxPropres: arr(r.capitauxPropres),
    dettesFiscalesSociales: arr(r.dettesFiscSoc), investissements: arr(r.investissements),
    encaissementsTitresRestaurant: arr(r.encaissementsTR), commissionsLivraison: arr(r.commissionsLivraison),
    nbClientsB2B: r.clientsB2B.size, ventesB2B: arr(r.ventesB2B), pge: r.pge, apprentis: r.apprentis, pourboires: r.pourboires,
    // Ratios utiles au scoring
    tauxMatiere: r.ca ? +(r.achatsConso / r.ca).toFixed(3) : null,
    tauxMasseSalariale: r.ca ? +(masse / r.ca).toFixed(3) : null,
    tauxEbe: r.ca ? +(vaEbe / r.ca).toFixed(3) : null,
    etpEstimes: +(r.salaires / 23000).toFixed(1), // ordre de grandeur : salaire brut annuel moyen ~ SMIC chargé hors cotisations
  };
}

// Exercices d'un client dans l'ordre chronologique, sans doublon (même fichier exporté deux fois sous deux noms)
function trierExercices(exercices) {
  const tries = [...exercices].sort((a, b) => (a.fin || '').localeCompare(b.fin || ''));
  const vus = new Set();
  return tries.filter((e) => {
    const cle = `${e.debut}-${e.fin}-${e.ca}-${e.resultat}`;
    if (vus.has(cle)) return false; vus.add(cle); return true;
  });
}

function main() {
  const racine = process.argv[2];
  const sortie = process.argv[3];
  if (!racine) { console.error('Usage : node src/fec.js <dossier_FEC> [sortie.json]'); process.exit(1); }
  const res = {};
  for (const dossier of fs.readdirSync(racine).sort()) {
    const p = path.join(racine, dossier);
    if (!/^\d{6}$/.test(dossier) || !fs.statSync(p).isDirectory()) continue;
    const exercices = [];
    for (const f of fs.readdirSync(p).filter((f) => /^FEC.*\.txt$/i.test(f))) {
      try { exercices.push({ fichier: f, ...indicateurs(lireFEC(path.join(p, f))) }); }
      catch (e) { exercices.push({ fichier: f, erreur: e.message }); }
    }
    res[dossier] = trierExercices(exercices);
  }
  const json = JSON.stringify(res, null, 1);
  if (sortie) fs.writeFileSync(sortie, json); else process.stdout.write(json);
}

if (require.main === module) main();
module.exports = { lireFEC, lireTexteFEC, indicateurs, trierExercices, decode };
