// Les apparences (« skins ») des cartes du Solitaire.
// Celles qui ont un « dos » sont dessinées par le code (solitaire.css, dessins.js). Celles qui ont une « planche » sont des planches d'images dans assets/cartes/ :
// 13 colonnes (As → Roi) × 5 rangées (♠ ♥ ♦ ♣, puis le dos dans la 1re case de la 5e rangée), cases de 5 × 7,
// sans marge. Le gabarit à suivre est dans design/cartes/ (npm run cartes le régénère).
// Pour ajouter une apparence : déposer la planche (PNG ou WebP) dans assets/cartes/, ajouter une ligne ici,
// puis « npm run nouvelle-version » pour qu'elle marche hors ligne.

export const APPARENCES = [
  { id: 'classique', nom: 'Bleu', planche: null, dos: 'bleu' },
  { id: 'rubis', nom: 'Rubis', planche: null, dos: 'rubis' },
  { id: 'jardin', nom: 'Jardin', planche: null, dos: 'jardin' },
  { id: 'creme', nom: 'Crème', planche: 'assets/cartes/creme.png' },
];

export const COLONNES = 13;
export const RANGEES = 5;

/** La case d'une carte dans la planche : { colonne, rangee } (le dos : 1re case de la 5e rangée). */
export const caseDe = (carte) => (carte.up ? { colonne: carte.r - 1, rangee: carte.s } : { colonne: 0, rangee: 4 });

/** La position CSS (background-position) d'une case, pour une planche affichée à 1300 % × 500 %. */
export function positionCss(carte) {
  const { colonne, rangee } = caseDe(carte);
  return `${(colonne / (COLONNES - 1)) * 100}% ${(rangee / (RANGEES - 1)) * 100}%`;
}

export const apparence = (id) => APPARENCES.find((a) => a.id === id) || APPARENCES[0];

/** Couleurs du tapis (les variables sont dans solitaire.css, attribut data-tapis). */
export const TAPIS = [
  { id: 'vert', nom: 'Vert' },
  { id: 'bleu', nom: 'Bleu' },
  { id: 'prune', nom: 'Prune' },
  { id: 'terre', nom: 'Terre' },
];
