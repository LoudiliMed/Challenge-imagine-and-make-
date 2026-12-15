// Fond du site : une trame de points discrète et une lueur verte en haut de page. Autour de la souris,
// les points s'allument et une lumière douce suit le pointeur. Rien sur écran tactile.
// La photo de l'accueil et les panneaux pleins le recouvrent ; au-dessus d'un graphique ou d'un tableau, la lumière s'éteint
// pour ne pas croiser les animations du graphique.
import { useEffect, useRef } from 'react';
import * as stylex from '@stylexjs/stylex';

const POINT = '1px';
const s = stylex.create({
  fond: {
    position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none',
    backgroundImage: 'radial-gradient(ellipse 70% 45% at 50% -8%, light-dark(rgba(4,120,87,.10), rgba(52,211,153,.09)), transparent 70%)',
  },
  couche: { position: 'absolute', inset: 0 },
  points: {
    backgroundImage: `radial-gradient(circle, light-dark(rgba(5,46,34,.13), rgba(214,240,228,.075)) ${POINT}, transparent 1.6px)`,
    backgroundSize: '22px 22px',
    maskImage: 'linear-gradient(to bottom, #000 0%, rgba(0,0,0,.55) 100%)',
  },
  vifs: {
    backgroundImage: `radial-gradient(circle, light-dark(rgba(4,120,87,.7), rgba(52,211,153,.75)) 1.2px, transparent 1.8px)`,
    backgroundSize: '22px 22px',
    maskImage: 'radial-gradient(220px circle at var(--mx, -999px) var(--my, -999px), #000 0%, transparent 72%)',
    '@media (hover: none)': { display: 'none' },
  },
  lumiere: {
    backgroundImage: 'radial-gradient(460px circle at var(--mx, -999px) var(--my, -999px), light-dark(rgba(4,120,87,.07), rgba(52,211,153,.08)), transparent 70%)',
    '@media (hover: none)': { display: 'none' },
  },
});

export function Fond() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    let id = 0, x = -999, y = -999;
    const maj = () => { id = 0; el.style.setProperty('--mx', x + 'px'); el.style.setProperty('--my', y + 'px'); };
    const bouge = (e) => {
      if (e.pointerType === 'touch') return;
      const dessus = e.target.closest?.('[data-graphe], table');
      x = dessus ? -999 : e.clientX; y = dessus ? -999 : e.clientY;
      if (!id) id = requestAnimationFrame(maj);
    };
    const sort = () => { x = -999; y = -999; if (!id) id = requestAnimationFrame(maj); };
    window.addEventListener('pointermove', bouge, { passive: true });
    document.documentElement.addEventListener('mouseleave', sort);
    return () => { window.removeEventListener('pointermove', bouge); document.documentElement.removeEventListener('mouseleave', sort); cancelAnimationFrame(id); };
  }, []);
  return (
    <div ref={ref} aria-hidden="true" {...stylex.props(s.fond)}>
      <span {...stylex.props(s.couche, s.points)} />
      <span {...stylex.props(s.couche, s.vifs)} />
      <span {...stylex.props(s.couche, s.lumiere)} />
    </div>
  );
}
