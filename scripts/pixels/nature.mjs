// Le matériel de pêche (rangée 15 de sprites.png) et les collections de la nature (16 et 17) : papillons, fleurs et légumes.
// Règles : src/ile/nature.js. Les poissons ont leur planche : poissons.mjs.
const LILAS = '#c3b0ec', PALE = '#f6c9d4';
/** Un papillon ailes ouvertes. haut et bas : [bord, aile, tache]. */
function papillon(g, [b1, a1, t1], [b2, a2, t2], { queue = false, oeil = null } = {}) {
  const H = ['.11...', '1221..', '12331.', '122331', '.12221', '..1221', '...111'], B = ['...444', '..4551', '.45665', '.45665', '.4555.', '..44..'];
  const pal = { 1: b1, 2: a1, 3: t1, 4: b2, 5: a2, 6: t2 };
  for (const [lignes, y0] of [[H, 1], [B, 8]]) lignes.forEach((l, j) => [...l].forEach((c, i) => { if (c !== '.') g.point(1 + i, y0 + j, pal[c]).point(14 - i, y0 + j, pal[c]); }));
  if (oeil) for (const x of [3, 12]) g.point(x, 4, oeil).point(x, 10, oeil);
  if (queue) g.point(4, 14, b2).point(11, 14, b2).point(4, 15, b2).point(11, 15, b2);
  g.rect(7, 4, 2, 9, 'f').rect(8, 4, 1, 9, 'j').point(6, 2, 'f').point(9, 2, 'f').point(7, 3, 'f').point(8, 3, 'f').point(5, 1, 'f').point(10, 1, 'f');
}
const tige = (g, y, feuilles = true) => { g.rect(8, y, 1, 16 - y, 'd'); if (feuilles) g.motif(4, 11, ['H...', 'dHH.', '.ddd']).motif(9, 10, ['...H', '.HHd', 'ddd.']); };

export const NATURE = {
  // ---------- La pêche : son décor et son matériel (les poissons sont dans poissons.mjs) ----------
  trophee: [0, 15, (g) => { g.rect(4, 13, 8, 3, 'p').rect(5, 13, 7, 2, 'n').rect(5, 10, 6, 3, 'n').rect(6, 10, 5, 3, 'l').rect(6, 11, 4, 1, 'Y'); g.ellipse(8, 5.2, 5.4, 3.4, 's').ellipse(8.3, 4.8, 4.6, 2.6, 'O').ellipse(8.8, 4.2, 3.2, 1.6, 'Y'); g.motif(0, 2, ['O...', 'YO..', 'OYO.', 'OYO.', 'YO..', 'O...'], {}).point(9, 1, 'O').point(8, 1, 'O').point(7, 1, 's').point(8, 0, 'O').rect(7, 8, 2, 2, 's').point(11, 4, 'f').point(9, 3, 'v'); }],
  ponton: [1, 15, (g) => { for (let x = 0; x < 16; x += 4) g.rect(x, 0, 4, 5, (x / 4) % 2 ? 't' : 'y').rect(x, 0, 3, 1, '#e8b060').rect(x + 3, 0, 1, 5, 'e'); g.rect(0, 5, 16, 2, 'z').rect(0, 5, 16, 1, 'e'); }],
  pilotis: [2, 15, (g) => { g.rect(6, 0, 4, 16, 'z').rect(7, 0, 2, 16, 'e').rect(7, 0, 1, 16, 't'); for (const y of [4, 10]) g.rect(6, y, 4, 1, 'f'); g.point(6, 13, 'd').point(9, 7, 'd').point(8, 14, 'H'); }],
  algue1: [3, 15, (g) => g.motif(3, 1, ['....H.....', '...HH..H..', '...Hd..H..', 'H..Hd.HH..', 'HH..HdHd..', '.Hd.HdHd.H', '.Hd.HHd.HH', '.HHdHd..Hd', '..HdHd.HHd', '..HHHd.Hd.', '...HHdHHd.', '...HHdHd..', '....HHHd..', '....HHd...', '....Hdd...'])],
  algue2: [4, 15, (g) => g.motif(4, 0, ['..T.....', '..TT....', '.TTT....', '.TT..T..', '..TT.TT.', '..TT.TT.', '.TTT.TT.', '.TT..TT.', '.TTT.T..', '..TTTT..', '..TTTT..', '.TTTT...', '.TTT....', '..TTT...', '..TTT...', '..TTT...'], { T: '#4f9f8a' }).motif(5, 1, ['..e', '...', '..e', '...', '..e', '...', '.e.', '...', '..e', '...', '.e.'], { e: '#2f7a6a' })],
  corail: [5, 15, (g) => g.motif(1, 2, ['...R......R...', '..RR..R..RR...', '..RP..RR.RP.R.', 'R.RR..RP.RR.RR', 'RR.RR.RR.R.RRP', '.RP.RRRPRR.RP.', '.RRR.RRRR.RRP.', '..RRRRRPRRRP..', '....RRRRRPP...', '.....RRRPP....', '.....RRRP.....', '....RRRRPP....', '...PPPPPPPP...'], { R: '#ef7a6a', P: '#c4504a' })],
  roseau: [6, 15, (g) => g.motif(2, 0, ['..f.........', '.ff.....f...', '.ff....ff.H.', '.fj....ff.H.', '..H....fj.H.', '..H.H...H.H.', 'H.H.H...HH..', 'H.H.HH..HH..', 'HHH..H..HH.H', '.HH..Hd.Hd.H', '.HHd.HdHHdHH', '..Hd.HdHd.Hd', '..HdHHdHdHHd', '..HdHd.HdHd.', '..HHHdHHdHd.', '...dHddHddd.'])],
  coquillage: [7, 15, (g) => { g.ellipse(5.5, 13.6, 4, 3, 'M').ellipse(5.7, 13.2, 3.3, 2.4, '#f5a98a'); for (const x of [3, 5, 7]) g.rect(x, 11, 1, 4, 'M'); g.ellipse(12, 14, 2.6, 1.8, 'V').ellipse(12.2, 13.6, 2, 1.2, 'v').point(12, 14, 'l'); }],
  livre: [8, 15, (g) => { g.rect(2, 1, 12, 14, 'E').rect(3, 1, 11, 13, 'S').rect(2, 1, 2, 14, '#26426a').rect(4, 14, 10, 1, 'v').rect(4, 13, 10, 1, 'V'); g.rect(6, 4, 7, 6, '#9cc0e8'); g.ellipse(9.8, 7, 2.4, 1.7, 'O').motif(6, 5, ['O.', 'OO', 'OO', 'O.']).point(11, 6, 'f'); }],
  pecheur1: [9, 15, (g) => g.motif(0, 0, ['.....yyyyy......', '....yyyyyyy.....', '....MMMMMMM.....', '..tyyyyyyyyyt...', '.....ZSSSS......', '.....ZSSKSS.....', '.....ZSSSS......', '....TTTTT.......', '...TTTTTTTT.....', '...TTTTTTTTSS...', '...TTTTTT.......', '...ETTTTT.......', '...BBBBBBBB.....', '...BBBBBBBBB....', '........bBBB....', '.........ff.....'], { Z: '#b9b2a6', S: '#e8a888', B: '#4a69b0', b: '#35508c', T: '#d9688f', E: '#b04677', K: '#4a3428' })],
  pecheur2: [10, 15, (g) => g.motif(0, 0, ['...yyyyy........', '..yyyyyyy.......', '..MMMMMMM.......', 'tyyyyyyyyyt.....', '...ZSSSS........', '...ZSSKSS.......', '...ZSSSS..SS....', '...TTTTT.TT.....', '..TTTTTTTT......', '..TTTTTTT.......', '..TTTTTT........', '...ETTTTT.......', '...BBBBBBBB.....', '...BBBBBBBBB....', '........bBBB....', '.........ff.....'], { Z: '#b9b2a6', S: '#e8a888', B: '#4a69b0', b: '#35508c', T: '#d9688f', E: '#b04677', K: '#4a3428' })],
  nenuphar: [11, 15, (g) => { g.ellipse(6, 13.6, 5.6, 1.8, 'd').ellipse(6.3, 13.2, 5, 1.3, 'H').ellipse(13, 14.4, 2.8, 1.2, 'd').ellipse(13, 14.1, 2.2, 0.8, 'H'); g.motif(3, 8, ['..R...', 'R.RR.R', 'RRvvRR', '.RvYR.', '..RR..'], { R: '#ee8ab0', v: '#ffd6e2' }); }],
  rocher: [12, 15, (g) => { g.ellipse(6, 12, 5.8, 4.4, '#4f6478').ellipse(6.5, 11.4, 4.9, 3.5, '#6a8094').ellipse(7.2, 10.2, 3.2, 1.8, '#8aa0b2').ellipse(12.4, 14, 3.2, 2.4, '#4f6478').ellipse(12.7, 13.6, 2.5, 1.7, '#6a8094'); g.point(3, 9, 'H').point(4, 8, 'H').point(9, 13, 'H'); }],
  nuage: [13, 15, (g) => { g.ellipse(5, 10, 4.4, 3, 'v').ellipse(9, 8.4, 4.2, 4, 'v').ellipse(12, 10.4, 3.6, 2.6, 'v').rect(2, 11, 12, 2, '#e4eefc'); }],
  bouee: [14, 15, (g) => { g.motif(4, 1, ['...MM...', '...M....', '..vvv...', '..MMMM..', '.vvvvv..', '.MMMMMM.', '.MMMMMX.', 'vvvvvvvV', 'MMMMMMXX', '.MMMMXX.', '..zzzz..']); }],
  bulles: [15, 15, (g) => { for (const [x, y, k] of [[4, 12, 1.9], [10, 9, 2.5], [6, 4, 1.5]]) g.ellipse(x, y, k, k, 'F').ellipse(x + 0.3, y + 0.3, k - 0.8, k - 0.8, 'B', 160).point(x - 1, y - 1, 'v'); }],

  // ---------- Les papillons ----------
  citron: [0, 16, (g) => papillon(g, ['O', 'Y', '#ffe98a'], ['O', 'Y', '#f5a04a'])],
  aurore: [1, 16, (g) => papillon(g, ['#f5a04a', '#f5a04a', 'v'], ['V', 'v', '#b8d08a'])],
  pieride: [2, 16, (g) => papillon(g, ['n', 'v', 'v'], ['V', 'v', '#fff6d0'], { oeil: 'n' })],
  machaon: [3, 16, (g) => papillon(g, ['z', 'Y', '#ffe98a'], ['S', 'Y', 'x'], { queue: true })],
  tortue: [4, 16, (g) => papillon(g, ['z', '#e8702a', 'Y'], ['S', '#e8702a', 'z'])],
  azure: [5, 16, (g) => papillon(g, ['F', '#5b8be6', '#8fb4f5'], ['F', '#5b8be6', '#8fb4f5'])],
  paonjour: [6, 16, (g) => papillon(g, ['X', 'M', 'Y'], ['z', 'M', '#8fb4f5'], { oeil: 'S' })],
  vulcain: [7, 16, (g) => papillon(g, ['g', 'g', 'x'], ['x', 'g', 'g'], { oeil: 'v' })],
  belledame: [8, 16, (g) => papillon(g, ['z', '#f0a060', '#ffd0a0'], ['z', '#f0a060', 'E'])],
  flambe: [9, 16, (g) => papillon(g, ['z', '#fff0c0', 'z'], ['S', '#fff0c0', 'O'], { queue: true })],
  morio: [10, 16, (g) => papillon(g, ['#ffe98a', '#7a3a4a', '#7a3a4a'], ['#ffe98a', '#7a3a4a', '#8fb4f5'])],
  phalene: [11, 16, (g) => papillon(g, ['j', '#d9c0a0', '#f2e4cc'], ['j', '#d9c0a0', 'l'])],

  // ---------- Les fleurs ----------
  tulipe: [12, 16, (g) => { tige(g, 8); g.motif(4, 1, ['x...x...x', 'xx.xxx.xM', 'xxxxvxxxM', 'xxxvxxxMM', 'xxxvxxxMM', '.xxxxxMM.', '..xxxMM..']); }],
  jonquille: [13, 16, (g) => { tige(g, 9); g.motif(3, 1, ['...YY.YY...', '..YYY.YYY..', '.YYYOOOYYY.', '..YOfffOY..', '.YYOffeOYY.', '..YOOOOOY..', '..YYYYYYY..', '...YY.YY...'], { f: '#e0702a', e: '#f5a04a' }); }],
  pivoine: [14, 16, (g) => { tige(g, 9); g.ellipse(8.5, 5.5, 5, 4.6, 'P').ellipse(8.8, 5, 4.2, 3.8, 'R').ellipse(9.2, 4.4, 2.8, 2.4, PALE).motif(7, 3, ['.R.', 'R.R', '.RR']); }],
  tournesol: [15, 16, (g) => { tige(g, 9); g.ellipse(8.5, 5.5, 5.4, 5.2, 'O').ellipse(8.8, 5, 4.6, 4.4, 'Y').ellipse(8.5, 5.5, 2.6, 2.5, 'z').point(8, 5, 'e').point(9, 6, 'e').point(9, 4, 'e'); }],
  coquelicot: [0, 17, (g) => { tige(g, 8, false); g.point(9, 12, 'H').point(10, 11, 'H').point(7, 13, 'H').ellipse(8.5, 5, 5.2, 4, 'M').ellipse(9, 4.4, 4.4, 3.2, 'x').ellipse(8.5, 5.5, 1.6, 1.3, 'g').point(6, 3, '#ff7a5a').point(11, 3, '#ff7a5a'); }],
  lavandebrin: [1, 17, (g) => { for (const [x, y] of [[4, 4], [8, 1], [12, 3]]) { g.rect(x, y + 6, 1, 10 - y, 'd'); for (let j = 0; j < 4; j++) g.rect(x - 1, y + j * 2, 3, 1, 'L').point(x, y + j * 2 - 1, LILAS).point(x + 1, y + j * 2, 'P'); } g.motif(4, 13, ['H..H..H..', 'dH.dH.Hd.', '.dddddd..']); }],
  rosefleur: [2, 17, (g) => { tige(g, 9); g.ellipse(8.5, 5, 4.6, 4.4, 'X').ellipse(8.7, 4.7, 4, 3.8, 'M').motif(6, 2, ['.xxx.', 'xRRxx', 'xRxRx', '.xxRx', '..xx.']); }],
  chrysantheme: [3, 17, (g) => { tige(g, 9); for (let a = 0; a < 16; a++) for (let r = 2; r <= 5; r++) g.point(8 + Math.cos(a * Math.PI / 8) * r, 5 + Math.sin(a * Math.PI / 8) * r * 0.95, a % 2 ? '#e0702a' : '#f5a04a'); g.ellipse(8.5, 5.5, 2.4, 2.2, '#ffd08a').point(8, 5, 'O'); }],
  dahlia: [4, 17, (g) => { tige(g, 9); g.ellipse(8.5, 5.5, 5.2, 5, '#8a3f86').ellipse(8.7, 5.2, 4.2, 4, 'P').ellipse(8.7, 5, 2.8, 2.6, '#d98ac4').ellipse(8.6, 5, 1.3, 1.2, PALE); for (const [x, y] of [[4, 5], [6, 2], [11, 2], [13, 5], [11, 9], [6, 9]]) g.point(x, y, '#d98ac4'); }],
  cyclamen: [5, 17, (g) => g.motif(2, 0, ['...RR.RR....', '..RRPRRP....', '...RRRP..R..', '....RP..RRP.', '....XX.RRRP.', '....d...RP..', '.RR.d...XX..', 'RRRPd...d...', '.RP.d...d...', '.XX..d.d....', '..d..d.d....', '.HHHddddHHH.', 'HHVHHdHHVHHH', 'dHHVHHHVHHHd', '.ddHHHHHHdd.', '...dddddd...'])],
  perceneige: [6, 17, (g) => g.motif(2, 0, ['...ddd......', '..d...d.....', '.d....HH.dd.', '.d....vv.d.d', '.d...vvvvd.H', '.d...vvvvd.v', '.d...vHHvdvv', 'Hd....vv.dvv', 'Hd.......dHv', 'HHd.....dd..', '.Hd..H..d.H.', '.HHd.Hd.dHH.', '..HddHddd...', '..HHdddHH...', 'F..HdddH..F.', 'FFvvvvvvvFFF'])],
  rosenoel: [7, 17, (g) => { tige(g, 9); g.motif(3, 0, ['....vvv....', '.vvvvvvvvv.', 'vvvvvVvvvvv', 'vvvvYYYvvvv', '.vVYHHYYVv.', '.vvYHHHYvv.', 'vvvvYYYvvvv', 'vRvvvVvvvRv', '.vvvv.vvvv.', '..vv...vv..'], { R: PALE }); }],

  // ---------- Les légumes et les fruits ----------
  radis: [8, 17, (g) => g.motif(2, 0, ['....H..H....', '.HH.H.HH.H..', '..HHdHHdHH..', '...HddHdH...', '....dddd....', '...RRRRR....', '..RRvRRRP...', '..RvRRRRP...', '..RRRRRRP...', '...RRRRP....', '...uRRPu....', '....uuu.....', '.....u......', '......u.....'])],
  fraise: [9, 17, (g) => g.motif(2, 1, ['.....d......', '..H.dd.H....', '..HHdHHH.H..', '.HHxdHxHHH..', '..xxHxxxxx..', '.xxYxxxYxxM.', '.xvxxxxxxxM.', '.xxxYxxYxxM.', '..xxxxxxxM..', '..xYxxYxMM..', '...xxxxMM...', '....xYxM....', '.....xM.....'])],
  tomate: [10, 17, (g) => { g.ellipse(8, 9, 6.2, 5.4, 'M').ellipse(8.6, 8.5, 5.2, 4.6, 'x').ellipse(10.5, 6.8, 1.4, 1, '#ff9a80'); g.motif(4, 2, ['....d...', '....d...', 'H.HHdHH.', '.HHddHHH', '..H..H..']); }],
  carotte: [11, 17, (g) => g.motif(1, 0, ['.........H..H.', '.......H.HHHH.', '.......HHHdHHH', '........HddHH.', '.....OO.ddHHHH', '....OOYOOdH...', '...OOYOOOO....', '..OOYOeOOO....', '..OYOOOOO.....', '.OOOOOeO......', '.OeOOOO.......', 'OOOOOO........', 'OOeO..........', 'OO............'], { O: '#e8702a', Y: '#f5a04a', e: '#c4551a' })],
  aubergine: [12, 17, (g) => g.motif(2, 0, ['.........d..', '........dd..', '......HHdH..', '.....HHHHHH.', '.....PHPHPP.', '....PPPPPP2.', '...PPvPPPP2.', '..PPvPPPPP2.', '.PPvPPPPP22.', '.PPvPPPPP2..', 'PPPPPPPP22..', 'PPPPPPPP2...', '2PPPPPP22...', '.22PP222....', '...222......'], { P: '#7a4a9a', 2: '#5a3478', v: LILAS })],
  potiron: [13, 17, (g) => { g.ellipse(8, 9.5, 7.2, 5.6, '#c4551a').ellipse(8.4, 9, 6.2, 5, '#e8802a').ellipse(8, 9, 2, 5, '#f5a04a').ellipse(12.4, 9, 1.2, 3.8, '#f5a04a').ellipse(3.8, 9, 1, 3.6, '#f5a04a'); g.motif(6, 1, ['.dd.', '..dd', '.HdH', '..d.']); }],
  poireau: [14, 17, (g) => g.motif(2, 0, ['H..b...H..H.', 'HH.bb.HH.HH.', '.HHbbHHdHH..', '.dHHbHHdHd..', '..dHHHHHd...', '..ddHHHd....', '...dHHd.....', '...HHHH.....', '...uHHV.....', '...vuuV.....', '...vuuV.....', '...vuuV.....', '...vuuV.....', '...vvuV.....', '..j.vv.j....', '...j..j.....'])],
  chou: [15, 17, (g) => { g.ellipse(8, 9, 7, 6, 'd').ellipse(8.5, 8.6, 6, 5, 'H').ellipse(8.5, 8.4, 4.2, 3.8, '#8fc05a').ellipse(9, 8, 2.6, 2.4, '#b8dc82'); g.rect(8, 8, 1, 6, '#d8f0b0').point(6, 7, '#d8f0b0').point(5, 9, '#8fc05a').point(11, 6, '#d8f0b0').point(11, 10, 'H').point(3, 11, 'b').point(12, 12, 'b'); }],
};
export function dessinerNature(planche) {
  for (const [c, r, f] of Object.values(NATURE)) f(planche.case(c, r));
}
