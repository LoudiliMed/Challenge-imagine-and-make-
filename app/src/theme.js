// Thème Prométhée : le thème neutre d'Astryx, des neutres teintés (papier chaud le jour, vert nuit le soir),
// l'émeraude comme accent et les polices chargées avec l'application (pas de repli en Times).
import { defineTheme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral';

const SANS = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';

export const theme = defineTheme({
  name: 'promethee',
  extends: neutralTheme,
  color: { accent: '#047857' },
  typography: { body: { family: 'Inter Variable', fallbacks: SANS } },
  tokens: {
    '--color-accent': ['#047857', '#34d399'],
    '--color-on-accent': ['#ffffff', '#052e22'],
    '--color-background-page': ['#f6f5f1', '#07120e'],
    '--color-background-body': ['#f6f5f1', '#07120e'],
    '--color-background-card': ['#ffffff', '#0d1c17'],
    '--color-background-surface': ['#ffffff', '#0d1c17'],
    '--color-background-muted': ['#ecebe5', '#152821'],
    '--color-background-popover': ['#ffffff', '#12251e'],
    '--color-border': ['rgba(16,40,30,.12)', 'rgba(214,240,228,.10)'],
    // trois graisses seulement (400, 500, 600) : le thème neutre met les titres de niveau 3 et 4 en gras
    '--text-heading-3-weight': 'var(--font-weight-semibold)',
    '--text-heading-4-weight': 'var(--font-weight-semibold)',
  },
});
