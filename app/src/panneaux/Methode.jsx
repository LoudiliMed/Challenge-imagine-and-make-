// Méthode : les trois étapes, chacune avec sa figure Hairline (elles répondent au pointeur),
// puis le texte de méthode produit par le pipeline.
import * as stylex from '@stylexjs/stylex';
import { VStack } from '@astryxdesign/core/Layout';
import { Grid } from '@astryxdesign/core/Grid';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Badge } from '@astryxdesign/core/Badge';
import { HStack } from '@astryxdesign/core/Layout';
import { marque } from '../marque.stylex.js';

import { ETAPES, FigureEtape } from '../composants/Etapes.jsx';
import { Fiabilite, QualiteDonnees } from '../composants/Controles.jsx';
import { Calendrier } from '../composants/Calendrier.jsx';

const s = stylex.create({
  texte: { lineHeight: 1.6, fontSize: 15, ':is(*) h2': { fontSize: 18, marginTop: 24 }, ':is(*) h3': { fontSize: 16, marginTop: 18 }, ':is(*) table': { borderCollapse: 'collapse', width: '100%' }, ':is(*) td': { borderBottom: `1px solid ${marque.trait}`, padding: '6px 4px', verticalAlign: 'top' }, ':is(*) th': { borderBottom: `1px solid ${marque.trait}`, padding: '6px 4px', textAlign: 'start' } },
});

export function Methode({ D, ouvrir }) {
  return (
    <VStack gap={5}>
      <Heading level={2}>Méthode</Heading>
      <Sources D={D} />
      <Grid columns={3} gap={3}>
        {ETAPES.map(([nom, titre, ligne, label]) => (
          <VStack key={titre} gap={1}>
            <FigureEtape nom={nom} intensity={0.6} label={label} />
            <Text weight="semibold">{titre}</Text>
            <Text type="supporting">{ligne}</Text>
          </VStack>
        ))}
      </Grid>
      <Fiabilite D={D} />
      <QualiteDonnees D={D} ouvrir={ouvrir} />
      <Calendrier />
      <div {...stylex.props(s.texte)} dangerouslySetInnerHTML={{ __html: D.methodeHtml }} />
    </VStack>
  );
}

// État des connexions : Pennylane (import automatique) et entreprises ajoutées sur ce poste
function Sources({ D }) {
  const pl = Object.values(D.clients).filter((c) => c.src === 'pennylane').length;
  const ici = (D.locales || []).length;
  return (
    <HStack gap={2} vAlign="center" wrap="wrap">
      <Badge label={pl ? 'Pennylane : connecté' : 'Pennylane : non connecté'} variant={pl ? 'purple' : 'neutral'} />
      <Text type="supporting">{pl ? pl + ' entreprise(s) importée(s) depuis Pennylane à cette édition.' : 'Ajoutez le secret PENNYLANE_API_KEY au dépôt GitHub pour importer une entreprise suivie dans Pennylane.'}{ici ? ' ' + ici + ' entreprise(s) ajoutée(s) sur ce poste.' : ''}</Text>
    </HStack>
  );
}
