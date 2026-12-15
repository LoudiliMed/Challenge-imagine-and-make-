// Vue d'un secteur : chiffres médians, actualités qui le touchent, clients du secteur.
import { VStack } from '@astryxdesign/core/Layout';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Card } from '../composants/Carte.jsx';
import { Grid } from '@astryxdesign/core/Grid';
import { Table } from '@astryxdesign/core/Table';
import { Button } from '@astryxdesign/core/Button';
import { keur, ev, pc, dc, mediane } from '../donnees.js';
import { Statut } from '../composants/Etat.jsx';
import { ChiffreRoulant } from '../composants/ChiffreRoulant.jsx';

export const touche = (i, sc) => i.clients.filter((x) => sc.codes.includes(x.code)).length;

export function Chiffre({ lib, val, sous, roule = false }) {
  return (
    <Card padding={4}>
      <VStack gap={1}><Text type="supporting">{lib}</Text><Text type="large" weight="semibold" hasTabularNumbers>{roule ? <ChiffreRoulant valeur={String(val)} delai={180} /> : val}</Text>{sous && <Text type="supporting">{sous}</Text>}</VStack>
    </Card>
  );
}

export function Secteur({ D, naf, ouvrir }) {
  const sc = D.sect[naf];
  const cl = sc.codes.map((k) => D.clients[k]);
  const aApp = sc.codes.filter((k) => D.opp[k]?.cat === 'favorable').length;
  const its = D.items.map((i) => ({ id: i.id, i, n: touche(i, sc) })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n || b.i.imp - a.i.imp);
  const cli = [...sc.codes].sort((a, b) => D.sujets[b].length - D.sujets[a].length).map((k) => ({ id: k, ...D.clients[k], n: D.sujets[k].length }));
  return (
    <VStack gap={6} paddingInline={6} paddingBlock={8}>
      <VStack gap={1}><Heading level={1}>{sc.act}</Heading><Text color="secondary">{sc.codes.length} clients, code NAF {sc.naf}</Text></VStack>
      <Grid columns={{ minWidth: 160, repeat: 'fit' }} gap={3}>
        <Chiffre roule lib="Clients" val={sc.codes.length} />
        <Chiffre roule lib="CA médian" val={keur(mediane(cl.map((c) => c.ca)))} />
        <Chiffre roule lib="Évolution médiane" val={ev(mediane(cl.map((c) => c.ev)))} />
        <Chiffre roule lib="Salaires médians" val={pc(mediane(cl.map((c) => c.ms)))} sous="du CA" />
        <Chiffre roule lib="À appeler" val={aApp} />
      </Grid>
      <VStack gap={2}>
        <Heading level={2}>Actualités qui le touchent ({its.length})</Heading>
        <Card padding={3}><Table data={its} idKey="id" hasHover density="compact" columns={[
          { key: 't', header: 'Actualité', renderCell: (r) => <Button label={r.i.titre} variant="ghost" size="sm" onClick={() => ouvrir.item(r.id)} /> },
          { key: 'n', header: 'Clients', align: 'end', renderCell: (r) => r.n + '/' + sc.codes.length },
          { key: 'd', header: 'Échéance', renderCell: (r) => (r.i.date ? dc(r.i.date) : '—') },
          { key: 'a', header: 'À faire', renderCell: (r) => <Text type="supporting">{r.i.action || ''}</Text> },
        ]} /></Card>
      </VStack>
      <VStack gap={2}>
        <Heading level={2}>Clients du secteur</Heading>
        <Card padding={3}><Table data={cli} idKey="id" hasHover density="compact" columns={[
          { key: 'id', header: 'Client', renderCell: (r) => <Button label={r.id} variant="ghost" size="sm" onClick={() => ouvrir.client(r.id)} /> },
          { key: 'ca', header: 'CA', align: 'end', renderCell: (r) => keur(r.ca) },
          { key: 'ev', header: 'Évolution', align: 'end', renderCell: (r) => ev(r.ev) },
          { key: 'n', header: 'Sujets', align: 'end' },
          { key: 's', header: 'Statut', renderCell: (r) => <Statut D={D} code={r.id} /> },
        ]} /></Card>
      </VStack>
    </VStack>
  );
}
