// Fin de partie commune à tous les jeux : calcul des étoiles, victoires, missions, écran de résultat.
// Les jeux appellent conclure() dès que la partie est jouée : tout est gagné et enregistré tout de suite, même si l'on
// quitte pendant l'animation ; puis ils montrent l'écran de résultat quand ils veulent (ou finirPartie(), les deux d'un coup).
// La route et les missions s'y branchent avec definirGestionDefi(), definirAuPassage() et
// ajouterAnalyse(), sans que les jeux aient à les connaître.
import { ajouterVictoire } from './stockage.js';
import { ajouterEtoiles, etoilesPartie } from './etoiles.js';
import { annoncer } from './evenements.js';
import { revenir } from './navigation.js';

let gestionDefi = null; // (resultat) => { etoilesGagnees, etoilesNiveau, titre, texte }
let auPassage = null; // (resultat) => null | { defi, etoiles, texte } : la partie, lancée d'ailleurs, valait aussi le jour de la route
const analyses = []; // (resultat, bonusDejaObtenus) => [{ texte, etoiles, genre? }] : récompenses supplémentaires (missions…)

export function definirGestionDefi(f) {
  gestionDefi = f;
}
export function definirAuPassage(f) {
  auPassage = f;
}
export function ajouterAnalyse(f) {
  analyses.push(f);
}

/**
 * Calcule et crédite les récompenses d'une partie (sans rien afficher). Testable sans navigateur.
 * @param {object} r { jeu, gagne, difficulte, defi?, details? }
 * @returns {{ etoiles: number, bonus: {texte: string, etoiles: number}[], niveau?: object }}
 */
export function recompenser(r) {
  let etoiles, niveau = null;
  if (r.defi && gestionDefi) {
    niveau = gestionDefi(r);
    etoiles = niveau.etoilesGagnees;
  } else {
    etoiles = etoilesPartie(r);
  }
  if (r.gagne) ajouterVictoire(r.jeu);
  if (etoiles > 0) ajouterEtoiles(etoiles, r.jeu);
  const bonus = [], route = auPassage?.(r); // (même un ancien jour rejoué ; le jour de la route, lui, vient d'être compté)
  if (route) {
    bonus.push({ texte: route.texte, etoiles: route.etoiles, genre: 'aventure' });
    ajouterEtoiles(route.etoiles, 'aventure');
    etoiles += route.etoiles;
  }
  // pour les missions et l'île, c'est une partie de l'Aventure comme une autre
  const complet = { ...r, etoiles, defi: r.defi || route?.defi };
  for (const a of analyses) {
    for (const b of a(complet, bonus) || []) {
      bonus.push(b);
      if (b.etoiles > 0) ajouterEtoiles(b.etoiles, 'bonus');
    }
  }
  annoncer('partie-terminee', complet);
  return { etoiles: route ? etoiles - route.etoiles : etoiles, bonus, niveau };
}

/**
 * À appeler par un jeu dès que la partie est jouée : crédite les récompenses et renvoie de quoi montrer le résultat.
 * @param {object} r { jeu, gagne, difficulte, defi?, details?, titre?, texte?, bilan?: [{ nom, valeur, record? }], boutons? }
 * @returns {() => Promise<string>} affiche l'écran de résultat ; l'action choisie : 'rejouer', 'carte', 'fermer' (ou 'ile' : on y est déjà parti)
 */
export function conclure(r) {
  const gains = recompenser(r);
  return () => montrerResultat(r, gains);
}
export const finirPartie = (r) => conclure(r)();

async function montrerResultat(r, { etoiles, bonus, niveau }) {
  const { afficherResultat } = await import('./resultat.js');
  const titre = niveau?.titre || r.titre || (r.gagne ? 'Bravo !' : 'Perdu cette fois');
  const texte = niveau?.texte || r.texte || (r.gagne ? 'Vous avez gagné la partie.' : 'On refait une partie ?');
  const boutons = r.boutons || (r.defi
    ? [
        { action: 'carte', texte: 'Continuer la route', principal: true },
        { action: 'rejouer', texte: 'Rejouer ce jour' },
      ]
    : [
        { action: 'rejouer', texte: r.libelleRejouer || (r.gagne ? 'Nouvelle partie' : 'Rejouer'), principal: true },
        { action: 'fermer', texte: 'Fermer' },
        { action: 'ile', texte: 'Mon île' },
      ]);
  const choix = await afficherResultat({
    titre,
    texte,
    etoiles,
    etoilesNiveau: niveau ? niveau.etoilesNiveau : null,
    gagne: r.gagne,
    bonus,
    bilan: r.bilan,
    boutons,
  });
  if (choix === 'ile') revenir('ile');
  return choix;
}
