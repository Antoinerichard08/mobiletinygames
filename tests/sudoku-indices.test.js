// Les indices expliqués : le chiffre annoncé est toujours le bon, et l'explication est vraie.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aleaGraine } from '../src/core/outils.js';
import { NIVEAUX, UNITES, VOISINS, genererGrille, expliquer, unitesFinies } from '../src/games/sudoku/moteur.js';

test('27 unités de 9 cases différentes', () => {
  assert.equal(UNITES.length, 27);
  for (const u of UNITES) assert.equal(new Set(u.cases).size, 9);
});

test('chaque indice expliqué est juste, sur des grilles de tous les niveaux', () => {
  for (const [n, niveau] of Object.keys(NIVEAUX).entries()) {
    for (let k = 0; k < 4; k++) {
      const { grille, solution } = genererGrille(NIVEAUX[niveau], aleaGraine(100 * n + k));
      const g = grille.slice();
      for (let e; (e = expliquer(g)); ) {
        assert.equal(g[e.i], 0);
        assert.equal(e.d, solution[e.i]);
        if (e.genre === 'seul') assert.equal(new Set(e.cases.map((i) => g[i])).size, 8);
        else {
          assert.ok(e.cases.includes(e.i));
          const places = e.cases.filter((i) => !g[i] && !VOISINS[i].some((j) => g[j] === e.d));
          assert.deepEqual(places, [e.i], 'une seule place dans l’unité');
        }
        g[e.i] = e.d;
      }
      if (niveau === 'facile') assert.deepEqual(g, solution, 'une grille facile se finit avec les indices expliqués');
    }
  }
});

test('la case choisie est expliquée en priorité, et une grille pleine n’a pas d’indice', () => {
  const { grille, solution } = genererGrille(NIVEAUX.facile, aleaGraine(7));
  const g = solution.slice();
  g[10] = 0;
  g[70] = 0;
  assert.equal(expliquer(g, 70).i, 70);
  assert.equal(expliquer(g, 10).i, 10);
  assert.equal(expliquer(solution), null);
  assert.ok(expliquer(grille));
});

test('unitesFinies ne compte que les rangées complètes et sans doublon', () => {
  const { solution } = genererGrille(NIVEAUX.facile, aleaGraine(9));
  assert.equal(unitesFinies(solution, 40).length, 3);
  const g = solution.slice();
  g[36] = 0; // même ligne que la case 40
  assert.deepEqual(unitesFinies(g, 40).map((u) => u.genre).sort(), ['carre', 'colonne']);
  g[36] = solution[37];
  assert.equal(unitesFinies(g, 40).length, 2);
});
