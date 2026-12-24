// Tourner et décaler les décorations.
import test from 'node:test';
import assert from 'node:assert/strict';
import { etatVide, DECORS, cle, deplacer, passeEncore, auBord, beauteIle, retirer } from '../src/ile/regles.js';
import { VUES, MODELES, CASES_VUES, NB_VUES, COLS_VUES, vueDe, tourner, decaler, peutTourner, peutDecaler } from '../src/ile/vues.js';
import { imageCase, morceaux } from '../src/ile/peintre.js';
import { S } from '../src/core/tuiles.js';
import { lirePng } from '../scripts/png.mjs';
import { RACINE } from '../scripts/fichiers-appli.mjs';
import { join } from 'node:path';

function terrain(cases) {
  const e = etatVide(), ile = e.iles[0];
  Object.assign(ile, { cases: {}, terrain: {}, travaux: {}, terre: {}, ext: { x0: 0, y0: 0, x1: 8, y1: 8 } });
  for (let y = 0; y <= 8; y++) for (let x = 0; x <= 8; x++) ile.terre[cle(x, y)] = 1;
  for (const [k, v] of Object.entries(cases)) { const [type, sous] = v.split('/'); ile.cases[k] = { type, niveau: 1, chantier: null, ...(sous ? { sous } : {}) }; }
  return { e, ile };
}

test('chaque vue a son dessin, et chaque décoration qui tourne existe', () => {
  const im = lirePng(join(RACINE, 'assets/ile/vues.png')), vues = new Set();
  assert.equal(im.w, COLS_VUES * 16);
  for (const [type, liste] of Object.entries(VUES)) {
    assert.ok(DECORS[type] && S.decor[type], type);
    liste.forEach((_, i) => {
      if (!i) return;
      const [c, r] = CASES_VUES[type][i];
      vues.add(`${c},${r}`);
      let n = 0;
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (im.px[((r * 16 + y) * im.w + c * 16 + x) * 4 + 3]) n++;
      assert.ok(n > 20, `${type}, vue ${i} : ${n} pixels`);
    });
  }
  assert.equal(vues.size, NB_VUES);
});

test('un banc fait un tour complet et revient de face ; un chemin ne tourne pas', () => {
  const { ile } = terrain({ '4,4': 'banc', '1,1': 'chemin', '2,2': 'nain' });
  const vus = [];
  for (let i = 0; i < 4; i++) { vus.push(vueDe(ile, 4, 4)); assert.ok(tourner(ile, '4,4')); }
  assert.deepEqual(vus, [0, 1, 2, 3]);
  assert.equal(vueDe(ile, 4, 4), 0);
  assert.equal(tourner(ile, '1,1'), false);
  assert.ok(tourner(ile, '2,2') && vueDe(ile, 2, 2) === 1 && tourner(ile, '2,2') && vueDe(ile, 2, 2) === 0);
  assert.ok(!peutTourner('chemin') && !peutDecaler('haie') && !peutDecaler('nenuphars') && !peutDecaler('arche') && peutDecaler('statue'));
});

test('sans qu’on y touche, un banc regarde le chemin et une voiture le suit', () => {
  const { ile } = terrain({ '3,2': 'chemin', '3,3': 'chemin', '3,4': 'auto/chemin', '3,5': 'chemin', '2,3': 'banc', '4,3': 'banc', '3,1': 'chemin' });
  const vers = (x, y) => VUES[ile.cases[cle(x, y)].type][vueDe(ile, x, y)];
  assert.equal(vers(2, 3), 'e');
  assert.equal(vers(4, 3), 'o');
  assert.equal(vers(3, 4), 's');
});

test('deux sapins décorés voisins ne se ressemblent pas, et on choisit le sien', () => {
  const { ile } = terrain({ '3,3': 'noel', '4,3': 'noel', '3,4': 'noel', '4,4': 'noel', '2,3': 'noel' });
  const v = (x, y) => vueDe(ile, x, y);
  for (const [x, y] of [[4, 3], [2, 3], [3, 4]]) assert.notEqual(v(3, 3), v(x, y));
  assert.equal(new Set([v(3, 3), v(4, 3), v(3, 4), v(4, 4)]).size, 4);
  const avant = v(3, 3);
  tourner(ile, '3,3');
  assert.equal(v(3, 3), (avant + 1) % 4);
  for (const t of MODELES) assert.equal(VUES[t].length, 4);
});

test('décaler : cinq places, puis on recommence ; sur un chemin on passe à côté, sauf si la décoration reste au milieu', () => {
  const { e, ile } = terrain({ '3,2': 'chemin', '3,3': 'statue/chemin', '3,4': 'chemin', '6,6': 'nain' });
  const places = new Set(), avant = beauteIle(ile);
  for (let i = 0; i < 5; i++) { decaler(ile, '6,6'); places.add(JSON.stringify(auBord(ile, 6, 6))); }
  assert.equal(places.size, 5);
  assert.equal(auBord(ile, 6, 6), null);
  assert.equal(beauteIle(ile), avant);
  assert.equal(passeEncore(ile, 3, 3), false);
  decaler(ile, '3,3');
  assert.equal(passeEncore(ile, 3, 3), true);
  // la vue et la place suivent la décoration quand on la déplace, et partent avec elle
  tourner(ile, '6,6'); decaler(ile, '6,6');
  assert.ok(deplacer(e, 0, '6,6', 7, 7).ok);
  assert.deepEqual([ile.cases['7,7'].sens, ile.cases['7,7'].cale], [1, 'o']);
  retirer(e, 0, 3, 3);
  assert.deepEqual(ile.cases['3,3'], { type: 'chemin', niveau: 1, chantier: null });
});

test('l’image dessinée est la bonne vue, à la bonne place', () => {
  const { ile } = terrain({ '4,4': 'banc' });
  tourner(ile, '4,4'); decaler(ile, '4,4');
  const dessins = [];
  morceaux(imageCase(ile, 4, 4, 0), (...a) => dessins.push(a));
  const [c, r] = CASES_VUES.banc[1];
  assert.deepEqual(dessins, [['vues', c * 16, r * 16, 16, 16, -5, 0]]);
});
