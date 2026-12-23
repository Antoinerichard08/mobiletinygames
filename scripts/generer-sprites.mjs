// Dessine toutes les planches de l'île (npm run sprites) :
//   sprites.png      villageois animés, animaux, chantiers, décor (cases de 16 px, 16 colonnes × 11 rangées)
//   batiments*.png   les bâtiments, leurs cinq niveaux, leurs variantes de toits et leur neige (scripts/pixels/batiments.mjs)
//   chemin.png, eau.png, haie.png…   les raccords (scripts/pixels/raccords.mjs)
//   phare.png, rose.png   le grand phare et le portrait de Rose (scripts/pixels/personnages.mjs)
// Tout est dans la palette de « Tiny Islands » (Majadroid, CC0) ; les outils viennent de « Tiny Town » (Kenney, CC0).
// L'emplacement de chaque dessin est repris dans src/core/tuiles.js.
import { join } from 'node:path';
import { lirePng } from './png.mjs';
import { Planche, RACINE } from './pixels/outils.mjs';
import { dessinerBatiments } from './pixels/batiments.mjs';
import { dessinerRaccords } from './pixels/raccords.mjs';
import { dessinerDecor } from './pixels/decor.mjs';
import { dessinerPhare, dessinerRose } from './pixels/personnages.mjs';

const kenney = lirePng(join(RACINE, 'design/kenney-tiny-town.png'));
const planche = new Planche(16, 11);
const point = (c, r, x, y, couleur, alpha) => planche.case(c, r).point(x, y, couleur, alpha);
const motif = (c, r, x, y, lignes, palette) => planche.case(c, r).motif(x, y, lignes, palette);
const ellipse = (c, r, ...e) => planche.case(c, r).ellipse(...e);

// ---------- Villageois (5 variantes × 7 images), d'après le petit habitant de Tiny Islands ----------
const JAMBES = {
  ecartees: ['.PPQ.', '.P.Q.', '.P.Q.', '.F.F.'],
  serrees: ['.PPQ.', '..PQ.', '..PQ.', '..FF.'],
};
const CORPS = {
  normal: ['..HH...', '.HSS...', '.HSS...', 'CCLLO..', 'CMLLO..', 'CMMMO..', 'SPPQK..'],
  outilHaut: ['..HH.A.', '.HSS.AA', '.HSS.T.', 'CCLLLS.', 'CMLLO..', 'CMMMO..', '.PPQ...'],
  outilBas: ['..HH...', '.HSS...', '.HSS...', 'CCLLO..', 'CMLLLS.', 'CMMMOT.', '.PPQ.AA'],
  charge: ['..HHBB.', '.HSSBB.', '.HSSBB.', 'CCLLS..', 'CMLLO..', 'CMMMO..', 'SPPQ...'],
};
const VARIANTES = [
  { C: '#293d20', L: '#ccc285', M: '#827c55', O: '#1b2715', H: '#592a14' }, // forestier (l'habitant d'origine)
  { C: '#8c2a1c', L: '#e8c9a0', M: '#b5452f', O: '#3a110b', H: '#3b2416' }, // bûcheron
  { C: '#9b6f12', L: '#f2e2a8', M: '#c99a2e', O: '#4a3408', H: '#c8952c', long: true }, // paysanne
  { C: '#26407a', L: '#c9d6ee', M: '#4a69b0', O: '#101c38', H: '#8a8a8a' }, // maçon aux cheveux gris
  { C: '#8a2f5a', L: '#f3d0dc', M: '#c25686', O: '#3d1226', H: '#d9d2c8', long: true }, // promeneuse aux cheveux blancs
];
const COMMUN = { S: '#e08a6c', K: '#b46e55', P: '#23290f', Q: '#171b0a', F: '#150800', T: '#714114', A: '#a7adb2', B: '#a65d25' };
const IMAGES = [
  ['normal', 'serrees'], ['normal', 'ecartees'], ['normal', 'serrees'],
  ['outilHaut', 'ecartees'], ['outilBas', 'serrees'], ['charge', 'ecartees'], ['charge', 'serrees'],
];
VARIANTES.forEach((v, rang) => {
  const pal = { ...COMMUN, ...v };
  IMAGES.forEach(([corps, jambes], col) => {
    const haut = col === 2 ? 1 : 0; // petit rebond pendant la marche
    motif(col, rang, 5, 4 + haut, CORPS[corps], pal);
    if (v.long) motif(col, rang, 5, 6 + haut, ['H', 'H'], pal); // cheveux longs dans le dos
    motif(col, rang, 5, 11 + haut, JAMBES[jambes].slice(0, 4 - haut), pal);
  });
});

// ---------- Animaux (rangée 5) ----------
const MOUTON = { W: '#f4f1e8', w: '#cfc8b8', D: '#3c3633', d: '#5d5450', G: '#2a2420' };
const corpsMouton = ['..wwww...', '.wWWWWwDD', 'wWWWWWWDd', '.wWWWWw..'];
motif(0, 5, 3, 7, [...corpsMouton, '..G..G...', '..G..G...'], MOUTON);
motif(1, 5, 3, 7, [...corpsMouton, '.G..G....', '..G..G...'], MOUTON);
const POULE = { W: '#f7f3ea', w: '#d8cfbe', R: '#d4302a', O: '#e8a23a', Y: '#d79a2b' };
motif(2, 5, 5, 8, ['...R..', '..WWO.', 'wWWW..', '.wWW..', '..Y...', '..YY..'], POULE);
motif(3, 5, 5, 9, ['......', 'wWWW..', '.wWWWR', '..WWO.', '..Y...', '..YY..'], POULE);
const MOUETTE = { W: '#ffffff', w: '#c9d2dc', g: '#7d8794' };
motif(4, 5, 4, 5, ['g......g', '.w....w.', '..wWWw..', '....W...'], MOUETTE);
motif(5, 5, 4, 6, ['........', 'gwwWWwwg', '...WW...'], MOUETTE);

// bouteille à la mer (le trésor qui s'échoue sur la plage), sur fond transparent
const BOUTEILLE = { k: '#a65d25', K: '#714114', g: '#1f5e3a', G: '#3fa36b', h: '#9fe0b4', W: '#f4ead2', w: '#d9c9a0' };
motif(6, 5, 2, 2, [
  '..........Kk',
  '.........Kkk',
  '........gGG.',
  '.......gGhGg',
  '......gGWWGg',
  '.....gGWwWg.',
  '....gGWWwg..',
  '...gGhWWg...',
  '..gGGGGg....',
  '..gGGGg.....',
  '...ggg......',
], BOUTEILLE);

// broussailles qui repoussent sur l'herbe (rangée 5, colonne 7) : trois petits buissons, à l'échelle des pins de Tiny Islands
for (const [cx, cy, r] of [[5, 10, 2.6], [10.5, 8.5, 2.9], [8, 12.2, 2.2]]) {
  ellipse(7, 5, cx, cy + 0.8, r + 0.6, r * 0.55, '#1c4a12'); // ombre
  ellipse(7, 5, cx, cy, r + 0.5, r + 0.3, '#16380d'); // contour
  ellipse(7, 5, cx, cy, r, r - 0.2, '#2f7a22');
  ellipse(7, 5, cx - r * 0.25, cy - r * 0.3, r * 0.55, r * 0.45, '#56a83a');
}
point(7, 5, 9, 7, '#e85d5d'); point(7, 5, 4, 9, '#f2c94c'); // deux baies

// une pièce de puzzle (icône des récoltes et du compteur), sur fond transparent (rangée 5, colonne 12) :
// un carré, un ergot rond en haut et à droite, une encoche à gauche, contour sombre et reflet
{
  const dans = (x, y) => {
    const carre = x >= 2.5 && x <= 11.5 && y >= 3.5 && y <= 12.5;
    const ergotHaut = Math.hypot(x - 7, y - 2.6) <= 2.1;
    const ergotDroit = Math.hypot(x - 12.6, y - 8) <= 2.1;
    const encoche = Math.hypot(x - 2.6, y - 8) <= 1.9;
    return (carre || ergotHaut || ergotDroit) && !encoche;
  };
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    if (!dans(x + 0.5, y + 0.5)) continue;
    const bord = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !dans(x + dx + 0.5, y + dy + 0.5));
    const ombre = !bord && !dans(x + 1.5, y + 1.5); // juste au-dessus du contour, en bas à droite
    const reflet = !bord && !ombre && !dans(x - 0.5, y - 0.5); // juste sous le contour, en haut à gauche
    point(12, 5, x, y, bord ? '#5a3a00' : ombre ? '#d88a00' : reflet ? '#ffe9a0' : '#ffc21a');
  }
}

// ---------- Terrains et chantiers sur l'herbe (rangée 6) ----------
const BOIS = { t: '#714114', T: '#a65d25', c: '#c8772c', s: '#593411' };
function terreBattue(c, r) {
  for (let y = 6; y <= 13; y++) for (let x = 2; x <= 13; x++) point(c, r, x, y, (x === 2 || x === 13 || y === 6 || y === 13) ? '#714114' : '#a65d25');
}
// chantier 1 : terrain délimité, quatre piquets
terreBattue(0, 6);
for (const [x, y] of [[2, 5], [13, 5], [2, 12], [13, 12]]) motif(0, 6, x, y - 1, ['c', 'c', 't'], BOIS);
motif(0, 6, 4, 9, ['ccc', 'tTT'], BOIS);
// chantier 2 : échafaudage
terreBattue(1, 6);
for (const x of [3, 12]) for (let y = 2; y <= 13; y++) point(1, 6, x, y, '#8b5a2b');
for (const y of [5, 9]) for (let x = 3; x <= 12; x++) point(1, 6, x, y, '#c8772c');
for (let k = 0; k < 6; k++) point(1, 6, 4 + k, 12 - k, '#c8772c');
// chantier 3 : charpente et début de toit
terreBattue(2, 6);
for (const x of [3, 12]) for (let y = 5; y <= 13; y++) point(2, 6, x, y, '#8b5a2b');
for (let x = 3; x <= 12; x++) point(2, 6, x, 9, '#c8772c');
for (let k = 0; k <= 5; k++) { point(2, 6, 3 + k, 5 - Math.floor(k * 0.8), '#b5452f'); point(2, 6, 12 - k, 5 - Math.floor(k * 0.8), '#b5452f'); }
for (let x = 5; x <= 10; x++) for (let y = 3; y <= 4; y++) if (x % 2) point(2, 6, x, y, '#d0573e');
// souche
ellipse(3, 6, 8, 10, 3.5, 2.6, '#714114'); ellipse(3, 6, 8, 9.2, 3, 1.8, '#c8a070'); ellipse(3, 6, 8, 9.2, 1.4, 0.8, '#a67c4f');
motif(3, 6, 3, 11, ['t........t'], BOIS);
// gravats
for (const [x, y, rx] of [[5, 9, 2.2], [10, 10, 2.6], [7, 12, 1.8], [11, 6, 1.6]]) { ellipse(4, 6, x, y, rx, rx * 0.8, '#6f7468'); ellipse(4, 6, x - 0.4, y - 0.5, rx * 0.6, rx * 0.4, '#b7bcae'); }
// étang
ellipse(5, 6, 8, 8.5, 6.6, 5.4, '#ffffff'); ellipse(5, 6, 8, 8.5, 6, 4.8, '#4f86ea'); ellipse(5, 6, 8, 8, 5.4, 4.1, '#639bff');
motif(5, 6, 6, 7, ['.ww..', '...ww'], { w: '#a9c8ff' });
// fleurs (deux variantes)
function fleurs(c, r, couleurs, positions) {
    positions.forEach(([x, y], k) => {
    const p = couleurs[k % couleurs.length];
    point(c, r, x, y + 2, '#1f5e10'); point(c, r, x, y + 1, '#1f5e10');
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) point(c, r, x + dx, y + dy, p);
    point(c, r, x, y, '#f2c94c');
  });
}
fleurs(6, 6, ['#ffffff', '#f28cb1', '#ffffff'], [[4, 4], [11, 5], [7, 9], [3, 11], [12, 11], [9, 13]]);
fleurs(11, 6, ['#e85d5d', '#f2c94c', '#b98ef2'], [[5, 5], [10, 4], [8, 9], [4, 12], [12, 10]]);
// jeunes plants : trois pousses de pins
for (const [x, y] of [[3, 7], [10, 5], [7, 10]]) motif(7, 6, x, y, ['.H.', 'bHd', 'bdd', '.f.']);

// ---------- Décor (rangées 7 à 10) et outils ----------
dessinerDecor(planche);
[[7, 10], [7, 9], [11, 9], [8, 9], [10, 8], [10, 10]].forEach(([kc, kr], k) => planche.case(8 + k, 7).copier(kc * 16, kr * 16, 16, 16, 0, 0, null, kenney));
// une étoile (récoltes des maisons de jeux)
motif(7, 10, 2, 2, ['.....OO.....', '.....YO.....', '....YYYO....', 'OYYYYYYYYYOO', '.OYvvYYYYOO.', '..OYvYYYYO..', '..OYYYYYYO..', '.OYYYYYYYOO.', '.OYYOOOYYOO.', 'OYYO....OYOO', 'OOO......OOO']);
planche.ecrire('sprites.png');

dessinerBatiments();
dessinerRaccords();
dessinerPhare();
dessinerRose();
