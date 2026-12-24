// Fabrication des donnes selon le niveau. Sans dépendance au navigateur.
import { NIVEAUX, nouvellePartie } from './moteur.js';
import { estGagnable } from './solveur.js';
import { conseiller } from './conseil.js';

/** Le travail demandé à l'arrière-plan : un indice ({ jeu, historique }) ou une donne ({ niveau, route }). */
export const calculer = (d) => (d.jeu ? conseiller(d.jeu, d.historique) : { etat: preparerDonne(d.niveau, d.route ? { gagnable: true, limite: 3000 } : {}) });

/**
 * Renvoie un état de départ. Pour les niveaux « gagnables », on mélange jusqu'à ce que le solveur
 * trouve une solution (au plus `essais` fois ; au-delà, on garde la dernière donne).
 * `gagnable` : l'exiger même en Difficile (les jours de l'Aventure : il faut pouvoir les gagner).
 */
export function preparerDonne(niveau = 'facile', { alea = Math.random, essais = 60, limite = 1500, gagnable = false } = {}) {
  const reglage = NIVEAUX[niveau] || NIVEAUX.facile;
  let etat = nouvellePartie(alea, { tirage: reglage.tirage });
  if (!reglage.gagnable && !gagnable) return etat;
  for (let i = 0; i < essais; i++) {
    if (estGagnable(etat, { tirage: reglage.tirage, limite }) === true) return etat;
    etat = nouvellePartie(alea, { tirage: reglage.tirage });
  }
  return etat;
}
