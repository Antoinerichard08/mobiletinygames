// Les étoiles : la monnaie du Salon. On les gagne en jouant, on les dépense sur l'île.
// Sans dépendance au navigateur (testé avec Node).
import { lire, ecrire } from './stockage.js';
import { annoncer } from './evenements.js';
import { modeDev, ETOILES_DEV } from './config.js';

const CLE = 'etoiles';

function etat() {
  return lire(CLE, { solde: 0, total: 0 });
}

/** Étoiles disponibles. */
export const solde = () => (modeDev() ? ETOILES_DEV : etat().solde);
/** Étoiles gagnées depuis le début (ne baisse jamais). */
export const totalGagne = () => etat().total;

export function ajouterEtoiles(n, raison = '') {
  if (!(n > 0)) return solde();
  const e = etat();
  e.solde += n;
  e.total += n;
  ecrire(CLE, e);
  annoncer('etoiles', { solde: solde(), gain: n, raison });
  return e.solde;
}

/** Dépense si possible ; renvoie true si c'est fait. */
export function depenserEtoiles(n) {
  if (modeDev()) return true; // crédits illimités
  const e = etat();
  if (n > e.solde) return false;
  e.solde -= n;
  ecrire(CLE, e);
  annoncer('etoiles', { solde: e.solde, gain: -n });
  return true;
}

export const ETOILES_PAR_DIFFICULTE = { facile: 2, moyen: 3, difficile: 4 };
/** Un tableau terminé : il a fallu réunir ses pièces, il rapporte davantage. */
export const ETOILES_PUZZLE = { petit: 3, moyen: 5, grand: 8 };

/**
 * Étoiles d'une partie : gagner rapporte toujours plus que perdre. 2 à 4 selon la difficulté, deux de plus par point
 * supplémentaire d'un long match ; un puzzle, selon sa taille ; 1 d'encouragement pour une partie perdue jusqu'au bout.
 */
export function etoilesPartie({ jeu, gagne, difficulte, details }) {
  if (!gagne) return 1;
  if (jeu === 'puzzle') return ETOILES_PUZZLE[details?.taille] || ETOILES_PUZZLE.petit;
  return (ETOILES_PAR_DIFFICULTE[difficulte] || ETOILES_PAR_DIFFICULTE.facile) + 2 * Math.max(0, (details?.longueur || 1) - 1);
}
