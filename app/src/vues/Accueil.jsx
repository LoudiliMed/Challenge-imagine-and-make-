// Accueil : titre, recherche, demi-cercle des clients, chiffres de la semaine, missions à proposer,
// échéances, suivi, secteurs et pôles.
import { useRef, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import { VStack, HStack } from '@astryxdesign/core/Layout';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { Carousel } from '@astryxdesign/core/Carousel';
import { Grid } from '@astryxdesign/core/Grid';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Divider } from '@astryxdesign/core/Divider';
import { Orbe } from '../composants/Orbe.jsx';
import { Fleche, porteFleche } from '../composants/Fleche.jsx';
import { useTween, reduit } from '../composants/anim.js';
import { commun } from '../composants/commun.stylex.js';
import { dc, court, keur, missions, semaine } from '../donnees.js';
import { marque } from '../marque.stylex.js';
import { exporterSuivi } from './Entreprises.jsx';

const s = stylex.create({
  titre: { fontFamily: '"Inter Tight", Inter, sans-serif', fontSize: 'clamp(40px, 6vw, 84px)', lineHeight: 1.02, letterSpacing: '-0.03em', fontWeight: 600, textAlign: 'center', textWrap: 'balance', margin: 0, maxWidth: 980 },
  orbe: { width: 'min(780px, 100%)' },
  grand: { fontFamily: '"Inter Tight", Inter, sans-serif', fontSize: 44, lineHeight: 1, fontWeight: 600, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums', color: marque.emeraude },
  date: { color: marque.mandarineTexte, fontWeight: 600, minWidth: 64, fontVariantNumeric: 'tabular-nums' },
  ligne: { width: '100%', textAlign: 'start', background: 'none', borderWidth: 0, paddingBlock: 8, paddingInline: 0, cursor: 'pointer', borderRadius: 6 },
  chiffre: { fontSize: 28, fontWeight: 600, fontVariantNumeric: 'tabular-nums' },
  ancre: { scrollMarginTop: 96 },
  equilibre: { textWrap: 'balance' },
  rail: { display: 'block', height: 6, borderRadius: 3, backgroundColor: 'var(--color-background-muted)', overflow: 'hidden' },
  barre: { display: 'block', height: '100%', borderRadius: 3, backgroundColor: marque.gris, transformOrigin: 'left', transitionProperty: 'transform', transitionDuration: '420ms', transitionTimingFunction: 'var(--ease-entrance)' },
  barreFin: { backgroundColor: marque.emeraude },
  part: (r) => ({ transform: `scaleX(${Math.max(0.004, r)})` }),
});

function Indicateur({ cible, format, lib, qual, label, onClick }) {
  const v = useTween(cible, { duree: 700, depuisZero: true });
  return (
    <ClickableCard label={label} onClick={onClick} padding={5} xstyle={porteFleche}>
      <VStack gap={2}>
        <span {...stylex.props(s.grand)}>{format(v)}</span>
        <Text weight="medium">{lib}</Text>
        <HStack hAlign="between" vAlign="center" gap={2}><Text type="supporting">{qual}</Text><Fleche /></HStack>
      </VStack>
    </ClickableCard>
  );
}

export function Accueil({ D, aller, ouvrir, suivi }) {
  const [q, setQ] = useState('');
  const agenda = useRef(null);
  const S = semaine(D);
  const M = missions(D);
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
    <VStack gap={10} paddingInline={6} paddingBlock={10}>
      <VStack gap={6} hAlign="center">
        <Text color="secondary">Semaine du {D.semaineLib}, {D.nbClients} dossiers</Text>
        <h1 {...stylex.props(s.titre)}>Qui appeler cette semaine, et pourquoi</h1>
        <Text type="large" color="secondary" justify="center">Prométhée lit l’actualité, repère les clients touchés et prépare la mission</Text>
        <HStack gap={3} hAlign="center" wrap="wrap">
          <Button label="Clients à appeler" variant="primary" size="lg" endContent={<Fleche />} onClick={() => aller('profil', 'associe')} />
          <Button label="Matrices" variant="secondary" size="lg" onClick={() => aller('matrices', 'quad')} />
        </HStack>
        <TextInput type="search" label="Rechercher" isLabelHidden placeholder="Code client, secteur ou sujet" value={q} onChange={setQ} onEnter={chercher} startIcon="search" width="min(520px, 100%)" />
        <div {...stylex.props(s.orbe)}><Orbe D={D} onClient={ouvrir.client} /></div>
        <Text type="supporting" justify="center">Approchez un point pour voir le client, cliquez pour ouvrir sa fiche</Text>
      </VStack>

      <VStack gap={4}>
        <Heading level={2}>La semaine en chiffres</Heading>
        <Grid columns={{ minWidth: 230, repeat: 'fit' }} gap={4}>
          <Indicateur cible={S.cetteSemaine} format={(v) => Math.round(v)} lib="clients à appeler cette semaine" qual={'sur ' + S.fav + ' signaux favorables'}
            label="Voir les clients à appeler" onClick={() => aller('profil', 'associe')} />
          <Indicateur cible={S.gain} format={(v) => keur(v)} lib="d’écart chiffré avec le secteur, par an" qual={'sur ' + S.nbGains + ' missions'}
            label="Voir les missions" onClick={() => aller('matrices', 'missions')} />
          <Indicateur cible={S.ech} format={(v) => Math.round(v)} lib={'échéances d’ici le ' + (S.echFin ? dc(S.echFin) : '—')} qual={'touchent ' + S.echClients + ' clients'}
            label="Voir les échéances" onClick={() => agenda.current?.scrollIntoView({ behavior: reduit() ? 'auto' : 'smooth', block: 'start' })} />
          <Indicateur cible={S.tension} format={(v) => Math.round(v)} lib="trésoreries à surveiller" qual={'dont ' + S.decouvert + ' déjà négatives'}
            label="Voir la trésorerie" onClick={() => aller('matrices', 'treso')} />
        </Grid>
      </VStack>

      <VStack gap={4}>
        <HStack hAlign="between" vAlign="end" wrap="wrap" gap={2}>
          <VStack gap={1}><Heading level={2}>Missions à proposer</Heading><Text color="secondary">{M.length} missions, triées par nombre de clients</Text></VStack>
          <Button label="Toutes les missions" variant="ghost" endContent={<Fleche />} onClick={() => aller('matrices', 'missions')} />
        </HStack>
        <Carousel gap={3} hasButtons hasSnap label="Missions à proposer">
          {M.map((m) => (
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
          ))}
        </Carousel>
      </VStack>

      <Grid columns={{ minWidth: 320, max: 2, repeat: 'fit' }} gap={4}>
        <div ref={agenda} {...stylex.props(s.ancre)}>
          <Card padding={5}>
            <VStack gap={2}>
              <Heading level={2}>À ne pas manquer</Heading>
              {ech.map((i, k) => (
                <VStack key={i.id} gap={0}>
                  {k > 0 && <Divider />}
                  <button type="button" onClick={() => ouvrir.item(i.id)} {...stylex.props(s.ligne, commun.focus, commun.presse, commun.survol)}>
                    <HStack gap={3} vAlign="start"><span {...stylex.props(s.date)}>{dc(i.date)}</span>
                      <VStack gap={0}><Text>{court(i.titre)}</Text><Text type="supporting">{i.clients.length} client{i.clients.length > 1 ? 's' : ''}</Text></VStack></HStack>
                  </button>
                </VStack>
              ))}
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
                  <span {...stylex.props(s.rail)}><span {...stylex.props(s.barre, fin && s.barreFin, s.part(fav.length ? v / fav.length : 0))} /></span>
                </VStack>
              ))}
            </VStack>
            <Button label="Exporter le suivi (CSV)" variant="secondary" onClick={() => exporterSuivi(D, suivi)} />
          </VStack>
        </Card>
      </Grid>

      <VStack gap={4}>
        <Heading level={2}>Par secteur d’activité</Heading>
        <Grid columns={{ minWidth: 240, repeat: 'fill' }} gap={3}>
          {D.secteurs.map((sc) => (
            <ClickableCard key={sc.naf} label={sc.act} onClick={() => aller('secteur', sc.naf)} padding={4} xstyle={porteFleche}>
              <VStack gap={2}>
                <Heading level={3} xstyle={s.equilibre}>{sc.act}</Heading>
                <Text type="supporting">{sc.codes.length} client{sc.codes.length > 1 ? 's' : ''}, code NAF {sc.naf}</Text>
                <HStack hAlign="between" vAlign="center"><Text weight="medium">{aAppeler(sc)} à appeler</Text><Fleche /></HStack>
              </VStack>
            </ClickableCard>
          ))}
        </Grid>
      </VStack>

      <VStack gap={4}>
        <Heading level={2}>Par pôle du cabinet</Heading>
        <HStack gap={2} wrap="wrap">
          {roles.map((r) => <Button key={r.id} label={r.nom} variant="secondary" onClick={() => aller('profil', r.id)} />)}
        </HStack>
      </VStack>
      <Text type="supporting">Portefeuille fictif de démonstration</Text>
    </VStack>
  );
}
