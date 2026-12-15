// Accueil : titre, recherche, sphère des clients, échéances, suivi, secteurs et pôles.
import { useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import { VStack, HStack } from '@astryxdesign/core/Layout';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Grid } from '@astryxdesign/core/Grid';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Divider } from '@astryxdesign/core/Divider';
import { Orbe } from '../composants/Orbe.jsx';
import { dc, court } from '../donnees.js';
import { marque } from '../marque.stylex.js';
import { exporterSuivi } from './Entreprises.jsx';

const s = stylex.create({
  titre: { fontFamily: '"Inter Tight", Inter, sans-serif', fontSize: 'clamp(40px, 6vw, 84px)', lineHeight: 1.02, letterSpacing: '-0.03em', fontWeight: 600, textAlign: 'center', textWrap: 'balance', margin: 0, maxWidth: 980 },
  orbe: { width: 'min(780px, 100%)' },
  date: { color: marque.mandarine, fontWeight: 600, minWidth: 64 },
  ligne: { width: '100%', textAlign: 'start', background: 'none', borderWidth: 0, padding: '8px 0', cursor: 'pointer', color: 'inherit', ':hover': { color: marque.emeraude } },
  chiffre: { fontSize: 28, fontWeight: 600, fontVariantNumeric: 'tabular-nums' },
  tuile: { width: '100%', textAlign: 'start', background: 'none', borderWidth: 0, padding: 0, cursor: 'pointer', color: 'inherit' },
});

export function Accueil({ D, aller, ouvrir, suivi }) {
  const [q, setQ] = useState('');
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
  const roles = [{ id: 'associe', nom: 'Associé' }, ...D.poles.map((p) => ({ id: p.id, nom: 'Pôle ' + p.nom }))];

  return (
    <VStack gap={10} paddingInline={6} paddingBlock={10}>
      <VStack gap={6} hAlign="center">
        <Text color="secondary">Semaine du {D.semaineLib}, {D.nbClients} dossiers</Text>
        <h1 {...stylex.props(s.titre)}>Qui appeler cette semaine, et pourquoi</h1>
        <Text type="large" color="secondary" justify="center">Prométhée lit l’actualité, repère les clients touchés et prépare la mission.</Text>
        <HStack gap={3} hAlign="center" wrap="wrap">
          <Button label="Clients à appeler" variant="primary" size="lg" onClick={() => aller('profil', 'associe')} />
          <Button label="Matrices" variant="secondary" size="lg" onClick={() => aller('matrices', 'quad')} />
        </HStack>
        <TextInput type="search" label="Rechercher" isLabelHidden placeholder="Un client, un secteur, un sujet" value={q} onChange={setQ} onEnter={chercher} startIcon="search" width="min(520px, 100%)" />
        <div {...stylex.props(s.orbe)}><Orbe D={D} onClient={ouvrir.client} /></div>
        <Text type="supporting" justify="center">Vos {D.nbClients} clients, placés selon leur rentabilité et l’actualité qui les touche. Cliquez sur un point.</Text>
      </VStack>

      <Grid columns={{ minWidth: 320, max: 2, repeat: 'fit' }} gap={4}>
        <Card padding={5}>
          <VStack gap={2}>
            <Heading level={2}>À ne pas manquer</Heading>
            {ech.map((i, k) => (
              <VStack key={i.id} gap={0}>
                {k > 0 && <Divider />}
                <button type="button" onClick={() => ouvrir.item(i.id)} {...stylex.props(s.ligne)}>
                  <HStack gap={3} vAlign="start"><span {...stylex.props(s.date)}>{dc(i.date)}</span>
                    <VStack gap={0}><Text>{court(i.titre)}</Text><Text type="supporting">{i.clients.length} client{i.clients.length > 1 ? 's' : ''}</Text></VStack></HStack>
                </button>
              </VStack>
            ))}
          </VStack>
        </Card>
        <Card padding={5}>
          <VStack gap={4}>
            <Heading level={2}>Suivi des propositions</Heading>
            <Grid columns={2} gap={4}>
              {[['', 'clients à appeler'], ['appele', 'appelés'], ['propose', 'propositions envoyées'], ['signe', 'missions signées']].map(([k, l]) => (
                <VStack key={k} gap={0}><span {...stylex.props(s.chiffre)}>{n(k)}</span><Text type="supporting">{l}</Text></VStack>
              ))}
            </Grid>
            <Button label="Exporter le suivi (CSV)" variant="secondary" onClick={() => exporterSuivi(D, suivi)} />
          </VStack>
        </Card>
      </Grid>

      <VStack gap={4}>
        <Heading level={2}>Par secteur d’activité</Heading>
        <Grid columns={{ minWidth: 240, repeat: 'fill' }} gap={3}>
          {D.secteurs.map((sc) => (
            <Card key={sc.naf} padding={4}>
              <button type="button" onClick={() => aller('secteur', sc.naf)} {...stylex.props(s.tuile)}>
                <VStack gap={1}><Heading level={3}>{sc.act}</Heading><Text type="supporting">{sc.codes.length} client{sc.codes.length > 1 ? 's' : ''}, code NAF {sc.naf}</Text></VStack>
              </button>
            </Card>
          ))}
        </Grid>
      </VStack>

      <VStack gap={4}>
        <Heading level={2}>Par pôle du cabinet</Heading>
        <HStack gap={2} wrap="wrap">
          {roles.map((r) => <Button key={r.id} label={r.nom} variant="secondary" onClick={() => aller('profil', r.id)} />)}
        </HStack>
      </VStack>
      <Text type="supporting">Portefeuille fictif de démonstration.</Text>
    </VStack>
  );
}
