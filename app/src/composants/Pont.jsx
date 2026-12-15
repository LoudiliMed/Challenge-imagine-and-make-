// Pont d'EBE (graphique en cascade, standard des notes de conseil) : de l'EBE actuel à l'EBE simulé,
// hypothèse par hypothèse. Hausse en vert, baisse en mandarine, totaux en neutre et en accent.
import * as stylex from '@stylexjs/stylex';
import { marque } from '../marque.stylex.js';
import { eurCourt } from '../donnees.js';

const s = stylex.create({
  svg: { width: '100%', height: 'auto', display: 'block', fontSize: 11, fill: 'currentColor' },
  zero: { stroke: 'currentColor', opacity: 0.35 },
  lien: { stroke: 'currentColor', opacity: 0.3 },
  depart: { fill: marque.gris },
  arrivee: { fill: marque.emeraude },
  hausse: { fill: marque.vert },
  baisse: { fill: marque.mandarine },
  val: { fontWeight: 600, fontVariantNumeric: 'tabular-nums' },
  lib: { opacity: 0.75 },
});

const LIB = ['EBE actuel', 'Salaires', 'Matières', 'Fréquentation', 'Prix de vente', 'EBE simulé'];

export function Pont({ base, deltas }) {
  const W = 600, H = 210, T = 22, Bas = 40, P = 10;
  const fin = base + deltas.reduce((a, b) => a + b, 0);
  const etapes = [];
  let cum = base;
  etapes.push({ a: 0, b: base, st: s.depart, v: base, total: true });
  deltas.forEach((d) => { etapes.push({ a: cum, b: cum + d, st: d >= 0 ? s.hausse : s.baisse, v: d }); cum += d; });
  etapes.push({ a: 0, b: fin, st: s.arrivee, v: fin, total: true });
  const vals = etapes.flatMap((e) => [e.a, e.b]).concat(0);
  const mn = Math.min(...vals), mx = Math.max(...vals), et = mx - mn || 1;
  const Y = (v) => T + (1 - (v - mn) / et) * (H - T - Bas);
  const col = (W - 2 * P) / etapes.length, larg = 24;
  const X = (i) => P + col * i + col / 2;
  return (
    <svg data-graphe="" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={'Pont d’EBE : de ' + eurCourt(base) + ' à ' + eurCourt(fin)} {...stylex.props(s.svg)}>
      <line x1={P} x2={W - P} y1={Y(0)} y2={Y(0)} {...stylex.props(s.zero)} />
      {etapes.map((e, i) => {
        const y = Math.min(Y(e.a), Y(e.b)), h = Math.max(1, Math.abs(Y(e.a) - Y(e.b)));
        const haut = e.v >= 0 ? y - 6 : y + h + 13;
        return (
          <g key={i}>
            {i < etapes.length - 1 && <line x1={X(i) + larg / 2} x2={X(i + 1) - larg / 2} y1={Y(e.b)} y2={Y(e.b)} {...stylex.props(s.lien)} />}
            <rect x={X(i) - larg / 2} y={y} width={larg} height={h} rx={2} {...stylex.props(e.st)} />
            <text x={X(i)} y={haut} textAnchor="middle" {...stylex.props(s.val)}>{e.total ? eurCourt(e.v) : Math.abs(e.v) < 0.5 ? '0 €' : (e.v > 0 ? '+' : '') + eurCourt(e.v)}</text>
            <text x={X(i)} y={H - 14} textAnchor="middle" {...stylex.props(s.lib)}>{LIB[i]}</text>
          </g>
        );
      })}
    </svg>
  );
}
