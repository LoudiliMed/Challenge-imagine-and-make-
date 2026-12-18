// Contrôles d'ingénierie, visibles sur le site :
//  - Fiabilité mesurée : l'erreur réelle des prévisions de trésorerie sur le passé (test rétrospectif, src/prevision.js),
//    comparée à la prévision naïve « solde inchangé » et à la méthode d'origine, et le taux de mois réels tombés
//    dans la fourchette à 80 % calculée avant coup ;
//  - Qualité des FEC : le contrôle de chaque fichier à la lecture (src/fec.js, norme A47 A-1).
import * as stylex from '@stylexjs/stylex';
import { VStack, HStack } from '@astryxdesign/core/Layout';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Grid } from '@astryxdesign/core/Grid';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { Table, proportional, pixel } from '@astryxdesign/core/Table';
import { Card } from './Carte.jsx';
import { Chiffre } from '../vues/Secteur.jsx';
import { marque } from '../marque.stylex.js';
import { eur } from '../donnees.js';

const s = stylex.create({
  svg: { width: '100%', height: 'auto', display: 'block', fontSize: 12, fill: 'currentColor' },
  brut: { fill: marque.gris },
  naif: { fill: marque.ambre },
  retenu: { fill: marque.vert },
  axe: { stroke: 'currentColor', opacity: 0.3 },
  legende: { display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: 12, opacity: 0.85 },
  puce: { display: 'inline-block', width: 10, height: 10, borderRadius: 2, marginInlineEnd: 6, verticalAlign: '-1px' },
  pBrut: { backgroundColor: marque.gris }, pNaif: { backgroundColor: marque.ambre }, pRetenu: { backgroundColor: marque.vert },
  defile: { overflowX: 'auto' }, large: { minWidth: 520 },
});

const pct = (x) => (x == null ? '—' : Math.round(x * 100) + ' %');
const k = (n) => (n == null ? '—' : (n / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' k€');

// Agrégat sur tous les clients : erreurs pondérées par le nombre de tests, couverture = mois dans la fourchette / mois testés
export function fiabilite(D) {
  const pv = Object.values(D.clients).map((c) => c.pv).filter((p) => p && p.fiab && p.fiab.tests);
  if (!pv.length) return null;
  const tests = pv.reduce((a, p) => a + p.fiab.tests, 0);
  const h = [1, 2, 3].map((k) => {
    const l = pv.map((p) => ({ t: p.fiab.tests, x: p.fiab.h[k - 1] }));
    const moy = (f) => l.reduce((a, y) => a + (y.x[f] || 0) * y.t, 0) / tests;
    const n = l.reduce((a, y) => a + y.x.n, 0);
    return { k, mae: moy('mae'), naif: moy('naif'), brut: moy('brut'), couv: n ? l.reduce((a, y) => a + y.x.dans, 0) / n : null, n };
  });
  const gagne = pv.filter((p) => p.fiab.h[2].mae <= p.fiab.h[2].naif).length;
  return { clients: pv.length, tests, h, gagne };
}

function Barres({ h }) {
  const W = 560, Hh = 190, L = 44, B = 28, T = 18;
  const mx = Math.max(...h.flatMap((x) => [x.brut, x.naif, x.mae])) * 1.12;
  const Y = (v) => T + (1 - v / mx) * (Hh - T - B);
  const grp = (W - L) / 3, larg = grp / 6;
  const series = [['brut', s.brut, 'Méthode d’origine'], ['naif', s.naif, 'Solde inchangé'], ['mae', s.retenu, 'Méthode retenue']];
  return (
    <svg viewBox={`0 0 ${W} ${Hh}`} role="img" aria-label={'Erreur moyenne des prévisions par horizon : ' + h.map((x) => `${x.k} mois, origine ${k(x.brut)}, solde inchangé ${k(x.naif)}, retenue ${k(x.mae)}`).join(' ; ')} {...stylex.props(s.svg)}>
      <line x1={L} x2={W} y1={Y(0)} y2={Y(0)} {...stylex.props(s.axe)} />
      {h.map((x, i) => (
        <g key={x.k}>
          {series.map(([f, st, lib], j) => {
            const xx = L + i * grp + larg * (0.9 + j * 1.5);
            return (
              <g key={f}>
                <rect x={xx} y={Y(x[f])} width={larg} height={Y(0) - Y(x[f])} rx={3} {...stylex.props(st)}><title>{`${lib}, ${x.k} mois : ${k(x[f])}`}</title></rect>
                <text x={xx + larg / 2} y={Y(x[f]) - 4} textAnchor="middle" fontSize={11}>{(x[f] / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })}</text>
              </g>
            );
          })}
          <text x={L + i * grp + larg * 2.9} y={Hh - 8} textAnchor="middle">{x.k === 1 ? 'à 1 mois' : `à ${x.k} mois`}</text>
        </g>
      ))}
      <text x={0} y={T - 4} fontSize={11} opacity={0.7}>erreur moyenne, en k€</text>
    </svg>
  );
}

export function Fiabilite({ D }) {
  const f = fiabilite(D);
  if (!f) return null;
  const h3 = f.h[2];
  return (
    <VStack gap={3}>
      <HStack gap={2} vAlign="center" wrap="wrap"><Badge label="Contrôle" variant="teal" /><Heading level={3}>Fiabilité mesurée des prévisions</Heading></HStack>
      <Text type="supporting">
        Chaque mois du passé, on refait la prévision avec les seules données connues à cette date et on la compare au solde réel. {f.tests.toLocaleString('fr-FR')} prévisions testées sur {f.clients} clients.
      </Text>
      <Grid columns={{ minWidth: 200, repeat: 'fit' }} gap={3}>
        <Chiffre lib="Réalité dans la fourchette à 80 %" val={pct(h3.couv)} sous={'à 3 mois, sur ' + h3.n + ' mois testés : la fourchette dit vrai'} />
        <Chiffre lib="Erreur moyenne à 3 mois" val={k(h3.mae)} sous={'méthode d’origine : ' + k(h3.brut) + ' (−' + Math.round((1 - h3.mae / h3.brut) * 100) + ' %)'} />
        <Chiffre lib="Face au « solde inchangé »" val={k(h3.naif)} sous={'erreur du naïf ; notre méthode fait aussi bien ou mieux pour ' + f.gagne + ' clients sur ' + f.clients} />
      </Grid>
      <Card padding={3}>
        <VStack gap={2}>
          <Barres h={f.h} />
          <div {...stylex.props(s.legende)}>
            <span><span {...stylex.props(s.puce, s.pBrut)} />méthode d’origine (flux de l’an dernier en entier)</span>
            <span><span {...stylex.props(s.puce, s.pNaif)} />solde inchangé (prévision naïve)</span>
            <span><span {...stylex.props(s.puce, s.pRetenu)} />méthode retenue (un quart du flux de l’an dernier)</span>
          </div>
        </VStack>
      </Card>
      <Text type="supporting">
        Ce test a montré que reprendre tel quel le flux du même mois de l’an dernier se trompait plus que de supposer le solde inchangé : les flux d’un restaurant se répètent mal d’une année sur l’autre. La méthode n’en garde plus qu’un quart, réglage choisi par ce même test. La fourchette, elle, contient la réalité {pct(f.h[0].couv)}, {pct(f.h[1].couv)} et {pct(h3.couv)} du temps à 1, 2 et 3 mois, pour 80 % visés.
      </Text>
    </VStack>
  );
}

// Fiabilité d'un client, en une phrase (fiche)
export function phraseFiabilite(pv) {
  const f = pv && pv.fiab;
  if (!f || !f.tests) return 'Fiabilité non mesurable : historique trop court.';
  const h = f.h[2];
  const comp = h.mae <= h.naif ? 'aussi bien ou mieux que « solde inchangé » (' + eur(h.naif) + ')' : 'moins bien que « solde inchangé » (' + eur(h.naif) + ') : se fier surtout à la fourchette';
  return `Testée sur ${f.tests} prévisions passées : erreur moyenne à 3 mois ${eur(h.mae)}, ${comp}. La réalité est tombée dans la fourchette ${h.n ? h.dans + ' fois sur ' + h.n : '(non mesurable)'}.`;
}

// ---------- Qualité des FEC ----------
export const QUALITE_BADGE = { conforme: 'green', 'export incomplet': 'blue', 'à vérifier': 'yellow', 'non conforme': 'red' };
const finLib = (d) => (d ? `${d.slice(6, 8)}/${d.slice(4, 6)}/${d.slice(0, 4)}` : '—');
const moisLib = (m) => new Date(`${m.slice(0, 4)}-${m.slice(4, 6)}-15`).toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' });

// Constats d'un exercice, en clair
export function constats(e) {
  const c = [];
  if (e.cm && e.cm.length) c.push(`colonnes obligatoires absentes : ${e.cm.join(', ')}`);
  if (Math.abs(e.e) >= 1) c.push(`total débit − crédit = ${eur(e.e)} (doit être nul)`);
  if (e.d) c.push(`${e.d} écriture(s) déséquilibrée(s)`);
  if (e.sn) c.push(`${e.sn.toLocaleString('fr-FR')} ligne(s) sans numéro d’écriture`);
  if (e.nv) c.push(`${e.nv.toLocaleString('fr-FR')} ligne(s) non validée(s)`);
  if (e.mv && e.mv.length) c.push(e.mv.length > 2 ? `${e.mv.length} mois sans écriture, de ${moisLib(e.mv[0])} à ${moisLib(e.mv[e.mv.length - 1])}` : `mois sans écriture : ${e.mv.map(moisLib).join(', ')}`);
  if (e.du) c.push('toutes les écritures à la même date : pas de suivi mois par mois');
  if (e.di) c.push(`${e.di} date(s) illisible(s)`);
  if (e.ma) c.push(`${e.ma} ligne(s) avec un montant négatif ou au débit et au crédit`);
  return c;
}

export function QualiteFEC({ q }) {
  if (!q) return null;
  const rows = q.ex.map((e, i) => ({ id: String(i), ...e }));
  return (
    <VStack gap={2}>
      <HStack gap={2} vAlign="center" wrap="wrap"><Heading level={3}>Qualité des FEC</Heading><Badge label={q.v} variant={QUALITE_BADGE[q.v]} /></HStack>
      <div {...stylex.props(s.defile)}><div {...stylex.props(s.large)}><Table data={rows} idKey="id" density="compact" columns={[
        { key: 'fin', header: 'Exercice clos le', renderCell: (r) => finLib(r.fin) },
        { key: 'l', header: 'Lignes', align: 'end', renderCell: (r) => r.l.toLocaleString('fr-FR') },
        { key: 'e', header: 'Débit − crédit', align: 'end', renderCell: (r) => eur(r.e) },
        { key: 'c', header: 'Constats', width: proportional(3), renderCell: (r) => { const c = constats(r); return c.length ? c.join(' ; ') : 'aucun'; } },
        { key: 'v', header: 'Verdict', width: pixel(150), renderCell: (r) => <Badge label={r.v} variant={QUALITE_BADGE[r.v]} /> },
      ]} /></div></div>
      <Text type="supporting">Contrôlé à la lecture de chaque fichier : les 18 colonnes de la norme (article A47 A-1 du LPF), débit égal au crédit au total et par écriture, dates lisibles, aucun mois sans écriture. « À vérifier » : un point peut fausser les indicateurs. « Export incomplet » : chiffres exploitables, mais numéro d’écriture ou date de validation absents ; remis tel quel lors d’un contrôle, le fichier expose à l’amende de 5 000 € de l’article 1729 D du CGI. Corriger l’export est une mission courte à proposer.</Text>
    </VStack>
  );
}

// Synthèse pour la page Méthode : nombre de clients par verdict, et accès aux dossiers à revoir
export function QualiteDonnees({ D, ouvrir }) {
  const cl = Object.entries(D.clients).filter(([, c]) => c.q);
  if (!cl.length) return null;
  const nb = (v) => cl.filter(([, c]) => c.q.v === v).length;
  const fichiers = cl.reduce((a, [, c]) => a + c.q.ex.length, 0), lignes = cl.reduce((a, [, c]) => a + c.q.ex.reduce((b, e) => b + e.l, 0), 0);
  const revoir = cl.filter(([, c]) => c.q.v === 'à vérifier' || c.q.v === 'non conforme');
  const equilibres = cl.filter(([, c]) => c.q.ex.every((e) => Math.abs(e.e) < 1 && !e.d)).length;
  return (
    <VStack gap={3}>
      <HStack gap={2} vAlign="center" wrap="wrap"><Badge label="Contrôle" variant="teal" /><Heading level={3}>Qualité des données</Heading></HStack>
      <Text type="supporting">{fichiers} fichiers FEC contrôlés, {lignes.toLocaleString('fr-FR')} lignes d’écriture : colonnes de la norme (article A47 A-1 du LPF), équilibre débit-crédit, dates, mois manquants. Débit égal au crédit pour {equilibres} clients sur {cl.length}.</Text>
      <Grid columns={{ minWidth: 180, repeat: 'fit' }} gap={3}>
        <Chiffre lib="Conformes" val={nb('conforme')} />
        <Chiffre lib="Export incomplet" val={nb('export incomplet')} sous="numéro ou date de validation absents : amende possible de 5 000 € en contrôle" />
        <Chiffre lib="À vérifier" val={nb('à vérifier')} sous="mois sans écriture, date unique ou illisible" />
        <Chiffre lib="Non conformes" val={nb('non conforme')} sous="débit ≠ crédit ou colonne essentielle absente" />
      </Grid>
      {revoir.length > 0 && (
        <HStack gap={2} wrap="wrap">
          {revoir.map(([code, c]) => <Button key={code} label={code + ' · ' + c.q.v} size="sm" variant="secondary" onClick={() => ouvrir.client(code)} />)}
        </HStack>
      )}
    </VStack>
  );
}
