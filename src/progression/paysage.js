// Le paysage de la route des jours : un décor en pixel art, peint à la demande, qui continue aussi loin que la route.
//
// Unités : le « pixel d'art » (3 pixels d'écran sur un téléphone). x : distance au milieu de l'écran ; a : altitude,
// 0 au premier jour, PAS de plus à chaque jour. Tout est tiré de x, de a et d'une graine : la même colline est
// toujours au même endroit, et une bande peinte seule se raccorde exactement à ses voisines.
//
// Ici, le moteur et les dix premiers paysages (de la plage aux étoiles) ; les suivants sont dans decors-suite.js.
// Ajouter un thème : une entrée dans THEMES (niveaux.js) puis, dans decors-suite.js, son sol, sa rive, son chemin et sa
// scène, et ce qui y vole dans ambiance.js. Les dessins viennent de scripts/pixels/route.mjs et route-suite.mjs.
import { S, BATIS } from '../core/tuiles.js';
import { THEMES, PAR_THEME } from './niveaux.js';
import { hash, doux, bruit, trame, mod, semis, TOUFFE, FLEUR, GALET, eau, R, P } from './matiere.js';
import { DESSINS_SUITE, SOLS_SUITE, RIVES_SUITE, CHEMINS_SUITE, OMBRES_SUITE, SCENES_SUITE, AQUATIQUES, VOLANTS_SUITE } from './decors-suite.js';

export const PAS = 42; // distance entre deux jours
export const BAS = -96; // le monde commence un peu sous le premier jour (la mer)
export const HAUT = 120; // et dépasse un peu le dernier
const HAUTEUR_THEME = PAS * PAR_THEME;
const LARGEUR_CHEMIN = 6;

/** Les dessins de route.png : [colonne, rangée], cases de 32 × 32. */
export const DESSINS = {
  etapes: { gagne: [0, 0], ouvert: [1, 0], ferme: [2, 0], grandGagne: [3, 0], grandOuvert: [4, 0], grandFerme: [5, 0] },
  montgolfiere: [6, 0], fusee: [7, 0],
};
[
  ['palmier', 'parasol', 'chateauSable', 'coquillages', 'crabe', 'barque', 'ballon', 'phare'],
  ['arbre', 'pommier', 'maison', 'mas', 'cypres', 'lavande', 'brouette', 'moutons'],
  ['sapin', 'sapins', 'chene', 'cabane', 'champignons', 'rocherMousse', 'renard', 'tente'],
  ['ilot', 'roseaux', 'canards', 'nenuphars', 'voilier', 'heron', 'ponton', 'libellules'],
  ['arbreRoux', 'arbreOr', 'arbreRouge', 'verger', 'citrouilles', 'meule', 'pommes', 'ferme'],
  ['mesa', 'cactus', 'cactusRonds', 'archeRoche', 'lama', 'gres', 'oasis', 'tipi'],
  ['sapinNeige', 'sapinsNeige', 'igloo', 'chalet', 'bonhomme', 'rocherNeige', 'glace', 'manchots'],
  ['ileVolante', 'ileCerisier', 'nuage', 'arcEnCiel', 'oiseaux', 'cerfVolant', 'dirigeable', 'chateauCiel'],
  ['anneau', 'lune', 'terre', 'satellite', 'soucoupe', 'comete', 'astronaute', 'etoiles'],
  ...DESSINS_SUITE,
].forEach((ligne, r) => ligne.forEach((nom, c) => { DESSINS[nom] = [c, r + 1]; }));

const couleurs = new Map();
/** '#rrggbb' → la valeur attendue par une image (petit-boutiste, opaque). */
function c(hexa) {
  let v = couleurs.get(hexa);
  if (v === undefined) {
    const n = parseInt(hexa.slice(1), 16);
    v = (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
    couleurs.set(hexa, v);
  }
  return v;
}

// ---------- La route ----------

/** L'écart de la route au milieu, au jour n (la même courbe pour tous les écrans, plus ample s'ils sont larges). */
export const ecart = (n, l) => Math.round(Math.sin(n * 1.05) * Math.min(l * 0.27, 62));

/** La route à l'altitude a : { x, pente }. */
export function route(a, l) {
  const j = a / PAS + 1, n = Math.floor(j), f = j - n, u = ecart(n, l), v = ecart(n + 1, l);
  return { x: u + (v - u) * doux(f), pente: ((v - u) * 6 * f * (1 - f)) / PAS };
}

// ---------- Les thèmes et leurs frontières ----------

/** Le numéro du thème sous un point (la frontière ondule). */
function indice(x, a, dernier) {
  const h = a + PAS / 2 + (bruit(x / 26, a / 30, 3) - 0.5) * 34 + (bruit(x / 7, a / 7, 4) - 0.5) * 7;
  return Math.max(0, Math.min(dernier, Math.floor(h / HAUTEUR_THEME)));
}
const theme = (i) => THEMES[i % THEMES.length].id;

/** Le bord sud de chaque thème, là où il recouvre le précédent : du bas vers le haut. */
const RIVES = {
  prairie: ['#8a6d3a', '#3f8a2b', '#4a962f'],
  lavande: ['#5f8a3a', '#6f9a44'],
  foret: ['#1f5530', '#2a6a38'],
  lac: ['#ffffff', '#cfe4ff', '#8fc0ff', '#79b0fa'],
  automne: ['#ffffff', '#7a5438', '#8f6238', '#a97c4a', '#8f7a2c'],
  canyon: ['#8f4428', '#a34f2e', '#b8623a', '#c96f40'],
  neige: ['#9a6a58', '#a9c4da', '#c4d9ea', '#dbe8f3'],
  nuages: ['#7d95b8', '#93abc9', '#b4cbe2', '#f6fbff'],
  etoiles: [],
  plage: ['#5a4a8a', '#c9a45e'],
  ...RIVES_SUITE,
};

const TOUR = HAUTEUR_THEME * THEMES.length; // tous les thèmes une fois
/** L'altitude depuis le début du tour (elle ne revient pas à zéro au tout début, ni au-dessus du dernier jour). */
const dansLeTour = (a) => { const h = a + PAS / 2; return h - TOUR * Math.max(0, Math.min(Math.floor(finDuMonde / HAUTEUR_THEME / THEMES.length), Math.floor(h / TOUR))); };
let finDuMonde = 0; // le dernier thème peint (réglé par peindre et objets), en altitude

/** Le rivage de la plage : la mer à gauche de cette abscisse. */
function rivage(a, l) {
  const local = dansLeTour(a);
  const large = Math.max(52, l * 0.34);
  const vague = (bruit(a / 34, 1, 21) - 0.5) * 16 + (bruit(a / 9, 2, 22) - 0.5) * 5;
  const fin = Math.max(0, (local - (HAUTEUR_THEME - 70)) / 70); // la côte s'éloigne avant la prairie
  const debut = Math.max(0, (24 - local) / 24); // et tout en bas, c'est la mer
  return -large + vague - fin * fin * 90 + (debut > 0 ? debut ** 2 * 260 : 0);
}

const CIEL = ['#8fd0ff', '#84c4fb', '#7db3f3', '#8aa6ec', '#a59ae3', '#c795d6', '#e89ac0', '#c37fc0', '#9465b4', '#6c4da2', '#4d3a8c', '#382b75', '#2b2163', '#241b56'];
/** Le ciel, du bleu des nuages au soir puis à la nuit, en dégradé tramé. */
function ciel(x, a) {
  const h = dansLeTour(a) - 8 * HAUTEUR_THEME;
  const f = Math.max(0, Math.min(CIEL.length - 1.01, (h / (HAUTEUR_THEME * 1.32)) * CIEL.length));
  return CIEL[Math.floor(f) + (f % 1 > trame(x, a) ? 1 : 0)];
}

const HERBES = [TOUFFE('#3f8a2b', '#7cc653'), TOUFFE('#3f8a2b', '#7cc653'), TOUFFE('#479433', '#8ad05e')];
const FLEURETTES = [FLEUR('#ffffff', '#ffd84a', '#3f8a2b'), FLEUR('#ff8fb0', '#fff0a0', '#3f8a2b'), FLEUR('#ffd84a', '#f0803c', '#3f8a2b'), FLEUR('#b9a0f2', '#fff0a0', '#3f8a2b')];

/** Le sol de chaque paysage. */
const SOLS = {
  plage(x, a, l) {
    const d = x - rivage(a, l);
    if (d < 0) return d > -2 ? '#ffffff' : d > -5 ? '#a9d8ff' : d > -13 + bruit(a / 11, 5, 23) * 6 ? '#79b8fa' : d > -15 + bruit(a / 8, 6, 24) * 6 ? '#9cc8ff' : eau(x, a);
    if (d < 5) return d < 3 ? '#cfae72' : '#dcbf84';
    return semis(x, a, 11, 0.2, 40, [{ l: ['#.#', '...', '.#.'], '#': '#d9b872' }, { l: ['.##.', '#..#'], '#': '#dcbc7a' }, GALET('#cdb48e', '#fff4dc'), { l: ['##'], '#': '#cfa65e' }])
      || (bruit(x / 20, a / 13, 41) > 0.6 ? '#ecd096' : '#f3dda8');
  },
  prairie(x, a) {
    return semis(x, a, 9, 0.3, 50, HERBES) || semis(x + 4, a + 5, 13, 0.34 * (bruit(x / 30, a / 30, 53) > 0.45 ? 1.6 : 0.4), 51, FLEURETTES)
      || (bruit(x / 24, a / 15, 52) > 0.56 ? '#6bb545' : '#5ca53c');
  },
  lavande(x, a, l, d) {
    // des champs rayés de violet, avec des allées claires
    if (d > 17 && bruit(x / 46, a / 40, 60) > 0.4) {
      const r = mod(a + Math.round(x * 0.24 + Math.sin(x / 11) * 1.6), 8);
      if (r > 5) return r === 6 ? '#b9a56c' : '#a8b562';
      const bosse = mod(x + (Math.floor((a + x * 0.24) / 8) % 2) * 3, 6);
      return r === 0 ? '#5f7f45' : r === 1 ? '#6b4a9e' : r === 5 ? (bosse < 3 ? '#cdb2f5' : '#9d78d8') : bosse === 0 ? '#7a57b2' : r === 4 ? '#b08ae6' : '#8f6bcb';
    }
    return semis(x, a, 10, 0.3, 61, [TOUFFE('#6f9a3f', '#a9cf6a'), TOUFFE('#6f9a3f', '#a9cf6a'), FLEUR('#b08ae6', '#e4d2ff', '#6f9a3f')]) || (bruit(x / 22, a / 14, 62) > 0.56 ? '#a0c65f' : '#92ba55');
  },
  foret(x, a) {
    return semis(x, a, 9, 0.3, 70, [TOUFFE('#256634', '#5aa04a'), { l: ['.o.', 'o#o'], '#': '#2a6a38', o: '#6bb04f' }, { l: ['##', '.#'], '#': '#8a6a3a' }, FLEUR('#ffffff', '#ffe066', '#256634')])
      || (bruit(x / 20, a / 13, 71) > 0.58 ? '#43894a' : bruit(x / 26, a / 17, 72) > 0.62 ? '#2f7340' : '#387f45');
  },
  lac(x, a) { return eau(x, a, '#5fa5f2', '#5398ea'); },
  automne(x, a) {
    return semis(x, a, 8, 0.36, 80, [{ l: ['.#', '##'], '#': '#d9592b' }, { l: ['#.', '##'], '#': '#e8862e' }, { l: ['##', '#.'], '#': '#b8432a' }, TOUFFE('#a07a26', '#f0cf6a'), TOUFFE('#a07a26', '#f0cf6a')])
      || (bruit(x / 22, a / 14, 81) > 0.56 ? '#dcb14a' : '#cfa03e');
  },
  canyon(x, a, l, d) {
    // des marches de grès sur les côtés, du sable ridé au milieu
    const bord = Math.abs(x) - Math.max(46, l * 0.36) + (bruit(x / 40 + 9, a / 26, 90) - 0.5) * 26;
    if (bord > 0 && d > 16) { const m = Math.floor(bord / 7), r = mod(bord, 7); return r < 1.4 ? '#a34f2e' : r > 5.6 ? '#f0a468' : ['#cf7443', '#d9824a', '#c96c3d'][m % 3]; }
    return semis(x, a, 12, 0.26, 91, [GALET('#a85a34', '#f2b98a'), { l: ['##..##', '..##..'], '#': '#c97a44' }, { l: ['#...', '.##.', '...#'], '#': '#bb6b3a' }, TOUFFE('#8a7a34', '#b8a850')])
      || (bruit(x / 26, a / 12, 92) > 0.57 ? '#eba566' : '#e09654');
  },
  neige(x, a) {
    if (bruit(x / 30, a / 20, 100) > 0.76) return bruit(x / 30, a / 20, 100) > 0.785 ? (mod(x + a, 17) < 2 ? '#e4f6ff' : '#b5dcf0') : '#8fbfdc'; // une flaque gelée
    return semis(x, a, 12, 0.3, 101, [{ l: ['.##.', '#..#'], '#': '#cfe0ee' }, { l: ['###'], '#': '#d3e3f0' }, { l: ['.#.', '###', '.#.'], '#': '#ffffff' }])
      || (bruit(x / 26, a / 15, 102) > 0.56 ? '#f8fcff' : '#e6f0f9');
  },
  nuages(x, a, l) {
    const h = dansLeTour(a) - 8 * HAUTEUR_THEME; // juste au-dessus des neiges, une mer de nuages
    const seuil = 0.57 - Math.max(0, (70 - h) / 70) * 0.3 + Math.max(0, (h - HAUTEUR_THEME) / 200) * 0.3;
    const n = (y) => bruit(x / 30, y / 13, 110) * 0.68 + bruit(x / 10, y / 6, 111) * 0.32;
    const v = n(a);
    if (v > seuil) {
      if (n(a + 3) <= seuil) return h > HAUTEUR_THEME * 0.75 ? '#fff0f4' : '#ffffff';
      if (n(a - 4) <= seuil) return h > HAUTEUR_THEME * 0.75 ? '#e3b8dc' : '#c5dbf2';
      return v > seuil + 0.12 ? (h > HAUTEUR_THEME * 0.75 ? '#fbe2ee' : '#f6fbff') : h > HAUTEUR_THEME * 0.75 ? '#f2cfe4' : '#e4effa';
    }
    return ciel(x, a);
  },
  etoiles(x, a, l) {
    const h = dansLeTour(a) - 8 * HAUTEUR_THEME;
    if (h < HAUTEUR_THEME + 130) { const s = SOLS.nuages(x, a, l); if (!CIEL.includes(s)) return s; }
    const nuit = Math.min(1, (h - HAUTEUR_THEME) / 110);
    if (hash(x, a, 120) > 1 - 0.009 * nuit) return ['#ffffff', '#ffe9a0', '#a8d8ff', '#e0c8ff'][Math.floor(hash(x, a, 121) * 4)];
    const astre = nuit > 0.5 ? semis(x, a, 17, 0.2, 122, [{ l: ['.#.', '#o#', '.#.'], '#': '#a99be0', o: '#ffffff' }, { l: ['.#.', '#o#', '.#.'], '#': '#e8c56a', o: '#fffbe0' }]) : null;
    if (astre) return astre;
    if (nuit > 0.3) { // les nébuleuses
      const b = bruit(x / 44, a / 34, 123) * 0.7 + bruit(x / 15, a / 12, 124) * 0.3 + (trame(x, a) - 0.5) * 0.09;
      if (b > 0.7) return '#8a4fa8'; if (b > 0.63) return '#66409a'; if (b > 0.56) return '#463283';
    }
    return ciel(x, a);
  },
  ...SOLS_SUITE,
};

const ARC = ['#f0746a', '#ffb05e', '#ffe67a', '#86d98a', '#78bff5', '#b79cf0'];
/** Le chemin : d, la distance signée à son milieu (en pixels) ; null si l'on est à côté. */
const CHEMINS = {
  plage: (x, a, d, m) => (m > 6.5 ? null : m > 5.5 ? '#8f6238' : mod(a, 5) === 0 ? '#9a6d3e' : mod(a, 5) === 4 ? '#e0b478' : '#c9985c'),
  prairie: (x, a, d, m) => { const b = 6 + (bruit(x / 5, a / 5, 130) - 0.5) * 3; return m > b ? null : m > b - 1.4 ? '#b98f52' : bruit(x / 6, a / 5, 131) > 0.62 ? '#d2ab6e' : '#e2bf85'; },
  lavande: (x, a, d, m) => { const b = 6 + (bruit(x / 5, a / 5, 130) - 0.5) * 2.4; return m > b ? null : m > b - 1.4 ? '#c9b684' : hash(x, a, 132) > 0.9 ? '#d6c69a' : '#f0e5c8'; },
  foret: (x, a, d, m) => { const b = 6 + (bruit(x / 5, a / 5, 130) - 0.5) * 3.4; return m > b ? null : m > b - 1.5 ? '#6b5030' : bruit(x / 6, a / 5, 131) > 0.6 ? '#8f6e45' : '#a3804f'; },
  lac: (x, a, d, m) => (m > 6.5 ? null : m > 5.5 ? '#7a5232' : mod(a, 5) === 0 ? '#8f6238' : mod(a, 5) === 4 ? '#e0b478' : '#c08a50'),
  automne: (x, a, d, m) => { const b = 6 + (bruit(x / 5, a / 5, 130) - 0.5) * 3; return m > b ? null : m > b - 1.4 ? '#8a5f34' : hash(x, a, 133) > 0.965 ? '#e0602e' : bruit(x / 6, a / 5, 131) > 0.62 ? '#a87a48' : '#ba8c56'; },
  canyon: (x, a, d, m) => { const b = 6 + (bruit(x / 5, a / 5, 130) - 0.5) * 3; return m > b ? null : m > b - 1.4 ? '#c07a48' : bruit(x / 6, a / 5, 131) > 0.62 ? '#f3c891' : '#fbdcae'; },
  neige: (x, a, d, m) => { const b = 6 + (bruit(x / 5, a / 5, 130) - 0.5) * 3; return m > b ? null : m > b - 1.4 ? '#a3bdd4' : mod(a, 6) < 2 && Math.abs(d + (mod(a, 12) < 6 ? 2.5 : -2.5)) < 1.3 ? '#a9c2d8' : '#c9dbea'; },
  nuages: (x, a, d, m) => (m > 6 ? (m < 7 ? '#fffaf0' : null) : ARC[Math.max(0, Math.min(5, Math.floor((d + 6) / 2)))]),
  etoiles: (x, a, d, m) => (m > 6.5 ? null : m > 5.4 ? '#a493ea' : m < 1 && mod(a, 6) < 3 ? '#fff0b0' : trame(x, a) > 0.5 ? '#7a68cc' : '#6a58bb'),
  ...CHEMINS_SUITE,
};
/** L'ombre de ce qui est surélevé (le ponton, les planches). */
const OMBRE_CHEMIN = { lac: '#3f7fd0', plage: '#d2b478', ...OMBRES_SUITE };

// ---------- Les objets ----------

const D = S.decor;
const SCENES = {
  plage: { grands: ['palmier', 'parasol', 'palmier', 'chateauSable', 'barque', 'palmier', 'phare', 'parasol'], petits: [R('coquillages'), R('crabe'), R('ballon'), R('coquillages')], mer: ['voilier'] },
  prairie: { grands: ['arbre', 'maison', 'pommier', 'moutons', 'moulin', 'arbre', 'moutons', 'pommier'], petits: [P(D.buisson), P(S.fleurs), P(S.fleurs2), P(D.rosiers), P(D.ruche), P(D.puits), P(S.fleurs), P(D.pique)] },
  lavande: { grands: ['cypres', 'mas', 'brouette', 'cypres', 'arbre', 'cypres', 'mas', 'brouette'], petits: [R('lavande'), P(D.ruche), P(S.fleurs2), R('lavande'), P(D.buisson), P(D.banc)] },
  foret: { grands: ['sapin', 'chene', 'cabane', 'sapins', 'champignons', 'chene', 'renard', 'tente', 'rocherMousse', 'sapin'], petits: [P(D.champignons), P(D.buisson), P(S.souche), P(D.sapin), P(S.pins[1]), P(D.champignons), P(D.sapin)] },
  lac: { grands: ['ilot', 'nenuphars', 'voilier', 'canards', 'ponton', 'roseaux', 'nenuphars', 'heron'], petits: [R('nenuphars', true), P(D.nenuphars, true), R('canards', true), R('libellules', true), P(D.nenuphars, true), R('roseaux', true)] },
  automne: { grands: ['arbreRoux', 'arbreOr', 'ferme', 'verger', 'citrouilles', 'arbreRouge', 'meule', 'pommes', 'arbreRoux'], petits: [P(D.citrouilles), P(D.epouvantail), P(D.automne), P(S.souche), P(D.charrette), P(D.champignons), P(D.automne)] },
  canyon: { grands: ['cactus', 'mesa', 'tipi', 'oasis', 'archeRoche', 'cactus', 'lama', 'gres'], petits: [R('cactusRonds'), P(S.gravats), R('gres')] },
  neige: { grands: ['sapinNeige', 'chalet', 'sapinsNeige', 'bonhomme', 'igloo', 'sapinNeige', 'manchots', 'rocherNeige', 'glace'], petits: [P(D.noel), R('glace'), R('sapinNeige'), R('manchots'), R('sapinsNeige')] },
  nuages: { grands: ['ileVolante', 'arcEnCiel', 'montgolfiere', 'chateauCiel', 'ileCerisier', 'dirigeable', 'oiseaux', 'cerfVolant'], petits: [R('nuage'), R('oiseaux'), R('nuage'), R('cerfVolant')] },
  etoiles: { grands: ['anneau', 'soucoupe', 'lune', 'satellite', 'terre', 'comete', 'astronaute', 'anneau'], petits: [R('etoiles'), R('comete'), R('etoiles')] },
  ...SCENES_SUITE,
};
const VOLANTS = new Set(['nuages', 'etoiles', ...VOLANTS_SUITE]);
const SANS_OMBRE = new Set(['feuArtifice', 'oiseaux', 'poissons', 'etoiles', 'bonbons']);
const EAUX = new Set(['lac', ...AQUATIQUES]);

/** Est-ce de l'eau ? (pour y poser les bateaux, et rien d'autre) */
function mouille(x, a, l, dernier) {
  const t = theme(indice(x, a, dernier));
  return EAUX.has(t) || (t === 'plage' && x < rivage(a, l) + 4);
}

/** La place est-elle libre pour un objet de largeur w et de hauteur h, posé en (x, a) ? Ni sur la route, ni sur une étape. */
function libre(x, a, w, h, l, poses) {
  for (let y = a - 3; y <= a + h; y += 4) if (Math.abs(route(y, l).x - x) < w / 2 + LARGEUR_CHEMIN + 3) return false;
  const n0 = Math.floor(a / PAS) + 1;
  for (let n = Math.max(1, n0 - 1); n <= n0 + 2; n++) {
    const b = (n - 1) * PAS; // la pastille, ses étoiles dessous et la bulle au-dessus
    if (Math.abs(ecart(n, l) - x) < w / 2 + 19 && a < b + 22 && a + h > b - 25) return false;
  }
  return !poses.some((p) => Math.abs(p.x - x) < (p.w + w) / 2 - 3 && a < p.a + p.h - 3 && a + h > p.a + 3);
}

/** Les objets posés entre deux altitudes (toujours les mêmes, quelle que soit la bande demandée). */
export function objets(bas, haut, l, dernier) {
  finDuMonde = dernier * HAUTEUR_THEME;
  const out = [];
  const demi = l / 2;
  const jours = [Math.floor((bas - 60) / PAS), Math.ceil((haut + 10) / PAS)];
  const poser = (o, x, a, poses) => {
    const aDessus = VOLANTS.has(theme(indice(x, a, dernier)));
    const p = { ...o, x: Math.round(x), a: Math.round(a), w: o.t === 32 ? 28 : 14, h: o.t === 32 ? 27 : 14, ombre: !aDessus && !o.eau && !SANS_OMBRE.has(o.nom) };
    poses.push(p);
    return p;
  };
  // jour par jour ; chaque rangée ne regarde qu'elle-même et la rangée du dessous (refaite à l'identique)
  const rangee = (j, voisins) => {
    const poses = [];
    const base = j * PAS;
    for (const cote of [-1, 1]) {
      const opposee = Math.sign(ecart(j + 1, l) || 1) !== cote;
      for (let k = 0; k < 6; k++) {
        const g = hash(j, cote * 7 + k, 200);
        if (k ? g > 0.62 : !opposee && g > 0.75) continue;
        const a = base - 16 + Math.floor(hash(j, cote * 11 + k, 201) * 22);
        for (let x = route(a, l).x + cote * (24 + k * 33 + hash(j, k, 202) * 10); Math.abs(x) < demi - 5; x += cote * 4) {
          if (!libre(x, a, 28, 27, l, [...poses, ...voisins])) continue;
          const t = theme(indice(x, a, dernier));
          if (t !== theme(indice(x, a - 8, dernier))) break; // pas à cheval sur une frontière
          const sc = SCENES[t], humide = mouille(x - 11, a, l, dernier) || mouille(x + 11, a, l, dernier);
          let nom = sc.grands[mod(j * 3 + k * 4 + (cote > 0 ? 2 : 0), sc.grands.length)];
          if (t === 'plage' && humide) { if (!mouille(x + 13, a, l, dernier) || k > 1) break; nom = 'voilier'; }
          if (EAUX.has(t) && !(mouille(x - 14, a, l, dernier) && mouille(x + 14, a, l, dernier) && mouille(x, a - 5, l, dernier))) break;
          if (nom === 'moulin') poser({ image: 'batiments', nom, t: 32 }, x, a, poses);
          else poser(R(nom, humide), x, a, poses);
          break;
        }
      }
    }
    return poses;
  };
  let avant = rangee(jours[0] - 1, []);
  const grandes = new Map();
  // deux passes : les grandes pièces, puis les petites dans les trous
  for (let j = jours[0]; j <= jours[1] + 1; j++) { const r = rangee(j, []); const garde = r.filter((o) => !avant.some((p) => Math.abs(p.x - o.x) < 24 && o.a < p.a + p.h - 5)); grandes.set(j, garde); avant = garde; }
  for (let j = jours[0]; j <= jours[1]; j++) {
    const autour = [...(grandes.get(j - 1) || []), ...grandes.get(j), ...(grandes.get(j + 1) || [])];
    out.push(...grandes.get(j));
    const petites = [];
    for (let k = 0; k < Math.ceil(l / 9); k++) {
      const x = -demi + 4 + hash(j, k, 210) * (l - 8), a = j * PAS + hash(j, k, 211) * (PAS - 16);
      const t = theme(indice(x, a, dernier));
      if (t !== theme(indice(x, a - 7, dernier))) continue;
      const o = SCENES[t].petits[Math.floor(hash(j, k, 212) * SCENES[t].petits.length)], w = o.t === 32 ? 24 : 14;
      if (!libre(x, a, w, o.t === 32 ? 22 : 14, l, [...autour, ...petites])) continue;
      const humide = mouille(x - w / 2, a, l, dernier) || mouille(x + w / 2, a, l, dernier);
      if (humide !== Boolean(o.eau)) continue;
      if (hash(j, k, 213) > 0.72) continue;
      out.push(poser(o, x, a, petites));
    }
  }
  return out.filter((o) => o.a < haut + 4 && o.a + 34 > bas).sort((p, q) => q.a - p.a);
}

// ---------- La peinture ----------

/**
 * Peint une bande du monde sur `canvas` : altitudes [bas, bas + h[, largeur l (en pixels d'art).
 * @param {object} images { route, sprites, batiments } (déjà chargées)
 * @param {object} info   { courant, total, sans } : la route est dorée jusqu'au jour courant, et s'arrête au dernier ;
 *   sans(objet) : vrai pour les objets à ne pas dessiner (la page les pose elle-même, pour les animer)
 */
export function peindre(canvas, bas, h, l, images, { courant, total, sans = null }) {
  canvas.width = l;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const im = ctx.createImageData(l, h), px = new Uint32Array(im.data.buffer);
  const demi = Math.floor(l / 2), dernier = Math.floor((total - 1) / PAR_THEME), fin = (total - 1) * PAS + 60;
  finDuMonde = dernier * HAUTEUR_THEME;
  for (let j = 0; j < h; j++) {
    const a = bas + h - 1 - j;
    const { x: xr, pente } = route(a, l), k = Math.sqrt(1 + pente * pente);
    const auBord = Math.abs(mod(a + PAS / 2 + HAUTEUR_THEME / 2, HAUTEUR_THEME) - HAUTEUR_THEME / 2) < 34;
    for (let i = 0; i < l; i++) {
      const x = i - demi, d = (x - xr) / k, m = Math.abs(d);
      const n = indice(x, a, dernier), t = theme(n);
      let coul = null;
      if (a > -34 && a < fin) coul = CHEMINS[t](x, a, d, m);
      if (!coul && auBord && n > 0) { const rive = RIVES[t]; for (let r = 0; r < rive.length; r++) if (indice(x, a - r - 1, dernier) !== n) { coul = rive[r]; break; } }
      if (!coul && OMBRE_CHEMIN[t] && a > -34 && Math.abs((x - route(a + 3, l).x) / k) < 7) coul = OMBRE_CHEMIN[t];
      px[j * l + i] = c(coul || SOLS[t](x, a, l, m));
    }
  }
  ctx.putImageData(im, 0, 0);
  ctx.imageSmoothingEnabled = false;
  // les pas dorés, jusqu'au jour courant
  for (let a = Math.max(-30, Math.ceil((bas - 4) / 7) * 7); a < Math.min(bas + h + 4, (total - 1) * PAS); a += 7) {
    const y = bas + h - 1 - a, x = Math.round(route(a, l).x) + demi, fait = a <= (courant - 1) * PAS;
    if (theme(indice(x - demi, a, dernier)) === 'etoiles' && !fait) continue;
    ctx.fillStyle = fait ? '#a8690e' : 'rgba(60, 40, 40, .14)';
    ctx.fillRect(x - 1, y, 3, 3);
    ctx.fillStyle = fait ? '#ffd84a' : 'rgba(255, 255, 255, .5)';
    ctx.fillRect(x - 1, y - 1, 3, 3);
    if (fait) { ctx.fillStyle = '#fff6c0'; ctx.fillRect(x, y - 1, 2, 1); }
  }
  for (const o of objets(bas, bas + h, l, dernier)) {
    const y = bas + h - o.a, x = o.x + demi;
    if (o.ombre) {
      ctx.fillStyle = 'rgba(30, 30, 60, .16)';
      const r = o.t === 32 ? 12 : 6;
      ctx.fillRect(x - r, y - 1, r * 2, 2); ctx.fillRect(x - r + 2, y - 2, r * 2 - 4, 4);
    }
    if (sans?.(o)) continue;
    if (o.image === 'batiments') {
      const { rang } = BATIS[o.nom];
      ctx.drawImage(images.batiments, 3 * 16, rang * 32, 16, 32, x - 8, y - 32, 16, 32);
      const [ac, ar] = S.ailes[1];
      ctx.drawImage(images.sprites, ac * 16, ar * 16, 16, 16, x - 8, y - 32, 16, 16);
    } else {
      const [cx, cy] = o.casep || DESSINS[o.nom];
      ctx.drawImage(images[o.image], cx * o.t, cy * o.t, o.t, o.t, x - o.t / 2, y - o.t, o.t, o.t);
    }
    if (o.eau) { ctx.fillStyle = 'rgba(200, 228, 255, .55)'; ctx.fillRect(x - o.t / 2 + 4, y, o.t - 8, 1); }
  }
}
