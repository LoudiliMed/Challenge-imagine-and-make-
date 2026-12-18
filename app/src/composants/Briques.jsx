// Trésorerie semaine par semaine, en briques : 13 semaines réelles, puis 13 semaines prévues.
// Couleur de chaque brique : au-dessus du seuil (vert), sous le seuil (ambre), sous zéro (mandarine).
// Briques pleines = réel, claires = prévu. `delta` est l'effet annuel d'une simulation (1/52 par semaine).
import * as stylex from '@stylexjs/stylex';
import { marque } from '../marque.stylex.js';
import { keur } from '../donnees.js';

const s = stylex.create({
  svg: { width: '100%', height: 'auto', display: 'block', fontSize: 11, fill: 'currentColor' },
  zero: { stroke: 'currentColor', opacity: 0.35 },
  seuil: { stroke: marque.ambre, strokeDasharray: '4 4', opacity: 0.8 },
  tSeuil: { fill: marque.ambre },
  coupe: { stroke: 'currentColor', opacity: 0.3, strokeDasharray: '2 3' },
  ok: { fill: marque.vert },
  bas: { fill: marque.ambre },
  neg: { fill: marque.mandarine },
  prevu: { opacity: 0.5 },
  legende: { display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: 12, opacity: 0.85, marginTop: 6 },
  puce: { display: 'inline-block', width: 10, height: 10, borderRadius: 2, marginInlineEnd: 6, verticalAlign: '-1px' },
  pOk: { backgroundColor: marque.vert }, pBas: { backgroundColor: marque.ambre }, pNeg: { backgroundColor: marque.mandarine },
});

const jourLib = (d) => new Date(`${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
const zone = (v, seuil) => (v < 0 ? 'neg' : v < seuil ? 'bas' : 'ok');
const ZONE_LIB = { ok: 'au-dessus du seuil', bas: 'sous le seuil de sécurité', neg: 'trésorerie négative' };

export function Briques({ hebdo, seuil, delta = 0 }) {
  const W = 640, Hh = 200, L = 56, R = 12, T = 14, B = 30;
  const pts = [...hebdo.histo.map((p) => ({ ...p, prevu: false })), ...hebdo.prev.map((p, k) => ({ ...p, solde: p.solde + (delta * (k + 1)) / 52, prevu: true }))];
  const vals = pts.map((p) => p.solde).concat([0, seuil]);
  const mn = Math.min(...vals), mx = Math.max(...vals);
  const Y = (v) => T + (1 - (v - mn) / (mx - mn || 1)) * (Hh - T - B);
  const pas = (W - L - R) / pts.length, larg = pas * 0.72;
  const x0 = (i) => L + i * pas + (pas - larg) / 2;
  const nh = hebdo.histo.length;
  const sousZero = pts.filter((p) => p.prevu && p.solde < 0).length, sousSeuil = pts.filter((p) => p.prevu && p.solde < seuil).length;
  return (
    <div>
      <svg data-graphe="" viewBox={`0 0 ${W} ${Hh}`} role="img" aria-label={`Trésorerie semaine par semaine : ${nh} semaines réelles puis 13 prévues ; ${sousSeuil} semaine(s) prévue(s) sous le seuil, dont ${sousZero} sous zéro`} {...stylex.props(s.svg)}>
        <line x1={L} x2={W - R} y1={Y(seuil)} y2={Y(seuil)} {...stylex.props(s.seuil)} />
        <text x={W - R} y={Y(seuil) - 5} textAnchor="end" {...stylex.props(s.tSeuil)}>seuil de sécurité</text>
        {pts.map((p, i) => {
          const y1 = Y(Math.max(0, p.solde)), y2 = Y(Math.min(0, p.solde)), z = zone(p.solde, seuil);
          return (
            <rect key={p.s} x={x0(i)} y={y1} width={larg} height={Math.max(1.5, y2 - y1)} rx={2} {...stylex.props(s[z], p.prevu && s.prevu)}>
              <title>{`Semaine du ${jourLib(p.s)} : ${keur(p.solde)} (${p.prevu ? 'prévu' : 'réel'}, ${ZONE_LIB[z]})`}</title>
            </rect>
          );
        })}
        <line x1={L} x2={W - R} y1={Y(0)} y2={Y(0)} {...stylex.props(s.zero)} /><text x={L - 6} y={Y(0) + 4} textAnchor="end">0</text>
        <line x1={L + nh * pas} x2={L + nh * pas} y1={T} y2={Hh - B} {...stylex.props(s.coupe)} />
        <text x={L + nh * pas + 4} y={T + 8}>prévu</text>
        {pts.map((p, i) => (i % 4 === 0 ? <text key={p.s} x={x0(i) + larg / 2} y={Hh - 8} textAnchor="middle">{jourLib(p.s)}</text> : null))}
        <text x={L - 6} y={T + 8} textAnchor="end">{keur(mx)}</text><text x={L - 6} y={Hh - B} textAnchor="end">{keur(mn)}</text>
      </svg>
      <div {...stylex.props(s.legende)}>
        <span><span {...stylex.props(s.puce, s.pOk)} />au-dessus du seuil</span>
        <span><span {...stylex.props(s.puce, s.pBas)} />sous le seuil</span>
        <span><span {...stylex.props(s.puce, s.pNeg)} />négative</span>
        <span>briques pleines : réel ; claires : prévu</span>
      </div>
    </div>
  );
}

// Résumé en une phrase, pour la fiche
export function resumeBriques(hebdo, seuil, delta = 0) {
  const prev = hebdo.prev.map((p, k) => p.solde + (delta * (k + 1)) / 52);
  const z = prev.filter((v) => v < 0).length, b = prev.filter((v) => v < seuil).length;
  const premiere = prev.findIndex((v) => v < 0);
  return z ? `${z} semaine(s) sur 13 sous zéro, la première dans ${premiere + 1} semaine(s).` : b ? `${b} semaine(s) sur 13 sous le seuil de sécurité, aucune sous zéro.` : 'Les 13 semaines prévues restent au-dessus du seuil de sécurité.';
}
