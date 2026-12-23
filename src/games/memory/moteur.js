// Memory : les règles, sans affichage (testé avec Node).
// État : { motifs: [n° du dessin de chaque carte], trouvees: [bool], ouvertes: [une ou deux cartes], vues: [bool], essais, chances }.
import { melanger } from '../../core/outils.js';

/** Colonnes et rangées, téléphone debout puis couché. */
export const NIVEAUX = {
  facile: { nom: 'Facile', cartes: 16, debout: [4, 4], couche: [4, 4] },
  moyen: { nom: 'Moyen', cartes: 24, debout: [4, 6], couche: [6, 4] },
  difficile: { nom: 'Difficile', cartes: 36, debout: [6, 6], couche: [9, 4] },
};
export const COUPS_OEIL = 2;

export function distribuer(niveau, nbMotifs, alea = Math.random) {
  const n = NIVEAUX[niveau].cartes;
  const choisis = melanger(Array.from({ length: nbMotifs }, (_, i) => i), alea).slice(0, n / 2);
  const motifs = melanger([...choisis, ...choisis], alea);
  return { motifs, trouvees: motifs.map(() => false), vues: motifs.map(() => false), ouvertes: [], essais: 0 };
}

export const estFini = (e) => e.trouvees.every(Boolean);
export const pairesTrouvees = (e) => e.trouvees.filter(Boolean).length / 2;
/** Deux cartes différentes sont encore ouvertes : il faut les refermer. */
export const aRefermer = (e) => e.ouvertes.length === 2;

/**
 * Retourne la carte i.
 * @returns {'non' | 'une' | 'paire' | 'rate'} 'non' : déjà ouverte ou trouvée, ou deux cartes attendent d'être refermées
 */
export function retourner(e, i) {
  if (aRefermer(e) || e.ouvertes.includes(i) || e.trouvees[i] || e.motifs[i] === undefined) return 'non';
  e.ouvertes.push(i);
  if (e.ouvertes.length === 1) return 'une';
  const [a, b] = e.ouvertes;
  e.essais++;
  e.vues[a] = e.vues[b] = true;
  if (e.motifs[a] !== e.motifs[b]) return 'rate';
  e.trouvees[a] = e.trouvees[b] = true;
  e.ouvertes = [];
  return 'paire';
}

/** Referme les deux cartes ouvertes ; les renvoie. */
export function refermer(e) {
  if (!aRefermer(e)) return [];
  const fermees = e.ouvertes;
  e.ouvertes = [];
  return fermees;
}

/** Une partie enregistrée est-elle lisible ? */
export const estValide = (e, nbMotifs) => Boolean(e) && Object.hasOwn(NIVEAUX, e.niveau) && ['motifs', 'trouvees', 'vues', 'ouvertes'].every((k) => Array.isArray(e[k]))
  && e.motifs.length === NIVEAUX[e.niveau].cartes && e.trouvees.length === e.motifs.length && e.motifs.every((m) => Number.isInteger(m) && m >= 0 && m < nbMotifs);
