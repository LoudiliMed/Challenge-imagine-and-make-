# Prométhée — fonctionnalité prédictive

## 1. Prévision : tension de trésorerie à 3 mois

| Question | Réponse |
|---|---|
| Ce qu'on anticipe | Le solde de trésorerie (comptes 51 et 53) en fin de mois, et le risque qu'il passe sous un seuil de sécurité (un demi-mois de charges décaissables). |
| Horizon | 3 mois après le dernier mois comptabilisé. |
| Données | FEC historiques du client (2 à 4 exercices) : flux mensuels de trésorerie, CA et charges par mois. |
| Méthode | Un quart du flux du même mois de l'année précédente, ajusté de l'évolution du CA sur 12 mois (bornée à ±30 %). Fourchette à 80 % tirée des erreurs passées. |
| Pourquoi un quart | Test rétrospectif sur 993 prévisions (27 clients) : le flux de l'an dernier gardé en entier se trompait de 31,5 k€ à 3 mois, plus que « solde inchangé » (22,6 k€). Avec un quart : 22,5 k€. Fourchette : 79 % de réalisations dedans pour 80 % visés. |
| Fiabilité | Test rétrospectif : la méthode est rejouée sur l'historique (prévision au mois t, comparée au réel de t+1 à t+3). L'erreur moyenne est affichée pour chaque client. |
| Résultat | 4 niveaux : pas de tension, à surveiller, tension prévue, déjà négative (à vérifier). |
| Usage | Le cabinet appelle le client avant la tension et propose un plan de trésorerie à 13 semaines (délais, financement). |

Code : `src/prevision.js`. Affichage : fiche client (graphique) et Matrices → « Trésorerie à 3 mois ».

## 2. Simulation : « Et si… ? »

| Question | Réponse |
|---|---|
| Ce qu'on chiffre | L'effet sur l'EBE annuel et sur la trésorerie à 3 mois d'une hausse des salaires, du prix des matières, d'une baisse de fréquentation ou d'une hausse des prix de vente. |
| Données | Comptes du dernier exercice (CA, achats, masse salariale, EBE). |
| Hypothèses | Les achats suivent le volume ; les autres charges sont fixes. Scénarios prêts : SMIC et grille HCR (+2 % salaires), matières +5 %, fréquentation −5 %, prix +2 %. |
| Usage | Préparer un rendez-vous : « si la grille HCR augmente de 2 %, votre EBE baisse de X € ; il faut relever vos prix de Y % pour compenser ». |

## 3. Prévision ou simulation ?

- **Prévision** : elle part des données passées et dit ce qui arrivera probablement si rien ne change, avec une marge d'erreur mesurée.
- **Simulation** : elle ne dit pas ce qui va arriver. Elle chiffre l'effet d'hypothèses choisies par le collaborateur.

Les deux sont des **aides à la décision**. Un professionnel les valide avec le client (relevés bancaires, échéances connues, saisonnalité réelle) avant toute recommandation.

## 4. Limites

- Les FEC s'arrêtent au dernier exercice clos : la prévision part de ce mois-là, pas d'aujourd'hui. En production, il faudrait le flux bancaire ou la comptabilité en cours.
- Les gros mouvements ponctuels (investissement, emprunt, remboursement) ne se répètent pas d'une année à l'autre : ils élargissent la fourchette.
- 8 clients ont une trésorerie déjà négative en fin de période : découvert réel ou erreur d'imputation, à vérifier (liste dans `out/controle_donnees.csv`).
