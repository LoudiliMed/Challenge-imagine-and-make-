// Variable CSS liée au défilement : --p va de 0 à 1 selon la position de l'élément dans la fenêtre.
// Rien n'est posé sous « réduire les animations » : l'élément garde sa valeur par défaut (pleine taille).
import { useEffect } from 'react';
import { reduit } from './anim.js';

export function useDefilement(ref, calcul, nom = '--p') {
  useEffect(() => {
    if (reduit()) return undefined;
    const el = ref.current;
    if (!el) return undefined;
    let id = 0;
    const maj = () => { id = 0; const v = Math.min(1, Math.max(0, calcul(el.getBoundingClientRect(), window.innerHeight))); el.style.setProperty(nom, v.toFixed(3)); };
    const f = () => { if (!id) id = requestAnimationFrame(maj); };
    maj();
    window.addEventListener('scroll', f, { passive: true });
    window.addEventListener('resize', f);
    return () => { window.removeEventListener('scroll', f); window.removeEventListener('resize', f); cancelAnimationFrame(id); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
