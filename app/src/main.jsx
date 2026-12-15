import '@astryxdesign/core/reset.css';
import '@astryxdesign/core/astryx.css';
import '@astryxdesign/theme-neutral/theme.css';
import { createRoot } from 'react-dom/client';
import { Theme } from '@astryxdesign/core/theme';
import { theme } from './theme.js';
import App from './App.jsx';

createRoot(document.getElementById('racine')).render(
  <Theme theme={theme} mode="system">
    <App />
  </Theme>,
);
