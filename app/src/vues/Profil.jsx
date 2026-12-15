// Vue d'un profil (associé ou pôle) : tâches datées, clients à appeler, dossiers à surveiller, à savoir.
import { useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import { VStack, HStack } from '@astryxdesign/core/Layout';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Button } from '@astryxdesign/core/Button';
import { Badge } from '@astryxdesign/core/Badge';
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput';
import { Divider } from '@astryxdesign/core/Divider';
import { Card } from '../composants/Carte.jsx';
import { dc, useMemoire } from '../donnees.js';
import { marque } from '../marque.stylex.js';
import { commun } from '../composants/commun.stylex.js';

const s = stylex.create({
  date: { color: marque.mandarineTexte, fontWeight: 600, minWidth: 72 },
  fait: { opacity: 0.45, textDecoration: 'line-through' },
  ligne: { width: '100%', textAlign: 'start', background: 'none', borderWidth: 0, paddingBlock: 12, paddingInline: 0, borderRadius: 6, cursor: 'pointer', color: { default: 'inherit', ':hover': marque.emeraude } },
});

function Liste({ titre, aide, n, children, max = 5 }) {
  const [tout, setTout] = useState(false);
  const enf = children.filter(Boolean);
  return (
    <Card padding={5}>
    <VStack gap={2}>
      <Heading level={2}>{titre} <Text color="secondary">({n})</Text></Heading>
      {aide && <Text type="supporting">{aide}</Text>}
      {enf.length ? (tout ? enf : enf.slice(0, max)).map((c, k) => <VStack key={k} gap={0}>{k > 0 && <Divider />}{c}</VStack>) : <Text color="secondary">Rien cette semaine.</Text>}
      {!tout && enf.length > max + 1 && <Button label={'Voir les ' + (enf.length - max) + ' autres'} variant="ghost" onClick={() => setTout(true)} />}
    </VStack>
    </Card>
  );
}

export function Profil({ D, role, ouvrir }) {
  const [faites, setFaites] = useMemoire('veille-faites-' + D.semaine, {});
  const nom = role === 'associe' ? 'Associé' : 'Pôle ' + D.nomPole[role];
  const pourMoi = (i) => role === 'associe' || i.poles.includes(role);
  const t = D.items.filter((i) => pourMoi(i) && i.action && (role === 'associe' ? i.imp === 3 : (i.imp >= 2 && (i.j === null ? i.imp === 3 : i.j > -45 && i.j < 120)) || i.imp === 3))
    .sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'));
  let c = D.opps.filter((o) => o.cat === 'favorable').map((o) => ({ o, p: o.pistes.find((x) => x.nature === 'favorable' && (role === 'associe' || x.pole === role)) })).filter((x) => x.p);
  if (role === 'associe') c = c.filter((x) => x.o.prio === 1);
  c.sort((a, b) => b.p.p - a.p.p);
  const v = D.opps.filter((o) => o.pistes.some((x) => x.nature === 'alerte'));
  const ids = new Set(t.map((i) => i.id));
  const inf = D.items.filter((i) => pourMoi(i) && !ids.has(i.id)).sort((a, b) => b.imp - a.imp);

  return (
    <VStack gap={5} paddingInline={6} paddingBlock={8} maxWidth={920}>
      <Heading level={1}>{nom}</Heading>
      <Liste titre="Vos tâches" aide="Cochez quand c’est fait" n={t.length}>
        {t.map((i) => (
          <HStack key={i.id} gap={4} vAlign="start" paddingBlock={2}>
            <span {...stylex.props(s.date)}>{i.date ? dc(i.date) : 'Dès maintenant'}</span>
            <VStack gap={1}>
              <span {...stylex.props(faites[i.id] && s.fait)}><CheckboxInput label={i.action} value={!!faites[i.id]} onChange={(v2) => setFaites({ ...faites, [i.id]: v2 })} /></span>
              <HStack><Button label={'Voir le détail : ' + i.sujet} variant="ghost" size="sm" onClick={() => ouvrir.item(i.id)} /></HStack>
            </VStack>
          </HStack>
        ))}
      </Liste>
      <Liste titre="Vos clients à appeler" aide="Cliquez sur un client pour l’argumentaire" n={c.length}>
        {c.map(({ o, p }) => (
          <button key={o.code} type="button" onClick={() => ouvrir.client(o.code)} {...stylex.props(s.ligne, commun.focus, commun.presse)}>
            <HStack hAlign="between" gap={3} vAlign="start">
              <VStack gap={0}><Text weight="semibold">{o.code} <Text type="supporting">{D.clients[o.code].act}</Text></Text>
                <Text weight="medium">{p.m}</Text><Text type="supporting">{p.signal}</Text></VStack>
              <Badge label={o.prio === 1 ? 'Cette semaine' : o.prio === 2 ? 'Ce mois-ci' : 'Prochain rendez-vous'} variant="orange" />
            </HStack>
          </button>
        ))}
      </Liste>
      {(role === 'associe' || role === 'comptabilite') && (
        <Liste titre="Dossiers à surveiller" aide="Comptes en difficulté : accompagner avant toute démarche commerciale" n={v.length}>
          {v.map((o) => { const a = o.pistes.find((x) => x.nature === 'alerte'); return (
            <button key={o.code} type="button" onClick={() => ouvrir.client(o.code)} {...stylex.props(s.ligne, commun.focus, commun.presse)}>
              <HStack hAlign="between" gap={3}><VStack gap={0}><Text weight="semibold">{o.code} <Text type="supporting">{D.clients[o.code].act}</Text></Text><Text type="supporting">{a.signal}</Text></VStack><Badge label="Vigilance" /></HStack>
            </button>); })}
        </Liste>
      )}
      <Liste titre="À savoir" aide="Pour information, sans action immédiate" n={inf.length}>
        {inf.map((i) => <button key={i.id} type="button" onClick={() => ouvrir.item(i.id)} {...stylex.props(s.ligne, commun.focus, commun.presse)}><Text>{i.titre}</Text></button>)}
      </Liste>
    </VStack>
  );
}
