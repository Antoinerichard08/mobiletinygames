// Les collections de la nature (rangées 15 à 17 de sprites.png) : poissons, papillons, fleurs et légumes. Voir src/ile/nature.js.
const LILAS = '#c3b0ec', PALE = '#f6c9d4';
/** Un poisson qui nage vers la droite. */
function poisson(g, { cx = 8.5, cy = 8, rx = 5.2, ry = 3, dos, flanc, ventre, nageoire = dos, raies = null, points = null, queue = 3 }) {
  for (let i = 0; i <= queue; i++) g.rect(cx - rx - queue + i, cy - queue + i, 1.4, Math.max(1, 2 * (queue - i)), nageoire);
  g.ellipse(cx - 0.5, cy - ry + 0.3, rx * 0.45, 1.8, nageoire).ellipse(cx, cy + ry - 0.2, rx * 0.25, 1.3, nageoire);
  g.ellipse(cx, cy, rx, ry, dos).ellipse(cx, cy + 0.6, rx * 0.95, ry * 0.78, flanc).ellipse(cx + 0.3, cy + ry * 0.55, rx * 0.72, ry * 0.42, ventre);
  if (raies) for (let x = Math.round(cx - rx * 0.6); x < cx + rx * 0.45; x += 2) for (let y = 0; y < 16; y++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 0.8 && y < cy + ry * 0.3) g.point(x, y, raies);
  if (points) for (const [x, y] of [[-3, -1], [-1, 0], [1, -1], [-2, 1], [0, -2], [2, 1]]) g.point(cx + x, cy + y, points);
  const ox = Math.round(cx + rx * 0.55), oy = Math.round(cy - ry * 0.3);
  g.point(ox, oy, 'K').point(ox + 1, oy, 'v');
}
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
  // ---------- Les poissons ----------
  sardine: [0, 15, (g) => poisson(g, { rx: 5.6, ry: 2, dos: 'S', flanc: '#a9c4d8', ventre: 'v', points: 'E' })],
  maquereau: [1, 15, (g) => poisson(g, { rx: 6, ry: 2.4, cx: 9, dos: '#2f7a8a', flanc: '#7fc0c0', ventre: 'v', raies: 'E' })],
  dorade: [2, 15, (g) => poisson(g, { rx: 5, ry: 4, dos: '#c9785a', flanc: '#f0a58a', ventre: '#ffe3d0', nageoire: 'M' })],
  bar: [3, 15, (g) => poisson(g, { rx: 6, ry: 2.9, cx: 9, dos: 'n', flanc: '#b7bcae', ventre: 'v', nageoire: 'p' })],
  hareng: [4, 15, (g) => poisson(g, { rx: 5.4, ry: 2.3, dos: '#3b6fa8', flanc: 'F', ventre: 'v', nageoire: 'S' })],
  sole: [5, 15, (g) => { g.ellipse(7.5, 8.5, 6.6, 4.4, 'e').ellipse(8, 8.4, 5.4, 3.2, 'y').rect(0, 7, 2, 4, 'e'); for (const [x, y] of [[4, 7], [6, 10], [8, 7], [9, 10], [5, 9]]) g.point(x, y, 'z'); g.point(11, 6, 'K').point(11, 9, 'K').point(12, 6, 'v').point(12, 9, 'v'); }],
  crabe: [6, 15, (g) => g.motif(1, 3, ['.xx........xx.', 'x..M......M..x', 'xx.M.v..v.M.xx', '.xx..K..K..xx.', '..x.xxxxxx.x..', '..xxxxxOxxxx..', '.xxOxxxxxxxxM.', '.xxxxxxxOxxxM.', '..xxxxxxxxMM..', '.x.xMMMMMM.M..', 'x..x.x..M.M.M.'])],
  etoilemer: [7, 15, (g) => g.motif(1, 1, ['......OO......', '......OYO.....', '.....OYYO.....', '.....OYvO.....', 'OOOOOYYYOOOOO.', 'OYYvYYYYYvYYO.', '.OOYYYvYYYOO..', '...OYYYYYO....', '...OYvYvYO....', '..OYYYYYYYO...', '..OYvOOOvYO...', '.OYYO...OYYO..', '.OOO.....OOO..'], { O: '#e0702a', Y: '#f5a04a', v: '#ffd9a0' })],
  hippocampe: [8, 15, (g) => g.motif(4, 0, ['..O.O....', '..OYYO...', '.OYKYYYY.', '.OYYYYOO.', '..OYY....', '..OYYY...', '.OYYvY...', 'OOYvvY...', '.OYYvY...', '..OYYY...', '...OYY...', '....OY...', '.O..OY...', 'O.O.OY...', 'O..OO....', '.OO......'])],
  pieuvre: [9, 15, (g) => g.motif(1, 1, ['....RRRRR.....', '...RRRRRRR....', '..RRvRRRRRP...', '..RRRRRRRRP...', '..RvKRRvKRP...', '..RvKRRvKRP...', '..RRRRRRRPP...', '...RRPPRRP....', '..RRRRRRRRP...', '.RR.RR.RP.PP..', 'RR..RR.RP..PP.', 'R..RR...RP..P.', 'RR.R.....P.PP.'])],
  lune: [10, 15, (g) => { g.ellipse(7.5, 8, 5.6, 5, 'n').ellipse(8, 8, 4.8, 4.2, '#b9c0c8').ellipse(8.8, 9, 3.4, 2.6, '#dfe4e8'); g.motif(5, 0, ['.nn', 'nn.', 'nnn']).motif(5, 13, ['nnn', 'nn.', '.nn']).rect(1, 5, 2, 7, 'n').point(10, 6, 'K').point(11, 6, 'v').point(13, 8, 'n').rect(5, 8, 2, 1, 'n'); }],
  carpe: [11, 15, (g) => { poisson(g, { rx: 5.6, ry: 3.5, dos: 'z', flanc: 'y', ventre: '#f2d9a0', nageoire: 'e', points: 'e' }); g.point(14, 10, 'e').point(14, 11, 'e'); }],
  truite: [12, 15, (g) => poisson(g, { rx: 6, ry: 2.6, cx: 9, dos: '#6f8a4a', flanc: '#c9c98a', ventre: PALE, points: 'M', nageoire: '#8a7a4a' })],
  brochet: [13, 15, (g) => { poisson(g, { rx: 6, ry: 2, cx: 8.5, dos: 'h', flanc: '#8fae5a', ventre: '#e8e5c0', raies: 'r', nageoire: 'd' }); g.rect(13, 7, 3, 2, 'h').rect(13, 8, 3, 1, '#8fae5a'); }],
  perche: [14, 15, (g) => poisson(g, { rx: 5.2, ry: 3.3, dos: '#7a9a3a', flanc: '#b8c85a', ventre: 'v', raies: 'b', nageoire: 'x' })],
  koi: [15, 15, (g) => { poisson(g, { rx: 5.4, ry: 3, dos: 'u', flanc: 'v', ventre: 'v', nageoire: '#f0a58a' }); g.ellipse(6.5, 7, 1.9, 1.6, 'x').ellipse(10, 6.6, 1.6, 1.2, 'x').point(8, 9, 'x').point(5, 9, 'O'); }],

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
