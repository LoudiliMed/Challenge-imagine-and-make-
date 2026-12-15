// Détail d'une actualité : à faire, lecture sur cinq angles, clients concernés, source.
import { VStack, HStack } from '@astryxdesign/core/Layout';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '../composants/Carte.jsx';
import { Link } from '@astryxdesign/core/Link';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';
import { Table } from '@astryxdesign/core/Table';
import { Harvey, niveau, libNiveau } from '../composants/Harvey.jsx';
import { eur, restau } from '../donnees.js';

const ANGLES = { economique: 'Économique', fiscal: 'Fiscal', social: 'Social', juridique: 'Juridique', dateApplication: 'Application' };
const STATUT = { en_vigueur: 'En vigueur', projet: 'Projet de texte', jurisprudence: 'Jurisprudence', conjoncture: 'Conjoncture' };

export function Actualite({ D, id, ouvrir }) {
  const i = D.item[id], s = i.source || {};
  const angles = Object.entries(ANGLES).filter(([k]) => { const v = (i.angles || {})[k]; return v && !/^aucun/i.test(v); });
  return (
    <VStack gap={5} key={id}>
      <VStack gap={1}><Text type="supporting">{STATUT[i.statut] || ''}</Text><Heading level={2}>{i.titre}</Heading></VStack>
      {i.action && <Card padding={4}><Text><Text weight="semibold">À faire : </Text>{i.action}</Text></Card>}
      {angles.length > 0 && (
        <MetadataList columns={1} label={{ position: 'start', width: 120 }}>
          {angles.map(([k, l]) => <MetadataListItem key={k} label={l}><Text>{i.angles[k]}</Text></MetadataListItem>)}
        </MetadataList>
      )}
      <VStack gap={2}>
        <Heading level={3}>Clients concernés ({i.clients.length})</Heading>
        {i.clients.length ? (
          <>
            <HStack gap={2} wrap="wrap">{[...i.clients].sort((a, b) => b.s - a.s).map((x) => <Button key={x.code} label={x.code} icon={<Harvey v={niveau(x.s)} />} tooltip={libNiveau(niveau(x.s))} variant="secondary" size="sm" onClick={() => ouvrir.client(x.code)} />)}</HStack>
            <Text type="supporting">Le disque se remplit avec l’enjeu pour le client : un quart, faible ; plein, très fort</Text>
          </>
        ) : <Text color="secondary">Aucun</Text>}
      </VStack>
      <Text type="supporting">Source : {s.nom}{s.reference ? ', ' + s.reference : ''}{s.url && <>, <Link href={s.url} isExternalLink>consulter</Link></>}</Text>
    </VStack>
  );
}

export function Mission({ D, m, naf, x, ouvrir }) {
  const rows = x.codes.map((k) => {
    const p = D.opp[k]?.pistes.find((y) => y.m === m) || {};
    return { id: k, act: D.clients[k].act, signal: p.signal || '', g: p.g || 0 };
  }).sort((a, b) => b.g - a.g);
  return (
    <VStack gap={4}>
      <VStack gap={1}><Text type="supporting">{naf ? D.sect[naf].act : 'Tous secteurs'}</Text><Heading level={2}>{m}</Heading></VStack>
      <Text weight="medium">{x.codes.length} client{x.codes.length > 1 ? 's' : ''}{x.g > 0 ? ', ' + eur(x.g) + ' par an d’écart avec la moyenne du secteur' : ''}</Text>
      <Table data={rows} idKey="id" density="compact" columns={[
        { key: 'id', header: 'Client', renderCell: (r) => <Button label={r.id} variant="ghost" size="sm" onClick={() => ouvrir.client(r.id)} /> },
        { key: 'act', header: 'Activité', renderCell: (r) => <Text type="supporting">{restau(r.act)}</Text> },
        { key: 'signal', header: 'Signal', renderCell: (r) => <Text type="supporting">{r.signal}</Text> },
        { key: 'g', header: 'Écart / an', align: 'end', renderCell: (r) => (r.g > 0 ? eur(r.g) : '—') },
      ]} />
    </VStack>
  );
}
