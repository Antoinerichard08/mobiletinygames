// Les maisons des deux derniers jeux : la pagode du Mahjong et la maison des souvenirs (Memory), où tout va par deux.
// À la suite des autres rangées de batiments.png (voir batiments.mjs).
import { PAL, pignon, longere } from './outils.mjs';

const JADE = ['#2f6660', '#57a097'], PRUNE = ['#5d4f86', '#8d7bb8'];

/** Un étage de pagode : un toit aux coins relevés, puis un mur rouge entre ses piliers. Rend la ligne du sol de l'étage. */
function etage(g, cx, y, demi, mur, { porte = false, faite = true } = {}) {
  if (faite) g.rect(cx - demi + 3, y, 2 * demi - 5, 1, JADE[1]);
  g.rect(cx - demi + 2, y + 1, 2 * demi - 3, 1, JADE[1]).rect(cx - demi, y + 2, 2 * demi + 1, 1, JADE[0]);
  g.point(cx - demi, y + 1, JADE[0]).point(cx + demi, y + 1, JADE[1]);
  g.rect(cx - demi + 1, y + 2, 1, 1, 'O').rect(cx + demi - 1, y + 2, 1, 1, 'O');
  const x0 = cx - demi + 2, l = 2 * demi - 3;
  g.rect(x0, y + 3, l, mur, 'M');
  for (let x = x0; x < x0 + l; x += 2) g.rect(x, y + 3, 1, mur, 'X');
  for (let x = x0 + 1; x < x0 + l; x += 2) g.point(x, y + 3, 'y');
  if (porte) g.rect(cx - 1, y + 3 + mur - 3, 3, 3, 'g').point(cx, y + 3 + mur - 3, 'y');
  return y + 3 + mur;
}
/** Une tuile de mahjong, ivoire à dos de jade. */
const tuile = (g, x, y, c) => g.motif(x, y, ['vvv', 'v1v', 'uvu', '000'], { 1: PAL[c], 0: JADE[1] });
const lanterne = (g, x, y) => g.point(x, y, 'z').point(x, y + 1, 'x').point(x, y + 2, 'x').point(x, y + 3, 'Y');
/** Une carte à image. */
const carte = (g, x, y, c) => g.motif(x, y, ['vvv', 'v1v', 'v1v', 'VVV'], { 1: PAL[c] });
const COEUR = ['R.R', 'RRR', '.R.'];

export const BATIMENTS_JEUX = {
  pagode(g, n) { // Mahjong
    if (n === 1) { etage(g, 8, 20, 6, 6, { porte: true }); return tuile(g, 1, 27, 'x'); }
    if (n === 2) { g.rect(1, 29, 15, 1, 'l').rect(1, 30, 15, 1, 'n'); etage(g, 8, 19, 7, 7, { porte: true }); lanterne(g, 2, 23); lanterne(g, 14, 23); tuile(g, 1, 27, 'x'); return tuile(g, 12, 27, 'G'); }
    g.rect(0, 29, 16, 1, 'l').rect(0, 30, 16, 1, 'n').rect(6, 30, 5, 1, 'l');
    if (n === 5) { etage(g, 8, 4, 4, 2); g.motif(7, 0, ['.Y.', '.O.', '.Y.', 'YOY']); }
    if (n >= 4) etage(g, 8, n === 5 ? 8 : 9, 5, 3, { faite: n === 4 });
    if (n === 4) g.point(8, 8, 'Y').point(8, 7, 'O');
    etage(g, 8, n >= 4 ? 13 : 14, 6, n >= 4 ? 4 : 3, { faite: n === 3 });
    if (n === 3) g.point(8, 13, 'Y');
    etage(g, 8, 19, 7, 7, { porte: true, faite: false });
    lanterne(g, 2, 23); lanterne(g, 14, 23);
    tuile(g, 1, 27, 'x'); tuile(g, 12, 27, 'G');
    if (n >= 4) { tuile(g, 4, 28, 'S'); }
    if (n === 5) { tuile(g, 10, 28, 'O'); g.point(0, 28, 'R').point(15, 26, 'R'); }
    return g;
  },
  souvenirs(g, n) { // Memory : deux pignons jumeaux, et des cartes par paires
    if (n === 1) { pignon(g, 8, 29, { m: 4, toit: 6, mur: 6, toits: PRUNE, murs: 'u', porte: false }); g.rect(8, 27, 1, 3, 'g'); g.motif(7, 22, COEUR); carte(g, 1, 27, 'x'); return carte(g, 13, 27, 'x'); }
    const jumeaux = (base, m, toit, mur) => { for (const cx of [m + 1, 14 - m]) pignon(g, cx, base, { m, toit, mur, toits: PRUNE, murs: 'u', porte: false, fenetres: false }); };
    longere(g, 1, 29, 14, { toit: 4, mur: 7, toits: PRUNE, murs: 'V', fenetres: 0 });
    if (n >= 4) { longere(g, 3, 19, 10, { toit: 4, mur: 4, toits: PRUNE, murs: 'V', fenetres: 4 }); }
    if (n === 5) { pignon(g, 8, 15, { m: 3, toit: 6, mur: 3, toits: PRUNE, murs: 'u', porte: false, fenetres: false }); g.motif(7, 11, COEUR); g.rect(8, 4, 1, 3, 'f').point(9, 4, 'R').point(10, 4, 'R').point(9, 5, 'R'); }
    if (n >= 3) { jumeaux(29, 2, 5, n >= 4 ? 10 : 8); for (const x of [3, 12]) { g.point(x, n >= 4 ? 20 : 22, 'S').point(x, n >= 4 ? 22 : 24, 'S'); } }
    else for (const x of [3, 12]) g.point(x, 24, 'S').point(x, 25, 'S');
    g.rect(7, 26, 2, 4, 'g').point(7, 25, 'z').point(8, 25, 'z');
    g.point(6, 25, 'Y').point(9, 25, 'Y');
    carte(g, 1, 27, 'x'); carte(g, 12, 27, 'x');
    if (n >= 3) { carte(g, 4, 28, 'Y'); carte(g, 9, 28, 'Y'); }
    if (n >= 4) for (const x of [0, 15]) g.point(x, 29, 'R').point(x, 30, 'd');
    return g;
  },
};
