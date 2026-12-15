// Carte « projecteur » (inspirée des cartes spotlight de Vengeance UI) : une lumière douce suit la souris
// et éclaire le bord de la carte. Rien sur écran tactile ni sous « réduire les animations ».
import { useRef } from 'react';
import * as stylex from '@stylexjs/stylex';

const SURVOL = stylex.when.ancestor(':hover');
const marqueur = stylex.defaultMarker();
const s = stylex.create({
  cadre: { position: 'relative', borderRadius: 12, height: '100%' },
  lumiere: {
    position: 'absolute', inset: 0, borderRadius: 'inherit', pointerEvents: 'none', zIndex: 1,
    backgroundImage: 'radial-gradient(260px circle at var(--x, 50%) var(--y, 50%), rgba(52, 211, 153, .12), transparent 70%)',
    opacity: { default: 0, [SURVOL]: 'var(--allume, 1)' },
    transitionProperty: 'opacity', transitionDuration: '220ms',
    '@media (prefers-reduced-motion: reduce)': { display: 'none' },
    '@media (hover: none)': { display: 'none' },
  },
  bord: {
    position: 'absolute', inset: 0, borderRadius: 'inherit', pointerEvents: 'none', zIndex: 1, padding: 1,
    backgroundImage: 'radial-gradient(200px circle at var(--x, 50%) var(--y, 50%), rgba(52, 211, 153, .75), transparent 72%)',
    WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
    WebkitMaskComposite: 'xor',
    maskComposite: 'exclude',
    opacity: { default: 0, [SURVOL]: 'var(--allume, 1)' },
    transitionProperty: 'opacity', transitionDuration: '220ms',
    '@media (prefers-reduced-motion: reduce)': { display: 'none' },
    '@media (hover: none)': { display: 'none' },
  },
});

export function Projecteur({ children }) {
  const ref = useRef(null);
  const suivre = (e) => {
    const r = ref.current.getBoundingClientRect();
    ref.current.style.setProperty('--allume', e.target.closest?.('[data-graphe], table') ? '0' : '1');
    ref.current.style.setProperty('--x', e.clientX - r.left + 'px');
    ref.current.style.setProperty('--y', e.clientY - r.top + 'px');
  };
  return (
    <div ref={ref} onPointerMove={suivre} {...stylex.props(s.cadre, marqueur)}>
      {children}
      <span aria-hidden="true" {...stylex.props(s.lumiere)} />
      <span aria-hidden="true" {...stylex.props(s.bord)} />
    </div>
  );
}
