// Navigation avec surlignage glissant (inspiré du « Motion Highlight » d'Animate UI et de la barre
// « spotlight » de Vengeance UI) : une pastille glisse sous le lien survolé ou qui a le focus.
// Elle se déplace par clip-path (pas de largeur animée) et part de sa dernière position.
import { useRef, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import { commun } from './commun.stylex.js';

const s = stylex.create({
  rang: { position: 'relative', display: 'flex', alignItems: 'center', gap: 2 },
  pastille: {
    position: 'absolute', inset: 0, borderRadius: 10, pointerEvents: 'none',
    transitionProperty: 'clip-path, opacity', transitionDuration: '320ms, 160ms', transitionTimingFunction: 'cubic-bezier(.2, .8, .2, 1)',
    '@media (prefers-reduced-motion: reduce)': { transitionDuration: '0ms' },
  },
  clair: { backgroundColor: 'var(--color-background-muted)' },
  sombre: { backgroundColor: 'rgba(255, 255, 255, .13)' },
  cachee: { opacity: 0 },
  clip: (g, d) => ({ clipPath: `inset(0 ${d}px 0 ${g}px round 10px)` }),
  lien: {
    position: 'relative', background: 'none', borderWidth: 0, font: 'inherit', fontSize: 15, cursor: 'pointer',
    paddingBlock: 8, paddingInline: 12, borderRadius: 10, whiteSpace: 'nowrap',
    transitionProperty: 'color', transitionDuration: '160ms',
  },
  lienClair: { color: { default: 'var(--color-text-secondary)', ':hover': 'var(--color-text-primary)' } },
  lienSombre: { color: { default: 'rgba(244, 247, 245, .86)', ':hover': '#ffffff' } },
  actif: { color: 'var(--color-text-primary)', fontWeight: 500 },
});

export function NavSurlignee({ liens, sombre = false }) {
  const rang = useRef(null);
  const [r, setR] = useState({ g: 0, d: 0, vu: false });
  const viser = (e) => {
    const p = rang.current.getBoundingClientRect(), b = e.currentTarget.getBoundingClientRect();
    setR({ g: b.left - p.left, d: p.right - b.right, vu: true });
  };
  const quitter = () => setR((x) => ({ ...x, vu: false }));
  return (
    <div ref={rang} onMouseLeave={quitter} {...stylex.props(s.rang)}>
      <span aria-hidden="true" {...stylex.props(s.pastille, sombre ? s.sombre : s.clair, s.clip(r.g, r.d), !r.vu && s.cachee)} />
      {liens.map((l) => (
        <button key={l.label} type="button" aria-current={l.actif ? 'page' : undefined} onClick={l.onClick} onMouseEnter={viser} onFocus={viser} onBlur={quitter}
          {...stylex.props(s.lien, sombre ? s.lienSombre : s.lienClair, l.actif && s.actif, commun.focus)}>
          {l.label}
        </button>
      ))}
    </div>
  );
}
