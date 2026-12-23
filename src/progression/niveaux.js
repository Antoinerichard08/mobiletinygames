// Mode Aventure : la route des jours. Sans dépendance au navigateur (testé avec Node).
//
// Les jours sont fabriqués à la demande : un thème tous les 10 jours pendant un an, puis on continue sans fin.
// Chaque jour : un jeu, une difficulté, un objectif ; 1 étoile pour la victoire, +1 par objectif bonus réussi.
// Rythme : UN nouveau jour par jour. Le suivant s'ouvre le lendemain de la victoire ; les jours déjà gagnés se
// rejouent à volonté, et rien ne se perd si l'on s'absente. Les autres jours sont fermés, même en mode développeur.
import { lire, ecrire } from '../core/stockage.js';
import { ajouterPieces } from '../core/pieces.js';
import { etoilesPartie } from '../core/etoiles.js';

/** Un thème (un décor) tous les 10 jours. */
export const PAR_THEME = 10;
/** Pièces de puzzle offertes tous les 10 jours (la première fois qu'on les réussit). */
export const LOT_PIECES = 4;

/**
 * Les paysages traversés, de bas en haut : de la plage aux étoiles, puis de la Lune à la fête du 365ᵉ jour.
 * Au-delà, elle recommence à la plage ; pour la prolonger, ajouter un thème ici et son décor dans decors-suite.js.
 */
export const THEMES = [
  { id: 'plage', nom: 'La Plage' },
  { id: 'prairie', nom: 'La Prairie fleurie' },
  { id: 'lavande', nom: 'Les Lavandes' },
  { id: 'foret', nom: 'La Grande Forêt' },
  { id: 'lac', nom: 'Le Lac aux nénuphars' },
  { id: 'automne', nom: 'Les Vergers d’automne' },
  { id: 'canyon', nom: 'Le Canyon' },
  { id: 'neige', nom: 'Les Neiges' },
  { id: 'nuages', nom: 'Au-dessus des nuages' },
  { id: 'etoiles', nom: 'Les Étoiles' },
  { id: 'lune', nom: 'La Lune' },
  { id: 'rose', nom: 'La Planète rose' },
  { id: 'bonbons', nom: 'Le Pays des bonbons' },
  { id: 'aurores', nom: 'Les Aurores boréales' },
  { id: 'fjord', nom: 'Le Grand Fjord' },
  { id: 'tulipes', nom: 'Les Champs de tulipes' },
  { id: 'vignes', nom: 'Les Vignobles' },
  { id: 'tournesols', nom: 'Les Tournesols' },
  { id: 'cerisiers', nom: 'Les Cerisiers en fleurs' },
  { id: 'bambous', nom: 'La Forêt de bambous' },
  { id: 'rizieres', nom: 'Les Rizières' },
  { id: 'jungle', nom: 'La Jungle' },
  { id: 'savane', nom: 'La Savane' },
  { id: 'desert', nom: 'Le Désert' },
  { id: 'orient', nom: 'Le Marché d’Orient' },
  { id: 'iles', nom: 'Les Îles du soleil' },
  { id: 'recif', nom: 'Le Récif de corail' },
  { id: 'abysses', nom: 'Les Grands Fonds' },
  { id: 'volcan', nom: 'L’Île au volcan' },
  { id: 'dinosaures', nom: 'La Vallée des dinosaures' },
  { id: 'champignons', nom: 'Le Bois aux champignons' },
  { id: 'fees', nom: 'Le Jardin des fées' },
  { id: 'citrouilles', nom: 'Le Village des citrouilles' },
  { id: 'noel', nom: 'Le Village de Noël' },
  { id: 'ville', nom: 'La Ville lumière' },
  { id: 'chateau', nom: 'Les Jardins du château' },
  { id: 'fete', nom: 'La Fête foraine' },
];
/** La route est dessinée pour une année entière ; le dernier thème la termine en fête, le 365ᵉ jour. */
export const JOURS_PREVUS = 365;
export const themeDuJour = (n) => THEMES[Math.floor((n - 1) / PAR_THEME) % THEMES.length];

// Le premier thème garde les 4 jeux d'origine (les jours déjà joués ne changent pas) ; les bulles rejoignent le cycle
// au deuxième, Memory et Mahjong au troisième : tous les jeux se croisent sur la route.
const ORDRE_JEUX = ['sudoku', 'solitaire', 'dames', 'backgammon'];
const ORDRE_JEUX_2 = ['sudoku', 'bulles', 'solitaire', 'dames', 'backgammon'];
const ORDRE_JEUX_3 = ['sudoku', 'bulles', 'memory', 'solitaire', 'dames', 'mahjong', 'backgammon'];
const NOMS_JEUX = { sudoku: 'Sudoku', solitaire: 'Solitaire', dames: 'Dames', backgammon: 'Backgammon', bulles: 'Bulles', mahjong: 'Mahjong', memory: 'Memory' };
/** Memory : autant d'essais au plus pour l'étoile bonus (à peu près 2 fois et demie le nombre de paires). */
const ESSAIS_MEMORY = { facile: 18, moyen: 28, difficile: 44 };
const NOMS_DIFF = { facile: 'facile', moyen: 'moyen', difficile: 'difficile' };

function difficulte(c, k) {
  if (k === PAR_THEME - 1) return c === 0 ? 'moyen' : 'difficile'; // grand défi de fin de thème
  if (c === 0) return 'facile';
  if (c === 1) return k < 5 ? 'facile' : 'moyen';
  if (c === 2) return 'moyen';
  if (c === 3) return k % 3 === 2 ? 'difficile' : 'moyen';
  return k % 3 === 0 ? 'moyen' : 'difficile';
}

/** Ce qu'il y a à jouer le jour n (n ≥ 1). */
export function niveau(n) {
  n = Math.max(1, Math.floor(n) || 1);
  const c = Math.floor((n - 1) / PAR_THEME), k = (n - 1) % PAR_THEME;
  const theme = themeDuJour(n);
  const ordre = [ORDRE_JEUX, ORDRE_JEUX_2][c] || ORDRE_JEUX_3;
  const jeu = ordre[(k + c) % ordre.length];
  const diff = difficulte(c, k);
  const def = { numero: n, id: `n${n}`, theme: theme.id, nomTheme: theme.nom, rang: k, jeu, niveau: diff };
  const anniversaire = n % JOURS_PREVUS === 0; // une année entière !
  def.grandDefi = k === PAR_THEME - 1 || anniversaire;
  def.cadeau = def.grandDefi ? 'coffre' : k === 4 ? 'cadeau' : null;
  def.pieces = n % 10 === 0 ? LOT_PIECES : 0; // un lot de pièces de puzzle tous les 10 jours
  def.etoilesCadeau = def.cadeau === 'cadeau' ? 3 : def.cadeau ? (anniversaire ? 100 : n % 100 === 0 ? 50 : 10) : 0; // les centièmes jours, un grand coffre
  let objectif, bonus;
  if (jeu === 'sudoku') {
    objectif = `Sudoku ${NOMS_DIFF[diff]} : terminer la grille`;
    bonus = [
      { texte: 'Sans indice', reussi: (d) => d.indices === 0 },
      { texte: 'Sans aucune erreur', reussi: (d) => d.erreurs === 0 },
    ];
  } else if (jeu === 'solitaire') {
    const seuil = diff === 'facile' ? 170 : 150;
    objectif = `Solitaire ${NOMS_DIFF[diff]} : gagner la partie`;
    bonus = [
      { texte: `En ${seuil} coups ou moins`, reussi: (d) => d.coups <= seuil },
      { texte: 'Sans indice', reussi: (d) => d.indices === 0 },
    ];
  } else if (jeu === 'bulles') {
    objectif = `Bulles (${NOMS_DIFF[diff]}) : réussir le niveau`;
    bonus = [
      { texte: 'Sans indice', reussi: (d) => d.indices === 0 },
      { texte: 'Avec 3 étoiles de réussite', reussi: (d) => d.etoiles === 3 },
    ];
  } else if (jeu === 'memory') {
    objectif = `Memory ${NOMS_DIFF[diff]} : retrouver toutes les paires`;
    bonus = [
      { texte: `En ${ESSAIS_MEMORY[diff]} essais ou moins`, reussi: (d) => d.essais <= ESSAIS_MEMORY[diff] },
      { texte: 'Sans coup d’œil', reussi: (d) => d.indices === 0 },
    ];
  } else if (jeu === 'mahjong') {
    objectif = `Mahjong ${NOMS_DIFF[diff]} : vider la table`;
    bonus = [
      { texte: 'Sans indice ni rebattre', reussi: (d) => d.indices === 0 },
      { texte: 'Sans annuler de coup', reussi: (d) => d.annulations === 0 },
    ];
  } else if (jeu === 'dames') {
    def.taille = c >= 3 && k % 2 === 1 ? 10 : 8;
    const garder = def.taille === 10 ? 6 : 4;
    objectif = `Dames ${def.taille} × ${def.taille} (${NOMS_DIFF[diff]}) : battre l’ordinateur`;
    bonus = [
      { texte: `Garder au moins ${garder} pions`, reussi: (d) => d.pionsRestants >= garder },
      { texte: 'Sans annuler de coup', reussi: (d) => d.annulations === 0 },
    ];
  } else {
    def.longueur = def.grandDefi && c >= 2 ? 3 : 1;
    objectif = def.longueur > 1
      ? `Backgammon (${NOMS_DIFF[diff]}) : gagner un match en ${def.longueur} points`
      : `Backgammon (${NOMS_DIFF[diff]}) : gagner une manche`;
    bonus = [
      { texte: 'Sans indice', reussi: (d) => d.indices === 0 },
      { texte: 'Sans annuler de coup', reussi: (d) => d.annulations === 0 },
    ];
  }
  def.objectif = objectif;
  def.nomJeu = NOMS_JEUX[jeu];
  def.bonus = bonus;
  return def;
}

/** Étoiles obtenues (0 à 3) pour un résultat de partie sur ce niveau. */
export function etoilesObtenues(def, { gagne, details = {} }) {
  if (!gagne) return 0;
  return 1 + def.bonus.filter((b) => b.reussi(details)).length;
}

// ---------- Progression sauvegardée ----------

const CLE = 'progression';

export function jourDe(date = new Date()) {
  const p = (x) => String(x).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

/** gagneLe : le jour (réel) de la dernière étape franchie ; la suivante attend le lendemain. */
export function etat(aujourdhui = jourDe()) {
  const e = lire(CLE, null) || { etoiles: {}, derniere: null };
  e.jour = aujourdhui;
  e.gagneLe ??= null;
  delete e.jetons; // (l'ancien rythme : trois niveaux par jour)
  ecrire(CLE, e);
  return e;
}

const sauver = (e) => ecrire(CLE, e);

/** Le prochain jour jamais gagné. */
export function niveauCourant(e = etat()) {
  let n = 1;
  while ((e.etoiles[n] || 0) > 0) n++;
  return n;
}

/** 'gagne' (déjà réussi), 'ouvert' (à jouer maintenant), 'demain' (le suivant, il s'ouvre demain), 'verrouille'. */
export function statut(n, e = etat()) {
  const courant = niveauCourant(e);
  if (n < courant) return 'gagne';
  if (n > courant) return 'verrouille';
  return e.gagneLe === e.jour ? 'demain' : 'ouvert';
}

/** Pour les essais (mode développeur) : le jour suivant s'ouvre sans attendre demain. */
export function ouvrirDemain() {
  const e = etat();
  e.gagneLe = null;
  sauver(e);
}

/**
 * Enregistre le résultat d'une partie jouée sur le jour `def`.
 * @returns {{ etoilesNiveau, etoilesGagnees, nouveau, cadeau, titre, texte }}
 *   etoilesGagnees : étoiles ajoutées à la tirelire (une partie comme une autre, + les objectifs bonus réussis pour la
 *   première fois, + les cadeaux) ; rejouer un jour rapporte donc toujours autant qu'une partie libre
 */
export function enregistrer(def, resultat, aujourdhui = jourDe()) {
  const e = etat(aujourdhui);
  const avant = e.etoiles[def.numero] || 0;
  const obtenues = etoilesObtenues(def, resultat);
  const nouveau = avant === 0 && obtenues > 0;
  let gain = etoilesPartie({ ...resultat, jeu: def.jeu, difficulte: def.niveau, details: { longueur: def.longueur } }) + Math.max(0, obtenues - Math.max(avant, 1));
  let cadeau = 0;
  if (nouveau) {
    e.gagneLe = aujourdhui;
    cadeau = def.etoilesCadeau;
    gain += cadeau;
    if (def.pieces) ajouterPieces(def.pieces, 'aventure');
  }
  if (obtenues > avant) e.etoiles[def.numero] = obtenues;
  e.derniere = nouveau || obtenues > avant ? { numero: def.numero, avant, apres: obtenues, nouveau } : null;
  sauver(e);
  let titre, texte;
  if (!resultat.gagne) {
    titre = 'Pas cette fois';
    texte = 'Ce n’est que partie remise : réessayez quand vous voulez.';
  } else {
    titre = obtenues === 3 ? 'Parfait !' : `Jour ${def.numero} réussi !`;
    const manquants = def.bonus.filter((b) => !b.reussi(resultat.details || {})).map((b) => b.texte.toLowerCase());
    texte = obtenues === 3
      ? 'Les trois étoiles ! Bravo.'
      : `Pour une étoile de plus : ${manquants.join(', ')}.`;
    if (cadeau) texte += ` Et un ${def.cadeau === 'coffre' ? 'coffre' : 'cadeau'} : +${cadeau} ★ !`;
    if (nouveau && def.pieces) texte += ` Et un lot de ${def.pieces} pièces de puzzle !`;
  }
  return { etoilesNiveau: obtenues, etoilesGagnees: gain, nouveau, cadeau, pieces: nouveau ? def.pieces : 0, titre, texte };
}

/** Pour l'animation de la route : la dernière progression, une seule fois. */
export function prendreDerniere() {
  const e = etat();
  const d = e.derniere;
  if (d) {
    e.derniere = null;
    sauver(e);
  }
  return d;
}

export const totalEtoilesCarte = (e = etat()) => Object.values(e.etoiles).reduce((a, b) => a + b, 0);
