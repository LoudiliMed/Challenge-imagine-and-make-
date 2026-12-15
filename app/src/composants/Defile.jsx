// Bandeau des actualités de la semaine : il défile lentement, s'arrête au survol ou au clavier.
// Sous « réduire les animations », il devient une rangée que l'on fait glisser à la main.
import * as stylex from '@stylexjs/stylex';
import { marque } from '../marque.stylex.js';
import { commun } from './commun.stylex.js';
import { dc, court } from '../donnees.js';

const glisse = stylex.keyframes({ from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } });
const s = stylex.create({
  cadre: {
    overflow: 'hidden', width: '100%',
    maskImage: 'linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent)',
    '@media (prefers-reduced-motion: reduce)': { overflowX: 'auto' },
  },
  rail: {
    display: 'flex', width: 'max-content', gap: 8,
    animationName: glisse, animationDuration: '90s', animationTimingFunction: 'linear', animationIterationCount: 'infinite',
    animationPlayState: { default: 'running', ':hover': 'paused', ':focus-within': 'paused' },
    '@media (prefers-reduced-motion: reduce)': { animationName: 'none' },
  },
  item: {
    display: 'inline-flex', alignItems: 'baseline', gap: 10, whiteSpace: 'nowrap',
    paddingBlock: 10, paddingInline: 16, borderRadius: 999, borderWidth: 1, borderStyle: 'solid', borderColor: marque.trait,
    backgroundColor: { default: 'var(--color-background-card)', ':hover': 'var(--color-background-muted)' },
    color: 'var(--color-text-primary)', font: 'inherit', fontSize: 14, cursor: 'pointer',
  },
  date: { color: marque.mandarineTexte, fontWeight: 600, fontVariantNumeric: 'tabular-nums' },
});

export function Defile({ items, onItem }) {
  const liste = [...items, ...items];
  return (
    <div {...stylex.props(s.cadre)}>
      <div {...stylex.props(s.rail)}>
        {liste.map((i, k) => (
          <button key={i.id + k} type="button" tabIndex={k < items.length ? 0 : -1} aria-hidden={k >= items.length || undefined}
            onClick={() => onItem(i.id)} {...stylex.props(s.item, commun.focus, commun.presse)}>
            <span {...stylex.props(s.date)}>{i.date ? dc(i.date) : 'Cette semaine'}</span>{court(i.titre, 70)}
          </button>
        ))}
      </div>
    </div>
  );
}
