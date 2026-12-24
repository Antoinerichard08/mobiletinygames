// Tourner et décaler les décorations : un banc vu de face, de côté ou de dos ; un panneau qui montre l'autre côté.
// Les vues supplémentaires sont dans assets/ile/vues.png (scripts/pixels/vues.mjs les dessine dans l'ordre ci-dessous).
import { DECORS, cle, alleeEn, passage, auBord, CALES } from './regles.js';

/** Où regarde la décoration à chaque vue, dans le sens des aiguilles d'une montre. La première est celle de sprites.png. */
export const VUES = {
  banc: ['s', 'o', 'n', 'e'],
  velo: ['e', 's', 'o', 'n'],
  auto: ['o', 'n', 'e', 's'],
  transat: ['o', 'n', 'e', 's'],
  charrette: ['e', 's', 'o'],
  barque: ['e', 'n', 'o'],
  // plusieurs modèles : le jeu les alterne d'une case à l'autre, et on choisit le sien
  noel: ['couleurs', 'argent', 'or', 'blanc'],
  bonhomme: ['chapeau', 'bonnet', 'dame', 'famille'],
  cadeaux: ['pile', 'ours', 'hotte', 'bleus'],
  traineau: ['e', 'vo', 'o', 've'],
  // les autres n'ont qu'un côté : on les retourne comme dans un miroir
  ...Object.fromEntries(['panneau', 'champignons', 'citrouilles', 'pots', 'boite', 'nichoir', 'brouette', 'nain', 'balancoire', 'mare', 'coq', 'toboggan', 'niche', 'cabane', 'palmier',
    'longuevue', 'licorne', 'gramophone', 'fanions', 'trophee', 'chevalet', 'lessive', 'statue', 'doree', 'rose', 'chatpierre', 'paon', 'panneaux', 'sable', 'lapin', 'epouvantail', 'renne', 'lutin', 'trainnoel', 'courrier', 'painepices'].map((t) => [t, ['e', 'o']])),
};
export const COLS_VUES = 16;
/** Les cases de vues.png, par décoration ; la vue 0 n'y est pas. */
export const CASES_VUES = {};
let rang = 0;
for (const [type, vues] of Object.entries(VUES)) CASES_VUES[type] = vues.map((_, i) => (i ? [rang % COLS_VUES, Math.floor(rang++ / COLS_VUES)] : null));
export const NB_VUES = rang;

/** Les décorations à plusieurs modèles (« Changer » plutôt que « Tourner »). */
export const MODELES = ['noel', 'bonhomme', 'cadeaux', 'traineau'];
export const peutTourner = (type) => Boolean(VUES[type]);
/** Un chemin, une haie, un nénuphar tiennent à leur case ; l'arche enjambe le chemin ; l'hélice de l'éolienne tourne à sa place. */
export const peutDecaler = (type) => Boolean(DECORS[type]) && !DECORS[type].raccord && !DECORS[type].sur && !['arche', 'pont', 'eolienne'].includes(type);

/** La vue à dessiner : celle qu'on a choisie, sinon la plus naturelle (un banc regarde le chemin, une voiture le suit). */
export function vueDe(ile, x, y) {
  const c = ile.cases[cle(x, y)], vues = VUES[c?.type];
  if (!vues) return 0;
  if (c.sens !== undefined) return c.sens % vues.length;
  if (MODELES.includes(c.type)) return (((x + 2 * y) % vues.length) + vues.length) % vues.length; // jamais deux pareils côte à côte
  const chemin = (a, b) => Boolean(alleeEn(ile, cle(x + a, y + b)));
  let vers = null;
  if (c.type === 'banc' || c.type === 'transat') {
    const dx = auBord(ile, x, y)?.dx || 0;
    if (dx) vers = dx > 0 ? 'o' : 'e';
    else if (!c.sous && c.type === 'banc' && !chemin(0, 1) && chemin(1, 0) !== chemin(-1, 0)) vers = chemin(1, 0) ? 'e' : 'o';
  } else if (c.sous && ['velo', 'auto', 'charrette'].includes(c.type)) {
    const passe = (a, b) => passage(ile, cle(x + a, y + b));
    if ((passe(0, 1) || passe(0, -1)) && !passe(1, 0) && !passe(-1, 0)) vers = 's';
  }
  return vers ? Math.max(0, vues.indexOf(vers)) : 0;
}
/** Un quart de tour (ou l'autre côté). */
export function tourner(ile, k) {
  const c = ile.cases[k];
  if (!peutTourner(c?.type)) return false;
  c.sens = (vueDe(ile, ...k.split(',').map(Number)) + 1) % VUES[c.type].length;
  return true;
}

const TOUR = ['c', 'o', 'n', 'e', 's']; // au milieu, à gauche, derrière, à droite, devant
/** Un peu plus à gauche, derrière, à droite, devant, puis au milieu. */
export function decaler(ile, k) {
  const c = ile.cases[k];
  if (!peutDecaler(c?.type)) return false;
  const d = auBord(ile, ...k.split(',').map(Number)), la = c.cale || (!d ? 'c' : d.dx ? (d.dx > 0 ? 'e' : 'o') : 's');
  c.cale = TOUR[(TOUR.indexOf(la) + 1) % TOUR.length];
  return true;
}
export { CALES };
