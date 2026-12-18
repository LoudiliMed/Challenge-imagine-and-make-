// Les trois étapes de Prométhée et leur figure, partagées par l'accueil et la méthode.
import { lazy, Suspense } from 'react';
import * as stylex from '@stylexjs/stylex';
import { marque } from '../marque.stylex.js';

const Figure = lazy(() => import('./Figure.jsx'));

export const s = stylex.create({
  figure: { width: '100%', aspectRatio: '1', '--hl-hi': marque.mandarine, '--hl-mid': marque.emeraude, '--hl-lo': marque.gris, '--hl-edge': marque.encre, '--hl-plate': marque.orbe },
});

export const ETAPES = [
  ['dish', '1. Collecter', 'Flux officiels, presse spécialisée, data.gouv', 'Une antenne qui suit le pointeur'],
  ['sieve', '2. Trier', 'Score de pertinence par client, calculé sur ses FEC', 'Trois tamis : le pointeur en choisit un'],
  ['relay', '3. Router', 'Chaque sujet part au pôle concerné, avec la mission', 'Un réseau : le chemin vers la feuille survolée s’allume'],
];

// Cadre de la figure : sa place est réservée pendant le chargement, rien ne bouge à l'arrivée
export function FigureEtape({ nom, ...props }) {
  return (
    <div data-graphe="" {...stylex.props(s.figure)}>
      <Suspense fallback={null}><Figure nom={nom} {...props} /></Suspense>
    </div>
  );
}
