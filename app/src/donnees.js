// Lecture de data.json (écrit par `node run.js`) et fonctions de calcul partagées par les vues.
import { useEffect, useState } from 'react';

export function useDonnees() {
  const [d, setD] = useState(null);
  const [erreur, setErreur] = useState(null);
  useEffect(() => {
    fetch('./data.json').then((r) => r.json()).then((x) => setD(preparer(x))).catch((e) => setErreur(e.message));
  }, []);
  return { d, erreur };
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
export const dc = (iso) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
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
