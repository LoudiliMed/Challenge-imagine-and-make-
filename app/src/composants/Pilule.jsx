// Bouton en pilule de l'accueil : plein mandarine ou blanc. Au survol, le texte roule vers le haut et revient
// par le bas (inspiré des boutons de Vengeance UI), la flèche avance, l'appui l'enfonce d'1 px.
import * as stylex from '@stylexjs/stylex';
import { Fleche, porteFleche } from './Fleche.jsx';
import { commun } from './commun.stylex.js';

const SURVOL = stylex.when.ancestor(':hover');
const s = stylex.create({
  base: {
    display: 'inline-flex', alignItems: 'center', gap: 10, height: 48, paddingInline: 22, borderRadius: 24,
    borderWidth: 0, font: 'inherit', fontSize: 16, fontWeight: 500, cursor: 'pointer', whiteSpace: 'nowrap',
    transitionProperty: 'background-color, transform', transitionDuration: '160ms', transitionTimingFunction: 'var(--ease-standard)',
    transform: { default: 'none', ':active': 'translateY(1px)' },
  },
  plein: { backgroundColor: { default: '#f97316', ':hover': '#fb8a3c' }, color: '#1c0d02' },
  clair: { backgroundColor: { default: '#ffffff', ':hover': '#ecefe9' }, color: '#0b1f18' },
  petit: { height: 40, paddingInline: 16, fontSize: 15, borderRadius: 20 },
  masque: { display: 'inline-block', height: '1.25em', lineHeight: 1.25, overflow: 'hidden' },
  pile: {
    display: 'flex', flexDirection: 'column',
    transform: { default: 'none', [SURVOL]: 'translateY(-50%)' },
    transitionProperty: 'transform', transitionDuration: '380ms', transitionTimingFunction: 'cubic-bezier(.6, 0, .2, 1)',
    '@media (prefers-reduced-motion: reduce)': { transitionDuration: '0ms' },
  },
});

export function Pilule({ label, onClick, variante = 'plein', petit = false }) {
  return (
    <button type="button" onClick={onClick} {...stylex.props(s.base, s[variante], petit && s.petit, commun.focus, porteFleche)}>
      <span {...stylex.props(s.masque)}>
        <span {...stylex.props(s.pile)}><span>{label}</span><span aria-hidden="true">{label}</span></span>
      </span>
      <Fleche />
    </button>
  );
}
