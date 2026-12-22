// Temps de jeu (compté seulement quand l'appli est à l'écran) et records personnels.
// Le temps n'est jamais affiché pendant la partie, pour ne pas presser : on le découvre à la fin.
import { lire, ecrire } from './stockage.js';

export function creerChrono(horloge = () => Date.now()) {
  let total = 0, depuis = null;
  const arreter = () => {
    if (depuis !== null) total += Math.max(0, horloge() - depuis);
    depuis = null;
  };
  const visibilite = () => {
    if (document.visibilityState === 'visible') depuis ??= horloge();
    else arreter();
  };
  return {
    /** Démarre (ou reprend) à partir d'une durée déjà jouée, en ms. */
    demarrer(ms = 0) {
      arreter();
      total = ms;
      depuis = horloge();
      if (typeof document !== 'undefined') document.addEventListener('visibilitychange', visibilite);
    },
    valeur: () => total + (depuis === null ? 0 : Math.max(0, horloge() - depuis)),
    /** Arrête et renvoie la durée totale. */
    fin() {
      arreter();
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', visibilite);
      return total;
    },
  };
}

/** 754000 → « 12 min 34 » ; 42000 → « 42 s » ; 3720000 → « 1 h 02 ». */
export function dureeTexte(ms) {
  const s = Math.max(1, Math.round(ms / 1000)), min = Math.floor(s / 60), h = Math.floor(min / 60);
  const deux = (n) => String(n).padStart(2, '0');
  if (h) return `${h} h ${deux(min % 60)}`;
  return min ? `${min} min ${deux(s % 60)}` : `${s} s`;
}

/**
 * Enregistre un résultat où le plus petit est le meilleur.
 * @returns {{ meilleur: number, nouveau: boolean }} `nouveau` : un record précédent vient d'être battu
 */
export function noterRecord(cle, valeur) {
  const tous = lire('records', {}), ancien = tous[cle];
  if (ancien === undefined || valeur < ancien) {
    tous[cle] = valeur;
    ecrire('records', tous);
  }
  return { meilleur: tous[cle], nouveau: ancien !== undefined && valeur < ancien };
}
