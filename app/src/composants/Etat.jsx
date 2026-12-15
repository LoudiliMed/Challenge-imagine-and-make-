// Badges : statut d'un client (à appeler, vigilance) et état du suivi commercial.
import { Badge } from '@astryxdesign/core/Badge';
import { HStack } from '@astryxdesign/core/Layout';
import { ETATS } from '../donnees.js';

export function Statut({ D, code }) {
  const o = D.opp[code];
  if (!o) return null;
  const vig = o.pistes.some((p) => p.nature === 'alerte');
  return (
    <HStack gap={1} wrap="wrap">
      {o.cat === 'favorable' && <Badge label="À appeler" variant="orange" />}
      {vig && <Badge label="Vigilance" variant="neutral" />}
    </HStack>
  );
}

export function EtatSuivi({ suivi, code }) {
  const e = (suivi[code] || {}).e;
  if (!e) return null;
  const lib = ETATS.find((t) => t[0] === e)[1];
  return <Badge label={lib} variant={e === 'signe' ? 'success' : e === 'refus' ? 'neutral' : 'info'} />;
}
