// Titre révélé mot par mot (inspiré du « Text Reveal » de Forge UI) : chaque mot sort d'un flou
// et monte de 14 px, avec un léger décalage. Rien ne bouge sous « réduire les animations ».
import * as stylex from '@stylexjs/stylex';

const net = stylex.keyframes({
  from: { opacity: 0, filter: 'blur(10px)', transform: 'translateY(14px)' },
  to: { opacity: 1, filter: 'blur(0)', transform: 'none' },
});
const s = stylex.create({
  mot: { display: 'inline-block' },
  attend: { opacity: 0 },
  joue: {
    animationName: net, animationDuration: '760ms', animationTimingFunction: 'cubic-bezier(.2, .8, .2, 1)', animationFillMode: 'backwards',
    '@media (prefers-reduced-motion: reduce)': { animationName: 'none' },
  },
  retard: (ms) => ({ animationDelay: ms + 'ms' }),
});

export function Mots({ texte, delai = 0, pas = 60, actif = true }) {
  const mots = texte.split(' ');
  return (
    <>
      {mots.map((m, i) => (
        <span key={i}>
          <span {...stylex.props(s.mot, actif ? s.joue : s.attend, actif && s.retard(delai + i * pas))}>{m}</span>
          {i < mots.length - 1 ? ' ' : ''}
        </span>
      ))}
    </>
  );
}
