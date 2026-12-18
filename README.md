<img src="docs/logo.svg" width="72" alt="Logo Prométhée">

# Prométhée

*Voir avant, agir à temps.* Prométhée indique chaque matin au cabinet STC Audit et Conseil quels clients restaurants appeler, pourquoi, et quelle mission leur proposer.

**Site :** https://loudilimed.github.io/Challenge-imagine-and-make-/

![Aperçu](docs/apercu.png)

## Démarrer

Il faut Node.js 18 ou plus (`node -v`).

```bash
npm run build      # collecte, calcul et site dans out/
npx serve out      # puis ouvrir http://localhost:3000
```

Avec les FEC du cabinet : `node run.js --fec "<dossier des FEC>"`. Un sous-dossier par client (code à six chiffres), un fichier par exercice.

## Utiliser le site

1. **Accueil** : les clients à appeler cette semaine et les chiffres de l'édition.
2. **Par entreprise**, puis un client : ses chiffres face au secteur, sa trésorerie à 3 mois et les missions à lui proposer.
3. **Dans la fiche** : « Préparer l'e-mail », puis noter le suivi (appelé, proposé, signé).
4. **Ajouter une entreprise** : déposer ses FEC. Le calcul se fait dans le navigateur ; rien n'est envoyé.
5. **Méthode** : fiabilité des prévisions, qualité des FEC, abonnement à l'agenda des appels.

## Ce que fait la chaîne

| Étape | Fichier |
| --- | --- |
| Collecte de 16 sources | `src/collecte.js`, `src/datagouv.js` |
| Lecture et contrôle des FEC | `src/fec.js` |
| Score client × actualité, routage vers les 5 pôles | `src/scoring.js` |
| 17 règles de mission, phrase d'accroche | `src/opportunites.js` |
| Prévision de trésorerie et test rétrospectif | `src/prevision.js` |
| Agenda des appels (`out/appels.ics`) | `src/agenda.js` |
| Import Pennylane | `scripts/pennylane.js` |

Le site (`app/`) exécute les mêmes modules de calcul que la chaîne. Détails de la prévision : [docs/prediction.md](docs/prediction.md).

## Résultats mesurés

- **Prévision** : rejouée 993 fois sur le passé (27 clients). Erreur moyenne à 3 mois de 22,5 k€, contre 31,5 k€ pour la méthode d'origine. La fourchette à 80 % contient le solde réel 79 % du temps.
- **FEC** : 140 fichiers et 1,1 million de lignes contrôlés selon la norme A47 A-1. Débit égal au crédit pour les 30 clients.

## En automatique

GitHub Actions relance la chaîne chaque jour à 6 h (heure de Paris) et republie le site. Une alerte part par e-mail quand une mesure urgente touche un client.

Réglages, une seule fois, dans GitHub :
- **Settings › Pages › Source** : GitHub Actions.
- **Settings › Secrets and variables › Actions** : `PENNYLANE_API_KEY` pour l'import Pennylane, `ANTHROPIC_API_KEY` (facultatif) pour le classement par Claude.

## Données

Le dépôt ne contient aucun FEC brut ni aucune clé : seulement des totaux par client, désignés par leur code dossier. Pour une diffusion hors du cabinet : `node run.js --pseudonymiser`.

Photo d'accueil : Dietmar Rabich, Wikimedia Commons, « Münster, LVM, Bürogebäude, 2013 », CC BY-SA 4.0.
