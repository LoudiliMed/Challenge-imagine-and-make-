// Demi-cercle de l'accueil : chaque point est un client, placé selon sa rentabilité comparée au secteur
// (gauche-droite) et le nombre de sujets qui le touchent (bas-haut). Approcher un point affiche le client.
// À son arrivée, un balayage de radar passe une fois de gauche à droite : chaque client apparaît
// quand le faisceau le touche, avec un écho. Pas de balayage sous « réduire les animations ».
import { useEffect, useMemo, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import { VStack } from '@astryxdesign/core/Layout';
import { marque } from '../marque.stylex.js';
import { points } from '../donnees.js';
import { reduit } from './anim.js';
import { useNuage, Nuage, CarteClient, Legende, sp } from './Nuage.jsx';

const DUREE = 2600;
const tour = stylex.keyframes({
  '0%': { transform: 'rotate(0deg)', opacity: 0 },
  '6%': { opacity: 1 },
  '92%': { opacity: 1 },
  '100%': { transform: 'rotate(180deg)', opacity: 0 },
});
const echo = stylex.keyframes({ from: { transform: 'scale(1)', opacity: 0.9 }, to: { transform: 'scale(2.6)', opacity: 0 } });

const s = stylex.create({
  disque: { fill: marque.orbe },
  bord: { fill: 'none', stroke: marque.trait },
  axe: { stroke: marque.trait },
  faisceau: {
    transformOrigin: '320px 320px', transformBox: 'view-box',
    animationName: tour, animationDuration: DUREE + 'ms', animationTimingFunction: 'linear', animationFillMode: 'forwards',
  },
  sillage: { fill: marque.vert, opacity: 0.16 },
  rayon: { stroke: marque.vert, strokeWidth: 1.5 },
  echo: {
    fill: 'none', stroke: marque.vert, strokeWidth: 1.5, transformBox: 'fill-box', transformOrigin: 'center', pointerEvents: 'none', opacity: 0,
    animationName: echo, animationDuration: '800ms', animationTimingFunction: 'cubic-bezier(.2, .8, .2, 1)', animationFillMode: 'forwards',
  },
  retard: (ms) => ({ animationDelay: ms + 'ms' }),
});

const W = 640, H = 330;
// Moment où le faisceau (qui part de la gauche et tourne par le haut) touche le point
const quand = (q) => {
  const r = Math.atan2(-(q.y - 320), -(q.x - 320)); // 0 à gauche, π/2 en haut, π à droite
  return DUREE * (0.04 + 0.9 * Math.min(1, Math.max(0, r / Math.PI)));
};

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
  const [balaye, setBalaye] = useState(() => !reduit());
  useEffect(() => { if (!balaye) return undefined; const t = setTimeout(() => setBalaye(false), DUREE + 900); return () => clearTimeout(t); }, [balaye]);
  return (
    <VStack gap={3} width="100%">
      <Nuage n={n} W={W} H={H} label={'Les ' + pts.length + ' clients selon leur rentabilité et l’actualité qui les touche'}
        etiquette={(q) => <CarteClient D={D} q={q} />}
        enfants={<>
          <path d="M10,320 A310,310 0 0 1 630,320 Z" {...stylex.props(s.disque)} />
          <path d="M10,320 A310,310 0 0 1 630,320" {...stylex.props(s.bord)} />
          <line x1="320" y1="40" x2="320" y2="320" {...stylex.props(s.axe)} />
          <line x1="60" x2="580" y1={320 - (ym / ymax) * 270} y2={320 - (ym / ymax) * 270} {...stylex.props(s.axe)} />
          {balaye && (
            <g {...stylex.props(s.faisceau)}>
              <path d="M320,320 L10,320 A310,310 0 0 0 23.6,410.6 Z" {...stylex.props(s.sillage)} />
              <line x1="320" y1="320" x2="10" y2="320" {...stylex.props(s.rayon)} />
            </g>
          )}
          {pts.map((q, i) => <circle key={q.k} cx={q.x} cy={q.y} r={q.r} {...stylex.props(sp.point, sp.retard(balaye ? quand(q) : 120 + (i % 10) * 40), sp[q.zone], n.etat(q))} />)}
          {balaye && pts.map((q) => <circle key={'e' + q.k} cx={q.x} cy={q.y} r={q.r} {...stylex.props(s.echo, s.retard(quand(q)))} />)}
          {n.point && <circle cx={n.point.x} cy={n.point.y} r={n.point.r * 1.3 + 5} {...stylex.props(sp.anneau)} />}
        </>} />
      <Legende pts={pts} n={n} />
    </VStack>
  );
}
