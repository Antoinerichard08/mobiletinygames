// La pêche, le potager, les papillons et les collections du musée. Sans dépendance au navigateur (testé avec Node).
// Rien ne presse et rien ne se perd : un poisson manqué revient, une plante mûre attend, un papillon repasse un autre jour.
// État : e.nature = { vus: { id: combien }, neufs: { id: 1 } (pas encore regardés), prises: { poisson, papillon, fleur, legume } (en tout),
//   livre (les records de pêche, voir poissons.js), rates (poissons décrochés d'affilée), appats, jour, visiteurs: [id | null] (les papillons du jour), gains: { jour, n }, jardin: [{ id, debut, fin, arrose } | null], offerts: { id: 1 } }.
import { aleaGraine } from '../core/outils.js';
import { POISSONS, COLORIS, classeTaille, consigner } from './poissons.js';

const MINUTE = 60 * 1000;
const P = 'printemps', E = 'ete', A = 'automne', H = 'hiver', TOUTES = [P, E, A, H];

/** rare : 1 courant, 2 peu courant, 3 rare. minutes : le temps de pousser (deux fois moins si on arrose). */
export const ESPECES = {
  ...POISSONS, // rares de 1 à 5 : voir poissons.js

  // ---------- Les papillons ----------
  citron: { genre: 'papillon', nom: 'Citron', saisons: [P, H], rare: 1, mot: 'Le premier à sortir, dès les beaux jours de février.' },
  aurore: { genre: 'papillon', nom: 'Aurore', saisons: [P], rare: 1, mot: 'Seul le mâle a les ailes orange.' },
  pieride: { genre: 'papillon', nom: 'Piéride', saisons: [P, E], rare: 1, mot: 'La petite dame blanche du potager.' },
  tortue: { genre: 'papillon', nom: 'Petite tortue', saisons: [P, A], rare: 1, mot: 'Ses œufs sont cachés sous les orties.' },
  machaon: { genre: 'papillon', nom: 'Machaon', saisons: [P, E], rare: 2, mot: 'Sa chenille adore les carottes.' },
  azure: { genre: 'papillon', nom: 'Azuré', saisons: [E], rare: 1, mot: 'Un petit bout de ciel qui se pose sur le trèfle.' },
  paonjour: { genre: 'papillon', nom: 'Paon-du-jour', saisons: [E, A, H], rare: 1, mot: 'Les yeux de ses ailes font peur aux oiseaux.' },
  belledame: { genre: 'papillon', nom: 'Belle-dame', saisons: [E, A], rare: 1, mot: 'Elle arrive d’Afrique, en traversant la mer.' },
  flambe: { genre: 'papillon', nom: 'Flambé', saisons: [E], rare: 2, mot: 'Il plane longtemps sans battre des ailes.' },
  vulcain: { genre: 'papillon', nom: 'Vulcain', saisons: [A, H], rare: 1, mot: 'Il raffole des poires bien mûres.' },
  morio: { genre: 'papillon', nom: 'Morio', saisons: [P, A], rare: 3, mot: 'Du velours sombre, bordé de dentelle.' },
  phalene: { genre: 'papillon', nom: 'Phalène d’hiver', saisons: [H], rare: 2, mot: 'Elle danse dans le froid, quand tous les autres dorment.' },

  // ---------- Les fleurs du potager ----------
  tulipe: { genre: 'fleur', nom: 'Tulipe', saisons: [P], rare: 1, minutes: 180, mot: 'Jadis, un seul bulbe valait une maison.' },
  jonquille: { genre: 'fleur', nom: 'Jonquille', saisons: [P], rare: 1, minutes: 120, mot: 'Elle annonce le printemps avec sa trompette.' },
  pivoine: { genre: 'fleur', nom: 'Pivoine', saisons: [P], rare: 2, minutes: 360, mot: 'Elle peut fleurir cent ans au même endroit.' },
  tournesol: { genre: 'fleur', nom: 'Tournesol', saisons: [E], rare: 1, minutes: 240, mot: 'Jeune, il suit le soleil toute la journée.' },
  coquelicot: { genre: 'fleur', nom: 'Coquelicot', saisons: [E], rare: 1, minutes: 120, mot: 'On ne le cueille pas : il préfère rester au champ.' },
  lavandebrin: { genre: 'fleur', nom: 'Lavande', saisons: [E], rare: 1, minutes: 180, mot: 'Un brin dans l’armoire, et tout sent bon.' },
  rosefleur: { genre: 'fleur', nom: 'Rose ancienne', saisons: [P, E], rare: 3, minutes: 480, mot: 'La fleur préférée de notre voisine, évidemment.' },
  chrysantheme: { genre: 'fleur', nom: 'Chrysanthème', saisons: [A], rare: 1, minutes: 180, mot: 'Au Japon, c’est la fleur de l’empereur.' },
  dahlia: { genre: 'fleur', nom: 'Dahlia', saisons: [A], rare: 2, minutes: 360, mot: 'Un feu d’artifice qui dure tout l’automne.' },
  cyclamen: { genre: 'fleur', nom: 'Cyclamen', saisons: [A, H], rare: 1, minutes: 180, mot: 'Ses feuilles ont l’air brodées.' },
  perceneige: { genre: 'fleur', nom: 'Perce-neige', saisons: [H], rare: 1, minutes: 120, mot: 'Même la neige ne lui fait pas peur.' },
  rosenoel: { genre: 'fleur', nom: 'Rose de Noël', saisons: [H], rare: 2, minutes: 360, mot: 'Elle fleurit quand toutes les autres dorment.' },

  // ---------- Les légumes et les fruits : ils donnent du blé pour le grenier ----------
  radis: { genre: 'legume', nom: 'Radis', saisons: [P], rare: 1, minutes: 60, ble: 6, mot: 'Avec un peu de beurre et de sel, et c’est tout.' },
  fraise: { genre: 'legume', nom: 'Fraise', saisons: [P, E], rare: 2, minutes: 180, ble: 12, mot: 'Ses petits grains sont ses vrais fruits.' },
  tomate: { genre: 'legume', nom: 'Tomate', saisons: [E], rare: 1, minutes: 120, ble: 9, mot: 'Un fruit que tout le monde prend pour un légume.' },
  carotte: { genre: 'legume', nom: 'Carotte', saisons: [E, A], rare: 1, minutes: 120, ble: 9, mot: 'Elle rend aimable, dit-on.' },
  aubergine: { genre: 'legume', nom: 'Aubergine', saisons: [E], rare: 2, minutes: 240, ble: 15, mot: 'Pas de bonne ratatouille sans elle.' },
  potiron: { genre: 'legume', nom: 'Potiron', saisons: [A], rare: 2, minutes: 300, ble: 18, mot: 'Attention aux douze coups de minuit !' },
  poireau: { genre: 'legume', nom: 'Poireau', saisons: [A, H], rare: 1, minutes: 120, ble: 9, mot: 'L’ami des soupes d’hiver.' },
  chou: { genre: 'legume', nom: 'Chou', saisons: [H], rare: 1, minutes: 180, ble: 12, mot: 'Le gel le rend plus sucré.' },
};
export const IDS = Object.keys(ESPECES);
/** Les collections du musée. La galerie des tableaux vient du jeu Puzzle. */
export const COLLECTIONS = {
  poisson: { nom: 'Poissons', titre: 'La salle des poissons', genres: ['poisson'] },
  papillon: { nom: 'Papillons', titre: 'La salle des papillons', genres: ['papillon'] },
  jardin: { nom: 'Jardin', titre: 'La salle du jardin', genres: ['fleur', 'legume'] },
};
export const especesDe = (collection) => IDS.filter((id) => COLLECTIONS[collection].genres.includes(ESPECES[id].genre));
export const deSaison = (id, saison) => ESPECES[id].saisons.includes(saison);

export const APPATS_PAR_JOUR = 5; // chaque matin
export const APPATS_MAX = 20; // ceux qu'on n'a pas utilisés se gardent
export const GAINS_PAR_JOUR = 6; // étoiles de la nature (hors nouveautés) ; ensuite, c'est du blé
export const CARRES = [4, 6, 8, 10, 12]; // carrés du potager, selon son niveau

export const natureNeuve = () => ({ vus: {}, neufs: {}, prises: { poisson: 0, papillon: 0, fleur: 0, legume: 0 }, livre: {}, rates: 0, appats: 0, jour: null, visiteurs: [], gains: { jour: null, n: 0 }, jardin: [], offerts: {} });

export const jourCle = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Un nombre stable pour un jour (et un usage) : les mêmes surprises toute la journée. */
export function graineDuJour(jour, usage = '') { let h = 2166136261; for (const ch of `${jour}|${usage}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; }

export const connu = (e, id) => (e.nature.vus[id] || 0) > 0;
export const combien = (e, collection) => { const tous = especesDe(collection); return { vus: tous.filter((id) => connu(e, id)).length, total: tous.length }; };
export const aRegarder = (e, collection) => especesDe(collection).filter((id) => e.nature.neufs[id]).length;

/** Le matin : de nouveaux appâts, et les papillons du jour. `fleurs` : combien de fleurs décorent l'île. Vrai si le jour a changé. */
export function matin(e, date, saison, fleurs = 0) {
  const n = e.nature, jour = jourCle(date);
  if (n.jour === jour) return false;
  const premier = n.jour === null;
  n.jour = jour;
  n.appats = Math.max(n.appats, Math.min(APPATS_MAX, n.appats + APPATS_PAR_JOUR));
  // Un papillon est une surprise : un matin sur trois, deux sur trois si l'île est très fleurie. Le tout premier matin, il y en a toujours un.
  const alea = aleaGraine(graineDuJour(jour, 'papillons')), combienVont = alea() < (premier ? 1 : fleurs >= 12 ? 0.7 : fleurs >= 5 ? 0.5 : 0.35) ? 1 : 0;
  const poids = (id) => [0, 6, 2.5, 1][ESPECES[id].rare] * (connu(e, id) ? 1 : 1.5);
  const possibles = especesDe('papillon').filter((id) => deSaison(id, saison));
  n.visiteurs = [];
  while (n.visiteurs.length < combienVont) {
    const reste = possibles.filter((id) => !n.visiteurs.includes(id));
    n.visiteurs.push(tirer(reste.length ? reste : possibles, poids, alea));
  }
  return true;
}
function tirer(liste, poids, alea) {
  let r = alea() * liste.reduce((s, x) => s + poids(x), 0);
  for (const x of liste) { r -= poids(x); if (r <= 0) return x; }
  return liste[liste.length - 1];
}

/**
 * Une trouvaille entre dans la collection : { id, nouveau, etoiles, ble }.
 * Une nouveauté vaut de 2 à 14 étoiles, selon sa rareté ; ensuite une étoile (six par jour en tout), puis un peu de blé pour le marché.
 */
export function noter(e, id, date) {
  const n = e.nature, sp = ESPECES[id], nouveau = !connu(e, id), jour = jourCle(date);
  n.vus[id] = (n.vus[id] || 0) + 1;
  n.prises[sp.genre]++;
  const gain = { id, nouveau, etoiles: 0, ble: sp.ble || 0 };
  if (n.gains.jour !== jour) n.gains = { jour, n: 0 };
  if (nouveau) { n.neufs[id] = 1; gain.etoiles = [0, 2, 4, 6, 9, 14][sp.rare]; }
  else if (!sp.ble) { if (n.gains.n < GAINS_PAR_JOUR) { n.gains.n++; gain.etoiles = 1; } else gain.ble = 3; }
  e.ressources.ble += gain.ble;
  return gain;
}

// ---------- La pêche ----------

export const PRIME_GEANT = 3; // étoiles
/**
 * La prise est dans l'épuisette : l'appât est mangé, et tout s'écrit dans le livre. (Un poisson manqué ou décroché ne coûte rien.)
 * Une robe jamais vue et un géant valent quelques étoiles de plus. Renvoie le gain, avec cm, coloris, classe, record, avant (l'ancien record), robe.
 */
export function pecher(e, { id, cm, coloris = 0 }, date) {
  if (e.nature.appats <= 0) return null;
  e.nature.appats--;
  e.nature.rates = 0;
  const gain = noter(e, id, date), classe = classeTaille(id, cm), suite = consigner(e, id, cm, coloris, jourCle(date));
  if (suite.robe) gain.etoiles += COLORIS[coloris].etoiles;
  if (classe === 4) gain.etoiles += PRIME_GEANT;
  return { ...gain, ...suite, cm, coloris, classe };
}
export const gagnerAppat = (e) => { e.nature.appats = Math.max(e.nature.appats, Math.min(APPATS_MAX, e.nature.appats + 1)); };

// ---------- Les papillons ----------

export const papillonsRestants = (e) => e.nature.visiteurs.filter(Boolean).length;
export function attraper(e, i, date) {
  const id = e.nature.visiteurs[i];
  if (!id) return null;
  e.nature.visiteurs[i] = null;
  return noter(e, id, date);
}

// ---------- Le potager ----------

export const carres = (niveau) => CARRES[Math.min(CARRES.length, Math.max(1, niveau)) - 1];
/** Les graines rares arrivent quand le potager grandit (niveau 2, puis niveau 3). */
export const niveauPour = (id) => ESPECES[id].rare;
export const graines = (saison) => especesDe('jardin').filter((id) => deSaison(id, saison)).sort((a, b) => ESPECES[a].rare - ESPECES[b].rare || ESPECES[a].minutes - ESPECES[b].minutes);
/** 'vide', 'pousse' ou 'mur'. */
export const etatCarre = (c, t) => (!c ? 'vide' : t >= c.fin ? 'mur' : 'pousse');
export const avancee = (c, t) => Math.min(1, Math.max(0, 1 - (c.fin - t) / (ESPECES[c.id].minutes * MINUTE)));

export function semer(e, i, id, t, saison, niveau) {
  const j = e.nature.jardin;
  if (i < 0 || i >= carres(niveau) || j[i] || ESPECES[id]?.minutes === undefined || !deSaison(id, saison) || niveauPour(id) > niveau) return false;
  while (j.length < i) j.push(null);
  j[i] = { id, debut: t, fin: t + ESPECES[id].minutes * MINUTE, arrose: 0 };
  return true;
}
/** Arroser une fois : ce qui reste à attendre est divisé par deux. */
export function arroser(e, i, t) {
  const c = e.nature.jardin[i];
  if (!c || c.arrose || t >= c.fin) return false;
  c.arrose = 1;
  c.fin = t + (c.fin - t) / 2;
  return true;
}
/** La pluie arrose tout. Renvoie le nombre de plantes arrosées. */
export const pluieAuJardin = (e, t) => e.nature.jardin.reduce((s, c, i) => s + (arroser(e, i, t) ? 1 : 0), 0);
export function cueillir(e, i, t, date) {
  const c = e.nature.jardin[i];
  if (etatCarre(c, t) !== 'mur') return null;
  e.nature.jardin[i] = null;
  return noter(e, c.id, date);
}
export const mursAuJardin = (e, t) => e.nature.jardin.filter((c) => etatCarre(c, t) === 'mur').length;

// ---------- Les remerciements du musée ----------

/** Offerts par le musée quand une salle se remplit : des pièces de puzzle à mi-chemin, une décoration unique à la fin. */
export const REMERCIEMENTS = [
  { id: 'poisson-1', collection: 'poisson', n: 6, pieces: 6 }, { id: 'poisson-2', collection: 'poisson', n: 16, decor: 'aquarium' },
  { id: 'poisson-3', collection: 'poisson', n: 32, pieces: 24 }, { id: 'poisson-4', collection: 'poisson', n: 50, decor: 'trophee' },
  { id: 'papillon-1', collection: 'papillon', n: 5, pieces: 6 }, { id: 'papillon-2', collection: 'papillon', n: 12, decor: 'voliere' },
  { id: 'jardin-1', collection: 'jardin', n: 8, pieces: 6 }, { id: 'jardin-2', collection: 'jardin', n: 20, decor: 'corbeille' },
  { id: 'tableau-1', collection: 'tableau', n: 3, pieces: 6 }, { id: 'tableau-2', collection: 'tableau', n: 12, decor: 'chevalet' },
  { id: 'tableau-3', collection: 'tableau', n: 40, pieces: 24 }, { id: 'tableau-4', collection: 'tableau', n: 100, decor: 'palette' },
];
/** `tableaux` : combien de tableaux différents sont terminés dans le Puzzle. */
export const compteDe = (e, collection, tableaux = 0) => (collection === 'tableau' ? tableaux : combien(e, collection).vus);
export const aRecevoir = (e, tableaux = 0) => REMERCIEMENTS.filter((r) => !e.nature.offerts[r.id] && compteDe(e, r.collection, tableaux) >= r.n);
/** Le musée remet son cadeau (une seule fois). Une décoration va dans la réserve des cadeaux ; les pièces sont créditées par l'écran. */
export function recevoir(e, id, tableaux = 0) {
  const r = aRecevoir(e, tableaux).find((x) => x.id === id);
  if (!r) return null;
  e.nature.offerts[id] = 1;
  if (r.decor) e.fetes.stock[r.decor] = (e.fetes.stock[r.decor] || 0) + 1;
  return r;
}
