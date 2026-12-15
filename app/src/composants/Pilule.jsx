// Bouton en pilule de la page d'accueil (sur la photo) : plein mandarine ou blanc, avec la flèche qui avance.
import * as stylex from '@stylexjs/stylex';
import { Fleche, porteFleche } from './Fleche.jsx';
import { commun } from './commun.stylex.js';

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
});

export function Pilule({ label, onClick, variante = 'plein', petit = false }) {
  return (
    <button type="button" onClick={onClick} {...stylex.props(s.base, s[variante], petit && s.petit, commun.focus, porteFleche)}>
      {label}<Fleche />
    </button>
  );
}
