// Calendrier des appels de la semaine (out/appels.ics), régénéré à chaque édition.
// Le collaborateur s'y abonne une fois dans Outlook ou Google Agenda : chaque matin, les créneaux suivent la veille.
// File d'appels : priorité 1 (cette semaine) puis priorité 2 (ce mois-ci), par ordre de gain, en créneaux de 20 min
// de 9 h à 12 h, du lundi au vendredi, à partir du premier jour ouvré qui n'est pas passé.
// Chaque créneau porte la mission, le signal et l'amorce à lire au client.
// Aucun nom de tiers : le code dossier seulement, comme sur le site.
// Un identifiant stable par client et par semaine (UID) : en cas de nouvelle édition, le calendrier met à jour le créneau au lieu de le doubler.

const { MISSION_COURTE } = require('./page');

const VTIMEZONE = [
  'BEGIN:VTIMEZONE', 'TZID:Europe/Paris',
  'BEGIN:DAYLIGHT', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
  'BEGIN:STANDARD', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
  'END:VTIMEZONE',
];

// Texte iCalendar (RFC 5545) : échappement, puis lignes repliées à 75 octets
const esc = (t) => String(t || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
function plier(ligne) {
  const out = []; let cur = '', taille = 0;
  for (const ch of ligne) {
    const n = Buffer.byteLength(ch);
    if (taille + n > (out.length ? 74 : 75)) { out.push(cur); cur = ''; taille = 0; }
    cur += ch; taille += n;
  }
  out.push(cur);
  return out.map((l, i) => (i ? ' ' + l : l)).join('\r\n');
}
const PAR_JOUR = 9; // 9 h 00 à 12 h 00
// Jours ouvrés (lundi à vendredi) à partir d'une date AAAA-MM-JJ
function joursOuvres(depuis) {
  const d = new Date(depuis + 'T12:00:00Z');
  return (k) => {
    const x = new Date(d); let n = -1;
    for (;;) { if (x.getUTCDay() % 6) n++; if (n === k) return x.toISOString().slice(0, 10).replace(/-/g, ''); x.setUTCDate(x.getUTCDate() + 1); }
  };
}
const heure = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}${String(min % 60).padStart(2, '0')}00`;

function agenda({ opps, semaine, url, maintenant = new Date() }) {
  const stamp = maintenant.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const ev = [];
  // Premier jour : le lundi de l'édition, ou aujourd'hui (heure de Paris) s'il est plus tard
  const auj = maintenant.toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
  const jour = joursOuvres(auj > semaine ? auj : semaine);
  const file = [1, 2].flatMap((prio) => opps.filter((o) => o.categorie === 'favorable' && o.priorite === prio)
    .map((o) => ({ o, prio, p: o.opportunites.find((x) => x.nature === 'favorable') }))
    .filter((x) => x.p)
    .sort((a, b) => (b.p.gain || 0) - (a.p.gain || 0) || a.o.code.localeCompare(b.o.code)));
  {
    file.forEach(({ o, p, prio }, i) => {
      const debut = 9 * 60 + (i % PAR_JOUR) * 20;
      const date = jour(Math.floor(i / PAR_JOUR));
      const desc = [`Mission : ${p.mission}`, `Pourquoi maintenant : ${p.signal || ''}`, '', `Amorce : ${p.amorce || ''}`, '', `Fiche du client : ${url}`].join('\n');
      ev.push(['BEGIN:VEVENT', `UID:${o.code}-${semaine}-p${prio}@promethee`, `DTSTAMP:${stamp}`,
        `DTSTART;TZID=Europe/Paris:${date}T${heure(debut)}`, `DTEND;TZID=Europe/Paris:${date}T${heure(debut + 20)}`,
        `SUMMARY:${esc(`Appeler ${o.code} · ${MISSION_COURTE[p.regle] || p.mission.split(' : ')[0]}`)}`, `DESCRIPTION:${esc(desc)}`, `URL:${url}`,
        `CATEGORIES:${prio === 1 ? 'Cette semaine' : 'Ce mois-ci'}`, 'TRANSP:OPAQUE',
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT10M', `DESCRIPTION:${esc('Appel Prométhée : ' + o.code)}`, 'END:VALARM', 'END:VEVENT']);
    });
  }
  const lignes = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Prométhée//Veille restauration//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:Prométhée · appels de la semaine', 'X-WR-TIMEZONE:Europe/Paris', 'REFRESH-INTERVAL;VALUE=DURATION:PT12H', 'X-PUBLISHED-TTL:PT12H',
    ...VTIMEZONE, ...ev.flat(), 'END:VCALENDAR'];
  return { ics: lignes.map(plier).join('\r\n') + '\r\n', nb: ev.length };
}

module.exports = { agenda };
