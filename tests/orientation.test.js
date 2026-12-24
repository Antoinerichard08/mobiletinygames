// Le sens de l'écran sur l'île : fixé dès que le téléphone est couché, retourné seulement si on le tient vraiment à l'envers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { aplomb, creerVeilleur } from '../src/ile/orientation.js';

const regarder = (v, sens, droit, de, a) => { let r = null; for (let t = de; t <= a; t += 150) r = v.regarder(sens, droit, t) || r; return r; };

test('aplomb : droit, à l’envers, à plat', () => {
  assert.ok(aplomb(9.8, 0, 90) > 0.95);  // haut du téléphone à gauche
  assert.ok(aplomb(9.8, 0, 270) < -0.95);
  assert.ok(aplomb(-9.8, 0, 270) > 0.95);
  assert.ok(Math.abs(aplomb(0.2, 0.3, 90)) < 0.1);
});

test('encore tenu droit : rien n’est fixé, le téléphone choisit son sens', () => {
  assert.equal(regarder(creerVeilleur(), 'landscape-primary', 0.1, 0, 5000), null);
});

test('couché, le sens est fixé ; un mouvement ou une table ne le retourne pas', () => {
  const v = creerVeilleur();
  assert.equal(regarder(v, 'landscape-primary', 0.8, 0, 900), 'landscape-primary');
  assert.equal(regarder(v, 'landscape-primary', 0, 1000, 9000), null, 'posé à plat');
  assert.equal(regarder(v, 'landscape-primary', -0.9, 9100, 9900), null, 'juste un geste');
  assert.equal(regarder(v, 'landscape-primary', 0.9, 10000, 10300), null);
  assert.equal(regarder(v, 'landscape-primary', -0.9, 10400, 12200), 'landscape-secondary', 'vraiment tenu dans l’autre sens');
  assert.equal(regarder(v, 'landscape-secondary', 0.9, 12300, 15000), null);
});
