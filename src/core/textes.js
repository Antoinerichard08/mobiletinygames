// La taille des textes, choisie dans les options : toute l'appli est écrite en « rem », il suffit d'agrandir la base.
import { lire, ecrire } from './stockage.js';

export const TAILLES = {
  normal: { nom: 'Normal', part: 100 },
  grand: { nom: 'Grand', part: 112.5 },
  tresgrand: { nom: 'Très grand', part: 125 },
};

export const tailleTextes = () => { const t = lire('textes', 'normal'); return Object.hasOwn(TAILLES, t) ? t : 'normal'; };

/** Au démarrage, puis à chaque changement. */
export function appliquerTextes(taille = tailleTextes()) {
  const html = document.documentElement;
  html.dataset.textes = taille;
  html.style.fontSize = taille === 'normal' ? '' : `${TAILLES[taille].part}%`;
}

export function reglerTextes(taille) {
  ecrire('textes', taille);
  appliquerTextes();
}

/** La rubrique du menu : trois « Aa », de plus en plus grands. */
export const rubriqueTextes = (apres = () => {}) => ({
  type: 'choix', titre: 'Taille des textes', valeur: tailleTextes(),
  options: Object.entries(TAILLES).map(([id, t]) => ({ id, nom: t.nom, apercu: `<span class="mn-aa" style="font-size:${Math.round(20 * (t.part / 100) ** 2)}px" aria-hidden="true">Aa</span>` })),
  surChoix: (id) => { reglerTextes(id); apres(); },
});
