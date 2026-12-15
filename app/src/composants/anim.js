// Mouvement : un nombre qui change glisse de l'ancienne valeur à la nouvelle (400 à 800 ms, sortie douce).
// Sous « réduire les animations », la valeur finale s'affiche tout de suite.
import { useEffect, useRef, useState } from 'react';

export const reduit = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function useTween(cible, { duree = 500, depuisZero = false } = {}) {
  const zero = Array.isArray(cible) ? cible.map(() => 0) : 0;
  const [v, setV] = useState(() => (depuisZero && !reduit() ? zero : cible));
  const courant = useRef(v);
  const cle = JSON.stringify(cible);
  useEffect(() => {
    if (reduit()) { courant.current = cible; setV(cible); return undefined; }
    const de = courant.current, t0 = performance.now();
    let id;
    const pas = (t) => {
      const a = Math.min(1, (t - t0) / duree), e = 1 - (1 - a) ** 3;
      const n = Array.isArray(cible) ? cible.map((c, i) => (de[i] ?? 0) + (c - (de[i] ?? 0)) * e) : de + (cible - de) * e;
      courant.current = n; setV(n);
      if (a < 1) id = requestAnimationFrame(pas);
    };
    id = requestAnimationFrame(pas);
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle]);
  return v;
}
