// La campagne « Le Grand Phare » : vingt-six chapitres pour rallumer le phare de l'archipel, avec Rose.
// Chaque chapitre demande un peu de tout : bâtir, relier, récolter, et surtout jouer aux autres jeux.
// Sans dépendance au navigateur (testé avec Node, voir tests/campagne.test.js qui simule six mois de jeu).
//
// Rythme : chaque chapitre compte aussi des JOURS de jeu (une partie finie suffit pour qu'un jour compte, et
// les jours n'ont pas besoin de se suivre). C'est ce qui étale l'histoire sur environ six mois : on ne peut pas
// tout finir en un week-end, et rien ne se perd quand on s'absente.
//
// L'état est rangé dans la sauvegarde de l'île (e.campagne) :
//   { chapitre, compteurs: { 'gagner:sudoku': 12, jours: 30, … }, base: (compteurs au début du chapitre),
//     livre: { bois: 40 }, jeux: { indice du but: jeu choisi à la place }, dernierJour: 'AAAA-MM-JJ' }
import {
  BATIMENTS, DECORS, ILES, TEINTES, CHAPITRE_NIVEAU, ORDRE_BATIMENTS, ORDRE_DECORS, RESSOURCES,
  beauteTotale, habitants, nbTerres, chapitre, quantite,
} from './regles.js';
import { plusGrandGroupe } from './raccords.js';

export const JEUX_CAMPAGNE = { sudoku: 'Sudoku', solitaire: 'Solitaire', dames: 'Dames', backgammon: 'Backgammon', bulles: 'Bulles' };

// Les buts, en raccourci
const batir = (type, n = 1, niveau = 1) => ({ t: 'batir', type, n, niveau });
const agrandirJeux = (n, niveau) => ({ t: 'jeux', n, niveau });
const poser = (type, n) => ({ t: 'poser', type, n });
const relier = (types, n) => ({ t: 'relier', types: [].concat(types), n });
const eau = (n) => ({ t: 'eau', n });
const beaute = (n) => ({ t: 'beaute', n });
const peupler = (n) => ({ t: 'habitants', n });
const terre = (n) => ({ t: 'terre', n });
const livrer = (res, n) => ({ t: 'livrer', res, n });
const gagner = (jeu, n) => ({ t: 'gagner', jeu, n });
const jouer = (n) => ({ t: 'parties', n });
const aventure = (n) => ({ t: 'aventure', n });
const missions = (n) => ({ t: 'missions', n });
const puzzle = (n) => ({ t: 'puzzles', n });
const jours = (n) => ({ t: 'jours', n });

/** Les chapitres. `etoiles` : la récompense. Ce que chaque chapitre débloque se lit dans regles.js (`chapitre: n`). */
export const CHAPITRES = [
  { titre: 'Une île au réveil', etoiles: 8, recit: 'Bienvenue ! Il n’y a encore que de l’herbe et quelques arbres ici. Bâtissons un premier foyer, et vous verrez : l’île se réveillera vite.',
    fin: 'Une cheminée fume de nouveau sur l’île ! Regardez au large : ces ruines, sur le rocher… c’était le Grand Phare. Et si nous le rallumions ?',
    buts: [batir('hameau'), batir('maison'), poser('chemin', 3), jouer(1)] },
  { titre: 'Le vieux phare', etoiles: 10, recit: 'Autrefois, le Grand Phare guidait tous les bateaux. Il nous faut du bois pour dégager les ruines, et un peu de compagnie.',
    fin: 'Les gravats sont dégagés. Le Gardien d’autrefois a laissé un carnet plein de plans… Nous les suivrons ensemble.',
    buts: [batir('champ'), livrer('bois', 15), gagner('sudoku', 1), missions(1), jours(2)] },
  { titre: 'La bibliothèque du rocher', etoiles: 12, recit: 'Pour déchiffrer le carnet du Gardien, il nous faudrait des livres. Une bibliothèque, voilà une belle idée !',
    fin: 'Nous savons lire les plans ! Le premier échafaudage est monté sur le rocher.',
    buts: [batir('bibliotheque'), batir('maison', 2), relier('chemin', 5), gagner('solitaire', 2), aventure(3), jours(3)] },
  { titre: 'De l’autre côté de l’eau', etoiles: 14, recit: 'La brume s’est levée : une deuxième île ! Sa terre est parfaite pour le blé. Allons l’habiter.',
    fin: 'Deux îles éclairées le soir… Les bateaux commencent à ralentir en passant devant chez nous.',
    buts: [batir('champ', 2), batir('salon'), terre(3), gagner('dames', 2), aventure(4), jours(4)] },
  { titre: 'Le vent dans les ailes', etoiles: 15, recit: 'Sentez ce vent ! Un moulin tournerait à merveille. Et une petite rivière avec un pont, ce serait si joli…',
    fin: 'Le moulin tourne, le pain sent bon… Les ouvriers du phare n’ont jamais travaillé d’aussi bon cœur !',
    buts: [batir('moulin'), eau(3), poser('pont', 1), batir('maison', 3, 2), gagner('bulles', 3), aventure(5), jours(5)] },
  { titre: 'Des couleurs sur les toits', etoiles: 16, recit: 'J’ai retrouvé des pots de peinture bleue ! Touchez une maison puis « Couleur ». Et une fontaine, qu’en dites-vous ?',
    fin: 'Que c’est gai ! On nous voit de loin maintenant.',
    buts: [batir('fontaine'), batir('pavillon'), poser('fleurs', 4), gagner('bulles', 3), gagner('sudoku', 3), missions(4), jours(5)] },
  { titre: 'Les plans du Gardien', etoiles: 18, recit: 'Dans le carnet, j’ai trouvé les plans des grands bâtiments : le niveau 4 ! Il faut plus de temps, mais quelle allure.',
    fin: 'Nos premières grandes maisons ! Le phare a gagné un étage pendant ce temps.',
    buts: [batir('maison', 1, 4), batir('ferme', 1, 2), relier(['chemin', 'paves'], 10), livrer('pierre', 80), gagner('solitaire', 4), aventure(8), jours(6)] },
  { titre: 'Les joueurs du soir', etoiles: 18, recit: 'Les pêcheurs aimeraient un endroit pour le backgammon, le soir. Et une belle haie pour couper le vent !',
    fin: 'On entend rouler les dés jusqu’au port. L’archipel a maintenant une maison pour chaque jeu !',
    buts: [batir('club'), batir('port'), relier('haie', 5), gagner('backgammon', 3), gagner('dames', 3), missions(6), jours(6)] },
  { titre: 'Cap sur le large', etoiles: 20, recit: 'Une troisième île est sortie de la brume, avec de belles criques pour les bateaux. J’y planterais bien mes rosiers.',
    fin: 'Trois îles ! Les marins disent qu’on voit notre échafaudage à une heure de navigation.',
    buts: [batir('port', 1, 3), batir('village', 2), poser('rosiers', 3), peupler(35), puzzle(1), aventure(9), jours(6)] },
  { titre: 'Jour de marché', etoiles: 20, recit: 'Avec tout ce blé et toutes ces pommes, il est temps d’ouvrir un marché ! Il sera plus beau sur une place pavée.',
    fin: 'Quel monde ! Avec les recettes du marché, nous avons acheté la chaux pour les murs du phare.',
    buts: [batir('marche'), relier('paves', 6), livrer('ble', 250), agrandirJeux(1, 2), gagner('sudoku', 5), missions(7), jours(6)] },
  { titre: 'La pierre du rocher', etoiles: 22, recit: 'Les murs du phare demandent beaucoup de pierre. Agrandissons nos carrières, sans nous presser.',
    fin: 'La tour est aux deux tiers ! De là-haut, on voit déjà tout l’archipel.',
    buts: [batir('carriere', 1, 4), batir('hameau', 1, 4), livrer('pierre', 300), poser('muret', 5), gagner('solitaire', 5), aventure(10), jours(6)] },
  { titre: 'La cloche du matin', etoiles: 22, recit: 'Quand il y a du brouillard, une cloche guide les bateaux. Bâtissons une chapelle, en attendant la lumière.',
    fin: 'Ding, dong ! Un bateau est rentré par temps de brume, grâce à vous.',
    buts: [batir('chapelle'), batir('champ', 2, 3), poser('epouvantail', 2), agrandirJeux(2, 2), gagner('bulles', 6), missions(8), jours(6)] },
  { titre: 'La place du village', etoiles: 24, recit: 'Notre village mérite une vraie grande place : des pavés, des lampadaires, et une statue au milieu.',
    fin: 'Hier soir, tout le monde a dansé sur la place. Même moi !',
    buts: [batir('village', 1, 4), poser('statue', 1), poser('lampadaire', 5), relier('paves', 12), puzzle(1), aventure(10), jours(6)] },
  { titre: 'Le carnet retrouvé', etoiles: 25, recit: 'La dernière page du carnet était collée ! Dessous : les plans du niveau 5. Des merveilles, qui demandent de la patience.',
    fin: 'C’est magnifique. Le Gardien serait si fier de vous.',
    buts: [batir('maison', 1, 5), batir('chateau', 1, 2), agrandirJeux(3, 2), livrer('bois', 700), gagner('dames', 6), missions(9), jours(7)] },
  { titre: 'La Grande Île', etoiles: 26, recit: 'La plus grande de toutes nos îles vient d’apparaître ! De la place, enfin, pour voir grand.',
    fin: 'La tour est peinte en rouge et blanc. Plus d’échafaudage : le phare tient debout tout seul !',
    buts: [terre(20), batir('moulin', 2, 3), peupler(80), agrandirJeux(1, 3), gagner('sudoku', 7), aventure(12), jours(7)] },
  { titre: 'Trois coups au théâtre', etoiles: 26, recit: 'Des comédiens ont débarqué ce matin ! Offrons-leur une scène, et plantons des cerisiers tout autour.',
    fin: 'Bravo, bravo ! Ils ont joué l’histoire du phare. La bâtisseuse, dans la pièce, c’était vous.',
    buts: [batir('theatre'), poser('cerisier', 4), agrandirJeux(2, 3), livrer('ble', 1000), gagner('solitaire', 7), missions(9), jours(7)] },
  { titre: 'Un dimanche à la campagne', etoiles: 27, recit: 'Et si nous prenions le temps ? Un pique-nique au bord d’un grand lac, un peu de lecture, quelques parties…',
    fin: 'Quelle belle journée. J’ai fait la sieste sous un cerisier.',
    buts: [eau(9), poser('pique', 3), batir('ferme', 1, 4), batir('port', 2, 3), puzzle(2), gagner('bulles', 8), jours(7)] },
  { titre: 'Les jardins du château', etoiles: 28, recit: 'Notre château mérite un parc : des buis taillés, des haies, une arche de roses à l’entrée.',
    fin: 'On vient de loin pour s’y promener. Certains demandent quand le phare sera rallumé…',
    buts: [batir('chateau', 1, 4), poser('topiaire', 4), relier('haie', 12), poser('arche', 1), gagner('dames', 7), aventure(13), jours(7)] },
  { titre: 'La lanterne', etoiles: 28, recit: 'Il est temps de fabriquer la grande lanterne : du verre, du métal, et beaucoup de soin. Un kiosque à musique fera patienter tout le monde.',
    fin: 'La lanterne est posée tout en haut. Il ne manque plus que la flamme.',
    buts: [poser('kiosque', 1), batir('port', 1, 4), agrandirJeux(3, 3), livrer('pierre', 1200), gagner('backgammon', 6), missions(10), jours(7)] },
  { titre: 'L’Île aux Cerisiers', etoiles: 30, recit: 'Une cinquième île, toute rose au lever du jour ! C’était le jardin du Gardien, dit-on.',
    fin: 'Sous le plus vieux cerisier, nous avons trouvé une petite boîte : une mèche, toute neuve, pour le phare.',
    buts: [terre(40), poser('cerisier', 10), batir('chapelle', 1, 3), batir('theatre', 1, 3), gagner('sudoku', 8), aventure(14), jours(7)] },
  { titre: 'Les grandes récoltes', etoiles: 30, recit: 'L’huile de la lampe se presse à partir du grain. Il en faudra beaucoup ! Heureusement, nos champs sont superbes.',
    fin: 'Trois tonneaux d’huile, prêts à servir. Nous approchons du but.',
    buts: [batir('champ', 2, 5), batir('moulin', 1, 5), livrer('ble', 2500), puzzle(2), gagner('solitaire', 8), missions(10), jours(7)] },
  { titre: 'Des toits dorés', etoiles: 32, recit: 'Pour la fête, faisons briller l’archipel. J’ai de la peinture dorée, et vous avez du talent.',
    fin: 'Au coucher du soleil, tout étincelle. On se croirait dans un conte.',
    buts: [batir('marche', 1, 4), batir('village', 2, 5), relier(['chemin', 'paves'], 25), agrandirJeux(1, 4), gagner('bulles', 9), aventure(14), jours(7)] },
  { titre: 'La première flamme', etoiles: 34, recit: 'Ce soir, nous essayons la flamme. Croisez les doigts ! Et finissons la statue dorée en l’honneur de la bâtisseuse : vous.',
    fin: 'Il brille ! Le Grand Phare brille ! Il ne reste qu’à préparer la fête.',
    buts: [poser('doree', 1), batir('theatre', 1, 4), agrandirJeux(2, 4), livrer('bois', 3000), gagner('dames', 8), missions(11), jours(7)] },
  { titre: 'Les invités', etoiles: 36, recit: 'Tous les bateaux des environs ont répondu à notre signal. Il va falloir loger du monde !',
    fin: 'Les ports sont pleins, les chambres aussi. Quelle joie de voir tant de lumières !',
    buts: [peupler(220), batir('port', 2, 5), batir('maison', 5, 5), agrandirJeux(3, 4), gagner('backgammon', 8), aventure(14), jours(7)] },
  { titre: 'La veille de la fête', etoiles: 38, recit: 'Tout doit être parfait pour demain. Un dernier tour de toutes nos îles, ensemble ?',
    fin: 'Tout est prêt. Dormez bien : demain, c’est le grand jour.',
    buts: [beaute(1350), batir('chateau', 1, 5), batir('chapelle', 1, 5), puzzle(2), gagner('sudoku', 9), missions(11), jours(7)] },
  { titre: 'La fête du Grand Phare', etoiles: 60, recit: 'Le grand jour est arrivé ! Encore quelques parties entre amis, et nous lancerons le feu d’artifice.',
    fin: 'Regardez-moi cette lumière… Il y a six mois, il n’y avait ici que de l’herbe. Merci, du fond du cœur. L’archipel est à vous : continuez à l’embellir autant qu’il vous plaira.',
    buts: [batir('theatre', 1, 5), beaute(1500), gagner('solitaire', 6), gagner('dames', 5), gagner('bulles', 6), aventure(15), jours(7)] },
];
export const NB_CHAPITRES = CHAPITRES.length;
export const finie = (e) => chapitre(e) > NB_CHAPITRES;
export const chapitreActuel = (e) => CHAPITRES[chapitre(e) - 1] || null;

/** L'étape du phare (0 : ruine … 8 : jardin et fanions) selon les chapitres terminés. */
export function etapePhare(e) {
  const finis = chapitre(e) - 1;
  if (finis >= NB_CHAPITRES) return 8;
  let s = 0;
  [1, 3, 7, 11, 15, 19, 23].forEach((seuil, i) => { if (finis >= seuil) s = i + 1; });
  return s;
}

// ---------- Compter ----------

const compte = (e, quoi) => (e.campagne.compteurs[quoi] || 0) - (e.campagne.base[quoi] || 0);
const plus = (e, quoi, n = 1) => { e.campagne.compteurs[quoi] = (e.campagne.compteurs[quoi] || 0) + n; };

/**
 * Une partie vient de se terminer (n'importe quel jeu) : tout ce qui compte pour la campagne.
 * r : résultat de partie { jeu, gagne, defi? } ; nbMissions : missions accomplies grâce à elle ; jour : 'AAAA-MM-JJ'.
 */
export function noterPartie(e, r, nbMissions, jour) {
  plus(e, 'parties');
  if (r.gagne) { plus(e, `gagner:${r.jeu}`); plus(e, 'victoires'); }
  if (r.gagne && r.defi) plus(e, 'aventure');
  if (nbMissions) plus(e, 'missions', nbMissions);
  noterJour(e, jour);
}
export function noterPuzzle(e, jour) { plus(e, 'puzzles'); noterJour(e, jour); }
function noterJour(e, jour) {
  if (e.campagne.dernierJour === jour) return;
  e.campagne.dernierJour = jour;
  plus(e, 'jours');
}

const cases = (e) => e.iles.flatMap((ile) => Object.entries(ile.cases).map(([k, c]) => ({ ile, k, c })));
const terreDeDepart = () => ILES.reduce((s, ile) => s + ile.surface, 0);

/** Combien l'archipel en a déjà, pour un but de construction (indépendant du chapitre). */
function valeur(e, b) {
  switch (b.t) {
    case 'batir': return cases(e).filter(({ c }) => c.type === b.type && c.niveau >= b.niveau).length;
    case 'jeux': return cases(e).filter(({ c }) => BATIMENTS[c.type]?.jeu && c.niveau >= b.niveau).length;
    case 'poser': return cases(e).filter(({ c }) => c.type === b.type).length;
    case 'relier': return Math.max(0, ...e.iles.map((ile) => plusGrandGroupe(Object.entries(ile.cases).filter(([, c]) => b.types.includes(c.type)).map(([k]) => k))));
    case 'eau': return Math.max(0, ...e.iles.map((ile) => plusGrandGroupe(Object.entries(ile.terrain).filter(([, t]) => t === 'etang').map(([k]) => k))));
    case 'beaute': return beauteTotale(e);
    case 'habitants': return habitants(e);
    case 'terre': return Math.max(0, e.iles.reduce((s, ile) => s + nbTerres(ile), 0) - terreDeDepart());
    case 'livrer': return e.campagne.livre[b.res] || 0;
    case 'gagner': return compte(e, `gagner:${b.jeu}`);
    default: return compte(e, b.t);
  }
}

/** Les buts du chapitre, avec leur avancement : [{ ...but, i, fait: nombre, ok, texte }]. */
export function buts(e) {
  const ch = chapitreActuel(e);
  if (!ch) return [];
  return ch.buts.map((b, i) => {
    const but = b.t === 'gagner' && e.campagne.jeux[i] ? { ...b, jeu: e.campagne.jeux[i], origine: b.jeu } : b;
    const fait = Math.min(but.n, valeur(e, but));
    return { ...but, i, fait, ok: fait >= but.n, texte: texteBut(but) };
  });
}
export const pret = (e) => !finie(e) && buts(e).every((b) => b.ok);

const majuscule = (t) => t[0].toUpperCase() + t.slice(1);
const NOMS_PLURIEL = {
  hameau: 'cabanes de bûcheron', maison: 'maisons', champ: 'champs de blé', carriere: 'carrières', ferme: 'fermes', village: 'villages', port: 'ports', moulin: 'moulins',
  chemin: 'cases de chemin', paves: 'cases d’allée pavée', haie: 'haies', muret: 'murets', fleurs: 'massifs de fleurs', rosiers: 'rosiers', epouvantail: 'épouvantails', lampadaire: 'lampadaires',
  cerisier: 'cerisiers', pique: 'pique-niques', topiaire: 'buis taillés',
};
const FEMININS = ['hameau', 'maison', 'carriere', 'ferme', 'bibliotheque', 'fontaine', 'chapelle', 'statue', 'doree', 'arche', 'haie', 'barriere'];
export function nommer(type, n = 1) {
  const nom = (BATIMENTS[type] || DECORS[type]).nom;
  if (n > 1) return `${n} ${NOMS_PLURIEL[type] || nom.toLowerCase()}`;
  return `${FEMININS.includes(type) ? 'une' : 'un'} ${nom[0].toLowerCase()}${nom.slice(1)}`;
}
export function texteBut(b) {
  switch (b.t) {
    case 'batir': return b.niveau > 1 ? `Avoir ${nommer(b.type, b.n)} de niveau ${b.niveau}` : `Bâtir ${nommer(b.type, b.n)}`;
    case 'jeux': return b.n > 1 ? `Avoir ${b.n} maisons de jeux de niveau ${b.niveau}, au choix` : `Avoir une maison de jeux de niveau ${b.niveau}, au choix`;
    case 'poser': return `Poser ${nommer(b.type, b.n)}`;
    case 'relier': return `Relier ${b.n} cases ${b.types.length > 1 ? 'de chemin ou de pavés' : { chemin: 'de chemin', paves: 'd’allée pavée', haie: 'de haie' }[b.types[0]]} d’un seul tenant`;
    case 'eau': return `Creuser ${b.n} étangs côte à côte : ${b.n > 5 ? 'un grand lac' : 'une rivière'}`;
    case 'beaute': return `Atteindre ${b.n} de beauté`;
    case 'habitants': return `Accueillir ${b.n} habitants`;
    case 'terre': return `Gagner ${b.n} cases sur la mer`;
    case 'livrer': return `Donner ${quantite(b.n, b.res)} pour le phare`;
    case 'gagner': return `Gagner ${b.n > 1 ? `${b.n} parties` : 'une partie'} ${{ sudoku: 'de Sudoku', solitaire: 'de Solitaire', dames: 'de Dames', backgammon: 'de Backgammon', bulles: 'de Bulles' }[b.jeu]}`;
    case 'parties': return b.n > 1 ? `Jouer ${b.n} parties, au choix` : 'Jouer une partie, au choix';
    case 'aventure': return `Réussir ${b.n} niveaux de l’Aventure`;
    case 'missions': return b.n > 1 ? `Accomplir ${b.n} missions du jour` : 'Accomplir une mission du jour';
    case 'puzzles': return b.n > 1 ? `Terminer ${b.n} puzzles` : 'Terminer un puzzle';
    case 'jours': return `Jouer ${b.n} jours, quand vous voulez`;
    default: return majuscule(b.t);
  }
}

// ---------- Agir ----------

/** Un jeu ne plaît pas ? On peut toujours le remplacer par un autre (le compte repart de ce qui a été gagné ce chapitre). */
export function changerJeu(e, i, jeu) {
  const b = chapitreActuel(e)?.buts[i];
  if (b?.t !== 'gagner' || !JEUX_CAMPAGNE[jeu]) return false;
  // deux buts du même chapitre ne peuvent pas porter sur le même jeu : une victoire compterait deux fois
  if (buts(e).some((a) => a.t === 'gagner' && a.i !== i && a.jeu === jeu)) return false;
  if (jeu === b.jeu) delete e.campagne.jeux[i]; else e.campagne.jeux[i] = jeu;
  return true;
}

/** Donne des ressources pour le phare : tout ce qu'on peut, sans dépasser. Renvoie la quantité donnée. */
export function donner(e, res) {
  const b = buts(e).find((x) => x.t === 'livrer' && x.res === res && !x.ok);
  if (!b || !RESSOURCES.includes(res)) return 0;
  const q = Math.min(b.n - b.fait, e.ressources[res] || 0);
  if (!(q > 0)) return 0;
  e.ressources[res] -= q;
  e.campagne.livre[res] = (e.campagne.livre[res] || 0) + q;
  return q;
}

/** Ce qui devient disponible au chapitre n : { batiments, decors, teintes, niveau, ile }. */
export function nouveautes(n) {
  const niveau = Object.entries(CHAPITRE_NIVEAU).find(([, c]) => c === n);
  return {
    batiments: ORDRE_BATIMENTS.filter((t) => BATIMENTS[t].chapitre === n),
    decors: ORDRE_DECORS.filter((t) => DECORS[t].chapitre === n && !DECORS[t].saison),
    teintes: Object.keys(TEINTES).filter((t) => t && TEINTES[t].chapitre === n),
    niveau: niveau ? Number(niveau[0]) : null,
    ile: ILES.findIndex((ile) => ile.chapitre === n && n > 1),
  };
}

/** Termine le chapitre : renvoie { numero, titre, fin, etoiles, nouveautes, derniere } ; les étoiles sont à donner par l'appelant. */
export function terminerChapitre(e) {
  if (!pret(e)) return null;
  const numero = chapitre(e), ch = chapitreActuel(e);
  e.campagne.chapitre = numero + 1;
  e.campagne.base = { ...e.campagne.compteurs };
  e.campagne.livre = {};
  e.campagne.jeux = {};
  return { numero, titre: ch.titre, fin: ch.fin, etoiles: ch.etoiles, nouveautes: nouveautes(numero + 1), derniere: numero === NB_CHAPITRES };
}

/** Les petites lignes de l'écran de fin de partie : ce que cette partie a fait avancer. `avant` : buts() d'avant. */
export function avancees(e, avant) {
  return buts(e).filter((b, i) => b.fait > (avant[i]?.fait ?? 0) && ['gagner', 'aventure', 'missions', 'puzzles', 'parties'].includes(b.t))
    .map((b) => (b.ok ? `Demande de Rose accomplie : ${b.texte[0].toLowerCase()}${b.texte.slice(1)}` : `Pour Rose : ${b.texte[0].toLowerCase()}${b.texte.slice(1)} (${b.fait} sur ${b.n})`));
}
