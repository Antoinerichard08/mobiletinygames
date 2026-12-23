// Les nuages de la route : ils cachent la suite. On voit les deux prochains jours, jamais le paysage d'après ; il se
// découvre en y arrivant, quand les nuages se lèvent. Unités : les pixels d'art de paysage.js.
import { PAR_THEME } from './niveaux.js';
import { hash, mod, trame } from './matiere.js';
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

/** Sept tons, du plus clair au plus sombre, entre les quatre couleurs d'une teinte. */
function tons(teinte) {
  const rvb = teinte.map((c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16)));
  return [0, 1, 2, 3, 4, 5, 6].map((k) => { const u = k / 2, a = Math.min(2, Math.floor(u)), f = u - a; return rvb[a].map((v, j) => Math.round(v + (rvb[a + 1][j] - v) * f)); });
}

/**
 * Un banc de nuages en pixels d'art, TUILE × h, qui se raccorde à lui-même : des rangs de cumulus, les plus bas devant.
 * Chacun a de gros lobes, puis de petits bourgeons sur son dessus ; la lumière vient d'en haut à gauche, et le rang de
 * devant fait un peu d'ombre sur celui de derrière. Son bord du bas est irrégulier. Sans navigateur (testé avec Node).
 * @returns {Uint8ClampedArray} les pixels (rouge, vert, bleu, opacité)
 */
export function peindreNuages(h, graine, teinte) {
  const L = TUILE, ton = new Int8Array(L * h).fill(-1), z = new Float32Array(L * h), flou = new Float32Array(L * h), haut = new Float32Array(L * h);
  const r = (i, k, g) => hash(i, k, graine + g);
  let y0 = h, y1 = 0; // les lignes touchées par le rang en cours
  const lobe = (cx, cy, rayon, sommet, corps) => { // une demi-sphère, un peu plus large que haute
    const l = rayon * 1.12;
    y0 = Math.max(0, Math.min(y0, Math.ceil(cy - rayon))); y1 = Math.min(h - 1, Math.max(y1, Math.floor(cy + rayon)));
    for (let y = Math.max(0, Math.ceil(cy - rayon)); y <= Math.min(h - 1, cy + rayon); y++) for (let x = Math.ceil(cx - l); x <= cx + l; x++) {
      const d = 1 - ((x - cx) / l) ** 2 - ((y - cy) / rayon) ** 2;
      if (d <= 0) continue;
      const i = y * L + mod(x, L), v = Math.sqrt(d) * rayon;
      if (v > z[i]) { z[i] = v; haut[i] = (y - sommet) / corps; } // haut : 0 au sommet du nuage, 1 à sa base
    }
  };
  for (let y = 0; y < h - 46; y++) ton.fill(3, y * L, (y + 1) * L); // le fond, entre deux nuages
  const PASR = 23;
  for (let rang = Math.ceil(h / PASR); rang >= 0; rang--) {
    z.fill(0);
    y0 = h; y1 = 0;
    const devant = rang < 2, n = (devant ? 4 : 3) + Math.floor(r(rang, 1, 3) * 2), ligne = h - 9 - rang * PASR;
    for (let c = 0; c < n; c++) {
      const large = (L / n) * ((devant ? 1.2 : 0.95) + r(c, rang, 5) * 0.5), corps = large * ((devant ? 0.44 : 0.36) + r(c, rang, 6) * 0.16), cx = ((c + 0.5 + (r(c, rang, 7) - 0.5) * 0.7) * L) / n + rang * 31;
      const base = ligne - r(c, rang, 8) * 15, m = 5 + Math.floor(r(c, rang, 9) * 3), penche = (r(c, rang, 10) - 0.5) * 0.7, sommet = base - corps * 1.15;
      for (let j = 0; j < m; j++) {
        const t = ((j + 0.5) / m) * 2 - 1, bosse = 1 - (t - penche) ** 2 * 0.72, a = r(j + c * 9, rang, 11), rayon = Math.max(5, corps * 0.52 * bosse * (0.72 + a * 0.55));
        const x = cx + t * large * 0.5, y = base - rayon * 0.75 - corps * 0.3 * Math.max(0, bosse) * r(j + c * 9, rang, 12);
        lobe(x, y, rayon, sommet, corps * 1.2);
        for (let k = 0; k < 5; k++) { // les bourgeons
          const angle = Math.PI * (0.02 + 0.96 * r(k + j * 5 + c * 40, rang, 13)), petit = rayon * (0.26 + 0.34 * r(k + j * 5 + c * 40, rang, 14));
          lobe(x + Math.cos(angle) * rayon * 0.95, y - Math.sin(angle) * rayon * 0.8, Math.max(2.6, petit), sommet, corps * 1.2);
        }
      }
    }
    // la lumière suit une surface adoucie : les creux entre deux lobes restent, sans trait
    for (let y = y0; y <= y1; y++) for (let x = 0; x < L; x++) {
      if (!z[y * L + x]) continue;
      const a = Math.max(0, y - 1) * L, b = y * L, c = Math.min(h - 1, y + 1) * L, g = (x + L - 1) % L, d = (x + 1) % L;
      flou[b + x] = (z[a + g] + z[a + x] + z[a + d] + z[b + g] + z[b + x] + z[b + d] + z[c + g] + z[c + x] + z[c + d]) / 9;
    }
    for (let y = Math.max(0, y0 - 7); y <= y1; y++) for (let x = 0; x < L; x++) { // l'ombre portée sur le rang de derrière
      const i = y * L + x;
      if (z[i] || ton[i] < 0) continue;
      let pres = 0;
      for (let d = 1; d <= 7 && !pres; d++) if (y + d < h && z[(y + d) * L + ((x + (d >> 1)) % L)]) pres = d;
      if (pres && (8 - pres) / 8 > trame(x, y) * 0.9) ton[i] = Math.min(6, ton[i] + 1);
    }
    for (let y = y0; y <= y1; y++) for (let x = 0; x < L; x++) {
      const i = y * L + x;
      if (!z[i]) continue;
      const v = (xx, yy) => { const k = Math.max(0, Math.min(h - 1, yy)) * L + ((xx + L) % L); return z[k] ? flou[k] : 0; };
      const pente = (v(x, y + 2) - v(x, y - 2)) * 0.8 + (v(x + 2, y) - v(x - 2, y)) * 0.42;
      const lumiere = 0.77 + Math.max(-0.5, Math.min(0.42, pente * 0.1)) - Math.max(0, haut[i]) * 0.36 + (trame(x, y) - 0.5) * 0.045;
      ton[i] = Math.max(0, Math.min(6, Math.floor((1 - lumiere) * 7.4)));
    }
  }
  for (let x = 0; x < L; x++) { // aucun trou : derrière le premier rang, c'est encore du nuage
    let y = h - 1;
    while (y > 0 && ton[y * L + x] < 0) y--;
    for (; y >= 0; y--) if (ton[y * L + x] < 0) ton[y * L + x] = 4;
  }
  const px = new Uint8ClampedArray(L * h * 4), couleurs = tons(teinte);
  for (let i = 0; i < L * h; i++) if (ton[i] >= 0) { const [a, b, c] = couleurs[ton[i]]; px.set([a, b, c, 255], i * 4); }
  return px;
}

/** Le même banc, sur une toile. */
export function dessinerNuages(toile, h, graine, teinte) {
  const image = new ImageData(peindreNuages(h, graine, teinte), TUILE, h);
  toile.width = TUILE;
  toile.height = h;
  toile.getContext('2d').putImageData(image, 0, 0);
}
