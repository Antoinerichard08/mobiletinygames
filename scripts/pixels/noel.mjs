// Noël : les cadeaux de la fête et les décorations d'hiver (rangée 18 de sprites.png), et les variantes des plus courantes
// (dans vues.png, voir VUES dans src/ile/vues.js), pour qu'une île en fête ne montre pas dix fois le même sapin.
import { DECOR } from './decor.mjs';
import { traineau } from './fetes.mjs';

const PAIN = { 1: '#a8663a', 2: '#87482a', 3: '#6b3820', 4: '#c98a52' }; // pain d'épices
const NEIGE = '#dfe9f7', GLACE = '#cbdbfc';

export const NOEL = {
  // le renne : ses bois, son nez rouge, son écharpe à grelot
  renne: [0, 18, (g) => g.motif(0, 0, ['.......f.f..f.f.', '.......ff.f.fff.', '........fff.ff..', '.........eeee...', '........eyyyyy..', '.........yyKyyy.', '.........yyyyyxx', '.........eyyyyxx', '...zz....MMMM...', '..eyyyyyyMMMx...', '.zyyyyyyyyMYx...', '.zeyytytyyyye...', '..eeyyyyyyye....', '..e.ey..ye.ye...', '..z.ze..ez.ez...', '..g.gg..gg.gg...'])],
  // la maison en pain d'épices : glaçage au toit, bonbons au mur
  painepices: [1, 18, (g) => g.motif(1, 0, ['......vv..41..', '.....vvvv.21..', '....vv12vv21..', '...vv1121vvv..', '..vvR1112Svvv.', '.vv111x111vvv.', 'vv1Y1111112Pvv', 'v.v2v11v2v2v.v', '..1441144142..', '..1Yv41vY412..', '..14v41v4412..', '..144x33x442..', '..1441331442..', '..x441331x42..', '.vvvvvvvvvvvv.', 'vvuvvvuvvvuvvv'], PAIN)],
  // le casse-noisette : son haut bonnet, sa moustache, ses épaulettes
  cassenoisette: [2, 18, (g) => g.motif(3, 0, ['..EEEEEE..', '..ESSSSE..', '..ESYYSE..', '..OYYYYO..', '..uKuuKu..', '..RuuuuR..', '..vvKKvv..', '..vvvvvv..', 'OYMMvvxxYO', 'MMXYYYYXxx', 'MMXMYYxXxx', 'uuXMYYxXuu', '..OOYYOO..', '..EEEESS..', '..EE..SS..', '.qqq..qqq.'])],
  // la boule à neige : un sapin et une maisonnette sous le verre
  bouleneige: [3, 18, (g) => {
    g.ellipse(8, 6.6, 6.7, 6.6, '#8fb4e8').ellipse(8, 6.7, 6, 5.9, '#bcd6fb').ellipse(8.4, 7.4, 5, 4.7, '#d6e6ff');
    g.rect(3, 10, 10, 2, 'v').motif(4, 4, ['..b..', '.bdd.', '..b..', '.bdd.', 'bbddd', '..f..']).motif(9, 6, ['.M..', 'MMxv', 'yyt.', 'yYt.']);
    for (const [x, y] of [[4, 4], [8, 2], [11, 4], [3, 7], [12, 7], [8, 5]]) g.point(x, y, 'v');
    g.motif(4, 1, ['.vv', 'v..']).motif(2, 12, ['OYYYYYYYYYYO', 'eyyyyyyyyyye', 'etxxttttxxte', 'zzzzzzzzzzzz']);
  }],
  // le petit train : la locomotive rouge et son wagon de cadeaux
  trainnoel: [4, 18, (g) => g.motif(0, 0, ['...........vv...', '..Y.YPP......vv.', '.SYSPPPEEEE.v...', '.YYYPYPESSE..yy.', '.SYSPYPEBBE..MM.', '.SYSPYPEBBMMMxxx', 'OOOOOOOMMMMMxxxx', 'HHHHHHHXMYYYYYYx', 'HvHvHvHXMMMMxxxx', 'dddddddfXXXXXXXX', '.qq..qq.qq..qq..', 'qYYqqYYqYYqqYYq.', 'qYYqqYYqYYqqYYqO', '.qq..qq.qq..qq..', 'jfjfjfjfjfjfjfjf', '.vv..vvv..vv.vv.'])],
  // la cheminée : le feu, trois chaussettes, une branche de sapin
  cheminee: [5, 18, (g) => g.motif(0, 0, ['....2112112.....', '....1221221.....', '.Y..2212212..Y..', '.v..1221221..v..', 'bdHxHdbdYbdHxHdb', 'yyyyyyyyyyyyyyyy', 'eeeeeeeeeeeeeeee', '2vvv12212212vvv2', '1xxx1qqqqqq1HHH1', '2xxx2qqqqqq2HHH2', '2xxxMqqYqqq2HHHd', '12MMMqYYxqq122dd', '21221qxYYxq21221', '22122xYvYYx22122', '12212fjffjf12212', 'nnnnnnnnnnnnnnnn'], { 1: '#b3a48e', 2: '#cdbfa8' })],
  // en boutique l'hiver : trois sucres d'orge, la boîte du Père Noël, un lutin
  sucres: [6, 18, (g) => {
    const canne = (x, y, h, c) => { for (const [i, [dx, dy]] of [[0, 2], [0, 1], [1, 0], [2, 0], [3, 1], ...Array.from({ length: h - 2 }, (_, k) => [3, k + 2])].entries()) g.rect(x + dx, y + dy, 2, 1, i % 2 ? c : 'v').point(x + dx + 1, y + dy, i % 2 ? (c === 'x' ? 'M' : 'd') : 'V'); };
    canne(0, 4, 10, 'x'); canne(5, 0, 14, 'H'); canne(10, 5, 9, 'x');
    g.motif(5, 7, ['.MM..MM.', '..MYYM..', '.MM..MM.']); g.ellipse(8, 14.4, 7.4, 1.8, NEIGE).ellipse(8.4, 14, 6.6, 1.3, 'v');
  }],
  courrier: [7, 18, (g) => g.motif(2, 0, ['...vvvvvv...', '.vvvvvvvvvv.', '.vMMMMMMxxv.', '.MMMvvvMxxx.', '.MMvvYvvxxx.', '.MqqqqqqqqX.', '.MMvuuuvxxX.', '.MMvuRuvxxXY', '.MMMMMMMxxXO', '.XXXXXXXXXX.', '.....ef.....', '.....ef.....', '..R..ef..H..', '.vvvvefvvvv.', 'vvvvvvvvvvvv'])],
  lutin: [8, 18, (g) => g.motif(3, 0, ['.....Hd...', '....HHd.Y.', '...HHHddO.', '..HHHHdd..', '..MMMMMM..', 'u.uuuuuu.u', '.uuKuuKuu.', '..uRuuRu..', '..RvMMvR..', '...vvvv...', '.HHHMxHHd.', 'uHHHMxHddu', '..eeOOee..', '..MvMvMv..', '..vMv.MvM.', '.HHH..HHd.'])],
};

// ---------- Les variantes ----------

/** Le même sapin, autrement habillé. */
const sapin = (g, vert, boules, etoile, pied) => {
  const h = { l: g.l, point: (x, y, c) => (g.point(x, y, vert[c] || c), h) }; // (inutile de copier tout le pinceau : le sapin n'est qu'un motif)
  h.motif = (x, y, lignes) => { lignes.forEach((l, j) => [...l].forEach((c, i) => c !== '.' && h.point(x + i, y + j, c))); return h; };
  DECOR.sapin[2](h);
  for (const [x, y, c] of boules) g.point(x, y, c);
  g.motif(6, 0, ['.1.', '111'], { 1: etoile });
  pied(g);
};
const paquet = (g, x, y, l, h, c, ruban) => g.rect(x, y, l, h, c).rect(x + Math.floor(l / 2), y, 1, h, ruban);
const boules = (coul) => [[6, 3], [9, 4], [5, 7], [8, 8], [11, 8], [4, 11], [7, 11], [10, 12], [12, 12], [3, 12]].map(([x, y], i) => [x, y, coul[i % coul.length]]);

const bonhomme = (g) => g.ellipse(8, 11.5, 4.6, 4, NEIGE).ellipse(8.4, 11, 4, 3.6, 'v').ellipse(8, 5.5, 3, 2.8, NEIGE).ellipse(8.3, 5.2, 2.6, 2.4, 'v').point(7, 5, 'K').point(10, 5, 'K').point(8, 6, 'y').point(9, 6, 'y');
const TRAINEAU_VERT = { M: '#3f8f52', X: '#2e5e2b', H: '#c9452f', S: '#b25a9a', P: '#3f6f9f', F: '#cbdbfc', R: '#ef3a0c' };

export const VARIANTES = {
  noel: {
    argent: (g) => { // sous la neige, boules bleues et argent
      sapin(g, { b: '#35604a', d: '#5b8a72' }, boules(['B', 'v', GLACE]), 'v', (p) => { paquet(p, 2, 14, 3, 2, 'B', 'v'); paquet(p, 11, 14, 3, 2, 'V', 'S'); });
      for (const [x, y, l] of [[7, 2, 2], [5, 5, 2], [9, 5, 2], [4, 9, 3], [10, 9, 2], [3, 13, 3], [10, 13, 3], [7, 6, 2]]) g.rect(x, y, l, 1, 'v');
    },
    or: (g) => { // une guirlande d'or et des nœuds rouges
      sapin(g, {}, [], 'Y', (p) => { paquet(p, 1, 14, 4, 2, 'O', 'x'); paquet(p, 11, 13, 3, 3, 'M', 'Y'); });
      for (const [x, y] of [[7, 3], [8, 4], [9, 5], [6, 6], [7, 7], [8, 7], [9, 8], [10, 8], [4, 10], [5, 11], [6, 11], [7, 12], [8, 12], [9, 12], [10, 12], [11, 12]]) g.point(x, y, (x + y) % 3 ? 'O' : 'Y');
      for (const [x, y] of [[8, 2], [6, 5], [6, 9], [9, 10], [4, 12], [12, 11]]) g.point(x, y, 'x').point(x + 1, y, 'M');
    },
    blanc: (g) => sapin(g, { b: '#94aac8', d: '#c3d3e8', f: '#8c6d49', j: '#b77b30' }, boules(['R', 'P', 'R', 'Y']), 'Y', (p) => { paquet(p, 2, 14, 3, 2, 'R', 'v'); paquet(p, 11, 14, 3, 2, 'P', 'Y'); }),
  },
  bonhomme: {
    bonnet: (g) => { bonhomme(g).motif(3, 0, ['....MMMx...', '..MMMMMMx..', '.vMMMMMMx..', '..vvvvvvvv.']).rect(5, 8, 7, 1, 'H').rect(5, 9, 1, 3, 'H').point(5, 11, 'd').point(9, 11, 'K').point(9, 13, 'K').motif(12, 5, ['.f.f', '..ff', '..f.', '.f..', 'f...']).motif(1, 8, ['f..', '.f.', '..f']); g.point(3, 3, 'v'); },
    dame: (g) => bonhomme(g).motif(3, 0, ['...rrrrr...', '..RsrsrsvR.', '.PRPRPRPRP.', 'srrrrrrrrrs']).point(6, 6, 'R').point(11, 6, 'R').rect(5, 8, 7, 1, 'P').motif(9, 9, ['PR', '.P']).point(8, 11, 'P').point(8, 13, 'P').rect(14, 4, 1, 11, 'f').motif(12, 12, ['.yty', 'ytyt', 'yt.y']).motif(12, 8, ['ff']).motif(1, 10, ['.ff', 'f..']),
    famille: (g) => { // un grand, un petit, la même écharpe
      g.ellipse(5.6, 11.6, 4.2, 3.8, NEIGE).ellipse(6, 11.2, 3.6, 3.3, 'v').ellipse(5.6, 6, 2.8, 2.6, NEIGE).ellipse(5.9, 5.7, 2.4, 2.2, 'v').point(5, 5, 'K').point(7, 5, 'K').point(6, 6, 'y').point(7, 6, 'y').motif(3, 1, ['.SSSS.', '.SBBS.', 'vvvvvv']).rect(3, 8, 6, 1, 'S').point(8, 9, 'S').point(8, 10, 'B').point(6, 11, 'K');
      g.ellipse(12.4, 13, 2.9, 2.6, NEIGE).ellipse(12.6, 12.8, 2.4, 2.2, 'v').ellipse(12.4, 9, 2.2, 2, NEIGE).ellipse(12.6, 8.8, 1.8, 1.7, 'v').point(12, 8, 'K').point(14, 8, 'K').point(13, 9, 'y').motif(11, 5, ['.Y..', 'YOOY', 'vvvv']).rect(11, 10, 4, 1, 'Y').point(12, 13, 'K');
    },
  },
  cadeaux: {
    ours: (g) => g.motif(1, 0, ['..11....11....', '.1441..1441...', '.111111111....', '..1K111K11....', '..114441112...', '..11K4K112.Y.Y', '...1444112..Y.', '..MMMMMMM.SSYS', '.1111YY1112SYS', '.11144441.1SYS', 'PPPuuPPPPPXYYY', '.PPPuuPPPPSSYS', '.uuuuuuuuuFFYF', '.PPPuuPPPPSSYS', '.PPPuuPPPPSSYS', '.LLLVVLLLLEEOE'], { 1: '#b77b45', 2: '#8c5a30', 4: '#e3bd8c' }),
    hotte: (g) => g.motif(1, 0, ['....x.........', '...xxx.y..SS..', '....Y..yy.SFS.', '.HHvHHyyyySSS.', '.HHvHHMMMMMMx.', '..MMMMMMMMMxx.', '..OYYYYYYYYOO.', '..MMMMMMMMxxX.', '.MMMvMMMMMxxX.', '.MMvYvMMMMxxxX', 'MMMMvMMMMMMxxX', 'MMMMMMMMMMMxxX', 'MMMMMMMMMMMxxX', '.MMMMMMMMMxxX.', '..XXXXXXXXXX..', '.vvvvvvvvvvvv.']),
    bleus: (g) => g.motif(1, 1, ['....vv..vv....', '.....vvvv.....', '..SSSSvvSSSE..', '..SBSSvvSSSE..', '..SSSSvvSBSE..', '..SSSSvvSSSE..', '..EEEEVVEEEE..', '.YY.YYHHHHHRHH', '..YYY.HYHHHRHH', 'uuuYuuHHHYHRHH', 'uxuYuxRRRRRRRR', 'uuuYuuHHHHHRHH', 'YYYYYYHYHHHRYH', 'uxuYuuHHHHHRHH', 'VVVOVVdddddPdd']),
  },
  traineau: {
    ve: (g) => traineau(g, TRAINEAU_VERT),
  },
};

export function dessinerNoel(planche) {
  for (const [c, r, f] of Object.values(NOEL)) f(planche.case(c, r));
}
