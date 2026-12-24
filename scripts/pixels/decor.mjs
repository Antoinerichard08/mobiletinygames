// Le décor de l'île (rangées 7 à 11 de sprites.png), dans la palette du pack et sans contour noir.
/** Un arbre rond : ombre en bas à gauche, soleil en haut à droite, comme les pins du pack. */
function arbreRond(g, [ombre, moyen, clair], fruits = null) {
  g.rect(7, 11, 2, 5, 'f').rect(8, 11, 1, 5, 'j');
  g.ellipse(8, 6.5, 6, 5.6, ombre).ellipse(8.6, 6, 5, 4.6, moyen).ellipse(9.8, 4.6, 2.8, 2.4, clair);
  if (fruits) for (const [x, y] of [[4, 6], [7, 3], [11, 7], [8, 9], [12, 4], [5, 9]]) g.point(x, y, fruits);
}

/** Les couleurs du marteau du pack : métal du clair au sombre (1 à 5), manche (G, I au soleil, H à l'ombre). */
const OUTIL = { 1: '#dadadb', 2: '#aeb0b3', 3: '#939396', 4: '#7b7d80', 5: '#666669', G: '#714114', I: '#c8772c', H: '#593411', W: '#4e2f12', D: '#3f2510' };

const croix = (g, x, y, c, coeur = 'Y') => g.point(x, y - 1, c).point(x - 1, y, c).point(x + 1, y, c).point(x, y + 1, c).point(x, y, coeur);
/** Un buste sur sa colonne : quatre tons du soleil à l'ombre, puis la colonne. */
const buste = (g, [a, b, c, d], [s, t, o]) => g.motif(3, 0, ['...abbc...', '..abcbcd..', '..aabbcc..', '..bKbKcd..', '..abbbcd..', '...bddc...', '...abcd...', '.aabbbccd.', 'aabbcbbccd', 'abbcbbcbcd', '.ssssssso.', '..stttto..', '..sttsto..', '..stttto..', '.ssssssso.', 'ttttttttto'], { a, b, c, d, s, t, o, K: d });
/** Une danseuse aux bras levés, sur son socle. */
const danseuse = (g, [a, b, c, d], [s, t, o]) => g.motif(3, 0, ['a........c', 'ab..ab..cd', '.b.aabc.c.', '.bb.bc.cc.', '..bbbbcc..', '...abcd...', '...abc....', '...bccd...', '..abbccd..', '.aabbbccd.', 'aabbbbcccd', '...bb.cd..', '.ssssssso.', '.stttttto.', '.stttttto.', 'ttttttttto'], { a, b, c, d, s, t, o });

export const DECOR = {
  // rangée 7 : le décor d'origine, redessiné
  automne: [0, 7, (g) => arbreRond(g, ['#a8551e', '#d38c35', '#e9b04a'])],
  sapin: [1, 7, (g) => g.motif(2, 0, ['.....b......', '....bbd.....', '....bdd.....', '...bbddd....', '..bbbbddd...', '....bbdd....', '...bbbddd...', '..bbbbdddd..', '.bbbbbbdddd.', '...bbbddd...', '..bbbbdddd..', '.bbbbbbdddd.', 'bbbbbbbbdddd', '.....fj.....', '.....fj.....'])],
  arbre: [2, 7, (g) => arbreRond(g, ['b', 'd', 'H'])],
  buisson: [3, 7, (g) => g.ellipse(5.5, 11, 4, 3.4, 'b').ellipse(10.5, 11, 4, 3.6, 'b').ellipse(8, 9.5, 4.4, 4, 'd').ellipse(9.4, 8.2, 2.2, 1.6, 'H').point(5, 10, 'R').point(8, 12, 'v').point(12, 10, 'R')],
  champignons: [4, 7, (g) => g.motif(2, 5, ['..XXx....', '.XxvxX...', 'XvxxxxX..', '..uV..xx.', '..uV.Xxvx', '..uV..uV.', '......uV.'])],
  ruche: [5, 7, (g) => g.motif(3, 3, ['...ys.....', '..yyss....', '.eeeeee...', '.yyysss...', 'eeeeeeee..', 'yyygssss..', 'eeeggeee..', '.yyysss...', '.f....f...']).point(13, 5, 'Y').point(12, 9, 'Y').point(2, 4, 'Y')],
  puits: [6, 7, (g) => g.motif(2, 1, ['.....ww.....', '...ccaaaa...', '..ccccaaaa..', '.cccccaaaaa.', '..f......j..', '..f..V...j..', '..f..V...j..', '..f.zzz..j..', '.llllllllll.', '.lqDDDDDDql.', '.pnnlnnlnnl.', '.ponnlnnlnl.', '..pppnnnnl..'])],
  panneau: [7, 7, (g) => g.motif(2, 3, ['eyyyyyyyyy..', 'eytytyytyyy.', 'eyyyyyyyyy..', '.....fj.....', '..yyyyyyyye.', '.yytyytytye.', '..yyyyyyyye.', '.....fj.....', '.....fj.....', '....dfjd....'])],

  // outils (boutons d'aménagement) : le métal et le manche du marteau de « Tiny Islands », sans contour
  hache: [8, 7, (g) => g.motif(0, 2, ['...GI...........', '..1GIH..........', '.112GIH.........', '.1223GIH........', '112233GIH.......', '1122334GIH......', '.122344.GIH.....', '..2345...GIH....', '...55.....GIH...', '...........GIH..', '............GIH.', '.............GH.'], OUTIL)],
  pioche: [9, 7, (g) => g.motif(0, 2, ['.......11111....', '.....112222335..', '....12233455....', '...1235GI.......', '..1235.GIH......', '..123...GIH.....', '.123.....GIH....', '.123......GIH...', '.13........GIH..', '.35.........GIH.', '.5...........GH.'], OUTIL)],
  pelle: [10, 7, (g) => g.motif(0, 1, ['..GI............', '.GIH............', '.IHGI...........', '...GIH..........', '....GIH.........', '.....GIH........', '......GIH11.....', '.......G1122....', '.......112223...', '.......1222333..', '.......2223334..', '........2333445.', '.........334455.', '...........555..'], OUTIL)],
  fourche: [11, 7, (g) => g.motif(1, 1, ['...13.13.13.....', '...13.13.13.....', '...13.13.13.....', '...13.13.13.....', '...12222223.....', '....3344445.....', '......GI........', '......GI........', '......GI........', '......GI........', '......GI........', '......GI........', '......GI........', '......GH........'], OUTIL)],
  seau: [13, 7, (g) => g.motif(1, 1, ['....222233......', '...2......3.....', '..2........4....', '..2........4....', '..IIIIIIIIIH....', '..GWWWWWWWDH....', '..GIIIGIIGHH....', '..2222333344....', '...GIIGIIGH.....', '...GIIGIIGH.....', '...33334444....', '....GIGIGH......', '....GGGHHH......'], OUTIL)],
  // rangée 5 : une pièce de puzzle (icône des récoltes et du compteur), et les buissons qui repoussent
  // les lots de la boutique aux pièces
  sachet: [8, 5, (g) => g.motif(1, 1, ['....SSS.......', '...SS.SS......', '....SSS.......', '..yyYYYyy.....', '...ezzze......', '..eyyyyye.....', '.eyyyyyyye....', '.yyyLLyyyye...', 'eyyLLLLyyye...', 'yyyLMMLyyyye..', 'yyyyLLyyyyye..', 'yyyyyyyyyyee..', '.eyyyyyyyee...', '..eeeeeeee....'], { L: '#f4b02c', M: '#d9811b', y: '#f3e4c4', e: '#c9ab78', z: '#a98a58' })],
  boite: [9, 5, (g) => g.motif(0, 2, ['.EEEEEEEEEEEEE..', 'ESSSSSSSSSSSSSE.', 'ESSSSSSSSSSSSSE.', '.EEEEEEEEEEEEE..', '.SFFFFFFFFFFFE..', '.SFFFLLFFFFFFE..', '.SFFLLLLFFYFFE..', '.SFFFLLFFYYYFE..', '.SHHFLLHHFYHHE..', '.SHHHHHHHHHHHE..', '.SdHHHdHHHdHHE..', '.EEEEEEEEEEEEE..'], { L: '#f4b02c', Y: '#ef6a4c' })],
  coffret: [10, 5, (g) => g.motif(0, 1, ['..L...Y..L......', '.LLL.YYYLLL.....', '..LYYLYYYL.Y....', '.eeeeeeeeeeeee..', 'eyyyyyyyyyyyyye.', 'eyttttttttttyye.', 'OOOOOOOOOOOOOOO.', 'eyttttOYOttttye.', 'eyttttOKOttttye.', 'eyttttOOOttttye.', 'eytttttttttttye.', 'ezzzzzzzzzzzzze.', 'OOOOOOOOOOOOOOO.', '.g...........g..'], { L: '#f4b02c' })],
  piece: [12, 5, (g) => g.motif(0, 2, ['....LMMD........', '....LMMD........', '.....MM.........', '.LLLLMMLLLL.....', '.LMMMMMMMMD.LM..', '.LMMMMMMMMMMMMD.', '..DDMMMMMMMMMMD.', '....MMMMMMMD.DD.', '.LLLMMMMMMMD....', '.LMMMMMMMMMD....', '.LMMMDDMMMMD....', '.DDDD..DDDDD....'], { L: '#ffe28a', M: '#f4b02d', D: '#d9821c' })],
  broussailles: [7, 5, (g) => { for (const [x, y, r] of [[5, 10, 3], [10.8, 8.5, 3.3], [8.4, 12.2, 2.6]]) g.ellipse(x, y, r, r * 0.9, 'b').ellipse(x + 0.5, y - 0.4, r * 0.78, r * 0.68, 'd').ellipse(x + 1, y - 0.9, r * 0.42, r * 0.34, 'H'); g.point(10, 7, 'R').point(4, 10, 'Y').point(8, 12, 'R'); }],

  // rangée 8 : ce qui se découvre au fil des chapitres
  banc: [0, 8, (g) => g.motif(2, 3, ['f..........j', 'yyyyyyyyyyyy', 'etttttttttte', 'f..........j', 'yyyyyyyyyyyy', 'etttttttttte', 'f..........j', 'yyyyyyyyyyyy', 'tyyyyyyyyyyt', 'zzzzzzzzzzzz', 'f..........f', 'f..........f'])],
  lampadaire: [1, 8, (g) => g.motif(5, 0, ['..q..', '.qqq.', '.YYY.', '.YvY.', '.OYO.', '..q..', '..q..', '..q..', '..q..', '..q..', '..q..', '..q..', '..q..', '.qqq.', 'nnnnn'])],
  rosiers: [2, 8, (g) => { g.ellipse(8, 9.5, 6.4, 5, 'b').ellipse(8.6, 9, 5.4, 4.2, 'd'); for (const [x, y, c] of [[4, 8, 'M'], [8, 6, 'R'], [11, 9, 'M'], [7, 11, 'v'], [12, 6, 'R'], [4, 11, 'R'], [10, 12, 'M']]) g.rect(x, y, 2, 2, c).point(x + 1, y, 'v'); }],
  tulipes: [3, 8, (g) => { g.rect(1, 6, 14, 9, 'f').rect(2, 7, 12, 7, 'i'); [0, 1, 2].forEach((j) => { for (let i = 0; i < 6; i++) g.point(3 + i * 2, 6 + j * 3 - 1, 'xYPRvO'[(i + j * 2) % 6]).point(3 + i * 2, 6 + j * 3, 'xYPRvO'[(i + j * 2) % 6]).point(3 + i * 2, 7 + j * 3, 'H'); }); }],
  statue: [4, 8, (g) => buste(g, ['#d2cfc6', '#aeada4', '#8a897f', '#6b6a62'], ['#aeada4', '#8a897f', '#6b6a62'])],
  cerisier: [5, 8, (g) => { arbreRond(g, ['#b8607e', '#e39ab0', '#f6c9d4'], '#ffffff'); g.point(2, 14, '#f6c9d4').point(12, 15, '#f6c9d4').point(4, 13, '#e39ab0'); }],
  topiaire: [6, 8, (g) => g.ellipse(8, 3, 2.4, 2.2, 'b').ellipse(8.5, 2.7, 1.7, 1.6, 'H').rect(8, 5, 1, 1, 'f').ellipse(8, 7.5, 3.2, 2.6, 'b').ellipse(8.6, 7.2, 2.4, 2, 'H').rect(8, 10, 1, 2, 'f').motif(5, 12, ['kaaaak', '.kaak.', '.kkkk.'])],
  arche: [7, 8, (g) => { g.ellipse(8, 8, 7.4, 7.6, 'd').ellipse(8, 9.2, 4.6, 6, 'G'); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const [r, v, b] = g.lire(x, y); if ((r === 0x32 && v === 0x8c && b === 0x19) || (y > 7 && x > 3 && x < 12)) g.vider(x, y); } g.rect(1, 8, 3, 8, 'd').rect(12, 8, 3, 8, 'd').rect(2, 8, 1, 8, 'f').rect(13, 8, 1, 8, 'f'); for (const [x, y, c] of [[2, 5, 'R'], [4, 2, 'v'], [7, 1, 'R'], [10, 1, 'M'], [12, 4, 'v'], [1, 9, 'v'], [3, 12, 'R'], [14, 10, 'R'], [12, 13, 'v'], [13, 7, 'M']]) g.point(x, y, c).point(x + 1, y, c); }],
  charrette: [8, 8, (g) => { for (const [x, y, c, k] of [[3, 5, 'R'], [6, 3, 'v'], [9, 4, 'P'], [11, 3, 'Y', 'M'], [5, 6, 'Y', 'M'], [8, 6, 'v'], [12, 6, 'R']]) { g.point(x - 1, y + 1, 'd').point(x + 1, y + 1, 'H').point(x, y + 2, 'd'); croix(g, x, y, c, k); } g.motif(1, 7, ['eyyyyyyyyyyyye.', 'ztttttttttttze.', 'zyyyyyyyyyyyzje', '.zzzzzzzzzzz.jj']); for (const x of [2, 9]) g.motif(x, 10, ['.fff.', 'fj.jf', 'f.O.f', 'fj.jf', '.fff.']); }],
  epouvantail: [9, 8, (g) => g.motif(2, 1, ['....sss.....', '...rrrrr....', '..sssssss...', '....uVu.....', '....uuu.....', 'j..SSSSS..j.', 'jjSSSSSSSjj.', '...SSYSS....', '...SSSSS....', '...eeeee....', '...e.f.e....', '.....f......', '.....f......', '....dfd.....'])],
  nenuphars: [10, 8, (g) => { for (const [x, y, c] of [[4, 6, 'R'], [10, 4, null], [9, 10, 'v'], [4, 11, null]]) { g.ellipse(x + 1, y + 0.6, 2.6, 1.7, 'b').ellipse(x + 1.3, y + 0.3, 2, 1.2, 'H'); if (c) g.motif(x, y - 2, ['.1.', '1Y1', '.1.'], { 1: c === 'R' ? '#e39ab0' : '#ffffff' }); } }],
  pont: [11, 8, (g) => { for (let x = 0; x < 16; x++) g.rect(x, 3, 1, 10, x % 4 === 3 ? 'z' : x % 4 === 1 ? 'y' : 't'); g.rect(0, 2, 16, 1, 'j').rect(0, 3, 16, 1, 'f').rect(0, 12, 16, 1, 'j').rect(0, 13, 16, 1, 'f'); for (const x of [1, 7, 13]) g.rect(x, 0, 2, 3, 'f').rect(x, 10, 2, 4, 'f').point(x + 1, 0, 'j').point(x + 1, 10, 'j'); }],
  pontVertical: [12, 8, (g) => { for (let y = 0; y < 16; y++) g.rect(3, y, 10, 1, y % 4 === 3 ? 'z' : y % 4 === 1 ? 'y' : 't'); g.rect(2, 0, 1, 16, 'f').rect(3, 0, 1, 16, 'j').rect(12, 0, 1, 16, 'j').rect(13, 0, 1, 16, 'f'); for (const y of [1, 7, 13]) g.rect(1, y, 3, 2, 'f').rect(12, y, 3, 2, 'f').rect(1, y, 3, 1, 'j').rect(12, y, 3, 1, 'j'); }],
  kiosque: [13, 8, (g) => g.motif(1, 0, ['......YO......', '.....cwaa.....', '...cccwaaaa...', '.ccccccaaaaaa.', '.uVuVuVuVuVuV.', '..v...v...v...', '..v...v...v...', '..v...v...v...', '.vvvvvvvvvvvv.', '.vVvVvVvVvVvV.', '.lllllllllllll', '.nnnnnnnnnnnnn'])],
  doree: [14, 8, (g) => danseuse(g, ['#fff0a0', '#ffd84a', '#e0a020', '#b9801a'], ['v', 'u', 'V'])],
  pique: [15, 8, (g) => { for (let j = 0; j < 9; j++) for (let i = 0; i < 13; i++) g.point(1 + i, 6 + j, ((i >> 1) + (j >> 1)) % 2 ? 'M' : 'u'); g.motif(4, 7, ['.f.f.f.', 'ytytyty', 'eyeyeye', '.eeeee.']).point(11, 12, 'Y').point(12, 12, 'Y'); }],

  // rangée 9 : saisons, petites bêtes, ailes du moulin
  bonhomme: [0, 9, (g) => g.ellipse(8, 11.5, 4.6, 4, '#dfe9f7').ellipse(8.4, 11, 4, 3.6, 'v').ellipse(8, 5.5, 3, 2.8, '#dfe9f7').ellipse(8.3, 5.2, 2.6, 2.4, 'v').motif(5, 0, ['.qqqq.', '.qqqq.', 'qqqqqq']).point(7, 5, 'K').point(10, 5, 'K').point(8, 6, 'y').point(9, 6, 'y').rect(5, 8, 7, 1, 'M').rect(10, 9, 1, 3, 'M').point(8, 11, 'K').point(8, 13, 'K').motif(1, 8, ['f..', '.f.', '..f']).motif(13, 8, ['..f', '.f.', 'f..'])],
  noel: [1, 9, (g) => { DECOR.sapin[2](g); for (const [x, y, c] of [[6, 3, 'x'], [9, 4, 'Y'], [5, 7, 'S'], [8, 8, 'x'], [11, 8, 'P'], [4, 11, 'Y'], [7, 11, 'R'], [10, 12, 'x'], [12, 12, 'Y'], [3, 12, 'x']]) g.point(x, y, c); g.motif(6, 0, ['.Y.', 'YYY']).rect(2, 14, 3, 2, 'M').rect(3, 14, 1, 2, 'Y').rect(11, 14, 3, 2, 'S').rect(12, 14, 1, 2, 'v'); }],
  citrouilles: [2, 9, (g) => { for (const [x, y, r] of [[5.5, 10, 4], [11.5, 12, 2.8]]) g.ellipse(x, y, r, r * 0.8, '#b5591e').ellipse(x + 0.5, y - 0.3, r - 0.8, r * 0.64, '#e0801f').rect(Math.round(x) - 1, Math.round(y - r * 0.8) - 1, 1, 2, 'b').rect(Math.round(x - 1), Math.round(y - r * 0.5), 1, Math.round(r), '#b5591e'); }],
  oeufs: [3, 9, (g) => { for (const [x, y, c, d] of [[3, 7, 'R', 'v'], [8, 5, 'Y', 'M'], [11, 10, 'S', 'v'], [5, 12, 'P', 'Y']]) g.motif(x, y, ['.1.', '111', '222', '111', '.1.'], { 1: { R: '#e39ab0', Y: '#ffd84a', S: '#7fa3c7', P: '#b3a3d6' }[c], 2: d === 'v' ? '#ffffff' : d === 'M' ? '#c9452f' : '#ffd84a' }); g.motif(0, 13, ['H..H..H..H..H..H', 'dHdHdHdHdHdHdHdH']); }],
  papillon: [4, 9, (g) => g.motif(5, 6, ['R.K.R', 'RRKRR', '.RKR.'])],
  papillon2: [5, 9, (g) => g.motif(6, 6, ['RKR', 'RKR', '.K.'])],
  chat: [6, 9, (g) => g.motif(3, 7, ['O........', 'O....O.O.', 'O....OOO.', '.OOOOOKOK', '.OvOOOOvO', '.O.O.O.O.', '.v.v.v.v.'])],
  chat2: [7, 9, (g) => g.motif(3, 7, ['.O.......', 'O....O.O.', 'O....OOO.', '.OOOOOKOK', '.OvOOOOvO', '..OO..OO.', '..vv..vv.'])],
  ailes: [8, 9, (g) => { for (let i = 1; i <= 7; i++) { g.point(8, 8 - i, 'f').point(8, 8 + i, 'f').point(8 - i, 8, 'f').point(8 + i, 8, 'f'); if (i > 1) g.rect(9, 8 - i, 2, 1, i % 2 ? 'u' : 'V').rect(6, 8 + i, 2, 1, i % 2 ? 'u' : 'V').rect(8 - i, 6, 1, 2, i % 2 ? 'u' : 'V').rect(8 + i, 9, 1, 2, i % 2 ? 'u' : 'V'); } g.point(8, 8, 'g'); }],
  ailes2: [9, 9, (g) => { for (let i = 1; i <= 5; i++) { for (const [a, b] of [[1, -1], [1, 1], [-1, 1], [-1, -1]]) { g.point(8 + a * i, 8 + b * i, 'f'); if (i > 1) { g.point(8 + a * i - b, 8 + b * i + a, 'u').point(8 + a * i - b + (a - b) / 2, 8 + b * i + a + (a + b) / 2, 'V'); } } } g.point(8, 8, 'g'); }],

  // rangée 10 : les arbres et les rochers un par un (la forêt se compose, chaque case est différente)
  pinA: [0, 10, (g) => g.copier(5 * 16 + 2, 16, 6, 8, 5, 8)],
  pinB: [1, 10, (g) => g.copier(5 * 16 + 10, 16 + 3, 5, 9, 6, 7)],
  pinC: [2, 10, (g) => g.copier(5 * 16 + 1, 16 + 8, 3, 6, 7, 10)],
  pinD: [3, 10, (g) => g.copier(5 * 16 + 5, 16 + 8, 5, 8, 6, 8)],
  rocher: [4, 10, (g) => g.copier(6 * 16, 16, 7, 9, 4, 7)],
  rocher2: [5, 10, (g) => g.copier(6 * 16 + 9, 16 + 3, 7, 11, 4, 5)],
  // rangée 11 : ce que la recherche fait découvrir, ère après ère (voir src/ile/science.js)
  cadran: [0, 11, (g) => g.ellipse(8, 7, 6, 3, 'l').ellipse(8, 6.6, 5.4, 2.4, 'a').ellipse(8, 6.6, 4, 1.6, 'V').motif(7, 2, ['..O', '.OY', 'OYY', 'OOO']).point(3, 6, 'g').point(12, 6, 'g').rect(6, 9, 4, 4, 'l').rect(6, 9, 1, 4, 'n').rect(9, 9, 1, 4, 'a').rect(4, 13, 8, 2, 'n').rect(4, 13, 8, 1, 'l')],
  montgolfiere: [1, 11, (g) => { g.ellipse(8, 5.5, 6, 5.5, 'M'); for (const [x, c] of [[4, 'Y'], [8, 'u'], [12, 'Y']]) for (let y = 0; y < 11; y++) for (let k = 0; k < 2; k++) if (g.lire(x - 1 + k, y)[3]) g.point(x - 1 + k, y, c); for (let y = 0; y < 11; y++) for (let x = 0; x < 5; x++) if (g.lire(x, y)[3] && x + Math.abs(y - 5) * 0.6 < 4) g.point(x, y, 'X'); g.motif(5, 11, ['f....f', '.f..f.', '.yyyy.', '.eeee.', '.eeee.']); }],
  telegraphe: [2, 11, (g) => g.rect(7, 1, 1, 14, 'f').rect(8, 1, 1, 14, 'i').rect(2, 3, 12, 1, 'e').rect(4, 6, 8, 1, 'e').point(2, 2, 'v').point(5, 2, 'v').point(10, 2, 'v').point(13, 2, 'v').point(4, 5, 'v').point(11, 5, 'v').motif(0, 3, ['V', '.V']).motif(14, 4, ['V', '.V']).motif(5, 13, ['.f', 'ff']).rect(9, 13, 2, 2, 'd')],
  reverbere: [3, 11, (g) => g.rect(8, 4, 1, 10, 'T').rect(7, 4, 1, 10, '#3a6b66').motif(2, 1, ['...qTTTTq...', '..T......T..', '.TTT....TTT.', '.YvY....YvY.', '.OYO....OYO.']).rect(6, 13, 4, 1, 'T').rect(5, 14, 6, 1, 'n').point(6, 9, 'R').point(9, 9, 'R').rect(6, 8, 4, 1, 'H')],
  auto: [4, 11, (g) => g.motif(1, 5, ['....SSSSSS....', '...SFFSFFFS...', '..SFFFSFFFBS..', '.SSSSSSSSSSSS.', 'YSSBSSSSSBSSSx', 'ESSSSSSSSSSSSE', 'VqqqVVVVVqqqVV', '.qnq.....qnq..', '..q.......q...'])],
  antenne: [5, 11, (g) => { for (let y = 2; y < 15; y++) { const d = Math.round((y - 1) * 0.33); g.point(8 - d, y, 'M').point(8 + d, y, 'x'); if (y % 3 === 1) g.rect(8 - d, y, 2 * d + 1, 1, 'X'); } g.rect(8, 0, 1, 3, 'V').motif(3, 0, ['Y.....', '.Y....', 'Y.....']).motif(12, 0, ['..', '.Y', 'Y.', '.Y']).motif(3, 14, ['nnnnnnnnnnn']); }],
  panneaux: [6, 11, (g) => { for (const y of [3, 9]) { for (let j = 0; j < 4; j++) for (let i = 0; i < 12; i++) g.point(1 + i + (3 - j) * 0.7, y + j, i % 4 === 3 ? '#7fa3c7' : j === 0 ? '#6fa6d6' : j % 2 ? 'S' : 'E'); g.rect(1, y + 4, 12, 1, 'V').rect(3, y + 5, 1, 1, 'n').rect(11, y + 5, 1, 1, 'n'); } }],
  eolienne: [7, 11, (g) => g.rect(7, 5, 1, 10, '#b9c0c8').rect(8, 5, 1, 10, '#ffffff').rect(6, 14, 4, 1, 'V').rect(5, 15, 6, 1, 'd').rect(7, 4, 2, 2, '#dfe4e8')], // l'hélice est à part
  robot: [8, 11, (g) => g.motif(3, 1, ['.....x....', '.....n....', '..vvvvvv..', '..vqAqAv..', '..Vvvvvv..', '...nnnn...', '.VvvvvvvVH', 'V.vvYYvv.H', 'V.vvvvvv.f', '..VVVVVV.f', '..qnqqnq..', '..qqqqqq..'], { A: '#58c7e0' }).motif(0, 12, ['.R.', 'RYR', '.H.']).motif(13, 12, ['.Y.', 'YvY', '.H.'])],
  bulle: [9, 11, (g) => { g.ellipse(8, 8.5, 7.4, 6.8, '#a9d8e0').ellipse(8.8, 8, 6.2, 5.6, '#c6eaee'); g.ellipse(8, 12, 5.8, 2.6, 'H').rect(7, 7, 2, 5, 'f').ellipse(8, 6.4, 3, 2.6, '#e39ab0').ellipse(8.7, 5.8, 2, 1.6, '#f6c9d4').point(4, 11, 'Y').point(12, 11, 'R').rect(11, 3, 2, 1, 'v').rect(13, 4, 1, 2, 'v').rect(1, 14, 14, 1, 'u').rect(2, 15, 12, 1, 'V'); }],
  helice: [10, 11, (g) => { for (let i = 1; i <= 7; i++) g.point(8, 8 - i, 'v').point(8 + Math.round(i * 0.87), 8 + Math.round(i * 0.5), 'v').point(8 - Math.round(i * 0.87), 8 + Math.round(i * 0.5), '#dfe4e8'); g.rect(8, 3, 2, 4, 'v').point(8, 8, 'n'); }],
  helice2: [11, 11, (g) => { for (let i = 1; i <= 7; i++) g.point(8, 8 + i, 'v').point(8 + Math.round(i * 0.87), 8 - Math.round(i * 0.5), 'v').point(8 - Math.round(i * 0.87), 8 - Math.round(i * 0.5), '#dfe4e8'); g.rect(7, 9, 2, 4, 'v').point(8, 8, 'n'); }],
  fiole: [12, 11, (g) => g.motif(3, 1, ['...uvvvu..', '....FvF...', '....FvF...', '....FvF...', '...FFvFF..', '..FFvFFFF.', '.FBvBBBBBF', '.BBvBBYBBB', 'BBvBBBBBBD', 'BBBBYBBBDD', 'BBBBBBBBDD', '.BBBBBDDD.'])],
  vapeur: [13, 11, (g) => g.motif(0, 3, ['.......qq.......', '.......MM.......', '.......MM.......', '....uuuuuuu.....', '....uSuSuSu.....', '.f.uuuuuuuuuu.v.', 'MMMMMMMMMMMMMMMM', '.MMMMMMMMMMMMMM.', '..XXXXXXXXXXXX..', '.F.vF..Fv..F.vF.'])],
  train: [14, 11, (g) => g.motif(1, 5, ['OOOOO..qq...', '.uSu...qq.OO', '.uSuMMMMMMM.', '.MMMxMMMxMMM', 'MMMMMMMMMMMY', 'XXXXXXXXXXXX', 'qvq.qvq.qvqO', '.q...q...q..'])],
  trainFace: [15, 11, (g) => g.motif(4, 3, ['..OOOO..', '..qqqq..', '.MMMMMM.', '.MSuuSM.', '.MMMMMM.', 'xMMYYMMx', 'xMMYYMMx', 'XXXXXXXX', 'OOOOOOOO', 'q.q..q.q'])],
  flammes: [6, 10, (g) => g.motif(5, 5, ['..Y..', '.YvY.', 'OYYYO', '.OOO.'])],
};

export function dessinerDecor(planche) {
  for (const [c, r, f] of Object.values(DECOR)) f(planche.case(c, r));
}
