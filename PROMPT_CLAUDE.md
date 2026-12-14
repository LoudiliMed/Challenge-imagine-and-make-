# Contexte

Je travaille sur l'atelier « Imagine & Make » (cabinet STC Audit et Conseil, École Centrale de Lille).
Sujet : un outil de veille sectorielle pour un cabinet d'expertise comptable dont les 30 clients sont des restaurants (FEC fournis, portefeuille anonymisé).

Livrables demandés :
1. Prototype fonctionnel : collecte → synthèse → scoring → routage vers les pôles.
2. Exemple réel de synthèse de veille.
3. Liste des clients à signaux favorables, avec missions et amorce de proposition commerciale.
4. Présentation courte : démarche, choix techniques, limites.

L'outil s'appelle **Prométhée** (« voir avant, agir à temps », logo : un œil dont la pupille est une flamme, `docs/logo.svg`). Le projet est dans le dossier `veille-restauration/` (dépôt git, branche main).

# Ce que fait l'outil

Node.js, sans dépendance. Lancer : `node run.js`, puis ouvrir `out/synthese_2026-12-14.html`.

- `data/veille_semaine.json` : 33 actualités, chacune avec source, statut, importance, secteurs NAF, pôles concernés, 5 angles (économique, fiscal, social, juridique, date d'application), action, déclencheurs.
- `data/indicateurs_fec.json` : agrégats annuels par client calculés depuis les FEC (`src/fec.js`). Aucun nom de personne.
- `src/profil.js` : profil client (ratios, évolution, déclencheurs 0-1) et comparaison aux ratios du secteur (`config/benchmarks.json` : Observatoire OEC–UMIH 2025 pour 56.10A et 56.10C, médiane Banque de France pour les autres). Valeur aberrante = « à vérifier », non utilisée.
- `src/scoring.js` : score = 100 × secteur × urgence × importance × exposition. Client cité si score ≥ 40. Pôle destinataire si poids ≥ 0,5.
- `src/opportunites.js` : règles de détection de missions (favorables ou alertes), pertinence, priorité 1/2/3, amorce commerciale, écart chiffré en euros (écart au secteur × CA).
- `src/page.js` : page HTML (accueil : échéances, suivi des propositions, secteurs, matrice croisée, par entreprise, par pôle ; fiche client : comparaison au secteur, missions, bouton « Préparer l'e-mail », statut de suivi).
- `src/rapport.js` : CSV (`scores_clients`, `clients_signaux_favorables`, `controle_donnees`, `routage`) et e-mails par pôle.
- `src/collecte.js`, `src/analyse.js`, `src/datagouv.js` : collecte RSS (filtre doublons et mots exclus), classement, comptage data.gouv (API Recherche d'entreprises). Options : `--collecte`, `--datagouv`, `--fec <dossier>`, `--pseudonymiser`, `--semaine`.

Résultat actuel : 24 clients à appeler (16 en priorité 1), 9 pistes chiffrées, 50 points de données à vérifier chez 23 clients.

# Règles à respecter

- Réponds en français, phrases courtes, sans remplissage.
- Ne jamais afficher ni stocker de nom de personne issu des FEC. Seulement des agrégats par code client.
- Les FEC du sujet sont des données fictives : `data/indicateurs_fec.json` peut rester sur GitHub. `out/` est régénéré par `node run.js`.
- Chaque information de veille cite sa source (nom, référence, lien).
- Interface simple : peu de texte, point de départ clair, peu de défilement, pas de tableaux denses.
- JavaScript par défaut. Pas de dépendance npm sans me demander.
- Montre-moi chaque changement avant de l'appliquer, sauf si je te demande de modifier directement.
- Ne fais ni commit ni push : je les fais moi-même.
- Après une modification : lancer `node run.js` et vérifier qu'il n'y a pas d'erreur.

# Ce que je veux maintenant

[Écris ici ta demande. Exemples :
- « Fais la présentation (livrable 4) : 8 diapositives, 12 à 14 minutes, avec la démo sur le client 000162. »
- « Ajoute une règle de détection pour … »
- « Explique-moi le calcul du score du client 000003 sur la réforme des titres-restaurant. »]
