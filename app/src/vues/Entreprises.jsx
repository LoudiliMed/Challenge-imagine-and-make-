// Par entreprise : les 30 clients, avec recherche, statut et suivi.
import { useState } from 'react';
import { VStack } from '@astryxdesign/core/Layout';
import { Heading, Text } from '@astryxdesign/core/Text';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Table } from '@astryxdesign/core/Table';
import { Card } from '../composants/Carte.jsx';
import { Button } from '@astryxdesign/core/Button';
import { keur, ev, ETATS } from '../donnees.js';
import { HStack } from '@astryxdesign/core/Layout';
import { Badge } from '@astryxdesign/core/Badge';
import { Statut, EtatSuivi } from '../composants/Etat.jsx';

export function exporterSuivi(D, suivi) {
  const l = [['client', 'activite', 'mission_principale', 'pole', 'ecart_secteur_euros_an', 'suivi', 'date_suivi']];
  D.opps.filter((o) => o.cat === 'favorable').forEach((o) => {
    const p = o.pistes.find((x) => x.nature === 'favorable');
    const x = suivi[o.code] || {};
    l.push([o.code, D.clients[o.code].act, p.m, D.nomPole[p.pole], p.g || '', (ETATS.find((t) => t[0] === (x.e || '')) || ['', ''])[1], x.d || '']);
  });
  const txt = '﻿' + l.map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(';')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv' }));
  a.download = 'suivi_propositions_' + D.semaine + '.csv';
  document.body.appendChild(a); a.click(); a.remove();
}

export function Entreprises({ D, ouvrir, suivi, ajout }) {
  const [q, setQ] = useState('');
  const ql = q.trim().toLowerCase();
  const lignes = Object.entries(D.clients)
    .filter(([k, c]) => !ql || k.includes(ql) || c.act.toLowerCase().includes(ql))
    .sort((a, b) => D.sujets[b[0]].length - D.sujets[a[0]].length)
    .map(([k, c]) => ({ id: k, ...c, n: D.sujets[k].length }));
  const colonnes = [
    { key: 'id', header: 'Client', renderCell: (r) => <Button label={r.id} variant="ghost" size="sm" onClick={() => ouvrir.client(r.id)} /> },
    { key: 'act', header: 'Activité' },
    { key: 'ca', header: 'CA', align: 'end', renderCell: (r) => <Text hasTabularNumbers>{keur(r.ca)}</Text> },
    { key: 'ev', header: 'Évolution', align: 'end', renderCell: (r) => <Text hasTabularNumbers>{ev(r.ev)}</Text> },
    { key: 'n', header: 'Sujets', align: 'end' },
    { key: 'st', header: 'Statut', renderCell: (r) => <HStack gap={1} wrap="wrap"><Statut D={D} code={r.id} />{r.local && <Badge label="Ajoutée ici" variant="teal" />}</HStack> },
    { key: 'su', header: 'Suivi', renderCell: (r) => <EtatSuivi suivi={suivi} code={r.id} /> },
  ];
  return (
    <VStack gap={4} paddingInline={6} paddingBlock={8}>
      <HStack hAlign="between" vAlign="center" wrap="wrap" gap={3}>
        <Heading level={1}>Les {D.nbClients} clients</Heading>
        <Button label="Ajouter une entreprise" variant="primary" startIcon="upload" onClick={ajout.ouvrir} />
      </HStack>
      <Text color="secondary">Cliquez sur un code client pour sa fiche. Pour un nouveau client, ajoutez ses FEC : le calcul se fait dans ce navigateur.</Text>
      <TextInput type="search" label="Rechercher un client" isLabelHidden placeholder="Code client ou activité" value={q} onChange={setQ} startIcon="search" width="min(420px, 100%)" />
      <Card padding={3}><Table data={lignes} columns={colonnes} idKey="id" hasHover density="compact" /></Card>
    </VStack>
  );
}
