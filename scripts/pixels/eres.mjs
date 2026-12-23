// Les bâtiments des ères (voir src/ile/science.js) : la Maison des savants, qui change d'allure à chaque ère, les
// bâtiments découverts par la recherche, et les niveaux 6 (vapeur), 7 (électricité) et 8 (étoiles) des bâtiments de toujours.
// Mêmes cases de 16 × 32, même palette, même lumière que le reste : ombre à gauche, soleil à droite, pas de contour noir.
import { BRIQUE, VERT, ARDOISE, pignon, longere, tour, pin } from './outils.mjs';

// ---------- Les matières des ères ----------
const CUIVRE = ['#9a5a30', '#c67f45', '#e8ae74'];
const VERRE = ['#7fb6c4', '#a9d8e0', '#dcf4f5'];
/** La brique des usines et des gares : un rouge éteint, comme les toits du pack. */
const BR = ['#863b29', '#ab523a', '#c36c50'];
const NACRE = ['#b9c0c8', '#dfe4e8', '#ffffff'];
const LUEUR = '#fff3b0', NEON = '#ff7fa8', AZUR = '#58c7e0';

const fleurs = (g, liste) => liste.forEach(([x, y, c = 'R']) => { g.point(x, y, c); g.point(x, y + 1, 'd'); });
const muret = (g, x, y, l) => g.rect(x, y, l, 1, 'l').rect(x, y + 1, l, 1, 'n');
/** Une cheminée d'usine en brique, un anneau clair en haut. */
const cheminee = (g, x, base, h, l = 2) => { g.rect(x, base - h + 1, l, h, BR[1]).rect(x, base - h + 1, 1, h, BR[0]); g.rect(x, base - h + 1, l, 1, 'n').rect(x, base - h + 3, l, 1, 'V'); };
/** Un pavé à trois teintes : ombre, face, soleil. */
const bloc = (g, x, y, l, h, [a, b, c]) => g.rect(x, y, l, h, b).rect(x, y, 1, h, a).rect(x + l - 1, y, 1, h, c);
/** Une demi-sphère posée sur la ligne `base`. */
const coupole = (g, cx, base, r, [a, b, c]) => {
  for (let y = 0; y < r; y++) { const d = Math.sqrt(r * r - (y + 0.5) ** 2); for (let x = Math.ceil(cx - d); x < cx + d; x++) { const u = (x + 0.5 - cx + d) / (2 * d); g.point(x, base - y, u < 0.3 ? a : u < 0.72 ? b : c); } }
};
/** Une verrière : des carreaux de verre dans une armature claire. */
const verriere = (g, x, y, l, h, cadre = 'u') => { for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) g.point(x + i, y + j, i % 3 === 0 || j % 4 === 3 ? cadre : VERRE[(i + j) % 5 === 1 ? 2 : i < l / 2 ? 0 : 1]); };
/** Un panneau solaire incliné. */
const solaire = (g, x, y, l, h = 3) => { for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) g.point(x + i, y + j, i % 3 === 2 ? '#7fa3c7' : j === 0 ? 'S' : 'E'); };
const roue = (g, x, y, c = CUIVRE) => g.motif(x, y, ['.1.1.', '11211', '.232.', '11211', '.1.1.'], { 1: c[0], 2: c[1], 3: c[2] });
const guirlande = (g, x0, x1, y) => { for (let x = x0; x <= x1; x++) g.point(x, y, x % 2 ? 'O' : LUEUR); };
/** La fiole bleue : l'enseigne des savants, à toutes les époques. */
const fiole = (g, x, y) => g.motif(x, y, ['.v.', '.F.', 'FBF', 'BBD'], {});
const fenetres = (g, x, y, l, h, pas = 2, c = LUEUR) => { for (let j = 0; j < h; j += 2) for (let i = 0; i < l; i += pas) g.point(x + i, y + j, c); };
const rail = (g, y) => { for (let x = 0; x < 16; x++) g.point(x, y, 'n').point(x, y + 1, x % 3 ? 'i' : 'f').point(x, y + 2, 'n'); };
/** Une petite locomotive à vapeur, tournée vers la droite. */
const loco = (g, x, y) => g.motif(x, y, ['XXX...1.', 'XYX.O.1.', 'MMMMMMMM', 'MMMMMMMY', 'qgq.qgq.'], { 1: '#3e4143' });
const ble = (g, y0) => { for (let y = y0; y <= 31; y++) { const b = y === 31; g.rect(b ? 1 : 0, y, b ? 14 : 16, 1, (y % 2) ? 's' : 'r'); } };
const mouton = (g, x, y, s = 1) => { g.rect(x, y, 2, 1, 'u').point(s > 0 ? x + 2 : x - 1, y - 1, 'u').rect(x, y + 1, 2, 1, 'c'); };
const poteau = (g, x, y, h) => g.rect(x, y, 1, h, 'f').rect(x - 1, y + 1, 3, 1, 'f').point(x - 1, y, 'v').point(x + 1, y, 'v');
const arbuste = (g, x, y) => g.rect(x, y, 3, 2, 'd').rect(x + 1, y - 1, 2, 1, 'H').point(x + 2, y, 'H');

// ---------- Les bâtiments découverts par la recherche ----------

export const BATIMENTS_ERES = {
  /** La Maison des savants : son niveau, c'est l'ère de la ville (1 à 6). */
  academie(g, n) {
    if (n === 1) { // une cabane de chaume, une table et un grand livre ouvert
      pignon(g, 6, 28, { m: 4, toit: 6, mur: 5, toits: ['e', 's'], murs: 't', porte: false, fenetres: false });
      g.rect(7, 26, 2, 3, 'g'); fiole(g, 3, 24);
      return g.rect(11, 28, 4, 1, 'y').rect(11, 29, 1, 2, 'f').rect(14, 29, 1, 2, 'f').motif(11, 26, ['vv.uu', 'vVvVu']);
    }
    if (n === 2) { // l'école de pierre et son cadran solaire
      longere(g, 1, 29, 12, { toit: 5, mur: 6, toits: ARDOISE, murs: 'l', fenetres: 0 }); g.rect(9, 27, 2, 3, 'g');
      for (const x of [6, 12]) g.rect(x, 25, 1, 2, LUEUR);
      tour(g, 5, 18, 4, 3, { toits: ARDOISE, pierre: ['n', 'l', 'a'] }); g.point(7, 17, 'Y'); fiole(g, 2, 25);
      return g.motif(13, 26, ['.Y.', 'vOv', 'nln', '.n.', 'nnn']);
    }
    if (n === 3) { // l'académie des Lumières : colonnes, coupole de cuivre vert, longue-vue
      longere(g, 0, 29, 16, { toit: 3, mur: 9, toits: ['V', 'v'], murs: 'V', fenetres: 0 });
      for (const x of [1, 4, 11, 14]) g.rect(x, 21, 1, 9, 'v'); for (const x of [2, 12]) g.rect(x, 23, 2, 3, 'S').rect(x, 27, 2, 2, 'S');
      g.rect(0, 30, 16, 1, 'l').rect(7, 26, 2, 4, 'g'); fiole(g, 7, 21); g.rect(3, 15, 10, 3, 'u').rect(3, 15, 1, 3, 'V');
      for (const x of [5, 7, 9, 11]) g.point(x, 16, 'S');
      coupole(g, 8, 14, 5, ['#3f7a70', '#5fa090', '#8cc7b4']); return g.rect(7, 8, 2, 2, 'O').motif(9, 6, ['...qY', '..qq.', '.qq..', 'qq...']);
    }
    if (n === 4) { // le laboratoire à vapeur : brique, cuivre et engrenages
      cheminee(g, 13, 22, 16); longere(g, 0, 30, 16, { toit: 4, mur: 8, toits: ARDOISE, murs: BR[1], fenetres: 0 });
      for (const x of [6, 9, 12]) g.rect(x, 24, 2, 4, 'S').rect(x, 24, 2, 1, LUEUR).point(x, 26, LUEUR); g.rect(0, 29, 16, 2, BR[0]).rect(3, 26, 2, 5, 'g'); fiole(g, 3, 21);
      longere(g, 1, 18, 9, { toit: 4, mur: 5, toits: ARDOISE, murs: BR[1], fenetres: 0 }); roue(g, 3, 13);
      return bloc(g, 10, 13, 3, 6, CUIVRE).rect(10, 12, 3, 1, 'O').rect(9, 16, 1, 1, CUIVRE[2]).point(11, 15, 'v');
    }
    if (n === 5) { // l'institut électrique : façade crème, bobines, éclairs
      bloc(g, 0, 19, 16, 12, ['V', 'u', 'v']); g.rect(0, 18, 16, 1, 'T').rect(0, 30, 16, 1, 'n'); fenetres(g, 5, 21, 10, 7, 2); g.rect(2, 27, 3, 4, 'g').rect(2, 26, 3, 1, 'T'); fiole(g, 2, 21);
      bloc(g, 4, 11, 8, 7, ['V', 'u', 'v']).rect(4, 10, 8, 1, 'T'); fenetres(g, 6, 12, 5, 5, 2);
      for (const x of [1, 13]) { g.rect(x, 12, 2, 6, CUIVRE[1]).rect(x, 12, 1, 6, CUIVRE[0]); for (let y = 13; y < 18; y += 2) g.rect(x, y, 2, 1, CUIVRE[2]); g.rect(x, 10, 2, 2, 'L').point(x + 1, 10, 'v'); }
      return g.rect(8, 3, 1, 7, 'q').rect(6, 5, 5, 1, 'q').rect(7, 3, 3, 1, 'q').point(8, 2, 'x').motif(3, 8, ['Y..', '.Y.', 'Y..']).motif(11, 8, ['..Y', '.Y.', '..Y']);
    }
    // l'observatoire des étoiles : une grande coupole ouverte, le télescope, des ailes de verre
    bloc(g, 0, 23, 16, 8, NACRE); g.rect(0, 30, 16, 1, 'n'); verriere(g, 1, 24, 6, 4); solaire(g, 10, 24, 6, 3); g.rect(7, 27, 2, 4, 'S').rect(7, 26, 2, 1, AZUR); fiole(g, 10, 27);
    bloc(g, 3, 17, 11, 6, NACRE).rect(3, 18, 11, 1, AZUR); coupole(g, 8.5, 16, 6.6, NACRE); g.rect(8, 9, 3, 8, 'E').rect(8, 10, 3, 6, '#27496b').point(9, 14, 'Y').point(8, 12, 'v');
    g.motif(9, 6, ['....qV', '...qV.', '..qV..', '.qV...']); return fleurs(g, [[1, 29], [13, 30, 'Y']]);
  },
  forge(g, n) {
    const enclume = (x, y) => g.motif(x, y, ['qnnl', '.qn.', 'fff.']);
    const foyer = (x, y) => g.rect(x, y, 3, 3, BR[0]).rect(x, y + 1, 3, 2, 'O').point(x + 1, y + 1, 'v').rect(x + 1, y + 2, 1, 1, 'Y');
    if (n === 1) { g.rect(10, 19, 2, 5, 'n').point(11, 19, 'l'); pignon(g, 7, 29, { m: 4, toit: 6, mur: 5, toits: BRIQUE, murs: 'l', porte: false, fenetres: false }); foyer(5, 27); return enclume(12, 28); }
    const large = n >= 4 ? 16 : 13;
    g.rect(large - 4, [0, 0, 16, 13, 10, 7][n], 3, 14, 'l').rect(large - 4, [0, 0, 16, 13, 10, 7][n], 1, 14, 'n').rect(large - 4, [0, 0, 16, 13, 10, 7][n], 3, 1, 'o');
    longere(g, 0, 29, large, { toit: n >= 3 ? 5 : 4, mur: 6, toits: BRIQUE, murs: 'l', fenetres: 0 }); g.rect(0, 29, large, 1, 'n');
    foyer(2, 27); if (n >= 3) foyer(7, 27); if (n >= 4) g.rect(12, 26, 2, 4, 'g');
    if (n >= 4) { longere(g, 1, 19, 10, { toit: 4, mur: 3, toits: BRIQUE, murs: 'e', fenetres: 3 }); }
    if (n === 5) { g.rect(3, 7, 2, 6, 'n').rect(4, 7, 1, 6, 'l'); g.motif(6, 24, ['qnl', '.f.', '.f.']); roue(g, 11, 22, ['e', 'f', 'j']); }
    if (n < 4) enclume(12, 28); return g;
  },
  serre(g, n) {
    const plantes = (x0, x1, y) => { for (let x = x0; x <= x1; x++) g.point(x, y, x % 2 ? 'H' : 'd').point(x, y - 1, x % 3 === 0 ? ['R', 'Y', 'v', 'P'][(x >> 1) % 4] : 'H'); };
    const nef = (x, base, l, h) => { verriere(g, x, base - h + 1, l, h); for (let j = 1; j <= 2; j++) g.rect(x + j, base - h + 1 - j, l - 2 * j, 1, VERRE[j === 1 ? 1 : 2]); g.rect(x, base, l, 1, 'V'); };
    if (n === 1) { nef(4, 29, 8, 5); return plantes(5, 10, 28); }
    if (n === 2) { nef(2, 29, 13, 6); plantes(3, 13, 28); return g.rect(8, 27, 1, 2, 'T'); }
    if (n === 3) { nef(1, 29, 14, 6); nef(5, 23, 7, 5); plantes(2, 13, 28); plantes(6, 10, 23); return g.rect(8, 26, 1, 3, 'T'); }
    nef(0, 30, 16, 7); plantes(1, 14, 29);
    if (n === 4) { coupole(g, 8, 22, 5, VERRE); g.rect(3, 23, 10, 1, 'u').rect(8, 18, 1, 5, 'u').point(8, 17, 'O'); return g.rect(7, 27, 2, 4, 'T'); }
    nef(3, 22, 10, 5); plantes(4, 11, 22); coupole(g, 8, 16, 5, VERRE); g.rect(3, 17, 10, 1, 'u').rect(8, 12, 1, 5, 'u').rect(5, 14, 1, 3, 'u').rect(11, 14, 1, 3, 'u').motif(7, 9, ['.Y.', 'YYO', '.O.']);
    g.rect(6, 13, 2, 3, 'H').point(6, 13, 'd'); return g.rect(7, 27, 2, 4, 'T');
  },
  gare(g, n) {
    rail(g, 29);
    const horloge = (x, y) => g.motif(x, y, ['uvu', 'vqv', 'uvu']);
    if (n === 1) { g.rect(2, 27, 12, 2, 'l').rect(2, 28, 12, 1, 'n'); pignon(g, 6, 26, { m: 3, toit: 5, mur: 5, toits: VERT, murs: 'y' }); return g.rect(12, 21, 1, 6, 'f').rect(11, 20, 3, 2, BR[1]); }
    if (n === 2) { longere(g, 1, 27, 14, { toit: 4, mur: 6, toits: VERT, murs: 'y', fenetres: 0 }); for (const x of [3, 6, 9, 12]) g.rect(x, 24, 1, 3, 'g'); g.rect(1, 28, 14, 1, 'l'); return horloge(7, 18); }
    if (n === 3) { longere(g, 0, 24, 16, { toit: 4, mur: 6, toits: VERT, murs: BR[1], fenetres: 0 }); for (const x of [2, 5, 10, 13]) g.rect(x, 20, 1, 3, LUEUR); pignon(g, 8, 24, { m: 3, toit: 5, mur: 8, toits: VERT, murs: 'u', porte: false, fenetres: false }); horloge(7, 15); g.rect(0, 25, 16, 1, 'l'); return loco(g, 4, 26); }
    // la grande halle de verre
    for (let x = 0; x < 16; x++) { const h = Math.round(Math.sqrt(64 - (x - 7.5) ** 2) * 0.9); for (let j = 0; j < h + 5; j++) g.point(x, 25 - j, j > h + 3 ? 'T' : x % 4 === 0 || j % 4 === 3 ? 'T' : VERRE[x < 6 ? 0 : x < 12 ? 1 : 2]); }
    g.rect(0, 26, 16, 3, 'g'); loco(g, n === 5 ? 6 : 4, 26);
    for (const x of [0, 14]) { bloc(g, x, 14, 2, 15, [BR[0], BR[1], BR[2]]); g.rect(x, 13, 2, 1, 'V'); }
    if (n === 4) return horloge(7, 17);
    tour(g, 5, 15, 6, 8, { toits: VERT, pierre: [BR[0], BR[1], BR[2]] }); return horloge(7, 9).rect(6, 14, 4, 1, 'V');
  },
  manufacture(g, n) {
    /** Les toits en dents de scie, vitrés au nord. */
    const dents = (x, y, nb, l = 4) => { for (let k = 0; k < nb; k++) for (let j = 0; j < 4; j++) for (let i = 0; i <= j && i < l; i++) g.point(x + k * l + l - 1 - i, y + j, i === 0 ? VERRE[1] : i === j ? 'q' : 'n'); };
    const cour = (x, y) => g.motif(x, y, ['yty', 'ete']);
    if (n === 1) { cheminee(g, 11, 26, 11); longere(g, 2, 29, 10, { toit: 4, mur: 5, toits: ARDOISE, murs: BR[1], fenetres: 3 }); g.rect(8, 27, 2, 3, 'g'); return cour(12, 28); }
    const l = n >= 3 ? 16 : 12, haut = n >= 4 ? 20 : 23;
    cheminee(g, l - 3, haut + 3, [0, 0, 12, 14, 16, 18][n]); if (n >= 4) cheminee(g, l - 7, haut + 3, 12);
    if (n === 5) cheminee(g, 2, haut + 3, 15);
    dents(0, haut - 3, l / 4); bloc(g, 0, haut + 1, l, 30 - haut, [BR[0], BR[1], BR[2]]);
    for (let x = 2; x < l - 1; x += 3) { g.rect(x, haut + 3, 2, 2, LUEUR); if (n >= 4) g.rect(x, haut + 6, 2, 1, LUEUR); }
    g.rect(0, haut + 2, l, 1, 'V').rect(3, 28, 3, 3, 'g'); if (n >= 3) g.rect(9, 28, 3, 3, 'g').rect(9, 29, 3, 2, 'f');
    if (n === 2) { cour(13, 29); cour(13, 27); } if (n === 5) { roue(g, 6, haut - 1); g.rect(0, 30, 16, 1, 'n'); }
    return g;
  },
  centrale(g, n) {
    const isolateur = (x, y) => g.motif(x, y, ['.v.', 'nVn', '.v.', 'nVn', '.q.', 'qqq']);
    if (n === 1) { pignon(g, 6, 29, { m: 4, toit: 5, mur: 6, toits: ['T', '#6fb0a8'], murs: 'u', porte: false, fenetres: false }); g.rect(8, 27, 2, 3, 'g').motif(4, 25, ['.Y', 'YY', 'Y.']); poteau(g, 13, 17, 14); return g; }
    const l = [0, 0, 11, 16, 16, 16][n], haut = [0, 0, 20, 19, 17, 15][n];
    bloc(g, 0, haut, l, 30 - haut, ['V', 'u', 'v']); g.rect(0, haut - 1, l, 1, 'T').rect(0, 30, l, 1, 'n');
    for (let x = 1; x < l - 1; x += 3) g.rect(x, haut + 2, 2, n >= 4 ? 5 : 4, LUEUR).rect(x, haut + 4, 2, 1, 'O');
    g.motif(4, 26, ['..Y', '.YY', 'YYY', '.Y.', 'Y..']);
    if (n === 2) { isolateur(12, 25); poteau(g, 14, 13, 13); return g; }
    if (n >= 3) { g.rect(9, 26, 6, 4, 'q').rect(10, 27, 4, 2, AZUR).point(11, 27, 'v').point(13, 28, 'v'); }
    if (n >= 4) { bloc(g, 3, haut - 6, 10, 5, ['V', 'u', 'v']).rect(3, haut - 7, 10, 1, 'T'); guirlande(g, 4, 11, haut - 4); }
    if (n === 3) { isolateur(2, 12); isolateur(11, 12); g.motif(5, 11, ['.Y.Y..', 'Y.Y.YY']); }
    if (n >= 4) { isolateur(0, haut - 7); isolateur(13, haut - 7); }
    if (n === 5) { g.motif(6, 1, ['...Y', '..YY', '.YY.', 'YYYY', '..YY', '.YY.', '.Y..']); }
    return g;
  },
  cinema(g, n) {
    const bobine = (x, y) => g.motif(x, y, ['.qqq.', 'qvqvq', 'qqOqq', 'qvqvq', '.qqq.']);
    if (n === 1) { // le cinéma en plein air
      g.rect(1, 15, 14, 9, 'q').rect(2, 16, 12, 7, 'v').rect(2, 16, 12, 1, 'F').motif(5, 18, ['..H...', '.HHH.Y', 'dHHHd.', 'BBBBBB']);
      g.rect(2, 24, 1, 4, 'f').rect(13, 24, 1, 4, 'f'); for (const y of [27, 30]) g.rect(3, y, 10, 1, BR[1]).rect(3, y + 1, 10, 1, BR[0]); return g;
    }
    const haut = [0, 0, 20, 18, 15, 13][n];
    bloc(g, 0, haut, 16, 31 - haut, [BR[0], BR[1], BR[2]]); g.rect(0, haut - 1, 16, 1, 'O');
    g.rect(1, 23, 14, 3, 'u').rect(1, 23, 14, 1, 'O'); for (const x of [3, 5, 6, 8, 9, 11, 12]) g.point(x, 24, 'q'); guirlande(g, 1, 14, 26);
    g.rect(5, 27, 6, 4, 'g').rect(6, 28, 4, 3, LUEUR).rect(8, 27, 1, 4, 'O').rect(1, 28, 3, 2, 'S').rect(12, 28, 3, 2, 'P').point(2, 28, 'Y').point(13, 28, 'v');
    if (n === 2) return bobine(6, 14);
    if (n === 3) { for (let x = 3; x < 14; x += 3) g.rect(x, 20, 1, 2, LUEUR); return bobine(6, 12); }
    for (const x of [2, 12]) g.rect(x, haut + 2, 2, 5, 'O').rect(x, haut + 3, 2, 3, LUEUR);
    bloc(g, 6, haut - (n === 5 ? 9 : 6), 4, n === 5 ? 16 : 13, ['V', 'u', 'v']); for (let y = haut - (n === 5 ? 7 : 4); y < haut + 6; y += 2) g.rect(7, y, 2, 1, NEON);
    if (n === 5) { g.motif(6, 0, ['.YY.', 'YvYY', '.OO.']); g.rect(3, haut - 3, 3, 2, BR[1]).rect(10, haut - 3, 3, 2, BR[2]); guirlande(g, 3, 5, haut - 4); guirlande(g, 10, 12, haut - 4); }
    return g;
  },
  planetarium(g, n) {
    const NUIT = ['#1f3d63', 'E', 'S'], r = [0, 4.5, 5.5, 6.5, 7.5, 8][n], base = [0, 26, 25, 24, 23, 21][n];
    bloc(g, Math.ceil(8 - r), base + 1, Math.floor(r * 2), 30 - base, NACRE); coupole(g, 8, base, r, NUIT);
    [[7, 1], [10, 3], [5, 3], [9, 5], [12, 1], [4, 1], [7, 4], [11, 5], [6, 6]].slice(0, 2 + n).forEach(([x, y], i) => g.point(x, base - y, i % 3 ? 'v' : 'Y'));
    g.rect(Math.ceil(8 - r), base + 1, Math.floor(r * 2), 1, AZUR).rect(7, 28, 2, 3, 'S');
    if (n >= 3) for (const x of [3, 5, 10, 12]) g.rect(x, base + 3, 1, Math.min(3, 28 - base), VERRE[1]);
    if (n >= 4) { g.rect(0, 30, 16, 1, 'n'); solaire(g, 1, 27, 4, 2); solaire(g, 11, 27, 4, 2); }
    if (n >= 3) { const y = base - Math.ceil(r) - 5; g.rect(8, y + 4, 1, 2, 'n').ellipse(8.5, y + 2, 2.6, 2.4, 'O').ellipse(9, y + 1.7, 1.8, 1.7, 'Y'); g.motif(4, y + 1, ['.......RR', 'RR.....R.', '.RRRRRR..']); }
    if (n === 5) { fleurs(g, [[1, 30, 'P'], [4, 30, 'Y'], [11, 30], [14, 30, 'v']]); for (const x of [1, 14]) g.rect(x, 25, 1, 2, LUEUR); }
    return g;
  },
  fusee(g, n) {
    g.ellipse(8, 29, 7.6, 2.6, 'n').ellipse(8, 28.6, 6.8, 2, 'l'); for (const x of [3, 6, 9, 12]) g.point(x, 29, 'O');
    const portique = (y) => { g.rect(1, y, 1, 29 - y, BR[1]).rect(3, y, 1, 29 - y, BR[1]); for (let j = y; j < 28; j += 3) g.rect(1, j, 3, 1, BR[0]).point(2, j + 1, BR[1]); };
    if (n === 1) { bloc(g, 6, 23, 5, 5, NACRE); g.motif(4, 25, ['..', '.M', 'MM']).motif(11, 25, ['..', 'M.', 'MM']); return g.rect(12, 26, 3, 2, 'y').rect(12, 27, 3, 1, 'e'); }
    portique([0, 0, 15, 9, 6, 4][n]);
    const haut = [0, 0, 17, 13, 11, 9][n], x = 6;
    bloc(g, x, haut, 6, 27 - haut, NACRE); g.rect(x, 26, 6, 1, 'q').rect(7, 27, 4, 1, 'o');
    g.motif(4, 22, ['.M', 'MM', 'MM', 'MM', 'M.']).motif(12, 22, ['M.', 'Mx', 'Mx', 'Mx', '.x']);
    if (n >= 3) { [[6, 6], [6, 6], [7, 4], [7, 4], [8, 2], [8, 1]].forEach(([a, l], j) => g.rect(a, haut - 1 - j, l, 1, BR[1]).point(a + l - 1, haut - 1 - j, BR[2])); g.ellipse(9, haut + 3.5, 2, 1.9, 'q').ellipse(9, haut + 3.4, 1.3, 1.2, AZUR).point(9, haut + 2, 'v'); }
    if (n >= 4) { g.rect(x, 20, 6, 1, BR[1]).rect(x, 18, 6, 1, BR[1]).rect(4, haut + 2, 2, 1, BR[0]).rect(4, 21, 2, 1, BR[0]); g.point(2, 5, 'x'); }
    if (n === 5) { guirlande(g, 3, 13, 30); g.motif(8, 21, ['Y.', 'YY', 'O.']); g.rect(14, 20, 1, 9, 'f').motif(14, 17, ['.v', 'vY', 'O.']); }
    return g;
  },
};

// ---------- Niveaux 6, 7 et 8 : la vapeur, l'électricité, les étoiles ----------

export const MODERNES = {
  hameau(g, n) {
    if (n === 6) { cheminee(g, 12, 20, 13); longere(g, 0, 26, 15, { toit: 5, mur: 6, toits: BRIQUE, murs: 'e', fenetres: 0 }); g.rect(2, 22, 5, 5, 'g').ellipse(4.5, 25, 2.4, 2.4, 'V').point(4, 25, 'q'); for (const x of [9, 12]) g.rect(x, 22, 2, 2, LUEUR); pin(g, 0, 10); return g.motif(1, 27, ['.ff.ff.ff.', 'fijfijfijj', 'jijjijjijj']).motif(11, 28, ['yyyyy', 'eeeee', 'yyyyy']); }
    if (n === 7) { longere(g, 1, 27, 14, { toit: 4, mur: 7, toits: ['T', '#6fb0a8'], murs: 'u', fenetres: 0 }); fenetres(g, 7, 22, 7, 3, 2); g.rect(2, 23, 4, 5, 'g'); pin(g, 0, 11); pin(g, 13, 11); g.rect(7, 6, 1, 12, 'O').rect(4, 7, 9, 1, 'O').rect(11, 8, 1, 4, 'V').motif(9, 12, ['fff.f', 'jijji']); return g.motif(1, 29, ['yyyyyy.yyyyy', 'eeeeee.eeeee']); }
    bloc(g, 3, 20, 10, 11, NACRE); for (const y of [22, 25, 28]) g.rect(4, y, 8, 2, VERRE[1]).rect(4, y, 3, 2, VERRE[0]).rect(3, y - 1, 10, 1, y === 22 ? 'H' : 'd'); g.rect(7, 28, 2, 3, 'e');
    pin(g, 4, 12); pin(g, 9, 12); pin(g, 6, 9); pin(g, 0, 23); pin(g, 13, 23); return g.rect(2, 19, 12, 1, 'H').rect(2, 20, 12, 1, 'd');
  },
  champ(g, n) {
    ble(g, 19);
    const degager = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) g.vider(x, y); };
    if (n === 6) { degager(5, 19, 15, 24); cheminee(g, 13, 20, 11); longere(g, 6, 24, 10, { toit: 5, mur: 5, toits: BRIQUE, murs: BR[1], fenetres: 0 }); g.rect(8, 21, 3, 4, 'g').rect(13, 21, 1, 2, LUEUR); return g.motif(2, 25, ['....q..', '.XX.q..', '.MMMMMY', 'qMMMMM.', 'qqq.qq.', 'qnq.qq.']); }
    if (n === 7) { degager(4, 19, 15, 25); for (const x of [5, 9]) { bloc(g, x, 12, 3, 13, NACRE); g.rect(x, 11, 3, 1, 'V').point(x + 1, 10, 'x'); } longere(g, 11, 25, 5, { toit: 3, mur: 5, toits: ['T', '#6fb0a8'], murs: 'u', fenetres: 2 }); poteau(g, 1, 13, 9); return g.motif(3, 27, ['TT....', 'TvTTTY', 'qq.TT.', 'qq.qq.']).motif(11, 28, ['.y.', 'yys', 'eee']); }
    degager(0, 19, 15, 24); coupole(g, 5, 24, 5, VERRE); coupole(g, 12, 24, 3.6, VERRE); bloc(g, 8, 17, 3, 7, NACRE); g.rect(2, 22, 6, 2, 's').rect(3, 21, 4, 1, 'r').rect(10, 23, 4, 1, 'H').rect(0, 24, 16, 1, 'u'); bloc(g, 7, 9, 5, 10, NACRE); for (const y of [10, 13, 16]) g.rect(8, y, 3, 2, 'H').rect(8, y, 3, 1, ['r', 'R', 'Y'][(y - 10) / 3]); solaire(g, 7, 7, 5, 2); return g.motif(11, 27, ['.vv', 'vAv', 'n.n'], { A: AZUR });
  },
  carriere(g, n) {
    g.ellipse(8, 25, 7.6, 6, 'i').ellipse(8, 25, 6.8, 5.2, 'j'); g.pack(6, 1); rail(g, 29);
    const wagon = (x, c = 'q') => g.motif(x, 26, ['llpl', '1111', '1111', 'g..g'], { 1: c === 'q' ? '#57594f' : c });
    if (n === 6) { g.rect(3, 18, 6, 5, BR[1]).rect(3, 18, 1, 5, BR[0]).rect(3, 17, 6, 1, 'n').rect(6, 19, 2, 2, LUEUR).rect(3, 23, 6, 2, 'q'); cheminee(g, 3, 17, 5); for (let k = 0; k < 7; k++) g.point(8 + k, 17 - k, 'f').point(9 + k, 17 - k, 'j'); g.rect(15, 11, 1, 8, 'V').motif(13, 19, ['lll', 'npo']); wagon(1); return wagon(9); }
    if (n === 7) { for (let k = 0; k < 11; k++) g.point(2 + k, 25 - k, 'q').point(2 + k, 26 - k, 'T').point(2 + k, 24 - k, k % 3 ? 'n' : 'l'); bloc(g, 11, 11, 5, 8, ['V', 'u', 'v']).rect(11, 10, 5, 1, 'T').rect(12, 13, 3, 2, LUEUR); g.rect(12, 19, 1, 7, 'q').rect(15, 19, 1, 7, 'q'); poteau(g, 3, 10, 11); wagon(1, '#4f8f8a'); return wagon(11, '#4f8f8a'); }
    g.motif(1, 19, ['..L...', '.LFL..', '.LFL.L', 'LLFLLF', 'LFFLLF']).motif(10, 21, ['.L..', 'LFL.', 'LFLL']); bloc(g, 5, 9, 6, 7, NACRE); g.rect(6, 11, 4, 2, AZUR).point(7, 11, 'v').rect(5, 8, 6, 1, 'V'); g.rect(4, 16, 1, 9, 'n').rect(11, 16, 1, 9, 'n').rect(7, 16, 2, 6, 'q').rect(7, 17, 2, 1, 'O').rect(7, 19, 2, 1, 'O').point(7, 22, 'Y').point(8, 22, LUEUR); wagon(1, '#8f7bd0'); return wagon(11, '#8f7bd0');
  },
  maison(g, n) {
    if (n === 6) { g.rect(2, 7, 2, 6, BR[0]).rect(12, 7, 2, 6, BR[1]); longere(g, 1, 29, 14, { toit: 6, mur: 14, toits: ARDOISE, murs: BR[1], fenetres: 0 }); for (const x of [3, 7, 11]) g.rect(x, 11, 2, 2, 'u').point(x, 12, 'S').point(x + 1, 12, LUEUR); for (const y of [17, 21, 25]) for (const x of [3, 7, 11]) if (y < 25 || x !== 7) g.rect(x, y, 2, 2, y === 21 ? LUEUR : 'S').rect(x, y + 2, 2, 1, 'V'); g.rect(1, 20, 14, 1, 'V').rect(1, 29, 14, 1, BR[0]).rect(7, 26, 2, 4, 'g').rect(6, 25, 4, 1, 'u'); muret(g, 0, 30, 16); return fleurs(g, [[2, 28], [4, 28, 'Y'], [11, 28, 'P'], [13, 28, 'v']]); }
    if (n === 7) { bloc(g, 1, 11, 14, 19, ['V', 'u', 'v']); g.rect(1, 10, 14, 1, 'T'); bloc(g, 5, 5, 6, 5, ['V', 'u', 'v']).rect(5, 4, 6, 1, 'T').rect(7, 6, 2, 2, LUEUR); for (const y of [12, 17, 22]) { g.rect(2, y, 4, 2, y === 17 ? 'S' : LUEUR).rect(10, y, 4, 2, y === 22 ? 'S' : LUEUR).rect(7, y, 2, 2, LUEUR); g.rect(1, y + 3, 14, 1, 'T').rect(2, y + 2, 4, 1, 'n').rect(10, y + 2, 4, 1, 'n'); } g.rect(6, 26, 4, 4, 'g').rect(7, 27, 2, 3, LUEUR).rect(5, 25, 6, 1, 'O'); muret(g, 0, 30, 16); return fleurs(g, [[2, 28], [4, 28, 'Y'], [12, 28, 'P'], [14, 28]]); }
    bloc(g, 3, 6, 9, 25, NACRE); for (let y = 8; y < 28; y += 5) { g.rect(4, y, 7, 3, VERRE[1]).rect(4, y, 3, 3, VERRE[0]).point(9, y, VERRE[2]); const d = (y - 8) % 10 ? 2 : 0; g.rect(1 + d, y + 3, 12, 1, 'v').rect(1 + d, y + 2, 3, 1, 'H').rect(10 + d, y + 2, 3, 1, 'd').point(2 + d, y + 1, 'R').point(11 + d, y + 1, 'Y').point(1 + d, y + 4, 'd'); }
    coupole(g, 7.5, 5, 4, VERRE); g.rect(7, 2, 1, 4, 'u').rect(6, 28, 3, 3, 'S'); arbuste(g, 0, 29); return arbuste(g, 13, 29);
  },
  ferme(g, n) {
    if (n < 8) { for (let x = 0; x < 16; x += 2) g.point(x, 31, 'f'); g.rect(0, 30, 16, 1, 'f'); }
    if (n === 6) { cheminee(g, 0, 21, 12); longere(g, 0, 26, 16, { toit: 6, mur: 7, toits: BRIQUE, murs: BR[1], fenetres: 0 }); pignon(g, 8, 26, { m: 4, toit: 6, mur: 9, toits: BRIQUE, murs: 'k', porte: false, fenetres: false }); g.motif(6, 21, ['uuuuu', 'uguGu', 'ugugu', 'ugugu', 'ugugu', 'ugugu']).rect(8, 16, 1, 2, LUEUR); for (const x of [1, 13]) g.rect(x, 22, 2, 2, LUEUR); mouton(g, 2, 28); mouton(g, 12, 28, -1); return mouton(g, 7, 28); }
    if (n === 7) { for (const [x, h] of [[0, 15], [4, 12]]) { bloc(g, x, 27 - h, 3, h, NACRE); g.rect(x, 26 - h, 3, 1, 'T').rect(x, 21, 3, 1, 'V'); } longere(g, 6, 26, 10, { toit: 5, mur: 7, toits: ['T', '#6fb0a8'], murs: 'u', fenetres: 0 }); g.rect(8, 22, 3, 5, 'g').rect(12, 21, 3, 2, LUEUR); poteau(g, 14, 7, 9); mouton(g, 2, 28); return mouton(g, 11, 28, -1); }
    coupole(g, 8, 25, 7.8, VERRE); g.rect(0, 26, 16, 1, 'u').ellipse(8, 25, 6, 1.6, 'H'); mouton(g, 4, 23); mouton(g, 10, 24, -1); g.rect(7, 19, 2, 3, 'f').ellipse(8, 18.6, 2.4, 2, 'd').ellipse(8.6, 18, 1.6, 1.3, 'H'); for (const x of [3, 8, 13]) g.rect(x, x === 8 ? 17 : 21, 1, 1, 'u'); solaire(g, 0, 28, 6, 3); solaire(g, 10, 28, 6, 3); return g.motif(7, 28, ['vv', 'AA', 'nn'], { A: AZUR });
  },
  village(g, n) {
    if (n === 6) { cheminee(g, 0, 16, 9); cheminee(g, 14, 16, 9); longere(g, 0, 21, 16, { toit: 4, mur: 6, toits: ARDOISE, murs: BR[1], fenetres: 5 }); tour(g, 6, 22, 5, 13, { toits: ARDOISE, pierre: [BR[0], BR[1], BR[2]] }); g.motif(7, 11, ['uvu', 'vqv', 'uvu']); pignon(g, 2, 29, { m: 2, toit: 4, mur: 6, murs: BR[1], toits: ARDOISE }); pignon(g, 13, 29, { m: 2, toit: 4, mur: 6, murs: BR[1], toits: ARDOISE }); g.rect(6, 23, 4, 9, 'l').rect(5, 30, 6, 2, 'l'); for (const x of [5, 10]) g.rect(x, 24, 1, 5, 'q').point(x, 23, 'Y'); return g.ellipse(8, 28, 2, 1.4, 'n').ellipse(8, 27.6, 1.3, 0.8, 'B'); }
    if (n === 7) { const imm = (x, y, l, h, c) => { bloc(g, x, y, l, h, c); g.rect(x, y - 1, l, 1, 'T'); fenetres(g, x + 1, y + 1, l - 1, h - 3, 2); }; imm(0, 13, 5, 12, ['V', 'u', 'v']); imm(11, 11, 5, 14, ['V', 'y', '#e9b04a']); imm(5, 6, 6, 18, ['V', 'u', 'v']); g.rect(7, 2, 2, 3, 'u').point(8, 1, 'x'); g.rect(6, 25, 4, 7, 'n'); for (const y of [26, 29]) g.rect(8, y, 1, 2, 'u'); imm(0, 25, 5, 6, [BR[0], BR[1], BR[2]]); imm(11, 25, 5, 6, ['V', 'u', 'v']); return g.motif(6, 27, ['xxx', 'xFx', 'q.q']); }
    for (const [x, y, l, h] of [[1, 12, 4, 13], [11, 9, 4, 16], [5, 3, 6, 22]]) { bloc(g, x, y, l, h, NACRE); for (let j = y + 2; j < y + h - 1; j += 3) g.rect(x + 1, j, l - 2, 1, VERRE[1]).point(x + l - 1, j + 1, 'H').point(x, j + 1, 'd'); g.rect(x, y - 1, l, 1, 'H').rect(x, y, l, 1, 'd'); }
    g.rect(1, 18, 14, 2, 'v').rect(1, 18, 14, 1, VERRE[1]); coupole(g, 3.5, 30, 3.4, VERRE); coupole(g, 12.5, 30, 3.4, VERRE); g.rect(6, 25, 4, 6, 'V').rect(7, 25, 2, 6, 'v'); arbuste(g, 2, 29); return arbuste(g, 11, 29);
  },
  port(g, n) {
    g.pack(10, 7);
    if (n === 6) { cheminee(g, 12, 15, 9); longere(g, 3, 18, 11, { toit: 4, mur: 5, toits: ARDOISE, murs: BR[1], fenetres: 0 }); for (const x of [5, 8, 11]) g.rect(x, 15, 1, 2, LUEUR); g.rect(4, 6, 1, 8, 'q'); for (let k = 0; k < 5; k++) g.point(4 - k, 6 + k, 'q'); g.rect(0, 10, 1, 5, 'V'); return g.motif(4, 21, ['...q..', 'uu.x..', 'uSuuu.', 'MMMMMM', '.XXXX.']); }
    if (n === 7) { bloc(g, 2, 12, 12, 7, ['V', 'u', 'v']); g.rect(2, 11, 12, 1, 'T'); fenetres(g, 4, 13, 9, 3, 2); bloc(g, 6, 3, 4, 8, ['V', 'u', 'v']); g.rect(6, 5, 4, 2, 'Y').rect(6, 2, 4, 1, 'T').point(8, 1, 'x'); g.rect(13, 5, 1, 7, 'O').rect(11, 5, 5, 1, 'O').rect(15, 6, 1, 4, 'V'); guirlande(g, 2, 13, 19); return g.motif(4, 22, ['.uuuu.', '.SuSu.', 'TTTTTT', '.TTTT.']); }
    bloc(g, 1, 13, 14, 6, NACRE); verriere(g, 2, 14, 12, 3); coupole(g, 8, 12, 5.6, NACRE); g.rect(4, 11, 9, 1, AZUR).rect(8, 4, 1, 3, 'n').point(8, 3, 'x'); g.rect(1, 12, 3, 1, 'H').rect(13, 12, 2, 1, 'H'); solaire(g, 0, 19, 5, 2); solaire(g, 11, 19, 5, 2); return g.motif(3, 22, ['..AAv..', '.vvvvvv', 'vvvvvvv', '.n...n.'], { A: AZUR });
  },
  moulin(g, n) { // les ailes (ou l'hélice) sont à part ; le moyeu reste à la même hauteur (voir peintre.js, moyeu)
    if (n === 8) { bloc(g, 7, 13, 3, 17, NACRE); g.rect(6, 27, 5, 3, 'v').rect(6, 27, 1, 3, 'V').rect(7, 12, 4, 2, 'v'); solaire(g, 0, 27, 5, 3); solaire(g, 11, 27, 5, 3); g.rect(0, 30, 16, 1, 'd'); return fleurs(g, [[5, 30, 'Y'], [12, 30, 'P']]); }
    const [a, b, c] = n === 6 ? [BR[0], BR[1], BR[2]] : ['V', 'u', 'v'];
    if (n === 6) { cheminee(g, 13, 25, 12); longere(g, 0, 30, 16, { toit: 4, mur: 5, toits: ARDOISE, murs: BR[1], fenetres: 5 }); } else { longere(g, 0, 30, 16, { toit: 3, mur: 6, toits: ['T', '#6fb0a8'], murs: 'u', fenetres: 0 }); fenetres(g, 1, 26, 15, 3, 3); }
    for (let j = 0; j < 17; j++) { const demi = 2 + Math.round((j / 17) * 1.8); for (let i = -demi; i <= demi; i++) g.point(8 + i, 14 + j, i === -demi ? a : i > demi - 2 ? c : b); }
    g.rect(6, 13, 5, 1, n === 6 ? 'q' : 'T').rect(6, 12, 5, 1, n === 6 ? 'n' : '#6fb0a8').rect(7, 11, 3, 1, n === 6 ? 'n' : '#6fb0a8').point(8, 10, 'O');
    for (const y of [17, 21, 25]) g.point(8, y, LUEUR); return g.rect(7, 28, 3, 3, 'g');
  },
};
