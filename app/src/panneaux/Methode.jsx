// Méthode : figure Hairline (antenne qui suit le pointeur) et texte de méthode produit par le pipeline.
import * as stylex from '@stylexjs/stylex';
import { Dish } from '@lucasmarkes/hairline/react';
import { VStack } from '@astryxdesign/core/Layout';
import { Heading } from '@astryxdesign/core/Text';
import { marque } from '../marque.stylex.js';

const s = stylex.create({
  figure: { width: 200, height: 200, marginInline: 'auto', '--hl-hi': marque.mandarine, '--hl-mid': marque.emeraude, '--hl-lo': marque.gris, '--hl-edge': marque.encre, '--hl-plate': marque.orbe },
  texte: { lineHeight: 1.6, fontSize: 15, ':is(*) h2': { fontSize: 18, marginTop: 24 }, ':is(*) h3': { fontSize: 16, marginTop: 18 }, ':is(*) table': { borderCollapse: 'collapse', width: '100%' }, ':is(*) td': { borderBottom: `1px solid ${marque.trait}`, padding: '6px 4px', verticalAlign: 'top' }, ':is(*) th': { borderBottom: `1px solid ${marque.trait}`, padding: '6px 4px', textAlign: 'start' } },
});

export function Methode({ D }) {
  return (
    <VStack gap={4}>
      <Heading level={2}>Méthode</Heading>
      <div {...stylex.props(s.figure)}><Dish play intensity={0.6} label="Une antenne qui suit le pointeur" /></div>
      <div {...stylex.props(s.texte)} dangerouslySetInnerHTML={{ __html: D.methodeHtml }} />
    </VStack>
  );
}
