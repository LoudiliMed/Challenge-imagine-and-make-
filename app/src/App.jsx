// Prométhée : navigation entre les vues et panneau latéral de détail.
import { useEffect, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import { VStack, HStack } from '@astryxdesign/core/Layout';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Drawer } from '@astryxdesign/core/Drawer';
import { Center } from '@astryxdesign/core/Center';
import { useDonnees, useMemoire } from './donnees.js';
import { marque } from './marque.stylex.js';
import { commun } from './composants/commun.stylex.js';
import { Accueil } from './vues/Accueil.jsx';
import { Profil } from './vues/Profil.jsx';
import { Secteur } from './vues/Secteur.jsx';
import { Entreprises } from './vues/Entreprises.jsx';
import { Matrices } from './vues/Matrices.jsx';
import { Fiche } from './panneaux/Fiche.jsx';
import { Actualite, Mission } from './panneaux/Actualite.jsx';
import { Methode } from './panneaux/Methode.jsx';

const s = stylex.create({
  barre: { borderBottomWidth: 1, borderBottomStyle: 'solid', borderBottomColor: marque.trait, position: 'sticky', top: 0, zIndex: 5, backgroundColor: 'var(--color-background-page)' },
  flottante: { position: 'fixed', left: 0, right: 0, transitionProperty: 'transform', transitionDuration: '300ms', transitionTimingFunction: 'var(--ease-standard)', '@media (prefers-reduced-motion: reduce)': { transitionDuration: '0ms' } },
  cachee: { transform: 'translateY(-110%)' },
  large: { maxWidth: 'none' },
  marque: { display: 'flex', alignItems: 'center', gap: 12, background: 'none', borderWidth: 0, padding: 0, cursor: 'pointer', color: 'inherit', textAlign: 'start' },
  logo: { width: 36, height: 36, borderRadius: 8, flexShrink: 0 },
  nom: { fontFamily: '"Inter Tight", Inter, sans-serif', fontSize: 20, fontWeight: 600, lineHeight: 1.1, whiteSpace: 'nowrap' },
  sous: { whiteSpace: 'nowrap' },
  page: { maxWidth: 1160, marginInline: 'auto', width: '100%' },
  entree: { animationName: stylex.keyframes({ from: { opacity: 0, transform: 'translateY(8px)' }, to: { opacity: 1, transform: 'none' } }), animationDuration: '300ms', animationTimingFunction: 'var(--ease-standard)', '@media (prefers-reduced-motion: reduce)': { animationName: 'none' } },
});

export default function App() {
  const { d: D, erreur } = useDonnees();
  const [vue, setVue] = useState({ nom: 'accueil' });
  const [panneau, setPanneau] = useState(null);
  const [suivi, setSuivi] = useMemoire('veille-suivi', {});
  const [bas, setBas] = useState(false);
  useEffect(() => {
    const f = () => setBas(window.scrollY > window.innerHeight * 0.75);
    f(); window.addEventListener('scroll', f, { passive: true });
    return () => window.removeEventListener('scroll', f);
  }, []);

  if (erreur) return <Center height="100vh"><Text>Données introuvables ({erreur}). Lancez « node run.js » puis rechargez.</Text></Center>;
  if (!D) return <Center height="100vh"><Text color="secondary">Chargement…</Text></Center>;

  const aller = (nom, param) => { setVue({ nom, param }); window.scrollTo(0, 0); };
  const ouvrir = { client: (code) => setPanneau({ type: 'client', id: code }), item: (id) => setPanneau({ type: 'item', id }), methode: () => setPanneau({ type: 'methode' }), mission: (m, naf, x) => x && setPanneau({ type: 'mission', m, naf, x }) };
  const courant = (nom) => (vue.nom === nom ? 'secondary' : 'ghost');
  const ctx = { D, aller, ouvrir, suivi, setSuivi };

  return (
    <VStack>
      <header inert={vue.nom === 'accueil' && !bas ? true : undefined} {...stylex.props(s.barre, vue.nom === 'accueil' && s.flottante, vue.nom === 'accueil' && !bas && s.cachee)}>
        <HStack hAlign="between" vAlign="center" paddingInline={6} paddingBlock={3} xstyle={s.page} wrap="wrap" gap={3}>
          <button type="button" aria-label="Prométhée, accueil" onClick={() => aller('accueil')} {...stylex.props(s.marque, commun.focus)}>
            <img src="./logo.svg" alt="" {...stylex.props(s.logo)} />
            <VStack gap={0}><span {...stylex.props(s.nom)}>Prométhée</span><span {...stylex.props(s.sous)}><Text type="supporting">Voir avant, agir à temps</Text></span></VStack>
          </button>
          <HStack gap={1} wrap="wrap" vAlign="center">
            <Button label="Matrices" variant={courant('matrices')} aria-current={vue.nom === 'matrices' ? 'page' : undefined} onClick={() => aller('matrices', 'quad')} />
            <Button label="Par entreprise" variant={courant('entreprises')} aria-current={vue.nom === 'entreprises' ? 'page' : undefined} onClick={() => aller('entreprises')} />
            <Button label="Méthode" variant="ghost" onClick={ouvrir.methode} />
            <Button label="Clients à appeler" variant="primary" onClick={() => aller('profil', 'associe')} />
          </HStack>
        </HStack>
      </header>

      <main key={vue.nom + (vue.param || '')} {...stylex.props(s.page, s.entree, vue.nom === 'accueil' && s.large)}>
        {vue.nom === 'accueil' && <Accueil {...ctx} />}
        {vue.nom === 'profil' && <Profil {...ctx} role={vue.param} />}
        {vue.nom === 'secteur' && <Secteur {...ctx} naf={vue.param} />}
        {vue.nom === 'entreprises' && <Entreprises {...ctx} />}
        {vue.nom === 'matrices' && <Matrices {...ctx} onglet={vue.param || 'quad'} />}
      </main>

      <Drawer isOpen={!!panneau} onOpenChange={(o) => !o && setPanneau(null)} label="Détail" width={600} padding={6}>
        {panneau?.type === 'client' && <Fiche {...ctx} code={panneau.id} />}
        {panneau?.type === 'item' && <Actualite {...ctx} id={panneau.id} />}
        {panneau?.type === 'methode' && <Methode {...ctx} />}
        {panneau?.type === 'mission' && <Mission {...ctx} m={panneau.m} naf={panneau.naf} x={panneau.x} />}
      </Drawer>
    </VStack>
  );
}
