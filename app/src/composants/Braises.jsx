// Braises : quelques points orangés montent lentement dans la photo d'accueil (le feu de Prométhée).
// Un canevas, sans halo ; il s'arrête hors écran et ne s'affiche pas si « réduire les animations » est actif.
import { useEffect, useRef } from 'react';
import * as stylex from '@stylexjs/stylex';
import { reduit } from './anim.js';

const s = stylex.create({ c: { position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' } });
const TEINTES = ['#f97316', '#fb923c', '#fbbf24'];

export function Braises({ n = 42 }) {
  const ref = useRef(null);
  useEffect(() => {
    if (reduit()) return undefined;
    const cv = ref.current, ctx = cv.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let w = 0, h = 0, id = 0, vis = false, t0 = 0;
    const taille = () => { const r = cv.getBoundingClientRect(); w = r.width; h = r.height; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    taille();
    const neuf = (partout) => ({ x: Math.random() * w, y: partout ? h * (0.3 + Math.random() * 0.7) : h + 8, r: 0.6 + Math.random() * 1.7, v: 10 + Math.random() * 24, a: 0.3 + Math.random() * 0.55, ph: Math.random() * 6.28, f: 0.5 + Math.random(), c: TEINTES[(Math.random() * 3) | 0] });
    const P = Array.from({ length: n }, () => neuf(true));
    const pas = (t) => {
      const dt = Math.min(0.05, (t - t0) / 1000); t0 = t;
      ctx.clearRect(0, 0, w, h);
      for (const p of P) {
        p.y -= p.v * dt; p.ph += dt * p.f; p.x += Math.sin(p.ph) * 8 * dt;
        if (p.y < h * 0.12) Object.assign(p, neuf(false));
        const vie = Math.min(1, (h - p.y) / (h * 0.2)) * Math.min(1, (p.y - h * 0.12) / (h * 0.3));
        ctx.globalAlpha = Math.max(0, p.a * vie);
        ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      }
      if (vis) id = requestAnimationFrame(pas);
    };
    const io = new IntersectionObserver(([e]) => {
      vis = e.isIntersecting && !document.hidden;
      cancelAnimationFrame(id);
      if (vis) { t0 = performance.now(); id = requestAnimationFrame(pas); }
    });
    io.observe(cv);
    const ro = new ResizeObserver(taille); ro.observe(cv);
    return () => { cancelAnimationFrame(id); io.disconnect(); ro.disconnect(); };
  }, [n]);
  return <canvas ref={ref} aria-hidden="true" {...stylex.props(s.c)} />;
}
