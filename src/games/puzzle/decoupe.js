// La découpe des pièces du Puzzle. Sans dépendance au navigateur (testé avec Node).
// Dans un grand tableau, si toutes les languettes ont le même dessin, des pièces finissent par se ressembler. Ici chaque bord
// a la sienne : une famille (ronde, carrée, flèche, cœur…), une taille, une place le long du bord et une inclinaison, choisies
// pour ressembler le moins possible à toutes celles déjà découpées. Une pièce n'a donc qu'une seule place où elle s'emboîte.
import { graineDe } from './moteur.js';

/**
 * Les familles : le contour de la languette, de gauche à droite, en [x, hauteur]. x part de son milieu ; l : demi-largeur de
 * la tête, c : demi-largeur du col, h : hauteur (tout en part de la longueur du bord). Les angles sont arrondis de `r`.
 */
const FAMILLES = {
  ronde: { r: 0.06, trait: (l, c, h) => [[-c, 0], [-c, 0.3 * h], [-l, 0.42 * h], [-l, 0.8 * h], [-0.55 * l, h], [0.55 * l, h], [l, 0.8 * h], [l, 0.42 * h], [c, 0.3 * h], [c, 0]] },
  carree: { r: 0.035, trait: (l, c, h) => [[-c, 0], [-c, 0.38 * h], [-l, 0.38 * h], [-l, h], [l, h], [l, 0.38 * h], [c, 0.38 * h], [c, 0]] },
  fleche: { r: 0.02, trait: (l, c, h) => [[-c, 0], [-c, 0.36 * h], [-1.15 * l, 0.36 * h], [0, h], [1.15 * l, 0.36 * h], [c, 0.36 * h], [c, 0]] },
  losange: { r: 0.03, trait: (l, c, h) => [[-0.7 * c, 0], [-0.7 * c, 0.08 * h], [-1.1 * l, 0.55 * h], [0, h], [1.1 * l, 0.55 * h], [0.7 * c, 0.08 * h], [0.7 * c, 0]] },
  aronde: { r: 0.03, trait: (l, c, h) => [[-c, 0], [-1.15 * l, 0.85 * h], [1.15 * l, 0.85 * h], [c, 0]] },
  coeur: { r: 0.035, trait: (l, c, h) => [[-0.7 * c, 0], [-0.7 * c, 0.12 * h], [-1.15 * l, 0.55 * h], [-l, h], [-0.3 * l, h], [0, 0.66 * h], [0.3 * l, h], [l, h], [1.15 * l, 0.55 * h], [0.7 * c, 0.12 * h], [0.7 * c, 0]] },
  drapeau: { r: 0.04, trait: (l, c, h) => [[-1.1 * l, 0], [-1.1 * l, h], [1.2 * l, h], [1.2 * l, 0.45 * h], [0, 0.45 * h], [0, 0]] },
  double: { r: 0.04, trait: (l, c, h) => [[-1.4 * l, 0], [-1.4 * l, 0.72 * h], [-0.35 * l, 0.72 * h], [-0.35 * l, 0], [0.35 * l, 0], [0.35 * l, 0.72 * h], [1.4 * l, 0.72 * h], [1.4 * l, 0]] },
  vague: { r: 0.08, trait: (l, c, h) => [[-1.6 * l, 0], [-0.9 * l, 0.62 * h], [0.9 * l, 0.62 * h], [1.6 * l, 0]] },
  pointe: { r: 0.025, trait: (l, c, h) => [[-1.1 * l, 0], [0, h], [1.1 * l, 0]] },
};
const PAQUET = [...Object.keys(FAMILLES), 'ronde', 'ronde']; // les familles sortent chacune leur tour, la ronde (la classique) trois fois plus
export const HAUTEUR_MAX = 0.27; // une languette ne dépasse jamais plus que ça de sa pièce
const ESSAIS = 24; // dessins comparés pour chaque languette
const JEU = 0.06; // entre deux languettes qui entrent dans la même pièce

/** Une languette de cette famille, au hasard. `s` : +1 si elle sort vers le bas ou la droite, -1 sinon. */
function languette(alea, s, famille) {
  const entre = (a, b) => a + (b - a) * alea();
  const l = entre(0.095, 0.14), h = entre(0.19, HAUTEUR_MAX);
  const penche = entre(-0.3, 0.3), milieu = entre(0.37, 0.63), miroir = alea() < 0.5;
  let points = FAMILLES[famille].trait(l, l * entre(0.42, 0.62), h);
  if (miroir) points = points.map(([x, k]) => [-x, k]).reverse();
  return { s, famille, r: FAMILLES[famille].r, points: points.map(([x, k]) => [milieu + x + penche * k, k]) };
}

// Comparer deux languettes : on les pose sur la même grille, et on compte ce qui n'est couvert que par l'une des deux.
const COLONNES = 32, RANGS = 10, CARREAU = (HAUTEUR_MAX / RANGS) * (1 / COLONNES);
function empreinte({ points }) {
  const out = new Uint32Array(RANGS);
  for (let j = 0; j < RANGS; j++) {
    const k = ((j + 0.5) * HAUTEUR_MAX) / RANGS, traverse = [];
    for (let i = 0; i < points.length; i++) {
      const [x0, k0] = points[i], [x1, k1] = points[(i + 1) % points.length];
      if ((k0 > k) !== (k1 > k)) traverse.push(x0 + ((x1 - x0) * (k - k0)) / (k1 - k0));
    }
    for (let i = 0; i < COLONNES; i++) if (traverse.filter((x) => x < (i + 0.5) / COLONNES).length % 2) out[j] |= 1 << i;
  }
  return out;
}
const bits = (v) => { let n = v - ((v >>> 1) & 0x55555555); n = (n & 0x33333333) + ((n >>> 2) & 0x33333333); return Math.imul((n + (n >>> 4)) & 0x0f0f0f0f, 0x01010101) >>> 24; };
/** Ce qui distingue deux languettes, en part de la surface d'une pièce (0 : le même dessin). Si l'une sort et l'autre rentre : les deux surfaces. */
export function difference(a, b) {
  const p = (a.empreinte ||= empreinte(a)), q = (b.empreinte ||= empreinte(b));
  let n = 0;
  for (let j = 0; j < RANGS; j++) n += a.s === b.s ? bits(p[j] ^ q[j]) : bits(p[j]) + bits(q[j]);
  return n * CARREAU;
}

/** Des points tout le long d'une languette, là où elle entre dans une pièce (unité : la largeur d'une pièce ; `rapport` : largeur / hauteur). */
function piquets({ s, points }, sens, rapport) {
  const out = [], H = 1 / rapport;
  for (let i = 1; i < points.length; i++) for (let j = 0; j < 4; j++) {
    const f = j / 4, t = points[i - 1][0] * (1 - f) + points[i][0] * f, k = points[i - 1][1] * (1 - f) + points[i][1] * f;
    if (sens === 'h') out.push([t, s > 0 ? k : H - k]); else out.push([s > 0 ? k * H : 1 - k * H, t * H]);
  }
  return out;
}

/**
 * La découpe d'un tableau, toujours la même pour une graine : h[l][c], entre la ligne l et l + 1 ; v[l][c], entre la colonne c et c + 1.
 */
export function formes(colonnes, lignes, graine, rapport = 1) {
  const alea = graineDe(graine), faites = [], dedans = new Map();
  let paquet = [];
  const decouper = (sens, l, c) => {
    const s = alea() < 0.5 ? 1 : -1, piece = sens === 'h' ? `${c},${s > 0 ? l + 1 : l}` : `${s > 0 ? c + 1 : c},${l}`; // celle où elle entre
    const voisines = dedans.get(piece) || [];
    if (!paquet.length) paquet = [...PAQUET];
    const famille = paquet.splice(Math.floor(alea() * paquet.length), 1)[0];
    let mieux = null;
    for (let i = 0; i < ESSAIS; i++) {
      const x = languette(alea, s, famille), pts = piquets(x, sens, rapport);
      const libre = Math.min(JEU, ...voisines.map((v) => Math.min(...v.map(([a, b]) => Math.min(...pts.map(([p, q]) => Math.hypot(a - p, b - q)))))));
      // d'abord ne pas toucher une autre languette, puis ressembler le moins possible (surtout à celles du même côté des pièces)
      const note = (libre - JEU) * 100 + faites.reduce((m, y) => Math.min(m, difference(x, y) * (y.sens === sens ? 1 : 1.4)), 1);
      if (!mieux || note > mieux.note) mieux = { note, x, pts };
    }
    mieux.x.sens = sens;
    faites.push(mieux.x);
    dedans.set(piece, [...voisines, mieux.pts]);
    return mieux.x;
  };
  const h = Array.from({ length: lignes - 1 }, () => []), v = Array.from({ length: lignes }, () => []);
  for (let l = 0; l < lignes; l++) for (let c = 0; c < colonnes; c++) {
    if (l < lignes - 1) h[l][c] = decouper('h', l, c);
    if (c < colonnes - 1) v[l][c] = decouper('v', l, c);
  }
  return { h, v };
}

/**
 * Les quatre bords d'une pièce, dans le sens des aiguilles d'une montre : 0 au bord du cadre, sinon { s, r, points } avec
 * s = 1 si la languette sort de la pièce, -1 si celle de la voisine y entre.
 */
export function bordsPiece(f, colonnes, lignes, c, l) {
  const aller = (x, s) => ({ s: x.s * s, r: x.r, points: x.points, famille: x.famille });
  const retour = (x, s) => ({ ...aller(x, s), points: x.points.map(([t, k]) => [1 - t, k]).reverse() }); // on le longe dans l'autre sens
  return {
    haut: l === 0 ? 0 : aller(f.h[l - 1][c], -1),
    droite: c === colonnes - 1 ? 0 : aller(f.v[l][c], 1),
    bas: l === lignes - 1 ? 0 : retour(f.h[l][c], 1),
    gauche: c === 0 ? 0 : retour(f.v[l][c - 1], -1),
  };
}

/** Dessine le contour d'une pièce ; le chemin commence en haut à gauche, dans le sens des aiguilles. */
export function tracer(ctx, x, y, l, h, b) {
  const cote = (ax, ay, bx, by, bord) => {
    if (bord) {
      const dx = bx - ax, dy = by - ay, { s, r, points } = bord; // (dy, -dx) : vers l'extérieur
      const P = ([t, k]) => [ax + dx * t + dy * k * s, ay + dy * t - dx * k * s];
      points.forEach((p, i) => { // chaque angle est arrondi, sans dépasser la moitié des côtés qui y arrivent
        const avant = points[i - 1] || [0, 0], apres = points[i + 1] || [1, 0];
        const vers = (q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, f = Math.min(r, d / 2) / d; return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; };
        ctx.lineTo(...P(vers(avant)));
        ctx.quadraticCurveTo(...P(p), ...P(vers(apres)));
      });
    }
    ctx.lineTo(bx, by);
  };
  ctx.beginPath();
  ctx.moveTo(x, y);
  cote(x, y, x + l, y, b.haut);
  cote(x + l, y, x + l, y + h, b.droite);
  cote(x + l, y + h, x, y + h, b.bas);
  cote(x, y + h, x, y, b.gauche);
  ctx.closePath();
}
