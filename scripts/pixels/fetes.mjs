// Les cadeaux des fêtes (rangées 9 et 10 de sprites.png) : chacun ne se gagne que pendant la sienne (voir src/ile/fetes.js).
const BLEU = '#2f5fc4', BLEUC = '#5b8be6';

export const traineau = (g, couleurs) => g.motif(0, 1, ['....YY..........', '..MMMYYSSS......', '..MvMMMSFS.R....', '.HHYHHPPYPPvR...', '.HHYHHPPYPPRR...', '.YYYYYPPYPP...M.', '.HHYHHPPYPP..MM.', 'M...........MMX.', 'MMMMMMMMMMMMMMX.', 'XMMYMMYMMYMMMX..', '.XMMMMMMMMMMX...', '..f...f...f...O.', '..f...f...f..OO.', 'OOOOOOOOOOOOOO..'], couleurs);

export const FETES = {
  // Nouvel An : trois fusées dans leur caisse, et des étincelles
  fusees: [10, 9, (g) => g.motif(1, 0, ['..Y.....v.....', '.YvY...v.Y....', '..Y..x..v..S..', '....xxx...SSS.', '.P..uMu...uSu.', 'PPP.uuV...uVV.', 'uPu.MMX...SSE.', 'uVV.uuV...uVV.', 'PPL.uuV...uVV.', 'uVV..e.....e..', '.e...e.....e..', 'eyyyyyyyyyyyye', 'etyttyttyttyte', 'eyyyyyyyyyyyye', 'zttttttttttttz'])],
  // Saint-Valentin : un cœur de roses sur son socle
  coeur: [11, 9, (g) => g.motif(1, 1, ['..RRR....RRR..', '.RvRMR..RRRMR.', 'RvRRRRRRRMRRRP', 'RRRMRRvRRRRRRP', 'RMRRRRRRRRvRPP', '.RRRvRRMRRRPP.', '..RRRRRRRRPP..', '...RMRRRvPP...', '....RRRRPP....', '.....RRPP.....', '..H...PP..H...', '.dHd..fj.dHd..', '..uuuuuuuuuu..', '..VVVVVVVVVV..'])],
  // Pâques : un lapin en chocolat, un ruban, trois œufs
  lapin: [12, 9, (g) => g.motif(2, 0, ['..1.....1...', '.121...121..', '.121...121..', '.121...121..', '..11...11...', '..1111111...', '.111111122..', '.1v11v1122..', '.111R11122..', '..RRRRRRR...', '.111YR11122.', '1111111112233', '1111111112233', '.11.1111.223', 'H1YYH111SS1H', 'dYvYdHdSvSdH'].map((l) => l.slice(0, 13)), { 1: '#a8663a', 2: '#87482a', 3: '#6b3820' })],
  cloche: [13, 9, (g) => g.motif(1, 0, ['...RR....RR...', '..RvRR..RRvR..', '...RRRRRRRR...', '.....RYYR.....', '....OYvYYO....', '...OYvYYYYO...', '...OYvYYYYO...', '..OOYvYYYYOO..', '..OYYvYYYYYO..', '..RRRRRRRRRR..', '..OYvYYYYYYO..', '.OOYvYYYYYYOO.', '.OYYYYYYYYYYO.', 'OOOOOOOOOOOOOO', '.....tyyt.....', '......yy......'])],
  // 1er mai : du muguet dans son pot
  muguet: [14, 9, (g) => g.motif(1, 0, ['.....H........', '..vv.Hvv......', '..vVHH.vV..d..', '....H.vv..dH..', '.vv.HHvV.dHH..', '.vVHH.H..dHH..', 'd...H.Hvvdd...', 'dH.vvHHvVdH...', 'ddHvVH.H.dH...', '.dH..HHHddH...', '.ddH.HH.dH....', '..ddHHHddH....', '..aaaaaaaaaa..', '..wkaaaaaaaw..', '...waaaaaaw...', '...wwwwwwww...'])],
  // Fête des mères : un grand bouquet, et une balancelle
  bouquet: [15, 9, (g) => g.motif(1, 0, ['....RR..YY....', '.vvRvvRYvvY...', 'vYvRvvRYvvYPP.', 'vvv.RR.dYYPvvP', '.RRd.MMd..PvvP', 'RvvRMvvMvvdPP.', 'RvvRMvvvYv.H..', '.RRHdMMvvvHd..', '..dHFFFFFFd...', '...FFvFFvFF...', '....FFFFBF....', '....RRRRRR....', '...RFRRRRFR...', '....FFvFBF....', '...FFFvFFBF...', '...FFFFFFBB...'])],
  balancelle: [8, 10, (g) => g.motif(0, 1, ['.RRuuRRuuRRuuRR.', 'RRRuuRRuuRRuuRRR', 'u.f.RR.uu.RR.f.u', '..f..........f..', '..f.V......V.f..', '..f.V......V.f..', '..f.V......V.f..', '..f.yyyyyyyy.f..', '..f.RvRRvRRv.f..', '..f.yyyyyyyy.f..', '..f.vRvvRvvR.f..', '.ff.yyyyyyyy.ff.', '.f...........jf.', 'ff............ff'])],
  // Fête de la musique : un gramophone, et ses notes
  gramophone: [9, 10, (g) => g.motif(0, 0, ['.SS......OOOO...', '.S.S...OOYYYYO..', '.S....OYYYYvvYO.', 'SS...OYYYOOYvYO.', 'SS...OYYOEEOvYO.', '.....OYYOEEOYYO.', '..PP..OYYOOYYO..', '..P...OOYYYYO...', '..P..OYOOOOO....', '.PP..OO.........', '.....OY..K......', '..qqqqqqqqqqq...', '.eyyyyyyyyyyye..', '.eytyytyytyyteO.', '.eyyyyyyyyyyyeO.', '.zzzzzzzzzzzzz..'])],
  // 14 juillet : le mât tricolore, et les lampions du bal
  fanions: [10, 10, (g) => g.motif(0, 0, ['.YY.............', '.YO.............', '.ef1111uuuuMMM..', '.ef1111uuuuMMMM.', '.ef2111uuuuMMMX.', '.ef2211uuuuMMXX.', '.ef2211VuuuMMXX.', '.ef.221VVuuuMX..', '.ef.....VVu.....', '.ef.............', '.ef.............', '.ef.R..Y..R.....', '.efR.vY.vR.v....', 'dHdHdHdHdHdHd...', 'uuuuuuuuuuuuu...', 'VVVVVVVVVVVVV...'], { 1: BLEUC, 2: BLEU })],
  lampions: [11, 10, (g) => g.motif(0, 1, ['f..............f', 'fjj..........jjf', 'j..jjj....jjj..j', 'f...x.jjjj.1...f', 'f..xxx.uu.111..f', 'f..xYx.YuuY11..f', 'f..xYxuYYu1Y1..f', 'f..xxx.uYu111..f', 'f...x..uu..1...f', 'f...Y..Y...Y...f', 'f..............f', 'f..............f', 'j..............j', 'j.d..........d.j', 'dHdd........dHdd'], { 1: BLEUC })],
  // Halloween : un petit fantôme, un chaudron
  fantome: [12, 10, (g) => g.motif(2, 1, ['....vvvv....', '..vvvvvvVV..', '.vvvvvvvvVV.', '.vvEEvEEvVV.', '.vvEEvEEvVV.', '.vRvvvvvRVV.', '.vvvEEvvvVV.', 'vvvvEEvvvVVV', 'vvvvvvvvvVVV', '.vvvvvvvvVV.', '.vvvvvvvvVV.', '.vvvvvvvvVV.', '.vv.vvv.VV..', '..v..v...V..'])],
  chaudron: [13, 10, (g) => g.motif(1, 0, ['....1.....2...', '.......1......', '...2..121..1..', '......1.1.....', '..1121221121..', '.121v2112v121.', '4444444444444.', '.45333333334..', '453v333333334.', '4533333333334.', '4533333333334.', '.45333333334..', '.y4444444444y.', 'M.yxy4444yxy..', '.xYxOyMyOxYxM.', '..xOYxxxYOx...'], { 1: '#8fd05a', 2: '#c6f08a', 3: '#5c6478', 4: '#464d60', 5: '#8790a6' })],
  // Noël : un traîneau plein, et une pile de cadeaux (les autres sont dans noel.mjs)
  traineau: [14, 10, (g) => traineau(g)],
  cadeaux: [15, 10, (g) => g.motif(1, 0, ['.....Y..Y.....', '......YY......', '....SSYYSS....', '....SFYYSE....', '....SSYYSE....', '..vMMYYMMv....', '...vMvvMv.....', '..MMMvvMMX.Y.Y', '..MMMvvMMX..Y.', '..vvvvvvvvHHYH', '..MMMvvMMXHHYH', 'P.PMMvvMMXYYYY', '.PuuuPuuuVHHYd', '.uuuuPuuuVHHYd', '.PPPPPPPPPHHYd', '.uuuuPuuuVHHYd'])],
};

export function dessinerFetes(planche) {
  for (const [c, r, f] of Object.values(FETES)) f(planche.case(c, r));
}
