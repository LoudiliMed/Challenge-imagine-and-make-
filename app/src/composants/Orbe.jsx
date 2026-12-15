// Demi-cercle de l'accueil : chaque point est un client, placé selon sa rentabilité comparée au secteur
// (gauche-droite) et le nombre de sujets qui le touchent (bas-haut). Approcher un point affiche le client.
import { useMemo } from 'react';
import * as stylex from '@stylexjs/stylex';
import { VStack } from '@astryxdesign/core/Layout';
import { marque } from '../marque.stylex.js';
import { points } from '../donnees.js';
import { useNuage, Nuage, CarteClient, Legende, sp } from './Nuage.jsx';

const s = stylex.create({
  disque: { fill: marque.orbe },
  bord: { fill: 'none', stroke: marque.trait },
  axe: { stroke: marque.trait },
});

const W = 640, H = 330;

export function Orbe({ D, onClient }) {
  const pts = useMemo(() => {
    const { pts: P, ymax, cmax } = points(D);
    return P.map((p) => {
      let x = 320 + (p.x / 20) * 250, y = 320 - (p.y / ymax) * 270 - 8 + ((parseInt(p.k.slice(-2), 10) % 5) - 2) * 3;
      const d = Math.hypot(x - 320, y - 320);
      if (d > 290) { x = 320 + ((x - 320) * 290) / d; y = 320 + ((y - 320) * 290) / d; }
      return { ...p, ex: p.x, ey: p.y, x, y, r: 6 + Math.sqrt((p.c.ca || 0) / cmax) * 11 };
    });
  }, [D]);
  const { ym, ymax } = useMemo(() => points(D), [D]);
  const n = useNuage(pts, onClient);
  return (
    <VStack gap={3} width="100%">
      <Nuage n={n} W={W} H={H} label={'Les ' + pts.length + ' clients selon leur rentabilité et l’actualité qui les touche'}
        etiquette={(q) => <CarteClient D={D} q={q} />}
        enfants={<>
          <path d="M10,320 A310,310 0 0 1 630,320 Z" {...stylex.props(s.disque)} />
          <path d="M10,320 A310,310 0 0 1 630,320" {...stylex.props(s.bord)} />
          <line x1="320" y1="40" x2="320" y2="320" {...stylex.props(s.axe)} />
          <line x1="60" x2="580" y1={320 - (ym / ymax) * 270} y2={320 - (ym / ymax) * 270} {...stylex.props(s.axe)} />
          {pts.map((q, i) => <circle key={q.k} cx={q.x} cy={q.y} r={q.r} {...stylex.props(sp.point, sp.retard(120 + (i % 10) * 40), sp[q.zone], n.etat(q))} />)}
          {n.point && <circle cx={n.point.x} cy={n.point.y} r={n.point.r * 1.3 + 5} {...stylex.props(sp.anneau)} />}
        </>} />
      <Legende pts={pts} n={n} />
    </VStack>
  );
}
