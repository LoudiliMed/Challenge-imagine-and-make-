// Les cinq matrices : qui appeler, qui est touché par quoi, où sont les missions, trésorerie, secteurs.
import * as stylex from '@stylexjs/stylex';
import { VStack, HStack } from '@astryxdesign/core/Layout';
import { Heading, Text } from '@astryxdesign/core/Text';
import { TabList, Tab } from '@astryxdesign/core/TabList';
import { Table } from '@astryxdesign/core/Table';
import { Button } from '@astryxdesign/core/Button';
import { Badge } from '@astryxdesign/core/Badge';
import { Card } from '@astryxdesign/core/Card';
import { points, ZONES, keur, restau, court, RISQUE } from '../donnees.js';
import { marque } from '../marque.stylex.js';
import { Tuile } from '../composants/Tuile.jsx';
import { touche } from './Secteur.jsx';

const s = stylex.create({
  svg: { width: '100%', height: 'auto', display: 'block', fontSize: 12, fill: 'currentColor' },
  zone: { fontSize: 13, fontWeight: 600 },
  axe: { stroke: 'currentColor', opacity: 0.25 },
  hautDroit: { fill: marque.mandarine, opacity: 0.12 },
  hautGauche: { fill: marque.ambre, opacity: 0.07 },
  point: { cursor: 'pointer', fillOpacity: 0.9, stroke: marque.encre, strokeOpacity: 0.25, ':hover': { strokeOpacity: 1, strokeWidth: 2 } },
  prio: { fill: marque.mandarine }, acc: { fill: marque.ambre }, surv: { fill: marque.gris }, sain: { fill: marque.vert },
  tPrio: { fill: marque.mandarine }, tAcc: { fill: marque.ambre }, tSain: { fill: marque.vert },
});

export const RISQUE_BADGE = { decouvert: 'red', eleve: 'orange', surveiller: 'yellow', faible: 'green' };

function Quad({ D, ouvrir }) {
  const { pts, ym, ymax, cmax } = points(D);
  const W = 760, H = 460, L = 56, R = 20, T = 20, B = 48;
  const X = (x) => L + ((x + 20) / 40) * (W - L - R), Y = (y) => T + (1 - y / ymax) * (H - T - B), xm = X(0), yc = Y(ym);
  const top = pts.filter((p) => p.zone === 'prio').sort((a, b) => b.y - a.y || b.x - a.x).slice(0, 6);
  return (
    <VStack gap={4}>
      <Text color="secondary">Chaque point est un client ; sa taille dépend de son chiffre d’affaires. En haut à droite : rentable et très concerné par l’actualité, donc prêt à investir dans une mission.</Text>
      <Card padding={4}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Clients selon la rentabilité et le nombre de sujets" {...stylex.props(s.svg)}>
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
          {[...pts].sort((a, b) => (b.c.ca || 0) - (a.c.ca || 0)).map((p) => (
            <circle key={p.k} cx={X(p.x)} cy={Y(p.y) + ((parseInt(p.k.slice(-2), 10) % 7) - 3)} r={6 + Math.sqrt((p.c.ca || 0) / cmax) * 12}
              onClick={() => ouvrir.client(p.k)} {...stylex.props(s.point, s[p.zone])}><title>{`Client ${p.k}, ${p.c.act}, ${ZONES[p.zone]}`}</title></circle>
          ))}
        </svg>
      </Card>
      {top.length > 0 && (
        <VStack gap={2}><Heading level={3}>Les premiers à appeler</Heading>
          <HStack gap={2} wrap="wrap">{top.map((p) => <Button key={p.k} label={p.k + ' · ' + restau(p.c.act)} variant="secondary" onClick={() => ouvrir.client(p.k)} />)}</HStack>
        </VStack>
      )}
    </VStack>
  );
}

function Themes({ D, ouvrir }) {
  const T = D.themes.filter((t) => D.items.some((i) => i.th === t.id && i.clients.length));
  const rows = Object.entries(D.clients).map(([k, c]) => {
    const sj = D.sujets[k];
    const r = { id: k, act: c.act, tot: sj.length };
    T.forEach((t) => { const x = sj.filter((v) => v.i.th === t.id); r[t.id] = { n: x.length, max: x.length ? Math.max(...x.map((v) => v.s)) : 0 }; });
    return r;
  }).sort((a, b) => b.tot - a.tot);
  return (
    <VStack gap={4}>
      <Text color="secondary">Nombre de sujets du thème qui concernent le client. Plus la case est foncée, plus l’enjeu est fort.</Text>
      <Table data={rows} idKey="id" density="compact" columns={[
        { key: 'id', header: 'Client', renderCell: (r) => <Button label={r.id + ' · ' + restau(r.act)} variant="ghost" size="sm" onClick={() => ouvrir.client(r.id)} /> },
        ...T.map((t) => ({ key: t.id, header: t.nom, align: 'center', renderCell: (r) => <Tuile v={r[t.id].n && (r[t.id].max - 40) / 60} onClick={() => ouvrir.client(r.id)}>{r[t.id].n}</Tuile> })),
      ]} />
    </VStack>
  );
}

function Missions({ D, ouvrir }) {
  const M = {};
  D.opps.filter((o) => o.cat === 'favorable').forEach((o) => o.pistes.filter((p) => p.nature === 'favorable').forEach((p) => {
    const naf = D.clients[o.code].naf;
    M[p.m] = M[p.m] || {};
    M[p.m][naf] = M[p.m][naf] || { codes: [], g: 0 };
    M[p.m][naf].codes.push(o.code); M[p.m][naf].g += p.g || 0;
  }));
  const rows = Object.entries(M).map(([m, c]) => ({ id: m, m, c, n: Object.values(c).reduce((a, x) => a + x.codes.length, 0) })).sort((a, b) => b.n - a.n);
  const S = D.secteurs.filter((sc) => rows.some((r) => r.c[sc.naf]));
  const nmax = Math.max(1, ...rows.flatMap((r) => Object.values(r.c).map((x) => x.codes.length)));
  return (
    <VStack gap={4}>
      <Text color="secondary">Nombre de clients à qui proposer chaque mission, par secteur. Quand c’est chiffré, l’écart avec la moyenne du secteur est indiqué en euros par an.</Text>
      <Table data={rows} idKey="id" density="compact" columns={[
        { key: 'm', header: 'Mission', renderCell: (r) => <Text weight="medium">{r.m}</Text> },
        ...S.map((sc) => ({ key: sc.naf, header: restau(sc.act), align: 'center', renderCell: (r) => { const x = r.c[sc.naf]; return <Tuile v={x && x.codes.length / nmax} sous={x && x.g > 0 ? keur(x.g) + ' / an' : null} onClick={() => ouvrir.mission(r.m, sc.naf, x)}>{x ? x.codes.length + ' client' + (x.codes.length > 1 ? 's' : '') : 0}</Tuile>; } })),
        { key: 'n', header: 'Total', align: 'end', renderCell: (r) => <Text weight="semibold">{r.n}</Text> },
      ]} />
    </VStack>
  );
}

function Treso({ D, ouvrir }) {
  const ord = { decouvert: 0, eleve: 1, surveiller: 2, faible: 3 };
  const rows = Object.entries(D.clients).filter(([, c]) => c.pv).map(([k, c]) => ({ id: k, c, pv: c.pv }))
    .sort((a, b) => ord[a.pv.risque] - ord[b.pv.risque] || a.pv.minCentral - b.pv.minCentral);
  return (
    <VStack gap={4}>
      <HStack gap={2} vAlign="center" wrap="wrap"><Badge label="Prévision" variant="teal" />
        <Text color="secondary">Solde prévu sur 3 mois après le dernier mois comptabilisé. Aide à la décision, à confirmer avec le client.</Text></HStack>
      <Table data={rows} idKey="id" hasHover density="compact" columns={[
        { key: 'id', header: 'Client', renderCell: (r) => <Button label={r.id + ' · ' + restau(r.c.act)} variant="ghost" size="sm" onClick={() => ouvrir.client(r.id)} /> },
        { key: 'd', header: 'Dernier mois', renderCell: (r) => r.pv.dernierMoisLib },
        { key: 's', header: 'Solde', align: 'end', renderCell: (r) => keur(r.pv.soldeActuel) },
        { key: 'b', header: 'Plus bas prévu', align: 'end', renderCell: (r) => keur(r.pv.minCentral) },
        { key: 'u', header: 'Seuil', align: 'end', renderCell: (r) => keur(r.pv.seuil) },
        { key: 'r', header: 'Lecture', renderCell: (r) => <Badge label={RISQUE[r.pv.risque]} variant={RISQUE_BADGE[r.pv.risque]} /> },
        { key: 'f', header: 'Fiabilité', renderCell: (r) => r.pv.fiabilite },
      ]} />
    </VStack>
  );
}

function Secteurs({ D, ouvrir }) {
  const its = D.items.filter((i) => i.clients.length > 0).sort((a, b) => b.clients.length - a.clients.length);
  return (
    <VStack gap={4}>
      <Text color="secondary">Chaque case indique combien de clients du secteur sont concernés.</Text>
      <Table data={its} idKey="id" density="compact" columns={[
        { key: 't', header: 'Actualité', renderCell: (i) => <Button label={court(i.titre, 64)} variant="ghost" size="sm" onClick={() => ouvrir.item(i.id)} /> },
        ...D.secteurs.map((sc) => ({ key: sc.naf, header: restau(sc.act), align: 'center', renderCell: (i) => { const n = touche(i, sc), r = n / sc.codes.length; return <Tuile v={n && (r > 2 / 3 ? 0.85 : r >= 1 / 3 ? 0.45 : 0.15)} titre={n + ' client(s) sur ' + sc.codes.length} onClick={() => ouvrir.item(i.id)}>{n + '/' + sc.codes.length}</Tuile>; } })),
      ]} />
    </VStack>
  );
}

const ONGLETS = [
  ['quad', 'Qui appeler', 'Qui appeler en premier ?', Quad],
  ['themes', 'Qui est touché par quoi', 'Qui est touché par quoi ?', Themes],
  ['missions', 'Missions', 'Où sont les missions ?', Missions],
  ['treso', 'Trésorerie', 'Qui risque une tension de trésorerie ?', Treso],
  ['secteurs', 'Actualité et secteurs', 'Quelles actualités touchent quels secteurs ?', Secteurs],
];

export function Matrices(props) {
  const { onglet, aller } = props;
  const o = ONGLETS.find((x) => x[0] === onglet) || ONGLETS[0];
  const Vue = o[3];
  return (
    <VStack gap={6} paddingInline={6} paddingBlock={8}>
      <Heading level={1}>Matrices</Heading>
      <TabList value={o[0]} onChange={(v) => aller('matrices', v)} hasDivider overflow="scroll">
        {ONGLETS.map(([id, lib]) => <Tab key={id} value={id} label={lib} />)}
      </TabList>
      <Heading level={2}>{o[2]}</Heading>
      <Vue {...props} />
    </VStack>
  );
}
