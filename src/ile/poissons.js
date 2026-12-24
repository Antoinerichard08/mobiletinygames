// Les poissons de l'archipel (et leurs voisins) : où et quand ils nagent, leur rareté, leur taille, leurs coloris, et ce que chacun
// demande pour être remonté. Sans dépendance au navigateur (testé avec Node). Dessins : scripts/pixels/poissons.mjs.
const P = 'printemps', E = 'ete', A = 'automne', H = 'hiver', TOUTES = [P, E, A, H];

/** Du plus courant au plus rare. `chance` : la part des prises (par beau temps, puis sous la pluie). */
export const RARETES = [null,
  { id: 'courant', nom: 'Courant', chance: [60, 50] },
  { id: 'peu', nom: 'Peu courant', chance: [26, 28] },
  { id: 'rare', nom: 'Rare', chance: [10, 14] },
  { id: 'tres', nom: 'Très rare', chance: [3.2, 6.4] },
  { id: 'legende', nom: 'Légendaire', chance: [0.8, 1.6] },
];

/** Les robes que l'on peut croiser ; chaque poisson en a deux à lui (`teintes`), en plus des quatre que tous partagent. */
const TEINTES = { corail: 'corail', lagon: 'lagon', citron: 'citron vert', lilas: 'lilas', jade: 'jade', rose: 'rose' };
/** Les six coloris d'un poisson, dans l'ordre de la planche. `rare` : comme pour les espèces ; `etoiles` : la première fois. */
export const COLORIS = [
  { id: 'naturel', nom: 'naturel', chance: 74.5, rare: 1, etoiles: 0 },
  { id: 'a', chance: 11, rare: 2, etoiles: 1 },
  { id: 'b', chance: 8, rare: 2, etoiles: 1 },
  { id: 'nuit', nom: 'nuit étoilée', chance: 4.4, rare: 3, etoiles: 2 },
  { id: 'nacre', nom: 'nacré', chance: 1.6, rare: 4, etoiles: 4 },
  { id: 'dore', nom: 'doré', chance: 0.5, rare: 5, etoiles: 8 },
];

// [id, nom, lieu, saisons, rareté, [taille habituelle, taille record] en cm, ses deux teintes, ce qu'on en dit]
const LISTE = [
  // ---------- La mer : les courants ----------
  ['sardine', 'Sardine', 'mer', [P, E], 1, [16, 27], ['corail', 'lilas'], 'Elle nage toujours avec ses amies, par milliers.'],
  ['anchois', 'Anchois', 'mer', [P, E], 1, [11, 19], ['citron', 'rose'], 'Tout petit, mais il donne du goût à toute la pizza.'],
  ['maquereau', 'Maquereau', 'mer', [E, A], 1, [32, 60], ['corail', 'lilas'], 'Son dos rayé le cache dans les vagues.'],
  ['dorade', 'Dorade rose', 'mer', [E, A], 1, [32, 60], ['lagon', 'jade'], 'La star des repas du dimanche.'],
  ['rouget', 'Rouget', 'mer', [E, A], 1, [20, 38], ['lagon', 'lilas'], 'Il fouille le sable avec ses deux moustaches.'],
  ['mulet', 'Mulet', 'mer', TOUTES, 1, [40, 80], ['corail', 'jade'], 'Il aime les ports, et il saute hors de l’eau pour le plaisir.'],
  ['bar', 'Bar', 'mer', [A, H], 1, [45, 95], ['lagon', 'rose'], 'En Méditerranée, on l’appelle le loup.'],
  ['merlan', 'Merlan', 'mer', [A, H], 1, [30, 65], ['corail', 'lagon'], 'Dans l’assiette, il se mord souvent la queue.'],
  ['hareng', 'Hareng', 'mer', [H], 1, [25, 43], ['rose', 'citron'], 'Un poisson du froid, tout en argent.'],
  ['lieu', 'Lieu jaune', 'mer', [H, P], 1, [50, 110], ['lagon', 'corail'], 'Il se cache dans les forêts d’algues.'],
  ['crabe', 'Crabe', 'mer', TOUTES, 1, [12, 24], ['lagon', 'lilas'], 'Il marche de travers, et il en est très fier.'],
  ['crevette', 'Crevette rose', 'mer', [P, A], 1, [7, 14], ['lagon', 'citron'], 'Elle nage à l’envers quand elle est pressée.'],
  // peu courants
  ['sole', 'Sole', 'mer', TOUTES, 2, [30, 60], ['corail', 'jade'], 'Elle a les deux yeux du même côté !'],
  ['etoilemer', 'Étoile de mer', 'mer', [P, E], 2, [14, 30], ['lagon', 'lilas'], 'Si elle perd un bras, il repousse.'],
  ['raie', 'Raie', 'mer', [P, A], 2, [60, 115], ['lagon', 'lilas'], 'Elle vole sous l’eau, au ras du sable.'],
  ['orphie', 'Orphie', 'mer', [P], 2, [55, 95], ['corail', 'lilas'], 'Ses arêtes sont vertes, pour de vrai !'],
  ['seiche', 'Seiche', 'mer', [P, E], 2, [25, 45], ['lagon', 'rose'], 'Elle change de couleur en un clin d’œil.'],
  ['homard', 'Homard bleu', 'mer', [E, A], 2, [30, 60], ['corail', 'jade'], 'Il ne devient rouge que dans la casserole.'],
  ['clown', 'Poisson-clown', 'mer', [E], 2, [9, 16], ['lagon', 'lilas'], 'Il habite chez les anémones, qui ne le piquent pas.'],
  ['pieuvre', 'Pieuvre', 'mer', [A, H], 2, [60, 120], ['lagon', 'citron'], 'Huit bras, trois cœurs, et beaucoup d’esprit.'],
  ['grondin', 'Grondin', 'mer', [A, H], 2, [28, 55], ['lagon', 'jade'], 'Hors de l’eau, il grogne vraiment.'],
  ['calmar', 'Calmar', 'mer', [A, H], 2, [30, 60], ['lagon', 'citron'], 'Il avance à reculons, comme une petite fusée.'],
  ['cabillaud', 'Cabillaud', 'mer', [H], 2, [70, 150], ['corail', 'lagon'], 'Séché, il change de nom : on l’appelle la morue.'],
  // rares
  ['hippocampe', 'Hippocampe', 'mer', [P], 3, [9, 16], ['lagon', 'lilas'], 'Chez lui, c’est le papa qui porte les bébés.'],
  ['turbot', 'Turbot', 'mer', [H, P], 3, [50, 95], ['corail', 'lilas'], 'Le roi des poissons plats.'],
  ['chirurgien', 'Chirurgien bleu', 'mer', [P, E], 3, [20, 34], ['corail', 'jade'], 'Il porte un petit scalpel de chaque côté de la queue.'],
  ['globe', 'Poisson-globe', 'mer', [E], 3, [25, 50], ['lagon', 'rose'], 'Inquiet, il se gonfle comme un ballon.'],
  ['lune', 'Poisson-lune', 'mer', [E], 3, [150, 310], ['corail', 'lilas'], 'Le plus lourd de tous : plus d’une tonne !'],
  ['thon', 'Thon rouge', 'mer', [E, A], 3, [160, 320], ['corail', 'jade'], 'Il traverse l’océan sans jamais s’arrêter de nager.'],
  ['saumon', 'Saumon', 'mer', [A], 3, [75, 140], ['lagon', 'lilas'], 'Il retrouve la rivière où il est né.'],
  ['murene', 'Murène', 'mer', [A, H], 3, [90, 150], ['lagon', 'lilas'], 'Elle ouvre la bouche pour respirer, pas pour faire peur.'],
  ['lotte', 'Lotte', 'mer', [H], 3, [70, 150], ['lagon', 'corail'], 'Elle pêche, elle aussi, avec sa petite canne sur le front.'],
  ['saintpierre', 'Saint-pierre', 'mer', TOUTES, 3, [35, 65], ['corail', 'lagon'], 'On dit que sa tache ronde est la marque d’un pouce.'],
  // très rares
  ['volant', 'Poisson volant', 'mer', [P, E], 4, [25, 43], ['corail', 'jade'], 'Il plane plus de cent mètres au-dessus des vagues.'],
  ['pelerin', 'Requin-pèlerin', 'mer', [P], 4, [600, 1100], ['lagon', 'corail'], 'Immense et très gentil : il ne mange que du plancton.'],
  ['espadon', 'Espadon', 'mer', [E, A], 4, [200, 420], ['corail', 'jade'], 'L’un des plus rapides, l’épée en avant.'],
  ['dragon', 'Dragon des mers', 'mer', [A, H], 4, [28, 46], ['lagon', 'rose'], 'On dirait une algue qui danse.'],
  // légendaires
  ['coelacanthe', 'Cœlacanthe', 'mer', [H, P], 5, [140, 230], ['corail', 'jade'], 'On le croyait disparu depuis les dinosaures.'],
  ['regalec', 'Régalec', 'mer', [E, A], 5, [450, 1000], ['corail', 'jade'], 'Le grand serpent de mer des légendes, c’est lui !'],
  // les visiteurs de saison
  ['cerisier', 'Poisson-cerisier', 'mer', [P], 4, [18, 34], ['lagon', 'citron'], 'Il arrive avec les pétales, et repart avec eux.', 1],
  ['soleil', 'Poisson-soleil', 'mer', [E], 4, [22, 42], ['corail', 'rose'], 'Il ne se montre que les jours de grande chaleur.', 1],
  ['erable', 'Poisson-érable', 'mer', [A], 4, [20, 38], ['jade', 'lilas'], 'On le prend souvent pour une feuille tombée à l’eau.', 1],
  ['flocon', 'Poisson-flocon', 'mer', [H], 4, [15, 28], ['rose', 'jade'], 'Il n’y en a pas deux pareils.', 1],

  // ---------- L'étang : les courants ----------
  ['gardon', 'Gardon', 'etang', TOUTES, 1, [18, 38], ['lagon', 'lilas'], 'Souvent le tout premier poisson d’un pêcheur.'],
  ['carpe', 'Carpe', 'etang', TOUTES, 1, [45, 95], ['lagon', 'rose'], 'Elle peut vivre plus de quarante ans.'],
  ['ablette', 'Ablette', 'etang', [P, E], 1, [13, 23], ['corail', 'lilas'], 'De ses écailles, on faisait de fausses perles.'],
  ['tanche', 'Tanche', 'etang', [P, E], 1, [32, 62], ['corail', 'lilas'], 'Sa robe est douce comme du velours.'],
  ['tetard', 'Têtard', 'etang', [P], 1, [4, 8], ['corail', 'lilas'], 'Encore quelques semaines, et il chantera au bord de l’eau.'],
  ['vairon', 'Vairon', 'etang', [H, P], 1, [8, 14], ['lilas', 'lagon'], 'Au printemps, monsieur met son costume rouge.'],
  ['truite', 'Truite', 'etang', [P, A, H], 1, [32, 65], ['lagon', 'lilas'], 'Elle n’aime que les eaux bien claires.'],
  ['perche', 'Perche', 'etang', [E, A], 1, [22, 46], ['lagon', 'lilas'], 'Ses nageoires sont rouges comme des coquelicots.'],
  ['goujon', 'Goujon', 'etang', [E, A], 1, [12, 20], ['corail', 'jade'], 'Petit et curieux : il vient voir vos pieds dans l’eau.'],
  ['rotengle', 'Rotengle', 'etang', [E], 1, [20, 41], ['jade', 'lilas'], 'Le cousin du gardon, en tenue de soirée.'],
  ['breme', 'Brème', 'etang', [P, A, H], 1, [38, 76], ['corail', 'lagon'], 'Plate comme une assiette, elle se faufile partout.'],
  ['chevesne', 'Chevesne', 'etang', [A, H], 1, [35, 66], ['lagon', 'rose'], 'Il mange de tout, même les cerises tombées à l’eau.'],
  // peu courants
  ['poissonrouge', 'Poisson rouge', 'etang', TOUTES, 2, [14, 32], ['lagon', 'lilas'], 'Quoi qu’on en dise, il a très bonne mémoire.'],
  ['epinoche', 'Épinoche', 'etang', [P], 2, [6, 11], ['corail', 'lilas'], 'Le papa construit un nid pour ses petits.'],
  ['ecrevisse', 'Écrevisse', 'etang', [E, A], 2, [10, 18], ['lagon', 'lilas'], 'Au moindre bruit, elle file à reculons.'],
  ['perchesoleil', 'Perche-soleil', 'etang', [E], 2, [13, 24], ['lilas', 'rose'], 'Un petit bijou venu d’Amérique.'],
  ['brochet', 'Brochet', 'etang', [A, H], 2, [60, 125], ['corail', 'lagon'], 'Le roi de l’étang, avec sept cents dents.'],
  ['sandre', 'Sandre', 'etang', [A, H], 2, [50, 105], ['lagon', 'corail'], 'Ses grands yeux voient très bien dans le noir.'],
  ['lote', 'Lote de rivière', 'etang', [H], 2, [40, 82], ['lagon', 'corail'], 'Elle pond en plein hiver, parfois sous la glace.'],
  // rares
  ['koi', 'Carpe koï', 'etang', [P, E], 3, [50, 90], ['lagon', 'lilas'], 'Au Japon, elle porte bonheur.'],
  ['anguille', 'Anguille', 'etang', [E, A], 3, [60, 115], ['corail', 'lagon'], 'Elle est née très loin d’ici, dans la mer des Sargasses.'],
  ['combattant', 'Combattant', 'etang', [E], 3, [6, 11], ['lagon', 'jade'], 'Il ne quitte jamais sa robe de bal.'],
  ['discus', 'Discus', 'etang', [E], 3, [15, 27], ['lilas', 'jade'], 'Rond comme une assiette, et très bon parent.'],
  ['ombre', 'Ombre', 'etang', [A, H], 3, [35, 60], ['corail', 'jade'], 'Il sent un peu le thym, et sa nageoire est un vrai voile.'],
  // très rares, puis légendaires
  ['axolotl', 'Axolotl', 'etang', [H, P], 4, [22, 38], ['citron', 'lagon'], 'Il sourit toujours, et reste enfant toute sa vie.'],
  ['silure', 'Silure', 'etang', [E, A], 4, [130, 270], ['corail', 'lagon'], 'Le géant des eaux douces, avec ses six moustaches.'],
  ['esturgeon', 'Esturgeon', 'etang', [P, H], 5, [140, 310], ['corail', 'jade'], 'Sa famille nageait déjà au temps des dinosaures.'],
  ['arowana', 'Arowana', 'etang', [E, A], 5, [65, 115], ['lagon', 'lilas'], 'En Asie, on l’appelle le poisson-dragon.'],
  // les visiteurs de saison
  ['nenuphar', 'Poisson-nénuphar', 'etang', [P], 4, [16, 30], ['corail', 'lagon'], 'Sa fleur s’ouvre le matin et se ferme le soir.', 1],
  ['luciole', 'Poisson-luciole', 'etang', [E], 4, [8, 15], ['rose', 'lagon'], 'Les nuits d’été, l’étang brille grâce à lui.', 1],
  ['citrouille', 'Poisson-citrouille', 'etang', [A], 4, [20, 40], ['jade', 'lilas'], 'Il dit « bouh » avec des bulles.', 1],
  ['sapin', 'Poisson-sapin', 'etang', [H], 4, [18, 34], ['lagon', 'rose'], 'Personne ne sait qui lui accroche ses guirlandes.', 1],
];
export const POISSONS = Object.fromEntries(LISTE.map(([id, nom, lieu, saisons, rare, taille, teintes, mot, saisonnier]) => [id, { genre: 'poisson', nom, lieu, saisons, rare, taille, teintes, mot, ...(saisonnier ? { saisonnier: true } : {}) }]));
export const ORDRE = Object.keys(POISSONS);

/** « corail », « nuit étoilée »… pour ce poisson-là. */
export const nomColoris = (id, c) => COLORIS[c].nom || TEINTES[POISSONS[id].teintes[c - 1]];

// ---------- Le hasard : quelle espèce, quelle robe, quelle taille ----------

function tirer(liste, poids, alea) {
  let r = alea() * liste.reduce((s, x, i) => s + poids(x, i), 0);
  for (let i = 0; i < liste.length; i++) { r -= poids(liste[i], i); if (r <= 0) return liste[i]; }
  return liste[liste.length - 1];
}
export const poissonsDe = (lieu, saison) => ORDRE.filter((id) => POISSONS[id].lieu === lieu && POISSONS[id].saisons.includes(saison));
/** On tire d'abord la rareté, puis l'espèce : les poissons courants reviennent souvent, et un rare reste un événement. */
export function quiMord(lieu, saison, { pluie = false, alea = Math.random } = {}) {
  const ici = poissonsDe(lieu, saison), rangs = [1, 2, 3, 4, 5].filter((r) => ici.some((id) => POISSONS[id].rare === r));
  const rang = tirer(rangs, (r) => RARETES[r].chance[pluie ? 1 : 0], alea);
  return tirer(ici.filter((id) => POISSONS[id].rare === rang), () => 1, alea);
}
export const tirerColoris = (alea = Math.random) => COLORIS.indexOf(tirer(COLORIS, (c) => c.chance, alea));

const PART_MIN = 0.35, PART_PETIT = 0.6; // le plus petit fait un gros tiers de la taille habituelle ; en dessous de 60 %, il est tout petit
const seuilGeant = ([typ, record]) => typ + 0.6 * (record - typ);
const arrondir = (cm) => (cm < 30 ? Math.round(cm * 10) / 10 : Math.round(cm));
export const tailleMin = (id) => arrondir(POISSONS[id].taille[0] * PART_MIN);
/** Une loi normale (moyenne 0, écart 1). */
const normale = (alea) => Math.sqrt(-2 * Math.log(1 - alea())) * Math.cos(2 * Math.PI * alea());
/**
 * La taille, en cm. Presque tous sont ordinaires. Même en ferrant très vite, un sur sept est gros, et un sur cent est un géant
 * (un sur cinq cents si l'on ferre au dernier moment). Et parmi les géants, presque tous le sont de peu : approcher le record
 * de l'espèce est l'affaire de toute une vie de pêche. `vitesse` : 0 (de justesse) à 1 (un éclair).
 */
export function tirerTaille(id, vitesse = 0.5, alea = Math.random) {
  const { taille } = POISSONS[id], [typ, record] = taille, geant = seuilGeant(taille), petit = typ * PART_PETIT, r = alea();
  if (r < 0.002 + 0.009 * vitesse) return arrondir(geant + (record - geant) * alea() ** 3);
  if (r > 0.9 + 0.05 * vitesse) return arrondir(typ * PART_MIN + (petit - typ * PART_MIN) * alea() ** 0.6);
  for (let k = 0; k < 20; k++) { const t = typ * (0.86 + 0.14 * vitesse + 0.14 * normale(alea)); if (t > petit && t < geant) return arrondir(t); }
  return typ;
}
/** À quelle vitesse on a ferré : 1 sous 0,3 seconde (un vrai éclair), 0 au bout de 1,8 seconde. */
export const vitesseFerrage = (ms) => Math.min(1, Math.max(0, 1 - (ms - 300) / 1500));

// ---------- La taille, en mots et en image ----------

/** Du tout petit au géant. `coups` : combien de fois tirer au bon moment ; `zone` : la part verte de la barre ; `trajet` : une traversée du curseur, en ms. */
export const CLASSES = [
  { id: 'mini', nom: 'Tout petit', coups: 2, zone: 0.3, trajet: 1600 },
  { id: 'petit', nom: 'Petit', coups: 3, zone: 0.25, trajet: 1400 },
  { id: 'moyen', nom: 'Belle taille', coups: 3, zone: 0.205, trajet: 1220 },
  { id: 'gros', nom: 'Gros', coups: 4, zone: 0.175, trajet: 1100 },
  { id: 'geant', nom: 'Géant', coups: 6, zone: 0.15, trajet: 1000 },
];
export function classeTaille(id, cm) {
  const { taille } = POISSONS[id], f = cm / taille[0];
  return cm >= arrondir(seuilGeant(taille)) ? 4 : f < PART_PETIT ? 0 : f < 0.86 ? 1 : f < 1.15 ? 2 : 3;
}
/** Où tombe cette taille sur la courbe, de 0 (le plus petit) à 100 (le record) ; la taille habituelle est à 46. */
export function surLaCourbe(id, cm) {
  const [typ, record] = POISSONS[id].taille, min = typ * PART_MIN;
  return Math.min(100, Math.max(0, cm < typ ? (46 * (cm - min)) / (typ - min) : 46 + (54 * (cm - typ)) / (record - typ)));
}
/** « 12,4 cm », « 1,62 m ». */
export const enCm = (cm) => (cm >= 100 ? `${(cm / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\u00a0m` : `${cm.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}\u00a0cm`);
const COMPARAISONS = [[2, 'un petit pois'], [3.5, 'un timbre-poste'], [6, 'une allumette'], [9, 'une carte à jouer'], [13, 'une cuillère à café'], [18, 'un crayon'], [24, 'une fourchette'], [30, 'un cahier'], [38, 'une bouteille'], [50, 'un chat'], [64, 'un parapluie plié'], [80, 'une baguette de pain'], [110, 'une guitare'], [150, 'un enfant de dix ans'], [185, 'un grand monsieur'], [230, 'un lit'], [320, 'une barque'], [480, 'une voiture'], [750, 'une camionnette'], [Infinity, 'un autobus']];
export const comparaison = (cm) => COMPARAISONS.find(([n]) => cm < n)[1];

// ---------- Remonter la ligne ----------

export const FIL = 3; // au troisième raté, il se décroche
/** Ce qu'il faut pour remonter ce poisson. Deux échecs de suite, et la barre se fait plus douce, sans le dire. */
export function combat(id, cm, rates = 0) {
  const c = CLASSES[classeTaille(id, cm)], r = POISSONS[id].rare - 1, aide = Math.min(3, Math.max(0, rates - 1));
  return { coups: c.coups, zone: c.zone - 0.006 * r + 0.035 * aide, trajet: c.trajet - 25 * r + 110 * aide };
}
/** Après un raté, un gros ou un géant reprend un peu de fil : il faudra tirer un coup de plus. */
export const apresRate = (fait, classe) => (classe >= 3 ? Math.max(0, fait - 1) : fait);
/** La position du curseur (0 à 1) : il va, il vient, à vitesse constante. */
export const curseur = (ms, trajet) => { const x = (ms / trajet) % 2; return x < 1 ? x : 2 - x; };
/** Le coup : 0 raté, 1 dans le vert, 2 en plein milieu (il compte double). `centre` : le milieu de la zone. */
export function juger(x, centre, zone) { const d = Math.abs(x - centre); return d <= zone * 0.17 ? 2 : d <= zone / 2 ? 1 : 0; }
/** Une nouvelle zone, loin de la précédente : le geste change à chaque coup. */
export function placerZone(zone, avant = null, alea = Math.random) {
  const bord = zone / 2 + 0.03;
  let c = 0.5;
  for (let k = 0; k < 12; k++) { c = bord + alea() * (1 - 2 * bord); if (avant === null ? c > 0.45 : Math.abs(c - avant) > 0.22) break; }
  return c;
}

// ---------- Le livre de pêche ----------

/** Une page : la plus grande et la plus petite prise, et combien de fois chaque coloris. e.nature.livre = { id: { max, min, c: [6 nombres], jour } } */
export const page = (e, id) => e.nature.livre[id] || null;
/** On range la prise dans le livre : { record, avant, robe } (robe : un coloris jamais vu, autre que le naturel). */
export function consigner(e, id, cm, coloris, jour) {
  const p = (e.nature.livre[id] ||= { max: null, min: null, c: [0, 0, 0, 0, 0, 0], jour }), avant = p.max;
  const record = avant === null || cm > avant, robe = coloris > 0 && !p.c[coloris];
  if (record) { p.max = cm; p.jour = jour; }
  if (p.min === null || cm < p.min) p.min = cm;
  p.c[coloris]++;
  return { record, avant, robe };
}
export const robesVues = (e, id) => (page(e, id)?.c || []).filter(Boolean).length;
export const totalRobes = (e) => ORDRE.reduce((s, id) => s + robesVues(e, id), 0);

// ---------- L'image ----------

const COLS = 3; // trois poissons par rangée, six coloris chacun
export const casePoisson = (id, coloris = 0) => { const i = ORDRE.indexOf(id); return [(i % COLS) * COLORIS.length + coloris, Math.floor(i / COLS)]; };
export const PLANCHE = { cols: COLS * COLORIS.length, rangs: Math.ceil(ORDRE.length / COLS), cote: 24 };
/** Un poisson en HTML, de `taille` pixels (planche assets/ile/poissons.png). Le doré et le nacré scintillent. */
export function imagePoisson(id, taille, coloris = 0, classe = '') {
  const [c, r] = casePoisson(id, coloris);
  return `<span class="poisson ${coloris > 3 ? 'brille' : ''} ${classe}" style="--tc:${c};--tr:${r};--ts:${taille}px" aria-hidden="true"></span>`;
}
