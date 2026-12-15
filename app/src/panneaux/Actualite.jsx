// Détail d'une actualité : à faire, lecture sur cinq angles, clients concernés, source.
import { VStack, HStack } from '@astryxdesign/core/Layout';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Link } from '@astryxdesign/core/Link';
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList';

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
          <HStack gap={2} wrap="wrap">{i.clients.map((x) => <Button key={x.code} label={x.code + (x.s >= 60 ? ' · fort' : ' · moyen')} variant="secondary" size="sm" onClick={() => ouvrir.client(x.code)} />)}</HStack>
        ) : <Text color="secondary">Aucun</Text>}
      </VStack>
      <Text type="supporting">Source : {s.nom}{s.reference ? ', ' + s.reference : ''}{s.url && <>, <Link href={s.url} isExternalLink>consulter</Link></>}</Text>
    </VStack>
  );
}

export function Mission({ D, m, naf, x, ouvrir }) {
  return (
    <VStack gap={4}>
      <VStack gap={1}><Text type="supporting">{D.sect[naf].act}</Text><Heading level={2}>{m}</Heading></VStack>
      {x.g > 0 && <Text weight="medium">Écart avec la moyenne du secteur : {Math.round(x.g).toLocaleString('fr-FR')} € par an au total</Text>}
      <Heading level={3}>Clients ({x.codes.length})</Heading>
      <HStack gap={2} wrap="wrap">{x.codes.map((k) => <Button key={k} label={k} variant="secondary" size="sm" onClick={() => ouvrir.client(k)} />)}</HStack>
    </VStack>
  );
}
