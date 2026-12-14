// Détection d'opportunités : croisement (actualité de la semaine) x (signal tiré des FEC du client).
// Chaque règle renvoie une mission (existante ou nouvelle) et une amorce de proposition commerciale.

const eur = (n) => `${Math.round(n).toLocaleString('fr-FR')} €`;
const SEUIL_PISTE = 45;   // pertinence minimale d'une piste
const MAX_PISTES = 3;     // pistes retenues par client

const pct = (x) => `${(x * 100).toFixed(1).replace('.', ',')} %`;

const REGLES = [
  {
    id: 'titres-restaurant', nature: 'favorable', force: (p) => p.declencheurs.titres_restaurant, item: 'titres-restaurant-reforme', pole: 'comptabilite', type: 'nouvelle',
    mission: 'Passage aux titres-restaurant 100 % dématérialisés : rapprochement des encaissements, revue des commissions et des délais de remboursement',
    test: (p) => p.partTitresRestaurant >= 0.02,
    signal: (p) => `Encaissements identifiés en titres-restaurant : environ ${pct(p.partTitresRestaurant)} du CA`,
    amorce: (p) => `La réforme des titres-restaurant prévoit la fin du papier en 2027. Vos encaissements en titres représentent environ ${pct(p.partTitresRestaurant)} de votre chiffre d'affaires. Nous vous proposons de cartographier vos émetteurs, de comparer les commissions et de mettre en place un rapprochement automatique des remboursements, pour un forfait fixe.`,
  },
  {
    id: 'facturation-b2b', nature: 'favorable', force: (p) => p.declencheurs.b2b, item: 'facturation-electronique', pole: 'comptabilite', type: 'nouvelle',
    mission: 'Mise en conformité facturation électronique (émission B2B) : choix de la plateforme agréée, paramétrage, formation',
    test: (p) => p.declencheurs.b2b >= 0.5,
    signal: (p) => `${p.nbClientsB2B} clients professionnels facturés sur le dernier exercice (${p.libelleNaf})`,
    amorce: (p) => `À partir du 1er septembre 2027, vos factures aux clients professionnels devront être émises par une plateforme agréée. Avec ${p.nbClientsB2B} clients professionnels facturés l'an dernier, vous êtes directement concerné. Nous proposons un accompagnement en trois étapes : choix de la plateforme, paramétrage de vos modèles de facture, test sur un mois réel avant l'échéance.`,
  },
  {
    id: 'e-reporting-caisse', nature: 'favorable', force: () => 0, item: 'facturation-electronique', pole: 'fiscal', type: 'nouvelle',
    mission: 'Diagnostic e-reporting des ventes en caisse (B2C) et des données de paiement',
    test: (p) => p.declencheurs.b2c === 1 && p.ca >= 500000,
    signal: (p) => `Ventes aux particuliers : CA annuel de ${eur(p.ca)} concerné par l'e-reporting`,
    amorce: (p) => `Vos ventes aux particuliers devront être déclarées par e-reporting à partir de septembre 2027. Nous vérifions que votre logiciel de caisse produit les données attendues et nous chiffrons, le cas échéant, l'adaptation nécessaire.`,
  },
  {
    id: 'cession-reprise', nature: 'favorable', force: (p) => p.declencheurs.transmission, item: 'plf2027-pacte-papin', pole: 'fiscal', type: 'existante',
    mission: 'Évaluation du fonds ou des titres et préparation de la transmission (simulation des droits à 0,1 %, abattement dirigeant)',
    test: (p) => p.declencheurs.transmission >= 0.8 && p.ca >= 300000,
    signal: (p) => `${p.anciennete} ans d'historique, résultat cumulé de ${eur(p.resultatCumule)}, CA de ${eur(p.ca)}`,
    amorce: (p) => `Le projet de loi de finances pour 2027 réduirait fortement le coût des reprises de PME réalisées entre 2027 et 2029, en particulier lorsque les salariés rachètent. Si une transmission est envisagée à moyen terme, nous vous proposons une évaluation de votre entreprise et une simulation chiffrée du gain pour le cédant et le repreneur.`,
  },
  {
    id: 'revue-paie-hcr', nature: 'favorable', force: (p) => p.declencheurs.masse_salariale, item: 'hcr-grille-nov-2026', pole: 'social_paie', type: 'existante',
    mission: 'Audit de paie : nouvelle grille HCR, SMIC du 1er décembre, nouveau bulletin 2027',
    test: (p) => String(p.ccn).includes('HCR') && p.tauxMasse >= 0.3,
    signal: (p) => `Masse salariale à ${pct(p.tauxMasse)} du CA (${p.etp} ETP estimés), convention HCR`,
    amorce: (p) => `Trois changements touchent vos paies en deux mois : la grille HCR de novembre, la hausse du SMIC de décembre et le nouveau bulletin obligatoire en janvier. Votre masse salariale représente ${pct(p.tauxMasse)} de votre chiffre d'affaires. Nous proposons un contrôle complet des taux, des rappels éventuels et du paramétrage 2027.`,
  },
  {
    id: 'revue-paie-smic', nature: 'favorable', force: (p) => p.declencheurs.masse_salariale, item: 'smic-dec-2026', pole: 'social_paie', type: 'existante',
    mission: 'Simulation du coût salarial 2027 (SMIC, PASS, bulletin rénové) et mise à jour du budget',
    test: (p) => !String(p.ccn).includes('HCR') && p.tauxMasse >= 0.3,
    signal: (p) => `Masse salariale à ${pct(p.tauxMasse)} du CA, ${p.etp} ETP estimés`,
    amorce: (p) => `La hausse du SMIC du 1er décembre augmente directement votre coût horaire. Nous chiffrons l'impact sur 2027 et ajustons votre budget et vos prix de vente en conséquence.`,
  },
  {
    id: 'prime-transport', nature: 'favorable', force: (p) => Math.min(1, p.etp / 10), item: 'prime-transport-2026', pole: 'social_paie', type: 'existante',
    mission: 'Optimisation de la rémunération de fin d\'année : prime transport exonérée jusqu\'à 1 000 € (2026)',
    test: (p) => p.etp >= 2,
    signal: (p) => `${p.etp} ETP estimés : leviers de rémunération nette à coût réduit`,
    amorce: (p) => `Pour 2026 seulement, la prime transport peut être exonérée de cotisations jusqu'à 1 000 € par salarié. Décision à prendre avant la paie de décembre : nous chiffrons le coût et le gain net pour vos salariés.`,
  },
  {
    id: 'apprentissage', nature: 'favorable', force: (p) => p.declencheurs.croissance, item: 'aide-apprentissage', pole: 'social_paie', type: 'existante',
    mission: 'Recrutement aidé : apprentissage (aide de l\'État) et contrat type',
    test: (p) => p.declencheurs.croissance >= 0.3 && p.etp >= 1,
    signal: (p) => `CA en hausse de ${pct(p.croissance)} sur un an`,
    amorce: (p) => `Votre activité progresse de ${pct(p.croissance)} sur un an. Un contrat d'apprentissage qui démarre avant le 1er janvier 2027 ouvre encore droit à l'aide de l'État. Nous préparons le contrat et la demande d'aide.`,
  },
  {
    id: 'financement-croissance', nature: 'favorable', force: (p) => p.declencheurs.croissance, item: 'rapide-parts-de-marche', pole: 'comptabilite', type: 'existante',
    mission: 'Prévisionnel et dossier de financement (développement, nouvel établissement)',
    test: (p) => p.croissance !== null && p.croissance >= 0.25 && p.tauxEbe > 0,
    signal: (p) => `CA de ${eur(p.caPrecedent)} à ${eur(p.ca)} (+${pct(p.croissance)}), EBE positif`,
    amorce: (p) => `Votre chiffre d'affaires a progressé de ${pct(p.croissance)} en un an avec un EBE positif. C'est le bon moment pour structurer un prévisionnel et préparer un dossier bancaire si vous envisagez un nouvel investissement ou un second point de vente.`,
  },
  {
    id: 'prevention', nature: 'alerte', force: (p) => p.declencheurs.difficulte, item: 'defaillances-chr', pole: 'comptabilite', type: 'existante',
    mission: 'Prévention des difficultés : prévisionnel de trésorerie à 13 semaines, plan d\'action, échéanciers fiscaux et sociaux',
    test: (p) => p.declencheurs.difficulte >= 0.6,
    signal: (p) => `EBE ${p.ebe < 0 ? 'négatif' : 'positif'} (${eur(p.ebe)})${p.croissance !== null ? `, CA ${p.croissance >= 0 ? '+' : ''}${pct(p.croissance)} sur un an` : ''}`,
    amorce: (p) => `Les défaillances progressent dans la restauration et la plupart aboutissent directement à une liquidation. Vos derniers comptes montrent des signaux d'alerte. Nous vous proposons un point de trésorerie à 13 semaines et un plan d'action chiffré, avant que la situation ne se tende.`,
  },
  {
    id: 'livraison', nature: 'favorable', force: (p) => p.declencheurs.livraison, item: 'livreurs-travail-dissimule', pole: 'droit_social', type: 'nouvelle',
    mission: 'Analyse du canal livraison : rentabilité après commissions et sécurisation du recours aux livreurs',
    test: (p) => p.commissionsLivraison > 0,
    signal: (p) => `Commissions de plateformes de livraison relevées : ${eur(p.commissionsLivraison)} sur deux exercices`,
    amorce: (p) => `La livraison représente une part de votre activité (${eur(p.commissionsLivraison)} de commissions sur deux ans). Nous calculons la marge réelle de ce canal et vérifions que votre organisation ne vous expose pas à un risque de requalification, à la lumière d'une décision récente de la Cour de cassation.`,
  },
  {
    id: 'audit-bail', nature: 'favorable', force: (p) => p.declencheurs.loyer, item: 'bail-clause-indexation', pole: 'juridique', type: 'nouvelle',
    mission: 'Audit du bail commercial (clauses d\'indexation et de révision)',
    test: (p) => p.partLoyer >= 0.08,
    signal: (p) => `Loyers à ${pct(p.partLoyer)} du CA`,
    amorce: (p) => `Votre loyer représente ${pct(p.partLoyer)} de votre chiffre d'affaires. La Cour de cassation vient d'écarter une clause d'augmentation automatique sans plafond. Nous relisons votre bail et chiffrons ce que vous pourriez récupérer ou renégocier.`,
  },
  {
    id: 'pourboires', nature: 'favorable', force: (p) => Math.min(1, p.etp / 10), item: 'pourboires-2028', pole: 'social_paie', type: 'nouvelle',
    mission: 'Mise en place du reversement des pourboires par carte bancaire (exonéré jusqu\'en 2028)',
    test: (p) => p.declencheurs.service_a_table === 1 && p.etp >= 2,
    signal: (p) => `Service à table (${p.libelleNaf}), ${p.etp} ETP estimés`,
    amorce: (p) => `Les pourboires restent exonérés d'impôt et de cotisations jusqu'à fin 2028, y compris lorsqu'ils sont payés par carte puis reversés. Nous mettons en place une procédure simple de collecte et de reversement en paie : un argument concret pour recruter.`,
  },
];

function detecter(profils, matrice) {
  const res = [];
  for (const p of profils) {
    if (!p.exploitable) continue;
    const opps = [];
    for (const r of REGLES) {
      if (!r.test(p)) continue;
      const scoreItem = (matrice[r.item] && matrice[r.item][p.code]) ? matrice[r.item][p.code].score : 0;
      // Pertinence de la piste = score de l'actualité pondéré par la force du signal FEC (de 50 % à 100 %)
      const pert = Math.round(scoreItem * (0.5 + 0.5 * r.force(p)));
      if (pert < SEUIL_PISTE) continue;
      opps.push({ regle: r.id, item: r.item, pole: r.pole, type: r.type, nature: r.nature, mission: r.mission, signal: r.signal(p), amorce: r.amorce(p), pertinence: pert });
    }
    if (!opps.length) continue;
    opps.sort((a, b) => b.pertinence - a.pertinence);
    opps.splice(MAX_PISTES);
    // Score client : piste favorable principale + 15 % des suivantes. Les alertes sont classées à part.
    const fav = opps.filter((o) => o.nature === 'favorable');
    const base = fav.length ? fav : opps;
    const score = Math.round(base[0].pertinence + 0.15 * base.slice(1).reduce((s, o) => s + o.pertinence, 0));
    const categorie = fav.length ? 'favorable' : 'alerte';
    const priorite = score >= 70 ? 1 : score >= 55 ? 2 : 3;
    res.push({ code: p.code, naf: p.naf, libelleNaf: p.libelleNaf, ca: p.ca, croissance: p.croissance, score, categorie, priorite,
      alerte: opps.some((o) => o.nature === 'alerte'), opportunites: opps });
  }
  return res.sort((a, b) => b.score - a.score);
}

module.exports = { detecter, REGLES };
