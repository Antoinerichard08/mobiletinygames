// Le potager et le musée, niveau après niveau (cases de 16 × 32, le bas sur la case de l'île). Voir src/ile/nature.js.
import { BRIQUE, pignon, tour } from './outils.mjs';

const terre = (g, x, y, l) => g.rect(x, y, l, 2, 'i').rect(x, y, l, 1, 'j');
const colonnes = (g, xs, y, h) => { for (const x of xs) g.rect(x, y, 1, h, 'v').point(x, y + h - 1, 'V'); };

export const BATIMENTS_NATURE = {
  potager(g, n) {
    if (n >= 4) { // la cabane à outils, puis la petite serre
      pignon(g, n === 5 ? 3 : 4, 23, { m: 3, toit: 6, mur: 5, toits: BRIQUE, murs: 'y', fenetres: false });
      if (n === 5) { g.rect(8, 17, 7, 7, '#a9d8e0').rect(9, 16, 5, 1, '#c6eaee').rect(10, 15, 3, 1, 'v'); for (const x of [8, 11, 14]) g.rect(x, 16, 1, 8, 'v'); g.rect(8, 19, 7, 1, 'v').rect(9, 22, 5, 2, 'H').point(9, 21, 'x').point(12, 21, 'Y').point(13, 22, 'R'); }
      else g.motif(9, 15, ['..O..', '.rrr.', '..a..', 'jSSSj', '..S..', '..S..', '..e..', '..f..', '..f..']);
    }
    if (n >= 2) { g.rect(0, 20, 16, 1, 'y').rect(0, 23, 16, 1, 'e'); for (let x = 0; x < 16; x += 3) g.rect(x, 19, 1, 6, 'y'); }
    g.rect(1, 24, 14, 7, 'z');
    for (const [k, y] of [23, 26, 29].entries()) terre(g, 1, y + 1, 14).rect(1, y + 1, 14, 1, k % 2 ? 'i' : 'j');
    for (let x = 2; x < 14; x += 3) {
      g.motif(x, 23, ['H.', 'Hd']);
      g.motif(x, 26, n >= 2 ? ['HdH', 'dHd'] : ['.H.', 'Hd.']);
      g.motif(x, 29, n >= 3 ? ['HdH', 'HHd'] : ['H..', 'dH.']);
      if (n >= 2) g.point(x + 1, 25, ['x', 'Y', 'x', 'Y'][(x - 2) / 3]);
      if (n >= 3) g.point(x + 1, 28, 'O').point(x + 2, 28, 'O').point(x, 28, 'R');
    }
    if (n === 1) for (const [x, y] of [[0, 22], [15, 22], [0, 30], [15, 30]]) g.rect(x, y, 1, 2, 'y');
    if (n === 3) g.motif(5, 14, ['..OO..', '.rrrr.', '..aa..', 'jSSSSj', 'j.SS.j', '..SS..', '..ee..', '..ff..', '..ff..']);
    if (n >= 3) { g.rect(0, 25, 1, 7, 'y').rect(15, 25, 1, 7, 'y').rect(0, 31, 16, 1, 'e'); }
  },
  musee(g, n) {
    // les marches et la grande salle à colonnes ; puis les ailes, l'étage, la coupole et les bannières
    const larges = n >= 3, x0 = larges ? 0 : 2, l = larges ? 16 : 12, haut = n >= 4 ? 17 : 21;
    g.rect(x0, 30, l, 2, 'l').rect(x0, 31, l, 1, 'n');
    g.rect(x0 + 1, haut + 1, l - 2, 30 - haut - 1, 'V').rect(x0 + 1, haut + 1, 2, 30 - haut - 1, '#bdb39f');
    g.rect(x0, haut, l, 1, 'u').rect(x0, haut - 1, l, 1, 'S').rect(x0 + 1, haut - 2, l - 2, 1, '#5b83ad');
    if (n >= 4) { g.rect(1, 23, 14, 1, 'u'); for (const x of [2, 13]) g.rect(x, 19, 1, 3, 'E'); }
    for (const x of larges ? [2, 13] : []) g.rect(x, 26, 1, 3, 'E');
    // le fronton
    const base = n >= 4 ? 18 : 22, f = 8;
    for (let j = 0; j < 4; j++) g.rect(f - 1 - j, base - 4 + j, 2 + 2 * j, 1, j === 0 ? 'S' : 'u').point(f - 1 - j, base - 4 + j, 'E').point(f + j, base - 4 + j, '#5b83ad');
    g.rect(3, base, 10, 1, 'v').rect(7, base - 2, 2, 1, 'O');
    g.rect(4, base + 1, 8, 30 - base - 1, '#a89f8c');
    colonnes(g, [4, 6, 9, 11], base + 1, 30 - base - 1);
    g.rect(7, 26, 2, 4, 'X').point(8, 28, 'Y');
    if (n >= 2) { g.motif(0, 28, ['.H.', 'dHd', 'aka']).motif(13, 28, ['.H.', 'dHd', 'aka']); g.rect(7, 24, 2, 1, 'O'); }
    if (n >= 4) for (const [x, c] of [[5, 'x'], [10, 'S']]) g.rect(x, 20, 1, 5, c).point(x, 25, 'Y');
    if (n === 5) {
      g.rect(5, 11, 6, 3, 'u').rect(5, 11, 1, 3, '#bdb39f'); for (const x of [6, 8, 10]) g.rect(x, 12, 1, 2, 'E');
      for (const [y, x, w] of [[7, 6, 4], [8, 5, 6], [9, 4, 8], [10, 4, 8]]) g.rect(x, y, w, 1, '#5b83ad').rect(x, y, Math.ceil(w / 3), 1, 'S').point(x + w - 2, y, '#8fb4d0');
      g.rect(7, 5, 2, 2, 'O').point(8, 5, 'Y').motif(8, 1, ['fxx', 'fxx', 'f..', 'f..']);
      for (const x of [0, 13]) tour(g, x, 30, 3, 14, { pierre: ['#bdb39f', 'V', 'u'], toits: ['E', 'S'] });
    }
  },
};
