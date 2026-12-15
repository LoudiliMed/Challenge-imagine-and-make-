// Case colorée d'une matrice : plus l'enjeu est fort, plus elle est foncée.
import * as stylex from '@stylexjs/stylex';
import { marque } from '../marque.stylex.js';
import { commun } from './commun.stylex.js';

const s = stylex.create({
  base: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '100%', minWidth: 56, minHeight: 36, paddingInline: 8, paddingBlock: 6, borderRadius: 6, borderWidth: 0, fontVariantNumeric: 'tabular-nums', fontWeight: 600, font: 'inherit', cursor: 'pointer', filter: { default: 'none', ':hover': 'brightness(.94)' }, transitionProperty: 'filter, transform', transitionDuration: '120ms' },
  vide: { color: marque.gris, cursor: 'default', backgroundColor: 'transparent' },
  fond: (bg, fg) => ({ backgroundColor: bg, color: fg }),
  petit: { fontSize: 11, fontWeight: 400, opacity: 0.85 },
});

export function Tuile({ v, children, sous, onClick, titre }) {
  if (!v) return <span {...stylex.props(s.base, s.vide)}>0</span>;
  const a = Math.min(1, Math.max(0.08, v));
  const bg = `color-mix(in srgb, ${marque.chaleur1} ${Math.round(a * 100)}%, ${marque.chaleur0})`;
  return (
    <button type="button" title={titre} onClick={onClick} {...stylex.props(s.base, commun.focus, commun.presse, s.fond(bg, a > 0.5 ? marque.surFonce : marque.encre))}>
      {children}{sous && <span {...stylex.props(s.petit)}>{sous}</span>}
    </button>
  );
}
