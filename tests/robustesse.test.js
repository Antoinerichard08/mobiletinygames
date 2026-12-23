// Les cas tordus : stockage plein, heure du téléphone corrigée, tout déjà fini, partie quittée au dernier coup.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { ecrire, lire, effacer, viderMemoire } from '../src/core/stockage.js';
import { conclure } from '../src/core/partie.js';
import { solde } from '../src/core/etoiles.js';
import { niveau } from '../src/progression/niveaux.js';
import { choisirTableau } from '../src/games/puzzle/moteur.js';
import { MINUTE, etatVide, cle, terrainDe, actualiser, stock } from '../src/ile/regles.js';

beforeEach(() => viderMemoire());
const T0 = 1_800_000_000_000;

test('stockage plein : la partie continue avec les dernières valeurs, pas avec les anciennes du disque', () => {
  const disque = new Map([['salon.x', '1']]);
  let plein = true;
  globalThis.localStorage = {
    getItem: (k) => disque.get(k) ?? null, removeItem: (k) => disque.delete(k),
    setItem: (k, v) => { if (plein) throw new Error('QuotaExceededError'); disque.set(k, v); },
  };
  try {
    assert.equal(lire('x'), 1);
    ecrire('x', 2);
    assert.equal(lire('x'), 2, 'la valeur refusée par le disque est lue en mémoire');
    plein = false;
    ecrire('x', 3);
    assert.equal(disque.get('salon.x'), '3', 'dès qu’il y a de la place, le disque reprend');
    assert.equal(lire('x'), 3);
    effacer('x');
    assert.equal(lire('x', 'rien'), 'rien');
  } finally {
    delete globalThis.localStorage;
  }
});

test('conclure crédite tout de suite, sans attendre l’écran de résultat', () => {
  const avant = solde();
  const montrer = conclure({ jeu: 'dames', gagne: true, difficulte: 'facile', details: {} });
  assert.equal(typeof montrer, 'function');
  assert.ok(solde() > avant);
  assert.equal(lire('victoires').dames, 1);
});

test('une adresse de niveau impossible ne plante pas', () => {
  for (const n of [0, -3]) assert.equal(niveau(n).numero, 1);
});

test('puzzle : tous les tableaux finis, on repropose le plus ancien de la même taille', () => {
  const catalogue = { images: ['a', 'b', 'c', 'd'].map((id, i) => ({ id, taille: i < 3 ? 24 : 48 })) };
  const termines = ['b', 'd', 'a', 'c', 'b'].map((id) => ({ id })); // b a été refait en dernier
  assert.equal(choisirTableau(catalogue, { emplacements: [], termines }, 24), 'a');
  assert.equal(choisirTableau(catalogue, { emplacements: [{ id: 'a' }], termines }, 24), 'c');
});

test('île : l’heure du téléphone recule, rien n’est retiré ni bloqué', () => {
  const e = etatVide(), ile = e.iles[0];
  const [x, y] = Object.keys(ile.terre).map((k) => k.split(',').map(Number)).find(([a, b]) => terrainDe(ile, a, b) === 'herbe');
  ile.cases[cle(x, y)] = { type: 'cabane', niveau: 1, chantier: { debut: T0, fin: T0 + 5 * MINUTE, vers: 2 }, depuis: T0 };
  e.prochainePousse = T0 + MINUTE;
  const hier = T0 - 24 * 60 * MINUTE;
  assert.ok(stock(ile, x, y, hier) >= 0, 'jamais de récolte négative');
  actualiser(e, hier);
  const c = ile.cases[cle(x, y)];
  assert.ok(c.depuis <= hier);
  assert.ok(!c.chantier || c.chantier.fin <= hier + 5 * MINUTE, 'le chantier garde sa durée, pas un jour de plus');
});
