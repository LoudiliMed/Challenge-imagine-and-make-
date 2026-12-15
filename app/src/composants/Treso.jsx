// Graphique de trésorerie : 12 mois connus, 3 mois prévus avec fourchette à 80 %, seuil de sécurité.
// `delta` est l'effet annuel d'une simulation, réparti mois après mois (1/12 par mois).
import * as stylex from '@stylexjs/stylex';
import { marque } from '../marque.stylex.js';
import { keur, nm } from '../donnees.js';

const s = stylex.create({
  svg: { width: '100%', height: 'auto', display: 'block', fontSize: 11, fill: 'currentColor' },
  zero: { stroke: 'currentColor', opacity: 0.35 },
  seuil: { stroke: marque.ambre, strokeDasharray: '4 4', opacity: 0.8 },
  tSeuil: { fill: marque.ambre },
  bande: { fill: marque.bande },
  courbe: { fill: 'none', stroke: marque.encre, strokeWidth: 2.5 },
  prevu: { strokeDasharray: '6 5' },
  point: { fill: marque.mandarine, stroke: marque.encre },
});

export function Treso({ pv, delta = 0 }) {
  const W = 640, Hh = 220, L = 56, R = 12, T = 14, B = 30;
  const h = pv.histo;
  const pr = pv.prev.map((p, k) => { const d = (delta * (k + 1)) / 12; return { ...p, central: p.central + d, bas: p.bas + d, haut: p.haut + d }; });
  const vals = h.map((p) => p.solde).concat(pr.flatMap((p) => [p.bas, p.haut]), [0, pv.seuil]);
  const mn = Math.min(...vals), mx = Math.max(...vals), n = h.length + pr.length;
  const X = (i) => L + (i / (n - 1)) * (W - L - R), Y = (v) => T + (1 - (v - mn) / (mx - mn || 1)) * (Hh - T - B);
  const i0 = h.length - 1;
  const bande = [[X(i0), Y(h[i0].solde)], ...pr.map((p, k) => [X(i0 + k + 1), Y(p.haut)]), ...[...pr].reverse().map((p, k) => [X(i0 + pr.length - k), Y(p.bas)])];
  const f = (q) => q.map((v) => v.toFixed(1)).join(',');
  return (
    <svg data-graphe="" viewBox={`0 0 ${W} ${Hh}`} role="img" aria-label="Trésorerie des 12 derniers mois et prévision à 3 mois" {...stylex.props(s.svg)}>
      <line x1={L} x2={W - R} y1={Y(0)} y2={Y(0)} {...stylex.props(s.zero)} /><text x={L - 6} y={Y(0) + 4} textAnchor="end">0</text>
      <line x1={L} x2={W - R} y1={Y(pv.seuil)} y2={Y(pv.seuil)} {...stylex.props(s.seuil)} />
      <text x={W - R} y={Y(pv.seuil) - 5} textAnchor="end" {...stylex.props(s.tSeuil)}>seuil de sécurité</text>
      <polygon points={bande.map(f).join(' ')} {...stylex.props(s.bande)} />
      <polyline points={h.map((p, i) => f([X(i), Y(p.solde)])).join(' ')} {...stylex.props(s.courbe)} />
      <polyline points={[[i0, h[i0].solde], ...pr.map((p, k) => [i0 + k + 1, p.central])].map((q) => f([X(q[0]), Y(q[1])])).join(' ')} {...stylex.props(s.courbe, s.prevu)} />
      {pr.map((p, k) => <circle key={k} cx={X(i0 + k + 1)} cy={Y(p.central)} r={4} {...stylex.props(s.point)} />)}
      {[...h, ...pr].map((p, i) => (i % 3 === 0 || i >= i0 ? <text key={i} x={X(i)} y={Hh - 8} textAnchor="middle">{nm(p.m)}</text> : null))}
      <text x={L - 6} y={T + 8} textAnchor="end">{keur(mx)}</text><text x={L - 6} y={Hh - B} textAnchor="end">{keur(mn)}</text>
    </svg>
  );
}
