// Les décors de la route des jours (route.png, cases de 32 × 32) : les étapes, et de quoi peupler chaque paysage,
// de la plage aux étoiles. Même main que le reste de l'île : pas de contour noir, l'ombre à gauche, le soleil à droite.
// L'emplacement de chaque dessin est repris dans src/progression/paysage.js (table DESSINS).
import { Planche } from './outils.mjs';
import { BASE, boule, tronc, arbre, sapin, rocher, maison, VERTS, VERTS2, SAPIN, ROUX, OR, ROUGE, PIERRE, GRES, GLACE } from './formes.mjs';
import { LIGNES_SUITE } from './route-suite.mjs';

/** Une pastille d'étape : un disque épais, bombé, avec un liseré. */
function pastille(g, [bord, fond, clair, ombre], r = 13, couronne = false) {
  const cx = 16, cy = 15;
  g.ellipse(cx, cy + 3, r, r - 0.5, ombre);
  g.ellipse(cx, cy, r, r - 0.5, bord);
  g.ellipse(cx, cy, r - 2, r - 2.5, fond);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const d = Math.hypot((x + 0.5 - cx) / (r - 2), (y + 0.5 - cy) / (r - 2.5));
    if (d <= 1 && d > 0.8 && y < cy - 3 && x > cx - 7) g.point(x, y, clair);
  }
  if (couronne) for (const [x, y] of [[16, 1], [8, 4], [23, 4], [3, 11], [28, 11], [3, 20], [28, 20]]) g.rect(x - 1, y - 1, 3, 3, '#e0a020').rect(x, y - 1, 2, 2, '#fff0a0');
}

const LIGNES = [
  // ---------- 0 : les étapes, et de quoi voyager dans le ciel ----------
  [
    (g) => pastille(g, ['#fff4cf', '#3f9a4a', '#7fce72', '#2b6b38']),
    (g) => pastille(g, ['#ffffff', '#ffc93c', '#fff0a0', '#c07d12']),
    (g) => pastille(g, ['#dfe3ea', '#a3adbd', '#c6cedb', '#77819a']),
    (g) => pastille(g, ['#ffd84a', '#2f8a57', '#7fce72', '#1f5f3c'], 13, true),
    (g) => pastille(g, ['#ffffff', '#ffb52e', '#fff0a0', '#b8701a'], 13, true),
    (g) => pastille(g, ['#ecd9a0', '#9aa4b8', '#c6cedb', '#6f7892'], 13, true),
    (g) => { // montgolfière
      g.ellipse(16, 11, 10.5, 10.5, '#b83a2c');
      for (let y = 0; y < 23; y++) for (let x = 0; x < 32; x++) { const [, , , a] = g.lire(x, y); if (a) { const u = (x + 0.5 - 16) / Math.sqrt(Math.max(1, 110 - (y + 0.5 - 11) ** 2)); const b = Math.floor((u + 1) * 3.5); g.point(x, y, b % 2 ? (u > 0.1 ? '#fff6dc' : '#e6d6b4') : (u > 0.3 ? '#f07a4a' : u < -0.5 ? '#a8322a' : '#d9502f')); } }
      g.motif(11, 21, ['OOOOOOOOOO', '.O.O..O.O.', '..O....O..', '..eyyyye..', '..eytyte..', '..zttttz..', '...zzzz...'], {});
    },
    (g) => { // fusée
      g.rect(14, 3, 4, 2, '#d9502f').rect(13, 5, 6, 3, '#d9502f').rect(16, 3, 2, 5, '#f07a4a').rect(15, 1, 2, 2, '#f07a4a');
      g.rect(12, 8, 8, 14, '#e9eef6').rect(12, 8, 2, 14, '#b6c2d6').rect(18, 8, 2, 14, '#ffffff');
      g.ellipse(16, 12.5, 2.6, 2.6, '#3f6f9f').ellipse(16.4, 12, 1.6, 1.6, '#8fe0ff');
      g.rect(12, 18, 8, 2, '#ffc93c').rect(9, 17, 3, 6, '#b83a2c').rect(20, 17, 3, 6, '#f07a4a').rect(8, 20, 1, 4, '#b83a2c').rect(23, 20, 1, 4, '#f07a4a');
      g.rect(13, 22, 6, 2, '#7d8794').rect(13, 24, 6, 2, '#ffd84a').rect(14, 26, 4, 2, '#ffa733').rect(15, 28, 2, 2, '#f0603a');
    },
  ],
  // ---------- 1 : la plage ----------
  [
    (g) => { // palmier
      for (let j = 0; j < 20; j++) { const x = 13 + Math.round(Math.sin(j / 9) * 4); g.rect(x, BASE - j, 3, 1, j % 3 ? '#b58450' : '#8f6238').point(x + 2, BASE - j, '#d3a468'); }
      for (const [dx, dy, s] of [[-1, 0, 1], [1, 0, 1], [-1, 1, 1.3], [1, 1, 1.3], [-1, -0.8, 0.9], [1, -0.8, 0.9]]) for (let k = 0; k < 11; k++) { const x = 17 + dx * k, y = 10 + dy * k * 0.35 + (k * k) / (18 / s) - 3; g.rect(x, y, 2, 3, dx < 0 ? '#2f7a3c' : '#4c9c42').point(x, y, dx < 0 ? '#4c9c42' : '#8fc94f'); }
      g.ellipse(16, 11, 1.8, 1.8, '#8f5a2e').ellipse(19.5, 12, 1.8, 1.8, '#a56a38');
    },
    (g) => { // parasol et serviette
      g.rect(5, 25, 20, 5, '#f2f2ee'); for (let i = 0; i < 20; i += 4) g.rect(5 + i, 25, 2, 5, '#4aa3c7');
      g.rect(16, 8, 1, 20, '#c9b89a');
      for (let j = 0; j < 9; j++) { const d = Math.round(12 * Math.sqrt(1 - (1 - j / 9) ** 2)); for (let i = -d; i <= d; i++) g.point(16 + i, 5 + j, Math.floor((i / (d + 0.01) + 1) * 3.5) % 2 ? (i < 0 ? '#e8dcc4' : '#fff8e8') : (i < 0 ? '#c9402f' : '#f0643c')); }
      g.rect(16, 3, 1, 2, '#ffd84a');
    },
    (g) => { // château de sable
      const S = ['#c9974e', '#e3b86a', '#f6d893'];
      const tour = (x, y, l) => { g.rect(x, y, l, BASE - y, S[1]).rect(x, y, 2, BASE - y, S[0]).rect(x + l - 2, y, 2, BASE - y, S[2]); for (let i = 0; i < l; i += 2) g.point(x + i, y - 1, i < l / 2 ? S[0] : S[2]); };
      g.ellipse(16, 30, 14, 3, S[0]).ellipse(16, 29.4, 13, 2.4, S[1]); g.rect(7, 21, 18, 9, S[1]).rect(7, 21, 18, 1, S[2]); tour(5, 17, 6); tour(21, 17, 6); tour(13, 12, 7); g.rect(15, 25, 3, 5, '#8f6238');
      g.rect(16, 6, 1, 6, '#8f6238').rect(17, 6, 4, 3, '#f0643c');
    },
    (g) => { g.motif(4, 22, ['...AA.....', '...AB.....', 'AAABBBBB..', '.AABBBB...', '..ABBB....', '.AB..BB...', '.A....B...'], { A: '#e0743a', B: '#ffa75a' }); g.motif(18, 23, ['..aab...', '.aabbbb.', 'aabcbbcb', 'abcabcab', '.abababb', '..aabb..'], { a: '#c77f96', b: '#f2b6c4', c: '#fde4ea' }); }, // étoile de mer et coquillage
    (g) => { g.motif(6, 20, ['A..........A', 'AA........BB', '.A.w....w.B.', '..AAABBBBB..', '.AAABBBBBBB.', 'AAAABBBBBBBB', '.AAABBBBBBB.', 'A.A.A..B.B.B', 'A.A......B.B'], { A: '#c13f2c', B: '#ec6a45', w: '#ffffff' }); }, // crabe
    (g) => { // barque tirée au sec
      for (let j = 0; j < 8; j++) { const d = 14 - Math.round((j * j) / 7); for (let i = -d; i <= d; i++) g.point(16 + i, 22 + j, j < 2 ? '#f2ead6' : j === 4 ? '#2f7f9e' : i < 0 ? '#2f6f95' : '#4f9fc4'); }
      g.rect(5, 20, 22, 2, '#8c6d49').rect(8, 20, 3, 2, '#d3a468').rect(20, 20, 3, 2, '#d3a468'); for (let k = 0; k < 12; k++) g.point(22 + k * 0.6, 20 - k, '#b58450');
    },
    (g) => { boule(g, 16, 24, 6.5, 6.5, ['#3f86b8', '#f4f4ee', '#ffffff']); for (let y = 17; y < 31; y++) for (let x = 9; x < 23; x++) { const [, , , a] = g.lire(x, y); if (a && x > 14 && x < 18) g.point(x, y, '#f0643c'); if (a && x > 19) g.point(x, y, '#ffc93c'); if (a && x < 12) g.point(x, y, '#3f86b8'); } }, // ballon
    (g) => { // phare
      for (let j = 0; j < 20; j++) { const d = 3 + Math.round(j / 7); for (let i = -d; i <= d; i++) g.point(16 + i, 10 + j, Math.floor(j / 4) % 2 ? (i < 0 ? '#b83a2c' : '#e2583a') : (i < 0 ? '#d6d0c2' : '#fffaf0')); }
      g.rect(12, 9, 9, 1, '#5d6670').rect(14, 4, 5, 5, '#ffe58a').rect(14, 4, 1, 5, '#e0a020').rect(13, 3, 7, 1, '#b83a2c').rect(14, 2, 5, 1, '#e2583a').rect(16, 0, 1, 2, '#b83a2c').rect(15, 26, 3, 4, '#664a34'); rocher(g, 9, BASE, 5, 5, PIERRE); rocher(g, 23, BASE, 5, 4, PIERRE);
    },
  ],
  // ---------- 2 : la prairie et les lavandes ----------
  [
    (g) => arbre(g, 16, BASE, 10, VERTS),
    (g) => arbre(g, 16, BASE, 10, VERTS2, ['#e2412f', '#f2705a']),
    (g) => maison(g, 4, BASE, 24, { h: 10, ht: 11 }),
    (g) => { // mas provençal, ocre et volets bleus
      maison(g, 3, BASE, 25, { h: 13, ht: 5, toit: ['#a9583a', '#d58455'], mur: ['#d9b27a', '#f2d7a2'], fenetre: '#6f86c9' }); g.rect(8, 28, 4, 3, '#7a5bb0').rect(8, 27, 4, 1, '#a987de').rect(20, 28, 5, 3, '#7a5bb0').rect(20, 27, 5, 1, '#a987de');
    },
    (g) => { for (let j = 0; j < 27; j++) { const d = Math.round(4.6 * Math.sin(Math.PI * Math.min(1, (j + 3) / 31))); for (let i = -d; i <= d; i++) g.point(16 + i, 2 + j, i < -d * 0.2 ? '#2a5a3c' : i > d * 0.5 ? '#5f9a52' : '#3b7747'); } tronc(g, 15, 28, 3, 4); }, // cyprès
    (g) => { for (const [x, y, r] of [[8, 26, 5.5], [23, 26, 5.5], [15.5, 23, 6.5]]) { g.ellipse(x, y + 2, r, r * 0.7, '#5f8a4a'); g.ellipse(x, y - 1, r, r * 0.85, '#6b4a9e').ellipse(x + 0.6, y - 1.8, r * 0.8, r * 0.62, '#8f6bcb').ellipse(x + 1.6, y - 3, r * 0.42, r * 0.34, '#c3a4f0'); for (let i = -4; i <= 4; i += 2) g.point(x + i, y - 5 - (i & 2 ? 1 : 0), '#c3a4f0'); } }, // touffes de lavande
    (g) => { // brouette pleine de lavande
      g.ellipse(17, 18, 8.5, 5, '#6b4a9e').ellipse(18, 17, 7, 3.6, '#9d78d8').ellipse(20, 15.6, 3.6, 1.8, '#c9adf3'); g.motif(5, 19, ['yyyyyyyyyyyyyyyyyyyyyy', '..ettttttttttttttttyy.', '...etttttttttttttty...', '....zzzzzzzzzzzzz.....', '....f...........gqqg..', '....f..........gqllqg.', '....f..........gqllqg.', '................gqqg..']); 
    },
    (g) => { // moutons et barrière
      const m = (x, y) => { g.ellipse(x, y, 5.6, 4.2, '#cfc8b8').ellipse(x + 0.6, y - 0.6, 4.8, 3.4, '#f4f1e8').ellipse(x + 1.6, y - 1.8, 2.4, 1.4, '#ffffff').ellipse(x + 6, y - 0.5, 2.2, 2.4, '#5d5450').point(x + 6, y - 1, '#ffffff'); g.rect(x - 3, y + 4, 1, 2, '#5d5450').rect(x + 2, y + 4, 1, 2, '#5d5450'); }; m(9, 15); m(17, 25);
    },
  ],
  // ---------- 3 : la forêt ----------
  [
    (g) => sapin(g, 16, BASE, 29, SAPIN),
    (g) => { sapin(g, 9, BASE - 3, 20, SAPIN); sapin(g, 22, BASE, 23, ['#27604a', '#3a7f50', '#64a862']); },
    (g) => arbre(g, 16, BASE, 10, ['#2b6242', '#3d8450', '#6cb05c']),
    (g) => { // cabane en rondins
      maison(g, 4, BASE, 24, { h: 10, ht: 10, toit: ['#35582f', '#5d8a45'], mur: ['#7a5438', '#a9774a'], porte: '#533d21' }); for (let j = 0; j < 10; j += 3) for (let i = 0; i < 24; i++) { const [r] = g.lire(4 + i, 22 + j); if (r === 0xa9) g.point(4 + i, 22 + j, '#8c5f3c'); }
    },
    (g) => { const ch = (x, y, r, h) => { g.rect(x - 1, y - h, 4, h + 1, '#f2e6cf').rect(x - 1, y - h, 1, h + 1, '#cdbb9b'); for (let j = 0; j < r; j++) { const d = Math.round(r * Math.sqrt(1 - (1 - (j + 1) / r) ** 2)); for (let i = -d; i <= d; i++) g.point(x + i + 0.5, y - h - r + j + 2, i < -d * 0.3 ? '#a8322a' : i > d * 0.4 ? '#f0643c' : '#d9402f'); } g.rect(x - r * 0.4, y - h - 1, 2, 2, '#fff4e4').rect(x + 1, y - h - r * 0.6 + 1, 2, 2, '#ffffff').rect(x + r * 0.5, y - h, 2, 1, '#fff4e4'); }; ch(12, BASE, 9, 9); ch(24, BASE, 5, 5); }, // champignons géants
    (g) => { rocher(g, 13, BASE, 11, 13, PIERRE, ['#3f7a3a', '#6aa84a']); rocher(g, 25, BASE, 5, 6, PIERRE, ['#3f7a3a', '#6aa84a']); },
    (g) => { // renard assis
      g.motif(8, 12, ['A...B.........', 'AA.BB.........', 'AAABB.........', 'AkABkB........', 'wAABww......BB', '.wknw......BBw', '..AAB.....BBww', '.AAABB....BBBw', '.AwwBBB..ABBB.', '.AwwBBBBAABB..', '.AwwBBBBAAB...', '.AAABBBBAA....', '..A.BBBBA.....', '..A.B.BB......', '.AA.BB.BB.....'], { A: '#b8521f', B: '#e8823a', w: '#fff4e0', k: '#4a2a1c', n: '#4a2a1c' });
    },
    (g) => { // tente et feu de camp
      for (let j = 0; j < 17; j++) for (let i = -j; i <= j; i++) g.point(13 + i * 0.68, 13 + j, i < 0 ? '#c7902c' : '#f2bf4a'); for (let j = 0; j < 11; j++) for (let i = -j; i <= j; i++) g.point(13 + i * 0.3, 19 + j, '#8a5a24'); g.rect(24, 28, 7, 2, '#7a5438').rect(25, 24, 5, 4, '#f0643c').rect(26, 22, 3, 5, '#ffa733').rect(27, 25, 1, 3, '#fff0a0');
    },
  ],
  // ---------- 4 : le lac ----------
  [
    (g) => { g.ellipse(16, 26, 15, 5, '#a97c4a').ellipse(16, 24.6, 14.6, 4.6, '#4f8a35').ellipse(17, 24, 12.6, 3.6, '#6fae45'); arbre(g, 13, 24, 8, VERTS2); g.ellipse(23, 22, 3.4, 2.6, '#2e5e2b').ellipse(23.6, 21.4, 2.6, 1.8, '#5f9a35'); }, // îlot
    (g) => { [[6, 16], [10, 10], [14, 14], [18, 8], [22, 13], [26, 17]].forEach(([x, y], k) => { g.rect(x, y, 1, BASE - y, k % 2 ? '#6fa04a' : '#4c7d3a'); g.rect(x - 1, y, 3, 6, k % 2 ? '#9a6434' : '#7d4e28').point(x, y - 1, '#c9a060'); }); for (const x of [4, 8, 12, 16, 20, 24, 28]) for (let j = 0; j < 11; j++) g.point(x + (x % 8 ? 1 : -1) * (j / 4), BASE - j, x % 8 ? '#5f9a4a' : '#7fb85a'); }, // roseaux
    (g) => { const c = (x, y, s, C) => { for (const [i, j, k] of [[0, 3, 'q'], [1, 3, 'A'], [2, 3, 'B'], [3, 3, 'B'], [4, 3, 'B'], [5, 3, 'B'], [6, 3, 'B'], [1, 4, 'A'], [2, 4, 'A'], [3, 4, 'B'], [4, 4, 'B'], [5, 4, 'B'], [6, 4, 'B'], [2, 5, 'A'], [3, 5, 'A'], [4, 5, 'B'], [5, 5, 'B'], [6, 1, 'h'], [7, 1, 'h'], [6, 0, 'h'], [7, 0, 'h'], [6, 2, 'h'], [8, 1, 'o']]) g.rect(x + i * s, y + j * s, s, s, { A: C[0], B: C[1], q: C[0], h: C[2], o: '#f2a02e' }[k]); }; c(3, 12, 2, ['#c9bfa8', '#fffaf0', '#ffffff']); c(20, 21, 1, ['#d9a32e', '#ffd84a', '#ffe88a']); c(9, 25, 1, ['#d9a32e', '#ffd84a', '#ffe88a']); }, // canards
    (g) => { const n = (x, y, r, f) => { g.ellipse(x, y, r, r * 0.62, '#2f7a4a').ellipse(x + 0.6, y - 0.5, r * 0.86, r * 0.5, '#4fa35a').ellipse(x + r * 0.3, y - r * 0.2, r * 0.4, r * 0.2, '#8fd06a'); if (f) { g.ellipse(x, y - 3, 4, 2.6, '#d9568a').ellipse(x + 0.4, y - 3.8, 3, 2, '#ff9cc0').ellipse(x + 0.4, y - 4, 1.4, 1, '#ffe88a'); } }; n(10, 14, 8, true); n(23, 21, 7, false); n(10, 27, 6, true); }, // nénuphars
    (g) => { for (let j = 0; j < 7; j++) { const d = 13 - Math.round((j * j) / 6); for (let i = -d; i <= d; i++) g.point(15 + i, 23 + j, j < 1 ? '#d3a468' : i < 0 ? '#8a5230' : '#b8713f'); } g.rect(15, 5, 1, 18, '#8c6d49'); for (let j = 0; j < 15; j++) { g.rect(16, 6 + j, Math.round(j * 0.75) + 1, 1, '#fffaf0'); g.rect(14 - Math.round(j * 0.5), 7 + j, Math.round(j * 0.5) + 1, 1, '#d9cfb8'); } g.rect(16, 3, 4, 2, '#f0643c'); }, // voilier
    (g) => { g.motif(9, 5, ['...qqww........', '..q.www........', 'oooowww........', '....ww.........', '....ww.........', '....www........', '.....wwwwww....', '.....Awwwwwww..', '.....AAwwwwwwGG', '......AAwwwwGG.', '.......AAAGG...', '........l.l....', '........l.l....', '........l.l....', '........l.l....', '........l.l....', '........l.l....', '.......ll.ll...'], { q: '#3f5f86', w: '#f4f8fc', A: '#b9c9da', G: '#6f8fb4', o: '#f2a02e', l: '#c98a3a' }); }, // héron
    (g) => { g.rect(2, 22, 28, 7, '#b77b30'); for (let i = 0; i < 28; i += 4) g.rect(2 + i, 22, 1, 7, '#8a5a28'); g.rect(2, 22, 28, 1, '#dba55a').rect(4, 29, 2, 3, '#7a5438').rect(25, 29, 2, 3, '#7a5438'); maison(g, 7, 23, 18, { h: 8, ht: 8, toit: ['#2f6f95', '#4f9fc4'] }); }, // cabane de pêcheur
    (g) => { for (const [x, y] of [[9, 14], [22, 24]]) { g.motif(x - 6, y - 4, ['a.a...b.b', 'aaa...bbb', '.aa.t.bb.', '...ttt...', '.aa.t.bb.', 'aa..t..bb', '....t....', '....t....'], { a: '#7fd6e8', b: '#c4f2fa', t: '#2f8f8a' }); } }, // libellules
  ],
  // ---------- 5 : l'automne ----------
  [
    (g) => arbre(g, 16, BASE, 10, ROUX),
    (g) => arbre(g, 16, BASE, 10, OR),
    (g) => arbre(g, 16, BASE, 10, ROUGE),
    (g) => arbre(g, 16, BASE, 10, ['#6f7a2c', '#a0a13a', '#d3c95a'], ['#d9402f', '#f0643c']),
    (g) => { const c = (x, y, r) => { for (let i = -r; i <= r; i++) { const h = Math.round(r * 0.78 * Math.sqrt(1 - (i / (r + 0.6)) ** 2)); for (let j = -h; j <= h; j++) g.point(x + i, y + j, Math.abs(i) % 4 === 3 ? '#b8561c' : i < -r * 0.3 ? '#d06c22' : i > r * 0.3 ? '#ffa845' : '#ec8a2e'); } g.rect(x - 1, y - r * 0.78 - 3, 2, 3, '#5f7a35'); }; c(11, 23, 9); c(25, 26, 5); }, // citrouilles
    (g) => { g.ellipse(16, 22, 12, 10, '#b5852a').ellipse(17, 21, 10.6, 8.8, '#e0b547').ellipse(19, 18.6, 6, 4.6, '#f7da7d'); for (let k = 0; k < 14; k++) g.rect(6 + ((k * 7) % 20), 15 + ((k * 5) % 14), 3, 1, k % 2 ? '#b5852a' : '#fbe7a0'); g.rect(4, 30, 25, 2, '#b5852a'); }, // meule de foin
    (g) => { // panier de pommes et échelle
      g.motif(3, 18, ['....RrRr......', '..RrRrRrRr....', '.RrRrRrRrRr...', 'eyeyeyeyeyeye.', 'yeyeyeyeyeyey.', 'zyeyeyeyeyeyz.', '.zyeyeyeyeyz..', '.zeyeyeyeyez..', '..zzzzzzzzz...'], { R: '#c8392b', r: '#f0705a' }); for (let j = 0; j < 27; j++) { g.point(21 + j * 0.05, 4 + j, '#8c6d49'); g.point(28 - j * 0.05 + 1, 4 + j, '#b58450'); if (j % 5 === 2) g.rect(22, 4 + j, 6, 1, '#d3a468'); }
    },
    (g) => maison(g, 4, BASE, 24, { h: 11, ht: 12, toit: ['#6a3a4a', '#94566a'], mur: ['#c99a5a', '#ecc98a'] }),
  ],
  // ---------- 6 : le canyon ----------
  [
    (g) => { // mesa
      [[4, 27, 0], [6, 24, 1], [7, 22, 2], [7, 21, 3], [8, 20, 4], [9, 19, 5]].forEach(([x, l, k]) => { const y = BASE - 3 - k * 4; g.rect(x - (k ? 0 : 2), y, l + (k ? 0 : 2), 4, k % 2 ? '#cf7443' : '#dd8650').rect(x - (k ? 0 : 2), y, Math.round(l * 0.35), 4, k % 2 ? '#a34f2e' : '#b45c36').rect(x + l - 4, y, 4, 4, k % 2 ? '#e89258' : '#f4a96c'); }); g.rect(9, 7, 19, 1, '#ffc88e');
    },
    (g) => { // cactus
      const C = ['#2f7a4a', '#46a05a', '#8ccf70']; const t = (x, y, l, h) => g.rect(x, y, l, h, C[1]).rect(x, y, Math.ceil(l / 3), h, C[0]).rect(x + l - 1, y, 1, h, C[2]); t(13, 4, 6, 27); t(5, 12, 4, 9); t(5, 18, 9, 4); t(23, 8, 4, 9); t(18, 14, 9, 4); g.rect(14, 2, 4, 2, '#ff8fb0').rect(5, 11, 3, 1, '#ff8fb0').rect(24, 7, 3, 1, '#ff8fb0');
    },
    (g) => { for (const [x, y, r] of [[11, 24, 7], [23, 27, 4.4]]) { boule(g, x, y, r, r * 0.95, ['#2f7a4a', '#46a05a', '#8ccf70']); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if ((i + j) % 2 === 0) g.point(x + i * r * 0.32, y + j * r * 0.32, '#e8f2c0'); g.ellipse(x, y - r, r * 0.4, 1.4, '#ffc93c').rect(x - 1, y - r - 1.5, 2, 1, '#ff8f4a'); } }, // cactus ronds
    (g) => { for (let y = 4; y < 32; y++) for (let x = 1; x < 31; x++) { const d = Math.hypot((x - 16) / 14.5, (y - 20) / 16), i = Math.hypot((x - 17) / 7.6, (y - 25) / 13); if ((d < 1 || (y > 20 && Math.abs(x - 16) < 14)) && !(i < 1 || (y > 25 && Math.abs(x - 17) < 7))) g.point(x, y, (y + ((x * 3) % 5 > 3 ? 1 : 0)) % 7 < 2 ? (x < 13 ? '#a34f2e' : '#cf7443') : x < 9 ? '#b9613a' : x > 24 ? '#f4a96c' : '#dd8650'); } }, // arche de grès
    (g) => { g.motif(5, 6, ['...A..B.............', '...AB.BB............', '...AABBB............', '..AAkBkB............', '..AABBBBn...........', '..AABBBn............', '...AABB.............', '...AABB.............', '...AABB.............', '...AABBBBBBBBBBB....', '...AABRRYYRRBBBBB...', '...AABRYYYYRBBBBBB..', '...AAARRYYRRBBBBBB..', '....AAABBBBBBBBBB...', '....AAABBBBBBBBB....', '....AA.BB...AA.BB...', '....AA.BB...AA.BB...', '....AA.BB...AA.BB...', '....AA.BB...AA.BB...', '....AA.BB...AA.BB...'], { A: '#c9b08a', B: '#f4e6c8', k: '#5a4030', n: '#8a6a50', R: '#d9402f', Y: '#ffc93c' }); }, // lama
    (g) => { rocher(g, 12, BASE, 10, 14, GRES); rocher(g, 25, BASE, 6, 7, GRES); },
    (g) => { g.ellipse(16, 27, 15, 4.6, '#d9b06a').ellipse(16, 26.6, 13, 3.6, '#3f9ab8').ellipse(17, 26, 11, 2.6, '#6fc4d6'); for (let j = 0; j < 15; j++) g.rect(8 + Math.round(j / 6), 24 - j, 2, 1, j % 3 ? '#b58450' : '#8f6238'); for (const d of [-1, 1]) for (let k = 0; k < 8; k++) { g.rect(10 + d * k, 8 + (k * k) / 10, 2, 2, d < 0 ? '#2f7a3c' : '#5fae48'); g.rect(10 + d * k * 0.8, 6 - k * 0.2 + (k * k) / 14, 2, 2, d < 0 ? '#3f8f42' : '#8fc94f'); } }, // oasis
    (g) => { for (let j = 0; j < 20; j++) for (let i = -j; i <= j; i++) g.point(16 + i * 0.62, 10 + j, Math.floor(j / 4) % 2 ? (i < 0 ? '#c9402f' : '#f0643c') : (i < 0 ? '#d9c49a' : '#fff0cc')); for (let j = 0; j < 11; j++) for (let i = -j; i <= j; i++) g.point(16 + i * 0.28, 19 + j, '#7a4028'); for (let k = 0; k < 6; k++) { g.point(16 + k * 0.6, 10 - k, '#8c6d49'); g.point(16 - k * 0.6, 10 - k, '#8c6d49'); } }, // tipi
  ],
  // ---------- 7 : les neiges ----------
  [
    (g) => sapin(g, 16, BASE, 29, SAPIN, ['#cfe0ee', '#ffffff']),
    (g) => { sapin(g, 9, BASE - 3, 19, SAPIN, ['#cfe0ee', '#ffffff']); sapin(g, 23, BASE, 22, SAPIN, ['#cfe0ee', '#ffffff']); },
    (g) => { for (let j = 0; j < 15; j++) { const d = Math.round(13 * Math.sqrt(1 - (1 - (j + 1) / 15) ** 2)); for (let i = -d; i <= d; i++) g.point(15 + i, 16 + j, j % 5 === 4 || (i + (Math.floor(j / 5) % 2) * 4 + 40) % 8 === 0 ? '#a9c8df' : i < -d * 0.3 ? '#d3e4f1' : '#f6fbff'); } g.ellipse(17, 28, 5, 6, '#a9c8df').ellipse(17.4, 29, 3.8, 5, '#5f86a8').rect(12, 31, 11, 1, '#a9c8df'); }, // igloo
    (g) => maison(g, 4, BASE, 24, { h: 11, ht: 12, toit: ['#7a5438', '#a9774a'], mur: ['#8f6238', '#bb8450'], neige: true }),
    (g) => { boule(g, 16, 25, 7.6, 6.6, ['#bcd3e6', '#eaf3fb', '#ffffff']); boule(g, 16, 15, 5.4, 5, ['#bcd3e6', '#eaf3fb', '#ffffff']); g.rect(10, 9, 12, 1, '#5b4a8a').rect(12, 3, 8, 6, '#6f5ba8').rect(12, 3, 3, 6, '#5b4a8a').rect(12, 7, 8, 1, '#ffc93c'); g.point(14, 14, '#4a3a34').point(18, 14, '#4a3a34').rect(16, 15, 4, 1, '#f28c3a').rect(11, 18, 11, 2, '#e2412f').rect(19, 20, 2, 5, '#c8392b').point(16, 23, '#4a3a34').point(16, 26, '#4a3a34'); for (let k = 0; k < 6; k++) { g.point(8 - k, 22 - k, '#8c6d49'); g.point(24 + k, 22 - k, '#8c6d49'); } }, // bonhomme
    (g) => { rocher(g, 12, BASE, 10, 16, ['#7f8ca3', '#a6b2c6', '#cbd6e4'], ['#dceaf5', '#ffffff']); rocher(g, 25, BASE, 6, 8, ['#7f8ca3', '#a6b2c6', '#cbd6e4'], ['#dceaf5', '#ffffff']); },
    (g) => { for (const [x, h, l] of [[8, 14, 4], [15, 23, 6], [23, 17, 5]]) for (let j = 0; j < h; j++) { const d = Math.min(l / 2, j * 0.5); for (let i = -d; i <= d; i++) g.point(x + i, BASE - h + 1 + j, i < -d * 0.2 ? GLACE[0] : i > d * 0.4 ? GLACE[2] : GLACE[1]); } }, // cristaux de glace
    (g) => { const p = (x, y) => g.motif(x, y, ['..AAAA..', '.AAAAAA.', '.AkAAkA.', '.AwooWA.', 'AAwwwwAA', 'AAwwwwAA', 'AAwwwwAA', '.AwwwwA.', '..wwww..', '..oo.oo.'], { A: '#4f6486', w: '#e6eef6', W: '#e6eef6', k: '#ffffff', o: '#f2a02e' }); p(4, 12); p(18, 21); g.rect(5, 20, 1, 1, '#4f6486'); }, // manchots
  ],
  // ---------- 8 : les nuages ----------
  [
    (g) => { for (let j = 0; j < 12; j++) { const d = 14 - Math.round(j * 1.1 + Math.sin(j * 2) * 0.8); for (let i = -d; i <= d; i++) g.point(16 + i, 18 + j, i < -d * 0.2 ? '#8a6a4a' : i > d * 0.4 ? '#c79a68' : '#a9804f'); } g.ellipse(16, 18, 15, 4.4, '#4f8a35').ellipse(17, 17.4, 12.8, 3.4, '#7bbd4c'); arbre(g, 12, 18, 6, VERTS); g.rect(21, 14, 5, 4, '#fff4dc').rect(20, 12, 7, 2, '#e2583a').rect(23, 16, 1, 2, '#664a34'); }, // île volante habitée
    (g) => { for (let j = 0; j < 9; j++) { const d = 10 - Math.round(j * 1.1); for (let i = -d; i <= d; i++) g.point(16 + i, 21 + j, i < 0 ? '#9a7550' : '#bd8f5f'); } g.ellipse(16, 21, 11, 3.6, '#4f8a35').ellipse(17, 20.5, 9.2, 2.6, '#7bbd4c'); arbre(g, 16, 21, 7, ['#c25f86', '#f093b4', '#ffd0de']); }, // île volante au cerisier
    (g) => { boule(g, 9, 22, 8, 6, ['#c3d8ef', '#eef6ff', '#ffffff']); boule(g, 22, 22, 8.6, 6.6, ['#c3d8ef', '#eef6ff', '#ffffff']); boule(g, 15, 17, 8.6, 8, ['#d6e6f6', '#f6fbff', '#ffffff']); g.rect(4, 26, 24, 2, '#c3d8ef'); }, // nuage
    (g) => { [['#f0645a', 14], ['#ffa64a', 12.4], ['#ffe066', 10.8], ['#6fce74', 9.2], ['#62b6f2', 7.6], ['#a98bea', 6]].forEach(([c, r]) => { for (let y = 8; y < 26; y++) for (let x = 0; x < 32; x++) { const d = Math.hypot(x + 0.5 - 16, y + 0.5 - 24); if (d < r && d > r - 1.9) g.point(x, y, c); } }); for (const x of [5, 27]) boule(g, x, 26, 5, 4, ['#c3d8ef', '#eef6ff', '#ffffff']); }, // arc-en-ciel
    (g) => { const o = (x, y, c) => g.motif(x, y, ['A......B', 'AA....BB', '.AAAABB.', '...AB...'], { A: c[0], B: c[1] }); o(3, 6, ['#8fa9c9', '#ffffff']); o(18, 13, ['#8fa9c9', '#ffffff']); o(7, 22, ['#8fa9c9', '#ffffff']); }, // oiseaux
    (g) => { for (let j = 0; j < 9; j++) { const d = 4 * (1 - Math.abs(j - 3) / 6) ; for (let i = -d; i <= d; i++) g.rect(13 + i * 1.5, 3 + j * 1.6, 2, 2, i < 0 ? '#3f86b8' : j < 3 ? '#ffc93c' : '#f0643c'); } for (let k = 0; k < 14; k++) g.point(12 + Math.sin(k / 2) * 2 + k * 0.5, 17 + k, '#fff4dc'); g.rect(13, 21, 4, 2, '#f093b4').rect(16, 26, 4, 2, '#ffc93c'); }, // cerf-volant
    (g) => { // dirigeable
      for (let y = 4; y < 20; y++) for (let x = 0; x < 32; x++) { const d = Math.hypot((x + 0.5 - 15) / 14, (y + 0.5 - 12) / 7); if (d < 1) g.point(x, y, y > 14 ? '#3f7f9f' : y < 8 ? '#a8dcec' : Math.abs(y - 12) < 1 ? '#fff4dc' : '#62aecb'); } g.rect(27, 6, 4, 4, '#f0643c').rect(27, 14, 4, 4, '#c9402f').rect(10, 20, 11, 4, '#b77b30').rect(10, 20, 11, 1, '#dba55a').rect(12, 21, 2, 2, '#ffe58a').rect(16, 21, 2, 2, '#ffe58a');
    },
    (g) => { g.rect(13, 14, 6, 17, '#e8e0f2').rect(13, 14, 2, 17, '#b9b0d6').rect(5, 20, 5, 11, '#e8e0f2').rect(5, 20, 2, 11, '#b9b0d6').rect(22, 19, 5, 12, '#e8e0f2').rect(22, 19, 2, 12, '#b9b0d6').rect(5, 25, 22, 6, '#f6f0ff').rect(5, 25, 8, 6, '#cfc6e6'); for (const [x, y, l] of [[16, 14, 5], [7, 20, 4], [24.5, 19, 4]]) for (let j = 0; j < 8; j++) { const d = Math.round((j / 8) * l); g.rect(x - d, y - 8 + j, d * 2 + 1, 1, '#f093b4').rect(x - d, y - 8 + j, d, 1, '#c25f86'); } g.rect(15, 27, 3, 4, '#8a6fc0').rect(15, 18, 2, 3, '#ffd84a').rect(16, 3, 1, 3, '#ffd84a'); }, // château dans les nuages
  ],
  // ---------- 9 : les étoiles ----------
  [
    (g) => { boule(g, 16, 16, 9, 9, ['#c96f3a', '#f0a052', '#ffd592']); for (let x = 7; x < 25; x++) { const [, , , a] = g.lire(x, 13); if (a) g.point(x, 13, '#d98544').point(x, 19, '#d98544'); } for (let k = 0; k < 220; k++) { const a = (k / 220) * Math.PI * 2, x = 16 + Math.cos(a) * 15, y = 16 + Math.sin(a) * 4 - Math.cos(a) * 4; if (!(Math.sin(a) < 0 && Math.hypot(x - 16, y - 16) < 9)) g.rect(x, y, 1, 2, Math.cos(a) < 0 ? '#b79be0' : '#e8d6ff'); } }, // planète à anneau
    (g) => { boule(g, 16, 16, 12, 12, ['#b9b4cc', '#e2deee', '#fbf9ff']); for (const [x, y, r] of [[11, 12, 2.6], [19, 20, 3.2], [20, 10, 1.8], [11, 21, 1.8], [15, 16, 1.4]]) g.ellipse(x, y, r, r, '#b9b4cc').ellipse(x + 0.5, y + 0.6, r * 0.7, r * 0.7, '#cfcade'); }, // lune
    (g) => { boule(g, 16, 16, 10, 10, ['#2f6fb0', '#4aa3dc', '#9be0f5']); for (const [x, y, rx, ry] of [[11, 12, 4, 2.6], [19, 18, 4.6, 3], [14, 22, 3, 1.6]]) for (let j = -4; j <= 4; j++) for (let i = -6; i <= 6; i++) if ((i / rx) ** 2 + (j / ry) ** 2 < 1 && Math.hypot(x + i - 16, y + j - 16) < 9.4) g.point(x + i, y + j, x + i < 12 ? '#3f8f52' : '#74bd68'); }, // planète bleue
    (g) => { g.rect(12, 12, 8, 9, '#dfe4ee').rect(12, 12, 3, 9, '#a9b4c9').rect(14, 14, 4, 3, '#ffc93c').rect(1, 13, 9, 7, '#3f7fc0').rect(22, 13, 9, 7, '#5f9fe0'); for (const x of [1, 4, 7, 22, 25, 28]) g.rect(x, 13, 1, 7, '#a8d0f5'); g.rect(10, 16, 2, 1, '#dfe4ee').rect(20, 16, 2, 1, '#dfe4ee').rect(16, 7, 1, 5, '#dfe4ee').ellipse(16.5, 6, 3.4, 2, '#f6f8fc'); }, // satellite
    (g) => { g.ellipse(16, 13, 6, 6, '#7fe0d6').ellipse(18, 11, 2.6, 2.4, '#d8fffa').ellipse(15.5, 14, 2, 2.4, '#5fae48').point(15, 13, '#ffffff').point(17, 13, '#ffffff'); g.ellipse(16, 19, 14, 4.6, '#8a7fb8').ellipse(16.6, 18.2, 12.6, 3.4, '#c0b6e6').ellipse(18, 17.6, 8, 1.6, '#ece6ff'); for (const x of [5, 12, 19, 26]) g.rect(x, 20, 2, 2, '#ffd84a'); for (let j = 0; j < 7; j++) g.rect(13 - j * 0.6, 24 + j, 7 + j * 1.2, 1, '#fff0a0', 120 - j * 14); }, // soucoupe amie
    (g) => { for (let k = 0; k < 22; k++) { const x = 22 - k, y = 9 + k * 0.85, r = Math.max(0.6, 3.4 - k * 0.14); g.ellipse(x, y, r, r, k < 6 ? '#ffe9a0' : k < 13 ? '#f7b8d8' : '#b79be0', 255 - k * 9); } g.motif(18, 3, ['....Y....', '....Y....', '...YYY...', 'YYYYwYYYY', '.YYYwYYY.', '..YYYYY..', '..YYYYY..', '.YYY.YYY.', '.Y.....Y.'], { Y: '#ffd84a', w: '#fffbe0' }); }, // comète
    (g) => { g.ellipse(16, 11, 7, 7, '#b9c2d6').ellipse(16.6, 10.4, 6, 6, '#f6f8fc').ellipse(17, 11, 4.6, 4, '#3f5f9f').ellipse(18.4, 9.8, 1.8, 1.4, '#a8d8ff'); g.rect(11, 18, 11, 8, '#f6f8fc').rect(11, 18, 4, 8, '#c3cbdd').rect(8, 18, 3, 6, '#c3cbdd').rect(22, 16, 3, 6, '#f6f8fc').rect(11, 26, 4, 5, '#c3cbdd').rect(18, 26, 4, 5, '#f6f8fc').rect(14, 20, 5, 3, '#f0643c').rect(23, 14, 3, 3, '#ffd84a').rect(8, 24, 3, 2, '#ffd84a'); }, // astronaute
    (g) => { for (const [x, y, s] of [[9, 9, 3], [23, 14, 2], [12, 24, 2], [25, 26, 1]]) { for (let k = -s * 2; k <= s * 2; k++) { g.point(x + k, y, Math.abs(k) < s ? '#fffbe0' : '#ffd84a'); g.point(x, y + k, Math.abs(k) < s ? '#fffbe0' : '#ffd84a'); } for (let k = -s + 1; k < s; k++) { g.point(x + k, y + k, '#ffd84a'); g.point(x + k, y - k, '#ffd84a'); } } }, // bouquet d'étoiles
  ],
];

export function dessinerRoute() {
  const lignes = [...LIGNES, ...LIGNES_SUITE], p = new Planche(8, lignes.length, 32, 32);
  lignes.forEach((ligne, r) => ligne.forEach((dessin, c) => dessin(p.case(c, r))));
  p.ecrire('route.png');
}
