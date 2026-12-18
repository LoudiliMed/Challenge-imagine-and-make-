// Accueil : la photo et les chiffres de la semaine, le bandeau des actualités, les clients (demi-cercle interactif),
// les missions en diapositives, les échéances et le suivi, la méthode (figures Hairline), les secteurs et les pôles.
import { useRef, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import { VStack, HStack } from '@astryxdesign/core/Layout';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '../composants/Carte.jsx';
import { ClickableCard } from '../composants/Carte.jsx';
import { Carousel } from '@astryxdesign/core/Carousel';
import { Grid } from '@astryxdesign/core/Grid';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Divider } from '@astryxdesign/core/Divider';
import { Link } from '@astryxdesign/core/Link';
import { Orbe } from '../composants/Orbe.jsx';
import { Fleche, porteFleche } from '../composants/Fleche.jsx';
import { reduit } from '../composants/anim.js';
import { useDefilement } from '../composants/defilement.js';
import { Revele } from '../composants/Revele.jsx';
import { Defile } from '../composants/Defile.jsx';
import { Mots } from '../composants/Mots.jsx';
import { cascade } from '../composants/Cascade.jsx';
import { commun } from '../composants/commun.stylex.js';
import { dc, court, keur, missions, semaine, exporterSuivi } from '../donnees.js';
import { marque } from '../marque.stylex.js';
import { Hero, PHOTO } from './Hero.jsx';
import { ETAPES, FigureEtape } from '../composants/Etapes.jsx';
import { adresseCalendrier } from '../composants/Calendrier.jsx';

const TITRE = '"Inter Tight", "Inter Variable", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

const s = stylex.create({
  page: { maxWidth: 1160, marginInline: 'auto', width: '100%', gap: 'clamp(72px, 10vw, 128px)' },
  grand: { fontFamily: TITRE, fontWeight: 500, fontSize: 'clamp(32px, 3.6vw, 48px)', lineHeight: 1.05, letterSpacing: '-0.025em', margin: 0, textWrap: 'balance' },
  large: { marginInline: 'calc((100% - min(1400px, 100vw - 24px)) / 2)' },
  panneau: {
    colorScheme: 'dark', backgroundColor: marque.nuit, color: '#eef5f1',
    borderRadius: 'calc(48px - var(--p, 1) * 20px)',
    transform: 'scale(calc(.86 + var(--p, 1) * .14))', transformOrigin: '50% 0',
    '--color-border-control': '#8fa79c',
    paddingBlock: 'clamp(28px, 4vw, 56px)', paddingInline: 'clamp(20px, 4vw, 56px)',
    display: 'grid', gridTemplateColumns: 'minmax(260px, 4fr) 8fr', alignItems: 'center', gap: 'clamp(24px, 4vw, 64px)',
    '@media (max-width: 900px)': { gridTemplateColumns: '1fr' },
  },
  place: { aspectRatio: '640 / 400', width: '100%' },
  chiffre: { fontSize: 28, fontWeight: 600, fontVariantNumeric: 'tabular-nums' },
  date: { color: marque.mandarineTexte, fontWeight: 600, minWidth: 64, fontVariantNumeric: 'tabular-nums' },
  ligne: { width: '100%', textAlign: 'start', background: 'none', borderWidth: 0, paddingBlock: 8, paddingInline: 0, cursor: 'pointer', borderRadius: 6 },
  ancre: { scrollMarginTop: 96 },
  equilibre: { textWrap: 'balance' },
  rail: { display: 'block', height: 6, borderRadius: 3, backgroundColor: 'var(--color-background-muted)', overflow: 'hidden' },
  barre: { display: 'block', height: '100%', borderRadius: 3, backgroundColor: marque.gris, transformOrigin: 'left', transitionProperty: 'transform', transitionDuration: '1100ms', transitionDelay: '250ms', transitionTimingFunction: 'cubic-bezier(.16, 1, .3, 1)', '@media (prefers-reduced-motion: reduce)': { transitionDuration: '0ms' } },
  barreFin: { backgroundColor: marque.emeraude },
  part: (r) => ({ transform: `scaleX(${Math.max(0.004, r)})` }),
});

function Entete({ sur, titre, texte, action, vu = true }) {
  return (
    <HStack hAlign="between" vAlign="end" wrap="wrap" gap={3}>
      <VStack gap={2}>
        {sur && <Text color="secondary">{sur}</Text>}
        <h2 aria-label={titre} {...stylex.props(s.grand)}><span aria-hidden="true"><Mots texte={titre} actif={vu} pas={45} /></span></h2>
        {texte && <Text color="secondary">{texte}</Text>}
      </VStack>
      {action}
    </HStack>
  );
}

export function Accueil({ D, aller, ouvrir, suivi, ajout }) {
  const [q, setQ] = useState('');
  const clients = useRef(null);
  const panneau = useRef(null);
  // Le panneau des clients grandit en entrant dans l'écran : 86 % quand il apparaît en bas, 100 % aux deux tiers
  useDefilement(panneau, (r, vh) => (vh - r.top) / (vh * 0.66));
  const agenda = useRef(null);
  const S = semaine(D);
  const M = missions(D);
  const defiler = (r) => r.current?.scrollIntoView({ behavior: reduit() ? 'auto' : 'smooth', block: 'start' });
  const chercher = () => {
    const t = q.trim(), tl = t.toLowerCase();
    if (!t) return;
    if (D.clients[t]) return ouvrir.client(t);
    const sc = D.secteurs.find((x) => x.act.toLowerCase().includes(tl) || x.naf.toLowerCase() === tl.replace('.', ''));
    if (sc) return aller('secteur', sc.naf);
    const it = D.items.find((i) => i.titre.toLowerCase().includes(tl));
    if (it) return ouvrir.item(it.id);
    aller('entreprises');
  };
  const ech = D.items.filter((i) => i.date && i.j >= -7 && i.j <= 75 && i.clients.length).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 5);
  const actus = D.items.filter((i) => i.clients.length).sort((a, b) => b.imp - a.imp || b.clients.length - a.clients.length).slice(0, 8);
  const fav = D.opps.filter((o) => o.cat === 'favorable');
  const n = (k) => fav.filter((o) => ((suivi[o.code] || {}).e || '') === k).length;
  const etapes = [
    ['Signaux favorables', fav.length],
    ['Appelés', n('appele') + n('propose') + n('signe') + n('refus')],
    ['Propositions envoyées', n('propose') + n('signe')],
    ['Missions signées', n('signe'), true],
  ];
  const roles = [{ id: 'associe', nom: 'Associé' }, ...D.poles.map((p) => ({ id: p.id, nom: 'Pôle ' + p.nom }))];
  const aAppeler = (sc) => sc.codes.filter((k) => D.opp[k]?.cat === 'favorable').length;

  return (
    <>
      <Hero D={D} S={S} aller={aller} ouvrir={ouvrir} versClients={() => defiler(clients)} />
      <VStack gap={10} paddingInline={6} paddingTop={6} paddingBottom={10} xstyle={s.page}>
        <VStack gap={6}>
        <Revele label="Actualités de la semaine"><Defile items={actus} onItem={ouvrir.item} /></Revele>

        <div ref={clients} {...stylex.props(s.ancre, s.large)}>
          <Revele as="div">{(vu) => (
            <section ref={panneau} aria-label="Vos clients" {...stylex.props(s.panneau)}>
              <VStack gap={5}>
                <VStack gap={3}>
                  <Text color="secondary">Vos clients</Text>
                  <h2 aria-label={'Les ' + D.nbClients + ' dossiers, d’un coup d’œil'} {...stylex.props(s.grand)}><span aria-hidden="true"><Mots texte={'Les ' + D.nbClients + ' dossiers, d’un coup d’œil'} actif={vu} pas={55} delai={120} /></span></h2>
                  <Text color="secondary">Chaque point est un client : à droite s’il est plus rentable que son secteur, en haut s’il est très concerné par l’actualité. Approchez la souris d’un point pour le voir, cliquez pour sa fiche.</Text>
                </VStack>
                <TextInput type="search" label="Rechercher" isLabelHidden placeholder="Code client, secteur ou sujet" value={q} onChange={setQ} onEnter={chercher} startIcon="search" width="100%" />
                <HStack gap={2} wrap="wrap">
                  <Button label="Ouvrir la matrice" variant="primary" endContent={<Fleche />} onClick={() => aller('matrices', 'quad')} />
                  <Button label="Tous les clients" variant="secondary" onClick={() => aller('entreprises')} />
                  <Button label="Ajouter une entreprise" variant="ghost" startIcon="upload" onClick={ajout.ouvrir} />
                </HStack>
              </VStack>
              {vu ? <Orbe D={D} onClient={ouvrir.client} /> : <div {...stylex.props(s.place)} />}
            </section>
          )}</Revele>
        </div>
        </VStack>

        <Revele>{(vu) => (
          <VStack gap={5}>
            <Entete vu={vu} sur="Missions" titre="Ce que vous pouvez proposer cette semaine" texte={'Les 8 premières sur ' + M.length + ', triées par nombre de clients'}
              action={<Button label="Toutes les missions" variant="ghost" endContent={<Fleche />} onClick={() => aller('matrices', 'missions')} />} />
            <Carousel gap={3} hasButtons hasSnap label="Missions à proposer">
              {cascade(vu, M.slice(0, 8).map((m) => (
                <Card key={m.id} width={300} minHeight={236} padding={5}>
                  <VStack gap={3} height="100%" hAlign="start">
                    <Text type="supporting">Pôle {D.nomPole[m.pole]}</Text>
                    <Heading level={3} xstyle={s.equilibre}>{m.m}</Heading>
                    <HStack gap={6} vAlign="end">
                      <VStack gap={0}><span {...stylex.props(s.chiffre)}>{m.codes.length}</span><Text type="supporting">client{m.codes.length > 1 ? 's' : ''}</Text></VStack>
                      {m.g > 0 && <VStack gap={0}><span {...stylex.props(s.chiffre)}>{keur(m.g)}</span><Text type="supporting">d’écart par an</Text></VStack>}
                    </HStack>
                    <Button label="Voir les clients" variant="secondary" endContent={<Fleche />} onClick={() => ouvrir.mission(m.m, null, m)} />
                  </VStack>
                </Card>
              )))}
            </Carousel>
          </VStack>
        )}</Revele>

        <Revele>{(vu) => (
          <Grid columns={{ minWidth: 320, max: 2, repeat: 'fit' }} gap={4}>
            <div ref={agenda} {...stylex.props(s.ancre)}>
              <Card padding={5}>
                <VStack gap={2}>
                  <Heading level={2}>À ne pas manquer</Heading>
                  {cascade(vu, ech.map((i, k) => (
                    <VStack key={i.id} gap={0}>
                      {k > 0 && <Divider />}
                      <button type="button" onClick={() => ouvrir.item(i.id)} {...stylex.props(s.ligne, commun.focus, commun.presse, commun.survol)}>
                        <HStack gap={3} vAlign="start"><span {...stylex.props(s.date)}>{dc(i.date)}</span>
                          <VStack gap={0}><Text>{court(i.titre)}</Text><Text type="supporting">{i.clients.length} client{i.clients.length > 1 ? 's' : ''}</Text></VStack></HStack>
                      </button>
                    </VStack>
                  )), { debut: 200, pas: 80 })}
                </VStack>
              </Card>
            </div>
            <Card padding={5}>
              <VStack gap={4}>
                <VStack gap={1}><Heading level={2}>Suivi des propositions</Heading><Text type="supporting">Des signaux favorables aux missions signées</Text></VStack>
                <VStack gap={4}>
                  {etapes.map(([lib, v, fin]) => (
                    <VStack key={lib} gap={1}>
                      <HStack hAlign="between" vAlign="end"><Text>{lib}</Text><span {...stylex.props(s.chiffre)}>{v}</span></HStack>
                      <span {...stylex.props(s.rail)}><span {...stylex.props(s.barre, fin && s.barreFin, s.part(vu && fav.length ? v / fav.length : 0))} /></span>
                    </VStack>
                  ))}
                </VStack>
                <HStack gap={2} wrap="wrap">
                  <Button label="Exporter le suivi (CSV)" variant="secondary" onClick={() => exporterSuivi(D, suivi)} />
                  <Button label="Appels dans mon agenda" variant="ghost" href={adresseCalendrier().webcal} />
                </HStack>
              </VStack>
            </Card>
          </Grid>
        )}</Revele>

        <Revele>{(vu) => (
          <VStack gap={5}>
            <Entete vu={vu} sur="Méthode" titre="Comment Prométhée travaille" texte="Survolez les figures : elles répondent au pointeur"
              action={<Button label="Lire la méthode complète" variant="ghost" endContent={<Fleche />} onClick={ouvrir.methode} />} />
            <Grid columns={{ minWidth: 240, repeat: 'fit' }} gap={4}>
              {cascade(vu, ETAPES.map(([nom, titre, ligne, label]) => (
                <Card key={titre} padding={5}>
                  <VStack gap={2}>
                    <FigureEtape nom={nom} play intensity={0.6} label={label} />
                    <Text weight="semibold">{titre}</Text>
                    <Text type="supporting">{ligne}</Text>
                  </VStack>
                </Card>
              )), { pas: 110 })}
            </Grid>
          </VStack>
        )}</Revele>

        <Revele>{(vu) => (
          <VStack gap={5}>
            <Entete vu={vu} sur="Secteurs" titre="Par secteur d’activité" />
            <Grid columns={{ minWidth: 240, repeat: 'fill' }} gap={3}>
              {cascade(vu, D.secteurs.map((sc) => (
                <ClickableCard key={sc.naf} label={sc.act} onClick={() => aller('secteur', sc.naf)} padding={4} xstyle={porteFleche}>
                  <VStack gap={2}>
                    <Heading level={3} xstyle={s.equilibre}>{sc.act}</Heading>
                    <Text type="supporting">{sc.codes.length} client{sc.codes.length > 1 ? 's' : ''}, code NAF {sc.naf}</Text>
                    <HStack hAlign="between" vAlign="center"><Text weight="medium">{aAppeler(sc)} à appeler</Text><Fleche /></HStack>
                  </VStack>
                </ClickableCard>
              )), { pas: 60 })}
            </Grid>
          </VStack>
        )}</Revele>

        <Revele>
          <VStack gap={4}>
            <Heading level={2}>Par pôle du cabinet</Heading>
            <HStack gap={2} wrap="wrap">
              {roles.map((r) => <Button key={r.id} label={r.nom} variant="secondary" onClick={() => aller('profil', r.id)} />)}
            </HStack>
          </VStack>
        </Revele>

        <VStack gap={1}>
          <Divider />
          <Text type="supporting">Portefeuille fictif de démonstration</Text>
          <Text type="supporting">Photographie : {PHOTO.auteur} / Wikimedia Commons / <Link href={PHOTO.page} isExternalLink>{PHOTO.titre}</Link> / {PHOTO.licence}. Figures animées : Hairline (MIT)</Text>
        </VStack>
      </VStack>
    </>
  );
}
