// Les copies automatiques : lesquelles garder, et quand il n'y a encore rien à garder.
import test from 'node:test';
import assert from 'node:assert/strict';
import { aGarder, rienDeJoue } from '../src/core/gardien.js';

const JOUR = 864e5, maintenant = new Date(2026, 11, 24, 18).getTime();

test('une année de copies : peu de place, mais de quoi remonter un mois', () => {
  let copies = [];
  for (let j = 365; j >= 0; j--) for (let h = 0; h < 5; h++) {
    const t = maintenant - j * JOUR - (4 - h) * 36e5;
    copies.push({ t, total: 1000 - j });
    const garde = aGarder(copies, t);
    copies = copies.filter((c) => garde.has(c.t));
    assert.ok(garde.has(t), 'la neuve reste');
    assert.ok(copies.length <= 16, `${copies.length} copies`);
  }
  const ages = copies.map((c) => Math.round((maintenant - c.t) / JOUR));
  for (let j = 0; j < 7; j++) assert.ok(ages.includes(j), `il y a ${j} jour(s)`);
  assert.ok(Math.max(...ages) >= 21, 'et plusieurs semaines');
});

test('la partie la plus avancée n’est jamais jetée', () => {
  const vieille = { t: maintenant - 200 * JOUR, total: 9000 };
  const copies = [vieille, ...Array.from({ length: 40 }, (_, j) => ({ t: maintenant - j * JOUR, total: 12 }))];
  assert.ok(aGarder(copies, maintenant).has(vieille.t));
});

test('rien de joué : pas de copie', () => {
  const texte = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, JSON.stringify(v)]));
  assert.equal(rienDeJoue({}), true);
  assert.equal(rienDeJoue(texte({ etoiles: { solde: 0, total: 0 }, visites: ['accueil'], ile: { iles: [{ cases: {} }] } })), true);
  assert.equal(rienDeJoue({ etoiles: '{abîmé' }), true);
  assert.equal(rienDeJoue(texte({ etoiles: { solde: 0, total: 3 } })), false);
  assert.equal(rienDeJoue(texte({ victoires: { dames: 1 } })), false);
  assert.equal(rienDeJoue(texte({ ile: { iles: [{ cases: {} }, { cases: { '1,1': { type: 'maison' } } }] } })), false);
});
