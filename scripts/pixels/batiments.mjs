// Les bâtiments évolutifs : assets/ile/batiments.png (une rangée par bâtiment, une colonne par niveau (huit au plus), cases de
// 16 × 32 : le bas repose sur la case de l'île, le haut dépasse vers le nord quand le bâtiment grandit),
// ses variantes de toits (batiments-bleu.png, …) et sa neige d'hiver (batiments-neige.png).
// Les premiers niveaux sont ceux de « Tiny Islands » (Majadroid, CC0) ; la suite est dessinée dans la même palette.
import { Planche, PAL, ROSE, BRIQUE, BLEU, VERT, ARDOISE, pignon, longere, tour, pin, grandPin } from './outils.mjs';
import { BATIMENTS_ERES, MODERNES } from './eres.mjs';
import { BATIMENTS_NATURE } from './batiments-nature.mjs';
import { BATIMENTS_JEUX } from './batiments-jeux.mjs';

const B = 31; // dernière ligne
/** Fleurs éparses au pied des bâtiments. */
const fleurs = (g, liste) => liste.forEach(([x, y, c = 'R']) => { g.point(x, y, c); g.point(x, y + 1, 'd'); });
const buche = (g, x, y) => g.motif(x, y, ['.f.', 'fff', 'jij']);
const tas = (g, x, y) => g.motif(x, y, ['..f..', '.fff.', 'fffff', 'ffiff', 'fijif', 'ijiji']);
const muret = (g, x, y, l) => g.rect(x, y, l, 1, 'l').rect(x, y + 1, l, 1, 'n');
const cloture = (g, y) => { g.rect(0, y, 16, 1, 'f'); for (let x = 0; x < 16; x += 2) g.point(x, y + 1, 'f'); };
const mouton = (g, x, y, s = 1) => { g.point(x, y, 'u'); g.point(x + 1, y, 'u'); g.point(s > 0 ? x + 2 : x - 1, y - 1, 'u'); g.point(x, y + 1, 'c'); g.point(x + 1, y + 1, 'c'); };
const silo = (g, x, base, h) => { g.rect(x, base - h + 1, 1, h, 'l').rect(x + 1, base - h + 1, 1, h, 'u').rect(x + 2, base - h + 1, 1, h, 'V'); g.rect(x, base - h, 3, 1, 'k').point(x + 1, base - h - 1, 'm'); };
/** Une pièce de puzzle dorée (l'enseigne de l'Atelier). */
const piece = (g, x, y) => g.motif(x, y, ['.Y.', 'YYY', 'YYO']);
const fanions = (g, x0, x1, y) => { const c = ['x', 'Y', 'S', 'R']; for (let x = x0; x <= x1; x++) g.point(x, y + (x % 4 === 0 ? 0 : 1), x % 2 ? 'g' : c[(x >> 1) % 4]); };

/** Chaque bâtiment : une fonction (pinceau, niveau 1 à 5). L'ordre est celui des rangées (voir src/core/tuiles.js). */
export const BATIMENTS = {
  hameau(g, n) {
    if (n <= 3) return g.pack(0, 4 + n);
    if (n === 4) {
      pin(g, 0, 11); grandPin(g, 11, 12);
      pignon(g, 5, 24, { m: 3, toit: 6, mur: 4 });
      tas(g, 10, 24); tas(g, 1, 26); g.motif(6, 28, ['fjf', 'jij']); buche(g, 12, 21);
      return g.rect(8, 27, 1, 3, 'f').point(9, 27, 'n').point(9, 28, 'n');
    }
    grandPin(g, 0, 10); pin(g, 13, 10);
    longere(g, 1, 25, 11, { toit: 5, mur: 5, murs: 'e', fenetres: 3, porte: 6 });
    pignon(g, 11, 25, { m: 3, toit: 7, mur: 6, murs: 't' });
    tas(g, 0, 26); tas(g, 5, 26); tas(g, 10, 26);
    g.rect(3, 13, 2, 4, 'n').point(3, 13, 'l').point(4, 13, 'l');
  },
  champ(g, n) {
    if (n <= 3) return g.pack(4, 4 + n);
    for (let y = 18; y <= 31; y++) g.rect(y === 18 || y === 31 ? 1 : 0, y, y === 18 || y === 31 ? 14 : 16, 1, (y % 2) ? 's' : 'r');
    if (n === 4) {
      g.rect(9, 16, 7, 9, 'G'); // la cour de la grange
      for (let y = 16; y < 25; y++) for (let x = 9; x < 16; x++) g.vider(x, y);
      silo(g, 9, 24, 8); pignon(g, 13, 24, { m: 2, toit: 5, mur: 4, toits: BRIQUE });
    } else {
      for (let y = 16; y < 26; y++) for (let x = 5; x < 16; x++) g.vider(x, y);
      silo(g, 5, 25, 11); silo(g, 8, 25, 8); pignon(g, 12, 25, { m: 3, toit: 6, mur: 6, toits: BRIQUE, murs: 'k', fenetres: false });
      g.motif(11, 22, ['uuu', 'ugu', 'ugu', 'ugu']);
    }
    for (const [x, y] of [[2, 27], [7, 29], [12, 28]]) g.motif(x, y, ['.y.', 'yys', 'eee']); // bottes de paille
  },
  carriere(g, n) {
    g.ellipse(8, 25, 7.6, 6, 'i').ellipse(8, 25, 6.8, 5.2, 'j');
    g.pack(6, 1);
    const galets = (x, y) => g.motif(x, y, ['lp', 'no']);
    if (n >= 2) { galets(2, 28); galets(4, 29); galets(1, 26); }
    if (n >= 3) g.motif(10, 27, ['f...f', 'ftttf', 'eeeee', '.g.g.']);
    if (n >= 4) { g.rect(11, 9, 1, 17, 'f').rect(5, 9, 9, 1, 'e').rect(6, 10, 1, 7, 'V'); g.motif(5, 17, ['lll', 'npo']); g.point(10, 10, 'f').point(9, 11, 'f').point(12, 10, 'f').point(13, 11, 'f'); }
    if (n >= 5) {
      for (let x = 0; x < 16; x++) g.point(x, 31, x % 3 ? 'n' : 'f');
      g.motif(3, 27, ['llpl.', 'ftttf', 'eeeee', '.g.g.']);
      pignon(g, 2, 25, { m: 2, toit: 4, mur: 3, toits: ARDOISE, murs: 'e' });
    }
  },
  maison(g, n) {
    if (n <= 3) return g.pack(2, 4 + n);
    if (n === 4) {
      muret(g, 0, 29, 16); g.rect(0, 18, 1, 12, 'l').rect(15, 18, 1, 12, 'l');
      g.rect(7, 29, 2, 2, 'j');
      pin(g, 12, 13);
      longere(g, 2, 26, 11, { toit: 5, mur: 6, toits: BRIQUE, murs: 'l', fenetres: 3 });
      pignon(g, 7, 26, { m: 3, toit: 6, mur: 7, toits: BRIQUE, murs: 'a' });
      g.rect(11, 13, 1, 4, 'n');
      return fleurs(g, [[3, 27], [5, 27, 'Y'], [10, 27], [12, 27, 'v']]);
    }
    muret(g, 0, 30, 16); g.rect(0, 17, 1, 13, 'l').rect(15, 17, 1, 13, 'l').rect(7, 30, 2, 2, 'j').rect(7, 27, 2, 3, 'j');
    g.rect(2, 9, 1, 5, 'n').rect(13, 9, 1, 5, 'n');
    longere(g, 1, 26, 14, { toit: 6, mur: 9, toits: BRIQUE, murs: 'l', fenetres: 5 });
    for (let x = 2; x < 15; x += 3) g.point(x, 23, 'g');
    pignon(g, 3, 26, { m: 2, toit: 6, mur: 10, toits: BRIQUE, murs: 'a', porte: false });
    pignon(g, 12, 26, { m: 2, toit: 6, mur: 10, toits: BRIQUE, murs: 'a', porte: false });
    g.rect(7, 23, 2, 4, 'g').rect(6, 22, 4, 1, 'u');
    fleurs(g, [[2, 28], [4, 28, 'Y'], [5, 27, 'v'], [10, 27, 'P'], [11, 28, 'Y'], [13, 28]]);
  },
  ferme(g, n) {
    if (n <= 3) return g.pack(6, 4 + n);
    g.rect(0, 17, 1, 13, 'f').rect(15, 17, 1, 13, 'f'); cloture(g, 30); g.rect(6, 30, 3, 2, 'i');
    mouton(g, 3, 27); mouton(g, 11, 28, -1);
    if (n === 4) {
      silo(g, 1, 24, 9); longere(g, 4, 23, 7, { toit: 4, mur: 4, toits: BRIQUE, murs: 't', fenetres: 0 }); g.rect(6, 21, 3, 3, 'g');
      pignon(g, 12, 24, { m: 3, toit: 6, mur: 5, toits: BRIQUE });
      return mouton(g, 7, 26);
    }
    silo(g, 0, 24, 13); silo(g, 3, 24, 10);
    pignon(g, 9, 24, { m: 3, toit: 6, mur: 7, toits: BRIQUE, murs: 'k', porte: false, fenetres: false });
    g.motif(8, 20, ['uuu', 'ugu', 'gug', 'ugu', 'uuu']);
    pignon(g, 13, 25, { m: 2, toit: 5, mur: 5, toits: BRIQUE });
    g.ellipse(4, 27.5, 3, 1.6, 'F').ellipse(4, 27.8, 2.4, 1.2, 'B');
    mouton(g, 8, 26); g.point(4, 26, 'v').point(5, 26, 'Y');
  },
  atelier(g, n) {
    if (n === 1) { pignon(g, 8, 29, { m: 4, toit: 6, mur: 5, toits: BRIQUE, murs: 'V', porte: false, fenetres: false }); g.rect(10, 27, 2, 3, 'g'); return piece(g, 5, 25); }
    if (n === 2) {
      g.rect(12, 14, 2, 5, 'n');
      longere(g, 2, 29, 12, { toit: 6, mur: 6, toits: BRIQUE, murs: 'V', fenetres: 0 }); g.rect(11, 27, 2, 3, 'g').motif(8, 25, ['SB', 'SS']);
      return piece(g, 4, 25);
    }
    if (n === 3) {
      longere(g, 1, 29, 14, { toit: 4, mur: 6, toits: BLEU, murs: 'V', fenetres: 0 });
      pignon(g, 8, 21, { m: 4, toit: 6, mur: 4, toits: BLEU, murs: 'V', porte: false }); g.point(8, 18, 'g');
      g.rect(11, 27, 2, 3, 'g').motif(2, 25, ['SB', 'SS']);
      return piece(g, 6, 25);
    }
    longere(g, 0, 30, 16, { toit: 4, mur: 6, toits: n === 4 ? BLEU : ['O', 'Y'], murs: 'V', fenetres: 0 });
    longere(g, 2, 21, 12, { toit: 3, mur: 3, toits: n === 4 ? BLEU : ['O', 'Y'], murs: 'V', fenetres: 4 });
    tour(g, 6, 15, 4, n === 4 ? 4 : 5, { toits: n === 4 ? BLEU : ['O', 'Y'], pierre: ['V', 'u', 'u'], drapeau: 'x' });
    g.rect(12, 28, 2, 3, 'g').motif(1, 26, ['SB', 'SS']).motif(9, 26, ['SB', 'SS']);
    piece(g, 5, 26);
    if (n === 5) fleurs(g, [[0, 30], [3, 30, 'Y'], [15, 30, 'P']]);
  },
  village(g, n) {
    if (n <= 4) return g.pack(12, 4 + n);
    g.rect(7, 25, 2, 7, 'j').rect(4, 28, 8, 1, 'j');
    tour(g, 6, 24, 5, 14, { toits: ARDOISE, pierre: ['p', 'l', 'a'] });
    g.motif(7, 13, ['uuu', 'ugu', 'uuu']).rect(8, 23, 1, 2, 'g');
    pignon(g, 2, 21, { m: 2, toit: 4, mur: 4 }); pignon(g, 13, 21, { m: 2, toit: 4, mur: 4, murs: 'y' });
    pignon(g, 3, 27, { m: 2, toit: 4, mur: 4, murs: 'y' }); pignon(g, 12, 27, { m: 2, toit: 4, mur: 4 });
    pignon(g, 4, 31, { m: 1, toit: 2, mur: 2, porte: false, fenetres: false }); pignon(g, 13, 31, { m: 1, toit: 2, mur: 2, porte: false, fenetres: false, murs: 'y' });
    fanions(g, 5, 11, 26);
  },
  port(g, n) {
    if (n <= 3) return g.pack(10, 4 + n);
    g.pack(10, 7);
    const mat = (x, y, h) => g.rect(x, y, 1, h, 'f');
    if (n === 4) { mat(8, 8, 8); g.rect(9, 9, 4, 1, 'e').rect(12, 10, 1, 4, 'V').motif(11, 14, ['ttt', 'eee']); g.point(8, 7, 'x').point(9, 7, 'x'); return g.motif(6, 23, ['tt', 'ee']); }
    longere(g, 3, 18, 10, { toit: 4, mur: 4, murs: 'y', fenetres: 3 });
    tour(g, 6, 11, 4, 5, { toits: ['X', 'x'], pierre: ['V', 'u', 'u'] }); g.rect(7, 8, 2, 1, 'Y');
    fanions(g, 0, 5, 15); fanions(g, 10, 15, 15);
    g.motif(5, 23, ['tt', 'ee']).motif(9, 23, ['ss', 'rr']);
  },
  chateau(g, n) {
    if (n <= 3) return g.pack(8, 4 + n);
    const T = n === 5 ? ['O', 'Y'] : ROSE;
    g.rect(2, 22, 12, 9, 'n'); for (let x = 2; x < 14; x += 2) g.point(x, 21, 'l');
    g.rect(2, 22, 12, 1, 'l').rect(4, 25, 1, 2, 'q').rect(11, 25, 1, 2, 'q');
    tour(g, 5, 22, 6, n === 5 ? 12 : 9, { toits: T, drapeau: n === 5 ? 'x' : null });
    g.point(6, 17, 'g').point(9, 17, 'g').rect(6, 20, 4, 1, 'l');
    tour(g, 0, 31, 4, n === 5 ? 15 : 12, { toits: T, drapeau: 'x' }); tour(g, 12, 31, 4, n === 5 ? 15 : 12, { toits: T, drapeau: 'x' });
    g.rect(6, 27, 4, 4, 'g').rect(7, 26, 2, 1, 'g').rect(7, 28, 2, 3, 'z').rect(6, 31, 4, 1, 'i').rect(4, 31, 2, 1, 'd').rect(10, 31, 2, 1, 'd');
    if (n === 5) { g.motif(7, 23, ['YY', 'xx']); fleurs(g, [[4, 30], [11, 30, 'Y']]); }
  },
  moulin(g, n) { // les ailes tournent : elles sont dessinées à part (sprites.png)
    const h = 7 + n * 2;
    if (n >= 3) { longere(g, 0, 30, 6, { toit: 3, mur: 3, toits: BRIQUE, murs: 't', fenetres: 0 }); g.rect(2, 29, 1, 2, 'g'); }
    if (n >= 5) { longere(g, 10, 30, 6, { toit: 3, mur: 3, toits: BRIQUE, murs: 't', fenetres: 2 }); }
    for (let j = 0; j < h; j++) { const demi = 2 + Math.round((j / h) * 1.6); for (let i = -demi; i <= demi; i++) g.point(8 + i, 30 - h + 1 + j, i === -demi ? 'l' : i > demi - 2 ? 'v' : 'u'); }
    const y = 30 - h;
    g.rect(6, y, 5, 1, 'm').rect(6, y - 1, 5, 1, 'k').rect(7, y - 2, 3, 1, 'k').point(8, y - 3, 'k');
    g.rect(8, 29, 1, 2, 'g'); if (h > 11) g.point(8, 25, 'g');
    if (n >= 2) g.motif(12, 28, ['.V.', 'VuV', 'VVV']); // sacs de farine
    if (n >= 4) { g.motif(11, 28, ['.V.', 'VuV', 'VVV']); fleurs(g, [[1, 31, 'R'], [6, 31, 'Y']]); }
  },
  marche(g, n) {
    const etal = (x, y, a, b) => { g.rect(x, y + 3, 1, 4, 'f').rect(x + 5, y + 3, 1, 4, 'f'); for (let i = 0; i < 6; i++) g.rect(x + i, y, 1, 3, i % 2 ? 'u' : a); g.point(x + 1, y + 3, 'V').point(x + 3, y + 3, 'V'); g.rect(x + 1, y + 5, 4, 1, 'e').rect(x, y + 6, 6, 1, 'z'); [0, 1, 2, 3].forEach((i) => g.point(x + 1 + i, y + 4, b[i % b.length])); };
    if (n >= 5) { longere(g, 1, 20, 14, { toit: 5, mur: 5, murs: 'y', fenetres: 0 }); for (const x of [3, 6, 9, 12]) g.rect(x, 17, 2, 4, 'g'); tour(g, 6, 12, 4, 4, { toits: ROSE, pierre: ['e', 'y', 'y'] }); }
    if (n === 1) return etal(5, 21, 'M', ['Y', 'H', 'x']);
    if (n >= 3) { g.ellipse(8, 25, 8, 6, 'j').ellipse(8, 25, 7.2, 5.3, 'i', 90); }
    if (n >= 4 && n < 5) { etal(1, 16, 'P', ['v', 'R']); etal(9, 16, 'T', ['Y', 'x']); }
    etal(0, 23, 'M', ['Y', 'H', 'x']); etal(10, 22, 'S', ['s', 'y', 'V']);
    if (n >= 3) etal(5, 25, 'O', ['R', 'P', 'v']);
    if (n >= 4) fanions(g, 1, 14, n === 5 ? 21 : 14);
  },
  chapelle(g, n) {
    if (n === 1) { pignon(g, 8, 29, { m: 3, toit: 6, mur: 5, toits: ARDOISE, murs: 'u', fenetres: false }); return g.rect(8, 17, 1, 3, 'O').rect(7, 18, 3, 1, 'O'); }
    const h = [0, 0, 11, 12, 14, 15][n];
    longere(g, 5, 29, 11, { toit: 5, mur: 5, toits: ARDOISE, murs: 'u', fenetres: 0 });
    for (const x of [8, 11, 14]) g.rect(x, 26, 1, 2, n >= 4 ? (x === 11 ? 'R' : 'S') : 'E');
    if (n >= 3) pignon(g, 12, 29, { m: 2, toit: 5, mur: 5, toits: ARDOISE, murs: 'u', fenetres: false, porte: false });
    if (n >= 3) g.motif(12, 25, ['S', 'S']);
    const s = tour(g, 1, 29, 5, h, { toits: ARDOISE, pierre: ['V', 'u', 'v'] });
    g.rect(3, s - 2, 1, 2, 'O').point(2, s - 1, 'O').point(4, s - 1, 'O'); // la croix ne dépasse pas de la case
    g.rect(3, 28, 1, 2, 'g').rect(2, 29 - h + 3, 3, 2, 'O').point(3, 29 - h + 3, 'Y');
    if (n >= 4) { muret(g, 0, 30, 16); fleurs(g, [[7, 29], [9, 29, 'v'], [13, 29, 'P']]); }
    if (n === 5) { g.rect(2, 22, 3, 3, 'O').rect(3, 22, 1, 3, 'S').rect(2, 23, 3, 1, 'S').point(3, 23, 'R'); }
  },
  bibliotheque(g, n) { // Sudoku : une façade à neuf carreaux
    const grille = (x, y) => { g.rect(x, y, 5, 5, 'E'); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) g.point(x + i * 2, y + j * 2, (i + j) % 2 ? 'Y' : 'v'); };
    if (n === 1) { pignon(g, 8, 29, { m: 4, toit: 6, mur: 6, toits: BLEU, murs: 'V', fenetres: false, porte: false }); g.rect(10, 28, 1, 2, 'g'); return grille(4, 24); }
    if (n === 2) { longere(g, 1, 29, 14, { toit: 5, mur: 7, toits: BLEU, murs: 'V', fenetres: 0 }); grille(5, 24); return g.rect(12, 27, 2, 3, 'g').rect(2, 25, 1, 3, 'E'); }
    longere(g, 0, 29, 16, { toit: 4, mur: 8, toits: BLEU, murs: 'V', fenetres: 0 });
    for (const x of [1, 3, 12, 14]) g.rect(x, 22, 1, 7, 'v');
    g.rect(0, 30, 16, 1, 'l').rect(1, 29, 14, 1, 'u');
    pignon(g, 8, 28, { m: 4, toit: 5, mur: 8, toits: ['V', 'v'], murs: 'u', porte: false, fenetres: false }); grille(6, 20); g.rect(8, 26, 1, 3, 'g');
    if (n >= 4) { g.ellipse(8.5, 15, 5, 4, 'E').ellipse(9, 15, 4, 3.5, 'S').rect(3, 15, 11, 2, 'V').rect(0, 0, 0, 0, 'V'); }
    if (n >= 4) { for (let y = 17; y < 19; y++) g.rect(3, y, 11, 1, y === 17 ? 'E' : 'S'); }
    if (n === 5) { g.motif(7, 7, ['.Y.', 'YYY', '.O.', '.O.']); g.motif(0, 13, ['v', 'V', 'V']).motif(15, 13, ['v', 'V', 'V']); for (const x of [0, 15]) g.rect(x, 16, 1, 3, 'l'); fleurs(g, [[1, 30], [5, 30, 'Y'], [11, 30, 'Y'], [14, 30]]); }
  },
  salon(g, n) { // Solitaire : le salon de thé aux cartes
    const carte = (x, y, c) => g.motif(x, y, ['vvv', 'v1v', 'vvv', 'VVV'], { 1: PAL[c] });
    const parasol = (x, y, c) => g.motif(x, y, ['..1..', '.1u1.', '1u1u1', '..f..', '.zzz.', '..f..'], { 1: PAL[c] });
    if (n === 1) { pignon(g, 7, 29, { m: 4, toit: 6, mur: 5, toits: BRIQUE, murs: 'y', porte: false, fenetres: false }); g.rect(9, 27, 1, 3, 'g'); return carte(4, 25, 'x'); }
    longere(g, 1, 27, n >= 4 ? 14 : 11, { toit: 5, mur: 6, toits: BRIQUE, murs: 'y', fenetres: 0 });
    if (n >= 3) { longere(g, 2, 17, n >= 4 ? 12 : 9, { toit: 4, mur: 3, toits: BRIQUE, murs: 'y', fenetres: 3 }); }
    if (n >= 4) for (let x = 1; x < 15; x++) g.point(x, 22, x % 2 ? 'M' : 'u').point(x, 21, x % 2 ? 'M' : 'u');
    if (n === 5) { tour(g, 2, 15, 4, 6, { toits: BRIQUE, pierre: ['e', 'y', 'y'], drapeau: 'Y' }); g.rect(11, 6, 2, 6, 'n'); }
    carte(3, 23, 'x'); carte(7, 23, 'q'); g.rect(10, 25, 1, 3, 'g'); if (n >= 4) carte(12, 23, 'x');
    if (n >= 2) parasol(11, 26, 'T'); if (n >= 3) parasol(0, 26, 'R'); if (n === 5) parasol(6, 26, 'O');
  },
  pavillon(g, n) { // Dames : la place au damier
    const t = [0, 8, 10, 12, 14, 14][n], x0 = 8 - t / 2, y0 = 31 - Math.min(12, t);
    g.rect(x0 - 1, y0 - 1, t + 2, Math.min(12, t) + 2, 'f');
    for (let j = 0; j < Math.min(12, t); j++) for (let i = 0; i < t; i++) g.point(x0 + i, y0 + j, ((i >> 1) + (j >> 1)) % 2 ? 'g' : 'a');
    const pion = (x, y, blanc) => g.motif(x, y, ['11', '00'], blanc ? { 1: PAL.v, 0: PAL.V } : { 1: PAL.x, 0: PAL.X });
    pion(x0 + 2, 27, true); pion(x0 + t - 4, 25, false);
    if (n >= 2) { pion(x0 + 6, 27, false); }
    if (n >= 3) { g.rect(3, 13, 1, 9, 'l').rect(12, 13, 1, 9, 'u'); longere(g, 2, 16, 12, { toit: 4, mur: 1, toits: VERT, murs: 'V', fenetres: 0 }); }
    if (n >= 4) { longere(g, 4, 12, 8, { toit: 3, mur: 1, toits: VERT, murs: 'V', fenetres: 0 }); g.point(3, 17, 'Y').point(12, 17, 'Y'); pion(x0 + 8, 29, true); }
    if (n === 5) { g.motif(7, 6, ['Y.Y', 'YYY', 'OOO']); for (const x of [0, 14]) { g.rect(x, 20, 2, 5, 'V').motif(x, 17, ['vv', 'Vv', 'VV']); } }
  },
  fontaine(g, n) { // Bulles : l'eau et ses bulles de couleur
    const rx = [0, 4, 5.5, 6.8, 7.5, 7.8][n], ry = rx * 0.62, cy = 25.5;
    g.ellipse(8, cy + 1, rx, ry, 'n').ellipse(8, cy, rx, ry, 'l').ellipse(8, cy, rx - 1.1, ry - 1, 'D').ellipse(8, cy + 0.4, rx - 1.6, ry - 1.3, 'B');
    const h = [0, 3, 5, 8, 11, 13][n];
    g.rect(7, 26 - h, 2, h, 'l').rect(8, 26 - h, 1, h, 'u');
    if (n >= 2) g.ellipse(8, 26 - h, 2.6, 1.3, 'l').ellipse(8, 25.6 - h, 1.8, 0.8, 'B');
    if (n >= 4) g.ellipse(8, 21, 4.2, 1.8, 'l').ellipse(8, 20.7, 3.3, 1.2, 'B');
    if (n >= 3) for (const [x, y, k] of [[5, 27 - h, 6], [10, 27 - h, 6]]) for (let j = 0; j < Math.min(k, h - 1); j++) g.point(x, y + j, j % 2 ? 'F' : 'v');
    g.point(7, 24 - h, 'F').point(8, 23 - h, 'v');
    const bulles = [[4, 22, 'x'], [11, 21, 'Y'], [2, 18, 'P'], [13, 16, 'T'], [5, 14, 'O'], [11, 11, 'R'], [3, 10, 'S'], [13, 8, 'Y'], [6, 7, 'H']];
    bulles.slice(0, n * 2 - 1).forEach(([x, y, c], i) => { if (i % 2) g.motif(x, y, ['11', '11'], { 1: PAL[c] }).point(x, y, 'v'); else g.point(x, y, c); });
    if (n >= 4) fleurs(g, [[0, 29], [15, 29, 'Y'], [2, 30, 'v'], [13, 30, 'P']]);
    if (n === 5) g.motif(7, 9, ['.Y', 'YY']);
  },
  club(g, n) { // Backgammon : les flèches du tablier sur la façade
    const fleches = (x, y, l) => { for (let i = 0; i < l; i++) { const c = (i >> 1) % 2 ? 'M' : 'u'; g.point(x + i, y, c); if (i % 2 === 0) g.point(x + i, y + 1, c); } };
    if (n === 1) { pignon(g, 8, 29, { m: 4, toit: 6, mur: 6, toits: VERT, murs: 'e', porte: false, fenetres: false }); g.rect(8, 27, 1, 3, 'g'); return fleches(4, 24, 9); }
    longere(g, 1, 29, 14, { toit: 5, mur: 7, toits: VERT, murs: 'e', fenetres: 0 }); fleches(1, 23, 14); g.rect(7, 27, 2, 3, 'g').point(3, 26, 'Y').point(12, 26, 'Y');
    if (n >= 3) { longere(g, 3, 17, 10, { toit: 4, mur: 3, toits: VERT, murs: 'e', fenetres: 3 }); }
    if (n >= 4) { pignon(g, 3, 29, { m: 2, toit: 6, mur: 9, toits: VERT, murs: 'z', porte: false }); pignon(g, 12, 29, { m: 2, toit: 6, mur: 9, toits: VERT, murs: 'z', porte: false }); g.point(3, 25, 'Y').point(12, 25, 'Y'); }
    const de = (x, y) => g.motif(x, y, ['vvv', 'vKv', 'VVV']);
    if (n >= 2) de(10, 29); if (n >= 3) de(3, 29);
    if (n === 5) { tour(g, 6, 11, 4, 5, { toits: ['O', 'Y'], pierre: ['z', 'e', 'e'], drapeau: 'x' }); }
  },
  theatre(g, n) {
    if (n <= 2) { // une estrade, puis un kiosque
      g.rect(2, 26, 12, 4, 'e').rect(2, 25, 12, 1, 'y').rect(2, 30, 12, 1, 'g');
      g.rect(2, 17, 1, 9, 'f').rect(13, 17, 1, 9, 'f').rect(3, 18, 10, 7, 'X'); for (let x = 3; x < 13; x += 2) g.rect(x, 18, 1, 7, 'M');
      g.rect(5, 20, 6, 5, 'g'); if (n === 2) { longere(g, 1, 17, 14, { toit: 4, mur: 1, toits: BRIQUE, murs: 'y', fenetres: 0 }); g.point(7, 22, 'Y').point(8, 22, 'u'); }
      return g;
    }
    longere(g, 0, 30, 16, { toit: 4, mur: n >= 4 ? 13 : 10, toits: BRIQUE, murs: 'V', fenetres: 0 });
    for (const x of [1, 4, 11, 14]) g.rect(x, 23, 1, 7, 'v');
    g.rect(5, 22, 6, 9, 'X'); for (let x = 5; x < 11; x += 2) g.rect(x, 22, 1, 9, 'M'); g.rect(7, 25, 2, 6, 'g').rect(0, 21, 16, 1, 'O');
    pignon(g, 8, n >= 4 ? 18 : 20, { m: 5, toit: 6, mur: 1, toits: ['V', 'v'], murs: 'u', porte: false, fenetres: false });
    g.motif(7, n >= 4 ? 15 : 17, ['Y.R', '.O.']);
    if (n === 5) { g.rect(3, 11, 10, 2, 'V'); for (const [y, x, l] of [[7, 6, 4], [8, 5, 6], [9, 4, 8], [10, 4, 8]]) g.rect(x, y, l, 1, 'k').rect(x, y, 2, 1, 'm'); g.motif(7, 3, ['.Y', 'YY', '.O', '.O']); fanions(g, 0, 3, 19); fanions(g, 12, 15, 19); }
  },
};

/** Combien de niveaux a ce bâtiment ? */
export const nbNiveaux = (nom) => (MODERNES[nom] ? NIVEAUX : nom === 'academie' ? 6 : 5);
export const NIVEAUX = 8;

export function dessinerBatiments() {
  const tous = { ...BATIMENTS, ...BATIMENTS_ERES, ...BATIMENTS_NATURE, ...BATIMENTS_JEUX }, noms = Object.keys(tous), p = new Planche(NIVEAUX, noms.length, 16, 32);
  noms.forEach((nom, r) => {
    const hauts = [];
    for (let n = 1; n <= nbNiveaux(nom); n++) {
      const g = p.case(n - 1, r);
      (n > 5 && MODERNES[nom] ? MODERNES : tous)[nom](g, n);
      let y = 0;
      while (y < 16 && ![...Array(16).keys()].some((x) => g.lire(x, y)[3])) y++;
      hauts.push(y);
    }
    if (process.env.HAUTS) console.log(`  ${nom}: { rang: ${r}, hauts: [${hauts.join(', ')}] },`); // à recopier dans src/core/tuiles.js
  });
  p.ecrire('batiments.png');

  // les variantes de toits : mêmes dessins, d'autres tuiles (seules les couleurs de toit changent)
  const TOITS = {
    bleu: { a: '#7fa3c7', w: '#6b8fb5', c: '#2f5278', k: '#5b83ad', m: '#2f5278' },
    vert: { a: '#8fae72', w: '#7c9c60', c: '#3f5f35', k: '#6d9150', m: '#3f5f35' },
    lavande: { a: '#b3a3d6', w: '#9f8ec6', c: '#5d4f86', k: '#8d7bb8', m: '#5d4f86' },
    corail: { a: '#f0a58a', w: '#e08f74', c: '#a04a3c', k: '#e0795c', m: '#a04a3c' },
    or: { a: '#f2cf5a', w: '#e0b840', c: '#a8761c', k: '#e6b83c', m: '#a8761c' },
  };
  for (const [nom, echange] of Object.entries(TOITS)) p.repeindre(echange).ecrire(`batiments-${nom}.png`);

  // la neige : tout ce qui regarde le ciel (les premiers pixels de chaque colonne, là où ça monte assez haut)
  const neige = new Planche(NIVEAUX, noms.length, 16, 32);
  for (let r = 0; r < noms.length; r++) for (let c = 0; c < NIVEAUX; c++) {
    const g = p.case(c, r), q = neige.case(c, r);
    for (let x = 0; x < 16; x++) {
      let vide = true, poses = 0;
      for (let y = 0; y < 30; y++) {
        const plein = g.lire(x, y)[3] > 200;
        if (plein && vide) {
          const epaisseur = 1 + ((x * 7 + y * 3 + c) % 3 === 0 ? 1 : 0);
          // seulement si le dessin continue en dessous (pas un brin d'herbe isolé)
          if (g.lire(x, y + 1)[3] > 200 && g.lire(x, y + 2)[3] > 200 && poses < 2) { for (let k = 0; k < epaisseur; k++) q.point(x, y + k, k ? '#dfe9f7' : '#ffffff'); poses++; }
        }
        vide = !plein;
      }
    }
    // les miettes d'herbe autour des murs, des arbres et des rochers : blanchies elles aussi
    const BRINS = { '4b692f': '#b9cbdc', '507032': '#c9d8e6' };
    const brin = (x, y) => { if (x < 0 || y < 0 || x > 15 || y > 31) return null; const [a, b, d, o] = g.lire(x, y); return o > 200 ? BRINS[[a, b, d].map((n) => n.toString(16).padStart(2, '0')).join('')] : null; };
    for (let x = 0; x < 16; x++) for (let y = 0; y < 32; y++) {
      const teinte = brin(x, y);
      if (teinte && [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([i, j]) => brin(x + i, y + j)).length < 2) q.point(x, y, teinte);
    }
  }
  neige.ecrire('batiments-neige.png');
  return p;
}
