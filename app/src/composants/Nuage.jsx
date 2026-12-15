// Nuage de clients interactif (demi-cercle de l'accueil, matrice « qui appeler ») :
// le point le plus proche du pointeur se met en valeur, les autres pâlissent, une étiquette donne le client.
// Clavier : Tab pour entrer, flèches pour passer d'un client à l'autre, Entrée pour ouvrir la fiche.
import { useMemo, useRef, useState } from 'react';
import * as stylex from '@stylexjs/stylex';
import { VStack, HStack } from '@astryxdesign/core/Layout';
import { Text } from '@astryxdesign/core/Text';
import { VisuallyHidden } from '@astryxdesign/core/VisuallyHidden';
import { marque } from '../marque.stylex.js';
import { commun } from './commun.stylex.js';
import { ZONES, restau } from '../donnees.js';

const apparition = stylex.keyframes({ from: { opacity: 0, transform: 'scale(.6)' }, to: { opacity: 1, transform: 'scale(1)' } });
const montee = stylex.keyframes({ from: { opacity: 0, transform: 'translateY(4px)' }, to: { opacity: 1, transform: 'none' } });

export const sp = stylex.create({
  point: {
    transformBox: 'fill-box', transformOrigin: 'center',
    stroke: marque.encre, strokeOpacity: 0.25,
    transitionProperty: 'opacity, transform', transitionDuration: '200ms', transitionTimingFunction: 'var(--ease-standard)',
    animationName: apparition, animationDuration: '420ms', animationTimingFunction: 'var(--ease-entrance)', animationFillMode: 'backwards',
    '@media (prefers-reduced-motion: reduce)': { animationName: 'none', transitionDuration: '0ms' },
  },
  retard: (ms) => ({ animationDelay: ms + 'ms' }),
  prio: { fill: marque.mandarine }, acc: { fill: marque.ambre }, surv: { fill: marque.gris }, sain: { fill: marque.vert },
  actif: { transform: 'scale(1.3)', strokeOpacity: 1, strokeWidth: 2 },
  pale: { opacity: 0.25 },
  anneau: { fill: 'none', stroke: marque.encre, strokeWidth: 1, opacity: 0.5, pointerEvents: 'none' },
});

const se = stylex.create({
  cadre: { position: 'relative', width: '100%', borderRadius: 12, cursor: 'default' },
  svg: { width: '100%', height: 'auto', display: 'block', touchAction: 'manipulation' },
  main: { cursor: 'pointer' },
  etiquette: {
    position: 'absolute', zIndex: 2, pointerEvents: 'none', width: 'max-content', maxWidth: 280,
    paddingBlock: 10, paddingInline: 12, borderRadius: 10,
    backgroundColor: 'var(--color-background-popover)', boxShadow: 'var(--shadow-med)', color: 'var(--color-text-primary)',
    animationName: montee, animationDuration: '160ms', animationTimingFunction: 'var(--ease-entrance)',
    '@media (prefers-reduced-motion: reduce)': { animationName: 'none' },
  },
  place: (l, t, tx, ty) => ({ left: l + '%', top: t + '%', transform: `translate(${tx}, ${ty})` }),
  pastille: { width: 8, height: 8, borderRadius: 4, flexShrink: 0 },
  prio: { backgroundColor: marque.mandarine }, acc: { backgroundColor: marque.ambre }, surv: { backgroundColor: marque.gris }, sain: { backgroundColor: marque.vert },
  leg: {
    display: 'inline-flex', alignItems: 'center', gap: 8, paddingBlock: 6, paddingInline: 10, borderRadius: 8,
    borderWidth: 1, borderStyle: 'solid', borderColor: { default: 'transparent', ':hover': marque.trait },
    background: 'none', color: 'inherit', font: 'inherit', cursor: 'pointer',
  },
  legOn: { borderColor: marque.trait, backgroundColor: 'var(--color-background-muted)' },
});

export function Pastille({ zone }) { return <span aria-hidden="true" {...stylex.props(se.pastille, se[zone])} />; }

export function useNuage(pts, onOuvrir, seuil = 28) {
  const svg = useRef(null);
  const [actif, setActif] = useState(null);
  const [zone, setZone] = useState(null);
  const ordre = useMemo(() => [...pts].sort((a, b) => a.x - b.x || a.y - b.y), [pts]);
  const proche = (e) => {
    const m = svg.current?.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    let best = null, bd = Infinity;
    for (const q of pts) { const d = Math.hypot(q.x - p.x, q.y - p.y) - q.r; if (d < bd) { bd = d; best = q; } }
    return bd <= seuil ? best : null;
  };
  const surSvg = {
    ref: svg,
    onPointerMove: (e) => { if (e.pointerType !== 'touch') setActif(proche(e)?.k ?? null); },
    onPointerLeave: (e) => { if (e.pointerType !== 'touch') setActif(null); },
    onClick: (e) => {
      const q = proche(e);
      if (!q) return;
      if (e.nativeEvent.pointerType === 'touch' && actif !== q.k) { setActif(q.k); return; }
      onOuvrir(q.k);
    },
  };
  const surCadre = {
    tabIndex: 0,
    onKeyDown: (e) => {
      const i = ordre.findIndex((q) => q.k === actif);
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); setActif(ordre[(i + 1) % ordre.length].k); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); setActif(ordre[(i - 1 + ordre.length) % ordre.length].k); }
      else if ((e.key === 'Enter' || e.key === ' ') && actif) { e.preventDefault(); onOuvrir(actif); }
      else if (e.key === 'Escape') setActif(null);
    },
    onBlur: () => setActif(null),
  };
  const etat = (q) => (actif ? (q.k === actif ? sp.actif : sp.pale) : zone && q.zone !== zone ? sp.pale : null);
  return { surSvg, surCadre, actif, setActif, zone, setZone, etat, point: pts.find((q) => q.k === actif) || null };
}

// Cadre focusable + svg + étiquette + annonce pour lecteur d'écran
export function Nuage({ n, W, H, label, enfants, etiquette }) {
  const q = n.point;
  let place = null;
  if (q) {
    const dessous = q.y < H * 0.3, tx = q.x > W * 0.7 ? 'calc(-100% + 24px)' : q.x < W * 0.3 ? '-24px' : '-50%';
    place = se.place((q.x / W) * 100, (q.y / H) * 100, tx, dessous ? '22px' : 'calc(-100% - 22px)');
  }
  return (
    <div {...n.surCadre} data-graphe="" role="group" aria-label={label + '. Flèches pour parcourir les clients, Entrée pour ouvrir la fiche.'} {...stylex.props(se.cadre, commun.focus)}>
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" {...n.surSvg} {...stylex.props(se.svg, q && se.main)}>{enfants}</svg>
      {q && <div key={q.k} {...stylex.props(se.etiquette, place)}>{etiquette(q)}</div>}
      <VisuallyHidden><span aria-live="polite">{q ? 'Client ' + q.k + ', ' + q.c.act + ', ' + ZONES[q.zone] : ''}</span></VisuallyHidden>
    </div>
  );
}

// Contenu de l'étiquette d'un client
export function CarteClient({ D, q }) {
  const o = D.opp[q.k];
  const p = o && (o.pistes.find((x) => x.nature === 'favorable') || o.pistes[0]);
  const ecart = Math.round(q.ex * 10) / 10;
  return (
    <VStack gap={1}>
      <HStack gap={2} vAlign="center"><Text weight="semibold">Client {q.k}</Text><Text type="supporting">{restau(q.c.act)}</Text></HStack>
      <HStack gap={2} vAlign="center"><Pastille zone={q.zone} /><Text type="supporting">{ZONES[q.zone]}</Text></HStack>
      {p && <Text>{p.nature === 'alerte' ? 'Vigilance : ' + p.signal : p.m}</Text>}
      <Text type="supporting" hasTabularNumbers>EBE {(ecart >= 0 ? '+' : '') + ecart.toLocaleString('fr-FR')} pts vs secteur · {q.ey} sujet{q.ey > 1 ? 's' : ''}</Text>
    </VStack>
  );
}

// Légende des zones : survol ou focus met la zone en valeur
export function Legende({ pts, n }) {
  return (
    <HStack gap={1} wrap="wrap" hAlign="center">
      {Object.entries(ZONES).map(([z, lib]) => (
        <button key={z} type="button" aria-pressed={n.zone === z}
          onMouseEnter={() => n.setZone(z)} onMouseLeave={() => n.setZone(null)} onFocus={() => n.setZone(z)} onBlur={() => n.setZone(null)}
          onClick={() => n.setZone(n.zone === z ? null : z)}
          {...stylex.props(se.leg, commun.focus, n.zone === z && se.legOn)}>
          <Pastille zone={z} /><Text type="supporting">{lib}</Text><Text type="supporting" weight="semibold" hasTabularNumbers>{pts.filter((q) => q.zone === z).length}</Text>
        </button>
      ))}
    </HStack>
  );
}
