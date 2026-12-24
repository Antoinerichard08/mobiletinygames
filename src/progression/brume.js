// Les nuages de la route : ils cachent la suite. On voit les deux prochains jours, jamais le paysage d'après ; il se
// découvre en y arrivant, quand les nuages se lèvent. Unités : les pixels d'art de paysage.js.
import { PAR_THEME } from './niveaux.js';
import { hash } from './matiere.js';
import { relief } from './cumulus.js';
import { PAS, HAUT } from './paysage.js';

const DEVANT = 110; // ce que l'on voit au-dessus de son jour : un peu plus de deux étapes
const EPAIS = 50; // les nuages qu'on voit au repos, tout en haut de la route
export const ELASTIQUE = 46; // en tirant, on monte encore un peu dans les nuages, puis la route redescend
export const DESSUS = 140; // des nuages en plus, au-dessus : ils servent quand le banc descend, le temps de se lever
export const TUILE = 192; // les nuages se répètent sur cette largeur

const altitude = (n) => (n - 1) * PAS;
/** Où commencent les nuages, pour qui en est au jour n. */
export const bord = (n) => Math.min(altitude(n) + DEVANT, Math.ceil(n / PAR_THEME) * PAR_THEME * PAS - PAS / 2 - 4);

/**
 * Jusqu'où l'on peut remonter.
 * @param {number} courant  le jour où l'on en est
 * @param {number} total    le dernier jour dessiné
 * @param {number} h        la hauteur de l'écran
 * @returns {{ bord, repos, sommet, couvert }} altitudes : le bas des nuages, le haut de l'écran au repos, le haut du monde ;
 *   couvert : faux tout au bout de la route, quand il n'y a plus rien à cacher
 */
export function limites(courant, total, h) {
  const fin = altitude(total) + HAUT, b = bord(courant);
  if (b + 30 > fin) return { bord: fin, repos: fin, sommet: fin, couvert: false };
  // même au bord des nuages, son jour reste assez bas pour ne pas être sous les boutons du haut
  const repos = Math.round(Math.max(b + EPAIS, altitude(courant) + h * 0.42));
  return { bord: b, repos, sommet: repos + ELASTIQUE, couvert: true };
}
/** Dans combien de jours le paysage change (1 : au prochain). */
export const joursAvantPaysage = (n) => PAR_THEME - ((n - 1) % PAR_THEME);

// du plus clair au plus sombre : les nuages prennent la couleur de l'endroit
const TEINTES = {
  jour: ['#ffffff', '#ebf4ff', '#cfe2f7', '#a9c6e8'], nuit: ['#cfc9f4', '#a8a0e0', '#8078c4', '#5c549c'], eau: ['#dcfbf8', '#a4e4e4', '#6cc3cf', '#4497ad'],
  rose: ['#fff6fa', '#ffe0ec', '#f8c0d8', '#dd98ba'], sable: ['#fff9ea', '#f9e8c6', '#ebcf9e', '#cfa86e'], fumee: ['#efe4e0', '#cdbcba', '#a59294', '#7c6a72'],
};
export const TEINTE_DE = {
  nuit: ['etoiles', 'lune', 'aurores', 'champignons', 'fees', 'citrouilles', 'noel', 'ville', 'fete'], eau: ['recif', 'abysses'], rose: ['rose', 'bonbons', 'cerisiers'],
  sable: ['canyon', 'savane', 'desert', 'orient'], fumee: ['volcan', 'dinosaures'],
};
export const teinteNuages = (theme) => TEINTES[Object.keys(TEINTE_DE).find((t) => TEINTE_DE[t].includes(theme)) || 'jour'];

/**
 * Un banc de nuages en pixels d'art, TUILE × h, qui se raccorde à lui-même : des rangs de cumulus, les plus bas devant.
 * Chacun a de gros lobes, puis de petits bourgeons sur son dessus ; la lumière vient d'en haut à gauche, et le rang de
 * devant fait un peu d'ombre sur celui de derrière. Son bord du bas est irrégulier. Sans navigateur (testé avec Node).
 * @returns {Uint8ClampedArray} les pixels (rouge, vert, bleu, opacité)
 */
export function peindreNuages(h, graine, teinte) {
  const L = TUILE, f = relief(L, h), { ton } = f, r = (i, k, g) => hash(i, k, graine + g);
  for (let y = 0; y < h - 46; y++) ton.fill(3, y * L, (y + 1) * L); // le fond, entre deux nuages
  const PASR = 23;
  for (let rang = Math.ceil(h / PASR); rang >= 0; rang--) {
    f.nouveauRang();
    const devant = rang < 2, n = (devant ? 4 : 3) + Math.floor(r(rang, 1, 3) * 2), ligne = h - 9 - rang * PASR;
    for (let c = 0; c < n; c++) {
      const large = (L / n) * ((devant ? 1.2 : 0.95) + r(c, rang, 5) * 0.5), corps = large * ((devant ? 0.44 : 0.36) + r(c, rang, 6) * 0.16), cx = ((c + 0.5 + (r(c, rang, 7) - 0.5) * 0.7) * L) / n + rang * 31;
      f.cumulus({ cx, large, corps, base: ligne - r(c, rang, 8) * 15, m: 5 + Math.floor(r(c, rang, 9) * 3), penche: (r(c, rang, 10) - 0.5) * 0.7, r: (i, k) => r(i + c * (k > 12 ? 40 : 9), rang, k) });
    }
    f.eclairer();
  }
  for (let x = 0; x < L; x++) { // aucun trou : derrière le premier rang, c'est encore du nuage
    let y = h - 1;
    while (y > 0 && ton[y * L + x] < 0) y--;
    for (; y >= 0; y--) if (ton[y * L + x] < 0) ton[y * L + x] = 4;
  }
  return f.pixels(teinte);
}

/** Le même banc, sur une toile. */
export function dessinerNuages(toile, h, graine, teinte) {
  const image = new ImageData(peindreNuages(h, graine, teinte), TUILE, h);
  toile.width = TUILE;
  toile.height = h;
  toile.getContext('2d').putImageData(image, 0, 0);
}
