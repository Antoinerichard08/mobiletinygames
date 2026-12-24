// Les décorations vues d'un autre côté (vues.png), dans l'ordre de src/ile/vues.js : le banc de côté et de dos, le vélo de face…
// Une vue sans dessin ici est celle de sprites.png dans un miroir.
import { Planche, trait } from './outils.mjs';
import { VUES, CASES_VUES, COLS_VUES, NB_VUES } from '../../src/ile/vues.js';
import { S } from '../../src/core/tuiles.js';
import { VARIANTES } from './noel.mjs';

const fleur = (g, x, y, c, coeur = 'Y') => g.point(x, y - 1, c).point(x - 1, y, c).point(x + 1, y, c).point(x, y + 1, c).point(x, y, coeur);
const pneu = (g, y, h) => g.rect(7, y, 2, h, 'q').rect(8, y + 1, 1, h - 2, 'n');

const VUES_DESSINS = {
  ...VARIANTES,
  banc: {
    e: (g) => g.motif(4, 1, ['f......', 'yffff..', 'ye...f.', 'yeytyt.', 'yeytyt.', 'yeytyt.', 'yeytyt.', 'yeytyt.', 'yeytyt.', 'yffffff', 'yeytytf', 'ffzzzzf', 'f.....f', 'f.....f']),
    n: (g) => g.motif(2, 4, ['f..........j', 'fyyyyyyyyyyj', 'fttttttttttj', 'f..........j', 'fyyyyyyyyyyj', 'fttttttttttj', 'fzzzzzzzzzzj', 'f..........j', 'f..........j', 'f..........j']),
  },
  velo: {
    s: (g) => { // il arrive vers nous : la roue, le garde-boue, le panier de fleurs, le guidon
      pneu(g, 9, 7); g.rect(6, 9, 1, 4, 'M').rect(9, 9, 1, 4, 'x').rect(7, 8, 2, 2, 'x');
      trait(g, 2, 4, 6, 3, 'n').rect(9, 3, 3, 1, 'n').point(12, 4, 'n').rect(1, 4, 2, 1, 'f').rect(12, 4, 3, 1, 'f').rect(1, 5, 1, 1, 'f').rect(14, 5, 1, 1, 'f');
      g.motif(4, 4, ['eyyyyyye', 'etytytye', '.ytytyt.', '.eeeeee.']); fleur(g, 5, 2, 'R'); fleur(g, 8, 1, 'v'); fleur(g, 10, 3, 'R'); g.point(7, 3, 'H').point(4, 3, 'H').point(9, 8, 'Y').point(6, 8, 'Y');
    },
    n: (g) => { // il s'en va : la selle, le garde-boue rouge et son feu
      pneu(g, 8, 8); g.rect(6, 7, 1, 5, 'M').rect(9, 7, 1, 5, 'x').rect(7, 7, 2, 4, 'x').rect(7, 10, 2, 1, 'Y');
      g.rect(3, 2, 10, 1, 'n').rect(1, 2, 3, 1, 'f').rect(12, 2, 3, 1, 'f').point(1, 3, 'f').point(14, 3, 'f').rect(7, 2, 2, 3, 'M');
      g.rect(5, 4, 6, 2, 'f').rect(6, 4, 4, 1, 'j').rect(7, 6, 2, 1, 'n');
    },
  },
  auto: {
    s: (g) => g.motif(1, 2, ['...SSSSSSSS...', '..SFFFFFFFFE..', '..SFFvFFFFFE..', '.SFFvFFFFFFFE.', '.SSSSSSSSSSSE.', 'SSSBSSSSSBSSSE', 'SYYSSSSSSSSYYE', 'SYvSVuuuuVSYvE', 'SSSSVuuuuVSSSE', 'VVVVVVVVVVVVVV', '.qqq......qqq.', '.qnq......qnq.']),
    n: (g) => g.motif(1, 2, ['...SSSSSSSS...', '..SSFFFFFFSE..', '..SSFvFFFFSE..', '.SSSFFFFFFSSE.', '.SSSSSSSSSSSE.', 'SSBBBBBBBBSSSE', 'SxxSSSSSSSSxxE', 'SxxSSuuuuSSxxE', 'SSSSSuuuuSSSSE', 'VVVVVVVVVVVVVV', '.qqq......qqq.', '.qnq......qnq.']),
  },
  transat: {
    s: (g) => g.motif(3, 1, ['fuuuuuuuuf', 'fuuuuuuuuf', 'fSSSSSSSSf', 'fSSSSSSSSf', 'fuuuuuuuuf', 'fSSSSSSSSf', 'fEEEEEEEEf', 'fuuuuuuuuf', 'fSSSSSSSSf', 'fSSSSSSSSf', 'fuuuuuuuuf', 'ffffffffff', 'f........f', 'f........f'], { S: '#5b8be6', E: '#4672c4' }),
    n: (g) => g.motif(3, 2, ['ffffffffff', 'fVVVVVVVVf', 'fSSSSSSSSf', 'fSSSSSSSSf', 'fVVVVVVVVf', 'fVVVVVVVVf', 'fSSSSSSSSf', 'ffffffffff', 'fj......jf', 'f.j....j.f', 'f..j..j..f', 'f........f'], { S: '#4672c4' }),
  },
  charrette: {
    s: (g) => { g.motif(3, 6, ['eyyyyyyyye', 'ztttttttte', 'zyyyyyyyye', 'ztttttttte', 'zzzzzzzzzz', '..f....f..', '..f....f..']); for (const x of [1, 13]) g.rect(x, 7, 2, 8, 'f').rect(x + (x > 8 ? 0 : 1), 8, 1, 6, 'j').point(x + (x > 8 ? 1 : 0), 11, 'O'); for (const [x, y, c, k] of [[4, 5, 'R'], [7, 3, 'v'], [10, 4, 'P'], [12, 5, 'R'], [6, 6, 'Y', 'M'], [9, 6, 'v']]) { g.point(x - 1, y + 1, 'd').point(x + 1, y + 1, 'H').point(x, y + 2, 'd'); fleur(g, x, y, c, k); } },
  },
  barque: {
    n: (g) => g.motif(3, 0, ['....ee....', '...eyye...', '..eyxxye..', '..exttxe..', '.exttttxe.', '.eyyyyyye.', '.exzzzzxe.', 'fexttttxef', '.exttttxe.', '.eyyyyyye.', '.exzzzzxe.', '..exttxe..', '..eyxxye..', '...eyye...', '..FFeeFF..', '...FFFF...']),
  },
};

export function dessinerVues(sprites) {
  const planche = new Planche(COLS_VUES, Math.ceil(NB_VUES / COLS_VUES));
  const miroir = (de, vers) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const p = de.lire(x, y); if (p[3]) vers.point(15 - x, y, p.slice(0, 3), p[3]); } };
  for (const [type, vues] of Object.entries(VUES)) {
    vues.forEach((vers, i) => { if (i && VUES_DESSINS[type]?.[vers]) VUES_DESSINS[type][vers](planche.case(...CASES_VUES[type][i])); });
    const oppose = { e: 'o', o: 'e', ve: 'vo', vo: 've' };
    vues.forEach((vers, i) => { // le profil qui manque : l'autre, retourné
      if (!i || VUES_DESSINS[type]?.[vers]) return;
      const j = vues.indexOf(oppose[vers]);
      miroir(j ? planche.case(...CASES_VUES[type][j]) : sprites.case(...S.decor[type]), planche.case(...CASES_VUES[type][i]));
    });
  }
  planche.ecrire('vues.png');
}
