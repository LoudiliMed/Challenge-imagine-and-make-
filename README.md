# Veille restauration

Chaque semaine : les actualités qui touchent les clients restaurants du cabinet, et les clients à appeler.

![Aperçu](docs/apercu.png)

## Lancer en 2 commandes

```bash
node run.js
open out/synthese_2026-12-14.html
```

C'est tout. La page s'ouvre dans le navigateur.

> Il faut Node.js. Vérifier avec `node -v`. Sinon : `brew install node`.

## Utiliser la page

1. **Cliquer sur un secteur** pour voir les actualités qui le touchent.
2. **Cliquer sur une actualité** pour voir le détail et la source.
3. **Cliquer sur « Par entreprise »** pour voir chaque client et ce qui peut l'intéresser.

## Ajouter une actualité

Ouvrir `data/veille_semaine.json`, copier une actualité existante, la modifier, puis relancer `node run.js`.

## Pour aller plus loin

```bash
node run.js --fec "dossier des FEC"   # recalculer les chiffres des clients
node run.js --datagouv                # ajouter les chiffres data.gouv
```