// Les cinq matrices. Chaque onglet suit la règle des notes de conseil : la question, un titre qui donne
// la conclusion chiffrée, le graphique, puis la source.
import { useMemo, lazy, Suspense } from 'react';
import * as stylex from '@stylexjs/stylex';
import { VStack, HStack } from '@astryxdesign/core/Layout';
import { Heading, Text } from '@astryxdesign/core/Text';
import { TabList, Tab } from '@astryxdesign/core/TabList';
import { Table } from '@astryxdesign/core/Table';
import { Button } from '@astryxdesign/core/Button';
import { Badge } from '@astryxdesign/core/Badge';
import { Card } from '../composants/Carte.jsx';
import { points, ZONES, keur, restau, court, RISQUE, missions } from '../donnees.js';

// Fiabilité mesurée, chargée avec la vue (même découpage que le reste du site)
const FiabiliteDiff = lazy(() => import('../composants/Controles.jsx').then((m) => ({ default: m.Fiabilite })));

// Libellés courts du tableau de trésorerie (le badge tient dans la colonne)
const RISQUE_COURT = { decouvert: 'Négative', eleve: 'Tension prévue', surveiller: 'À surveiller', faible: 'Sans tension' };
import { marque } from '../marque.stylex.js';
import { Tuile } from '../composants/Tuile.jsx';
import { useNuage, Nuage, CarteClient, sp } from '../composants/Nuage.jsx';
import { touche } from './Secteur.jsx';

const s = stylex.create({
  txt: { fontSize: 12, fill: 'currentColor' },
  zone: { fontSize: 13, fontWeight: 600 },
  axe: { stroke: 'currentColor', opacity: 0.25 },
  repere: { stroke: marque.encre, strokeWidth: 1, opacity: 0.45, pointerEvents: 'none' },
  tag: { fontSize: 12, fontWeight: 600, fill: marque.encre, fontVariantNumeric: 'tabular-nums' },
  hautDroit: { fill: marque.mandarine, opacity: 0.12 },
  hautGauche: { fill: marque.ambre, opacity: 0.07 },
  tPrio: { fill: marque.mandarineTexte }, tAcc: { fill: marque.ambre }, tSain: { fill: marque.vert },
});

export const RISQUE_BADGE = { decouvert: 'red', eleve: 'orange', surveiller: 'yellow', faible: 'green' };
const W = 760, H = 460, L = 56, R = 20, T = 20, B = 48;

function useQuad(D) {
  return useMemo(() => {
    const { pts: P, ym, ymax, cmax } = points(D);
    // BANDE : marge sous les titres de zone, pour qu'aucun point ne les recouvre
    const BANDE = 36;
    const X = (x) => L + ((x + 20) / 40) * (W - L - R), Y = (y) => T + BANDE + (1 - y / ymax) * (H - T - B - BANDE);
    const pts = P.map((p) => ({ ...p, ex: p.x, ey: p.y, x: X(p.x), y: Y(p.y) + ((parseInt(p.k.slice(-2), 10) % 7) - 3), r: 6 + Math.sqrt((p.c.ca || 0) / cmax) * 12 }))
      .sort((a, b) => b.r - a.r);
    return { pts, X, Y, ym };
  }, [D]);
}

function Quad({ D, ouvrir }) {
  const { pts, X, Y, ym } = useQuad(D);
  const n = useNuage(pts, ouvrir.client);
  const xm = X(0), yc = Y(ym), q = n.point;
  const top = pts.filter((p) => p.zone === 'prio').sort((a, b) => b.ey - a.ey || b.ex - a.ex).slice(0, 6);
  return (
    <VStack gap={4}>
      <Card padding={4}>
        <Nuage n={n} W={W} H={H} label="Les clients selon la rentabilité et le nombre de sujets"
          etiquette={(p) => <CarteClient D={D} q={p} />}
          enfants={<g {...stylex.props(s.txt)}>
            <rect x={xm} y={T} width={W - R - xm} height={yc - T} {...stylex.props(s.hautDroit)} />
            <rect x={L} y={T} width={xm - L} height={yc - T} {...stylex.props(s.hautGauche)} />
            <line x1={xm} x2={xm} y1={T} y2={H - B} {...stylex.props(s.axe)} />
            <line x1={L} x2={W - R} y1={yc} y2={yc} {...stylex.props(s.axe)} />
            <text x={W - R - 8} y={T + 22} textAnchor="end" {...stylex.props(s.zone, s.tPrio)}>{ZONES.prio}</text>
            <text x={L + 8} y={T + 22} {...stylex.props(s.zone, s.tAcc)}>{ZONES.acc}</text>
            <text x={L + 8} y={H - B - 10} {...stylex.props(s.zone)}>{ZONES.surv}</text>
            <text x={W - R - 8} y={H - B - 10} textAnchor="end" {...stylex.props(s.zone, s.tSain)}>{ZONES.sain}</text>
            <text x={(L + W - R) / 2} y={H - 12} textAnchor="middle">Rentabilité (EBE) par rapport au secteur, en points de CA</text>
            <text x={L} y={H - B + 18}>−20</text><text x={xm} y={H - B + 18} textAnchor="middle">moyenne</text><text x={W - R} y={H - B + 18} textAnchor="end">+20</text>
            <text transform={`translate(16 ${(T + H - B) / 2}) rotate(-90)`} textAnchor="middle">Nombre de sujets qui le concernent</text>
            {q && <>
              <line x1={q.x} x2={q.x} y1={q.y} y2={H - B} {...stylex.props(s.repere)} />
              <line x1={L} x2={q.x} y1={q.y} y2={q.y} {...stylex.props(s.repere)} />
              <text x={L - 6} y={q.y + 4} textAnchor="end" {...stylex.props(s.tag)}>{q.ey}</text>
            </>}
            {pts.map((p, i) => <circle key={p.k} cx={p.x} cy={p.y} r={p.r} {...stylex.props(sp.point, sp.retard(80 + (i % 10) * 40), sp[p.zone], n.etat(p))} />)}
            {q && <circle cx={q.x} cy={q.y} r={q.r * 1.3 + 5} {...stylex.props(sp.anneau)} />}
          </g>} />
      </Card>
      {top.length > 0 && (
        <VStack gap={2}><Heading level={3}>Les premiers à appeler</Heading>
          <HStack gap={2} wrap="wrap">{top.map((p) => (
            <span key={p.k} onMouseEnter={() => n.setActif(p.k)} onMouseLeave={() => n.setActif(null)} onFocus={() => n.setActif(p.k)} onBlur={() => n.setActif(null)}>
              <Button label={p.k + ' · ' + restau(p.c.act)} variant="secondary" onClick={() => ouvrir.client(p.k)} />
            </span>
          ))}</HStack>
        </VStack>
      )}
    </VStack>
  );
}

function themesData(D) {
  const T = D.themes.filter((t) => D.items.some((i) => i.th === t.id && i.clients.length));
  const rows = Object.entries(D.clients).map(([k, c]) => {
    const sj = D.sujets[k];
    const r = { id: k, act: c.act, tot: sj.length };
    T.forEach((t) => { const x = sj.filter((v) => v.i.th === t.id); r[t.id] = { n: x.length, max: x.length ? Math.max(...x.map((v) => v.s)) : 0 }; });
    return r;
  }).sort((a, b) => b.tot - a.tot);
  return { T, rows };
}

function Themes({ D, ouvrir }) {
  const { T, rows } = themesData(D);
  return (
    <Card padding={3}><Table data={rows} idKey="id" density="compact" columns={[
      { key: 'id', header: 'Client', renderCell: (r) => <Button label={r.id + ' · ' + restau(r.act)} variant="ghost" size="sm" onClick={() => ouvrir.client(r.id)} /> },
      ...T.map((t) => ({ key: t.id, header: t.nom, align: 'center', renderCell: (r) => <Tuile v={r[t.id].n && (r[t.id].max - 40) / 60} onClick={() => ouvrir.client(r.id)}>{r[t.id].n}</Tuile> })),
    ]} /></Card>
  );
}

function Missions({ D, ouvrir }) {
  const rows = missions(D);
  const S = D.secteurs.filter((sc) => rows.some((r) => r.parNaf[sc.naf]));
  const nmax = Math.max(1, ...rows.flatMap((r) => Object.values(r.parNaf).map((x) => x.codes.length)));
  return (
    <Card padding={3}><Table data={rows} idKey="id" density="compact" columns={[
      { key: 'm', header: 'Mission', renderCell: (r) => <Text weight="medium">{r.m}</Text> },
      ...S.map((sc) => ({ key: sc.naf, header: restau(sc.act), align: 'center', renderCell: (r) => { const x = r.parNaf[sc.naf]; return <Tuile v={x && x.codes.length / nmax} sous={x && x.g > 0 ? keur(x.g) + ' / an' : null} onClick={() => ouvrir.mission(r.m, sc.naf, x)}>{x ? x.codes.length + ' client' + (x.codes.length > 1 ? 's' : '') : 0}</Tuile>; } })),
      { key: 'n', header: 'Total', align: 'end', renderCell: (r) => <Button label={String(r.codes.length)} variant="ghost" size="sm" onClick={() => ouvrir.mission(r.m, null, r)} /> },
    ]} /></Card>
  );
}

const ORD = { decouvert: 0, eleve: 1, surveiller: 2, faible: 3 };
function Treso({ D, ouvrir }) {
  const rows = Object.entries(D.clients).filter(([, c]) => c.pv).map(([k, c]) => ({ id: k, c, pv: c.pv }))
    .sort((a, b) => ORD[a.pv.risque] - ORD[b.pv.risque] || a.pv.minCentral - b.pv.minCentral);
  return (
    <VStack gap={3}>
      <HStack gap={2} vAlign="center" wrap="wrap"><Badge label="Prévision" variant="teal" /><Text type="supporting">Solde prévu sur 3 mois après le dernier mois comptabilisé. « Négative » : le solde comptable est déjà sous zéro, à vérifier sur les relevés. Aide à la décision, à confirmer avec le client.</Text></HStack>
      <Card padding={3}><Table data={rows} idKey="id" hasHover density="compact" columns={[
        { key: 'id', header: 'Client', renderCell: (r) => <Button label={r.id + ' · ' + restau(r.c.act)} variant="ghost" size="sm" onClick={() => ouvrir.client(r.id)} /> },
        { key: 'd', header: 'Dernier mois', renderCell: (r) => r.pv.dernierMoisLib },
        { key: 's', header: 'Solde', align: 'end', renderCell: (r) => keur(r.pv.soldeActuel) },
        { key: 'b', header: 'Plus bas prévu', align: 'end', renderCell: (r) => keur(r.pv.minCentral) },
        { key: 'u', header: 'Seuil', align: 'end', renderCell: (r) => keur(r.pv.seuil) },
        { key: 'r', header: 'Lecture', renderCell: (r) => <Badge label={RISQUE_COURT[r.pv.risque]} variant={RISQUE_BADGE[r.pv.risque]} /> },
        { key: 'f', header: 'Fiabilité', renderCell: (r) => r.pv.fiabilite },
      ]} /></Card>
      <Suspense fallback={null}><FiabiliteDiff D={D} /></Suspense>
    </VStack>
  );
}

function Secteurs({ D, ouvrir }) {
  const its = D.items.filter((i) => i.clients.length > 0).sort((a, b) => b.clients.length - a.clients.length);
  return (
    <Card padding={3}><Table data={its} idKey="id" density="compact" columns={[
      { key: 't', header: 'Actualité', renderCell: (i) => <Button label={court(i.titre, 64)} variant="ghost" size="sm" onClick={() => ouvrir.item(i.id)} /> },
      ...D.secteurs.map((sc) => ({ key: sc.naf, header: restau(sc.act), align: 'center', renderCell: (i) => { const n = touche(i, sc), r = n / sc.codes.length; return <Tuile v={n && (r > 2 / 3 ? 0.85 : r >= 1 / 3 ? 0.45 : 0.15)} titre={n + ' client(s) sur ' + sc.codes.length} onClick={() => ouvrir.item(i.id)}>{n + '/' + sc.codes.length}</Tuile>; } })),
    ]} /></Card>
  );
}

// Titre de conclusion de chaque onglet, calculé sur les données de la semaine
function conclusion(id, D) {
  const n = D.nbClients;
  if (id === 'quad') {
    const k = points(D).pts.filter((p) => p.zone === 'prio').length;
    return k + ' clients rentables et très exposés à l’actualité : à appeler en premier';
  }
  if (id === 'themes') {
    const { T, rows } = themesData(D);
    const t = T.map((x) => ({ x, c: rows.filter((r) => r[x.id].n > 0).length })).sort((a, b) => b.c - a.c)[0];
    return t ? t.x.nom + ' : le thème qui touche le plus de clients (' + t.c + ' sur ' + n + ')' : 'Aucun thème cette semaine';
  }
  if (id === 'missions') {
    const m = missions(D);
    const g = m.reduce((a, x) => a + x.g, 0);
    return m.length ? m.length + ' missions à proposer, ' + keur(g) + ' par an d’écart chiffré avec le secteur' : 'Aucune mission cette semaine';
  }
  if (id === 'treso') {
    const pv = Object.values(D.clients).filter((c) => c.pv), nb = (r) => pv.filter((c) => c.pv.risque === r).length;
    return nb('decouvert') + ' trésoreries déjà négatives, ' + nb('eleve') + ' en tension prévue d’ici 3 mois';
  }
  const i = [...D.items].sort((a, b) => b.clients.length - a.clients.length)[0];
  return court(i.titre, 70) + ' : ' + i.clients.length + ' clients concernés sur ' + n;
}

const ONGLETS = [
  ['quad', 'Qui appeler', 'Qui appeler en premier ?', Quad, 'FEC des clients (dernier exercice), repères sectoriels OEC 2025 et Banque de France, veille de la semaine'],
  ['themes', 'Qui est touché par quoi', 'Qui est touché par quoi ?', Themes, 'Veille de la semaine, score de pertinence calculé sur les FEC'],
  ['missions', 'Missions', 'Où sont les missions ?', Missions, 'Règles de détection Prométhée appliquées aux FEC ; écarts calculés contre les repères OEC 2025'],
  ['treso', 'Trésorerie', 'Qui risque une tension de trésorerie ?', Treso, 'Soldes mensuels de trésorerie des FEC ; prévision saisonnière, fourchette à 80 % mesurée sur les années passées'],
  ['secteurs', 'Actualité et secteurs', 'Quelles actualités touchent quels secteurs ?', Secteurs, 'Veille de la semaine, codes NAF des clients'],
];

export function Matrices(props) {
  const { onglet, aller, D } = props;
  const o = ONGLETS.find((x) => x[0] === onglet) || ONGLETS[0];
  const Vue = o[3];
  return (
    <VStack gap={6} paddingInline={6} paddingBlock={8}>
      <Heading level={1}>Matrices</Heading>
      <TabList value={o[0]} onChange={(v) => aller('matrices', v)} hasDivider overflow="scroll">
        {ONGLETS.map(([id, lib]) => <Tab key={id} value={id} label={lib} />)}
      </TabList>
      <VStack gap={1}>
        <Text color="secondary">{o[2]}</Text>
        <Heading level={2}>{conclusion(o[0], D)}</Heading>
      </VStack>
      <Vue {...props} />
      <Text type="supporting">Source : {o[4]} ({D.semaineLib})</Text>
    </VStack>
  );
}
