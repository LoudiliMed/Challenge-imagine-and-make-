// Synthèse et classement des actualités collectées automatiquement.
// - Sans clé API : classement par mots-clés (pôles, secteurs, angles, date d'application).
// - Avec ANTHROPIC_API_KEY : résumé et analyse des 5 angles par Claude, source conservée.

const ANGLES = {
  economique: /chiffre d'affaires|conjoncture|défaillance|faillite|marché|fréquentation|inflation|prix|croissance|recul/i,
  fiscal: /TVA|impôt|fiscal|BOFiP|loi de finances|PLF|taxe|crédit d'impôt|suramortissement|droits de mutation/i,
  social: /SMIC|salaire|cotisation|URSSAF|paie|apprenti|titre-restaurant|titres-restaurant|pourboire|licenciement|contrat de travail|convention collective/i,
  juridique: /loi|décret|arrêté|obligation|Cass\.|bail|affichage|étiquetage|RGPD|proposition de loi|interdiction/i,
};
const MOIS = { janvier: 1, février: 2, fevrier: 2, mars: 3, avril: 4, mai: 5, juin: 6, juillet: 7, août: 8, aout: 8, septembre: 9, octobre: 10, novembre: 11, décembre: 12, decembre: 12 };

function extraireDateApplication(t) {
  const m = t.match(/(?:à compter du|à partir du|dès le|au|depuis le|entre en vigueur le)\s+(1er|\d{1,2})\s+(janvier|février|fevrier|mars|avril|mai|juin|juillet|août|aout|septembre|octobre|novembre|décembre|decembre)\s+(20\d\d)/i);
  if (!m) return null;
  const j = m[1] === '1er' ? 1 : +m[1];
  return `${m[3]}-${String(MOIS[m[2].toLowerCase()]).padStart(2, '0')}-${String(j).padStart(2, '0')}`;
}

function classerParMotsCles(item, poles, secteurs) {
  const t = `${item.titre} ${item.description}`;
  const scores = {};
  for (const p of poles) {
    const hits = p.motsCles.filter((k) => t.toLowerCase().includes(k.toLowerCase())).length;
    if (hits) scores[p.id] = Math.min(1, 0.4 + 0.3 * hits);
  }
  const sect = secteurs.filter((s) => s.motsCles.some((k) => t.toLowerCase().includes(k.toLowerCase()))).map((s) => s.naf);
  const angles = {};
  for (const [a, re] of Object.entries(ANGLES)) angles[a] = re.test(t) ? 'À qualifier (mots-clés détectés).' : 'Aucun identifié.';
  const dateApplication = extraireDateApplication(t);
  angles.dateApplication = dateApplication || 'Non précisée dans le résumé de la source.';
  const reglementaire = /décret|arrêté|loi |obligatoire|BOFiP|URSSAF/i.test(t);
  // Urgence : fraude, rappel de produit, date limite proche -> importance 3 (alerte immédiate possible)
  const urgent = /arnaque|escroquerie|fraude|faux courrier|rappel (de )?produit|rappel conso|date limite|avant le \d/i.test(t);
  return {
    ...item,
    id: `auto-${require('crypto').createHash('md5').update(item.url || item.titre).digest('hex').slice(0, 10)}`,
    resume: item.description.slice(0, 400),
    statut: reglementaire ? 'en_vigueur' : 'conjoncture',
    importance: urgent ? 3 : reglementaire ? 2 : 1,
    secteurs: sect.length ? sect : ['*'],
    poles: Object.keys(scores).length ? scores : { comptabilite: 0.3 },
    dateApplication, angles, declencheurs: [], action: 'À qualifier par le pôle destinataire.',
  };
}

async function analyserAvecClaude(item, cle) {
  const consigne = `Tu es juriste en cabinet d'expertise comptable. Analyse cette actualité pour des clients de la restauration.
Réponds en JSON strict : {"resume": "2 phrases", "economique": "", "fiscal": "", "social": "", "juridique": "", "dateApplication": "AAAA-MM-JJ ou null", "importance": 1|2|3}.
N'invente rien qui ne figure pas dans le texte ; écris "Aucun." si un angle ne s'applique pas.
Titre : ${item.titre}
Texte : ${item.description}
Source : ${item.source.nom} ${item.url}`;
  const rep = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': cle, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: process.env.CLAUDE_MODEL || 'claude-sonnet-5-5', max_tokens: 600, messages: [{ role: 'user', content: consigne }] }),
  });
  if (!rep.ok) throw new Error(`API ${rep.status}`);
  const json = JSON.parse((await rep.json()).content[0].text.match(/\{[\s\S]*\}/)[0]);
  return json;
}

async function analyser(itemsAuto, poles, secteurs) {
  const cle = process.env.ANTHROPIC_API_KEY;
  const out = [];
  for (const it of itemsAuto) {
    const c = classerParMotsCles(it, poles, secteurs);
    if (cle) {
      try {
        const a = await analyserAvecClaude(it, cle);
        c.resume = a.resume; c.importance = a.importance || c.importance;
        c.dateApplication = a.dateApplication && a.dateApplication !== 'null' ? a.dateApplication : c.dateApplication;
        c.angles = { economique: a.economique, fiscal: a.fiscal, social: a.social, juridique: a.juridique, dateApplication: c.dateApplication || 'Non précisée.' };
        c.analyseIA = true;
      } catch (e) { c.analyseIA = false; }
    }
    out.push(c);
  }
  return out;
}

module.exports = { analyser, classerParMotsCles, extraireDateApplication };
