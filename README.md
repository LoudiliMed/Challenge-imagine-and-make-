<img src="docs/logo.svg" width="72" alt="Logo Prométhée">

# Prométhée

*Voir avant, agir à temps.* Veille sectorielle pour un cabinet d'expertise comptable.

Chaque semaine : les actualités qui touchent les clients restaurants du cabinet, et les clients à appeler.

![Aperçu](docs/apercu.png)

## Lancer

```bash
npm run build      # données + interface (React, StyleX, Astryx) dans out/
npx serve out      # puis ouvrir http://localhost:3000
```

Version simple, sans installation : `node run.js`, puis ouvrir `out/synthese.html`.

Photo d'accueil hors ligne (facultatif) :

```bash
curl -L -o app/public/photos/cabinet.jpg "https://upload.wikimedia.org/wikipedia/commons/thumb/3/3a/M%C3%BCnster%2C_LVM%2C_B%C3%BCrogeb%C3%A4ude_--_2013_--_5149-51.jpg/1920px-M%C3%BCnster%2C_LVM%2C_B%C3%BCrogeb%C3%A4ude_--_2013_--_5149-51.jpg"
```

Photo : Dietmar Rabich / Wikimedia Commons / « Münster, LVM, Bürogebäude -- 2013 -- 5149-51 » / CC BY-SA 4.0.

> Il faut Node.js. Vérifier avec `node -v`. Sinon : `brew install node`. Détails de l'interface : [app/README.md](app/README.md).

## Utiliser la page

1. **Cliquer sur un secteur** pour voir les actualités qui le touchent.
2. **Cliquer sur une actualité** pour voir le détail et la source.
3. **Cliquer sur « Par entreprise »**, puis sur un client : ses chiffres comparés au secteur et les missions à lui proposer.
4. **Dans la fiche**, cliquer « Préparer l'e-mail », puis noter le suivi (appelé, proposition envoyée, signée).
5. **Ajouter une entreprise** (« Par entreprise » › « Ajouter une entreprise ») : code dossier, activité, puis ses FEC, un fichier par exercice. Le calcul se fait dans le navigateur, avec les mêmes règles que la chaîne ; rien n'est envoyé, et l'entreprise reste sur ce poste. Pour l'ajouter pour tout le cabinet, placer ses FEC dans le dossier des FEC et relancer `node run.js --fec <dossier>`.

## Pennylane

Une entreprise suivie dans Pennylane est importée à chaque génération : `scripts/pennylane.js` demande ses FEC à l'API Pennylane, les lit en mémoire et n'en garde que les totaux. Dans GitHub › Settings › Secrets and variables › Actions : le secret `PENNYLANE_API_KEY`, et en variables (facultatives) `PENNYLANE_CODE`, `PENNYLANE_NAF`, `PENNYLANE_EXERCICES`. Ne jamais écrire le jeton dans le dépôt.

## Prévision et simulation

Dans chaque fiche client : la trésorerie prévue à 3 mois et un simulateur « Et si… ? ». Détails : [docs/prediction.md](docs/prediction.md).

## Contrôles

- **Fiabilité mesurée** (page Méthode) : chaque prévision est rejouée sur le passé, avec les seules données connues à la date. 993 tests sur 27 clients : erreur moyenne à 3 mois de 22,5 k€, contre 31,5 k€ pour la méthode d'origine et 22,6 k€ pour « solde inchangé ». La fourchette à 80 % contient la réalité 79 % du temps.
- **Qualité des FEC** (fiche et page Méthode) : colonnes de la norme A47 A-1, débit égal au crédit au total et par écriture, dates, mois sans écriture. Code : `controler()` dans `src/fec.js`.
- **Calendrier des appels** : `out/appels.ics`, publié avec le site. S'abonner une fois depuis la page Méthode (Outlook, Apple ou Google Agenda).

## En automatique

Chaque jour à 6 h, GitHub collecte les actualités et met la note à jour. Si une information est urgente, il ouvre une alerte (onglet **Issues**) et vous prévient par e-mail.
Activer une fois : sur GitHub, **Settings → Pages → Source : GitHub Actions**.
