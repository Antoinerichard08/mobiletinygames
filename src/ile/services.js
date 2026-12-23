// Les petits services du jour : chaque matin, deux habitants demandent quelque chose de simple. Rien ne se perd si l'on ne vient pas :
// demain, d'autres voisins auront d'autres idées. Sans dépendance au navigateur (testé avec Node) ; l'écran est dans journee.js.
// État : e.services = { jour, liste: [{ t, qui, …, base, fait }], faits (en tout), parties: { jeu: finies } }.
import { aleaGraine } from '../core/outils.js';
import { BATIMENTS, DECORS, RESSOURCES, cle, coord, estDebloque, ilesOuvertes, niveauIle, peutPoser, quantite, trouver, voisinsDe } from './regles.js';
import { ESPECES, graines, graineDuJour, jourCle, papillonsRestants } from './nature.js';
import { JEUX_CAMPAGNE } from './campagne.js';

/** Les voisins. v : son dessin parmi les habitants (S.habitant). */
export const VOISINS = [
  { nom: 'Marcel', metier: 'le promeneur', v: 0 }, { nom: 'Léon', metier: 'le bûcheron', v: 1 }, { nom: 'Jeanne', metier: 'la fermière', v: 2 },
  { nom: 'Gaston', metier: 'le maçon', v: 3 }, { nom: 'Suzanne', metier: 'la fleuriste', v: 4 },
];
export const SERVICES_PAR_JOUR = 2;
/** Tous les cinq services : un petit paquet de pièces de puzzle. */
export const TOUS_LES = 5, PAQUET = 3;
const ETOILES = { donner: 3, decor: 5, pecher: 3, cueillir: 3, papillon: 2, jouer: 4 };

const DONS = {
  bois: [[1, 'Ma cabane prend l’eau. Auriez-vous $n de bois pour le toit ?'], [0, 'Il me faudrait $n de bois pour réparer mon banc.']],
  pierre: [[3, 'Je termine un petit mur. Il me manque $n de pierre !'], [0, 'Avec $n de pierre, je referais bien mon allée.']],
  ble: [[2, 'Je fais du pain ce matin. Vous auriez $n de blé ?'], [4, 'Un gâteau pour l’anniversaire de Léon : il me faut $n de blé.']],
};
/** Les décorations qu'on peut demander, avec leur petit mot devant. */
const ENVIES = {
  fleurs: 'un massif de fleurs', arbre: 'un bel arbre', buisson: 'un buisson', puits: 'un puits', banc: 'un banc', tulipes: 'des tulipes', lampadaire: 'un lampadaire', rosiers: 'des rosiers', ruche: 'une ruche',
  pots: 'des pots fleuris', boite: 'une boîte aux lettres', nichoir: 'un nichoir', parasol: 'une table et son parasol', moulinet: 'un moulin à vent', brouette: 'une brouette fleurie', vasque: 'un bain d’oiseaux',
  nain: 'un nain de jardin', balancoire: 'une balançoire', tournesols: 'des tournesols', lavande: 'un carré de lavande', transat: 'un transat', velo: 'un vélo fleuri',
};
/** Près de quoi : les bâtiments, avec leur article. */
const PRES = {
  maison: 'd’une maison', hameau: 'd’une cabane', ferme: 'd’une ferme', champ: 'd’un champ de blé', village: 'd’un village', moulin: 'd’un moulin', marche: 'd’un marché', chapelle: 'd’une chapelle', chateau: 'd’un château',
  bibliotheque: 'de la bibliothèque', salon: 'du salon de thé', pavillon: 'du pavillon des dames', fontaine: 'de la fontaine aux bulles', club: 'du club de backgammon', souvenirs: 'de la maison des souvenirs', pagode: 'de la pagode', atelier: 'de l’atelier du puzzle', theatre: 'd’un théâtre',
  potager: 'du potager', musee: 'du musée', academie: 'de la Maison des savants',
};

const casesDe = (e) => e.iles.slice(0, ilesOuvertes(e)).flatMap((ile, n) => Object.entries(ile.cases).filter(([, c]) => c.niveau > 0).map(([k, c]) => ({ ile, n, k, c })));
/** Ce décor est-il posé juste à côté de ce bâtiment, quelque part ? */
export const aCote = (e, decor, bat) => casesDe(e).some(({ ile, k, c }) => c.type === bat && voisinsDe(...coord(k)).some(([x, y]) => ile.cases[cle(x, y)]?.type === decor));
const placeLibre = (e, decor, bat) => casesDe(e).some(({ ile, k, c }) => c.type === bat && voisinsDe(...coord(k)).some(([x, y]) => peutPoser(ile, x, y, decor)));

/** Tout ce qu'on pourrait demander aujourd'hui, par famille. */
function idees(e, saison, alea) {
  const choisir = (l) => l[Math.floor(alea() * l.length)], niveau = niveauIle(e), out = {};
  const cases = casesDe(e);
  if (!cases.length) return out;
  out.donner = () => {
    const res = choisir(RESSOURCES), [qui, mot] = choisir(DONS[res]);
    return { t: 'donner', qui, res, mot, n: Math.max(4, Math.min(4 + niveau * 4, 5 * Math.round(((e.ressources[res] || 0) * 0.2) / 5))) };
  };
  const envies = Object.keys(ENVIES).filter((d) => DECORS[d] && estDebloque(e, d) && !DECORS[d].sur);
  const lieux = [...new Set(cases.map(({ c }) => c.type))].filter((b) => PRES[b]);
  out.decor = () => {
    for (let essai = 0; essai < 12; essai++) {
      const decor = choisir(envies), bat = choisir(lieux);
      if (decor && bat && !aCote(e, decor, bat) && placeLibre(e, decor, bat)) return { t: 'decor', qui: choisir([0, 2, 4]), decor, bat };
    }
    return null;
  };
  out.pecher = () => ({ t: 'pecher', qui: choisir([0, 1, 3]), n: 1 + Math.floor(alea() * 3), base: e.nature.prises.poisson });
  if (trouver(e, 'potager')?.c.niveau > 0) out.cueillir = () => {
    const genre = alea() < 0.5 && graines(saison).some((id) => ESPECES[id].genre === 'legume' && ESPECES[id].rare === 1) ? 'legume' : 'fleur';
    return { t: 'cueillir', qui: genre === 'fleur' ? 4 : 2, genre, n: 1 + Math.floor(alea() * 2), base: e.nature.prises[genre] };
  };
  if (papillonsRestants(e)) out.papillon = () => ({ t: 'papillon', qui: 4, n: 1, base: e.nature.prises.papillon });
  out.jouer = () => { const jeu = choisir(Object.keys(JEUX_CAMPAGNE)); return { t: 'jouer', qui: choisir([0, 3]), jeu, n: 1, base: e.services.parties[jeu] || 0 }; };
  return out;
}

/** Le matin, deux nouvelles demandes (après nature.matin : les papillons du jour sont connus). Vrai si la liste a changé. */
export function demanderServices(e, date, saison) {
  const s = e.services, jour = jourCle(date);
  if (s.jour === jour && s.liste.length) return false;
  const alea = aleaGraine(graineDuJour(jour, 'services')), familles = idees(e, saison, alea), noms = Object.keys(familles), liste = [];
  if (!noms.length) return false; // une île toute neuve : on laisse le temps de s'installer
  while (liste.length < SERVICES_PAR_JOUR && noms.length) {
    const x = familles[noms.splice(Math.floor(alea() * noms.length), 1)[0]]();
    if (!x) continue;
    if (liste.some((y) => y.qui === x.qui)) x.qui = VOISINS.findIndex((_, i) => i === (x.qui + 1) % VOISINS.length); // deux voisins différents
    liste.push({ ...x, fait: 0 });
  }
  s.jour = jour;
  s.liste = liste;
  return true;
}

const s = (n) => (n > 1 ? 's' : '');
/** Ce que dit le voisin. */
export function texteService(x) {
  if (x.t === 'donner') return x.mot.replace('$n', x.n);
  if (x.t === 'decor') return `J’aimerais tant ${ENVIES[x.decor]}, juste à côté ${PRES[x.bat]} !`;
  if (x.t === 'pecher') return x.n > 1 ? `J’ai promis une soupe de poisson. Vous m’en pêchez ${x.n} ?` : 'Un petit poisson pour mon dîner, ce serait gentil !';
  if (x.t === 'cueillir') return x.genre === 'fleur' ? `Il me faudrait ${x.n > 1 ? `${x.n} fleurs` : 'une fleur'} de votre potager pour un bouquet.` : `Vous auriez ${x.n > 1 ? `${x.n} légumes` : 'un légume'} du potager pour ma soupe ?`;
  if (x.t === 'papillon') return 'Des papillons sont arrivés ce matin ! Approchez-en un pour moi.';
  return `Faites donc une partie de ${JEUX_CAMPAGNE[x.jeu]}, et racontez-moi !`;
}
/** Le but, en trois mots. */
export function butService(x) {
  if (x.t === 'donner') return `Donner ${quantite(x.n, x.res)}`;
  if (x.t === 'decor') return `Poser : ${DECORS[x.decor].nom}, à côté de : ${BATIMENTS[x.bat].nom}`;
  if (x.t === 'pecher') return `Pêcher ${x.n} poisson${s(x.n)}`;
  if (x.t === 'cueillir') return x.genre === 'fleur' ? `Cueillir ${x.n} fleur${s(x.n)}` : `Récolter ${x.n} légume${s(x.n)}`;
  if (x.t === 'papillon') return 'Toucher un papillon sur l’île';
  return `Finir une partie de ${JEUX_CAMPAGNE[x.jeu]}`;
}
/** Où en est ce service : { fait, n, pret }. */
export function avancementService(e, x) {
  let fait = 0;
  const n = x.n || 1;
  if (x.t === 'donner') fait = e.ressources[x.res] || 0;
  else if (x.t === 'decor') fait = aCote(e, x.decor, x.bat) ? 1 : 0;
  else if (x.t === 'jouer') fait = (e.services.parties[x.jeu] || 0) - x.base;
  else fait = e.nature.prises[{ pecher: 'poisson', cueillir: x.genre, papillon: 'papillon' }[x.t]] - x.base;
  fait = Math.max(0, Math.min(n, fait));
  return { fait, n, pret: !x.fait && fait >= n };
}
export const etoilesService = (x) => ETOILES[x.t];
export const servicesPrets = (e) => e.services.liste.filter((x) => avancementService(e, x).pret).length;
export const servicesRestants = (e) => e.services.liste.filter((x) => !x.fait).length;

/** Le service est rendu : { etoiles, pieces } (à créditer par l'écran), ou null si ce n'est pas encore prêt. */
export function rendreService(e, i) {
  const x = e.services.liste[i];
  if (!x || !avancementService(e, x).pret) return null;
  if (x.t === 'donner') e.ressources[x.res] -= x.n;
  x.fait = 1;
  e.services.faits++;
  return { etoiles: etoilesService(x), pieces: e.services.faits % TOUS_LES === 0 ? PAQUET : 0 };
}
export const MERCIS = ['Vous êtes un amour, merci !', 'Quelle gentillesse ! Merci beaucoup.', 'Oh, merci ! Je vous revaudrai ça.', 'C’est parfait, merci mille fois !', 'Sans vous, je ne sais pas ce que je ferais.'];
/** Une partie finie (gagnée ou non) compte pour le voisin qui l'attend. */
export const noterPartieService = (e, jeu) => { e.services.parties[jeu] = (e.services.parties[jeu] || 0) + 1; };
