// Tuiles « Tiny Islands » (Majadroid, CC0) : coordonnées dans assets/ile/tuiles.png (tuiles de 16 px, 14 × 10)
// et petites fonctions pour les afficher en pixel art net (classe CSS .tuile dans base.css).

export const T = {
  eau: [3, 2],
  vagues: [[4, 2], [5, 2], [6, 2], [7, 2], [8, 2]],
  // côtes : tuiles d'eau qui bordent la terre (ex. coinNO = l'eau au nord-ouest d'une île)
  coinNO: [0, 0], bordN: [1, 0], coinNE: [2, 0],
  bordO: [0, 1], herbe: [1, 1], bordE: [2, 1],
  coinSO: [0, 2], bordS: [1, 2], coinSE: [2, 2],
  lac: { no: [3, 0], ne: [4, 0], so: [3, 1], se: [4, 1] },
  foret: [5, 0], arbres: [5, 1], montagne: [6, 0], rochers: [6, 1],
  bateaux: [[0, 9], [1, 9], [2, 9], [3, 9], [4, 9], [5, 9], [6, 9], [7, 9]],
  icones: { bois: [0, 4], pierre: [1, 4], galets: [2, 4], ble: [3, 4], laine: [4, 4], marteau: [5, 4], epee: [6, 4], piece: [7, 4], habitant: [8, 4] },
  // bâtiments : colonne de la version posée sur l'herbe ; rangées 5, 6, 7 (et 8 pour le village) = niveaux 1, 2, 3 (4)
  batiments: { hameau: 1, maison: 3, champ: 5, ferme: 7, chateau: 9, port: 11, village: 13 },
};

/**
 * Planche « assets/ile/sprites.png » (16 × 19 cases, fond transparent), dessinée par scripts/generer-sprites.mjs :
 * villageois animés, animaux, chantiers, décor et outils, tous dans la palette de Tiny Islands et sans contour noir.
 */
export const S = {
  habitant: (variante, image) => [image, variante], // variante 0..4 ; image 0 debout, 1-2 marche, 3-4 travail, 5-6 porte
  mouton: [[0, 5], [1, 5]], poule: [[2, 5], [3, 5]], mouette: [[4, 5], [5, 5]], bouteille: [6, 5], broussailles: [7, 5], piece: [12, 5], lots: { sachet: [8, 5], boite: [9, 5], coffret: [10, 5] },
  chat: [[6, 9], [7, 9]], papillon: [[4, 9], [5, 9]], ailes: [[8, 9], [9, 9]],
  helice: [[10, 11], [11, 11]], fiole: [12, 11], vapeur: [13, 11], train: [14, 11], trainFace: [15, 11],
  chantier: [[0, 6], [1, 6], [2, 6]], souche: [3, 6], gravats: [4, 6], etang: [5, 6], pousse: [7, 6],
  fleurs: [6, 6], fleurs2: [11, 6],
  pins: [[0, 10], [1, 10], [2, 10], [3, 10]], rochers: [[4, 10], [5, 10]], etoile: [7, 10],
  decor: {
    automne: [0, 7], sapin: [1, 7], arbre: [2, 7], buisson: [3, 7], champignons: [4, 7], ruche: [5, 7], puits: [6, 7], panneau: [7, 7], fleurs: [6, 6],
    banc: [0, 8], lampadaire: [1, 8], rosiers: [2, 8], tulipes: [3, 8], statue: [4, 8], cerisier: [5, 8], topiaire: [6, 8], arche: [7, 8], charrette: [8, 8],
    epouvantail: [9, 8], nenuphars: [10, 8], pont: [11, 8], kiosque: [13, 8], doree: [14, 8], pique: [15, 8],
    cadran: [0, 11], montgolfiere: [1, 11], telegraphe: [2, 11], reverbere: [3, 11], auto: [4, 11], antenne: [5, 11], panneaux: [6, 11], eolienne: [7, 11], robot: [8, 11], bulle: [9, 11],
    bonhomme: [0, 9], noel: [1, 9], citrouilles: [2, 9], oeufs: [3, 9],
    fusees: [10, 9], coeur: [11, 9], lapin: [12, 9], cloche: [13, 9], muguet: [14, 9], bouquet: [15, 9],
    balancelle: [8, 10], gramophone: [9, 10], fanions: [10, 10], lampions: [11, 10], fantome: [12, 10], chaudron: [13, 10], traineau: [14, 10], cadeaux: [15, 10],
    pots: [0, 12], boite: [1, 12], nichoir: [2, 12], parasol: [3, 12], moulinet: [4, 12], brouette: [5, 12], vasque: [6, 12], nain: [7, 12], balancoire: [8, 12], tonnelle: [9, 12], mare: [10, 12], coq: [11, 12], toboggan: [12, 12], hamac: [13, 12], feu: [14, 12], lavande: [15, 12],
    tournesols: [0, 13], transat: [1, 13], jet: [2, 13], barque: [3, 13], velo: [4, 13], niche: [5, 13], lessive: [6, 13], sable: [7, 13], horloge: [8, 13], manege: [9, 13], cabane: [10, 13], palmier: [11, 13], chatpierre: [12, 13], paon: [13, 13], longuevue: [14, 13], lanternes: [15, 13],
    fontaine2: [0, 14], roue: [1, 14], minuscule: [2, 14], rose: [3, 14], etoiles: [4, 14], licorne: [5, 14], palette: [6, 14], aquarium: [7, 14], voliere: [8, 14], corbeille: [9, 14], chevalet: [10, 14], trophee: [0, 15],
    renne: [0, 18], painepices: [1, 18], cassenoisette: [2, 18], bouleneige: [3, 18], trainnoel: [4, 18], cheminee: [5, 18], sucres: [6, 18], courrier: [7, 18], lutin: [8, 18],
  },
  // les collections (src/ile/nature.js ; les poissons ont leur planche, voir src/ile/poissons.js), et le petit matériel de la pêche et du potager
  nature: {
    citron: [0, 16], aurore: [1, 16], pieride: [2, 16], machaon: [3, 16], tortue: [4, 16], azure: [5, 16], paonjour: [6, 16], vulcain: [7, 16], belledame: [8, 16], flambe: [9, 16], morio: [10, 16], phalene: [11, 16], tulipe: [12, 16], jonquille: [13, 16], pivoine: [14, 16], tournesol: [15, 16],
    coquelicot: [0, 17], lavandebrin: [1, 17], rosefleur: [2, 17], chrysantheme: [3, 17], dahlia: [4, 17], cyclamen: [5, 17], perceneige: [6, 17], rosenoel: [7, 17], radis: [8, 17], fraise: [9, 17], tomate: [10, 17], carotte: [11, 17], aubergine: [12, 17], potiron: [13, 17], poireau: [14, 17], chou: [15, 17],
  },
  peche: { ponton: [1, 15], pilotis: [2, 15], algue: [[3, 15], [4, 15]], corail: [5, 15], roseau: [6, 15], coquillage: [7, 15], livre: [8, 15], pecheur: [[9, 15], [10, 15]], nenuphar: [11, 15], rocher: [12, 15], nuage: [13, 15], bouee: [14, 15], bulles: [15, 15] },
  bouchon: [11, 14], arrosoir: [12, 14], graines: [13, 14], germe: [14, 14], pousseHaute: [15, 14],
  pontVertical: [12, 8],
  outils: { hache: [8, 7], pioche: [9, 7], pelle: [10, 7], fourche: [11, 7], seau: [13, 7] },
};

/**
 * Planche « assets/ile/batiments.png » : une rangée par bâtiment, une colonne par niveau (5, 6 ou 8), en cases de 16 × 32 (le bas de
 * 16 px est la case de l'île, le haut dépasse au nord). hauts : le premier pixel dessiné, niveau par niveau
 * (« HAUTS=1 npm run sprites » les affiche ; pour le moulin, la place des ailes est comptée).
 */
export const BATIS = {
  hameau: { rang: 0, hauts: [16, 16, 16, 11, 10, 8, 6, 9] },
  champ: { rang: 1, hauts: [16, 16, 16, 15, 13, 10, 10, 7] },
  carriere: { rang: 2, hauts: [16, 16, 16, 9, 9, 11, 10, 8] },
  maison: { rang: 3, hauts: [16, 16, 16, 13, 9, 7, 4, 2] },
  ferme: { rang: 4, hauts: [16, 16, 16, 14, 10, 10, 7, 16] },
  atelier: { rang: 5, hauts: [16, 14, 12, 5, 4] },
  village: { rang: 6, hauts: [16, 16, 16, 16, 6, 5, 1, 2] },
  port: { rang: 7, hauts: [16, 16, 16, 7, 4, 6, 1, 3] },
  chateau: { rang: 8, hauts: [16, 16, 16, 9, 2] },
  moulin: { rang: 9, hauts: [13, 11, 9, 7, 5, 5, 5, 5] },
  marche: { rang: 10, hauts: [16, 16, 16, 14, 6] },
  chapelle: { rang: 11, hauts: [16, 12, 11, 9, 8] },
  bibliotheque: { rang: 12, hauts: [16, 16, 16, 11, 7] },
  salon: { rang: 13, hauts: [16, 16, 11, 11, 3] },
  pavillon: { rang: 14, hauts: [16, 16, 12, 9, 6] },
  fontaine: { rang: 15, hauts: [16, 16, 14, 10, 7] },
  club: { rang: 16, hauts: [16, 16, 11, 11, 0] },
  theatre: { rang: 17, hauts: [16, 13, 14, 12, 3] },
  academie: { rang: 18, hauts: [16, 13, 6, 7, 2, 6] },
  forge: { rang: 19, hauts: [16, 16, 13, 10, 7] },
  serre: { rang: 20, hauts: [16, 16, 16, 16, 9] },
  gare: { rang: 21, hauts: [16, 16, 12, 13, 3] },
  manufacture: { rang: 22, hauts: [16, 15, 13, 8, 6] },
  centrale: { rang: 23, hauts: [16, 13, 11, 10, 1] },
  cinema: { rang: 24, hauts: [15, 14, 12, 9, 0] },
  planetarium: { rang: 25, hauts: [16, 16, 12, 10, 8] },
  fusee: { rang: 26, hauts: [16, 15, 7, 5, 3] },
  potager: { rang: 27, hauts: [16, 16, 14, 13, 13] },
  musee: { rang: 28, hauts: [16, 16, 16, 14, 1] },
  pagode: { rang: 29, hauts: [16, 16, 13, 7, 0] },
  souvenirs: { rang: 30, hauts: [16, 16, 16, 12, 4] },
};

/** Un bâtiment en HTML, entier, dans un carré de `taille` pixels. */
export function bati(type, niveau, taille, teinte = '') {
  const { rang, hauts } = BATIS[type], n = Math.min(hauts.length, Math.max(1, niveau)), h = 32 - hauts[n - 1];
  return `<span class="bati-cadre" style="--taille:${taille}px;--h:${h}" aria-hidden="true"><span class="bati ${teinte ? `teinte-${teinte}` : ''}" style="--tc:${n - 1};--tr:${rang}"></span></span>`;
}

/** Une case de la planche de sprites, de `taille` pixels. */
export function sprite([c, r], taille, classe = '', style = '') {
  return `<span class="sprite ${classe}" style="--tc:${c};--tr:${r};--ts:${taille}px;${style}" aria-hidden="true"></span>`;
}

/** Coordonnées d'un bâtiment à un niveau donné (1 à 3, ou 4 pour le village). */
export const tuileBatiment = (type, niveau = 1) => [T.batiments[type], 4 + Math.min(niveau, type === 'village' ? 4 : 3)];

/** Une tuile en HTML (span), de `taille` pixels. */
export function tuile([c, r], taille, classe = '', style = '') {
  return `<span class="tuile ${classe}" style="--tc:${c};--tr:${r};--ts:${taille}px;${style}" aria-hidden="true"></span>`;
}

/**
 * Un îlot rectangulaire de `l` × `h` cases de terre, entouré de sa côte (donc (l + 2) × (h + 2) tuiles).
 * @param {Array} contenu  tableau de h × l coordonnées de tuiles (ou null pour l'herbe)
 */
export function ilot(l, h, taille, contenu = []) {
  let html = `<span class="ilot" style="--ts:${taille}px;grid-template-columns:repeat(${l + 2}, ${taille}px)" aria-hidden="true">`;
  for (let y = -1; y <= h; y++) {
    for (let x = -1; x <= l; x++) {
      let t;
      if (y === -1) t = x === -1 ? T.coinNO : x === l ? T.coinNE : T.bordN;
      else if (y === h) t = x === -1 ? T.coinSO : x === l ? T.coinSE : T.bordS;
      else if (x === -1) t = T.bordO;
      else if (x === l) t = T.bordE;
      else t = contenu[y * l + x] || T.herbe;
      html += tuile(t, taille);
    }
  }
  return html + '</span>';
}

/** Bois, pierre et blé : dans leur tuile de 16 pixels, le dessin est calé en bas à droite. On n'en montre que ses 11 pixels, bien centrés. */
const CENTRER = { bois: '0 -14%', pierre: '-14% 0', ble: '0 -9%' };
export function iconeRes(res, taille) {
  const [c, r] = T.icones[res], coin = 5 / 16;
  return `<span class="tuile" style="--tc:${c + coin};--tr:${r + coin};--ts:${(taille * 16) / 11}px;width:${taille}px;height:${taille}px;translate:${CENTRER[res]}" aria-hidden="true"></span>`;
}
