// Cascade : les cartes d'une section entrent l'une après l'autre (montée de 18 px et fondu, 70 ms d'écart)
// quand la section devient visible. Rien ne bouge sous « réduire les animations ».
import { Children } from 'react';
import * as stylex from '@stylexjs/stylex';

const monte = stylex.keyframes({ from: { opacity: 0, transform: 'translateY(18px)' }, to: { opacity: 1, transform: 'none' } });
const s = stylex.create({
  item: { minWidth: 0 },
  attend: { opacity: 0 },
  joue: {
    animationName: monte, animationDuration: '640ms', animationTimingFunction: 'cubic-bezier(.2, .8, .2, 1)', animationFillMode: 'backwards',
    '@media (prefers-reduced-motion: reduce)': { animationName: 'none' },
  },
  retard: (ms) => ({ animationDelay: ms + 'ms' }),
});

export function cascade(vu, enfants, { debut = 120, pas = 70 } = {}) {
  return Children.toArray(enfants).map((e, i) => (
    <div key={e.key ?? i} {...stylex.props(s.item, vu ? s.joue : s.attend, vu && s.retard(debut + i * pas))}>{e}</div>
  ));
}
