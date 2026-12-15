// Boule de Harvey : le niveau d'enjeu d'un sujet pour un client, en quarts (repère des cabinets de conseil).
import * as stylex from '@stylexjs/stylex';
import { marque } from '../marque.stylex.js';

const s = stylex.create({
  svg: { flexShrink: 0, verticalAlign: 'middle' },
  bord: { fill: 'none', stroke: marque.encre, strokeWidth: 1.5 },
  plein: { fill: marque.encre },
});

// Score de pertinence (40 à 100) vers un niveau en quarts
export const niveau = (sc) => (sc >= 85 ? 1 : sc >= 70 ? 0.75 : sc >= 55 ? 0.5 : 0.25);
export const libNiveau = (v) => ({ 1: 'Enjeu très fort', 0.75: 'Enjeu fort', 0.5: 'Enjeu moyen', 0.25: 'Enjeu faible' })[v];

export function Harvey({ v, taille = 14 }) {
  const r = 6, c = 7;
  const a = v * 2 * Math.PI, x = c + r * Math.sin(a), y = c - r * Math.cos(a);
  return (
    <svg width={taille} height={taille} viewBox="0 0 14 14" role="img" aria-label={libNiveau(v)} {...stylex.props(s.svg)}>
      <circle cx={c} cy={c} r={r} {...stylex.props(s.bord)} />
      {v >= 1 ? <circle cx={c} cy={c} r={r} {...stylex.props(s.plein)} />
        : <path d={`M${c},${c} L${c},${c - r} A${r},${r} 0 ${v > 0.5 ? 1 : 0} 1 ${x.toFixed(2)},${y.toFixed(2)} Z`} {...stylex.props(s.plein)} />}
    </svg>
  );
}
