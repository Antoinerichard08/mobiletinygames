// La copie de sauvegarde : tout y est, elle se relit, et une mauvaise copie ne touche à rien.
import test from 'node:test';
import assert from 'node:assert/strict';
import { lire, ecrire, viderMemoire, toutLire } from '../src/core/stockage.js';
import { creerCopie, lireCopie, resumeCopie, restaurer, nomFichier } from '../src/core/sauvegarde.js';
import { etatVide } from '../src/ile/regles.js';

function remplir() {
  viderMemoire();
  ecrire('etoiles', { solde: 42, total: 130 });
  ecrire('ile', etatVide());
  ecrire('victoires', { sudoku: 3, bulles: 9 });
  ecrire('sudoku.defi.n12', { grille: [1, 2, 3], texte: 'été « là »' });
  ecrire('progression', { etoiles: { 1: 3 }, derniere: '2026-12-22' });
}

test('une copie rend tout, sur un autre téléphone', () => {
  remplir();
  const texte = creerCopie('9.9.9', new Date(2026, 11, 23, 10)), avant = toutLire();
  viderMemoire();
  ecrire('etoiles', { solde: 1, total: 1 });
  ecrire('dames', { vieux: true });
  const lu = lireCopie(`\uFEFF${texte}\n`);
  assert.ok(lu.ok);
  const r = resumeCopie(lu.copie);
  assert.deepEqual([r.etoiles, r.victoires, r.date.getDate()], [42, 12, 23]);
  assert.ok(restaurer(lu.copie));
  assert.deepEqual(toutLire(), avant, 'la progression du nouveau téléphone est remplacée, pas mélangée');
  assert.equal(lire('dames', null), null);
});

test('le mode développeur et la date de copie restent propres au téléphone', () => {
  remplir();
  ecrire('dev', true);
  ecrire('essais', true);
  ecrire('copie', '2026-01-01');
  const texte = creerCopie('1.0.0');
  assert.ok(!/"dev"|"essais"|"copie"/.test(texte));
  viderMemoire();
  ecrire('essais', false);
  restaurer(lireCopie(texte.replace('"donnees":{', '"donnees":{"essais":true,')).copie);
  assert.equal(lire('essais', null), false);
});

test('les mauvais fichiers sont refusés, avec la raison', () => {
  remplir();
  const bon = creerCopie('1.0.0'), o = () => JSON.parse(bon), refuse = (c) => lireCopie(typeof c === 'string' ? c : JSON.stringify(c)).raison;
  assert.equal(refuse('une liste de courses'), 'autre');
  assert.equal(refuse('{"a":1}'), 'autre');
  assert.equal(refuse('[]'), 'autre');
  assert.equal(refuse(bon.slice(0, -40)), 'abime');
  assert.equal(refuse({ ...o(), format: 2 }), 'recent');
  assert.equal(refuse({ ...o(), donnees: [] }), 'abime');
  assert.equal(refuse({ ...o(), date: 'hier' }), 'abime');
  assert.equal(refuse({ ...o(), donnees: { ...o().donnees, etoiles: 12 } }), 'abime');
  assert.equal(refuse({ ...o(), donnees: { ...o().donnees, ile: { iles: [] } } }), 'abime');
  assert.equal(refuse({ ...o(), donnees: { 'a b/c': 1 } }), 'abime');
});

test('téléphone plein : tout est remis comme avant', () => {
  const contenu = new Map([['salon.etoiles', '{"solde":5,"total":5}'], ['salon.dames', '{"n":8}'], ['autre-appli', 'x']]);
  let limite = Infinity;
  globalThis.localStorage = {
    get length() { return contenu.size; },
    key: (i) => [...contenu.keys()][i] ?? null,
    getItem: (k) => contenu.get(k) ?? null,
    removeItem: (k) => { contenu.delete(k); },
    setItem: (k, v) => { if (v.length > limite) throw new Error('QuotaExceededError'); contenu.set(k, v); },
  };
  try {
    viderMemoire();
    const avant = [...contenu].sort();
    limite = 60;
    const copie = { donnees: { etoiles: { solde: 1, total: 1 }, sudoku: { long: 'x'.repeat(100) } } };
    assert.equal(restaurer(copie), false);
    assert.deepEqual([...contenu].sort(), avant);
    limite = Infinity;
    assert.equal(restaurer(copie), true);
    assert.deepEqual([...contenu.keys()].sort(), ['autre-appli', 'salon.etoiles', 'salon.sudoku'], 'les autres données du site ne sont pas touchées');
  } finally {
    delete globalThis.localStorage;
    viderMemoire();
  }
});

test('le nom du fichier porte la date', () => assert.equal(nomFichier(new Date(2026, 0, 5)), 'moms-games-2026-01-05.txt'));
