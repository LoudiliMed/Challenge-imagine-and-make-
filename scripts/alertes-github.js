#!/usr/bin/env node
// Publie les alertes de out/alertes.json en « issues » GitHub (une par alerte, jamais deux fois).
// GitHub envoie alors un e-mail aux personnes assignées et abonnées au dépôt.
// Variables fournies par GitHub Actions : GITHUB_TOKEN, GITHUB_REPOSITORY, GITHUB_REPOSITORY_OWNER.
// Sans GITHUB_TOKEN : affiche seulement ce qui serait publié.
const fs = require('fs');
const path = require('path');

const alertes = JSON.parse(fs.readFileSync(path.join(__dirname, '../out/alertes.json'), 'utf8'));
const { GITHUB_TOKEN: jeton, GITHUB_REPOSITORY: depot, GITHUB_REPOSITORY_OWNER: proprietaire } = process.env;
const ETIQUETTE = 'alerte-veille';
const dateFr = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
const titreDe = (a) => `[Alerte] ${a.date ? dateFr(a.date) + ' : ' : ''}${a.titre}`.slice(0, 250);
const corpsDe = (a) => [
  `**À faire :** ${a.action || 'À qualifier par le pôle.'}`,
  a.date ? `**Échéance :** ${dateFr(a.date)}` : '',
  `**Pôles :** ${a.poles.join(', ') || 'à définir'}`,
  `**Clients concernés (${a.clients.length}) :** ${a.clients.join(', ')}`,
  `**Source :** ${a.source.nom || ''}${a.source.reference ? ' — ' + a.source.reference : ''}${a.source.url ? '\n' + a.source.url : ''}`,
  depot ? `\nNote complète : https://${depot.split('/')[0].toLowerCase()}.github.io/${depot.split('/')[1]}/` : '',
  '\nFermer cette issue une fois l\'action faite.',
].filter(Boolean).join('\n');

async function api(chemin, options = {}) {
  const rep = await fetch(`https://api.github.com/repos/${depot}${chemin}`, {
    ...options,
    headers: { Authorization: `Bearer ${jeton}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
  });
  if (!rep.ok && rep.status !== 422) throw new Error(`${chemin} : HTTP ${rep.status} ${await rep.text()}`);
  return rep.status === 204 ? null : rep.json();
}

(async () => {
  if (!alertes.length) return console.log('Aucune alerte.');
  if (!jeton || !depot) {
    console.log('Mode test (pas de GITHUB_TOKEN) :');
    for (const a of alertes) console.log(`\n--- ${titreDe(a)}\n${corpsDe(a)}`);
    return;
  }
  await api('/labels', { method: 'POST', body: JSON.stringify({ name: ETIQUETTE, color: 'c8371e', description: 'Alerte de veille à traiter' }) });
  const existantes = await api(`/issues?labels=${ETIQUETTE}&state=all&per_page=100`);
  const deja = new Set(existantes.map((i) => i.title));
  let n = 0;
  for (const a of alertes) {
    const titre = titreDe(a);
    if (deja.has(titre)) continue;
    await api('/issues', { method: 'POST', body: JSON.stringify({ title: titre, body: corpsDe(a), labels: [ETIQUETTE], assignees: proprietaire ? [proprietaire] : [] }) });
    n++;
  }
  console.log(`${n} nouvelle(s) alerte(s) publiée(s), ${alertes.length - n} déjà connue(s).`);
})().catch((e) => { console.error(e.message); process.exit(1); });
