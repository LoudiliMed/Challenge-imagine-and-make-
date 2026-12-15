// Thème Prométhée : le thème neutre d'Astryx, avec l'émeraude comme accent
// et la mandarine pour l'action principale et les priorités.
import { defineTheme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral';

export const theme = defineTheme({
  name: 'promethee',
  extends: neutralTheme,
  color: { accent: '#047857' },
  typography: { body: { family: 'Inter' } },
  tokens: {
    '--color-accent': ['#047857', '#34d399'],
    '--color-on-accent': ['#ffffff', '#052e22'],
    '--color-background-page': ['#f7faf8', '#06140f'],
    // trois graisses seulement (400, 500, 600) : le thème neutre met les titres de niveau 3 et 4 en gras
    '--text-heading-3-weight': 'var(--font-weight-semibold)',
    '--text-heading-4-weight': 'var(--font-weight-semibold)',
  },
});
