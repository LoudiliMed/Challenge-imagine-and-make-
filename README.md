# Veille sectorielle et détection d'opportunités — restauration

Prototype de l'atelier « Imagine & Make » (STC Audit et Conseil). Il couvre toute la chaîne : collecte, synthèse, scoring de pertinence, routage, puis détection d'opportunités clients.

## Lancer

Prérequis : Node.js 18 ou plus. Aucune dépendance à installer.

```bash
node run.js                                   # édition de la semaine (veille saisie + FEC déjà analysés)
node run.js --collecte                        # ajoute la collecte automatique des flux RSS
node run.js --fec "/chemin/IMAGINE AND MAKE - Travail à faire"   # recalcule les indicateurs à partir des FEC
node run.js --datagouv                        # angle économique : données data.gouv.fr (parc d'entreprises par NAF)
ANTHROPIC_API_KEY=... node run.js --collecte  # synthèse des articles collectés par Claude (facultatif)
```

Sorties dans `out/` :

| Fichier | Contenu |
|---|---|
| `synthese_AAAA-MM-JJ.html` | Synthèse complète : à retenir, onglet par pôle, clients à signaux, matrice, méthode |
| `routage/<pôle>_AAAA-MM-JJ.html` | Courriel prêt à envoyer pour chaque pôle |
| `routage.csv` | Destinataires, objet et pièce de chaque envoi |
| `clients_signaux_favorables.csv` | Clients, missions proposées, signal FEC, amorce commerciale, source |
| `scores_clients.csv` | Score de chaque information pour chaque client |
| `profils_clients.json` | Indicateurs et déclencheurs calculés par client |

## Démarche

1. **Collecte**
   - Flux RSS : presse spécialisée via des requêtes Google Actualités par secteur, et des sources officielles.
   - Abonnements du cabinet (Lefebvre Dalloz) : lus chaque semaine et saisis dans `data/veille_semaine.json`, avec leur référence.
2. **Synthèse**
   - Chaque information est résumée selon 5 angles : économique, fiscal, social, juridique, date d'application.
   - Elle reçoit aussi un statut (en vigueur, projet, jurisprudence, conjoncture), une importance de 1 à 3 et une action pour le cabinet.
3. **Lecture des FEC** (`src/fec.js`)
   - Le script lit 140 exercices sur 30 clients : séparateur tabulation ou barre verticale, encodage Latin-1 ou UTF-8.
   - Il calcule par exercice : CA, EBE, masse salariale, achats, loyers, trésorerie, investissements, clients professionnels.
   - Il repère aussi par libellé d'écriture : les encaissements en titres-restaurant, les commissions des plateformes de livraison, les PGE et les apprentis.
4. **Profil client** (`src/profil.js`)
   - À partir du dernier exercice exploitable, le profil calcule des déclencheurs d'intensité 0 à 1.
   - Exemples : poids de la masse salariale, part des titres-restaurant, activité B2B, difficulté, croissance, potentiel de transmission, loyer, livraison, date de clôture.
5. **Scoring** (`src/scoring.js`). Score client = 100 × secteur × urgence × importance × exposition.
   - Secteur : code NAF du client, ou convention collective visée.
   - Urgence : délai avant la date d'application.
   - Exposition : déclencheur le plus fort chez le client.
6. **Routage**
   - Une information part vers un pôle si son poids pour ce pôle est d'au moins 0,5.
   - Un client est cité à partir d'un score de 40.
7. **Opportunités** (`src/opportunites.js`)
   - 13 règles croisent une actualité et un signal FEC. Chaque règle produit une mission (existante ou nouvelle) et une amorce de proposition commerciale.
   - Les clients sont classés en 3 priorités. Les clients en alerte (difficultés) forment une liste à part.

## data.gouv.fr

L'option `--datagouv` ajoute une fiche économique à la synthèse. Elle s'appuie sur deux sources :

1. **API Recherche d'entreprises** (données Sirene / RNE, service référencé sur data.gouv.fr). Pour chaque code NAF du portefeuille, l'outil compte les entreprises actives et fermées sur le territoire du cabinet, réglé sur le département 59 dans `config/sources.json`.
   - Chaque relevé est conservé dans `data/datagouv_historique.json`.
   - À partir de la deuxième semaine, la fiche indique l'évolution du parc : ouvertures moins fermetures.
2. **Catalogue data.gouv.fr**. L'outil recherche les jeux de données récents liés aux secteurs (restauration, défaillances, créations), cités dans la fiche avec leur producteur et leur date.

**Serveur MCP.** Les mêmes données sont accessibles depuis Claude par le serveur MCP officiel `https://mcp.data.gouv.fr/mcp`, à ajouter comme connecteur personnalisé. Il sert aux analyses ponctuelles. Exemple : « combien de restaurants ont fermé dans le Nord en 2026 ? ». La chaîne hebdomadaire, elle, appelle directement les API, pour tourner sans intervention.

Limite : l'API plafonne un décompte à 10 000, ce qui explique le filtre par département.

## Choix techniques

- **Node.js sans dépendance** : le cabinet n'a rien à installer ni à maintenir, et la chaîne tourne en moins de 5 secondes.
- **Paramétrage en JSON** : secteurs, pôles, destinataires, sources et veille sont dans `config/` et `data/`. Un collaborateur non développeur peut les modifier.
- **Règles explicables plutôt que modèle opaque** : chaque score et chaque piste indiquent le signal qui les a déclenchés. On peut ainsi justifier une démarche auprès du client.
- **IA en option** : si une clé API est fournie, Claude résume et classe les articles collectés. Sans clé, un classement par mots-clés prend le relais.
- **Confidentialité** : les clients sont identifiés par leur code dossier. Aucun nom de client ni de tiers issu des FEC n'est repris.

## RGPD et secret professionnel

| Point | Traitement dans l'outil |
|---|---|
| Données en entrée | Les FEC contiennent des données personnelles : noms de salariés, de clients particuliers, de fournisseurs, salaires. Les chiffres d'un entrepreneur individuel sont aussi des données personnelles. |
| Minimisation | Les libellés servent seulement à repérer des mots-clés. Seuls des agrégats annuels par dossier sont conservés : aucun nom, aucune écriture, aucun salaire individuel. |
| Pseudonymisation | Les clients sont désignés par leur code dossier, ce qui n'est pas une anonymisation. `node run.js --pseudonymiser` remplace les codes par un pseudonyme HMAC pour toute diffusion hors cabinet. Avec `VEILLE_SEL`, le pseudonyme reste stable d'une semaine à l'autre ; sans, le lien est irréversible. |
| Lieu du traitement | En local. L'option Claude n'envoie que le texte des articles de presse, jamais de donnée client. |
| Profilage | Le scoring est un profilage (art. 4 RGPD). Aucune décision automatisée : un collaborateur valide chaque démarche (art. 22 non applicable). |
| Base légale | Intérêt légitime du cabinet à proposer des missions à ses clients existants. Clients à informer (lettre de mission ou politique de confidentialité), avec droit d'opposition. |
| À la charge du cabinet | Inscription au registre des traitements (art. 30) ; conservation des sorties limitée (12 mois proposés) ; accès à `out/` réservé aux pôles destinataires ; analyse d'impact à envisager si l'outil est étendu à tout le portefeuille. |
| Secret professionnel | Les synthèses restent internes au cabinet. |

## Fréquence

- **Synthèse hebdomadaire**, le lundi.
- **Alerte immédiate** pour une mesure d'importance 3 applicable sous 30 jours.

Pourquoi ce rythme :
- Le volume utile observé est de 20 à 40 textes par semaine, et les revues de référence sont hebdomadaires.
- Un rythme mensuel ferait manquer des échéances : acompte d'IS du 15 décembre, prime transport avant la paie de décembre, aide à l'apprentissage avant le 1er janvier.

## Secteurs suivis

`config/secteurs.json` liste 10 secteurs :
- 6 sous-secteurs du portefeuille : 5610A, 5610C, 5621Z, 5629A, 5629B, 5630Z ;
- 4 secteurs voisins : cafétérias, hôtellerie, boulangerie, food trucks.

Chaque secteur est rattaché à sa convention collective la plus fréquente. Par exemple, la grille HCR ne concerne pas la restauration rapide, qui relève de l'IDCC 1501.

## Limites

- Les signaux FEC portent sur le dernier exercice disponible (2025), pas sur l'année en cours.
- Titres-restaurant et livraison sont détectés par libellés : la détection est incomplète si les libellés sont pauvres.
- L'effectif est estimé (salaires bruts / 23 000 €). La DSN donnerait l'effectif réel.
- Mesures non votées : PLF 2027 et réforme des titres-restaurant. Leur score est minoré de 15 %.
- Les pondérations sont fixées à dire d'expert. Elles sont à recaler après quelques semaines d'usage.
- Les URL des flux officiels sont à valider au premier lancement. Le journal de collecte signale chaque échec sans bloquer la chaîne.
- Qualité des FEC (détail dans l'onglet « Méthode et limites ») :
  - 2 dossiers (018292, 018403) portent une date d'écriture unique : EcritureDate non conforme ;
  - 2 exports sont en double (017313, 040621) ;
  - plusieurs exercices 2025 sont partiels (arrêtés en novembre) et ont été annualisés.

## Pistes d'évolution

- data.gouv : ajouter les créations de la semaine par NAF (stock Sirene complet) et les défaillances publiées par la Banque de France.
- Envoi automatique des courriels de `out/routage/` (SMTP ou Outlook).
- Retour des pôles (pertinent / non pertinent) pour ajuster les pondérations.
