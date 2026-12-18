// Figures animées Hairline (chargées à part : elles ne pèsent sur le site qu'une fois affichées)
import { Dish, Sieve, Relay } from '@lucasmarkes/hairline/react';

const FIGURES = { dish: Dish, sieve: Sieve, relay: Relay };

export default function Figure({ nom, ...props }) {
  const F = FIGURES[nom];
  return <F {...props} />;
}
