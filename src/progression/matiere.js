// La matière des paysages de la route : hasard, bruit, trames, semis de touffes et de fleurs, eau, chemins.
// Partagée par paysage.js (le moteur et les dix premiers décors) et decors-suite.js (les suivants).

export function hash(x, y, g = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(g + 11, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export const doux = (t) => t * t * (3 - 2 * t);
/** Bruit lisse entre 0 et 1. */
export function bruit(x, y, g = 0) {
  const x0 = Math.floor(x), y0 = Math.floor(y), u = doux(x - x0), v = doux(y - y0);
  const a = hash(x0, y0, g), b = hash(x0 + 1, y0, g), c = hash(x0, y0 + 1, g), d = hash(x0 + 1, y0 + 1, g);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const trame = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
export const mod = (n, m) => ((n % m) + m) % m;

/** Une touffe, une feuille… : `motif` (lignes, « # » ou lettre) posé au hasard dans une grille. */
export function semis(x, a, pas, chance, g, motifs) {
  const cx = Math.floor(x / pas), cy = Math.floor(a / pas), k = hash(cx, cy, g);
  if (k > chance) return null;
  const m = motifs[Math.floor((k / chance) * motifs.length)], L = m.l[0].length, H = m.l.length;
  const i = mod(x, pas) - Math.floor(hash(cx, cy, g + 1) * (pas - L)), j = mod(a, pas) - Math.floor(hash(cx, cy, g + 2) * (pas - H));
  if (i < 0 || j < 0 || i >= L || j >= H) return null;
  const ch = m.l[H - 1 - j][i];
  return ch === '.' ? null : m[ch];
}
export const TOUFFE = (o, cl) => ({ l: ['#..o', '#o.#', '.##.'], '#': o, o: cl });
export const FLEUR = (p, coeur, tige) => ({ l: ['.p.', 'pcp', '.p.', '.t.'], p, c: coeur, t: tige });
export const GALET = (o, cl) => ({ l: ['.cc.', 'occc', 'oooc'], o, c: cl });

export const eau = (x, a, clair = '#5b9ff2', fonce = '#4f92e8') => {
  const k = hash(Math.floor(x / 13), Math.floor(a / 6), 31);
  if (k > 0.72 && mod(a, 6) === 2) { const d = mod(x, 13) - 3 - Math.floor(k * 20) % 4; if (d >= 0 && d < 5) return '#9cc8ff'; }
  return bruit(x / 22, a / 14, 32) > 0.55 ? clair : fonce;
};

// ---------- Chemins ----------

/** Un sentier aux bords irréguliers : [bord, foncé, clair]. */
export const sentier = ([bord, fonce, clair], ampleur = 3) => (x, a, d, m) => {
  const b = 6 + (bruit(x / 5, a / 5, 130) - 0.5) * ampleur;
  return m > b ? null : m > b - 1.4 ? bord : bruit(x / 6, a / 5, 131) > 0.62 ? fonce : clair;
};
/** Des planches : [bord, rainure, reflet, bois]. */
export const planches = ([bord, rainure, reflet, bois]) => (x, a, d, m) => (m > 6.5 ? null : m > 5.5 ? bord : mod(a, 5) === 0 ? rainure : mod(a, 5) === 4 ? reflet : bois);
/** Des dalles en quinconce : [bord, joint, sombre, claire]. */
export const dalles = ([bord, joint, sombre, claire]) => (x, a, d, m) => {
  if (m > 6.5) return null;
  if (m > 5.6) return bord;
  const r = Math.floor(a / 5), i = Math.round(d) + 40 + (r % 2 ? 3 : 0);
  return mod(a, 5) === 0 || mod(i, 6) === 0 ? joint : hash(Math.floor(i / 6), r, 134) > 0.5 ? sombre : claire;
};

// ---------- Objets ----------

export const R = (nom, eauDessous = false) => ({ image: 'route', nom, t: 32, eau: eauDessous });
export const P = (casep, eauDessous = false) => ({ image: 'sprites', casep, t: 16, eau: eauDessous });
