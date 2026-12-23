// La boutique aux pièces : des étoiles contre des pièces de puzzle. Trois lots, un de chaque par jour ; les étals
// se remplissent chaque matin. Les étoiles gardent ainsi toujours une utilité, même quand l'île est bien avancée.
// Sans dépendance au navigateur (testé avec Node). L'écran : src/games/puzzle/boutique.js.
import { lire, ecrire } from '../core/stockage.js';
import { solde, depenserEtoiles } from '../core/etoiles.js';
import { ajouterPieces } from '../core/pieces.js';
import { modeDev } from '../core/config.js';
import { jourDe } from './niveaux.js';

const CLE = 'boutique';
/** Les lots, du plus petit au plus grand (le grand est un peu plus avantageux). */
export const LOTS = [
  { id: 'sachet', nom: 'Le sachet', pieces: 3, prix: 9 },
  { id: 'boite', nom: 'La boîte', pieces: 8, prix: 22 },
  { id: 'coffret', nom: 'Le coffret', pieces: 20, prix: 50 },
];

const vendus = (jour) => { const e = lire(CLE, null); return e?.jour === jour ? e.vendus : []; };

/** Les étals du jour : chaque lot, avec `vendu` (déjà pris aujourd'hui) et `manque` (étoiles qu'il faudrait en plus). */
export function etals(jour = jourDe()) {
  const pris = vendus(jour), s = solde();
  return LOTS.map((l) => ({ ...l, vendu: pris.includes(l.id), manque: Math.max(0, l.prix - s) }));
}

/** Achète un lot : le lot, ou null s'il est déjà vendu ou trop cher. */
export function acheterLot(id, jour = jourDe()) {
  const lot = etals(jour).find((l) => l.id === id);
  if (!lot || lot.vendu || !depenserEtoiles(lot.prix)) return null;
  if (modeDev()) return lot; // tout est illimité : on essaie, sans remplir la vraie réserve
  ecrire(CLE, { jour, vendus: [...vendus(jour), id] });
  ajouterPieces(lot.pieces, 'boutique');
  return lot;
}
/** Y a-t-il quelque chose à acheter tout de suite ? */
export const peutAcheter = (jour = jourDe()) => etals(jour).some((l) => !l.vendu && !l.manque);

// L'île envoie à la boutique (l'Atelier du puzzle a sa porte) : le jeu Puzzle l'ouvre en arrivant.
let demandee = false;
export const demanderBoutique = () => { demandee = true; };
export const boutiqueDemandee = () => { const d = demandee; demandee = false; return d; };
