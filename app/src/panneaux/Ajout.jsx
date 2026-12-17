// Ajouter une entreprise : code dossier, activité, FEC (un fichier par exercice). Le calcul se fait dans le
// navigateur avec les règles de la chaîne ; aperçu avant d'ajouter, puis la fiche du client s'ouvre.
import { useState } from 'react';
import { VStack, HStack } from '@astryxdesign/core/Layout';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Grid } from '@astryxdesign/core/Grid';
import { TextInput } from '@astryxdesign/core/TextInput';
import { Selector } from '@astryxdesign/core/Selector';
import { FileInput } from '@astryxdesign/core/FileInput';
import { Banner } from '@astryxdesign/core/Banner';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';
import { Table } from '@astryxdesign/core/Table';
import { lireFichiers, calculer } from '../ajout.js';
import { keur, pc } from '../donnees.js';
import { Chiffre } from '../vues/Secteur.jsx';

const jour = (d) => (d && /^\d{8}$/.test(d) ? d.slice(6, 8) + '/' + d.slice(4, 6) + '/' + d.slice(0, 4) : '—');

export function Ajout({ D, ajout }) {
  const M = D.moteur;
  const [code, setCode] = useState('');
  const [naf, setNaf] = useState(M ? M.secteurs[0].naf : '');
  const [fichiers, setFichiers] = useState([]);
  const [lecture, setLecture] = useState(null);
  const [enCours, setEnCours] = useState(false);

  if (!M) return <Banner status="warning" title="Ajout indisponible" description="Ces données ont été produites par une ancienne version de la chaîne. Relancez « node run.js », puis rechargez la page." />;

  const c = code.trim();
  const codeOk = /^[A-Za-z0-9-]{3,20}$/.test(c);
  const pris = codeOk && D.clients[c];
  const choisir = async (f) => {
    const liste = f ? (Array.isArray(f) ? f : [f]) : [];
    setFichiers(liste); setLecture(null);
    if (!liste.length) return;
    setEnCours(true);
    try { setLecture(await lireFichiers(liste)); } finally { setEnCours(false); }
  };
  const essai = lecture && lecture.exercices.length ? calculer({ code: c || 'nouveau', naf, exercices: lecture.exercices }, M) : null;
  const pret = essai && essai.client && codeOk && !pris;
  const sujets = essai ? Object.values(essai.scores).filter((x) => x.s >= 40).length : 0;
  const ebe = essai && essai.client && essai.client.bm && essai.client.bm.l.find((l) => l[0] === 'EBE');

  return (
    <VStack gap={5}>
      <VStack gap={1}>
        <Text type="supporting">Nouveau dossier</Text>
        <Heading level={2}>Ajouter une entreprise</Heading>
      </VStack>
      <Banner status="info" title="Les FEC restent sur ce poste"
        description="Les fichiers sont lus dans ce navigateur : rien n’est envoyé ni publié. Seuls les totaux par exercice sont gardés, et l’entreprise n’apparaît que sur ce poste." />

      <Grid columns={2} gap={3}>
        <TextInput label="Code dossier" placeholder="ex. 040700" value={code} onChange={setCode} isRequired
          status={pris ? { type: 'error', message: 'Ce code existe déjà.' } : code && !codeOk ? { type: 'error', message: '3 à 20 lettres ou chiffres.' } : undefined} />
        <Selector label="Activité" value={naf} onChange={setNaf} options={M.secteurs.map((s) => ({ value: s.naf, label: s.libelle + ' (' + s.naf + ')' }))} />
      </Grid>
      <FileInput label="Fichiers FEC" description="Un fichier par exercice (format DGFiP, .txt ou .csv). Plusieurs exercices donnent l’évolution du chiffre d’affaires et la prévision de trésorerie."
        value={fichiers} onChange={choisir} isMultiple accept=".txt,.csv,text/plain" mode="dropzone" isLoading={enCours} />

      {lecture && lecture.refus.length > 0 && (
        <Banner status="warning" title={lecture.refus.length + ' fichier(s) non lu(s)'} description={lecture.refus.map((r) => r.fichier + ' : ' + r.raison).join(' · ')} />
      )}
      {lecture && lecture.exercices.length > 0 && (
        <VStack gap={2}>
          <Heading level={3}>Exercices lus</Heading>
          <Table data={lecture.exercices.map((e, k) => ({ id: String(k), ...e }))} idKey="id" density="compact" columns={[
            { key: 'fichier', header: 'Fichier' },
            { key: 'p', header: 'Période', renderCell: (e) => jour(e.debut) + ' au ' + jour(e.fin) },
            { key: 'ca', header: 'CA', align: 'end', renderCell: (e) => <Text hasTabularNumbers>{keur(e.ca)}</Text> },
            { key: 'x', header: '', renderCell: (e) => (e.ca <= 0 ? <Badge label="Sans CA" variant="orange" /> : e.partiel ? <Badge label="Partiel, annualisé" variant="yellow" /> : null) },
          ]} />
        </VStack>
      )}
      {essai && !essai.client && (
        <Banner status="error" title="Aucun exercice exploitable" description="Aucun fichier ne contient de chiffre d’affaires (comptes 70). Vérifiez l’export du FEC." />
      )}
      {essai && essai.client && (
        <VStack gap={2}>
          <Heading level={3}>Aperçu</Heading>
          <Grid columns={3} gap={3}>
            <Chiffre lib="Chiffre d’affaires" val={keur(essai.client.ca)} />
            <Chiffre lib="EBE" val={pc(essai.client.te)} sous={ebe ? 'secteur : ' + pc(ebe[2]) : 'du CA'} />
            <Chiffre lib="Sujets de la semaine" val={sujets} sous={essai.opp ? essai.opp.pistes.length + ' mission(s) proposée(s)' : 'aucune mission'} />
          </Grid>
          {essai.profil.anomalies.length > 0 && <Text type="supporting">À vérifier : {essai.profil.anomalies.join(' · ')}</Text>}
        </VStack>
      )}

      <HStack gap={2} wrap="wrap">
        <Button label="Ajouter à Prométhée" variant="primary" isDisabled={!pret}
          onClick={() => ajout.ajouter({ code: c, naf, exercices: lecture.exercices, ajoute: new Date().toISOString().slice(0, 10) })} />
        {!pret && <Text type="supporting">{!codeOk ? 'Saisissez le code dossier.' : pris ? 'Choisissez un autre code.' : 'Ajoutez au moins un FEC avec du chiffre d’affaires.'}</Text>}
      </HStack>
    </VStack>
  );
}
