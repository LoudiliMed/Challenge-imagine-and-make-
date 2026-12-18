// Prométhée : navigation entre les vues et fenêtre de détail (elle grandit depuis l'élément cliqué).
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { reduit } from './composants/anim.js';
import * as stylex from '@stylexjs/stylex';
import { VStack, HStack } from '@astryxdesign/core/Layout';
import { Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Center } from '@astryxdesign/core/Center';
import { useDonnees, useMemoire } from './donnees.js';
import { marque } from './marque.stylex.js';
import { commun } from './composants/commun.stylex.js';
import { Fenetre } from './composants/Fenetre.jsx';
import { NavSurlignee } from './composants/NavSurlignee.jsx';
import { Fond } from './composants/Fond.jsx';
import { Accueil } from './vues/Accueil.jsx';
// Tout ce qui n'est pas l'accueil est chargé à part, à l'ouverture ou dès que le navigateur est libre :
// le premier affichage ne télécharge et n'exécute que l'accueil.
const charger = {
  profil: () => import('./vues/Profil.jsx'), secteur: () => import('./vues/Secteur.jsx'),
  entreprises: () => import('./vues/Entreprises.jsx'), matrices: () => import('./vues/Matrices.jsx'),
  fiche: () => import('./panneaux/Fiche.jsx'), actualite: () => import('./panneaux/Actualite.jsx'),
  methode: () => import('./panneaux/Methode.jsx'), ajout: () => import('./panneaux/Ajout.jsx'),
};
const differe = (f, nom) => lazy(() => f().then((m) => ({ default: m[nom] })));
const Profil = differe(charger.profil, 'Profil');
const Secteur = differe(charger.secteur, 'Secteur');
const Entreprises = differe(charger.entreprises, 'Entreprises');
const Matrices = differe(charger.matrices, 'Matrices');
const Fiche = differe(charger.fiche, 'Fiche');
const Actualite = differe(charger.actualite, 'Actualite');
const Mission = differe(charger.actualite, 'Mission');
const Methode = differe(charger.methode, 'Methode');
const Ajout = differe(charger.ajout, 'Ajout');

const s = stylex.create({
  barre: { borderBottomWidth: 1, borderBottomStyle: 'solid', borderBottomColor: marque.trait, position: 'sticky', top: 0, zIndex: 5, backgroundColor: 'var(--color-background-page)' },
  flottante: { position: 'fixed', left: 0, right: 0, transitionProperty: 'transform', transitionDuration: '300ms', transitionTimingFunction: 'var(--ease-standard)', '@media (prefers-reduced-motion: reduce)': { transitionDuration: '0ms' } },
  cachee: { transform: 'translateY(-110%)' },
  large: { maxWidth: 'none' },
  avance: {
    position: 'absolute', left: 0, right: 0, bottom: -1, height: 2, backgroundColor: marque.emeraude, transformOrigin: 'left',
    transform: 'scaleX(var(--avance, 0))', pointerEvents: 'none',
  },
  marque: { display: 'flex', alignItems: 'center', gap: 12, background: 'none', borderWidth: 0, padding: 0, cursor: 'pointer', color: 'inherit', textAlign: 'start' },
  logo: { width: 36, height: 36, borderRadius: 8, flexShrink: 0 },
  nom: { fontFamily: '"Inter Tight", Inter, sans-serif', fontSize: 20, fontWeight: 600, lineHeight: 1.1, whiteSpace: 'nowrap' },
  sous: { whiteSpace: 'nowrap' },
  page: { maxWidth: 1160, marginInline: 'auto', width: '100%' },
  devant: { position: 'relative', zIndex: 1 },
  entree: { animationName: stylex.keyframes({ from: { opacity: 0, transform: 'translateY(8px)' }, to: { opacity: 1, transform: 'none' } }), animationDuration: '300ms', animationTimingFunction: 'var(--ease-standard)', '@media (prefers-reduced-motion: reduce)': { animationName: 'none' } },
});

const VT = typeof document !== 'undefined' && 'startViewTransition' in document;

export default function App() {
  const { d: D, erreur, ajouts, setAjouts } = useDonnees();
  // Une fois l'accueil affiché, les autres pages se chargent pendant que le navigateur est libre
  useEffect(() => {
    if (!D) return;
    const go = () => Object.values(charger).forEach((f) => f().catch(() => {}));
    const id = window.requestIdleCallback ? window.requestIdleCallback(go, { timeout: 4000 }) : setTimeout(go, 1500);
    return () => (window.cancelIdleCallback ? window.cancelIdleCallback(id) : clearTimeout(id));
  }, [!!D]);
  const [vue, setVue] = useState({ nom: 'accueil' });
  const [panneau, setPanneau] = useState(null);
  const [origine, setOrigine] = useState(null);
  const dernier = useRef(null);
  // Point de départ de la fenêtre : le dernier clic, ou l'élément qui a le focus au clavier
  useEffect(() => {
    const f = (e) => { dernier.current = { x: e.clientX, y: e.clientY, t: performance.now() }; };
    window.addEventListener('pointerdown', f, true);
    return () => window.removeEventListener('pointerdown', f, true);
  }, []);
  const ouvrirPanneau = (p) => {
    if (!panneau) {
      const c = dernier.current;
      if (c && performance.now() - c.t < 1500) setOrigine({ x: c.x, y: c.y });
      else { const a = document.activeElement?.getBoundingClientRect?.(); setOrigine(a && a.width ? { x: a.left + a.width / 2, y: a.top + a.height / 2 } : null); }
    }
    setPanneau(p);
  };
  const [suivi, setSuivi] = useMemoire('veille-suivi', {});
  const [bas, setBas] = useState(false);
  const entete = useRef(null);
  useEffect(() => {
    const f = () => {
      setBas(window.scrollY > window.innerHeight * 0.75);
      const h = document.documentElement.scrollHeight - window.innerHeight;
      entete.current?.style.setProperty('--avance', h > 0 ? (window.scrollY / h).toFixed(4) : '0');
    };
    f(); window.addEventListener('scroll', f, { passive: true });
    return () => window.removeEventListener('scroll', f);
  }, []);

  if (erreur) return <Center height="100vh"><Text>Données introuvables ({erreur}). Lancez « node run.js » puis rechargez.</Text></Center>;
  if (!D) return <Center height="100vh"><Text color="secondary">Chargement…</Text></Center>;

  // Changement de page : fondu enchaîné avec une légère montée (View Transitions), sinon simple apparition
  const aller = (nom, param) => {
    const go = () => { setVue({ nom, param }); window.scrollTo(0, 0); };
    if (document.startViewTransition && !reduit()) document.startViewTransition(() => flushSync(go));
    else go();
  };
  const ouvrir = { client: (code) => ouvrirPanneau({ type: 'client', id: code }), item: (id) => ouvrirPanneau({ type: 'item', id }), methode: () => ouvrirPanneau({ type: 'methode' }), mission: (m, naf, x) => x && ouvrirPanneau({ type: 'mission', m, naf, x }) };
  const courant = (nom) => (vue.nom === nom ? 'secondary' : 'ghost');
  const ajout = {
    ouvrir: () => ouvrirPanneau({ type: 'ajout' }),
    ajouter: (e) => { setAjouts([...ajouts.filter((x) => x.code !== e.code), e]); setPanneau({ type: 'client', id: e.code }); },
    retirer: (code) => { setAjouts(ajouts.filter((x) => x.code !== code)); setPanneau(null); },
  };
  const ctx = { D, aller, ouvrir, suivi, setSuivi, ajout };

  return (
    <VStack>
      <Fond />
      <header ref={entete} inert={vue.nom === 'accueil' && !bas ? true : undefined} {...stylex.props(s.barre, vue.nom === 'accueil' && s.flottante, vue.nom === 'accueil' && !bas && s.cachee)}>
        <HStack hAlign="between" vAlign="center" paddingInline={6} paddingBlock={3} xstyle={s.page} wrap="wrap" gap={3}>
          <button type="button" aria-label="Prométhée, accueil" onClick={() => aller('accueil')} {...stylex.props(s.marque, commun.focus)}>
            <img src="./logo.svg" alt="" {...stylex.props(s.logo)} />
            <VStack gap={0}><span {...stylex.props(s.nom)}>Prométhée</span><span {...stylex.props(s.sous)}><Text type="supporting">Voir avant, agir à temps</Text></span></VStack>
          </button>
          <HStack gap={1} wrap="wrap" vAlign="center">
            <NavSurlignee liens={[
              { label: 'Matrices', actif: vue.nom === 'matrices', onClick: () => aller('matrices', 'quad') },
              { label: 'Par entreprise', actif: vue.nom === 'entreprises', onClick: () => aller('entreprises') },
              { label: 'Méthode', onClick: ouvrir.methode },
            ]} />
            <Button label="Clients à appeler" variant="primary" onClick={() => aller('profil', 'associe')} />
          </HStack>
        </HStack>
        <span aria-hidden="true" {...stylex.props(s.avance)} />
      </header>

      <main key={vue.nom + (vue.param || '')} {...stylex.props(s.page, s.devant, !VT && s.entree, vue.nom === 'accueil' && s.large)}>
        <Suspense fallback={<Attente />}>
          {vue.nom === 'accueil' && <Accueil {...ctx} />}
          {vue.nom === 'profil' && <Profil {...ctx} role={vue.param} />}
          {vue.nom === 'secteur' && <Secteur {...ctx} naf={vue.param} />}
          {vue.nom === 'entreprises' && <Entreprises {...ctx} />}
          {vue.nom === 'matrices' && <Matrices {...ctx} onglet={vue.param || 'quad'} />}
        </Suspense>
      </main>

      <Fenetre cle={panneau && panneau.type + (panneau.id || panneau.m || '')} origine={origine} onFermer={() => setPanneau(null)}
        label={!panneau ? 'Détail' : panneau.type === 'client' ? 'Fiche du client ' + panneau.id : panneau.type === 'item' ? 'Actualité' : panneau.type === 'methode' ? 'Méthode' : panneau.type === 'ajout' ? 'Ajouter une entreprise' : 'Mission'}>
        <Suspense fallback={<Attente />}>
          {panneau?.type === 'client' && <Fiche {...ctx} code={panneau.id} />}
          {panneau?.type === 'item' && <Actualite {...ctx} id={panneau.id} />}
          {panneau?.type === 'methode' && <Methode {...ctx} />}
          {panneau?.type === 'mission' && <Mission {...ctx} m={panneau.m} naf={panneau.naf} x={panneau.x} />}
          {panneau?.type === 'ajout' && <Ajout {...ctx} />}
        </Suspense>
      </Fenetre>
    </VStack>
  );
}

// Pendant le chargement d'une page ou d'une fiche (rare : elles sont préchargées)
function Attente() {
  return <Center style={{ minHeight: 240 }}><Text type="supporting">Chargement…</Text></Center>;
}
