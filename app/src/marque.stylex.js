// Couleurs de la marque Prométhée, en variables StyleX (claire / sombre).
import * as stylex from '@stylexjs/stylex';

const SOMBRE = '@media (prefers-color-scheme: dark)';
export const marque = stylex.defineVars({
  emeraude: { default: '#064e3b', [SOMBRE]: '#34d399' },
  mandarine: { default: '#ea580c', [SOMBRE]: '#fb923c' },
  mandarineTexte: { default: '#c2410c', [SOMBRE]: '#fb923c' },
  ambre: { default: '#b45309', [SOMBRE]: '#fbbf24' },
  gris: { default: '#9ca3af', [SOMBRE]: '#6b7280' },
  vert: { default: '#10b981', [SOMBRE]: '#34d399' },
  orbe: { default: '#e1f3ea', [SOMBRE]: '#0f2e23' },
  trait: { default: 'rgba(5,46,34,.18)', [SOMBRE]: 'rgba(230,244,238,.18)' },
  chaleur0: { default: '#d1f2e3', [SOMBRE]: '#143c30' },
  surFonce: { default: '#ffffff', [SOMBRE]: '#052e22' },
  encre: { default: '#052e22', [SOMBRE]: '#e6f4ee' },
  bande: { default: 'rgba(110,231,183,.4)', [SOMBRE]: 'rgba(52,211,153,.25)' },
  chaleur1: { default: '#064e3b', [SOMBRE]: '#6ee7b7' },
});
