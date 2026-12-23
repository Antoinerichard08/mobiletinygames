// La boutique aux pièces : des étoiles contre des pièces de puzzle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LOTS, etals, acheterLot, peutAcheter, demanderBoutique, boutiqueDemandee } from '../src/progression/boutique.js';
import { ajouterEtoiles, solde, ETOILES_PUZZLE } from '../src/core/etoiles.js';
import { soldePieces } from '../src/core/pieces.js';
import { TAILLES } from '../src/games/puzzle/moteur.js';
import { viderMemoire } from '../src/core/stockage.js';

test('boutique : un lot de chaque par jour, payé en étoiles', () => {
  viderMemoire();
  assert.equal(peutAcheter('2027-01-01'), false, 'sans étoiles, rien');
  assert.equal(acheterLot('sachet', '2027-01-01'), null);
  ajouterEtoiles(40);
  assert.deepEqual(etals('2027-01-01').map((l) => l.manque), [0, 0, 10]);
  assert.equal(acheterLot('sachet', '2027-01-01').pieces, 3);
  assert.equal(solde(), 31);
  assert.equal(soldePieces(), 3);
  assert.equal(acheterLot('sachet', '2027-01-01'), null, 'déjà vendu aujourd’hui');
  assert.equal(solde(), 31, 'et rien n’est débité');
  assert.equal(acheterLot('coffret', '2027-01-01'), null, 'trop cher');
  assert.ok(acheterLot('boite', '2027-01-01'));
  assert.deepEqual(etals('2027-01-01').map((l) => l.vendu), [true, true, false]);
  assert.deepEqual(etals('2027-01-02').map((l) => l.vendu), [false, false, false], 'le lendemain, les étals sont pleins');
  assert.equal(acheterLot('inconnu', '2027-01-02'), null);
});

test('boutique : plus le lot est grand, plus il est avantageux ; un tableau coûte toujours plus qu’il ne rapporte', () => {
  for (let i = 1; i < LOTS.length; i++) assert.ok(LOTS[i].prix / LOTS[i].pieces < LOTS[i - 1].prix / LOTS[i - 1].pieces);
  const meilleur = Math.min(...LOTS.map((l) => l.prix / l.pieces));
  for (const [taille, n] of Object.entries(TAILLES)) assert.ok(n * meilleur > 3 * ETOILES_PUZZLE[taille], taille);
});

test('boutique : l’Atelier de l’île y envoie une seule fois', () => {
  demanderBoutique();
  assert.equal(boutiqueDemandee(), true);
  assert.equal(boutiqueDemandee(), false);
});
