// Fenêtre de détail : elle grandit depuis l'élément cliqué et floute la page derrière.
// <dialog> natif (focus piégé, Échap, page inerte), fermeture par le fond, le bouton ou Échap.
// Sous « réduire les animations » : simple fondu de 150 ms.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import { Button } from '@astryxdesign/core/Button';
import { XMarkIcon } from '@heroicons/react/20/solid';
import { reduit } from './anim.js';

const fondu = stylex.keyframes({ from: { opacity: 0, transform: 'translateY(6px)' }, to: { opacity: 1, transform: 'none' } });

const s = stylex.create({
  dialog: {
    position: 'fixed', inset: 0, width: '100vw', height: '100dvh', maxWidth: 'none', maxHeight: 'none',
    margin: 0, padding: 0, borderWidth: 0, backgroundColor: 'transparent', color: 'inherit', overflow: 'hidden',
    '::backdrop': { backgroundColor: 'transparent' },
  },
  fond: {
    position: 'absolute', inset: 0, backgroundColor: 'rgba(3, 14, 11, .42)',
    backdropFilter: 'blur(14px) saturate(1.1)', WebkitBackdropFilter: 'blur(14px) saturate(1.1)',
  },
  cadre: { position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'clamp(10px, 3vw, 40px)', pointerEvents: 'none' },
  carte: {
    pointerEvents: 'auto', position: 'relative', width: 'min(860px, 100%)', maxHeight: '100%', overflowY: 'auto', overscrollBehavior: 'contain',
    borderRadius: 24, backgroundColor: 'var(--color-background-card)', boxShadow: '0 24px 80px rgba(0,0,0,.35)',
    borderWidth: 1, borderStyle: 'solid', borderColor: 'var(--color-border)',
    paddingInline: 'clamp(18px, 3vw, 36px)', paddingBottom: 'clamp(18px, 3vw, 36px)',
  },
  barre: { position: 'sticky', top: 0, zIndex: 1, display: 'flex', justifyContent: 'flex-end', paddingTop: 14, paddingBottom: 6, marginInline: -8, backgroundColor: 'var(--color-background-card)' },
  contenu: { animationName: fondu, animationDuration: '220ms', animationTimingFunction: 'var(--ease-entrance)', '@media (prefers-reduced-motion: reduce)': { animationName: 'none' } },
});

export function Fenetre({ cle, label, origine, onFermer, children }) {
  const d = useRef(null), carte = useRef(null), fond = useRef(null);
  const [ferme, setFerme] = useState(false);
  const ouvert = !!cle;

  useLayoutEffect(() => {
    const el = d.current;
    if (!ouvert || el.open) return;
    el.showModal();
    document.documentElement.style.overflow = 'hidden';
    const r = carte.current.getBoundingClientRect();
    if (reduit()) {
      carte.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150 });
      fond.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150 });
      return;
    }
    const o = origine || { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    carte.current.style.transformOrigin = `${o.x - r.left}px ${o.y - r.top}px`;
    carte.current.animate([{ opacity: 0, transform: 'scale(.35)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 460, easing: 'cubic-bezier(.16, 1, .3, 1)' });
    fond.current.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
  }, [ouvert, origine]);

  const fermer = async () => {
    if (ferme || !d.current?.open) return;
    setFerme(true);
    const duree = reduit() ? 120 : 240;
    const a = carte.current.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: reduit() ? 'none' : 'scale(.9)' }], { duration: duree, easing: 'cubic-bezier(.4, 0, 1, 1)', fill: 'forwards' });
    fond.current.animate([{ opacity: 1 }, { opacity: 0 }], { duration: duree, fill: 'forwards' });
    await a.finished.catch(() => {});
    d.current.close();
    document.documentElement.style.overflow = '';
    setFerme(false);
    onFermer();
  };

  useEffect(() => () => { document.documentElement.style.overflow = ''; }, []);

  return (
    <dialog ref={d} aria-label={label} onCancel={(e) => { if (e.target !== e.currentTarget) return; /* « cancel » d'un champ fichier : il remonte jusqu'ici */ e.preventDefault(); fermer(); }} {...stylex.props(s.dialog)}>
      {ouvert && (
        <>
          <div ref={fond} onClick={fermer} {...stylex.props(s.fond)} />
          <div {...stylex.props(s.cadre)}>
            <div ref={carte} {...stylex.props(s.carte)}>
              <div {...stylex.props(s.barre)}>
                <Button label="Fermer" variant="ghost" isIconOnly icon={<XMarkIcon width={20} height={20} />} onClick={fermer} />
              </div>
              <div key={cle} {...stylex.props(s.contenu)}>{children}</div>
            </div>
          </div>
        </>
      )}
    </dialog>
  );
}
