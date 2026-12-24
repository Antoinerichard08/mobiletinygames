// L'indice du Solitaire : le prochain coup d'un chemin qui mène vraiment à la victoire (trouvé par le solveur).
// Quand la partie est bloquée, il dit de combien de coups revenir en arrière. Sans dépendance au navigateur.
import { fondationPour, indice, piocher, estPermis, cloner } from './moteur.js';
import { chemin } from './solveur.js';

const LIMITE = 9000, LIMITE_RETOUR = 2000; // positions examinées

/** L'étape { s, r, j } du chemin, dans la position actuelle : { o, dest }, ou { pioche } s'il faut d'abord retourner des cartes ; null si elle ne se joue plus. */
export function versCoup(etat, { s, r, j }) {
  const la = (c) => c.s === s && c.r === r;
  let o = null;
  const dessus = etat.waste.at(-1);
  if (dessus && la(dessus)) o = { loc: 'waste', i: 0, k: 0 };
  else if (etat.stock.some(la) || etat.waste.some(la)) return { pioche: true };
  else etat.tab.forEach((col, i) => { const k = col.findIndex((c) => c.up && la(c)); if (k >= 0) o = { loc: 'tab', i, k }; });
  if (!o) return null;
  const dest = j < 0 ? { loc: 'found', i: fondationPour(etat, { s, r, up: true }) } : { loc: 'tab', i: j };
  return dest.i >= 0 && estPermis(etat, o, dest) ? { o, dest } : null;
}

/** L'étape est-elle déjà jouée ? */
export const estFaite = (etat, { s, r, j }) => (j < 0 ? etat.found.some((p) => p[0]?.s === s && p.length >= r) : etat.tab[j].some((c) => c.up && c.s === s && c.r === r));

/** Une carte peut-elle encore aller quelque part, en retournant toute la pioche s'il le faut ? */
export function resteUnCoup(etat) {
  const e = cloner(etat);
  for (let n = 2 * (e.stock.length + e.waste.length) + 3; n > 0; n--) {
    const c = indice(e);
    if (!c) return false;
    if (!c.pioche) return true;
    piocher(e);
  }
  return false;
}

/**
 * @param {object} etat
 * @param {object[]} historique  les positions précédentes, de la plus ancienne à la plus récente
 * @returns {{ chemin: object[] } | { retour: number } | { aucun: boolean }}
 *   chemin : jusqu'à la victoire ; retour : le nombre de coups à annuler pour pouvoir encore gagner ;
 *   sinon rien de sûr (aucun : plus une seule carte ne peut bouger)
 */
export function conseiller(etat, historique = []) {
  const tirage = etat.tirage || 1;
  const direct = chemin(etat, { tirage, limite: LIMITE });
  if (direct?.length) return { chemin: direct };
  // on saute les positions où l'on n'a fait que piocher : elles se valent
  let vue = null;
  for (let n = 1; n <= historique.length; n++) {
    const e = historique[historique.length - n], cartes = e.found.reduce((t, p) => t + p.length, 0) + e.tab.map((c) => c.length).join();
    if (cartes === vue) continue;
    vue = cartes;
    if (chemin(e, { tirage, limite: LIMITE_RETOUR })?.length) return { retour: n };
  }
  return { aucun: !resteUnCoup(etat) };
}
