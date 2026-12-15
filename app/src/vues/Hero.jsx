// Haut de l'accueil, comme une page de cabinet de conseil : une photo pleine largeur (rue à l'heure bleue,
// là où vivent les restaurants clients), le titre, deux actions, trois faits vérifiables et les chiffres de la semaine.
// Mouvement : entrée échelonnée au chargement, photo qui se pose, braises, chiffres qui défilent.
import * as stylex from '@stylexjs/stylex';
import { HStack } from '@astryxdesign/core/Layout';
import { CheckIcon } from '@heroicons/react/16/solid';
import { Braises } from '../composants/Braises.jsx';
import { Pilule } from '../composants/Pilule.jsx';
import { useTween } from '../composants/anim.js';
import { commun } from '../composants/commun.stylex.js';
import { dc, keur } from '../donnees.js';

export const PHOTO = {
  base: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Esztergom_by_night_01_-_Simor_J%C3%A1nos_utca.jpg/',
  fichier: 'Esztergom_by_night_01_-_Simor_J%C3%A1nos_utca.jpg',
  page: 'https://commons.wikimedia.org/wiki/File:Esztergom_by_night_01_-_Simor_J%C3%A1nos_utca.jpg',
  auteur: 'Pudelek', licence: 'CC BY-SA 4.0',
};
const src = (w) => PHOTO.base + w + 'px-' + PHOTO.fichier;
// Copie locale (app/public/photos/rue.jpg) : la page marche aussi sans Internet. Sans elle, la photo vient de Wikimedia.
const LOCALE = './photos/rue.jpg';

const entree = stylex.keyframes({ from: { opacity: 0, transform: 'translateY(14px)' }, to: { opacity: 1, transform: 'none' } });
const pose = stylex.keyframes({ from: { transform: 'scale(1.08)' }, to: { transform: 'scale(1)' } });

const TITRE = '"Inter Tight", "Inter Variable", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

const s = stylex.create({
  hero: {
    position: 'relative', isolation: 'isolate', overflow: 'hidden', colorScheme: 'dark', color: '#f4f7f5',
    marginInline: 12, marginTop: 12, borderRadius: 28, minHeight: 'min(900px, calc(100svh - 24px))',
    display: 'flex', flexDirection: 'column', backgroundColor: '#0a1c26',
    '@media (max-width: 640px)': { marginInline: 8, marginTop: 8, borderRadius: 20 },
  },
  photo: {
    position: 'absolute', inset: 0, zIndex: -2, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '50% 58%',
    animationName: pose, animationDuration: '2400ms', animationTimingFunction: 'var(--ease-entrance)',
    '@media (prefers-reduced-motion: reduce)': { animationName: 'none' },
  },
  voile: {
    position: 'absolute', inset: 0, zIndex: -1, pointerEvents: 'none',
    backgroundImage: 'radial-gradient(ellipse 60% 42% at 50% 46%, rgba(4,16,13,.42), rgba(4,16,13,0) 70%), linear-gradient(180deg, rgba(4,16,13,.72) 0%, rgba(4,16,13,.30) 30%, rgba(4,16,13,.38) 58%, rgba(4,16,13,.88) 100%)',
  },
  nav: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, paddingBlock: 20, paddingInline: 'clamp(20px, 5vw, 64px)', flexWrap: 'wrap' },
  marque: { display: 'flex', alignItems: 'center', gap: 12, background: 'none', borderWidth: 0, padding: 0, color: 'inherit', cursor: 'pointer', borderRadius: 8 },
  logo: { width: 36, height: 36, borderRadius: 8 },
  nom: { fontFamily: TITRE, fontSize: 21, fontWeight: 600, whiteSpace: 'nowrap' },
  liens: { display: 'flex', alignItems: 'center', gap: 4, '@media (max-width: 760px)': { display: 'none' } },
  navAction: { '@media (max-width: 640px)': { display: 'none' } },
  lien: {
    background: 'none', borderWidth: 0, color: { default: 'rgba(244,247,245,.86)', ':hover': '#ffffff' }, font: 'inherit', fontSize: 15,
    paddingBlock: 8, paddingInline: 12, borderRadius: 8, cursor: 'pointer', transitionProperty: 'color', transitionDuration: '160ms',
  },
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

function Chiffre({ cible, format, lib, onClick }) {
  const v = useTween(cible, { duree: 1100, depuisZero: true });
  return (
    <button type="button" onClick={onClick} {...stylex.props(s.chiffre, commun.focus)}>
      <span {...stylex.props(s.valeur)}>{format(v)}</span>
      <span {...stylex.props(s.lib)}>{lib}</span>
    </button>
  );
}

export function Hero({ D, S, aller, ouvrir, versClients }) {
  return (
    <section {...stylex.props(s.hero)} aria-label="Prométhée, la semaine">
      <img src={LOCALE} width="3387" height="2294" alt="" fetchPriority="high" decoding="async"
        onError={(e) => { const i = e.currentTarget; if (i.dataset.repli) return; i.dataset.repli = '1'; i.srcset = `${src(960)} 960w, ${src(1280)} 1280w, ${src(1920)} 1920w`; i.sizes = '100vw'; i.src = src(1280); }}
        {...stylex.props(s.photo)} />
      <div aria-hidden="true" {...stylex.props(s.voile)} />
      <Braises />

      <nav {...stylex.props(s.nav)} aria-label="Navigation principale">
        <button type="button" aria-label="Prométhée, accueil" onClick={() => aller('accueil')} {...stylex.props(s.marque, commun.focus)}>
          <img src="./logo.svg" alt="" {...stylex.props(s.logo)} /><span {...stylex.props(s.nom)}>Prométhée</span>
        </button>
        <div {...stylex.props(s.liens)}>
          <button type="button" onClick={() => aller('matrices', 'quad')} {...stylex.props(s.lien, commun.focus)}>Matrices</button>
          <button type="button" onClick={() => aller('entreprises')} {...stylex.props(s.lien, commun.focus)}>Par entreprise</button>
          <button type="button" onClick={ouvrir.methode} {...stylex.props(s.lien, commun.focus)}>Méthode</button>
        </div>
        <span {...stylex.props(s.navAction)}><Pilule label="Clients à appeler" petit onClick={() => aller('profil', 'associe')} /></span>
      </nav>

      <div {...stylex.props(s.centre)}>
        <span {...stylex.props(s.pastille, s.apparait(100))}><span {...stylex.props(s.point)} />Veille de la semaine du {D.semaineLib}</span>
        <h1 {...stylex.props(s.titre, s.apparait(200))}>Qui appeler cette semaine, et pourquoi</h1>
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

      <div {...stylex.props(s.chiffres, s.apparait(700))}>
        <Chiffre cible={S.cetteSemaine} format={(v) => Math.round(v)} lib="clients à appeler cette semaine" onClick={() => aller('profil', 'associe')} />
        <Chiffre cible={S.gain} format={(v) => keur(v)} lib="d’écart chiffré avec le secteur, par an" onClick={() => aller('matrices', 'missions')} />
        <Chiffre cible={S.ech} format={(v) => Math.round(v)} lib={'échéances d’ici le ' + (S.echFin ? dc(S.echFin) : '—')} onClick={() => aller('matrices', 'secteurs')} />
        <Chiffre cible={S.tension} format={(v) => Math.round(v)} lib="trésoreries à surveiller" onClick={() => aller('matrices', 'treso')} />
      </div>
    </section>
  );
}
