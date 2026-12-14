// Collecte : lecture des flux RSS de config/sources.json.
// Sortie : data/collecte_auto.json (dédoublonné, cumulatif). Une source en échec est signalée sans bloquer.
const fs = require('fs');
const path = require('path');

const decodeEntites = (s) => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&amp;/g, '&');
const texte = (s) => decodeEntites(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const balise = (bloc, nom) => { const m = bloc.match(new RegExp(`<${nom}[^>]*>([\\s\\S]*?)</${nom}>`, 'i')); return m ? m[1] : ''; };

function parserRSS(xml, source) {
  const blocs = xml.match(/<item[\s>][\s\S]*?<\/item>|<entry[\s>][\s\S]*?<\/entry>/gi) || [];
  return blocs.map((b) => {
    const lienAtom = (b.match(/<link[^>]*href="([^"]+)"/i) || [])[1];
    const date = new Date(texte(balise(b, 'pubDate') || balise(b, 'updated') || balise(b, 'dc:date')));
    return {
      titre: texte(balise(b, 'title')),
      url: texte(balise(b, 'link')) || lienAtom || '',
      description: texte(balise(b, 'description') || balise(b, 'summary') || balise(b, 'content')),
      datePublication: isNaN(date) ? null : date.toISOString().slice(0, 10),
      source: { nom: source.nom, type: source.type, reference: texte(balise(b, 'source')) },
    };
  }).filter((i) => i.titre);
}

// Bruit : mots à exclure (config/sources.json > filtres.exclure) et quasi-doublons
// (même sujet repris par plusieurs médias : plus de 60 % de mots communs dans le titre).
const motsDe = (t) => new Set(t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z0-9]+/).filter((m) => m.length > 3));
function similaire(a, b) {
  const A = motsDe(a), B = motsDe(b);
  if (!A.size || !B.size) return false;
  let n = 0; for (const m of A) if (B.has(m)) n++;
  return n / Math.min(A.size, B.size) >= 0.6;
}

async function collecter(racine, { joursMax = 10, dateRef = new Date() } = {}) {
  const cfg = JSON.parse(fs.readFileSync(path.join(racine, 'config/sources.json'), 'utf8'));
  const fichier = path.join(racine, 'data/collecte_auto.json');
  const existant = fs.existsSync(fichier) ? JSON.parse(fs.readFileSync(fichier, 'utf8')) : [];
  const vus = new Set(existant.map((i) => i.url || i.titre));
  const journal = [];
  const nouveaux = [];
  const exclure = ((cfg.filtres && cfg.filtres.exclure) || []).map((m) => m.toLowerCase());
  let ignores = 0;
  const limite = new Date(dateRef.getTime() - joursMax * 864e5).toISOString().slice(0, 10);

  for (const src of cfg.rss) {
    try {
      const rep = await fetch(src.url, { headers: { 'User-Agent': 'veille-cabinet/1.0' }, signal: AbortSignal.timeout(15000) });
      if (!rep.ok) throw new Error(`HTTP ${rep.status}`);
      const items = parserRSS(await rep.text(), src).filter((i) => !i.datePublication || i.datePublication >= limite);
      let n = 0;
      for (const it of items) {
        const cle = it.url || it.titre;
        if (vus.has(cle)) continue;
        const txt = `${it.titre} ${it.description}`.toLowerCase();
        if (exclure.some((m) => txt.includes(m)) || [...existant, ...nouveaux].some((x) => similaire(x.titre, it.titre))) { ignores++; continue; }
        vus.add(cle); nouveaux.push({ ...it, auto: true }); n++;
      }
      journal.push({ source: src.nom, statut: 'ok', nouveaux: n });
    } catch (e) {
      journal.push({ source: src.nom, statut: 'échec', erreur: e.message });
    }
  }
  const tout = [...existant, ...nouveaux];
  fs.writeFileSync(fichier, JSON.stringify(tout, null, 1));
  journal.push({ source: 'Filtres (mots exclus, doublons)', statut: 'ok', nouveaux: 0, ignores });
  return { nouveaux: nouveaux.length, total: tout.length, journal };
}

module.exports = { collecter, parserRSS, similaire };
