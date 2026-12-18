// Abonnement au calendrier des appels (out/appels.ics, régénéré chaque matin par la chaîne : src/agenda.js).
// webcal:// ouvre l'abonnement dans Outlook ou Calendrier (Apple) ; Google Agenda l'ajoute par son adresse.
import { VStack, HStack } from '@astryxdesign/core/Layout';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Badge } from '@astryxdesign/core/Badge';
import { Button } from '@astryxdesign/core/Button';

export function adresseCalendrier() {
  const https = new URL('appels.ics', document.baseURI).href;
  return { https, webcal: https.replace(/^https?:/, 'webcal:'), google: 'https://calendar.google.com/calendar/r?cid=' + encodeURIComponent(https.replace(/^https?:/, 'webcal:')) };
}

export function Calendrier() {
  const a = adresseCalendrier();
  return (
    <VStack gap={2}>
      <HStack gap={2} vAlign="center" wrap="wrap"><Badge label="Automatisation" variant="teal" /><Heading level={3}>Calendrier des appels</Heading></HStack>
      <Text type="supporting">
        Les clients à appeler deviennent des créneaux de 20 min dans l’agenda (9 h à 12 h, jours ouvrés), d’abord ceux de la semaine puis ceux du mois, avec la mission, le signal et l’amorce à lire au client. On s’abonne une fois : le calendrier suit la veille chaque matin.
      </Text>
      <HStack gap={2} wrap="wrap">
        <Button label="S’abonner (Outlook, Apple)" variant="primary" href={a.webcal} />
        <Button label="Google Agenda" variant="secondary" href={a.google} />
        <Button label="Télécharger le fichier .ics" variant="ghost" href={a.https} />
      </HStack>
    </VStack>
  );
}
