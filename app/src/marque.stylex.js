// Couleurs de la marque Prométhée. light-dark() suit le mode du thème Astryx et le color-scheme local :
// un bloc en « color-scheme: dark » (photo d'accueil, panneau des clients) prend les valeurs sombres.
import * as stylex from '@stylexjs/stylex';

export const marque = stylex.defineVars({
  emeraude: 'light-dark(#064e3b, #34d399)',
  mandarine: 'light-dark(#ea580c, #fb923c)',
  mandarineTexte: 'light-dark(#c2410c, #fdba74)',
  ambre: 'light-dark(#b45309, #fbbf24)',
  gris: 'light-dark(#9ca3af, #7c8a84)',
  vert: 'light-dark(#10b981, #34d399)',
  orbe: 'light-dark(#e1f3ea, #12352a)',
  trait: 'light-dark(rgba(5,46,34,.18), rgba(230,244,238,.18))',
  surFonce: 'light-dark(#ffffff, #052e22)',
  encre: 'light-dark(#052e22, #e6f4ee)',
  bande: 'light-dark(rgba(110,231,183,.4), rgba(52,211,153,.25))',
  chaleur0: 'light-dark(#d1f2e3, #143c30)',
  chaleur1: 'light-dark(#064e3b, #6ee7b7)',
  nuit: '#0a2a21',
});
