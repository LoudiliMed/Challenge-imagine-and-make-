// Flèche des liens d'action : elle avance de 3 px quand on survole la carte ou le bouton qui la porte.
import * as stylex from '@stylexjs/stylex';
import { ArrowRightIcon } from '@heroicons/react/16/solid';

const s = stylex.create({
  f: {
    width: 16, height: 16, flexShrink: 0,
    transform: { default: 'none', [stylex.when.ancestor(':hover')]: 'translateX(3px)' },
    transitionProperty: 'transform', transitionTimingFunction: 'var(--ease-standard)',
    transitionDuration: { default: '220ms', '@media (prefers-reduced-motion: reduce)': '0ms' },
  },
});

export const porteFleche = stylex.defaultMarker();
export function Fleche() {
  return <ArrowRightIcon aria-hidden="true" {...stylex.props(s.f)} />;
}
