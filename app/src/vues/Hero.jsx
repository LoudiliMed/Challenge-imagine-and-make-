// Haut de l'accueil : une photo pleine largeur du cabinet (un immeuble de bureaux à l'heure bleue, les étages éclairés),
// le titre, deux actions, trois faits et les chiffres de la semaine.
// Mouvement : entrée échelonnée au chargement, photo qui se pose, braises, chiffres qui défilent,
// et une sortie liée au défilement (la photo recule et s'assombrit, le texte s'efface).
import { useEffect, useRef } from 'react';
import * as stylex from '@stylexjs/stylex';
import { HStack } from '@astryxdesign/core/Layout';
import { CheckIcon } from '@heroicons/react/16/solid';
import { Braises } from '../composants/Braises.jsx';
import { Pilule } from '../composants/Pilule.jsx';
import { reduit } from '../composants/anim.js';
import { Mots } from '../composants/Mots.jsx';
import { ChiffreRoulant } from '../composants/ChiffreRoulant.jsx';
import { NavSurlignee } from '../composants/NavSurlignee.jsx';
import { commun } from '../composants/commun.stylex.js';
import { dc, keur } from '../donnees.js';

export const PHOTO = {
  base: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3a/M%C3%BCnster%2C_LVM%2C_B%C3%BCrogeb%C3%A4ude_--_2013_--_5149-51.jpg/',
  fichier: 'M%C3%BCnster%2C_LVM%2C_B%C3%BCrogeb%C3%A4ude_--_2013_--_5149-51.jpg',
  page: 'https://commons.wikimedia.org/wiki/File:M%C3%BCnster,_LVM,_B%C3%BCrogeb%C3%A4ude_--_2013_--_5149-51.jpg',
  auteur: 'Dietmar Rabich', titre: 'Münster, LVM, Bürogebäude -- 2013 -- 5149-51', licence: 'CC BY-SA 4.0',
};
const src = (w) => PHOTO.base + w + 'px-' + PHOTO.fichier;
// Copie locale (app/public/photos/cabinet.jpg) : la page marche aussi sans Internet. Sans elle, la photo vient de Wikimedia.
const LOCALE = './photos/cabinet.jpg';

const entree = stylex.keyframes({ from: { opacity: 0, transform: 'translateY(14px)' }, to: { opacity: 1, transform: 'none' } });
const pose = stylex.keyframes({ from: { transform: 'scale(1.08)' }, to: { transform: 'scale(1)' } });

const TITRE = '"Inter Tight", "Inter Variable", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

const s = stylex.create({
  hero: {
    position: 'relative', isolation: 'isolate', overflow: 'hidden', colorScheme: 'dark', color: '#f4f7f5',
    minHeight: '100svh',
    borderRadius: 'calc(var(--sortie, 0) * 40px)',
    transform: 'scale(calc(1 - var(--sortie, 0) * 0.06))', transformOrigin: '50% 0',
    display: 'flex', flexDirection: 'column', backgroundColor: '#0a1c26',
  },
  photo: {
    position: 'absolute', inset: 0, zIndex: -2, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 55%',
    scale: 'calc(1 + var(--sortie, 0) * 0.08)',
    animationName: pose, animationDuration: '2400ms', animationTimingFunction: 'var(--ease-entrance)',
    '@media (prefers-reduced-motion: reduce)': { animationName: 'none' },
  },
  voile: {
    position: 'absolute', inset: 0, zIndex: -1, pointerEvents: 'none',
    backgroundImage: 'radial-gradient(ellipse 62% 44% at 50% 46%, rgba(4,16,13,.5), rgba(4,16,13,0) 72%), linear-gradient(180deg, rgba(4,16,13,.74) 0%, rgba(4,16,13,.46) 30%, rgba(4,16,13,.52) 58%, rgba(4,16,13,.9) 100%)',
  },
  nuitTombe: { position: 'absolute', inset: 0, zIndex: -1, pointerEvents: 'none', backgroundColor: '#04100d', opacity: 'calc(var(--sortie, 0) * 0.7)' },
  efface: { opacity: 'calc(1 - var(--sortie, 0) * 1.4)', transform: 'translateY(calc(var(--sortie, 0) * -56px))' },
  nav: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, paddingBlock: 20, paddingInline: 'clamp(20px, 5vw, 64px)', flexWrap: 'wrap' },
  marque: { display: 'flex', alignItems: 'center', gap: 12, background: 'none', borderWidth: 0, padding: 0, color: 'inherit', cursor: 'pointer', borderRadius: 8 },
  logo: { width: 36, height: 36, borderRadius: 8 },
  nom: { fontFamily: TITRE, fontSize: 21, fontWeight: 600, whiteSpace: 'nowrap' },
  liens: { display: 'flex', alignItems: 'center', gap: 4, '@media (max-width: 760px)': { display: 'none' } },
  navAction: { '@media (max-width: 640px)': { display: 'none' } },
  centre: { flexGrow: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: 22, paddingInline: 20, paddingBlock: 24 },
  apparait: (ms) => ({
    animationName: entree, animationDuration: '800ms', animationTimingFunction: 'var(--ease-entrance)', animationFillMode: 'backwards', animationDelay: ms + 'ms',
    '@media (prefers-reduced-motion: reduce)': { animationName: 'none' },
  }),
  pastille: {
    display: 'inline-flex', alignItems: 'center', gap: 8, paddingBlock: 6, paddingInline: 14, borderRadius: 999, fontSize: 14,
    backgroundColor: 'rgba(255,255,255,.12)', borderWidth: 1, borderStyle: 'solid', borderColor: 'rgba(255,255,255,.22)',
  },
  point: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#f97316' },
  titre: { fontFamily: TITRE, fontWeight: 500, fontSize: 'clamp(42px, 6.6vw, 98px)', lineHeight: 1.02, letterSpacing: '-0.03em', margin: 0, maxWidth: 1080, textWrap: 'balance' },
  sous: { fontSize: 'clamp(17px, 1.6vw, 20px)', lineHeight: 1.5, color: 'rgba(244,247,245,.82)', margin: 0, maxWidth: 640, textWrap: 'balance' },
  faits: { display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 28, rowGap: 8, margin: 0, padding: 0, listStyle: 'none', fontSize: 16, color: 'rgba(244,247,245,.9)' },
  fait: { display: 'inline-flex', alignItems: 'center', gap: 8 },
  coche: { width: 16, height: 16, color: '#fdba74' },
  chiffres: {
    display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8,
    paddingInline: 'clamp(16px, 5vw, 64px)', paddingBottom: 'clamp(20px, 4vw, 44px)', paddingTop: 8,
    '@media (max-width: 760px)': { gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' },
  },
  chiffre: {
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, paddingBlock: 12, paddingInline: 8, borderRadius: 16,
    background: { default: 'transparent', ':hover': 'rgba(255,255,255,.08)' }, borderWidth: 0, color: 'inherit', font: 'inherit', cursor: 'pointer',
    transitionProperty: 'background-color', transitionDuration: '160ms',
  },
  valeur: { fontFamily: TITRE, fontWeight: 500, fontSize: 'clamp(34px, 4.4vw, 60px)', lineHeight: 1, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' },
  lib: { fontSize: 15, color: 'rgba(244,247,245,.82)', textAlign: 'center' },
});

function Chiffre({ valeur, lib, onClick, delai }) {
  return (
    <button type="button" onClick={onClick} {...stylex.props(s.chiffre, commun.focus)}>
      <span {...stylex.props(s.valeur)}><ChiffreRoulant valeur={valeur} delai={delai} /></span>
      <span {...stylex.props(s.lib)}>{lib}</span>
    </button>
  );
}

export function Hero({ D, S, aller, ouvrir, versClients }) {
  const ref = useRef(null);
  // --sortie va de 0 (haut de page) à 1 (photo presque sortie de l'écran)
  useEffect(() => {
    if (reduit()) return undefined;
    const el = ref.current;
    let id = 0;
    const maj = () => { id = 0; const p = Math.min(1, Math.max(0, window.scrollY / ((el.offsetHeight || 1) * 0.85))); el.style.setProperty('--sortie', p.toFixed(3)); };
    const f = () => { if (!id) id = requestAnimationFrame(maj); };
    maj();
    window.addEventListener('scroll', f, { passive: true });
    return () => { window.removeEventListener('scroll', f); cancelAnimationFrame(id); };
  }, []);
  return (
    <section ref={ref} {...stylex.props(s.hero)} aria-label="Prométhée, la semaine">
      <img src={LOCALE} width="4111" height="2741" alt="" fetchPriority="high" decoding="async"
        onError={(e) => { const i = e.currentTarget; if (i.dataset.repli) return; i.dataset.repli = '1'; i.srcset = `${src(960)} 960w, ${src(1280)} 1280w, ${src(1920)} 1920w`; i.sizes = '100vw'; i.src = src(1280); }}
        {...stylex.props(s.photo)} />
      <div aria-hidden="true" {...stylex.props(s.voile)} />
      <div aria-hidden="true" {...stylex.props(s.nuitTombe)} />
      <Braises />

      <nav {...stylex.props(s.nav)} aria-label="Navigation principale">
        <button type="button" aria-label="Prométhée, accueil" onClick={() => aller('accueil')} {...stylex.props(s.marque, commun.focus)}>
          <img src="./logo.svg" alt="" {...stylex.props(s.logo)} /><span {...stylex.props(s.nom)}>Prométhée</span>
        </button>
        <div {...stylex.props(s.liens)}>
          <NavSurlignee sombre liens={[
            { label: 'Matrices', onClick: () => aller('matrices', 'quad') },
            { label: 'Par entreprise', onClick: () => aller('entreprises') },
            { label: 'Méthode', onClick: ouvrir.methode },
          ]} />
        </div>
        <span {...stylex.props(s.navAction)}><Pilule label="Clients à appeler" petit onClick={() => aller('profil', 'associe')} /></span>
      </nav>

      <div {...stylex.props(s.centre, s.efface)}>
        <span {...stylex.props(s.pastille, s.apparait(100))}><span {...stylex.props(s.point)} />Veille de la semaine du {D.semaineLib}</span>
        <h1 aria-label="Qui appeler cette semaine, et pourquoi" {...stylex.props(s.titre)}><span aria-hidden="true"><Mots texte="Qui appeler cette semaine, et pourquoi" delai={180} pas={70} /></span></h1>
        <p {...stylex.props(s.sous, s.apparait(320))}>Prométhée lit l’actualité, repère les clients touchés et prépare la mission</p>
        <HStack gap={3} hAlign="center" wrap="wrap" xstyle={s.apparait(440)}>
          <Pilule label="Clients à appeler" onClick={() => aller('profil', 'associe')} />
          <Pilule label="Voir les clients" variante="clair" onClick={versClients} />
        </HStack>
        <ul {...stylex.props(s.faits, s.apparait(560))}>
          {[D.items.length + ' actualités lues', D.nbClients + ' FEC analysés', D.poles.length + ' pôles servis'].map((t) => (
            <li key={t} {...stylex.props(s.fait)}><CheckIcon aria-hidden="true" {...stylex.props(s.coche)} />{t}</li>
          ))}
        </ul>
      </div>

      <div {...stylex.props(s.efface)}><div {...stylex.props(s.chiffres, s.apparait(700))}>
        <Chiffre valeur={String(S.cetteSemaine)} delai={750} lib="clients à appeler cette semaine" onClick={() => aller('profil', 'associe')} />
        <Chiffre valeur={keur(S.gain)} delai={850} lib="d’écart chiffré avec le secteur, par an" onClick={() => aller('matrices', 'missions')} />
        <Chiffre valeur={String(S.ech)} delai={950} lib={'échéances d’ici le ' + (S.echFin ? dc(S.echFin) : '—')} onClick={() => aller('matrices', 'secteurs')} />
        <Chiffre valeur={String(S.tension)} delai={1050} lib="trésoreries à surveiller" onClick={() => aller('matrices', 'treso')} />
      </div></div>
    </section>
  );
}
