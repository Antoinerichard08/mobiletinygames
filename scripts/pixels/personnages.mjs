// Le grand phare (assets/ile/phare.png : onze étapes de 32 × 64) et Rose, la guide (rose.png : six visages de 32 × 32).
import { Planche } from './outils.mjs';

/** Étape 0 : une ruine. Étape 8 : le phare rallumé, dans son jardin. 9 : à l'électricité. 10 : le phare des étoiles. */
export function dessinerPhare() {
  const p = new Planche(11, 1, 32, 64);
  for (let n = 0; n <= 10; n++) {
    const g = p.case(n, 0);
    // le socle de rochers
    g.ellipse(16, 58, 13, 4.6, 'q').ellipse(16, 57, 12, 4, 'o').ellipse(17, 56, 10.5, 3.2, 'p');
    const h = [6, 9, 16, 23, 30, 37, 37, 37, 37, 37, 37][n], solide = n >= 1;
    // la tour : elle se resserre vers le haut, avec une bande rouge sur deux
    for (let j = 0; j < h; j++) {
      const demi = 6.5 - (j / 37) * 2.4, y = 56 - j;
      const bande = n >= 5 && Math.floor(j / 7) % 2 === 1;
      for (let x = Math.ceil(16 - demi); x <= Math.floor(15 + demi); x++) {
        const u = (x - (16 - demi)) / (demi * 2); // 0 : à l'ombre, 1 : au soleil
        if (!solide && (x * 3 + j * 5) % 7 < 2 + j) continue; // la ruine est ébréchée
        const mur = n < 5 ? (u < 0.25 ? 'n' : u < 0.7 ? 'l' : 'a') : (u < 0.25 ? 'V' : u < 0.7 ? 'u' : 'v');
        g.point(x, y, bande ? (u < 0.25 ? 'X' : u < 0.7 ? 'M' : '#dd6a4c') : mur);
        if (n < 5 && (x + (j % 4 < 2 ? 0 : 3)) % 6 === 0 && j % 2) g.point(x, y, 'n');
      }
    }
    if (n >= 1) { g.rect(15, 52, 3, 5, 'g').rect(15, 51, 3, 1, 'f'); }
    if (n >= 3) g.rect(16, 40, 1, 2, 'g');
    if (n >= 5) g.rect(16, 26, 1, 2, 'g');
    const haut = 56 - h;
    if (n === 0) g.motif(3, 54, ['..ll...', '.lnnl..', 'pnnpol.']).motif(23, 55, ['.ll..', 'lnnl.', 'npoo.']).point(8, 52, 'd').point(9, 51, 'H').point(22, 53, 'H');
    if (n >= 1 && n <= 4) { // l'échafaudage
      for (const x of [7, 24]) g.rect(x, haut - 2, 1, 58 - haut, 'i');
      for (let y = haut + 1; y < 56; y += 7) g.rect(7, y, 18, 1, 'y');
      g.rect(24, haut - 6, 1, 5, 'f').rect(19, haut - 6, 6, 1, 'f').rect(19, haut - 5, 1, 3, 'V').rect(18, haut - 2, 3, 2, 'l');
    }
    if (n >= 5) { // la galerie
      g.rect(10, haut, 12, 1, 'q').rect(10, haut - 3, 12, 1, 'q');
      for (let x = 10; x < 22; x += 2) g.rect(x, haut - 3, 1, 3, 'q');
    }
    if (n >= 6) { // la lanterne
      const feu = n >= 7;
      g.rect(12, haut - 9, 8, 9, feu ? 'Y' : '#9fb4c6').rect(13, haut - 8, 6, 6, feu ? '#fff3b0' : '#c7d6e2');
      if (feu) g.rect(15, haut - 7, 2, 4, 'v');
      for (const x of [12, 15, 19]) g.rect(x, haut - 9, 1, 7, feu ? 'O' : 'q');
      g.rect(10, haut - 3, 12, 1, 'q'); for (let x = 10; x < 22; x += 2) g.rect(x, haut - 3, 1, 3, 'q');
      const t = n >= 8 ? ['O', 'Y', '#fff3b0'] : ['X', 'M', '#dd6a4c'];
      [[14, 4], [13, 6], [12, 8], [11, 10]].forEach(([x, l], j) => { g.rect(x, haut - 13 + j, l, 1, t[1]).rect(x, haut - 13 + j, Math.ceil(l / 4), 1, t[0]).rect(x + l - 2, haut - 13 + j, 1, 1, t[2]); });
      g.rect(15, haut - 15, 2, 2, n >= 8 ? 'O' : 'q');
    }
    if (n >= 7) { // la maison du gardien
      g.rect(23, 52, 7, 5, 'u').rect(29, 52, 1, 5, 'v').rect(22, 49, 9, 1, 'k').rect(22, 50, 9, 2, 'k').rect(22, 51, 9, 1, 'm').rect(25, 54, 2, 3, 'g').point(28, 54, 'Y');
    }
    if (n >= 8) { // le jardin et les fanions
      for (let i = 0; i < 12; i++) g.point(2 + i, 57 + ((i * 5) % 3), ['R', 'Y', 'v', 'M', 'P'][i % 5]).point(2 + i, 58 + ((i * 5) % 3), 'H');
      for (let i = 0; i < 11; i++) g.point(20 + i, haut + 2 + Math.round(i * 2.6), 'g').point(20 + i, haut + 3 + Math.round(i * 2.6), ['x', 'Y', 'S', 'R'][i % 4]);
      for (let i = 0; i < 10; i++) g.point(11 - i, haut + 2 + Math.round(i * 3), 'g').point(11 - i, haut + 3 + Math.round(i * 3), ['Y', 'x', 'R', 'S'][i % 4]);
    }
    if (n >= 9) { // l'électricité : une lampe blanche, des ampoules le long des galeries, une ligne jusqu'à la maison
      g.rect(13, haut - 8, 6, 6, '#ffffff').rect(14, haut - 9, 4, 1, '#d6f2ff'); for (const x of [12, 19]) g.rect(x, haut - 8, 1, 6, '#58c7e0');
      for (let x = 10; x < 22; x += 2) g.point(x, haut + 1, '#fff3b0'); for (let j = 8; j < 34; j += 5) g.point(16, haut + j, '#fff3b0');
      g.rect(3, 44, 1, 12, 'f').rect(1, 45, 5, 1, 'f').point(1, 44, 'v').point(5, 44, 'v'); g.point(6, 46, 'V').point(7, 47, 'V').point(8, 47, 'V').point(9, 46, 'V');
    }
    if (n === 10) { // l'ère des étoiles : un anneau doré, une étoile au sommet, des panneaux solaires
      g.rect(8, haut - 5, 2, 1, 'Y').rect(22, haut - 5, 2, 1, 'Y').rect(7, haut - 4, 2, 1, 'O').rect(23, haut - 4, 2, 1, 'O').rect(8, haut - 3, 2, 1, 'O').rect(22, haut - 3, 2, 1, 'O');
      if (haut >= 0) g.motif(13, 0, ['...Y..', '..YY..', 'YYvvYY', '.YvvY.', '.YYYY.', 'YO..OY']); for (let i = 0; i < 7; i++) g.point(23 + i, 49, i % 3 === 2 ? '#7fa3c7' : 'S').point(23 + i, 50, i % 3 === 2 ? '#7fa3c7' : 'E');
    }
  }
  p.ecrire('phare.png');
}

const PEAU = '#eab08f', OMBRE = '#d08a6c', JOUE = '#e58a86', CHEVEUX = '#e9e4da', CHEVEUX2 = '#c9c1b4', CHEVEUX3 = '#a89f92';
/** Rose : chignon blanc, lunettes rondes, châle rose. Visages : 0 calme, 1 parle, 2 cligne, 3 rit, 4 montre du doigt, 5 étonnée. */
export function dessinerRose() {
  const p = new Planche(6, 1, 32, 32);
  for (let n = 0; n < 6; n++) {
    const g = p.case(n, 0);
    // le chignon et la masse de cheveux
    g.ellipse(16, 4.5, 4.6, 4, CHEVEUX3).ellipse(16.4, 4.2, 4, 3.4, CHEVEUX).rect(13, 5, 6, 1, CHEVEUX2);
    g.rect(12, 7, 9, 1, '#c25686');
    g.ellipse(16, 14, 10.4, 8.6, CHEVEUX3).ellipse(16.3, 13.6, 9.8, 8.2, CHEVEUX);
    for (const [x, y] of [[9, 9], [12, 8], [20, 8], [23, 10], [7, 13], [24, 14]]) g.rect(x, y, 1, 3, CHEVEUX2);
    // épaules, robe et châle
    g.ellipse(16, 32, 12.6, 7.6, '#8a2f5a').ellipse(16.5, 32.2, 11.6, 7, '#c25686');
    g.motif(11, 24, ['f........f', 'pf......fp', '.pf....fp.', '..pf..fp..', '...pffp...', '....pp....'], { f: '#f8dfe8', p: '#e3a9c1' });
    g.rect(14, 23, 5, 3, OMBRE); // le cou
    // le visage
    g.ellipse(16, 16, 7.6, 8.4, OMBRE).ellipse(16.4, 15.7, 7.2, 8, PEAU);
    g.ellipse(16, 9, 7, 2.6, CHEVEUX).rect(9, 10, 2, 4, CHEVEUX).rect(22, 10, 2, 4, CHEVEUX2); // la frange
    g.rect(10, 18, 3, 2, JOUE).rect(20, 18, 3, 2, JOUE);
    // les lunettes et les yeux
    for (const x of [10, 17]) {
      g.motif(x, 13, ['.www.', 'wvvvw', 'wvvvw', 'wvvvw', '.www.'], { w: '#8a5a2b', v: '#ffffff' });
      if (n === 2) g.rect(x + 1, 14, 3, 3, PEAU).rect(x + 1, 15, 3, 1, '#533d21');
      else if (n === 3) g.rect(x + 1, 14, 3, 3, PEAU).point(x + 1, 16, '#533d21').point(x + 2, 15, '#533d21').point(x + 3, 16, '#533d21');
      else if (n === 5) g.rect(x + 2, 14, 1, 3, '#533d21').point(x + 3, 15, '#533d21');
      else g.rect(x + 2, 14, 1, 2, '#3f6f9f').point(x + 2, 15, '#2a2420').point(x + 3, 15, '#2a2420').point(x + 3, 14, '#3f6f9f');
    }
    g.rect(15, 15, 2, 1, '#8a5a2b').rect(15, 18, 2, 1, OMBRE).point(17, 17, OMBRE);
    // la bouche
    if (n === 1 || n === 4) g.rect(14, 20, 5, 1, '#a83c3c').rect(15, 21, 3, 1, '#a83c3c').rect(15, 20, 3, 1, '#ffffff');
    else if (n === 3) g.rect(13, 20, 7, 1, '#a83c3c').rect(14, 21, 5, 1, '#8c2a1c').rect(14, 20, 5, 1, '#ffffff').rect(15, 22, 3, 1, '#d9768f');
    else if (n === 5) g.rect(15, 20, 3, 3, '#8c2a1c').rect(16, 21, 1, 1, '#d9768f');
    else g.point(13, 20, '#a83c3c').rect(14, 21, 5, 1, '#a83c3c').point(19, 20, '#a83c3c');
    g.point(8, 18, 'Y').point(24, 18, 'Y'); // les boucles d'oreilles
    g.motif(15, 28, ['.Y.', 'YOY', '.Y.']); // la broche
    if (n === 4) g.rect(22, 25, 5, 4, PEAU).rect(27, 25, 5, 2, PEAU).rect(22, 28, 5, 1, OMBRE).rect(27, 27, 2, 1, OMBRE).rect(23, 24, 2, 1, PEAU).rect(18, 25, 4, 5, '#8a2f5a').rect(21, 25, 1, 5, '#f8dfe8'); // la main montre le côté
    if (n === 3) for (const [x, y] of [[3, 6], [28, 4], [29, 12], [2, 14]]) g.motif(x - 1, y - 1, ['.Y.', 'YvY', '.Y.']);
  }
  p.ecrire('rose.png');
}
