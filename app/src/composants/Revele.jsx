// Apparition au défilement : la section monte de 16 px et apparaît, une seule fois, quand elle entre à l'écran.
// Rien ne bouge sous « réduire les animations ».
import { useEffect, useRef, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import { reduit } from './anim.js';

const s = stylex.create({
  base: {
    transitionProperty: 'opacity, transform', transitionDuration: '700ms', transitionTimingFunction: 'var(--ease-entrance)',
    '@media (prefers-reduced-motion: reduce)': { transitionDuration: '0ms' },
  },
  cache: { opacity: 0, transform: 'translateY(16px)' },
  delai: (ms) => ({ transitionDelay: ms + 'ms' }),
});

export function Revele({ children, delai = 0, as: Balise = 'section', label }) {
  const ref = useRef(null);
  const [vu, setVu] = useState(() => reduit() || typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    if (vu) return undefined;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVu(true); io.disconnect(); } }, { rootMargin: '0px 0px -8% 0px' });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [vu]);
  return <Balise ref={ref} aria-label={label} {...stylex.props(s.base, !vu && s.cache, s.delai(delai))}>{typeof children === 'function' ? children(vu) : children}</Balise>;
}
