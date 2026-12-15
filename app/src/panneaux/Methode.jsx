// Méthode : les trois étapes, chacune avec sa figure Hairline (elles répondent au pointeur),
// puis le texte de méthode produit par le pipeline.
import * as stylex from '@stylexjs/stylex';
import { Dish, Sieve, Relay } from '@lucasmarkes/hairline/react';
import { VStack } from '@astryxdesign/core/Layout';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading, Text } from '@astryxdesign/core/Text';
import { marque } from '../marque.stylex.js';

export const s = stylex.create({
  figure: { width: '100%', aspectRatio: '1', '--hl-hi': marque.mandarine, '--hl-mid': marque.emeraude, '--hl-lo': marque.gris, '--hl-edge': marque.encre, '--hl-plate': marque.orbe },
  texte: { lineHeight: 1.6, fontSize: 15, ':is(*) h2': { fontSize: 18, marginTop: 24 }, ':is(*) h3': { fontSize: 16, marginTop: 18 }, ':is(*) table': { borderCollapse: 'collapse', width: '100%' }, ':is(*) td': { borderBottom: `1px solid ${marque.trait}`, padding: '6px 4px', verticalAlign: 'top' }, ':is(*) th': { borderBottom: `1px solid ${marque.trait}`, padding: '6px 4px', textAlign: 'start' } },
});

export const ETAPES = [
  [Dish, '1. Collecter', 'Flux officiels, presse spécialisée, data.gouv', 'Une antenne qui suit le pointeur'],
  [Sieve, '2. Trier', 'Score de pertinence par client, calculé sur ses FEC', 'Trois tamis : le pointeur en choisit un'],
  [Relay, '3. Router', 'Chaque sujet part au pôle concerné, avec la mission', 'Un réseau : le chemin vers la feuille survolée s’allume'],
];

export function Methode({ D }) {
  return (
    <VStack gap={5}>
      <Heading level={2}>Méthode</Heading>
      <Grid columns={3} gap={3}>
        {ETAPES.map(([Fig, titre, ligne, label]) => (
          <VStack key={titre} gap={1}>
            <div data-graphe="" {...stylex.props(s.figure)}><Fig intensity={0.6} label={label} /></div>
            <Text weight="semibold">{titre}</Text>
            <Text type="supporting">{ligne}</Text>
          </VStack>
        ))}
      </Grid>
      <div {...stylex.props(s.texte)} dangerouslySetInnerHTML={{ __html: D.methodeHtml }} />
    </VStack>
  );
}
