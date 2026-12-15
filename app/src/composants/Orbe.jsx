// La sphère des clients : chaque point est un client, placé selon sa rentabilité
// comparée au secteur (gauche-droite) et le nombre de sujets qui le touchent (bas-haut).
import * as stylex from '@stylexjs/stylex';
import { marque } from '../marque.stylex.js';
import { points } from '../donnees.js';

const s = stylex.create({
  svg: { width: '100%', height: 'auto', display: 'block' },
  disque: { fill: marque.orbe },
  bord: { fill: 'none', stroke: marque.trait },
  axe: { stroke: marque.trait },
  point: { stroke: marque.emeraude, strokeOpacity: 0.3, cursor: 'pointer', ':hover': { strokeOpacity: 1, strokeWidth: 2 } },
  prio: { fill: marque.mandarine },
  acc: { fill: marque.ambre },
  surv: { fill: marque.gris },
  sain: { fill: marque.vert },
});

export function Orbe({ D, onClient }) {
  const { pts, ym, ymax, cmax } = points(D);
  return (
    <svg viewBox="0 0 640 330" role="img" aria-label="Les clients selon leur rentabilité et l’actualité qui les touche" {...stylex.props(s.svg)}>
      <path d="M10,320 A310,310 0 0 1 630,320 Z" {...stylex.props(s.disque)} />
      <path d="M10,320 A310,310 0 0 1 630,320" {...stylex.props(s.bord)} />
      <line x1="320" y1="40" x2="320" y2="320" {...stylex.props(s.axe)} />
      <line x1="60" x2="580" y1={320 - (ym / ymax) * 270} y2={320 - (ym / ymax) * 270} {...stylex.props(s.axe)} />
      {pts.map((p) => {
        let x = 320 + (p.x / 20) * 250, y = 320 - (p.y / ymax) * 270 - 8 + ((parseInt(p.k.slice(-2), 10) % 5) - 2) * 3;
        const d = Math.hypot(x - 320, y - 320);
        if (d > 290) { x = 320 + ((x - 320) * 290) / d; y = 320 + ((y - 320) * 290) / d; }
        return (
          <circle key={p.k} cx={x} cy={y} r={6 + Math.sqrt((p.c.ca || 0) / cmax) * 11} {...stylex.props(s.point, s[p.zone])}
            onClick={() => onClient(p.k)}>
            <title>{'Client ' + p.k + ', ' + p.c.act}</title>
          </circle>
        );
      })}
    </svg>
  );
}
