// La suite des paysages de la route (thèmes 11 à 37, jours 101 à 365) : de la Lune à la fête foraine.
// Pour chaque thème : son sol, sa rive (le bord sud, du bas vers le haut), son chemin, et ce qu'on y rencontre.
import { S } from '../core/tuiles.js';
import { hash, bruit, trame, mod, semis, TOUFFE, FLEUR, GALET, eau, sentier, planches, dalles, R, P } from './matiere.js';

/** Les dessins des rangées 10 à 23 de route.png (scripts/pixels/route-suite.mjs), dans l'ordre. */
export const DESSINS_SUITE = [
  ['crateres', 'drapeau', 'rover', 'baseLunaire', 'atterrisseur', 'cristaux', 'plantesRoses', 'amiVert'],
  ['sucettes', 'petitGateau', 'cornet', 'sucresOrge', 'painEpices', 'pieceMontee', 'guimauves', 'bonbons'],
  ['oursBlanc', 'traineau', 'phoque', 'sapinsEtoiles', 'maisonRouge', 'drakkar', 'baleine', 'iceberg'],
  ['tulipes', 'moulinHollande', 'velo', 'fromages', 'tonneaux', 'treille', 'domaine', 'oies'],
  ['tournesols', 'tracteur', 'pigeonnier', 'torii', 'cerisier', 'pagode', 'lanternePierre', 'carpes'],
  ['bambous', 'panda', 'maisonThe', 'lampions', 'buffle', 'huttePaille', 'gerbes', 'grenouille'],
  ['temple', 'ara', 'fougere', 'singe', 'acacia', 'girafe', 'elephant', 'lion'],
  ['pyramides', 'chameau', 'dune', 'tenteNomade', 'coupoles', 'tapis', 'epices', 'lampes'],
  ['coraux', 'poissons', 'tortue', 'algues', 'sousMarin', 'meduses', 'tresor', 'pieuvre'],
  ['pilotis', 'pirogue', 'dauphin', 'volcan', 'braises', 'diplodocus', 'triceratops', 'oeufs'],
  ['champiGeant', 'maisonChampi', 'escargot', 'licorne', 'fleursLune', 'fontaine', 'lutin', 'herisson'],
  ['manoir', 'chatBarriere', 'fantomes', 'arbreLanternes', 'sapinNoel', 'cadeaux', 'petitTrain', 'renne'],
  ['immeubles', 'kiosque', 'reverbere', 'taxi', 'topiaires', 'chateau', 'grandeRoue', 'manege'],
  ['chapiteau', 'ballons', 'barbesPapa', 'statue', 'paon', 'archeRoses', 'horloge', 'feuArtifice'],
];

// ---------- Les sols ----------

/** Un sol simple : deux teintes en grandes taches, et un semis de détails. */
const pre = ([fonce, clair], motifs, { pas = 10, chance = 0.3, g = 300, seuil = 0.56 } = {}) => (x, a) =>
  semis(x, a, pas, chance, g, motifs) || (bruit(x / 23, a / 14, g + 2) > seuil ? clair : fonce);
/** Des rangs de cultures en travers, avec des allées : `rang(r, x, ligne)` colore les lignes 0 à pas - 1. */
const champs = (fond, rang, { pas = 8, g = 340, taille = 46, part = 0.4 } = {}) => (x, a, l, d) => {
  if (d < 16 || bruit(x / taille, a / 40, g) < part) return fond(x, a, l, d);
  const y = a + Math.round(x * 0.2 + Math.sin(x / 13) * 1.6);
  return rang(mod(y, pas), x, Math.floor(y / pas)) || fond(x, a, l, d);
};
/** Un pavage : des carreaux de `t` pixels, joints compris. */
const pavage = (t, joint, teintes, g) => (x, a) => {
  const r = Math.floor(a / t), i = x + (r % 2 ? Math.floor(t / 2) : 0);
  return mod(a, t) === 0 || mod(i, t) === 0 ? joint : teintes[Math.floor(hash(Math.floor(i / t), r, g) * teintes.length)];
};
const VERT_TENDRE = pre(['#74b04c', '#82bd57'], [TOUFFE('#559038', '#a8da78'), TOUFFE('#559038', '#a8da78'), FLEUR('#ffffff', '#ffd84a', '#559038')]);
const TERRE_OCRE = pre(['#c9a862', '#d6b872'], [TOUFFE('#8f8a3c', '#c4c060'), GALET('#a5854a', '#f0dca8')], { g: 311 });
const NEIGE_NUIT = pre(['#9fb4dc', '#b0c4e8'], [{ l: ['.##.', '#..#'], '#': '#8aa0cc' }, { l: ['.#.', '###', '.#.'], '#': '#dce8ff' }, { l: ['###'], '#': '#c8d8f4' }], { pas: 12, g: 312 });
const PAVES = pavage(8, '#a89aa8', ['#c4b6c2', '#cdc0ca', '#bcaebb', '#d5c9d2'], 313);
const CARREAUX = pavage(9, '#c98f5a', ['#e8bf86', '#efcb96', '#e0b278', '#f4d6a6'], 314);

export const SOLS_SUITE = {
  lune(x, a) {
    const cx = Math.floor(x / 30), cy = Math.floor(a / 24), k = hash(cx, cy, 301); // des petits cratères
    if (k > 0.45) {
      const r = 3 + k * 5, dx = mod(x, 30) - 9 - hash(cx, cy, 302) * 12, dy = (mod(a, 24) - 8 - hash(cx, cy, 303) * 8) * 1.7, d = Math.hypot(dx, dy);
      if (d < r) return d > r - 1.6 ? (dy > 0 ? '#8f93ad' : '#eceef8') : '#a3a7c0';
    }
    return semis(x, a, 12, 0.22, 304, [GALET('#9599b2', '#e4e6f2'), { l: ['##'], '#': '#a3a7c0' }]) || (bruit(x / 26, a / 15, 305) > 0.56 ? '#cdd0e0' : '#bfc2d6');
  },
  rose: pre(['#e08aa4', '#eb9cb2'], [GALET('#c06a8c', '#ffc8d6'), { l: ['.o.', 'o#o', '.#.'], '#': '#4a9a8a', o: '#7fe0c4' }, { l: ['##..#', '.##..'], '#': '#cf7694' }, { l: ['.#.', '###'], '#': '#b88cf0' }], { g: 320 }),
  bonbons(x, a) { // du glaçage et des vermicelles
    const v = bruit(x / 28, a / 18, 325);
    return semis(x, a, 8, 0.4, 326, [{ l: ['##'], '#': '#ff6f9c' }, { l: ['#', '#'], '#': '#5fb8e8' }, { l: ['.#', '#.'], '#': '#ffb82c' }, { l: ['#.', '.#'], '#': '#7fc850' }, { l: ['##'], '#': '#ffffff' }])
      || (v > 0.6 ? '#fff2f6' : v > 0.575 ? '#f2b4ca' : '#fbd0de');
  },
  aurores: NEIGE_NUIT,
  fjord(x, a) { return eau(x, a, '#3f86a8', '#387c9e'); },
  tulipes: champs(VERT_TENDRE, (r, x, n) => {
    const C = [['#b8322c', '#ee5a44', '#ff9480'], ['#d99a1c', '#ffd23c', '#fff0a0'], ['#c9487c', '#ff86b4', '#ffc4da'], ['#7a4ac0', '#a97af0', '#d8bcff'], ['#cfc6d8', '#ffffff', '#ffffff']][mod(Math.floor(n / 2), 5)];
    return r === 0 ? '#3f7a34' : r === 1 ? '#56953f' : r < 5 ? (mod(x + n * 2, 4) === 3 ? '#56953f' : C[r === 2 ? 0 : r === 3 ? 1 : 2]) : r === 5 ? (mod(x + n * 2, 4) === 1 ? C[1] : '#74b04c') : null;
  }, { g: 341 }),
  vignes: champs(pre(['#a9b858', '#b6c465'], [TOUFFE('#83943c', '#d0dc84'), { l: ['##'], '#': '#96a64a' }], { g: 330 }), (r, x, n) => {
    const p = mod(x + n * 3, 7);
    return r === 0 ? '#8f6b42' : r === 1 ? (p === 3 ? '#6b4a30' : '#b08a58') : r < 5 ? (hash(x, r + n * 9, 331) > 0.86 ? '#8a57b8' : p < 2 ? '#4a7a34' : r === 4 ? '#8fbf55' : '#649a40') : r === 5 && p > 2 ? '#8fbf55' : null;
  }, { g: 342, pas: 9 }),
  tournesols: champs(pre(['#a4b84c', '#b2c45a'], [TOUFFE('#7f9434', '#ccd878'), FLEUR('#ffd23c', '#8a5a2c', '#7f9434')], { g: 332 }), (r, x, n) => {
    const p = mod(x + (n % 2) * 3, 6);
    if (r > 2 && r < 7 && p < 4) { const coin = (r === 3 || r === 6) && (p === 0 || p === 3); if (!coin) return (r === 4 || r === 5) && (p === 1 || p === 2) ? '#7a4a24' : r === 6 ? '#ffe684' : '#ffc92c'; }
    return r < 4 ? (p === 1 ? '#4a7a2c' : '#658f34') : '#7fa53e';
  }, { g: 343, part: 0.42 }),
  cerisiers: pre(['#8cc268', '#9acd76'], [{ l: ['##'], '#': '#ffd0e0' }, { l: ['#.', '##'], '#': '#ffb4cc' }, { l: ['#'], '#': '#ffffff' }, TOUFFE('#6aa04c', '#bce49a'), { l: ['.#', '##'], '#': '#ffc4d8' }], { pas: 7, chance: 0.42, g: 350 }),
  bambous(x, a, l, d) {
    if (d > 22) { const i = mod(x + Math.floor(bruit(1, a / 60, 351) * 6), 11), k = hash(Math.floor((x + Math.floor(bruit(1, a / 60, 351) * 6)) / 11), 7, 352); if (i < 3 && k > 0.45) return mod(a + Math.floor(k * 30), 13) === 0 ? '#a8d070' : ['#3f7a40', '#5a9a48', '#74b25a'][i]; }
    return semis(x, a, 9, 0.3, 353, [TOUFFE('#3f7f3f', '#8cc862'), { l: ['##.', '.##'], '#': '#a8c060' }]) || (bruit(x / 22, a / 14, 354) > 0.56 ? '#5fa050' : '#549448');
  },
  rizieres(x, a, l, d) { // des bassins en terrasses qui suivent les courbes du terrain
    const h = bruit(x / 52, a / 44, 355) * 9 + a / 36, n = Math.floor(h), f = h - n;
    if (d < 11) return mod(x + a, 5) ? '#7fb048' : '#94c45a';
    if (f < 0.09) return '#6f8a3c'; if (f < 0.17) return '#9cc85a';
    if (mod(x + n * 2, 5) === 0 && mod(a + n, 6) < 3) return hash(n, 4, 356) > 0.5 ? '#a8d85c' : '#d8d060';
    return f > 0.88 ? '#d8f0f8' : bruit(x / 14, a / 10, 357) > 0.55 ? '#94cbe4' : '#84bedc';
  },
  jungle: pre(['#2f8048', '#3a9052'], [TOUFFE('#1f6438', '#6cc45c'), { l: ['.o.', 'o#o', 'o#o', '.#.'], '#': '#1f6438', o: '#54b04e' }, FLEUR('#ff6f5a', '#ffe066', '#1f6438'), { l: ['oo#', '.#.'], '#': '#23703c', o: '#8ad85e' }, FLEUR('#ff9cdc', '#ffffff', '#1f6438')], { pas: 8, chance: 0.42, g: 360 }),
  savane: pre(['#dcb75c', '#e6c56e'], [TOUFFE('#b08c38', '#f4e09a'), TOUFFE('#b08c38', '#f4e09a'), GALET('#b08a50', '#f4dcae'), { l: ['####', '.##.'], '#': '#cca44c' }], { g: 361 }),
  desert(x, a) { // des dunes qui ondulent
    const y = a + Math.sin(x / 19) * 5 + bruit(x / 40, a / 60, 362) * 22, r = mod(y, 26);
    return semis(x, a, 26, 0.12, 363, [GALET('#c99a58', '#fff0c8')]) || (r < 1.3 ? '#d9a45a' : r < 6 ? '#e6b86e' : r > 24.5 ? '#fff0c4' : mod(y, 5) < 0.8 && bruit(x / 18, a / 12, 364) > 0.5 ? '#ecc684' : '#f3d292');
  },
  orient: CARREAUX,
  iles(x, a) { return eau(x, a, '#45c4d0', '#3bb8c8'); },
  recif: pre(['#4fb0c4', '#5cbccc'], [{ l: ['##'], '#': '#ff8a9a' }, GALET('#3f98ae', '#c0f0f0'), { l: ['.o.', 'o#o', '.#.'], '#': '#2f8f7a', o: '#5fd0a0' }, { l: ['#..#', '.##.'], '#': '#74cedc' }, { l: ['.#.', '###', '#.#'], '#': '#ffb45a' }], { g: 370, pas: 12 }),
  abysses(x, a) {
    if (hash(x, a, 371) > 0.996) return ['#8ff0e0', '#a8c8ff', '#f0b0f0'][Math.floor(hash(x, a, 372) * 3)];
    const b = bruit(x / 40, a / 26, 373) * 0.75 + bruit(x / 13, a / 10, 374) * 0.25 + (trame(x, a) - 0.5) * 0.08;
    return b > 0.64 ? '#2f6a9c' : b > 0.52 ? '#285c8e' : b > 0.38 ? '#224f80' : '#1d4472';
  },
  volcan(x, a, l, d) { // de la roche sombre, et des veines de lave qui rougeoient
    const v = Math.abs(bruit(x / 30, a / 24, 375) - 0.5);
    if (d > 13 && v < 0.034) return v < 0.012 ? '#ffd85a' : v < 0.023 ? '#ff9a3c' : '#e8602c';
    if (d > 13 && v < 0.047) return '#5c4452';
    return semis(x, a, 11, 0.24, 376, [GALET('#66505e', '#b094a4'), TOUFFE('#5f8a4a', '#93c060'), { l: ['##'], '#': '#715a68' }]) || (bruit(x / 24, a / 15, 377) > 0.56 ? '#8f7684' : '#836a78');
  },
  dinosaures: pre(['#8ab04a', '#98bd58'], [TOUFFE('#5f8a34', '#c0de7c'), { l: ['o.#.o', '.o#o.', '..#..'], '#': '#4f7f34', o: '#6aa83e' }, GALET('#8a8458', '#dcd8ac'), { l: ['#.#.#', '.###.', '..#..'], '#': '#7a9c40' }], { g: 380 }),
  champignons: pre(['#5f7f78', '#6c8d84'], [{ l: ['.oo.', 'oooo', '.##.', '.##.'], '#': '#efe6dc', o: '#e06a6a' }, { l: ['.oo.', 'oooo', '.##.'], '#': '#efe6dc', o: '#a77be0' }, TOUFFE('#466860', '#9cc4a8'), TOUFFE('#466860', '#9cc4a8'), { l: ['##'], '#': '#83a598' }], { g: 382 }),
  fees: pre(['#5a6fb0', '#667cbe'], [FLEUR('#ffd0f4', '#ffffff', '#4a8f9a'), FLEUR('#a0f0e0', '#ffffff', '#4a8f9a'), TOUFFE('#4a5c9c', '#8fb8e0'), { l: ['.#.', '#o#', '.#.'], '#': '#8fa0e0', o: '#fff6c0' }, TOUFFE('#4a5c9c', '#8fb8e0')], { g: 384 }),
  citrouilles: pre(['#7a6a9c', '#8776a8'], [{ l: ['.t.', 'ooo', 'ooo'], t: '#6a9a4a', o: '#f0903c' }, TOUFFE('#5f5080', '#ab9acb'), { l: ['.#', '##'], '#': '#d9702c' }, { l: ['##', '#.'], '#': '#e8a03c' }, TOUFFE('#5f5080', '#ab9acb')], { g: 386, pas: 11 }),
  noel: pre(['#e4eef8', '#f4f9ff'], [{ l: ['.##.', '#..#'], '#': '#c9dbec' }, { l: ['.r.', 'rgr', '.g.'], r: '#e8453c', g: '#3f8f52' }, { l: ['.#.', '###', '.#.'], '#': '#ffffff' }, { l: ['###'], '#': '#d0e0f0' }], { pas: 12, g: 388 }),
  ville(x, a, l, d) {
    if (d > 30 && bruit(x / 50, a / 46, 390) > 0.6) return pre(['#78b058', '#86bc64'], [FLEUR('#ff7fae', '#ffe88a', '#548a3c'), TOUFFE('#548a3c', '#acd884')], { g: 391 })(x, a); // un square
    return PAVES(x, a);
  },
  chateau(x, a, l, d) { // des pelouses tondues en damier, bordées de buis
    const i = Math.floor(x / 14), j = Math.floor(a / 14);
    if (d > 13 && d < 16) return mod(a, 4) < 3 ? '#4a8a42' : '#5f9f50';
    return semis(x, a, 14, 0.16, 392, [FLEUR('#ff8fb4', '#fff0a0', '#559038'), FLEUR('#ffffff', '#ffd84a', '#559038')]) || (mod(i + j, 2) ? '#7cbc58' : '#8ac866');
  },
  fete(x, a) { // de l'herbe du soir, et des confettis
    return semis(x, a, 8, 0.34, 394, [{ l: ['##'], '#': '#ff7fae' }, { l: ['#', '#'], '#': '#ffd84a' }, { l: ['##'], '#': '#7fdcf0' }, { l: ['#'], '#': '#ffffff' }, TOUFFE('#3f7a78', '#8fc8b4'), { l: ['#.', '.#'], '#': '#c79cf0' }]) || (bruit(x / 23, a / 14, 395) > 0.56 ? '#5f9c94' : '#548f88');
  },
};

export const RIVES_SUITE = {
  lune: ['#6a6e90', '#8f93ad', '#eceef8'], rose: ['#8f93ad', '#a85a7c', '#c06a8c', '#f4b0c4'], bonbons: ['#b05a80', '#ffffff', '#ffffff', '#f2b4ca'],
  aurores: ['#c98aa8', '#7f94c4', '#c8d8f4', '#dce8ff'], fjord: ['#e8f2ff', '#bfe0ee', '#6fb0c8', '#4f94b4'], tulipes: ['#cfe8f0', '#8a6d3a', '#559038', '#66a044'],
  vignes: ['#8a6d3a', '#83943c'], tournesols: ['#7f7a34', '#7f9434'], cerisiers: ['#6aa04c', '#ffc4d8', '#78b058'], bambous: ['#6aa04c', '#3f7f3f', '#47883f'],
  rizieres: ['#6b5a30', '#6f8a3c', '#9cc85a'], jungle: ['#5a4a2c', '#1f6438', '#28743f'], savane: ['#8a6a30', '#b08c38', '#c8a44a'], desert: ['#c99a48', '#fff0c4'],
  orient: ['#a5683c', '#c98f5a', '#f4d6a6', '#c98f5a'], iles: ['#ffffff', '#fbf0c8', '#a8ecec', '#74d8dc'], recif: ['#c0f4f0', '#7fdce0', '#45a4ba'],
  abysses: ['#3f98b4', '#357ea4', '#2f6a9c'], volcan: ['#1d4472', '#ffffff', '#cfe4ff', '#5c4452', '#6e5664'], dinosaures: ['#5c4452', '#6b5a38', '#5f8a34', '#75993f'],
  champignons: ['#5f7a34', '#466860', '#547870'], fees: ['#4a5f68', '#4a5c9c', '#8fa0e0'], citrouilles: ['#4a4878', '#5f5080', '#6c5c8e'],
  noel: ['#5f5080', '#a9bfd8', '#c9dbec', '#ffffff'], ville: ['#a9bfd8', '#8f8290', '#ddd2da', '#a89aa8'], chateau: ['#8f8290', '#4a8a42', '#5f9f50', '#4a8a42'], fete: ['#4a8a42', '#fffaf0', '#e8553c', '#fffaf0', '#3f7a78'],
};

export const CHEMINS_SUITE = {
  lune: (x, a, d, m) => { const b = 6 + (bruit(x / 5, a / 5, 130) - 0.5) * 3; return m > b ? null : m > b - 1.4 ? '#9599b2' : mod(a, 6) < 2 && Math.abs(d + (mod(a, 12) < 6 ? 2.5 : -2.5)) < 1.3 ? '#a3a7c0' : '#dfe1ee'; },
  rose: sentier(['#b86486', '#f4b4c4', '#ffc8d4']),
  bonbons: (x, a, d, m) => (m > 6.6 ? null : m > 5.4 ? (mod(a, 6) < 3 ? '#ee5a78' : '#ffffff') : mod(a, 7) === 0 ? '#a8683c' : mod(Math.round(d) + 40, 6) === 0 ? '#a8683c' : mod(a, 7) === 6 ? '#dba06c' : '#c98a54'),
  aurores: sentier(['#7f94c4', '#c4d4f2', '#d8e6ff']), fjord: planches(['#6b4a34', '#7f5a3e', '#d3a880', '#b0835c']),
  tulipes: sentier(['#b58a58', '#d8b07c', '#e8c696']), vignes: sentier(['#a5844c', '#d6b878', '#e8d09a']), tournesols: sentier(['#b08a48', '#dcb870', '#ecd08e']),
  cerisiers: dalles(['#8f93a5', '#a5a9bb', '#c9cddb', '#dcdfe9']), bambous: sentier(['#7f7448', '#b8a870', '#ccbe88']), rizieres: planches(['#7a5a34', '#8f6a40', '#e4c08a', '#c89a5e']),
  jungle: sentier(['#6b5030', '#9a7648', '#b08c5a'], 3.6), savane: sentier(['#b07a3c', '#d09a58', '#e0ae6c']), desert: sentier(['#d9a45a', '#ffe8bc', '#fff4d6']),
  orient: (x, a, d, m) => { if (m > 6.6) return null; if (m > 5.4) return '#ffd84a'; const k = Math.abs(d) + Math.abs(mod(a, 12) - 6); return k < 2.4 ? '#ffe88a' : k < 4 ? '#4f8fb0' : '#c0392f'; },
  iles: planches(['#8a6238', '#a57a48', '#f4d8a4', '#dcb478']), recif: sentier(['#d8c08a', '#f0dca8', '#fbeec4']),
  abysses: (x, a, d, m) => (m > 6.5 ? null : m > 5.2 ? '#7fe0e8' : m < 1 && mod(a, 6) < 3 ? '#dffcff' : trame(x, a) > 0.5 ? '#3f94b8' : '#3786ac'),
  volcan: dalles(['#5c4452', '#66505e', '#b8a0ae', '#c9b4c0']), dinosaures: sentier(['#8f7644', '#c4a86c', '#d8be84']), champignons: sentier(['#8a7a84', '#c0b0b8', '#d4c6cc']),
  fees: (x, a, d, m) => { const b = 6 + (bruit(x / 5, a / 5, 130) - 0.5) * 2; return m > b ? null : m > b - 1.4 ? '#a9b8f0' : hash(x, a, 135) > 0.9 ? '#ffffff' : '#d4dcff'; },
  citrouilles: dalles(['#5f5080', '#6c5c8e', '#b4a4cc', '#c6b8da']), noel: sentier(['#b4c8de', '#cfdeee', '#dceaf6'], 2),
  ville: dalles(['#8f7a74', '#b08a74', '#d8b094', '#e6c2a6']), chateau: sentier(['#d0b484', '#f0dcb4', '#fbecca'], 1),
  fete: (x, a, d, m) => (m > 6.6 ? null : m > 5.4 ? '#ffd84a' : mod(a, 8) < 4 ? '#fff4ec' : '#f0788c'),
};
export const OMBRES_SUITE = { fjord: '#2c6886', iles: '#2f9fb0', rizieres: '#5f8a3a' };

/** Les thèmes tout en eau (on n'y pose que ce qui flotte), et ceux où rien n'a d'ombre au sol. */
export const AQUATIQUES = ['fjord', 'iles'];
export const VOLANTS_SUITE = ['abysses'];

// ---------- Ce qu'on y rencontre ----------

const D = S.decor;
const scene = (grands, petits) => ({ grands: grands.split(' '), petits: petits.map((p) => (typeof p === 'string' ? R(p) : p)) });
const flottants = (...noms) => noms.map((n) => R(n, true));
export const SCENES_SUITE = {
  lune: scene('baseLunaire rover crateres atterrisseur drapeau astronaute crateres rover', ['crateres', 'crateres', 'drapeau']),
  rose: scene('cristaux plantesRoses soucoupe amiVert cristaux plantesRoses gres amiVert', ['cristaux', 'plantesRoses', 'cristaux']),
  bonbons: scene('sucettes painEpices petitGateau cornet sucresOrge pieceMontee guimauves sucettes', ['bonbons', 'guimauves', 'sucettes', 'bonbons']),
  aurores: scene('sapinsEtoiles oursBlanc igloo traineau sapinsEtoiles chalet phoque glace', ['sapinsEtoiles', 'phoque', 'glace', 'rocherNeige']),
  fjord: scene('maisonRouge drakkar iceberg baleine maisonRouge voilier phoque iceberg', flottants('iceberg', 'canards', 'phoque')),
  tulipes: scene('moulinHollande tulipes velo oies maison tulipes fromages moulinHollande', ['tulipes', 'tulipes', P(D.buisson), 'oies', P(S.fleurs)]),
  vignes: scene('domaine treille tonneaux cypres mas treille tonneaux arbre', ['treille', P(D.charrette), 'tonneaux', P(D.buisson)]),
  tournesols: scene('tournesols tracteur mas pigeonnier tournesols meule cypres tracteur', ['tournesols', P(D.epouvantail), 'tournesols', P(D.ruche), P(S.fleurs2)]),
  cerisiers: scene('cerisier torii pagode lanternePierre cerisier carpes maisonThe cerisier', ['lanternePierre', 'cerisier', P(D.buisson), P(D.banc)]),
  bambous: scene('bambous panda maisonThe bambous lampions pagode panda bambous', ['bambous', 'lanternePierre', 'rocherMousse', 'bambous']),
  rizieres: scene('huttePaille buffle gerbes grenouille huttePaille heron bambous buffle', ['gerbes', 'grenouille', 'gerbes']),
  jungle: scene('fougere temple singe ara palmier fougere cabane temple', ['fougere', 'fougere', P(D.buisson), 'rocherMousse']),
  savane: scene('acacia girafe elephant lion acacia gres elephant girafe', ['gres', P(D.buisson), 'cactusRonds']),
  desert: scene('pyramides chameau dune oasis tenteNomade palmier chameau dune', ['dune', 'cactusRonds', 'gres']),
  orient: scene('coupoles tapis epices palmier lampes tenteNomade coupoles epices', ['epices', P(D.puits), 'lampes', P(D.charrette)]),
  iles: scene('pilotis pirogue dauphin ilot pilotis voilier tortue pirogue', flottants('tortue', 'canards', 'dauphin')),
  recif: scene('coraux tortue algues poissons tresor coraux sousMarin poissons', ['coraux', 'poissons', 'algues', 'coquillages', 'crabe']),
  abysses: scene('meduses pieuvre sousMarin algues tresor meduses poissons baleine', ['meduses', 'poissons', 'algues']),
  volcan: scene('volcan braises palmier pilotis volcan braises fougere cristaux', ['braises', 'fougere', 'braises']),
  dinosaures: scene('diplodocus fougere triceratops oeufs volcan diplodocus palmier rocherMousse', ['fougere', 'oeufs', 'rocherMousse', 'fougere']),
  champignons: scene('champiGeant maisonChampi escargot lutin champiGeant herisson chene maisonChampi', ['champignons', 'champiGeant', 'herisson', P(D.champignons)]),
  fees: scene('fleursLune licorne fontaine cerisier fleursLune cristaux licorne chateau', ['fleursLune', 'fleursLune', 'cristaux']),
  citrouilles: scene('manoir citrouilles chatBarriere arbreLanternes fantomes citrouilles manoir arbreRoux', ['citrouilles', P(D.epouvantail), 'fantomes', P(D.citrouilles)]),
  noel: scene('sapinNoel chalet cadeaux petitTrain renne sapinNoel bonhomme painEpices', ['cadeaux', 'sapinNeige', P(D.noel), 'sucresOrge']),
  ville: scene('immeubles kiosque reverbere taxi horloge immeubles statue arbre', ['reverbere', P(D.banc), P(D.buisson), 'reverbere']),
  chateau: scene('chateau topiaires fontaine paon archeRoses statue topiaires archeRoses', ['topiaires', P(D.rosiers), P(S.fleurs), P(D.banc)]),
  fete: scene('chapiteau grandeRoue ballons manege barbesPapa kiosque feuArtifice ballons', ['ballons', 'barbesPapa', 'feuArtifice', 'cadeaux']),
};
