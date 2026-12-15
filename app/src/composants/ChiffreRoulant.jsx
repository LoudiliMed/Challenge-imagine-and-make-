// Nombre qui roule comme un compteur (inspiré du « Sliding Number » d'Animate UI) :
// chaque chiffre est une colonne 0-9 qui glisse jusqu'à sa valeur, de gauche à droite.
import { useEffect, useState } from 'react';
import * as stylex from '@stylexjs/stylex';

const s = stylex.create({
  nombre: { display: 'inline-flex', alignItems: 'flex-start', lineHeight: 1, fontVariantNumeric: 'tabular-nums' },
  colonne: { display: 'inline-block', height: '1em', overflow: 'hidden', maskImage: 'linear-gradient(transparent, #000 18%, #000 82%, transparent)' },
  rouleau: {
    display: 'flex', flexDirection: 'column',
    transitionProperty: 'transform', transitionDuration: '1300ms', transitionTimingFunction: 'cubic-bezier(.16, 1, .3, 1)',
    '@media (prefers-reduced-motion: reduce)': { transitionDuration: '0ms' },
  },
  chiffre: { height: '1em', display: 'block' },
  pos: (n, ms) => ({ transform: `translateY(${-n}em)`, transitionDelay: ms + 'ms' }),
  texte: { whiteSpace: 'pre' },
});

const DIX = '0123456789'.split('');

export function ChiffreRoulant({ valeur, delai = 0 }) {
  const [parti, setParti] = useState(false);
  useEffect(() => { const t = setTimeout(() => setParti(true), delai); return () => clearTimeout(t); }, [delai]);
  let rang = 0;
  return (
    <span {...stylex.props(s.nombre)} role="text" aria-label={valeur}>
      {[...valeur].map((c, i) => {
        if (!/\d/.test(c)) return <span key={i} aria-hidden="true" {...stylex.props(s.texte)}>{c}</span>;
        const k = rang++;
        return (
          <span key={i} aria-hidden="true" {...stylex.props(s.colonne)}>
            <span {...stylex.props(s.rouleau, s.pos(parti ? +c : 0, k * 90))}>{DIX.map((d) => <span key={d} {...stylex.props(s.chiffre)}>{d}</span>)}</span>
          </span>
        );
      })}
    </span>
  );
}
