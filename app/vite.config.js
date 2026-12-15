// Prométhée : application React + StyleX + Astryx.
// `npm run build` écrit l'application dans ../out (à côté de data.json produit par `node run.js`).
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import stylex from '@stylexswc/unplugin/vite';

export default defineConfig({
  base: './',
  plugins: [stylex({ useCSSLayers: true }), react()],
  build: { outDir: '../out', emptyOutDir: false, assetsDir: 'app' },
});
