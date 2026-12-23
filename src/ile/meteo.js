// Le temps qu'il fait sur l'archipel : ondées suivies d'un arc-en-ciel, brume du matin, étoiles filantes le soir.
// Sans dépendance au navigateur (testé avec Node) : tout se calcule d'après la date, donc le temps est le même pour toute la journée,
// appli fermée ou non. Le dessin est dans ciel.js. État : e.meteo = { off?, essai?, voeu: jour, arc: jour }.
import { jourCle, graineDuJour } from './nature.js';

export const TEMPS = {
  clair: { nom: 'Beau temps', phrase: 'Un temps idéal pour se promener.' },
  neige: { nom: 'Il neige', phrase: 'De gros flocons tombent sans un bruit.' },
  pluie: { nom: 'Petite pluie', phrase: 'Elle arrose votre potager, et les poissons rares mordent mieux.' },
  arcenciel: { nom: 'Arc-en-ciel', phrase: 'Touchez-le : on dit qu’un trésor se cache à son pied.' },
  brume: { nom: 'Brume du matin', phrase: 'Elle se lèvera doucement, vers dix heures.' },
  etoiles: { nom: 'Étoiles filantes', phrase: 'Touchez-en une, et faites un vœu.' },
};
/** Une ondée commence au début d'une heure et dure 25 minutes ; en plein jour, l'arc-en-ciel la suit pendant 25 minutes. */
export const DUREE = 25 / 60;
const PLUIE = { printemps: 0.24, ete: 0.1, automne: 0.26, hiver: 0.2 };
const hasard = (jour, usage) => (graineDuJour(jour, usage) % 9973) / 9973;

const pleut = (jour, h, saison) => h >= 0 && hasard(jour, `pluie${h}`) < PLUIE[saison] && !(h > 0 && hasard(jour, `pluie${h - 1}`) < PLUIE[saison]);
/** Des étoiles filantes : un soir sur trois, et tous les soirs autour du 12 août. */
export function soirEtoile(date) {
  const veille = date.getHours() < 5 ? new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1) : date;
  return (veille.getMonth() === 7 && veille.getDate() >= 7 && veille.getDate() <= 17) || hasard(jourCle(veille), 'etoiles') < 0.34;
}
/** Le temps du calendrier. force : 0 à 1, pour arriver et repartir en douceur. */
export function tempsDuCiel(date, saison) {
  const jour = jourCle(date), h = date.getHours(), m = date.getMinutes() / 60 + date.getSeconds() / 3600;
  const doux = (x, d) => Math.min(1, x / 0.03, (d - x) / 0.03);
  if (pleut(jour, h, saison)) {
    if (m < DUREE) return { id: saison === 'hiver' ? 'neige' : 'pluie', force: Math.max(0, doux(m, DUREE)) };
    if (m < 2 * DUREE && saison !== 'hiver' && h >= 8 && h < 19) return { id: 'arcenciel', force: Math.max(0, doux(m - DUREE, DUREE)) };
  }
  if (h >= 6 && h < 10 && hasard(jour, 'brume') < (saison === 'automne' || saison === 'hiver' ? 0.45 : 0.25)) return { id: 'brume', force: Math.min(1, (10 - h - m) / 1.5) };
  if ((h >= 21 || h < 4) && soirEtoile(date)) return { id: 'etoiles', force: 1 };
  return { id: 'clair', force: 1 };
}
/** Celui de cette île : coupé dans les options, ou choisi à l'essai (mode développeur). */
export function tempsDe(e, date, saison) {
  if (TEMPS[e.meteo.essai]) return { id: e.meteo.essai, force: 1, essai: true };
  return e.meteo.off ? { id: 'clair', force: 1 } : tempsDuCiel(date, saison);
}
export const meteoNeuve = () => ({ voeu: null, arc: null });

/** Une surprise par soir (le vœu) et une par jour (le pied de l'arc-en-ciel) : les étoiles gagnées, ou 0 si c'est déjà fait. */
export function surprise(e, genre, date) {
  const jour = jourCle(date);
  if (e.meteo[genre] === jour) return 0;
  e.meteo[genre] = jour;
  return genre === 'voeu' ? 3 : 4;
}
export const VOEUX = ['Que la journée de demain soit douce.', 'Que ceux que vous aimez aillent bien.', 'Un vœu, ça ne se dit pas… mais il est bien arrivé.', 'Que le jardin soit plein de fleurs.', 'Une belle surprise est en route.', 'Que l’on se retrouve bientôt, tous ensemble.'];
/** Ce que le ciel prépare encore aujourd'hui (jamais une averse déjà passée). */
export function previsions(date, saison) {
  const jour = jourCle(date), heures = [...Array(24).keys()].filter((h) => h >= 8 && h < 22 && pleut(jour, h, saison)), soir = soirEtoile(new Date(date.getFullYear(), date.getMonth(), date.getDate(), 22));
  const reste = heures.filter((h) => h > date.getHours());
  const eau = reste.length ? `${saison === 'hiver' ? 'De la neige' : 'Une petite pluie'} vers ${reste.slice(0, 2).map((h) => `${h} h`).join(' et ')}` : heures.length ? `Plus de ${saison === 'hiver' ? 'neige' : 'pluie'} aujourd’hui` : saison === 'hiver' ? 'Un ciel d’hiver bien calme' : 'Du beau temps toute la journée';
  return `${eau}${soir ? ', et des étoiles filantes ce soir' : ''}.`;
}
