// Le plan de l'archipel : où se trouve chaque île dans le monde (en cases), et ce qu'il y a sous le doigt.
// Les îles gardent leurs propres coordonnées (regles.js) ; ici on les place les unes par rapport aux autres.
// Sans dépendance au navigateur (testé avec Node).
import { cle, estTerre, estCote } from './regles.js';

/** Centre de chaque île dans le monde : un petit archipel, avec de la mer entre les îles. */
export const EMPLACEMENTS = [[0, 0], [19, -2], [3, 15], [22, 13], [3, -14]];
/** Les îles sont rangées en deux colonnes et trois rangées. */
const COLONNE = [0, 1, 0, 1, 0], RANGEE = [1, 1, 2, 2, 0];
/** La place prévue pour chacune, de part et d'autre de son centre de départ (en cases). Au-delà, les voisines s'écartent. */
export const PLACE = { x: 5, y: 4 };
/** Le rocher du Grand Phare, à l'ouest de la première île : on n'y construit pas, il suit la campagne. (coin haut gauche, en cases ; disposer() le recule) */
export const ROCHER = { x: -11, y: 0, l: 4, h: 2 };
/** Couloirs de mer où naviguent les bateaux, entre les colonnes et entre les rangées (disposer() les déplace). */
export const COULOIRS = [
  { de: [-14, 7.2], vers: [38, 7.2] },
  { de: [11.2, -12], vers: [11.2, 28] },
];

const pousse = new WeakMap(); // île → de combien ses voisines l'ont écartée
const milieu = (ile) => ile.centre || { x: (ile.ext.x0 + ile.ext.x1) / 2, y: (ile.ext.y0 + ile.ext.y1) / 2 };

/**
 * Fait de la place : une île peut grandir sans fin, celles d'à côté (et le phare, et la route des bateaux) reculent d'autant.
 * La première île ne bouge jamais. À rappeler quand une île change de taille.
 */
export function disposer(e) {
  const trop = e.iles.map((ile) => { // ce qui dépasse de la place prévue, de chaque côté
    const c = milieu(ile), { x0, y0, x1, y1 } = ile.ext;
    return { g: Math.max(0, Math.ceil(c.x - PLACE.x) - x0), d: Math.max(0, x1 - Math.floor(c.x + PLACE.x)), h: Math.max(0, Math.ceil(c.y - PLACE.y) - y0), b: Math.max(0, y1 - Math.floor(c.y + PLACE.y)) };
  });
  const plus = (cote, ou, rang) => Math.max(0, ...trop.filter((_, n) => ou[n] === rang).map((t) => t[cote]));
  const estA = plus('d', COLONNE, 0), est = estA + plus('g', COLONNE, 1), estB = est + plus('d', COLONNE, 1);
  const sudA = plus('b', RANGEE, 1), sud = sudA + plus('h', RANGEE, 2), sudB = sud + plus('b', RANGEE, 2);
  const nord = plus('h', RANGEE, 1) + plus('b', RANGEE, 0);
  e.iles.forEach((ile, n) => pousse.set(ile, { x: COLONNE[n] ? est : 0, y: [-nord, 0, sud][RANGEE[n]] }));
  ROCHER.x = -11 - trop[0].g;
  Object.assign(COULOIRS[0], { de: [-14 - trop[0].g, 7.2 + sudA], vers: [38 + estB, 7.2 + sudA] });
  Object.assign(COULOIRS[1], { de: [11.2 + estA, -12 - nord], vers: [11.2 + estA, 28 + sudB] });
}

/**
 * Décalage à ajouter aux coordonnées d'une île pour obtenir celles du monde. Il dépend du centre de départ de
 * l'île (qui ne bouge jamais) : quand on achète une case, le reste de l'île reste à sa place. disposer() y ajoute ce
 * qu'il faut pour laisser grandir les voisines.
 */
export function origine(ile, n) {
  const [cx, cy] = EMPLACEMENTS[n], c = milieu(ile), p = pousse.get(ile);
  return { ox: Math.round(cx - c.x - 0.5) + (p?.x || 0), oy: Math.round(cy - c.y - 0.5) + (p?.y || 0) };
}

/** Rectangle d'une île dans le monde, côte comprise : { x0, y0, x1, y1 } (x1, y1 exclus). */
export function rectIle(ile, n) {
  const { ox, oy } = origine(ile, n);
  return { x0: ox + ile.ext.x0 - 1, y0: oy + ile.ext.y0 - 1, x1: ox + ile.ext.x1 + 2, y1: oy + ile.ext.y1 + 2 };
}

/** Le rectangle de tout l'archipel, avec une marge de mer. */
export function rectMonde(e, marge = 3) {
  disposer(e);
  const r = [...e.iles.map((ile, n) => rectIle(ile, n)), { x0: ROCHER.x - 1, y0: ROCHER.y - 3, x1: ROCHER.x + ROCHER.l + 1, y1: ROCHER.y + ROCHER.h + 1 }];
  return {
    x0: Math.min(...r.map((a) => a.x0)) - marge, y0: Math.min(...r.map((a) => a.y0)) - marge,
    x1: Math.max(...r.map((a) => a.x1)) + marge, y1: Math.max(...r.map((a) => a.y1)) + marge,
  };
}

/**
 * La case sous un point du monde : { n, x, y, cle, terre, cote } ou null (pleine mer).
 * Seules les îles ouvertes répondent (les autres sont dans les nuages).
 */
export function caseSous(e, ouvertes, wx, wy) {
  disposer(e);
  for (let n = 0; n < ouvertes; n++) {
    const ile = e.iles[n], { ox, oy } = origine(ile, n);
    const x = Math.floor(wx - ox), y = Math.floor(wy - oy);
    if (x < ile.ext.x0 - 1 || x > ile.ext.x1 + 1 || y < ile.ext.y0 - 1 || y > ile.ext.y1 + 1) continue;
    return { n, x, y, cle: cle(x, y), terre: estTerre(ile, x, y), cote: estCote(ile, x, y) };
  }
  return null;
}

/** Touche-t-on le rocher du phare (ou le phare lui-même, qui monte haut) ? */
export const surRocher = (wx, wy) => wx >= ROCHER.x && wx < ROCHER.x + ROCHER.l && wy >= ROCHER.y - 2.4 && wy < ROCHER.y + ROCHER.h;

/** L'île la plus proche d'un point du monde (pour savoir laquelle on regarde). */
export function ileProche(e, ouvertes, wx, wy) {
  disposer(e);
  let mieux = 0, d = Infinity;
  for (let n = 0; n < ouvertes; n++) {
    const r = rectIle(e.iles[n], n);
    const dx = Math.max(r.x0 - wx, 0, wx - r.x1), dy = Math.max(r.y0 - wy, 0, wy - r.y1);
    const dist = Math.hypot(dx, dy) + Math.hypot((r.x0 + r.x1) / 2 - wx, (r.y0 + r.y1) / 2 - wy) * 0.01;
    if (dist < d) { d = dist; mieux = n; }
  }
  return mieux;
}

/** Centre d'une case d'une île, dans le monde. */
export function centreCase(ile, n, x, y) {
  const { ox, oy } = origine(ile, n);
  return { x: ox + x + 0.5, y: oy + y + 0.5 };
}
