// États partagés des éléments cliquables faits main : anneau de focus clavier, appui, survol.
import * as stylex from '@stylexjs/stylex';
import { marque } from '../marque.stylex.js';

export const commun = stylex.create({
  focus: {
    outlineStyle: 'solid',
    outlineWidth: 2,
    outlineColor: { default: 'transparent', ':focus-visible': marque.mandarine },
    outlineOffset: 2,
  },
  presse: {
    transform: { default: 'none', ':active': 'translateY(1px)' },
    transitionProperty: 'color, background-color, transform',
    transitionDuration: '120ms',
    transitionTimingFunction: 'var(--ease-standard)',
  },
  survol: { color: { default: 'inherit', ':hover': marque.emeraude } },
});
