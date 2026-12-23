// Ce que les autres jeux font avancer sur l'île, même quand son écran n'est pas ouvert : les demandes de Rose
// (campagne.js) et les chantiers en cours. Sans dépendance au navigateur (testé avec Node).
import { lire, ecrire } from '../core/stockage.js';
import { jourDe } from '../progression/niveaux.js';
import { DECORS, migrer, avancerChantiers, actualiser, trouver } from './regles.js';
import { noterFete } from './fetes.js';
import { gagnerAppat } from './nature.js';
import { avancementService, noterPartieService } from './services.js';
import { avancerRecherche } from './science.js';
import { noterPartie, noterPuzzle, buts, avancees } from './campagne.js';

const CLE = 'ile';
/** Une partie gagnée fait gagner une demi-heure à chaque chantier. */
export const AVANCE_CHANTIER = 30;

/** Les petites lignes de l'écran de fin de partie. */
export function analyseCampagne(r, bonus = [], t = Date.now(), jour = jourDe()) {
  const e = migrer(lire(CLE, null), t);
  actualiser(e, t);
  const avant = buts(e);
  const savoir = noterPartie(e, r, bonus.filter((b) => b.genre === 'mission').length, jour);
  const lignes = avancees(e, avant).slice(0, 2).map((texte) => ({ texte, etoiles: 0, genre: 'campagne' }));
  const n = r.gagne ? avancerChantiers(e, AVANCE_CHANTIER, t) : 0;
  const recherche = r.gagne && avancerRecherche(e, AVANCE_CHANTIER, t);
  if (trouver(e, 'academie')) lignes.push({ texte: `+${savoir} savoir pour vos savants${recherche ? `, et leur recherche avance de ${AVANCE_CHANTIER} minutes` : ''}`, etoiles: 0, genre: 'savoir' });
  gagnerAppat(e); // un appât de plus pour la pêche
  noterPartieService(e, r.jeu);
  if (e.services.liste.some((x) => x.t === 'jouer' && x.jeu === r.jeu && avancementService(e, x).pret)) lignes.push({ texte: 'Un voisin attendait cette partie : passez le voir sur l’île !', etoiles: 0, genre: 'campagne' });
  const cadeau = noterFete(e, new Date(t));
  if (cadeau) lignes.unshift({ texte: `Un cadeau de fête pour votre île : ${DECORS[cadeau].nom} !`, etoiles: 0, genre: 'fete' });
  if (n) lignes.push({ texte: `Sur l’île, ${n > 1 ? 'vos chantiers ont' : 'votre chantier a'} avancé de ${AVANCE_CHANTIER} minutes`, etoiles: 0, genre: 'chantier' });
  ecrire(CLE, e);
  return lignes;
}

/** Un puzzle vient d'être terminé. */
export function noterPuzzleTermine(t = Date.now(), jour = jourDe()) {
  const e = migrer(lire(CLE, null), t);
  noterPuzzle(e, jour);
  ecrire(CLE, e);
}
