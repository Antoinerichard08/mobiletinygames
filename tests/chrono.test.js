import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { creerChrono, dureeTexte, noterRecord } from '../src/core/chrono.js';
import { viderMemoire } from '../src/core/stockage.js';

beforeEach(viderMemoire);

test('le chrono reprend une partie là où elle en était et s’arrête', () => {
  let t = 1000;
  const c = creerChrono(() => t);
  c.demarrer(5000);
  t += 2000;
  assert.equal(c.valeur(), 7000);
  assert.equal(c.fin(), 7000);
  t += 9000;
  assert.equal(c.valeur(), 7000, 'le temps ne court plus après la fin');
  c.demarrer(0);
  t += 300;
  assert.equal(c.valeur(), 300);
});

test('les durées se lisent facilement', () => {
  assert.equal(dureeTexte(400), '1 s');
  assert.equal(dureeTexte(42000), '42 s');
  assert.equal(dureeTexte(754000), '12 min 34');
  assert.equal(dureeTexte(3720000), '1 h 02');
});

test('un record n’est « nouveau » que s’il en bat un autre', () => {
  assert.deepEqual(noterRecord('x', 100), { meilleur: 100, nouveau: false });
  assert.deepEqual(noterRecord('x', 120), { meilleur: 100, nouveau: false });
  assert.deepEqual(noterRecord('x', 80), { meilleur: 80, nouveau: true });
  assert.deepEqual(noterRecord('y', 500), { meilleur: 500, nouveau: false });
});
