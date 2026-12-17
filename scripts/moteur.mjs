// Copie les modules de calcul de la chaîne (src/*.js, écrits pour Node) dans app/src/moteur/, en modules
// lisibles par le navigateur. Le site les utilise pour calculer une entreprise ajoutée à partir de son FEC,
// avec exactement les mêmes règles que `node run.js`. Lancé avant chaque `npm run dev` et `npm run build` de app/.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const sortie = join(racine, 'app/src/moteur');
mkdirSync(sortie, { recursive: true });

// Seuls ces modules servent au calcul ; aucun n'a besoin du disque pour les fonctions utilisées par le site.
const MODULES = ['fec', 'profil', 'prevision', 'scoring', 'opportunites', 'page'];

for (const nom of MODULES) {
  const code = readFileSync(join(racine, 'src', nom + '.js'), 'utf8').replace(/^#!.*\n/, '');
  writeFileSync(join(sortie, nom + '.js'), [
    `// Copie générée de src/${nom}.js par scripts/moteur.mjs : ne pas modifier ici, modifier src/${nom}.js.`,
    '/* eslint-disable */',
    'const module = { exports: {} };',
    '// Dans le navigateur, require ne fournit rien : les fonctions qui lisent le disque ne sont jamais appelées.',
    'const require = () => ({});',
    'const __dirname = "";',
    '(function (exports) {',
    code,
    '})(module.exports);',
    'export default module.exports;',
    '',
  ].join('\n'));
}
console.log(`Moteur de calcul copié dans app/src/moteur (${MODULES.length} modules).`);
