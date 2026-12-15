// Cartes du site : les cartes Astryx, enveloppées dans le projecteur (lumière qui suit la souris).
// Toutes les vues importent Card et ClickableCard d'ici, pour que l'effet soit partout.
import { Card as CarteAstryx } from '@astryxdesign/core/Card';
import { ClickableCard as CarteCliquableAstryx } from '@astryxdesign/core/ClickableCard';
import { Projecteur } from './Projecteur.jsx';

export function Card(props) {
  return <Projecteur><CarteAstryx {...props} /></Projecteur>;
}

export function ClickableCard(props) {
  return <Projecteur><CarteCliquableAstryx {...props} /></Projecteur>;
}
