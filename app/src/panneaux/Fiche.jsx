// Fiche client : chiffres, comparaison au secteur, prévision de trésorerie, simulation, missions, sujets.
import { useState } from 'react';
import { VStack, HStack } from '@astryxdesign/core/Layout';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Grid } from '@astryxdesign/core/Grid';
import { Card } from '../composants/Carte.jsx';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { Table } from '@astryxdesign/core/Table';
import { Slider } from '@astryxdesign/core/Slider';
import { Selector } from '@astryxdesign/core/Selector';
import { Link } from '@astryxdesign/core/Link';
import { Blockquote } from '@astryxdesign/core/Blockquote';
import { Divider } from '@astryxdesign/core/Divider';
import { Banner } from '@astryxdesign/core/Banner';
import { Briques, resumeBriques } from '../composants/Briques.jsx';
import { keur, eur, pc, ev, dc, nm, pourquoi, ETATS, RISQUE } from '../donnees.js';
import { Pont } from '../composants/Pont.jsx';
import { Harvey, niveau, libNiveau } from '../composants/Harvey.jsx';
import { useTween } from '../composants/anim.js';
import { Treso } from '../composants/Treso.jsx';
import { Chiffre } from '../vues/Secteur.jsx';
import { RISQUE_BADGE } from '../vues/Matrices.jsx';

const VERD = { mieux: ['green', 'Mieux que le secteur'], 'moins bien': ['orange', 'Moins bien que le secteur'], proche: ['neutral', 'Dans la moyenne'], 'à vérifier': ['yellow', 'Donnée à vérifier'] };
const SCENARIOS = [['SMIC et grille HCR (+2 % salaires)', [2, 0, 0, 0]], ['Matières +5 %', [0, 5, 0, 0]], ['Fréquentation −5 %', [0, 0, -5, 0]], ['Prix de vente +2 %', [0, 0, 0, 2]]];
const CURSEURS = [['Salaires et charges', -5, 10], ['Prix des matières', -10, 20], ['Fréquentation (CA en volume)', -20, 20], ['Prix de vente', -5, 10]];
const pct = (x) => (x > 0 ? '+' : '') + x.toLocaleString('fr-FR') + ' %';
const signe = (n) => (n >= 0 ? '+' : '') + eur(n);

function mail(p) {
  return 'mailto:?subject=' + encodeURIComponent('Proposition : ' + p.m) + '&body=' + encodeURIComponent('Bonjour,\n\n' + p.amorce + '\n\nPouvons-nous en parler lors d’un rendez-vous de 30 minutes dans les deux semaines ?\n\nBien cordialement,\n');
}

function Comparaison({ cl }) {
  if (!cl.bm) return null;
  const rows = cl.bm.l.map(([lib, c, sct, v]) => ({ id: lib, lib, c, sct, v }));
  return (
    <VStack gap={2}>
      <Heading level={3}>Comparé au secteur</Heading>
      <div style={{ overflowX: 'auto' }}><div style={{ minWidth: 520 }}><Table data={rows} idKey="id" density="compact" columns={[
        { key: 'lib', header: 'Poste (en % du CA)' },
        { key: 'c', header: 'Client', align: 'end', renderCell: (r) => <Text weight="semibold">{pc(r.c)}</Text> },
        { key: 'sct', header: 'Secteur', align: 'end', renderCell: (r) => pc(r.sct) },
        { key: 'v', header: 'Lecture', renderCell: (r) => { const k = VERD[r.v] || ['neutral', '']; return <Badge label={k[1]} variant={k[0]} />; } },
      ]} /></div></div>
      <Text type="supporting">Source : {cl.bm.src}, {cl.bm.ech}{cl.bm.url && <>, <Link href={cl.bm.url} isExternalLink>consulter</Link></>}</Text>
    </VStack>
  );
}

function PrevisionEtSimulation({ cl }) {
  const [v, setV] = useState([0, 0, 0, 0]);
  const pv = cl.pv, b = cl.sim;
  const x = v.map((a) => a / 100);
  const cible = b ? [-b.mas * x[0], -b.ach * (1 + x[2]) * x[1], (b.ca - b.ach) * x[2], b.ca * (1 + x[2]) * x[3]] : [0, 0, 0, 0];
  const effets = useTween(cible, { duree: 420 });
  const d = effets.reduce((a, c) => a + c, 0);
  const ebe = b ? b.ebe + d : 0, ca = b ? b.ca * (1 + x[2]) * (1 + x[3]) : 0;
  const fin = pv && pv.prev[pv.prev.length - 1];
  return (
    <VStack gap={4}>
      <Card padding={4}>
        <VStack gap={3}>
          <HStack gap={2} vAlign="center" wrap="wrap"><Badge label="Prévision, d’après les données" variant="teal" />{pv && <Badge label={RISQUE[pv.risque]} variant={RISQUE_BADGE[pv.risque]} />}</HStack>
          <Heading level={3}>Trésorerie à 3 mois</Heading>
          {pv ? (
            <>
              <Treso pv={pv} delta={d} />
              <Text type="supporting">
                Dernier mois connu : {pv.dernierMoisLib} ({eur(pv.soldeActuel)}). Prévu fin {nm(fin.m)} : {eur(fin.central + d / 4)}, fourchette à 80 % de {eur(fin.bas + d / 4)} à {eur(fin.haut + d / 4)}.
                Méthode : mêmes mois de l’année précédente, ajustés de l’évolution du CA ({ev(pv.evolCA)}). Erreur moyenne passée à 3 mois : {pv.erreurMoyenne3m != null ? eur(pv.erreurMoyenne3m) + ' (fiabilité ' + pv.fiabilite + ', ' + pv.nbTests + ' tests)' : 'non mesurable'}.
                Aide à la décision, à valider avec les relevés et les échéances connues.
              </Text>
              {pv.hebdo && (
                <VStack gap={2}>
                  <Heading level={4}>Semaine par semaine</Heading>
                  <Briques hebdo={pv.hebdo} seuil={pv.seuil} delta={d} />
                  <Text type="supporting">{resumeBriques(pv.hebdo, pv.seuil, d)} Les tensions à l’intérieur d’un mois, invisibles sur la courbe mensuelle, apparaissent ici.</Text>
                </VStack>
              )}
            </>
          ) : <Text color="secondary">Historique insuffisant (moins de 12 mois) pour prévoir la trésorerie.</Text>}
        </VStack>
      </Card>
      {b && (
        <Card padding={4}>
          <VStack gap={4}>
            <HStack gap={2}><Badge label="Simulation, d’après vos hypothèses" variant="purple" /></HStack>
            <Heading level={3}>Et si… ?</Heading>
            <Text color="secondary">Choisissez un scénario : l’effet est calculé sur les comptes du dernier exercice.</Text>
            <HStack gap={2} wrap="wrap">
              {SCENARIOS.map(([lib, val]) => <Button key={lib} label={lib} variant="secondary" size="sm" onClick={() => setV(val)} />)}
              <Button label="Remettre à zéro" variant="ghost" size="sm" onClick={() => setV([0, 0, 0, 0])} />
            </HStack>
            <Grid columns={{ minWidth: 220, repeat: 'fit' }} gap={4}>
              {CURSEURS.map(([lib, mn, mx], k) => (
                <Slider key={lib} label={lib} min={mn} max={mx} step={0.5} value={v[k]} formatValue={pct} valueDisplay="text"
                  onChange={(n) => setV(v.map((a, j) => (j === k ? n : a)))} />
              ))}
            </Grid>
            <Pont base={b.ebe} deltas={effets} />
            <Grid columns={{ minWidth: 150, repeat: 'fit' }} gap={3}>
              <Chiffre lib="Effet sur l’EBE annuel" val={signe(d)} />
              <Chiffre lib="EBE simulé" val={eur(ebe)} sous={pc(ca ? ebe / ca : 0) + ' du CA'} />
              {pv && <Chiffre lib="Effet sur la trésorerie en 3 mois" val={signe(d / 4)} sous={'fin ' + nm(pv.prev[2].m) + ' : ' + eur(pv.prev[2].central + d / 4)} />}
            </Grid>
            <Text type="supporting">Simulation : elle ne prévoit pas ce qui va arriver, elle chiffre l’effet des hypothèses choisies (les achats suivent le volume, les autres charges sont supposées fixes). À discuter avec le client.</Text>
          </VStack>
        </Card>
      )}
    </VStack>
  );
}

// Message clé, comme en tête d'une note de conseil : la conclusion pour ce client, en une phrase
function Message({ D, code }) {
  const o = D.opp[code];
  const fav = o && o.pistes.find((p) => p.nature === 'favorable');
  const al = o && o.pistes.find((p) => p.nature === 'alerte');
  let titre, detail;
  if (fav) {
    titre = (o.prio === 1 ? 'À appeler cette semaine : ' : o.prio === 2 ? 'À appeler ce mois-ci : ' : 'Au prochain rendez-vous : ') + fav.m;
    detail = fav.g > 0 ? 'Écart avec la moyenne du secteur : ' + eur(fav.g) + ' par an. ' + fav.signal : fav.signal;
  } else if (al) { titre = 'Vigilance : accompagner avant toute proposition'; detail = al.signal; }
  else { titre = 'Pas de mission identifiée cette semaine'; detail = 'Le client reste suivi par la veille.'; }
  return (
    <Card padding={4}>
      <VStack gap={1}>
        <Text weight="semibold">{titre}</Text>
        <Text type="supporting">{detail}</Text>
      </VStack>
    </Card>
  );
}

export function Fiche({ D, code, ouvrir, suivi, setSuivi, ajout }) {
  const cl = D.clients[code], o = D.opp[code], sj = D.sujets[code];
  const et = (suivi[code] || {}).e || '';
  return (
    <VStack gap={6} key={code}>
      <VStack gap={1}>
        <Text type="supporting">{cl.act} · {cl.ccn} · comptes clos en {cl.ex.slice(9, 13)}</Text>
        <Heading level={2}>Client {code}</Heading>
      </VStack>
      {cl.src === 'pennylane' && (
        <Banner status="info" title="Importée depuis Pennylane"
          description={'Ses FEC sont récupérés automatiquement auprès de Pennylane à chaque génération du site (édition du ' + D.semaineLib + '). Seuls les totaux sont gardés.'} />
      )}
      {cl.local && (
        <Banner status="info" title={'Ajoutée sur ce poste' + (cl.ajoute ? ' le ' + new Date(cl.ajoute).toLocaleDateString('fr-FR') : '')}
          description="Calculée dans ce navigateur à partir de ses FEC, avec les règles de la chaîne. Elle est recalculée à chaque nouvelle édition de la veille."
          endContent={<Button label="Retirer" variant="secondary" size="sm" onClick={() => ajout.retirer(code)} />} />
      )}
      <Message D={D} code={code} />
      <Grid columns={3} gap={3}>
        <Chiffre roule lib="Chiffre d’affaires" val={keur(cl.ca)} sous={ev(cl.ev) + ' sur un an'} />
        <Chiffre roule lib="EBE" val={pc(cl.te)} sous="du CA" />
        <Chiffre roule lib="Effectif estimé" val={(cl.etp ?? 0).toLocaleString('fr-FR') + ' ETP'} />
      </Grid>
      <Comparaison cl={cl} />
      <PrevisionEtSimulation cl={cl} />

      <VStack gap={3}>
        <Heading level={3}>Missions à lui proposer</Heading>
        {o ? (
          <>
            <Selector label="Suivi" value={et} width={260} options={ETATS.map(([value, label]) => ({ value, label }))}
              onChange={(e) => setSuivi({ ...suivi, [code]: { e, d: new Date().toISOString().slice(0, 10) } })} />
            {o.pistes.map((p, k) => (
              <VStack key={k} gap={2}>
                {k > 0 && <Divider />}
                <HStack gap={2} vAlign="center" wrap="wrap">
                  {p.nature === 'alerte' && <Badge label="Vigilance" />}
                  <Text weight="semibold">{p.m}</Text><Text type="supporting">· {D.nomPole[p.pole]}</Text>
                </HStack>
                <Text type="supporting">{p.signal}</Text>
                {p.g > 0 && <Text weight="medium">Écart avec la moyenne du secteur : {eur(p.g)} par an</Text>}
                {p.nature === 'favorable' && (
                  <>
                    <Blockquote>{p.amorce}</Blockquote>
                    <HStack><Button label="Préparer l’e-mail" variant="primary" href={mail(p)} /></HStack>
                  </>
                )}
              </VStack>
            ))}
          </>
        ) : <Text color="secondary">Pas de mission identifiée cette semaine.</Text>}
      </VStack>

      <VStack gap={2}>
        <Heading level={3}>Ce qui peut l’intéresser ({sj.length})</Heading>
        {sj.length ? (
          <Table data={sj.map((x) => ({ id: x.i.id, ...x }))} idKey="id" density="compact" columns={[
            { key: 'su', header: 'Sujet', renderCell: (r) => <Button label={r.i.sujet} variant="ghost" size="sm" onClick={() => ouvrir.item(r.id)} /> },
            { key: 'mo', header: 'Pourquoi lui', renderCell: (r) => pourquoi(r.mo, cl) },
            { key: 'd', header: 'Échéance', renderCell: (r) => (r.i.date ? dc(r.i.date) : '—') },
            { key: 's', header: 'Enjeu', renderCell: (r) => { const nv = niveau(r.s); return <HStack gap={2} vAlign="center"><Harvey v={nv} /><Text type="supporting">{libNiveau(nv).replace('Enjeu ', '')}</Text></HStack>; } },
          ]} />
        ) : <Text color="secondary">Aucun sujet au-dessus du seuil cette semaine.</Text>}
      </VStack>
    </VStack>
  );
}
