#!/usr/bin/env node
// Import d'une entreprise depuis Pennylane : demande un export FEC par exercice à l'API Pennylane (v2),
// le lit en mémoire avec les règles de src/fec.js, et ajoute ses agrégats aux données de la semaine.
// Le FEC brut n'est jamais écrit sur le disque ni publié : seuls les totaux par exercice sont gardés.
//
// Variables d'environnement (secrets GitHub dans le workflow, jamais dans le dépôt) :
//   PENNYLANE_API_KEY     jeton API de l'entreprise (obligatoire ; sans lui, le script ne fait rien)
//   PENNYLANE_CODE        code dossier à donner à l'entreprise sur le site (défaut : PL0001)
//   PENNYLANE_NAF         code NAF de l'entreprise, parmi config/secteurs.json (défaut : 5610A)
//   PENNYLANE_EXERCICES   exercices à exporter, "AAAA-MM-JJ:AAAA-MM-JJ" séparés par des virgules
//                         (défaut : les 3 dernières années civiles closes)
//   PENNYLANE_COMPANY_ID  identifiant de l'entreprise, seulement avec un jeton de cabinet
// Documentation : https://pennylane.readme.io/reference/exportfec
const fs = require('fs');
const path = require('path');
const { lireTexteFEC, indicateurs, trierExercices, decode, controler } = require('../src/fec');

const R = path.join(__dirname, '..');
const API = 'https://app.pennylane.com/api/external/v2';
const jeton = process.env.PENNYLANE_API_KEY;
const code = process.env.PENNYLANE_CODE || 'PL0001';
const naf = process.env.PENNYLANE_NAF || '5610A';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

function exercicesDemandes() {
  if (process.env.PENNYLANE_EXERCICES) return process.env.PENNYLANE_EXERCICES.split(',').map((x) => x.trim().split(':'));
  const an = new Date().getUTCFullYear();
  return [3, 2, 1].map((k) => [`${an - k}-01-01`, `${an - k}-12-31`]);
}

async function appel(methode, chemin, corps) {
  const r = await fetch(API + chemin, {
    method: methode,
    headers: { Authorization: `Bearer ${jeton}`, Accept: 'application/json', 'Content-Type': 'application/json',
      ...(process.env.PENNYLANE_COMPANY_ID ? { 'X-Company-Id': process.env.PENNYLANE_COMPANY_ID } : {}) },
    body: corps ? JSON.stringify(corps) : undefined,
  });
  if (!r.ok) throw new Error(`${methode} ${chemin} : HTTP ${r.status}${r.status === 401 ? ' (jeton invalide)' : r.status === 403 ? ' (droit exports:fec manquant)' : ''}`);
  return r.json();
}

// Un export FEC : création, attente qu'il soit prêt (au plus 2 minutes), téléchargement en mémoire
async function exporterFEC(debut, fin) {
  let ex = await appel('POST', '/exports/fecs', { period_start: debut, period_end: fin });
  for (let i = 0; i < 40 && ex.status === 'pending'; i++) { await attendre(3000); ex = await appel('GET', `/exports/fecs/${ex.id}`); }
  if (ex.status !== 'ready' || !ex.file_url) throw new Error(`export ${debut} → ${fin} : ${ex.status}`);
  const f = await fetch(ex.file_url); // lien valable 30 minutes
  if (!f.ok) throw new Error(`téléchargement du FEC : HTTP ${f.status}`);
  return decode(Buffer.from(await f.arrayBuffer()));
}

(async () => {
  if (!jeton) { console.log('Pennylane : pas de PENNYLANE_API_KEY, import ignoré.'); return; }
  const lus = [];
  for (const [debut, fin] of exercicesDemandes()) {
    try {
      const txt = await exporterFEC(debut, fin);
      lus.push({ fichier: `Pennylane ${debut} ${fin}`, ...indicateurs(lireTexteFEC(txt)), qualite: controler(txt) });
      console.log(`Pennylane : exercice ${debut} → ${fin} lu.`);
    } catch (e) { console.log(`Pennylane : ${e.message}`); }
  }
  if (!lus.length) { console.log('Pennylane : aucun exercice importé.'); return; }
  const { secteurs } = JSON.parse(fs.readFileSync(path.join(R, 'config/secteurs.json'), 'utf8'));
  const s = secteurs.find((x) => x.naf === naf) || secteurs[0];
  const fClients = path.join(R, 'data/clients.json'), fFec = path.join(R, 'data/indicateurs_fec.json');
  const clients = JSON.parse(fs.readFileSync(fClients, 'utf8')).filter((c) => c.code !== code);
  clients.push({ code, naf: s.naf, libelleNaf: s.libelle, source: 'pennylane' });
  const fec = JSON.parse(fs.readFileSync(fFec, 'utf8'));
  fec[code] = trierExercices(lus);
  fs.writeFileSync(fClients, JSON.stringify(clients));
  fs.writeFileSync(fFec, JSON.stringify(fec, null, 1));
  console.log(`Pennylane : entreprise ${code} ajoutée (${fec[code].length} exercice(s)).`);
})().catch((e) => { console.log(`Pennylane : import interrompu (${e.message}).`); });
