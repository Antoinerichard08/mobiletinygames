// Mon île (version 3) : construction paisible façon « Islanders », avec ressources récoltées en temps réel.
// Sans dépendance au navigateur (testé avec Node). Toutes les fonctions reçoivent l'heure `t` (ms) :
// rien ne dépend d'un minuteur, tout se calcule à partir des horodatages (donc aussi appli fermée).
//
// État :
// {
//   version: 3, active, ressources: { bois, pierre, ble },
//   iles: [{ terre: {"x,y": 1}, centre: {x, y}, ext: {x0,y0,x1,y1} (le rectangle qui contient la terre),
//            terrain: {"x,y": 'herbe'|'foret'|'montagne'|'etang'|'buisson'|'caillou'},
//            cases: {"x,y": { type, niveau, chantier: {debut, fin, vers} | null, depuis }},
//            travaux: {"x,y": { action, debut, fin }} }]
// }
// La terre est un ensemble de cases, de forme libre ; elle s'agrandit case par case (on achète une case
// d'eau collée à la terre). La mer qui la touche accueille les ports.
import { fetesNeuves } from './fetes.js';
import { natureNeuve } from './nature.js';
import { meteoNeuve } from './meteo.js';
import { aleaGraine, pluriel } from '../core/outils.js';
import { ERES, DECOUVERTE_DE, connait, ere, ereDuNiveau, restantes, bonus, majBonus, scienceNeuve, actualiserScience, entrerDansEre } from './science.js';

export const MINUTE = 60 * 1000;
export const RESSOURCES = ['bois', 'pierre', 'ble'];
export const NOMS_RESSOURCES = { bois: 'bois', pierre: 'pierre', ble: 'blé', pieces: 'pièces de puzzle', etoiles: 'étoiles', savoir: 'savoir' };
/**
 * Ce qui se récolte sur l'île mais ne se range pas dans e.ressources : les pièces de puzzle (core/pieces.js)
 * et les étoiles (core/etoiles.js), créditées par l'écran au moment du ramassage, et le savoir (e.science).
 */
export const RECOLTES_EXTERIEURES = ['pieces', 'etoiles', 'savoir'];
/** « 3 bois », « 1 pièce de puzzle », « 2 pièces de puzzle » (bois, pierre et blé sont invariables). */
export const quantite = (q, res) => (res === 'pieces' ? pluriel(q, 'pièce de puzzle', 'pièces de puzzle') : res === 'etoiles' ? pluriel(q, 'étoile') : `${q} ${NOMS_RESSOURCES[res]}`);

/**
 * l × h : la place dont dispose l'île au départ ; surface : son nombre de cases de terre au départ.
 * chapitre : quand la campagne la découvre (campagne.js) ; seuil : l'ancienne règle (beauté), gardée pour que
 * les îles déjà ouvertes dans une sauvegarde d'avant la campagne le restent.
 */
export const ILES = [
  { nom: 'L’Île du Matin', l: 6, h: 5, surface: 18, seuil: 0, chapitre: 1 },
  { nom: 'L’Île aux Blés', l: 7, h: 5, surface: 22, seuil: 40, chapitre: 4 },
  { nom: 'L’Île du Port', l: 7, h: 6, surface: 26, seuil: 100, chapitre: 9 },
  { nom: 'La Grande Île', l: 8, h: 6, surface: 30, seuil: 180, chapitre: 15 },
  { nom: 'L’Île aux Cerisiers', l: 8, h: 6, surface: 30, seuil: Infinity, chapitre: 20 },
];

/** Victoires au jeu concerné pour chaque niveau d'une maison de jeux (la bâtir n'en demande pas). */
export const VICTOIRES_NIVEAU = [0, 5, 16, 36, 65];
function maisonDeJeu(nom, jeu, chapitre, aime, desc) {
  return {
    nom, jeu, base: 6, debloque: 0, chapitre, duree: 1.5, unique: true, aime, habitants: 1,
    prod: { res: 'etoiles', periodes: [2880, 2160, 1440, 1200, 960], plafonds: [1, 2, 3, 4, 5] },
    cout: [
      { etoiles: 6, bois: 16, pierre: 10 }, { etoiles: 7, bois: 30, pierre: 22, ble: 16 }, { etoiles: 10, bois: 50, pierre: 44, ble: 34 },
      { etoiles: 18, bois: 120, pierre: 110, ble: 80 }, { etoiles: 30, bois: 240, pierre: 220, ble: 170 },
    ],
    desc,
  };
}

/** Les grands niveaux demandent les plans du Gardien : un cadeau de la campagne. { niveau: chapitre } */
export const CHAPITRE_NIVEAU = { 4: 7, 5: 14 };

/**
 * Bâtiments. cout[n] : prix pour atteindre le niveau n + 1 ({ etoiles, bois, pierre, ble }).
 * prod : ressource produite, minutes par unité au niveau 1, et condition éventuelle (voisin nécessaire).
 */
export const BATIMENTS = {
  hameau: {
    nom: 'Cabane de bûcheron', base: 2, debloque: 0, duree: 0.5, aime: { foret: 1, champ: 1, fleurs: 1 }, habitants: 1,
    prod: { res: 'bois', minutes: 6, besoin: 'foret', portee: 2 },
    cout: [{ etoiles: 3 }, { etoiles: 2, bois: 5 }, { etoiles: 3, bois: 10, pierre: 3 }, { etoiles: 10, bois: 60, pierre: 40, ble: 30 }, { etoiles: 18, bois: 140, pierre: 110, ble: 80 }],
    desc: 'Coupe du bois s’il y a une forêt tout près',
  },
  champ: {
    nom: 'Champ de blé', base: 1, debloque: 0, duree: 0.5, aime: { ferme: 2, champ: 1, ruche: 1 }, habitants: 0,
    prod: { res: 'ble', minutes: 8 },
    cout: [{ etoiles: 3 }, { etoiles: 2, bois: 4 }, { etoiles: 3, bois: 6, pierre: 2 }, { etoiles: 10, bois: 60, pierre: 30, ble: 40 }, { etoiles: 18, bois: 140, pierre: 90, ble: 110 }],
    desc: 'Donne du blé',
  },
  carriere: {
    nom: 'Carrière', base: 1, debloque: 5, duree: 0.75, aime: { montagne: 1 }, habitants: 0,
    prod: { res: 'pierre', minutes: 7, besoin: 'montagne', portee: 2 },
    cout: [{ etoiles: 3, bois: 5 }, { etoiles: 2, bois: 8 }, { etoiles: 3, bois: 10, pierre: 5 }, { etoiles: 10, bois: 70, pierre: 30, ble: 30 }, { etoiles: 18, bois: 150, pierre: 90, ble: 80 }],
    desc: 'Donne de la pierre s’il y a des rochers tout près', surMontagne: false,
  },
  maison: {
    nom: 'Maison', base: 3, debloque: 0, duree: 0.75, aime: { hameau: 1, maison: 1, village: 1, fleurs: 1, puits: 1 }, habitants: 2,
    cout: [{ etoiles: 4, bois: 6 }, { etoiles: 3, bois: 8, pierre: 4 }, { etoiles: 4, bois: 10, pierre: 8 }, { etoiles: 12, bois: 70, pierre: 60, ble: 40 }, { etoiles: 22, bois: 160, pierre: 150, ble: 100 }],
    desc: 'Accueille deux habitants ; aime avoir des voisins',
  },
  ferme: {
    nom: 'Ferme', base: 3, debloque: 10, duree: 1, aime: { champ: 1, foret: 1 }, habitants: 1,
    prod: { res: 'ble', minutes: 10 },
    cout: [{ etoiles: 5, bois: 8 }, { etoiles: 3, bois: 10, pierre: 4 }, { etoiles: 4, bois: 12, pierre: 8 }, { etoiles: 12, bois: 70, pierre: 40, ble: 50 }, { etoiles: 22, bois: 160, pierre: 110, ble: 130 }],
    desc: 'Des moutons, du blé ; aime les champs',
  },
  village: {
    nom: 'Village', base: 5, debloque: 20, duree: 2, aime: { maison: 1, hameau: 1, port: 2, puits: 2 }, habitants: 3,
    cout: [
      { etoiles: 6, bois: 12, pierre: 8, ble: 6 }, { etoiles: 5, bois: 15, pierre: 12, ble: 10 },
      { etoiles: 6, bois: 20, pierre: 16, ble: 14 }, { etoiles: 8, bois: 25, pierre: 20, ble: 20 },
      { etoiles: 26, bois: 200, pierre: 200, ble: 160 },
    ],
    desc: 'Accueille trois habitants ; aime les maisons et le port',
  },
  port: {
    nom: 'Port', base: 4, debloque: 30, duree: 1.5, aime: { village: 2, maison: 1, ferme: 1 }, habitants: 0, cote: true,
    cout: [{ etoiles: 6, bois: 15 }, { etoiles: 4, bois: 15, pierre: 6 }, { etoiles: 5, bois: 20, pierre: 10 }, { etoiles: 14, bois: 90, pierre: 50, ble: 40 }, { etoiles: 24, bois: 200, pierre: 130, ble: 100 }],
    desc: 'Se construit sur l’eau, au bord de l’île',
  },
  chateau: {
    nom: 'Château', base: 8, debloque: 50, duree: 3, aime: { village: 2, maison: 1, montagne: 1 }, habitants: 2,
    cout: [{ etoiles: 10, bois: 20, pierre: 30 }, { etoiles: 8, bois: 25, pierre: 35, ble: 15 }, { etoiles: 10, bois: 30, pierre: 40, ble: 20 }, { etoiles: 20, bois: 120, pierre: 150, ble: 80 }, { etoiles: 35, bois: 260, pierre: 320, ble: 200 }],
    desc: 'Le joyau de l’île ; aime les villages et la montagne',
  },
  atelier: {
    nom: 'Atelier du puzzle', base: 4, debloque: 15, duree: 1.5, unique: true, habitants: 1,
    aime: { maison: 1, village: 2, puits: 1, fleurs: 1 },
    // une pièce toutes les 8 h, 6 h, 4 h 48, 4 h, puis 3 h 20 ; réserve de 6 à 14 pièces
    prod: { res: 'pieces', periodes: [480, 360, 288, 240, 200], plafonds: [6, 8, 10, 12, 14] },
    cout: [
      { etoiles: 6, bois: 10, pierre: 6 },
      { etoiles: 6, bois: 15, pierre: 10, ble: 6 },
      { etoiles: 8, bois: 20, pierre: 15, ble: 10 },
      { etoiles: 10, bois: 30, pierre: 20, ble: 15 },
      { etoiles: 25, bois: 180, pierre: 160, ble: 120 },
    ],
    desc: 'Fabrique des pièces de puzzle, même appli fermée ; un seul sur l’archipel',
  },

  // ---------- Ce que la campagne débloque, chapitre après chapitre ----------
  moulin: {
    nom: 'Moulin', base: 5, debloque: 0, chapitre: 5, duree: 1.5, aime: { champ: 2, ferme: 1 }, habitants: 1,
    prod: { res: 'ble', minutes: 6 },
    cout: [{ etoiles: 7, bois: 20, pierre: 14 }, { etoiles: 5, bois: 24, pierre: 18, ble: 10 }, { etoiles: 7, bois: 34, pierre: 28, ble: 18 }, { etoiles: 14, bois: 90, pierre: 80, ble: 60 }, { etoiles: 24, bois: 190, pierre: 180, ble: 140 }],
    desc: 'Ses ailes tournent toute la journée ; il aime les champs',
  },
  marche: {
    nom: 'Marché', base: 6, debloque: 0, chapitre: 10, duree: 2, aime: { maison: 1, village: 2, paves: 1, port: 1 }, habitants: 1,
    cout: [{ etoiles: 8, bois: 30, pierre: 16, ble: 20 }, { etoiles: 7, bois: 36, pierre: 24, ble: 28 }, { etoiles: 9, bois: 46, pierre: 36, ble: 40 }, { etoiles: 16, bois: 110, pierre: 90, ble: 100 }, { etoiles: 28, bois: 220, pierre: 200, ble: 200 }],
    desc: 'Fruits, fleurs et fromages ; aime les villages et les places pavées',
  },
  chapelle: {
    nom: 'Chapelle', base: 7, debloque: 0, chapitre: 12, duree: 2.5, aime: { village: 2, arbre: 1, sapin: 1, rosiers: 1 }, habitants: 0,
    cout: [{ etoiles: 9, bois: 24, pierre: 40 }, { etoiles: 8, bois: 30, pierre: 50, ble: 12 }, { etoiles: 10, bois: 40, pierre: 64, ble: 20 }, { etoiles: 18, bois: 100, pierre: 150, ble: 60 }, { etoiles: 30, bois: 200, pierre: 300, ble: 150 }],
    desc: 'On entend sa cloche dans tout l’archipel',
  },
  theatre: {
    nom: 'Théâtre', base: 8, debloque: 0, chapitre: 16, duree: 3, aime: { marche: 1, paves: 1, lampadaire: 1, village: 2 }, habitants: 1,
    cout: [{ etoiles: 12, bois: 60, pierre: 30, ble: 30 }, { etoiles: 10, bois: 80, pierre: 50, ble: 40 }, { etoiles: 14, bois: 100, pierre: 100, ble: 60 }, { etoiles: 22, bois: 170, pierre: 170, ble: 110 }, { etoiles: 34, bois: 280, pierre: 280, ble: 220 }],
    desc: 'De la petite estrade au grand théâtre à coupole',
  },

  // La recherche (science.js) : la Maison des savants, dont le niveau est l'ère de la ville, puis ce que l'on découvre
  academie: {
    nom: 'Maison des savants', base: 6, debloque: 0, chapitre: 3, duree: 1, unique: true, aime: { bibliotheque: 2, village: 1, cadran: 1, arbre: 1 }, habitants: 1,
    prod: { res: 'savoir', periodes: [300, 220, 160, 120, 100, 80], plafonds: [6, 9, 12, 16, 20, 24] },
    cout: [
      { etoiles: 5, bois: 14, pierre: 6 }, { etoiles: 16, bois: 120, pierre: 90, ble: 60 }, { etoiles: 28, bois: 500, pierre: 450, ble: 350 },
      { etoiles: 40, bois: 1500, pierre: 1500, ble: 1200 }, { etoiles: 50, bois: 2500, pierre: 2500, ble: 2000 }, { etoiles: 60, bois: 3500, pierre: 3500, ble: 3000 },
    ],
    desc: 'On y fait les découvertes ; l’agrandir, c’est changer d’ère',
  },
  forge: {
    nom: 'Forge', base: 6, debloque: 0, duree: 2, aime: { carriere: 2, village: 1, hameau: 1 }, habitants: 1, prod: { res: 'pierre', minutes: 7 },
    cout: [{ etoiles: 8, bois: 50, pierre: 60 }, { etoiles: 9, bois: 80, pierre: 100, ble: 40 }, { etoiles: 12, bois: 120, pierre: 160, ble: 70 }, { etoiles: 18, bois: 160, pierre: 200, ble: 110 }, { etoiles: 28, bois: 240, pierre: 280, ble: 190 }],
    desc: 'Le marteau chante, et la pierre arrive même sans rochers',
  },
  serre: {
    nom: 'Serre', base: 7, debloque: 0, duree: 2.5, aime: { champ: 1, chateau: 2, rosiers: 1, tulipes: 1 }, habitants: 0, prod: { res: 'ble', minutes: 6 },
    cout: [{ etoiles: 12, bois: 150, pierre: 200, ble: 80 }, { etoiles: 12, bois: 200, pierre: 260, ble: 120 }, { etoiles: 15, bois: 280, pierre: 340, ble: 200 }, { etoiles: 20, bois: 180, pierre: 220, ble: 140 }, { etoiles: 30, bois: 260, pierre: 300, ble: 220 }],
    desc: 'Un jardin sous le verre, où il fait toujours doux',
  },
  manufacture: {
    nom: 'Manufacture', base: 8, debloque: 0, duree: 4, aime: { rails: 1, forge: 2, port: 1 }, habitants: 2, prod: { res: 'bois', minutes: 5 },
    cout: [{ etoiles: 18, bois: 700, pierre: 800, ble: 500 }, { etoiles: 18, bois: 800, pierre: 900, ble: 600 }, { etoiles: 22, bois: 950, pierre: 1050, ble: 750 }, { etoiles: 26, bois: 600, pierre: 650, ble: 450 }, { etoiles: 34, bois: 400, pierre: 420, ble: 300 }],
    desc: 'Ses machines à vapeur débitent le bois toute la journée',
  },
  gare: {
    nom: 'Gare', base: 9, debloque: 0, duree: 4, aime: { rails: 2, village: 2, marche: 1 }, habitants: 1,
    cout: [{ etoiles: 18, bois: 800, pierre: 700, ble: 400 }, { etoiles: 18, bois: 850, pierre: 850, ble: 500 }, { etoiles: 22, bois: 1000, pierre: 1000, ble: 700 }, { etoiles: 26, bois: 620, pierre: 620, ble: 450 }, { etoiles: 34, bois: 420, pierre: 420, ble: 320 }],
    desc: 'Posez au moins quatre rails : un petit train se met à rouler',
  },
  centrale: {
    nom: 'Centrale électrique', base: 9, debloque: 0, duree: 5, aime: { manufacture: 2, reverbere: 1, gare: 1 }, habitants: 1,
    cout: [{ etoiles: 24, bois: 1300, pierre: 1600, ble: 1000 }, { etoiles: 24, bois: 1400, pierre: 1700, ble: 1100 }, { etoiles: 28, bois: 1600, pierre: 1900, ble: 1300 }, { etoiles: 32, bois: 900, pierre: 1050, ble: 750 }, { etoiles: 38, bois: 520, pierre: 600, ble: 450 }],
    desc: 'Elle éclaire tout l’archipel sans un bruit',
  },
  cinema: {
    nom: 'Cinéma', base: 10, debloque: 0, duree: 5, unique: true, aime: { theatre: 2, reverbere: 1, auto: 1, village: 2 }, habitants: 1,
    prod: { res: 'etoiles', periodes: [1440, 1200, 960, 840, 720], plafonds: [2, 3, 4, 5, 6] },
    cout: [{ etoiles: 26, bois: 1500, pierre: 1300, ble: 1200 }, { etoiles: 26, bois: 1600, pierre: 1400, ble: 1300 }, { etoiles: 30, bois: 1800, pierre: 1600, ble: 1500 }, { etoiles: 34, bois: 1000, pierre: 950, ble: 850 }, { etoiles: 40, bois: 560, pierre: 540, ble: 500 }],
    desc: 'Deux séances par jour, et quelques étoiles pour vous',
  },
  planetarium: {
    nom: 'Planétarium', base: 11, debloque: 0, duree: 6, unique: true, aime: { academie: 3, eolienne: 1, bulle: 1 }, habitants: 1,
    prod: { res: 'savoir', periodes: [200, 170, 140, 120, 100], plafonds: [8, 10, 12, 16, 20] },
    cout: [{ etoiles: 34, bois: 2200, pierre: 2400, ble: 2000 }, { etoiles: 34, bois: 2300, pierre: 2500, ble: 2100 }, { etoiles: 38, bois: 2500, pierre: 2700, ble: 2300 }, { etoiles: 42, bois: 1300, pierre: 1400, ble: 1200 }, { etoiles: 48, bois: 700, pierre: 750, ble: 650 }],
    desc: 'Le ciel tout entier sous une coupole ; il donne du savoir',
  },
  fusee: {
    nom: 'Fusée', base: 14, debloque: 0, duree: 8, unique: true, aime: { academie: 2, planetarium: 2, panneaux: 1 }, habitants: 1,
    cout: [{ etoiles: 40, bois: 2600, pierre: 3000, ble: 2200 }, { etoiles: 40, bois: 2800, pierre: 3200, ble: 2400 }, { etoiles: 45, bois: 3000, pierre: 3400, ble: 2600 }, { etoiles: 50, bois: 1600, pierre: 1800, ble: 1400 }, { etoiles: 60, bois: 850, pierre: 950, ble: 750 }],
    desc: 'Le grand rêve de l’archipel, étage après étage',
  },

  // La nature (nature.js) : le potager, où l'on sème et l'on cueille, et le musée, où tout s'expose
  potager: {
    nom: 'Potager', base: 4, debloque: 5, duree: 0.7, unique: true, aime: { maison: 1, ferme: 1, puits: 2, ruche: 1 }, habitants: 0,
    cout: [{ etoiles: 3, bois: 6 }, { etoiles: 5, bois: 20, pierre: 8 }, { etoiles: 7, bois: 40, pierre: 24, ble: 20 }, { etoiles: 12, bois: 80, pierre: 60, ble: 50 }, { etoiles: 20, bois: 120, pierre: 110, ble: 100 }],
    desc: 'Semez, arrosez, cueillez : des fleurs et des légumes à chaque saison',
  },
  musee: {
    nom: 'Musée', base: 7, debloque: 30, duree: 2, unique: true, aime: { bibliotheque: 2, paves: 1, haie: 1, statue: 1 }, habitants: 1,
    prod: { res: 'etoiles', periodes: [1440, 1200, 960, 840, 720], plafonds: [1, 2, 3, 4, 5] },
    cout: [{ etoiles: 8, bois: 24, pierre: 30 }, { etoiles: 9, bois: 40, pierre: 60, ble: 20 }, { etoiles: 12, bois: 60, pierre: 100, ble: 40 }, { etoiles: 20, bois: 110, pierre: 160, ble: 80 }, { etoiles: 32, bois: 200, pierre: 280, ble: 150 }],
    desc: 'Vos trouvailles et vos tableaux du Puzzle y sont exposés',
  },

  // Les maisons de jeux : une par jeu, une seule de chaque. Elles s'agrandissent quand on gagne à LEUR jeu,
  // et rapportent de temps en temps une étoile.
  bibliotheque: maisonDeJeu('Bibliothèque', 'sudoku', 2, { village: 2, banc: 1, maison: 1 }, 'Le rendez-vous du Sudoku'),
  salon: maisonDeJeu('Salon de thé', 'solitaire', 3, { fleurs: 1, rosiers: 1, maison: 1 }, 'Le rendez-vous du Solitaire'),
  pavillon: maisonDeJeu('Pavillon des dames', 'dames', 4, { haie: 1, topiaire: 1, village: 2 }, 'Le rendez-vous des Dames'),
  fontaine: maisonDeJeu('Fontaine aux bulles', 'bulles', 6, { paves: 1, fleurs: 1, village: 2 }, 'Le rendez-vous des Bulles'),
  club: maisonDeJeu('Club de backgammon', 'backgammon', 8, { port: 1, lampadaire: 1, maison: 1 }, 'Le rendez-vous du Backgammon'),
  souvenirs: maisonDeJeu('Maison des souvenirs', 'memory', 9, { maison: 1, rosiers: 1, banc: 1 }, 'Le rendez-vous du Memory : tout y va par deux'),
  pagode: maisonDeJeu('Pagode', 'mahjong', 13, { cerisier: 1, etang: 1, paves: 1 }, 'Le rendez-vous du Mahjong'),
};
// Les grands niveaux coûtent cher en matériaux : à ce moment de l'histoire, les récoltes sont abondantes.
for (const def of Object.values(BATIMENTS)) def.cout.forEach((c, i) => {
  if (i < 3 || c.etoiles < 10 || (def === BATIMENTS.atelier && i === 3)) return;
  for (const r of RESSOURCES) if (c[r]) c[r] *= i === 3 ? 2 : 4;
});
/** Les niveaux 6, 7 et 8 (vapeur, électricité, étoiles) des bâtiments de toujours. */
export const MODERNISABLES = ['hameau', 'champ', 'carriere', 'maison', 'ferme', 'village', 'port', 'moulin'];
for (const type of MODERNISABLES) {
  const def = BATIMENTS[type], p = 0.7 + def.base / 10;
  [[24, 1300], [30, 1900], [36, 2600]].forEach(([etoiles, q]) => def.cout.push({ etoiles: Math.round(etoiles * p), bois: Math.round((q * p) / 50) * 50, pierre: Math.round((q * 0.9 * p) / 50) * 50, ble: Math.round((q * 0.8 * p) / 50) * 50 }));
}
export const ORDRE_BATIMENTS = ['hameau', 'champ', 'maison', 'potager', 'carriere', 'ferme', 'musee', 'academie', 'atelier', 'bibliotheque', 'salon', 'pavillon', 'fontaine', 'club', 'souvenirs', 'pagode', 'village', 'port', 'moulin', 'chateau', 'marche', 'chapelle', 'theatre', 'forge', 'serre', 'manufacture', 'gare', 'centrale', 'cinema', 'planetarium', 'fusee'];
/** Ce qu'on gagne en temps de travail de l'Atelier (minutes) : une partie gagnée selon sa difficulté, une mission. */
export const AVANCE_PARTIE = { facile: 30, moyen: 45, difficile: 60 };
export const AVANCE_PARTIE_DEFAUT = 45;
export const AVANCE_MISSION = 60;

/** Décorations : posées tout de suite, une seule taille. */
export const DECORS = {
  fleurs: { nom: 'Massif de fleurs', beaute: 1, aime: { maison: 1, village: 1 }, cout: { etoiles: 1 }, desc: 'Les maisons voisines les adorent' },
  buisson: { nom: 'Buisson', beaute: 1, aime: {}, cout: { bois: 2 }, desc: 'Un peu de verdure' },
  arbre: { nom: 'Bel arbre', beaute: 2, aime: { maison: 1 }, cout: { bois: 3 }, desc: 'Un arbre bien rond' },
  automne: { nom: 'Arbre d’automne', beaute: 2, aime: { etang: 1 }, cout: { bois: 3, etoiles: 1 }, desc: 'Joli près d’un étang' },
  sapin: { nom: 'Sapin', beaute: 2, aime: { chateau: 1 }, cout: { bois: 3, etoiles: 1 }, desc: 'Fier près du château' },
  champignons: { nom: 'Champignons', beaute: 1, aime: { foret: 1 }, cout: { etoiles: 1 }, desc: 'Ils aiment l’ombre des forêts' },
  ruche: { nom: 'Ruche', beaute: 2, aime: { champ: 1, fleurs: 1 }, cout: { bois: 3, etoiles: 1 }, desc: 'Les abeilles aiment les champs et les fleurs' },
  puits: { nom: 'Puits', beaute: 3, aime: { maison: 1, village: 1 }, cout: { pierre: 4, etoiles: 2 }, desc: 'Le cœur du village', debloque: 15 },
  panneau: { nom: 'Panneau', beaute: 1, aime: { port: 1 }, cout: { bois: 2 }, desc: 'Pour indiquer le chemin' },

  // Les raccords : posés côte à côte, ils se joignent tout seuls (raccords.js). Prix doux : on en pose beaucoup.
  chemin: { nom: 'Chemin de terre', raccord: 'sol', beaute: 1, aime: {}, cout: { bois: 1 }, desc: 'Se relie tout seul aux autres chemins' },
  barriere: { nom: 'Barrière', raccord: 'trait', beaute: 1, aime: { ferme: 1 }, cout: { bois: 2 }, chapitre: 2, desc: 'Se pose sur un chemin et en suit les bords ; aime la ferme' },
  paves: { nom: 'Allée pavée', raccord: 'sol', beaute: 2, aime: {}, cout: { pierre: 3 }, chapitre: 7, desc: 'Pour les rues et les places du village' },
  haie: { nom: 'Haie fleurie', raccord: 'trait', beaute: 2, aime: { maison: 1 }, cout: { bois: 5, etoiles: 1 }, chapitre: 8, desc: 'Suit les bords d’un chemin, ou se relie à ses voisines ; aime les maisons' },
  muret: { nom: 'Muret de pierre', raccord: 'trait', beaute: 2, aime: { chateau: 1 }, cout: { pierre: 5 }, chapitre: 11, desc: 'Suit les bords d’un chemin, ou se relie à ses voisins ; aime le château' },
  pont: { nom: 'Pont de bois', beaute: 6, sur: 'etang', aime: { chemin: 1, paves: 1 }, cout: { bois: 12, etoiles: 1 }, chapitre: 5, desc: 'Se pose sur un étang ou une rivière' },
  nenuphars: { nom: 'Nénuphars', beaute: 5, sur: 'etang', aime: {}, cout: { etoiles: 2 }, chapitre: 5, desc: 'Se posent sur un étang' },

  // Au fil des chapitres
  banc: { nom: 'Banc', beaute: 2, aime: { arbre: 1, cerisier: 1 }, cout: { bois: 6 }, chapitre: 3, desc: 'Pour s’asseoir à l’ombre d’un arbre' },
  tulipes: { nom: 'Parterre de tulipes', beaute: 3, aime: { moulin: 1, maison: 1 }, cout: { etoiles: 2, bois: 4 }, chapitre: 4, desc: 'Des rangs de toutes les couleurs' },
  lampadaire: { nom: 'Lampadaire', beaute: 3, aime: { paves: 1, chemin: 1 }, cout: { pierre: 8, etoiles: 1 }, chapitre: 6, desc: 'Il s’allume le soir, au bord des chemins' },
  rosiers: { nom: 'Rosiers', beaute: 3, aime: { maison: 1, salon: 1 }, cout: { etoiles: 3 }, chapitre: 9, desc: 'Les fleurs préférées de Rose, bien sûr' },
  charrette: { nom: 'Charrette fleurie', beaute: 4, aime: { marche: 1, ferme: 1 }, cout: { bois: 18, etoiles: 2 }, chapitre: 11, desc: 'Au retour du marché' },
  epouvantail: { nom: 'Épouvantail', beaute: 3, aime: { champ: 2 }, cout: { ble: 16, bois: 6 }, chapitre: 12, desc: 'Il veille sur les champs' },
  statue: { nom: 'Statue', beaute: 5, aime: { paves: 1, haie: 1 }, cout: { pierre: 45, etoiles: 3 }, chapitre: 13, desc: 'Pour le milieu d’une place' },
  topiaire: { nom: 'Buis taillé', beaute: 4, aime: { chateau: 1, haie: 1 }, cout: { bois: 20, etoiles: 3 }, chapitre: 14, desc: 'Un jardin à la française' },
  cerisier: { nom: 'Cerisier en fleurs', beaute: 5, aime: { banc: 1, etang: 1 }, cout: { bois: 25, etoiles: 4 }, chapitre: 16, desc: 'Ses pétales volent au vent' },
  pique: { nom: 'Pique-nique', beaute: 4, aime: { arbre: 1, cerisier: 1, etang: 1 }, cout: { ble: 30, etoiles: 2 }, chapitre: 17, desc: 'Une nappe, un panier, un arbre' },
  arche: { nom: 'Arche fleurie', beaute: 6, aime: { rosiers: 1, haie: 1 }, cout: { bois: 35, etoiles: 5 }, chapitre: 18, desc: 'L’entrée du jardin' },
  kiosque: { nom: 'Kiosque à musique', beaute: 8, aime: { paves: 1, banc: 1 }, cout: { bois: 80, pierre: 60, etoiles: 8 }, chapitre: 19, desc: 'Concert tous les dimanches' },
  doree: { nom: 'Statue dorée', beaute: 12, aime: { paves: 1, haie: 1 }, cout: { pierre: 160, etoiles: 15 }, chapitre: 23, desc: 'En l’honneur de la bâtisseuse' },

  // Les découvertes, ère après ère (science.js)
  cadran: { nom: 'Cadran solaire', beaute: 4, aime: { academie: 1, fleurs: 1 }, cout: { pierre: 20, etoiles: 1 }, desc: 'L’heure, sans jamais le remonter' },
  montgolfiere: { nom: 'Montgolfière', beaute: 8, aime: { cerisier: 1, chateau: 1 }, cout: { bois: 120, ble: 80, etoiles: 5 }, desc: 'Elle se balance doucement au bout de sa corde' },
  rails: { nom: 'Voie ferrée', raccord: 'trait', beaute: 3, aime: { gare: 1, manufacture: 1 }, cout: { bois: 40, pierre: 40 }, desc: 'Quatre rails reliés, et un petit train y roule' },
  telegraphe: { nom: 'Télégraphe', beaute: 5, aime: { gare: 1, rails: 1 }, cout: { bois: 120, etoiles: 2 }, desc: 'Des nouvelles de très loin' },
  reverbere: { nom: 'Réverbère', beaute: 6, aime: { paves: 1, cinema: 1 }, cout: { pierre: 200, etoiles: 3 }, desc: 'Deux globes de lumière, et une jardinière' },
  auto: { nom: 'Automobile', beaute: 8, aime: { paves: 1, maison: 1 }, cout: { pierre: 350, bois: 150, etoiles: 5 }, desc: 'La plus belle du quartier' },
  antenne: { nom: 'Antenne de radio', beaute: 9, aime: { academie: 1, village: 1 }, cout: { pierre: 500, etoiles: 6 }, desc: 'Ici Radio-Archipel !' },
  panneaux: { nom: 'Panneaux solaires', beaute: 8, aime: { maison: 1, champ: 1 }, cout: { pierre: 450, etoiles: 5 }, desc: 'Ils boivent le soleil toute la journée' },
  eolienne: { nom: 'Éolienne', beaute: 10, aime: { moulin: 2, champ: 1 }, cout: { pierre: 600, bois: 200, etoiles: 6 }, desc: 'Elle tourne au moindre souffle' },
  robot: { nom: 'Robot jardinier', beaute: 10, aime: { rosiers: 1, tulipes: 1, serre: 1 }, cout: { pierre: 600, ble: 400, etoiles: 7 }, desc: 'Il arrose, il taille, il dit bonjour' },
  bulle: { nom: 'Jardin sous bulle', beaute: 14, aime: { cerisier: 1, etang: 1 }, cout: { pierre: 800, ble: 800, etoiles: 9 }, desc: 'Un printemps qui ne finit jamais' },

  // De saison : seulement en vente pendant la leur (saisons.js)
  oeufs: { nom: 'Œufs de Pâques', beaute: 4, saison: 'printemps', aime: { fleurs: 1 }, cout: { etoiles: 2 }, chapitre: 2, desc: 'Au printemps seulement' },
  citrouilles: { nom: 'Citrouilles', beaute: 4, saison: 'automne', aime: { champ: 1 }, cout: { ble: 12, etoiles: 1 }, chapitre: 2, desc: 'En automne seulement' },
  bonhomme: { nom: 'Bonhomme de neige', beaute: 4, saison: 'hiver', aime: { maison: 1 }, cout: { etoiles: 2 }, chapitre: 2, desc: 'En hiver seulement' },
  sucres: { nom: 'Sucres d’orge', beaute: 4, saison: 'hiver', aime: { painepices: 1, maison: 1 }, cout: { ble: 10, etoiles: 2 }, chapitre: 2, desc: 'En hiver seulement' },
  courrier: { nom: 'Boîte du Père Noël', beaute: 4, saison: 'hiver', aime: { maison: 1, noel: 1 }, cout: { bois: 8, etoiles: 2 }, chapitre: 2, desc: 'En hiver seulement. Les lettres partent le soir même' },
  lutin: { nom: 'Lutin farceur', beaute: 5, saison: 'hiver', aime: { cadeaux: 1, noel: 1 }, cout: { etoiles: 3 }, chapitre: 2, desc: 'En hiver seulement. Il a caché vos moufles' },
  noel: { nom: 'Sapin décoré', beaute: 5, saison: 'hiver', aime: { maison: 1, village: 1 }, cout: { bois: 10, etoiles: 3 }, chapitre: 2, desc: 'En hiver seulement' },

  // Les cadeaux des fêtes (fetes.js) : ils ne s'achètent pas, ils se gagnent en jouant pendant la fête. e.fetes.stock : ceux qui restent à poser.
  fusees: { nom: 'Fusées du Nouvel An', beaute: 8, fete: 'nouvelan', aime: { fontaine: 1, paves: 1 }, cout: {}, desc: 'Cinq, quatre, trois, deux, un…' },
  coeur: { nom: 'Cœur de roses', beaute: 8, fete: 'valentin', aime: { banc: 1, rosiers: 1 }, cout: {}, desc: 'Des roses taillées en cœur' },
  lapin: { nom: 'Lapin en chocolat', beaute: 8, fete: 'paques', aime: { fleurs: 1, maison: 1 }, cout: {}, desc: 'Il cache des œufs partout' },
  cloche: { nom: 'Cloche de Pâques', beaute: 9, fete: 'paques', aime: { chapelle: 1, oeufs: 1 }, cout: {}, desc: 'Tout droit revenue de Rome' },
  muguet: { nom: 'Pot de muguet', beaute: 8, fete: 'muguet', aime: { maison: 1, foret: 1 }, cout: {}, desc: 'Un brin de bonheur pour l’année' },
  bouquet: { nom: 'Grand bouquet', beaute: 9, fete: 'meres', aime: { maison: 1, banc: 1 }, cout: {}, desc: 'Pour la plus gentille des mamans' },
  balancelle: { nom: 'Balancelle', beaute: 10, fete: 'meres', aime: { maison: 1, rosiers: 1 }, cout: {}, desc: 'Aujourd’hui, on se repose !' },
  gramophone: { nom: 'Gramophone', beaute: 9, fete: 'musique', aime: { kiosque: 2, theatre: 1 }, cout: {}, desc: 'On entend sa musique jusqu’au port' },
  fanions: { nom: 'Mât tricolore', beaute: 8, fete: 'quatorze', aime: { village: 1, paves: 1 }, cout: {}, desc: 'Bleu, blanc, rouge, au vent du large' },
  lampions: { nom: 'Lampions du bal', beaute: 10, fete: 'quatorze', aime: { kiosque: 1, banc: 1 }, cout: {}, desc: 'Ils s’allument le soir, pour danser' },
  fantome: { nom: 'Petit fantôme', beaute: 8, fete: 'halloween', aime: { chateau: 1, citrouilles: 1 }, cout: {}, desc: 'Il dit « bouh », mais tout doucement' },
  chaudron: { nom: 'Chaudron magique', beaute: 10, fete: 'halloween', aime: { champignons: 1, foret: 1 }, cout: {}, desc: 'Ça bouillonne ! Une soupe aux orties ?' },
  traineau: { nom: 'Traîneau du Père Noël', beaute: 10, fete: 'noel', aime: { sapin: 1, bonhomme: 1 }, cout: {}, desc: 'Garé là, le temps d’un chocolat chaud' },
  cadeaux: { nom: 'Pile de cadeaux', beaute: 8, fete: 'noel', aime: { noel: 2, maison: 1 }, cout: {}, desc: 'À poser au pied d’un sapin décoré' },
  renne: { nom: 'Renne au nez rouge', beaute: 9, fete: 'noel', aime: { traineau: 2, sapin: 1 }, cout: {}, desc: 'Il se repose avant la grande nuit' },
  painepices: { nom: 'Maison en pain d’épices', beaute: 10, fete: 'noel', aime: { noel: 1, maison: 1 }, cout: {}, desc: 'Ne léchez pas les murs !' },
  cassenoisette: { nom: 'Casse-noisette', beaute: 9, fete: 'noel', aime: { theatre: 1, noel: 1 }, cout: {}, desc: 'Il monte la garde devant les cadeaux' },
  bouleneige: { nom: 'Boule à neige', beaute: 10, fete: 'noel', aime: { bonhomme: 1, paves: 1 }, cout: {}, desc: 'Tout un village sous le verre' },
  trainnoel: { nom: 'Petit train de Noël', beaute: 10, fete: 'noel', aime: { gare: 1, cadeaux: 1 }, cout: {}, desc: 'Il livre les paquets, sans jamais dérailler' },
  cheminee: { nom: 'Cheminée de Noël', beaute: 9, fete: 'noel', aime: { noel: 1, maison: 1 }, cout: {}, desc: 'Les chaussettes sont déjà accrochées' },

  // Les remerciements du musée (nature.js) : un par salle remplie. Ils se rangent dans la même réserve que les cadeaux des fêtes.
  aquarium: { nom: 'Grand aquarium', beaute: 14, musee: 'poisson', aime: { musee: 2, port: 1 }, cout: {}, desc: 'Tous les poissons de l’archipel y ont leur place' },
  trophee: { nom: 'Trophée de pêche', beaute: 22, musee: 'poisson', aime: { aquarium: 2, port: 2, musee: 1 }, cout: {}, desc: 'Cinquante poissons différents : chapeau !' },
  voliere: { nom: 'Serre aux papillons', beaute: 14, musee: 'papillon', aime: { musee: 2, fleurs: 1 }, cout: {}, desc: 'Ils entrent et sortent comme ils veulent' },
  corbeille: { nom: 'Corbeille d’abondance', beaute: 14, musee: 'jardin', aime: { potager: 2, marche: 1 }, cout: {}, desc: 'Tout ce que le jardin a donné de meilleur' },
  chevalet: { nom: 'Chevalet du maître', beaute: 14, musee: 'tableau', aime: { musee: 2, atelier: 1 }, cout: {}, desc: 'Il attend votre prochain chef-d’œuvre' },
  palette: { nom: 'Palette d’or', beaute: 22, musee: 'tableau', aime: { musee: 2, chevalet: 2 }, cout: {}, desc: 'Cent tableaux terminés : une vraie collection' },
};

/** À chaque niveau de l'île, une nouvelle décoration : de la deuxième à la dernière, dans l'ordre. */
const PAR_NIVEAU = [
  ['pots', 'Pots fleuris', 2, { maison: 1 }, { bois: 2, etoiles: 1 }, 'Un peu de couleur devant la porte'],
  ['boite', 'Boîte aux lettres', 2, { maison: 1 }, { bois: 4 }, 'Le facteur passe tous les matins'],
  ['nichoir', 'Nichoir', 2, { arbre: 1, foret: 1 }, { bois: 5 }, 'Une mésange y a déjà posé ses valises'],
  ['parasol', 'Table et parasol', 3, { maison: 1, salon: 1 }, { bois: 6, etoiles: 1 }, 'Pour le café du matin'],
  ['moulinet', 'Moulin à vent', 3, { fleurs: 1, potager: 1 }, { etoiles: 2 }, 'Il tourne, il tourne, dès qu’il y a du vent'],
  ['brouette', 'Brouette fleurie', 3, { potager: 2, ferme: 1 }, { bois: 10, etoiles: 1 }, 'Elle ne sert plus, mais elle est si jolie'],
  ['vasque', 'Bain d’oiseaux', 4, { nichoir: 1, fleurs: 1 }, { pierre: 14, etoiles: 1 }, 'Les merles y font leur toilette'],
  ['nain', 'Nain de jardin', 3, { champignons: 1, potager: 1 }, { pierre: 10, etoiles: 2 }, 'Il sourit même quand il pleut'],
  ['balancoire', 'Balançoire', 4, { maison: 1, arbre: 1 }, { bois: 20, etoiles: 2 }, 'Pour les enfants… et les grands enfants'],
  ['tonnelle', 'Tonnelle de glycine', 5, { banc: 1, rosiers: 1 }, { bois: 26, etoiles: 3 }, 'Il fait bon lire dessous'],
  ['mare', 'Famille de canards', 6, { nenuphars: 1, pont: 1 }, { etoiles: 3 }, 'À poser sur un étang : ils sont chez eux', 'etang'],
  ['coq', 'Girouette', 4, { ferme: 1, moulin: 1 }, { pierre: 24, etoiles: 2 }, 'Le coq sait toujours d’où vient le vent'],
  ['toboggan', 'Toboggan', 5, { balancoire: 1, village: 1 }, { bois: 34, etoiles: 3 }, 'On remonte par l’échelle, pas par la glissière !'],
  ['hamac', 'Hamac', 5, { arbre: 1, maison: 1 }, { bois: 30, ble: 20, etoiles: 2 }, 'L’heure de la sieste est sacrée'],
  ['feu', 'Feu de camp', 5, { foret: 1, sapin: 1 }, { bois: 40, etoiles: 2 }, 'Il s’allume le soir, pour les histoires'],
  ['lavande', 'Carré de lavande', 6, { ruche: 2, chapelle: 1 }, { ble: 30, etoiles: 4 }, 'On l’entend bourdonner de loin'],
  ['tournesols', 'Tournesols', 6, { champ: 1, ferme: 1 }, { ble: 40, etoiles: 4 }, 'Trois grands soleils de plus'],
  ['transat', 'Transat', 6, { parasol: 1, port: 1 }, { bois: 50, etoiles: 3 }, 'Face à la mer, un jus de fruits à la main'],
  ['jet', 'Jet d’eau', 9, { nenuphars: 1, paves: 1 }, { pierre: 70, etoiles: 5 }, 'À poser sur un étang : il danse', 'etang'],
  ['barque', 'Petite barque', 8, { pont: 1, nenuphars: 1 }, { bois: 70, etoiles: 4 }, 'À poser sur un étang, pour la promenade', 'etang'],
  ['velo', 'Vélo fleuri', 7, { chemin: 1, paves: 1 }, { pierre: 80, etoiles: 5 }, 'Le panier est toujours plein de fleurs'],
  ['niche', 'Niche de Noisette', 7, { maison: 1, ferme: 1 }, { bois: 90, etoiles: 5 }, 'Elle aboie peu, et remue beaucoup la queue'],
  ['lessive', 'Étendoir à linge', 7, { maison: 1, puits: 1 }, { bois: 100, etoiles: 4 }, 'Ça sent bon le propre et le soleil'],
  ['sable', 'Château de sable', 8, { port: 2, transat: 1 }, { pierre: 110, etoiles: 5 }, 'Celui-ci résiste à toutes les marées'],
  ['horloge', 'Horloge de la place', 9, { paves: 1, marche: 1 }, { pierre: 140, etoiles: 6 }, 'Toujours à l’heure, ou presque'],
  ['manege', 'Manège', 11, { paves: 1, village: 1 }, { bois: 180, pierre: 120, etoiles: 8 }, 'Un tour de plus, s’il vous plaît !'],
  ['cabane', 'Cabane dans l’arbre', 10, { foret: 1, balancoire: 1 }, { bois: 240, etoiles: 7 }, 'Mot de passe obligatoire'],
  ['palmier', 'Palmier', 9, { port: 1, transat: 1 }, { bois: 200, etoiles: 6 }, 'Un petit air de vacances'],
  ['chatpierre', 'Statue de Biscuit', 10, { maison: 1, haie: 1 }, { pierre: 260, etoiles: 7 }, 'Le chat de Rose a enfin sa statue'],
  ['paon', 'Paon', 11, { chateau: 1, topiaire: 1 }, { ble: 280, etoiles: 8 }, 'Il fait la roue dès qu’on le regarde'],
  ['longuevue', 'Longue-vue', 11, { academie: 1, port: 1 }, { pierre: 300, etoiles: 8 }, 'Pour les bateaux le jour, et les étoiles la nuit'],
  ['lanternes', 'Arbre aux lanternes', 12, { banc: 1, kiosque: 1 }, { bois: 340, etoiles: 9 }, 'Il s’illumine à la tombée du jour'],
  ['fontaine2', 'Fontaine royale', 14, { paves: 1, chateau: 1 }, { pierre: 480, etoiles: 11 }, 'Trois étages d’eau qui chante'],
  ['roue', 'Grande roue', 15, { manege: 2, port: 1 }, { bois: 420, pierre: 420, etoiles: 12 }, 'De là-haut, on voit tout l’archipel'],
  ['minuscule', 'Petit phare', 14, { port: 1, sable: 1 }, { pierre: 560, etoiles: 12 }, 'Le petit frère du Grand Phare'],
  ['rose', 'Statue de Rose', 16, { rosiers: 2, haie: 1 }, { pierre: 700, etoiles: 14 }, 'Elle dit que c’est trop, mais elle est ravie'],
  ['etoiles', 'Arbre aux étoiles', 17, { planetarium: 1, longuevue: 1 }, { bois: 800, etoiles: 15 }, 'On y accroche ses vœux'],
  ['licorne', 'Licorne', 20, { cerisier: 1, etoiles: 1 }, { ble: 900, etoiles: 18 }, 'Oui, une vraie. Mais chut !'],
];
/** Ces décorations-là, du niveau 2 au dernier. */
export const DECORS_NIVEAU = PAR_NIVEAU.map(([id]) => id);
PAR_NIVEAU.forEach(([id, nom, beaute, aime, cout, desc, sur], i) => { DECORS[id] = { nom, beaute, aime, cout, desc, niveau: i + 2, ...(sur ? { sur } : {}) }; });
/** Un cadeau (d'une fête ou du musée) : il ne s'achète pas, il se gagne. */
export const estCadeau = (type) => Boolean(DECORS[type]?.fete || DECORS[type]?.musee);
export const ORDRE_DECORS = [
  'chemin', 'barriere', 'fleurs', 'buisson', 'arbre', 'noel', 'bonhomme', 'lutin', 'courrier', 'sucres', 'oeufs', 'citrouilles', 'automne', 'sapin', 'champignons', 'ruche', 'puits', 'panneau',
  'banc', 'tulipes', 'pont', 'nenuphars', 'lampadaire', 'paves', 'haie', 'rosiers', 'muret', 'charrette', 'epouvantail', 'statue',
  'topiaire', 'cerisier', 'pique', 'arche', 'kiosque', 'doree',
  ...DECORS_NIVEAU,
  'cadran', 'montgolfiere', 'rails', 'telegraphe', 'reverbere', 'auto', 'antenne', 'panneaux', 'eolienne', 'robot', 'bulle',
  'fusees', 'coeur', 'lapin', 'cloche', 'muguet', 'bouquet', 'balancelle', 'gramophone', 'fanions', 'lampions', 'fantome', 'chaudron', 'traineau', 'cadeaux',
  'renne', 'painepices', 'cassenoisette', 'bouleneige', 'trainnoel', 'cheminee',
  'aquarium', 'trophee', 'voliere', 'corbeille', 'chevalet', 'palette',
];
/** Le rayon « Chemins » : tout ce qui se pose à la suite (et le pont, qui les prolonge). On en garde un en main après l'avoir posé, pas les décorations. */
export const seSuivent = (type) => Boolean(DECORS[type]?.raccord);
export const CHEMINS = ['chemin', 'barriere', 'pont', 'paves', 'haie', 'muret', 'rails'];
/** Le rayon « Décorations », par familles. Une nouvelle décoration va dans l'une d'elles (testé). */
export const FAMILLES = [
  { nom: 'Le jardin', types: ['fleurs', 'buisson', 'pots', 'champignons', 'tulipes', 'rosiers', 'lavande', 'tournesols', 'brouette', 'charrette', 'topiaire', 'arche', 'tonnelle', 'epouvantail', 'nain'] },
  { nom: 'Les arbres', types: ['arbre', 'automne', 'sapin', 'cerisier', 'palmier', 'cabane', 'lanternes', 'etoiles'] },
  { nom: 'Les animaux', types: ['ruche', 'nichoir', 'vasque', 'niche', 'paon', 'licorne'] },
  { nom: 'Sur l’étang', types: ['nenuphars', 'mare', 'barque', 'jet'] },
  { nom: 'Au village', types: ['puits', 'panneau', 'boite', 'banc', 'lampadaire', 'reverbere', 'velo', 'lessive', 'coq', 'horloge', 'kiosque', 'statue', 'chatpierre', 'rose', 'doree', 'fontaine2', 'minuscule'] },
  { nom: 'Pour s’amuser', types: ['pique', 'parasol', 'transat', 'hamac', 'moulinet', 'balancoire', 'toboggan', 'feu', 'sable', 'longuevue', 'manege', 'roue'] },
  { nom: 'Les inventions', types: ['cadran', 'montgolfiere', 'telegraphe', 'auto', 'antenne', 'panneaux', 'eolienne', 'robot', 'bulle'] },
  { nom: 'Saisons, fêtes et cadeaux', types: ORDRE_DECORS.filter((t) => DECORS[t].saison || estCadeau(t)) },
];
/** Dans quel onglet de « Construire » se trouve un bâtiment ou une décoration. */
export const rayonDe = (type) => (BATIMENTS[type] ? 'batiments' : CHEMINS.includes(type) ? 'chemins' : 'decors');
/** Les couleurs de toit : gratuites, on en change quand on veut. chapitre : quand elles arrivent. */
export const TEINTES = {
  '': { nom: 'D’origine', chapitre: 1, couleur: '#b4705a' },
  bleu: { nom: 'Bleu ardoise', chapitre: 6, couleur: '#5b83ad' },
  vert: { nom: 'Vert mousse', chapitre: 10, couleur: '#6d9150' },
  corail: { nom: 'Corail', chapitre: 13, couleur: '#e0795c' },
  lavande: { nom: 'Lavande', chapitre: 17, couleur: '#8d7bb8' },
  or: { nom: 'Or', chapitre: 22, couleur: '#e6b83c' },
};
/** Les bâtiments dont le toit peut changer de couleur. */
export const TEINTABLES = ['hameau', 'maison', 'ferme', 'village', 'port', 'chateau', 'moulin', 'marche', 'salon', 'theatre'];

/** Aménagements du terrain : durée (minutes), coût, gain, et terrain obtenu. */
export const AMENAGEMENTS = {
  abattre: { nom: 'Abattre la forêt', de: 'foret', vers: 'herbe', minutes: 0.33, gain: { bois: 6 }, cout: {}, desc: 'Donne du bois, libère la place' },
  casser: { nom: 'Casser les rochers', de: 'montagne', vers: 'herbe', minutes: 0.66, gain: { pierre: 8 }, cout: {}, desc: 'Donne de la pierre, libère la place' },
  planter: { nom: 'Planter des arbres', de: 'herbe', vers: 'foret', minutes: 3, gain: {}, cout: { bois: 1 }, desc: 'Une forêt pousse en quelques minutes' },
  rochers: { nom: 'Apporter des rochers', bouton: 'Rochers', de: 'herbe', vers: 'montagne', minutes: 1, gain: {}, cout: { bois: 10, ble: 10 }, desc: 'De quoi installer une carrière à côté' },
  creuser: { nom: 'Creuser un étang', de: 'herbe', vers: 'etang', minutes: 0.5, gain: {}, cout: { etoiles: 2 }, desc: 'Un étang embellit ses voisins' },
  combler: { nom: 'Combler l’étang', de: 'etang', vers: 'herbe', minutes: 0.25, gain: {}, cout: {}, desc: 'Rend la case constructible' },
  debroussailler: { nom: 'Débroussailler', de: 'buisson', vers: 'herbe', minutes: 0.15, gain: { bois: 3 }, cout: {}, desc: 'Un peu de bois, et la place est libre' },
  cailloux: { nom: 'Ramasser les cailloux', de: 'caillou', vers: 'herbe', minutes: 0.15, gain: { pierre: 3 }, cout: {}, desc: 'Un peu de pierre, et la place est libre' },
};
export const ORDRE_AMENAGEMENTS = ['abattre', 'casser', 'planter', 'rochers', 'creuser', 'combler', 'debroussailler', 'cailloux'];
/** Ce qui repousse tout seul sur l'herbe libre (comme les arbustes des jeux de construction) : vite enlevé, un peu de ressources. */
export const OBSTACLES = ['buisson', 'caillou'];
export const INTERVALLE_POUSSE = 3 * 60 * MINUTE;
export const MAX_OBSTACLES = 3; // par île
/** Beauté apportée par certains terrains. */
const BEAUTE_TERRAIN = { etang: 3 };

export const PLAFOND_PAR_NIVEAU = 15; // stock maximal d'un bâtiment producteur, par niveau : il se remplit en une heure et demie à deux heures et demie
/** Une réserve lente (étoiles, pièces, savoir) n'attend pas d'être pleine : au bout de ce temps, ce qu'il y a est bon à prendre. */
export const ATTENTE_RECOLTE = 8 * 60 * MINUTE;
export const BATISSEURS_DEPART = 2; // chantiers menés en même temps (les aménagements n'en demandent pas)
export const PRIX_BATISSEURS = [15, 30]; // en étoiles : le 3e, puis le 4e bâtisseur
export const INTERVALLE_TRESOR = 40 * MINUTE; // une bouteille s'échoue sur la plage de temps en temps

// ---------- Outils de cases ----------

export const cle = (x, y) => `${x},${y}`;
export const coord = (k) => k.split(',').map(Number);
const VOISINS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const voisinsDe = (x, y) => VOISINS.map(([dx, dy]) => [x + dx, y + dy]);

export const estTerre = (ile, x, y) => Boolean(ile.terre?.[cle(x, y)]);
/** Case d'eau collée à l'île par un côté (pas seulement par un coin) : on peut y construire un port. */
export const estCote = (ile, x, y) => !estTerre(ile, x, y) && voisinsDe(x, y).some(([vx, vy]) => estTerre(ile, vx, vy));
export const nbTerres = (ile) => Object.keys(ile.terre).length;
/** Recalcule le rectangle qui contient la terre (utile pour parcourir l'île). */
export function majExt(ile) {
  const pts = Object.keys(ile.terre).map(coord);
  ile.ext = {
    x0: Math.min(...pts.map((p) => p[0])), y0: Math.min(...pts.map((p) => p[1])),
    x1: Math.max(...pts.map((p) => p[0])), y1: Math.max(...pts.map((p) => p[1])),
  };
  return ile;
}
export const terrainDe = (ile, x, y) => (estTerre(ile, x, y) ? ile.terrain[cle(x, y)] || 'herbe' : 'eau');

/** Ce qu'il y a sur une case pour les voisins : le bâtiment / décor (s'il est fini), sinon le terrain. */
function contenu(ile, x, y) {
  const c = ile.cases[cle(x, y)];
  if (c && c.niveau > 0) return c.type;
  return terrainDe(ile, x, y);
}

const somme = (a, b) => { const r = { ...a }; for (const [k, v] of Object.entries(b || {})) r[k] = (r[k] || 0) + v; return r; };

// ---------- Création, migration ----------

/** Place forêts, rochers, buissons et cailloux sur la terre d'une île neuve. */
function semer(terre, alea) {
  const terrain = {};
  const nbForets = Math.round(terre.length * 0.16), nbMontagnes = Math.max(1, Math.round(terre.length * 0.06));
  const types = [...Array(nbForets).fill('foret'), ...Array(nbMontagnes).fill('montagne'), 'buisson', 'buisson', 'caillou'];
  for (const type of types) {
    const libres = terre.filter((c) => !terrain[c]);
    terrain[libres[Math.floor(alea() * libres.length)]] = type;
  }
  return terrain;
}

/**
 * Une forme d'île naturelle : on part du centre et l'on ajoute des cases au bord, en préférant celles qui ont
 * déjà plusieurs voisines de terre (la forme reste ronde et pleine), avec un peu de hasard pour les caps et les anses.
 */
export function formeOrganique(l, h, surface, alea) {
  const terre = new Set([cle(Math.ceil(l / 2), Math.ceil(h / 2))]);
  const dedans = (x, y) => x >= 1 && x <= l && y >= 1 && y <= h;
  while (terre.size < surface) {
    const candidats = new Map();
    for (const k of terre) {
      for (const [x, y] of voisinsDe(...coord(k))) {
        if (!dedans(x, y) || terre.has(cle(x, y))) continue;
        const voisines = voisinsDe(x, y).filter(([a, b]) => terre.has(cle(a, b))).length;
        candidats.set(cle(x, y), voisines ** 3 + alea() * 1.6);
      }
    }
    if (!candidats.size) break;
    // tirage au sort pondéré par le poids de chaque case
    const total = [...candidats.values()].reduce((s, v) => s + v, 0);
    let r = alea() * total;
    for (const [k, poids] of candidats) { r -= poids; if (r <= 0) { terre.add(k); break; } }
  }
  // pas de lac fermé au milieu : l'eau entourée de terre devient de la terre
  const dehors = new Set(), file = [];
  for (let y = 0; y <= h + 1; y++) for (let x = 0; x <= l + 1; x++) if (!dedans(x, y)) { dehors.add(cle(x, y)); file.push([x, y]); }
  while (file.length) {
    const [x, y] = file.shift();
    for (const [a, b] of voisinsDe(x, y)) {
      const k = cle(a, b);
      if (a < 0 || b < 0 || a > l + 1 || b > h + 1 || dehors.has(k) || terre.has(k)) continue;
      dehors.add(k);
      file.push([a, b]);
    }
  }
  for (let y = 1; y <= h; y++) for (let x = 1; x <= l; x++) if (!dehors.has(cle(x, y))) terre.add(cle(x, y));
  return [...terre];
}

function ileNeuve(n) {
  const { l, h, surface } = ILES[n];
  const alea = aleaGraine(1000 + n * 77);
  const terre = formeOrganique(l, h, surface, alea);
  const ile = { terre: Object.fromEntries(terre.map((k) => [k, 1])), terrain: semer(terre, alea), cases: {}, travaux: {} };
  majExt(ile);
  ile.centre = { x: (l + 1) / 2, y: (h + 1) / 2 };
  return ile;
}

/** Une île rectangulaire (les anciennes sauvegardes) : la terre couvre tout le rectangle. */
function ileRectangle(ext) {
  const terre = {};
  for (let y = ext.y0; y <= ext.y1; y++) for (let x = ext.x0; x <= ext.x1; x++) terre[cle(x, y)] = 1;
  return { terre, ext: { ...ext }, centre: { x: (ext.x0 + ext.x1) / 2, y: (ext.y0 + ext.y1) / 2 } };
}

export function etatVide() {
  return { version: 3, active: 0, ressources: { bois: 0, pierre: 0, ble: 0 }, iles: ILES.map((_, n) => ileNeuve(n)), campagne: campagneNeuve(), science: scienceNeuve(), premieres: [], fetes: fetesNeuves(), nature: natureNeuve(), meteo: meteoNeuve(), services: servicesNeufs() };
}
/** L'état de la campagne (voir campagne.js) : le chapitre en cours, ce qui a été compté, et le compte au début du chapitre. */
export const campagneNeuve = () => ({ chapitre: 1, compteurs: {}, base: {}, livre: {}, jeux: {}, dernierJour: null });
/** Une sauvegarde d'avant la campagne : elle commence au chapitre 1, mais garde tout ce qui était déjà ouvert. */
function completer(e) {
  while (e.iles.length < ILES.length) e.iles.push(ileNeuve(e.iles.length));
  if (!e.science) e.science = scienceNeuve();
  e.premieres ||= [...new Set(e.iles.flatMap((ile) => Object.values(ile.cases).filter((c) => c.niveau > 0).map((c) => c.type)))]; // déjà bâtis : déjà vus
  e.fetes = { ...fetesNeuves(), ...e.fetes };
  const neuve = natureNeuve();
  e.nature = { ...neuve, ...e.nature, prises: { ...neuve.prises, ...e.nature?.prises } };
  e.meteo = { ...meteoNeuve(), ...e.meteo };
  e.services = { ...servicesNeufs(), ...e.services };
  majBonus(e);
  if (!e.campagne) {
    e.campagne = campagneNeuve();
    const b = beauteTotale(e);
    if (b > 0) e.acquises = ILES.filter((ile, n) => b >= ile.seuil || Object.keys(e.iles[n].cases).length).length;
  }
  return e;
}
export const chapitre = (e) => e.campagne?.chapitre || 1;
/** Les services du jour (services.js) : la liste du matin, combien en tout, et les parties finies de chaque jeu. */
export const servicesNeufs = () => ({ jour: null, liste: [], faits: 0, parties: {} });

/** Anciennes dimensions des îles rectangulaires (versions 1 et 2). */
const ANCIENNES = [{ l: 5, h: 4 }, { l: 6, h: 4 }, { l: 6, h: 5 }, { l: 7, h: 5 }];

/**
 * Reprend une ancienne sauvegarde.
 * - version 1 : cases numérotées dans une grille fixe, autour d'une île rectangulaire ;
 * - version 2 : îles rectangulaires. Une île où rien n'a encore été fait prend la nouvelle forme naturelle ;
 *   les autres gardent leur terre telle quelle (rien n'est perdu) et s'agrandiront case par case.
 */
export function migrer(ancien, t) {
  return completer(reprendre(ancien, t));
}
function reprendre(ancien, t) {
  if (ancien && ancien.version === 3) return ancien;
  if (ancien && ancien.version === 2) {
    const neuf = etatVide();
    ancien.iles.forEach((ile, n) => {
      if (!neuf.iles[n]) return;
      const vierge = !Object.keys(ile.cases || {}).length && !Object.keys(ile.travaux || {}).length;
      if (vierge) ancien.iles[n] = neuf.iles[n];
      else Object.assign(ile, ileRectangle(ile.ext));
    });
    ancien.version = 3;
    return ancien;
  }
  const e = etatVide();
  if (!ancien || !ancien.iles) return e;
  delete e.campagne; // (completer() la crée, en gardant les îles déjà ouvertes)
  e.active = ancien.active || 0;
  ancien.iles.forEach((ile, n) => {
    if (!ILES[n] || !Object.keys(ile.cases || {}).length) return;
    const { l, h } = ANCIENNES[n], L = l + 2;
    Object.assign(e.iles[n], ileRectangle({ x0: 1, y0: 1, x1: l, y1: h }));
    for (const k of Object.keys(e.iles[n].terrain)) if (!e.iles[n].terre[k]) delete e.iles[n].terrain[k];
    for (const [i, b] of Object.entries(ile.cases || {})) {
      const x = Number(i) % L, y = Math.floor(Number(i) / L);
      e.iles[n].cases[cle(x, y)] = { type: b.type, niveau: b.niveau, chantier: null, depuis: t };
      if (e.iles[n].terrain[cle(x, y)] && b.type !== 'port') delete e.iles[n].terrain[cle(x, y)];
    }
  });
  return e;
}

// ---------- Beauté ----------

export function pointsCase(ile, x, y) {
  const c = ile.cases[cle(x, y)], allee = DECORS[c?.sous]?.beaute || 0; // un chemin sous un bâtiment compte toujours
  if (!c || c.niveau === 0) return (BEAUTE_TERRAIN[terrainDe(ile, x, y)] || 0) + allee;
  const def = BATIMENTS[c.type] || DECORS[c.type];
  let p = allee + (BATIMENTS[c.type] ? def.base * c.niveau : def.beaute);
  for (const [vx, vy] of voisinsDe(x, y)) {
    const k = cle(vx, vy);
    p += (def.aime[contenu(ile, vx, vy)] || 0) + (bordureEn(ile, k) && def.aime[ile.cases[k].sous] || 0); // un chemin bordé reste un chemin
  }
  return p;
}

export function beauteIle(ile) {
  let s = 0;
  const vus = new Set(Object.keys(ile.cases));
  for (const k of vus) s += pointsCase(ile, ...coord(k));
  for (const [k, t] of Object.entries(ile.terrain)) if (!vus.has(k) && BEAUTE_TERRAIN[t]) s += BEAUTE_TERRAIN[t];
  return s;
}
export const beauteTotale = (e) => e.iles.reduce((s, ile) => s + beauteIle(ile), 0);
// Mode développeur : tout est débloqué (réglé par l'écran de l'île).
let toutOuvert = false;
export const ouvrirTout = (oui) => { toutOuvert = Boolean(oui); };
export const toutEstOuvert = () => toutOuvert;
export const ilesOuvertes = (e) => (toutOuvert ? ILES.length : Math.max(e.acquises || 1, ILES.filter((ile) => chapitre(e) >= ile.chapitre).length));
/** Les cadeaux d'un type (fêtes, musée) qui restent à poser. */
export const cadeauxEnReserve = (e, type) => e.fetes?.stock[type] || 0;
export function estDebloque(e, type) {
  const def = BATIMENTS[type] || DECORS[type];
  if (estCadeau(type)) return toutOuvert || cadeauxEnReserve(e, type) > 0;
  if (def.niveau) return toutOuvert || beauteTotale(e) >= SEUILS_NIVEAU[def.niveau - 2];
  const id = DECOUVERTE_DE[type];
  return toutOuvert || (beauteTotale(e) >= (def.debloque || 0) && chapitre(e) >= (def.chapitre || 1) && (!id || connait(e, id)));
}
export const teinteOuverte = (e, teinte) => toutOuvert || chapitre(e) >= TEINTES[teinte].chapitre;
/** Repeint le toit d'un bâtiment (gratuit). */
export function teindre(e, n, x, y, teinte) {
  const c = e.iles[n].cases[cle(x, y)];
  if (!c || !TEINTABLES.includes(c.type) || !TEINTES[teinte] || !teinteOuverte(e, teinte)) return false;
  if (teinte) c.teinte = teinte; else delete c.teinte;
  return true;
}
/** Victoires à un jeu (comptées par la campagne, partie après partie). */
export const victoiresA = (e, jeu) => e.campagne?.compteurs[`gagner:${jeu}`] || 0;
/**
 * Ce qui manque, à part le prix, pour atteindre ce niveau : null si rien, sinon { chapitre } (les plans du
 * Gardien), { jeu, victoires, faites } (les maisons de jeux), { ere } (les niveaux 6 à 8), ou { decouvertes, ere } (la
 * Maison des savants : tout découvrir dans une ère avant de passer à la suivante).
 */
export function verrouNiveau(e, type, vers) {
  if (toutOuvert) return null;
  const def = BATIMENTS[type], ch = CHAPITRE_NIVEAU[vers];
  if (type === 'academie') {
    if (vers === 1 || !ERES[vers]) return null;
    const reste = restantes(e, vers - 1).length;
    if (reste) return { decouvertes: reste, ere: vers - 1 };
    return chapitre(e) < ERES[vers].chapitre ? { chapitre: ERES[vers].chapitre } : null;
  }
  if (ere(e) < ereDuNiveau(vers)) return { ere: ereDuNiveau(vers) };
  if (ch && chapitre(e) < ch && !(type === 'village' || type === 'atelier' ? vers === 4 : false)) return { chapitre: ch };
  if (def.jeu && victoiresA(e, def.jeu) < VICTOIRES_NIVEAU[vers - 1]) return { jeu: def.jeu, victoires: VICTOIRES_NIVEAU[vers - 1], faites: victoiresA(e, def.jeu) };
  return null;
}

/** Le prochain seuil de beauté qui débloque quelque chose : { seuil, texte } ou null. */
export function prochainPalier(e) {
  const b = beauteTotale(e), p = paliers().find((x) => x.seuil > b);
  return p ? { seuil: p.seuil, texte: p.nom } : null;
}

/** Points de beauté gagnés si l'on pose `type` en (x, y), voisins compris. */
export function apercu(ile, x, y, type) {
  if (!peutPoser(ile, x, y, type)) return null;
  const avant = beauteAutour(ile, x, y);
  return alEssai(ile, cle(x, y), { type, niveau: 1, sous: alleeEn(ile, cle(x, y)) }, () => beauteAutour(ile, x, y)) - avant;
}
/** Une case ne change que ses points et ceux de ses voisines : inutile de recompter toute l'île pour chaque case proposée. */
const beauteAutour = (ile, x, y) => pointsCase(ile, x, y) + voisinsDe(x, y).reduce((s, [a, b]) => s + pointsCase(ile, a, b), 0);
/** Ce que donnerait `f` si `c` était posé sur la case `k` ; puis tout est remis comme avant. */
export function alEssai(ile, k, c, f) {
  const avant = ile.cases[k];
  ile.cases[k] = c;
  const r = f();
  if (avant) ile.cases[k] = avant; else delete ile.cases[k];
  return r;
}

// ---------- Habitants ----------

export function habitants(e) {
  let n = 0;
  for (const ile of e.iles) for (const c of Object.values(ile.cases)) {
    const def = BATIMENTS[c.type];
    if (def && c.niveau > 0) n += def.habitants * c.niveau;
  }
  return n;
}

// ---------- Paiement ----------

/** A-t-on de quoi payer ? `etoiles` : le solde d'étoiles (géré ailleurs). */
export function peutPayer(e, etoiles, cout) {
  if ((cout.etoiles || 0) > etoiles) return false;
  return RESSOURCES.every((r) => (cout[r] || 0) <= (e.ressources[r] || 0));
}
/** Ce qui manque pour payer (objet vide si rien). */
export function manque(e, etoiles, cout) {
  const m = {};
  if ((cout.etoiles || 0) > etoiles) m.etoiles = cout.etoiles - etoiles;
  for (const r of RESSOURCES) if ((cout[r] || 0) > (e.ressources[r] || 0)) m[r] = cout[r] - (e.ressources[r] || 0);
  return m;
}
/** Retire les ressources du coût (les étoiles sont retirées par `payerEtoiles`). */
function payer(e, cout, payerEtoiles) {
  if (cout.etoiles && !payerEtoiles(cout.etoiles)) return false;
  for (const r of RESSOURCES) e.ressources[r] -= cout[r] || 0;
  return true;
}

// ---------- Bâtisseurs ----------

export const batisseurs = (e) => e.batisseurs || BATISSEURS_DEPART;
/** Les chantiers en cours sur toutes les îles : { n, cle, fin }, le plus proche de la fin d'abord. */
export function chantiers(e) {
  const out = [];
  e.iles.forEach((ile, n) => {
    for (const [k, c] of Object.entries(ile.cases)) if (c.chantier) out.push({ n, cle: k, fin: c.chantier.fin });
  });
  return out.sort((a, b) => a.fin - b.fin);
}
export const batisseursLibres = (e) => Math.max(0, batisseurs(e) - chantiers(e).length);
/** Prix (en étoiles) du prochain bâtisseur, ou null s'il y en a déjà le plus possible. */
export const prixBatisseur = (e) => PRIX_BATISSEURS[batisseurs(e) - BATISSEURS_DEPART] ?? null;
export function engagerBatisseur(e, payerEtoiles) {
  const prix = prixBatisseur(e);
  if (prix === null) return { ok: false, raison: 'max' };
  if (!payerEtoiles(prix)) return { ok: false, raison: 'cout', manque: { etoiles: prix } };
  e.batisseurs = batisseurs(e) + 1;
  return { ok: true };
}

// ---------- Construire ----------

// Un chemin ne gêne pas : on bâtit (ou on décore) dessus. Il reste sous le bâtiment, dans `sous`, toujours relié à ses
// voisins, et reparaît quand on déplace ou retire ce qui le couvre. Sa beauté compte toujours.
export const estAllee = (type) => DECORS[type]?.raccord === 'sol';
/** Le chemin d'une case ('chemin', 'paves'), à découvert ou sous un bâtiment ; sinon null. */
export const alleeEn = (ile, k) => { const c = ile.cases[k]; return (estAllee(c?.type) ? c.type : c?.sous) || null; };
// Barrières, haies et murets se posent sur un chemin : ils en suivent les bords et laissent le passage libre.
export const BORDURES = ['barriere', 'haie', 'muret'];
/** Ce qui borde le chemin de cette case ('barriere', 'haie', 'muret'), ou null. */
export const bordureEn = (ile, k) => { const c = ile.cases[k]; return c?.sous && BORDURES.includes(c.type) ? c.type : null; };
/** On passe d'un chemin à cette case : un autre chemin, un bâtiment, un pont, une voie ferrée, une arche. */
export const passage = (ile, k) => { const c = ile.cases[k]; return Boolean(c && (alleeEn(ile, k) || BATIMENTS[c.type] || ['pont', 'rails', 'arche'].includes(c.type))); };
/**
 * Les côtés fermés d'une case de chemin bordée : { n, s, e, o }, ou null si rien ne la borde.
 * Le bout d'un chemin reste ouvert : on ne ferme que les côtés, de part et d'autre du passage.
 */
export function bordsFermes(ile, x, y) {
  if (!bordureEn(ile, cle(x, y))) return null;
  const o = { n: passage(ile, cle(x, y - 1)), s: passage(ile, cle(x, y + 1)), e: passage(ile, cle(x + 1, y)), o: passage(ile, cle(x - 1, y)) };
  const ouverts = Object.keys(o).filter((c) => o[c]);
  if (!ouverts.length) o.e = o.o = true;
  if (ouverts.length === 1) o[{ n: 's', s: 'n', e: 'o', o: 'e' }[ouverts[0]]] = true;
  return { n: !o.n, s: !o.s, e: !o.e, o: !o.o };
}
// Un lampadaire, un banc, un arbre… posé sur un chemin se range au bord : on continue de passer. (Une statue, une fontaine,
// un kiosque restent au milieu, comme sur une place ; et l'on passe sous l'arche.)
const AU_BORD = new Set(['lampadaire', 'reverbere', 'banc', 'panneau', 'boite', 'nichoir', 'pots', 'vasque', 'topiaire', 'nain', 'moulinet', 'telegraphe', 'coq', 'epouvantail', 'muguet',
  'longuevue', 'antenne', 'chevalet', 'parasol', 'ruche', 'champignons', 'buisson', 'arbre', 'automne', 'sapin', 'cerisier', 'palmier', 'lanternes', 'etoiles']);
/** Les places qu'on choisit soi-même (« Décaler », voir vues.js) : au milieu, à gauche, à droite, derrière, devant. */
export const CALES = { c: null, o: { dx: -5, dy: 0 }, e: { dx: 5, dy: 0 }, n: { dx: 0, dy: -5 }, s: { dx: 0, dy: 4 } };
/** De combien décaler, en pixels, ce qui est posé sur cette case : { dx, dy }, ou null s'il reste au milieu. */
export function auBord(ile, x, y) {
  const c = ile.cases[cle(x, y)];
  if (c?.cale in CALES) return CALES[c.cale];
  if (!c?.sous || !AU_BORD.has(c.type)) return null;
  const [n, s, e, o] = [[x, y - 1], [x, y + 1], [x + 1, y], [x - 1, y]].map(([a, b]) => passage(ile, cle(a, b)));
  if ((n && s && e && o) || !(n || s || e || o)) return null; // un carrefour, une place, une case toute seule
  const cotes = [[1, !e, x + 1], [-1, !o, x - 1]].filter(([, ferme]) => ferme);
  const [cote] = cotes.find(([, , a]) => !ile.cases[cle(a, y)]) || cotes[0] || [0]; // de préférence là où il n'y a rien à côté
  if ((e || o) && !s) return { dx: n ? cote * 5 : 0, dy: 1 }; // le chemin passe derrière
  return { dx: cote * 6, dy: 0 };
}
/** On circule encore sur ce chemin ? (rien dessus, une bordure, ou un décor rangé au bord ; et sous l'arche) */
export const passeEncore = (ile, x, y) => { const c = ile.cases[cle(x, y)]; return Boolean(c?.sous && (bordureEn(ile, cle(x, y)) || c.type === 'arche' || auBord(ile, x, y))); };
function poserSur(ile, k, c) {
  const allee = alleeEn(ile, k);
  if (allee) c.sous = allee; else delete c.sous;
  ile.cases[k] = c;
}
function enlever(ile, k) {
  const { sous } = ile.cases[k];
  if (sous) ile.cases[k] = { type: sous, niveau: 1, chantier: null }; else delete ile.cases[k];
}

export function peutPoser(ile, x, y, type) {
  const dessous = ile.cases[cle(x, y)];
  if (ile.travaux[cle(x, y)] || (dessous && (!estAllee(dessous.type) || (DECORS[type]?.raccord && !BORDURES.includes(type))))) return false;
  if (type === 'barriere' && !dessous) return false; // toujours au bord d'un chemin
  if (BATIMENTS[type]?.cote) return estCote(ile, x, y);
  return estTerre(ile, x, y) && terrainDe(ile, x, y) === (DECORS[type]?.sur || 'herbe');
}

/** Quelques minutes pour les premiers niveaux, puis de vrais grands travaux (qu'une partie gagnée fait avancer). */
export function dureeChantier(type, versNiveau, e = null) {
  return Math.round(dureeBrute(type, versNiveau) / (1 + (e ? bonus(e, 'chantier') : 0)));
}
function dureeBrute(type, versNiveau) {
  const d = BATIMENTS[type].duree;
  if (type === 'academie') return [1, 30, 90, 150, 210, 240][versNiveau - 1] * MINUTE;
  if (versNiveau > 5) return Math.max(40, d * (20 * versNiveau - 60)) * MINUTE;
  if (versNiveau === 5) return Math.max(30, d * 40) * MINUTE;
  if (versNiveau === 4 && BATIMENTS[type].cout[3].etoiles >= 10 && type !== 'atelier') return Math.max(8, d * 12) * MINUTE;
  return d * (1 + (versNiveau - 1) * 0.5) * MINUTE;
}
/** Une partie gagnée fait avancer les chantiers en cours. Renvoie le nombre de chantiers concernés. */
export function avancerChantiers(e, minutes, t) {
  let n = 0;
  if (!(minutes > 0)) return 0;
  for (const { n: i, cle: k, fin } of chantiers(e)) {
    if (fin <= t) continue;
    e.iles[i].cases[k].chantier.fin = Math.max(t, fin - minutes * MINUTE);
    n++;
  }
  return n;
}

/** Pose un bâtiment : un chantier démarre. */
/** Un bâtiment de ce type existe-t-il déjà (même en chantier) sur l'archipel ? */
export const dejaConstruit = (e, type) => e.iles.some((ile) => Object.values(ile.cases).some((c) => c.type === type));

export function construire(e, n, x, y, type, etoiles, payerEtoiles, t) {
  const ile = e.iles[n], def = BATIMENTS[type];
  if (!estDebloque(e, type)) return { ok: false, raison: 'pas-debloque' };
  if (!peutPoser(ile, x, y, type)) return { ok: false, raison: 'case' };
  if (def.unique && dejaConstruit(e, type)) return { ok: false, raison: 'unique' };
  const verrou = verrouNiveau(e, type, 1);
  if (verrou) return { ok: false, raison: 'verrou', verrou };
  if (!batisseursLibres(e)) return { ok: false, raison: 'batisseurs' };
  if (!peutPayer(e, etoiles, def.cout[0])) return { ok: false, raison: 'cout', manque: manque(e, etoiles, def.cout[0]) };
  if (!payer(e, def.cout[0], payerEtoiles)) return { ok: false, raison: 'cout' };
  poserSur(ile, cle(x, y), { type, niveau: 0, chantier: { debut: t, fin: t + dureeChantier(type, 1, e), vers: 1 }, depuis: t });
  return { ok: true };
}

export const niveauMax = (type) => BATIMENTS[type].cout.length;

/** Agrandit un bâtiment : un chantier démarre (le bâtiment continue de produire pendant ce temps). */
export function ameliorer(e, n, x, y, etoiles, payerEtoiles, t) {
  const c = e.iles[n].cases[cle(x, y)];
  if (!c || !BATIMENTS[c.type]) return { ok: false, raison: 'vide' };
  if (c.chantier) return { ok: false, raison: 'en-cours' };
  if (c.niveau >= niveauMax(c.type)) return { ok: false, raison: 'max' };
  const verrou = verrouNiveau(e, c.type, c.niveau + 1);
  if (verrou) return { ok: false, raison: 'verrou', verrou };
  if (!batisseursLibres(e)) return { ok: false, raison: 'batisseurs' };
  const cout = BATIMENTS[c.type].cout[c.niveau];
  if (!peutPayer(e, etoiles, cout)) return { ok: false, raison: 'cout', manque: manque(e, etoiles, cout) };
  if (!payer(e, cout, payerEtoiles)) return { ok: false, raison: 'cout' };
  c.chantier = { debut: t, fin: t + dureeChantier(c.type, c.niveau + 1, e), vers: c.niveau + 1 };
  return { ok: true };
}

/** Finir tout de suite un chantier : 1 étoile par minute restante (au moins 1), puis 1 par tranche de 10 minutes. */
const prixMinutes = (ms) => { const m = Math.max(1, Math.ceil(ms / MINUTE)); return m <= 10 ? m : 10 + Math.ceil((m - 10) / 10); };
export const prixAcceleration = (c, t) => prixMinutes(c.chantier.fin - t);
export function accelerer(e, n, x, y, payerEtoiles, t) {
  const c = e.iles[n].cases[cle(x, y)];
  if (!c?.chantier) return { ok: false };
  if (!payerEtoiles(prixAcceleration(c, t))) return { ok: false, raison: 'cout' };
  c.chantier.fin = t;
  return { ok: true };
}

/** Prix pour finir tout de suite ce qui se passe sur une case (chantier ou aménagement), ou null. */
export function prixFinir(ile, x, y, t) {
  const c = ile.cases[cle(x, y)], w = ile.travaux[cle(x, y)];
  if (c?.chantier) return prixAcceleration(c, t);
  if (w) return prixMinutes(w.fin - t);
  return null;
}
/** Finit tout de suite un chantier ou un aménagement (le résultat arrive au prochain `actualiser`). */
export function finir(e, n, x, y, payerEtoiles, t) {
  const ile = e.iles[n], prix = prixFinir(ile, x, y, t);
  if (prix === null) return { ok: false };
  if (!payerEtoiles(prix)) return { ok: false, raison: 'cout', manque: { etoiles: prix } };
  const travail = ile.cases[cle(x, y)]?.chantier || ile.travaux[cle(x, y)];
  travail.fin = t;
  return { ok: true };
}

// ---------- Déplacer ----------

/** Peut-on déplacer ce qui est en `de` vers (x, y) ? (sa propre case compte comme libre) */
export function peutDeplacer(ile, de, x, y) {
  const c = ile.cases[de];
  return Boolean(c) && (cle(x, y) === de || peutPoser(ile, x, y, c.type));
}
/** Beauté gagnée (ou perdue) si l'on déplace ce qui est en `de` vers (x, y) ; null si impossible. */
export function apercuDeplacement(ile, de, x, y) {
  if (!peutDeplacer(ile, de, x, y)) return null;
  if (cle(x, y) === de) return 0;
  const avant = beauteIle(ile), c = ile.cases[de];
  enlever(ile, de);
  const apres = alEssai(ile, cle(x, y), { ...c, sous: alleeEn(ile, cle(x, y)) }, () => beauteIle(ile));
  ile.cases[de] = c;
  return apres - avant;
}
/** Déplace un bâtiment ou un décor, avec son niveau, son chantier et sa récolte en cours. Gratuit. */
export function deplacer(e, n, de, x, y) {
  const ile = e.iles[n];
  if (!peutDeplacer(ile, de, x, y)) return { ok: false, raison: 'case' };
  const gain = apercuDeplacement(ile, de, x, y);
  if (cle(x, y) !== de) {
    const c = ile.cases[de];
    enlever(ile, de);
    poserSur(ile, cle(x, y), c);
  }
  return { ok: true, gain };
}

// ---------- Ce qui repousse ----------

/** De temps en temps, un buisson ou des cailloux apparaissent sur une herbe libre (trois au plus par île). */
function actualiserPousses(e, t) {
  const out = [];
  if (e.prochainePousse === undefined) { e.prochainePousse = t + INTERVALLE_POUSSE; return out; }
  for (let tour = 0; tour < 3 && t >= e.prochainePousse; tour++) {
    const alea = aleaGraine(Math.floor(e.prochainePousse / 1000) % 2147483647);
    e.prochainePousse += INTERVALLE_POUSSE;
    const n = Math.floor(alea() * ilesOuvertes(e)), ile = e.iles[n];
    if (Object.values(ile.terrain).filter((x) => OBSTACLES.includes(x)).length >= MAX_OBSTACLES) continue;
    const libres = [];
    for (let y = ile.ext.y0; y <= ile.ext.y1; y++) for (let x = ile.ext.x0; x <= ile.ext.x1; x++) {
      const k = cle(x, y);
      if (terrainDe(ile, x, y) === 'herbe' && !ile.cases[k] && !ile.travaux[k]) libres.push(k);
    }
    if (libres.length < 4) continue; // on laisse de la place pour construire
    const k = libres[Math.floor(alea() * libres.length)];
    ile.terrain[k] = OBSTACLES[Math.floor(alea() * OBSTACLES.length)];
    out.push({ genre: 'pousse', n, cle: k, terrain: ile.terrain[k] });
  }
  if (t >= e.prochainePousse) e.prochainePousse = t + INTERVALLE_POUSSE; // longue absence : on ne rattrape pas tout
  return out;
}

// ---------- Trésor : une bouteille à la mer ----------

/** Cases d'eau du bord où une bouteille peut s'échouer. */
function plages(ile) {
  const { x0, y0, x1, y1 } = ile.ext, out = [];
  for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) {
    if (estCote(ile, x, y) && !ile.cases[cle(x, y)]) out.push(cle(x, y));
  }
  return out;
}
/** Ce que contient la bouteille : un peu de chaque chose, parfois une étoile. */
function contenuTresor(alea) {
  const entre = (a, b) => a + Math.floor(alea() * (b - a + 1));
  const tirage = alea();
  if (tirage < 0.2) return { etoiles: 1, bois: entre(1, 3) };
  if (tirage < 0.45) return { bois: entre(4, 7) };
  if (tirage < 0.65) return { pierre: entre(4, 7) };
  if (tirage < 0.85) return { ble: entre(4, 7) };
  return { bois: 2, pierre: 2, ble: 2 };
}
function actualiserTresor(e, t) {
  const alea = aleaGraine(Math.floor(t / 1000) % 2147483647);
  if (e.tresor) {
    // la plage a changé (île agrandie, port construit) : la bouteille dérive vers une autre case du bord
    const ile = e.iles[e.tresor.n], [x, y] = coord(e.tresor.cle);
    if (estCote(ile, x, y) && !ile.cases[e.tresor.cle]) return null;
    const places = plages(ile);
    if (!places.length) { e.tresor = null; return null; }
    e.tresor.cle = places[Math.floor(alea() * places.length)];
    return { genre: 'tresor', n: e.tresor.n, cle: e.tresor.cle };
  }
  if (e.prochainTresor === undefined) { e.prochainTresor = t + 2 * MINUTE; return null; } // la toute première arrive vite
  if (t < e.prochainTresor - (bonus(e, 'bouteille') ? INTERVALLE_TRESOR / 2 : 0)) return null;
  const n = Math.floor(alea() * ilesOuvertes(e));
  const places = plages(e.iles[n]);
  if (!places.length) { e.prochainTresor = t + INTERVALLE_TRESOR; return null; }
  e.tresor = { n, cle: places[Math.floor(alea() * places.length)], gain: contenuTresor(alea), depuis: t };
  return { genre: 'tresor', n, cle: e.tresor.cle };
}
/** Ramasse la bouteille : les ressources sont ajoutées ; les étoiles éventuelles (gain.etoiles) sont à donner par l'appelant. */
export function ramasserTresor(e, t) {
  if (!e.tresor) return null;
  const { gain } = e.tresor;
  for (const r of RESSOURCES) e.ressources[r] += gain[r] || 0;
  e.tresor = null;
  e.prochainTresor = t + INTERVALLE_TRESOR;
  return gain;
}

// ---------- Niveau de l'île (les paliers de beauté) ----------

/** Tout ce que la beauté débloque, dans l'ordre : { seuil, genre: 'batiment' | 'decor' | 'ile', type, nom }. */
export function paliers() {
  return [
    ...ORDRE_BATIMENTS.filter((t) => BATIMENTS[t].debloque).map((t) => ({ seuil: BATIMENTS[t].debloque, genre: 'batiment', type: t, nom: BATIMENTS[t].nom })),
    ...ORDRE_DECORS.filter((t) => DECORS[t].debloque).map((t) => ({ seuil: DECORS[t].debloque, genre: 'decor', type: t, nom: DECORS[t].nom })),
    ...DECORS_NIVEAU.map((t) => ({ seuil: SEUILS_NIVEAU[DECORS[t].niveau - 2], genre: 'decor', type: t, nom: DECORS[t].nom, niveau: DECORS[t].niveau })),
  ].sort((a, b) => a.seuil - b.seuil);
}
/** Les niveaux de l'île : de plus en plus espacés, puis réguliers. Une joueuse qui décore un peu tous les jours arrive près du dernier en un an. */
export const SEUILS_NIVEAU = [
  5, 10, 15, 20, 30, 50, 75, 100, 130, 165, 200, 240, 285, 335, 390, 450, 520, 600, 690, 790, 900, 1020, 1150, 1290, 1440, 1600, 1750, 1900, 2050, 2200, 2350, 2500, 2650, 2800, 2950, 3100, 3300, 3500,
];
/** Un niveau de plus, c'est un cadeau : { niveau, etoiles }, une fois par niveau. Null s'il n'y a rien de neuf. */
export function cadeauNiveau(e) {
  const n = niveauIle(e);
  if (e.niveauVu === undefined) { e.niveauVu = n; return null; }
  if (n <= e.niveauVu) return null;
  let etoiles = 0;
  for (let k = e.niveauVu + 1; k <= n; k++) etoiles += 2 + Math.floor(k / 3);
  e.niveauVu = n;
  return { niveau: n, etoiles };
}
/** Le niveau de l'île : 1 au départ, +1 à chaque seuil de beauté franchi. */
export function niveauIle(e) {
  const b = beauteTotale(e);
  return 1 + SEUILS_NIVEAU.filter((s) => s <= b).length;
}
/** Où en est-on entre deux seuils : { niveau, beaute, de, vers (null au maximum) }. */
export function progressionIle(e) {
  const b = beauteTotale(e);
  const seuils = [0, ...SEUILS_NIVEAU];
  const vers = seuils.find((s) => s > b) ?? null;
  const de = [...seuils].reverse().find((s) => s <= b) ?? 0;
  return { niveau: niveauIle(e), beaute: b, de, vers };
}

/** Pose une décoration (tout de suite). */
export function decorer(e, n, x, y, type, etoiles, payerEtoiles) {
  const ile = e.iles[n], def = DECORS[type];
  if (!estDebloque(e, type)) return { ok: false, raison: 'pas-debloque' };
  if (!peutPoser(ile, x, y, type)) return { ok: false, raison: 'case' };
  if (!peutPayer(e, etoiles, def.cout)) return { ok: false, raison: 'cout', manque: manque(e, etoiles, def.cout) };
  const avant = beauteIle(ile);
  if (!payer(e, def.cout, payerEtoiles)) return { ok: false, raison: 'cout' };
  if (estCadeau(type) && cadeauxEnReserve(e, type)) e.fetes.stock[type]--;
  poserSur(ile, cle(x, y), { type, niveau: 1, chantier: null });
  return { ok: true, gain: beauteIle(ile) - avant };
}

/** Retire un bâtiment ou un décor : on récupère ce qu'il a coûté. */
export function retirer(e, n, x, y) {
  const ile = e.iles[n], k = cle(x, y), c = ile.cases[k];
  if (!c) return null;
  let rendu = {};
  if (DECORS[c.type]) {
    rendu = { ...DECORS[c.type].cout };
    if (estCadeau(c.type)) e.fetes.stock[c.type] = cadeauxEnReserve(e, c.type) + 1; // un cadeau retourne dans la réserve
  }
  else {
    const niveauxPayes = c.chantier ? c.chantier.vers : c.niveau;
    for (let i = 0; i < niveauxPayes; i++) rendu = somme(rendu, BATIMENTS[c.type].cout[i]);
  }
  for (const r of RESSOURCES) e.ressources[r] += rendu[r] || 0;
  enlever(ile, k);
  return rendu; // les étoiles éventuelles (rendu.etoiles) sont à rendre par l'appelant
}

// ---------- Production ----------

/** Le bâtiment produit-il ? (une cabane a besoin d'une forêt proche, une carrière de rochers) */
export function produit(ile, x, y) {
  const c = ile.cases[cle(x, y)];
  const def = c && BATIMENTS[c.type];
  if (!def?.prod || c.niveau === 0) return false;
  const { besoin, portee } = def.prod;
  if (!besoin) return true;
  for (let dy = -portee; dy <= portee; dy++) for (let dx = -portee; dx <= portee; dx++) {
    if (Math.abs(dx) + Math.abs(dy) > portee || (!dx && !dy)) continue;
    if (terrainDe(ile, x + dx, y + dy) === besoin && !ile.cases[cle(x + dx, y + dy)]) return true;
  }
  return false;
}

/** `ile` : son île, pour compter les bonus des découvertes. Temps pour produire une unité (ms) ; l'Atelier a sa propre table, les autres vont plus vite à chaque niveau. */
export function periode(c, ile = null) {
  const p = BATIMENTS[c.type].prod, rapide = 1 + (ile?.bonus?.[p.res] || 0);
  return (p.periodes ? p.periodes[Math.min(p.periodes.length, c.niveau) - 1] * MINUTE : (p.minutes * MINUTE) / c.niveau) / rapide;
}
export function plafond(c, ile = null) {
  const p = BATIMENTS[c.type].prod;
  return p.plafonds ? p.plafonds[Math.min(p.plafonds.length, c.niveau) - 1] : Math.round(PLAFOND_PAR_NIVEAU * c.niveau * (1 + (ile?.bonus?.reserve || 0)));
}

/** Stock prêt à ramasser. */
export function stock(ile, x, y, t) {
  const c = ile.cases[cle(x, y)];
  if (!produit(ile, x, y)) return 0;
  return Math.max(0, Math.min(plafond(c, ile), Math.floor((t - c.depuis) / periode(c, ile))));
}

/**
 * La récolte vaut-elle un signe sur l'île ? Seulement réserve pleine : sinon une bulle reviendrait sans cesse.
 * Avant cela, on peut toujours ramasser, en touchant le bâtiment.
 */
export function recoltePrete(ile, x, y, t) {
  const q = stock(ile, x, y, t);
  if (!q) return false;
  const c = ile.cases[cle(x, y)];
  return q >= plafond(c, ile) || t - c.depuis >= ATTENTE_RECOLTE;
}
/** Tout ce qui attend sur les îles ouvertes ; 0 tant qu'aucune récolte n'est prête. */
export function recoltesPretes(e, t, ouvertes = ilesOuvertes(e)) {
  let total = 0, prete = false;
  for (const ile of e.iles.slice(0, ouvertes)) for (const k of Object.keys(ile.cases)) { total += stock(ile, ...coord(k), t); prete ||= recoltePrete(ile, ...coord(k), t); }
  return prete ? total : 0;
}

/** Ramasse la récolte d'un bâtiment. Renvoie { res, n }. */
export function ramasser(e, n, x, y, t) {
  const ile = e.iles[n], c = ile.cases[cle(x, y)];
  const q = stock(ile, x, y, t);
  if (!q) return { res: null, n: 0 };
  const res = BATIMENTS[c.type].prod.res;
  if (!RECOLTES_EXTERIEURES.includes(res)) e.ressources[res] += q;
  if (res === 'savoir') e.science.savoir += q;
  if (c.type === 'atelier') {
    // l'Atelier garde le temps gagné au-delà de sa réserve (jusqu'à une réserve de plus) : rien ne se perd
    c.depuis = Math.max(c.depuis + q * periode(c), t - plafond(c) * periode(c));
    return { res, n: q };
  }
  // on garde l'avancement de l'unité en cours (sauf si le stock était plein)
  const plein = q >= plafond(c, ile);
  c.depuis = plein ? t : c.depuis + q * periode(c, ile);
  return { res, n: q };
}

/** Un bâtiment unique de l'archipel (terminé) : { ile, n, cle, c }, ou null. */
export function trouver(e, type) {
  for (const [n, ile] of e.iles.entries()) for (const [k, c] of Object.entries(ile.cases)) if (c.type === type && c.niveau > 0) return { ile, n, cle: k, c };
  return null;
}
export const atelier = (e) => trouver(e, 'atelier');
/**
 * Fait avancer le temps de l'Atelier (une partie gagnée, une mission…). Le temps au-delà de la réserve
 * pleine est gardé, jusqu'à une réserve de plus. Renvoie les minutes vraiment gagnées (0 sans Atelier).
 */
export function avancerAtelier(e, minutes, t) {
  const a = atelier(e);
  if (!a || !(minutes > 0)) return 0;
  const { c } = a, p = periode(c);
  const limite = t - 2 * plafond(c) * p; // au plus deux réserves de travail d'avance
  const avant = c.depuis;
  const apres = Math.max(limite, c.depuis - minutes * MINUTE);
  if (apres >= avant) return 0; // déjà deux réserves d'avance : rien à gagner (et surtout rien à reprendre)
  c.depuis = apres;
  return Math.round((avant - c.depuis) / MINUTE);
}

/** Tout ramasser sur toutes les îles. Renvoie les totaux par ressource. */
export function toutRamasser(e, t) {
  const total = {};
  e.iles.forEach((ile, n) => {
    for (const k of Object.keys(ile.cases)) {
      const { res, n: q } = ramasser(e, n, ...coord(k), t);
      if (q) total[res] = (total[res] || 0) + q;
    }
  });
  return total;
}

// ---------- Aménager le terrain ----------

export function peutAmenager(ile, x, y, action) {
  const a = AMENAGEMENTS[action];
  if (!estTerre(ile, x, y) || ile.cases[cle(x, y)] || ile.travaux[cle(x, y)]) return false;
  return terrainDe(ile, x, y) === a.de;
}

/** Les bâtiments qui ne produiraient plus rien sans cette forêt ou ces rochers. */
export function dependants(ile, x, y) {
  const k = cle(x, y), terrain = ile.terrain[k];
  if (!terrain) return [];
  const actifs = Object.keys(ile.cases).filter((q) => BATIMENTS[ile.cases[q].type]?.prod?.besoin === terrain && produit(ile, ...coord(q)));
  delete ile.terrain[k];
  const arretes = actifs.filter((q) => !produit(ile, ...coord(q))).map((q) => ile.cases[q].type);
  ile.terrain[k] = terrain;
  return arretes;
}

export function amenager(e, n, x, y, action, etoiles, payerEtoiles, t) {
  const ile = e.iles[n], a = AMENAGEMENTS[action];
  if (!peutAmenager(ile, x, y, action)) return { ok: false, raison: 'case' };
  if (!peutPayer(e, etoiles, a.cout)) return { ok: false, raison: 'cout', manque: manque(e, etoiles, a.cout) };
  if (!payer(e, a.cout, payerEtoiles)) return { ok: false, raison: 'cout' };
  ile.travaux[cle(x, y)] = { action, debut: t, fin: t + a.minutes * MINUTE };
  return { ok: true };
}

// ---------- Agrandir l'île, case par case ----------

/** Prix d'une nouvelle case de terre : il monte doucement avec la taille de l'île, puis ne bouge plus (on veut pouvoir l'agrandir toujours). */
export const PRIX_CASE_MAX = { etoiles: 4, pierre: 20 };
export const coutCase = (ile) => {
  const n = nbTerres(ile);
  return { etoiles: Math.min(PRIX_CASE_MAX.etoiles, 1 + Math.floor(n / 12)), pierre: Math.min(PRIX_CASE_MAX.pierre, 2 + Math.floor(n / 8)) };
};

/** Peut-on acheter cette case d'eau ? Il faut qu'elle touche la terre et qu'elle soit libre. Une île grandit autant qu'on veut (plan.js écarte ses voisines). */
export const peutAcheter = (ile, x, y) => estCote(ile, x, y) && !ile.cases[cle(x, y)];

/** Toutes les cases qu'on peut acheter autour d'une île. */
export function casesAchetables(ile) {
  const out = [];
  const { x0, y0, x1, y1 } = ile.ext;
  for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) if (peutAcheter(ile, x, y)) out.push(cle(x, y));
  return out;
}

/** Achète une case : elle sort de l'eau, en herbe. */
export function acheterCase(e, n, x, y, etoiles, payerEtoiles) {
  const ile = e.iles[n];
  if (!peutAcheter(ile, x, y)) return { ok: false, raison: 'case' };
  const cout = coutCase(ile);
  if (!peutPayer(e, etoiles, cout)) return { ok: false, raison: 'cout', manque: manque(e, etoiles, cout) };
  if (!payer(e, cout, payerEtoiles)) return { ok: false, raison: 'cout' };
  ile.terre[cle(x, y)] = 1;
  delete ile.terrain[cle(x, y)];
  majExt(ile);
  return { ok: true };
}

// ---------- Le temps passe ----------

/** L'heure du téléphone a reculé (elle était fausse, on l'a corrigée) : ce qui « commence dans le futur » commence maintenant. */
function recaler(e, t) {
  const caler = (w) => { if (w && w.debut > t) { w.fin -= w.debut - t; w.debut = t; } };
  for (const ile of e.iles) {
    for (const c of Object.values(ile.cases)) { caler(c.chantier); if (c.depuis > t) c.depuis = t; }
    for (const w of Object.values(ile.travaux)) caler(w);
  }
  caler(e.science?.enCours);
  if (e.prochainePousse > t + INTERVALLE_POUSSE) e.prochainePousse = t + INTERVALLE_POUSSE;
  if (e.prochainTresor > t + INTERVALLE_TRESOR) e.prochainTresor = t + INTERVALLE_TRESOR;
}

/** Le tout premier bâtiment de ce genre (bois, pierre, blé) arrive avec sa réserve pleine. Une seule fois, même si on le retire. */
function premiereRecolte(e, type) {
  if (!RESSOURCES.includes(BATIMENTS[type]?.prod?.res) || e.premieres.includes(type)) return false;
  e.premieres.push(type);
  return true;
}

/**
 * Termine ce qui doit l'être (chantiers, travaux, arbres qui poussent).
 * Renvoie la liste des événements pour l'affichage : { genre, n, x, y, ... }.
 */
export function actualiser(e, t) {
  const evenements = [];
  recaler(e, t);
  actualiserScience(e, t);
  e.iles.forEach((ile, n) => {
    for (const [k, c] of Object.entries(ile.cases)) {
      if (c.chantier && t >= c.chantier.fin) {
        const etaitNeuf = c.niveau === 0;
        const avant = beauteIle(ile);
        if (!etaitNeuf && BATIMENTS[c.type]?.prod && c.depuis !== undefined) {
          // ce qui a déjà été produit garde sa valeur : le nouveau rythme ne compte qu'à partir de la fin des travaux
          const fin = c.chantier.fin, maxi = plafond(c, ile) * (c.type === 'atelier' ? 2 : 1);
          const unites = Math.min(maxi, Math.max(0, (fin - c.depuis) / periode(c, ile)));
          c.niveau = c.chantier.vers;
          c.depuis = fin - unites * periode(c, ile);
        }
        c.niveau = c.chantier.vers;
        if (etaitNeuf) c.depuis = c.chantier.fin;
        c.chantier = null;
        if (etaitNeuf && premiereRecolte(e, c.type)) c.depuis -= plafond(c, ile) * periode(c, ile); // on découvre tout de suite ce qu'il donne
        if (c.type === 'academie') entrerDansEre(e, c.niveau);
        evenements.push({ genre: etaitNeuf ? 'construit' : 'agrandi', n, cle: k, type: c.type, niveau: c.niveau, gain: beauteIle(ile) - avant });
      }
    }
    for (const [k, w] of Object.entries(ile.travaux)) {
      if (t < w.fin) continue;
      const a = AMENAGEMENTS[w.action];
      if (a.vers === 'herbe') delete ile.terrain[k]; else ile.terrain[k] = a.vers;
      for (const [r, q] of Object.entries(a.gain)) e.ressources[r] += q;
      delete ile.travaux[k];
      evenements.push({ genre: 'amenage', n, cle: k, action: w.action, gain: a.gain });
    }
  });
  evenements.push(...actualiserPousses(e, t));
  const tresor = actualiserTresor(e, t);
  if (tresor) evenements.push(tresor);
  return evenements;
}

// ---------- Le troc avec les bateaux de passage ----------

/** On donne 3 d'une ressource pour 1 d'une autre (2 avec les comptoirs) : on n'est jamais bloqué faute de pierre ou de blé. */
export const tauxTroc = (e) => 3 - bonus(e, 'troc');
/** Combien on peut recevoir au plus en échangeant tout `de`. */
export const trocMax = (e, de) => Math.floor((e.ressources[de] || 0) / tauxTroc(e));
export function troquer(e, de, vers, n) {
  if (de === vers || !RESSOURCES.includes(de) || !RESSOURCES.includes(vers) || !(n > 0) || n > trocMax(e, de)) return false;
  e.ressources[de] -= n * tauxTroc(e);
  e.ressources[vers] += n;
  return true;
}

// Ils achètent aussi ce qu'on a en trop, contre des étoiles : la première de la journée est bon marché, puis le prix double à chaque fois.
export const PRIX_VENTE = 60;
const ventesDuJour = (e, jour) => (e.ventes?.jour === jour ? e.ventes.n : 0);
/** Ce qu'il faut donner de bois, de pierre ou de blé pour la prochaine étoile de ce jour (jour : une clé, « 2026-12-24 »). */
export const prixVente = (e, jour) => PRIX_VENTE * 2 ** ventesDuJour(e, jour);
/** Vend de quoi gagner une étoile ; à créditer par l'appelant. */
export function vendre(e, de, jour) {
  const prix = prixVente(e, jour);
  if (!RESSOURCES.includes(de) || e.ressources[de] < prix) return false;
  e.ressources[de] -= prix;
  e.ventes = { jour, n: ventesDuJour(e, jour) + 1 };
  return true;
}
