// L'île ne tourne pas : un seul sens, choisi en l'ouvrant, quoi qu'on fasse du téléphone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { quartEcran, creerBoussole, coucher, recoucher, redresser } from '../src/ile/orientation.js';

test('l’angle de la page, en quarts de tour', () => {
  assert.equal(quartEcran({ orientation: 0 }), 0);
  assert.equal(quartEcran({ orientation: 90 }), 1);
  assert.equal(quartEcran({ orientation: -90 }), 3);
  assert.equal(quartEcran({ orientation: 180 }), 2);
  assert.equal(quartEcran({ screen: { orientation: { angle: 270 } } }), 3);
  assert.equal(quartEcran({}), 0);
});

test('le téléphone tourne la page : la scène ne bouge pas par rapport à lui', () => {
  // (droit, écran) : toutes les façons de tenir un téléphone, à partir de chaque façon d'ouvrir l'île
  const poses = [[true, 0], [false, 1], [true, 2], [false, 3]];
  for (const depart of poses) {
    const b = creerBoussole(), q0 = b.quarts(...depart), fixe = (q0 + depart[1]) % 4;
    assert.equal(q0, depart[0] ? 1 : 0, 'à l’ouverture : à l’horizontale');
    for (const a of poses) for (const c of poses) for (const p of [a, c]) assert.equal((b.quarts(...p) + p[1]) % 4, fixe);
  }
});

test('l’angle et la taille n’arrivent pas ensemble : toujours à l’horizontale', () => {
  const b = creerBoussole();
  assert.equal(b.quarts(true, 0), 1);
  assert.equal(b.quarts(true, 1), 1, 'l’angle d’abord : rien ne bouge');
  assert.equal(b.quarts(false, 1), 0, 'puis la taille');
  assert.equal(b.quarts(false, 3), 2);
  assert.equal(b.quarts(false, 0), 2, 'encore l’ancienne taille : rien ne bouge');
  assert.equal(b.quarts(true, 0), 1);
  // sur un ordinateur, l'angle ne change jamais : une fenêtre étroite se joue couchée elle aussi
  const o = creerBoussole();
  assert.deepEqual([[false, 0], [true, 0], [false, 0]].map((x) => o.quarts(...x)), [0, 1, 0]);
});

test('le verrou : un seul sens, sans jamais en changer', async () => {
  const demandes = [], essai = (type, refus = false) => { demandes.length = 0; globalThis.screen = { orientation: { type, lock: async (s) => { demandes.push(s); if (refus) throw new Error('non'); }, unlock: () => demandes.push('libre') } }; };
  essai('portrait-primary');
  assert.equal(await coucher(), true);
  recoucher();
  redresser();
  recoucher();
  assert.deepEqual(demandes, ['landscape-primary', 'landscape-primary', 'libre']);
  essai('landscape-secondary');
  assert.equal(await coucher(), true);
  assert.deepEqual(demandes, ['landscape-secondary'], 'déjà couché : il reste comme il est');
  essai('portrait-primary', true);
  assert.equal(await coucher(), false);
  recoucher();
  assert.deepEqual(demandes, ['landscape-primary'], 'refusé : on n’insiste pas');
  delete globalThis.screen;
});
