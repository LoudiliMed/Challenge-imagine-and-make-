// Lecture de data.json (écrit par `node run.js`) et fonctions de calcul partagées par les vues.
import { useEffect, useMemo, useState } from 'react';
// Clé du stockage local des entreprises ajoutées (même valeur que dans ajout.js)
const CLE_AJOUTS = 'promethee-entreprises';

export function useDonnees() {
  const [brut, setBrut] = useState(null);
  const [erreur, setErreur] = useState(null);
  // Entreprises ajoutées sur ce poste à partir de leurs FEC (agrégats seulement), recalculées à chaque édition
  const [ajouts, setAjouts] = useMemoire(CLE_AJOUTS, []);
  useEffect(() => {
    fetch('./data.json').then((r) => r.json()).then(setBrut).catch((e) => setErreur(e.message));
  }, []);
  // Le moteur de calcul (lecture des FEC) n'est téléchargé que si ce poste a ajouté des entreprises
  const [moteur, setMoteur] = useState(null);
  useEffect(() => { if (ajouts.length && !moteur) import('./ajout.js').then((m) => setMoteur(m)); }, [ajouts.length, moteur]);
  const d = useMemo(() => (brut ? preparer(ajouts.length && moteur ? moteur.fusionner(brut, ajouts) : { ...brut, locales: [] }) : null), [brut, ajouts, moteur]);
  return { d, erreur, ajouts, setAjouts };
}

function preparer(D) {
  const item = Object.fromEntries(D.items.map((i) => [i.id, i]));
  const opp = Object.fromEntries(D.opps.map((o) => [o.code, o]));
  const sect = {};
  Object.entries(D.clients).forEach(([k, c]) => { (sect[c.naf] = sect[c.naf] || { naf: c.naf, act: c.act, codes: [] }).codes.push(k); });
  const secteurs = Object.values(sect).sort((a, b) => b.codes.length - a.codes.length);
  const sujets = {};
  for (const k of Object.keys(D.clients)) {
    sujets[k] = D.items.map((i) => { const x = i.clients.find((c) => c.code === k); return x ? { i, s: x.s, mo: x.mo } : null; })
      .filter(Boolean).sort((a, b) => b.s - a.s);
  }
  const nomPole = Object.fromEntries(D.poles.map((p) => [p.id, p.nom]));
  return { ...D, item, opp, sect, secteurs, sujets, nomPole };
}

// Formats
export const keur = (n) => (n == null ? '—' : Math.round(n / 1000).toLocaleString('fr-FR') + ' k€');
export const eur = (n) => (n == null ? '—' : Math.round(n).toLocaleString('fr-FR') + ' €');
export const pc = (x) => (x == null ? '—' : Math.round(x * 100) + ' %');
export const ev = (x) => (x == null ? '' : (x >= 0 ? '+' : '') + Math.round(x * 100) + ' %');
export const dc = (iso) => { const t = new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }); return t.replace(/^1 /, '1er '); };
export const nm = (m) => new Date(m.slice(0, 4) + '-' + m.slice(4, 6) + '-15').toLocaleDateString('fr-FR', { month: 'short' });
export const court = (t, n = 72) => (t.length > n ? t.slice(0, n - 2) + '…' : t);
export const restau = (t) => t.replace('Restauration ', 'Rest. ');
export const mediane = (a) => { const t = a.filter((x) => x != null).sort((x, y) => x - y); return t.length ? t[Math.floor((t.length - 1) / 2)] : null; };

// Pourquoi un sujet concerne un client (motif calculé par le scoring)
export function pourquoi(mo, cl) {
  switch (mo) {
    case 'masse_salariale': return 'Salaires = ' + pc(cl.ms) + ' du CA';
    case 'titres_restaurant': return 'Titres-restaurant ≈ ' + pc(cl.tr) + ' du CA';
    case 'b2b': return cl.b2b + ' clients professionnels facturés';
    case 'b2c': return 'Ventes aux particuliers';
    case 'difficulte': return 'EBE ' + (cl.ebe < 0 ? 'négatif' : 'positif') + ', CA ' + ev(cl.ev) + ' sur un an';
    case 'croissance': return 'CA ' + ev(cl.ev) + ' sur un an';
    case 'transmission': return cl.anc + ' ans d’historique, bénéficiaire';
    case 'loyer': return 'Loyer = ' + pc(cl.loy) + ' du CA';
    case 'livraison': return 'Commissions de livraison : ' + eur(cl.liv);
    case 'service_a_table': return 'Service à table, ' + cl.etp + ' ETP';
    case 'grande_structure': return cl.etp + ' ETP estimés';
    case 'cloture_decembre': return 'Clôture au 31/12 et bénéficiaire';
    case 'cloture_t3': return 'Clôture au 3e trimestre';
    case 'tension_matiere': return 'Achats = ' + pc(cl.mat) + ' du CA';
    default: return 'Secteur ' + cl.naf + ' concerné';
  }
}

// Mémoire locale (navigateur) : suivi des propositions et tâches faites
export function useMemoire(cle, initial) {
  const [v, setV] = useState(() => { try { return JSON.parse(localStorage.getItem(cle)) ?? initial; } catch { return initial; } });
  const maj = (n) => { setV(n); try { localStorage.setItem(cle, JSON.stringify(n)); } catch { /* stockage indisponible */ } };
  return [v, maj];
}

export const ETATS = [['', 'À faire'], ['appele', 'Appelé'], ['propose', 'Proposition envoyée'], ['signe', 'Signée'], ['refus', 'Sans suite']];
export const RISQUE = { eleve: 'Tension prévue', surveiller: 'À surveiller', faible: 'Pas de tension prévue', decouvert: 'Déjà négative : à vérifier' };

// Position d'un client dans la matrice « qui appeler » : écart d'EBE au secteur et nombre de sujets
export const ebeRef = (cl) => { const l = cl.bm && cl.bm.l.find((x) => x[0] === 'EBE'); return l ? l[2] : 0.084; };
export function points(D) {
  const pts = Object.entries(D.clients).map(([k, c]) => ({ k, c, x: Math.max(-20, Math.min(20, ((c.te || 0) - ebeRef(c)) * 100)), y: D.sujets[k].length }));
  const ys = pts.map((p) => p.y).sort((a, b) => a - b);
  const ym = ys[Math.floor(ys.length / 2)];
  pts.forEach((p) => { p.zone = p.x >= 0 ? (p.y >= ym ? 'prio' : 'sain') : (p.y >= ym ? 'acc' : 'surv'); });
  return { pts, ym, ymax: Math.max(...ys) + 1, cmax: Math.max(...pts.map((p) => p.c.ca || 0)) };
}
export const ZONES = { prio: 'À appeler en priorité', acc: 'À accompagner', surv: 'À surveiller', sain: 'Sains : entretien annuel' };

// Montant court pour les graphiques : 950 €, 1,2 k€, 48 k€
export const eurCourt = (n) => {
  const a = Math.abs(n), sg = n < 0 ? '−' : '';
  if (a >= 9950) return sg + Math.round(a / 1000).toLocaleString('fr-FR') + ' k€';
  if (a >= 1000) return sg + (a / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' k€';
  return sg + Math.round(a).toLocaleString('fr-FR') + ' €';
};

// Missions favorables regroupées : clients, écart chiffré, répartition par secteur
export function missions(D) {
  const M = {};
  D.opps.filter((o) => o.cat === 'favorable').forEach((o) => o.pistes.filter((p) => p.nature === 'favorable').forEach((p) => {
    const naf = D.clients[o.code].naf;
    const m = (M[p.m] = M[p.m] || { id: p.m, m: p.m, pole: p.pole, codes: [], g: 0, parNaf: {} });
    m.codes.push(o.code); m.g += p.g || 0;
    const x = (m.parNaf[naf] = m.parNaf[naf] || { codes: [], g: 0 });
    x.codes.push(o.code); x.g += p.g || 0;
  }));
  return Object.values(M).sort((a, b) => b.codes.length - a.codes.length || b.g - a.g);
}

// Chiffres de la semaine (accueil)
export function semaine(D) {
  const fav = D.opps.filter((o) => o.cat === 'favorable');
  const gains = fav.flatMap((o) => o.pistes.filter((p) => p.nature === 'favorable' && p.g > 0));
  const ech = D.items.filter((i) => i.date && i.j >= -7 && i.j <= 75 && i.clients.length).sort((a, b) => a.date.localeCompare(b.date));
  const pv = Object.values(D.clients).filter((c) => c.pv);
  const nb = (r) => pv.filter((c) => c.pv.risque === r).length;
  return {
    fav: fav.length, cetteSemaine: fav.filter((o) => o.prio === 1).length,
    gain: gains.reduce((a, p) => a + p.g, 0), nbGains: gains.length,
    ech: ech.length, echFin: ech.length ? ech[ech.length - 1].date : null, echClients: new Set(ech.flatMap((i) => i.clients.map((c) => c.code))).size,
    tension: nb('decouvert') + nb('eleve') + nb('surveiller'), decouvert: nb('decouvert'), eleve: nb('eleve'),
  };
}

// Suivi des propositions au format CSV (Excel), pour le reporting du cabinet
export function exporterSuivi(D, suivi) {
  const l = [['client', 'activite', 'mission_principale', 'pole', 'ecart_secteur_euros_an', 'suivi', 'date_suivi']];
  D.opps.filter((o) => o.cat === 'favorable').forEach((o) => {
    const p = o.pistes.find((x) => x.nature === 'favorable');
    const x = suivi[o.code] || {};
    l.push([o.code, D.clients[o.code].act, p.m, D.nomPole[p.pole], p.g || '', (ETATS.find((t) => t[0] === (x.e || '')) || ['', ''])[1], x.d || '']);
  });
  const txt = '﻿' + l.map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(';')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv' }));
  a.download = 'suivi_propositions_' + D.semaine + '.csv';
  document.body.appendChild(a); a.click(); a.remove();
}
