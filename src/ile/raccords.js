// Les raccords : quelle tuile dessiner pour que chemins, étangs, haies… se joignent sans couture.
// Sans dépendance au navigateur (testé avec Node). Les dessins sont faits par scripts/pixels/raccords.mjs.
//
// « Double grille » : la tuile est décalée d'une demi-case ; elle se choisit d'après les quatre cases qu'elle
// touche (haut gauche 1, haut droite 2, bas gauche 4, bas droite 8). 15 dessins suffisent pour toutes les formes.

/** Masque → numéro de la tuile dans la planche de 4 × 4 (disposition standard à 15 morceaux). */
export const CADRE_MASQUE = [-1, 15, 8, 9, 0, 11, 14, 7, 13, 4, 1, 10, 3, 2, 5, 6];

/** Le masque de la tuile dont le centre est le coin haut gauche de la case (x, y). */
export function masqueCoins(plein, x, y) {
  return (plein(x - 1, y - 1) ? 1 : 0) | (plein(x, y - 1) ? 2 : 0) | (plein(x - 1, y) ? 4 : 0) | (plein(x, y) ? 8 : 0);
}
/** [colonne, rang] dans la planche, ou null s'il n'y a rien à dessiner. */
export function tuileCoins(masque) {
  const f = CADRE_MASQUE[masque & 15];
  return f < 0 ? null : [f % 4, f >> 2];
}

/** Pour les barrières, haies et murets : les voisins reliés (nord 1, sud 2, est 4, ouest 8). */
export function masqueVoisins(pareil, x, y) {
  return (pareil(x, y - 1) ? 1 : 0) | (pareil(x, y + 1) ? 2 : 0) | (pareil(x + 1, y) ? 4 : 0) | (pareil(x - 1, y) ? 8 : 0);
}
export const tuileVoisins = (masque) => [masque & 3, (masque & 15) >> 2];

/**
 * Une bordure le long d'un chemin (barriere-bord.png…) : un morceau par quart de case. La colonne dit la forme (0 : longe
 * le nord ou le sud, 1 : longe l'est ou l'ouest, 2 : tourne autour du coin, 3 : l'angle rentrant), le rang dit le quart
 * (0 : nord-ouest, 1 : nord-est, 2 : sud-ouest, 3 : sud-est).
 * @param ferme les côtés fermés { n, s, e, o }  @param angle (dx, dy) => faut-il un angle rentrant dans ce coin ?
 */
export function quartsBordure(ferme, angle) {
  return [['n', 'o', -1, -1], ['n', 'e', 1, -1], ['s', 'o', -1, 1], ['s', 'e', 1, 1]].flatMap(([v, h, dx, dy], rang) => {
    const forme = ferme[v] ? (ferme[h] ? 2 : 0) : ferme[h] ? 1 : angle(dx, dy) ? 3 : -1;
    return forme < 0 ? [] : [[forme, rang]];
  });
}

/** Toutes les tuiles d'une matière sur un rectangle de cases : [{ x, y (coin de la case), tuile }]. */
export function pavage(plein, { x0, y0, x1, y1 }) {
  const out = [];
  for (let y = y0; y <= y1 + 1; y++) for (let x = x0; x <= x1 + 1; x++) {
    const tuile = tuileCoins(masqueCoins(plein, x, y));
    if (tuile) out.push({ x, y, tuile });
  }
  return out;
}

/** Le plus grand groupe de cases qui se touchent par un côté. `cles` : un ensemble de "x,y". */
export function plusGrandGroupe(cles) {
  const reste = new Set(cles);
  let max = 0;
  while (reste.size) {
    const file = [reste.values().next().value];
    reste.delete(file[0]);
    let n = 0;
    while (file.length) {
      const [x, y] = file.pop().split(',').map(Number);
      n++;
      for (const v of [`${x + 1},${y}`, `${x - 1},${y}`, `${x},${y + 1}`, `${x},${y - 1}`]) if (reste.delete(v)) file.push(v);
    }
    max = Math.max(max, n);
  }
  return max;
}
