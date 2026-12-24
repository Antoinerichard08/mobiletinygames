// Le son : chaque lieu a une musique qui existe, chaque paysage sa nature, et rien ne casse là où il n'y a pas de son.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { MORCEAUX, LIEUX, suivant, allerEcouter, entrerDans, etatMusique } from '../src/core/musique.js';
import { PARTITION, DUREE, pret, voulu } from '../src/core/jingle.js';
import { FONDS_ROUTE, COUCHES, definirFond, fondsEnCours } from '../src/core/fonds.js';
import { son, moteur, lireAmbiance } from '../src/core/ambiance.js';
import { THEMES } from '../src/progression/niveaux.js';
import { RACINE, listerMusiques, listerFichiersAppli } from '../scripts/fichiers-appli.mjs';

test('chaque lieu a des morceaux qui existent, publiés avec le site mais pas téléchargés d’avance', () => {
  assert.deepEqual(Object.values(MORCEAUX).map((f) => `assets/musiques/${f}`).sort(), listerMusiques());
  for (const [lieu, liste] of Object.entries(LIEUX)) { assert.ok(liste.length, lieu); for (const id of liste) assert.ok(MORCEAUX[id], `${lieu} : ${id}`); }
  assert.ok(!listerFichiersAppli().some((f) => f.endsWith('.mp3')));
  assert.match(readFileSync(join(RACINE, 'scripts/preparer-site.mjs'), 'utf8'), /\.\.\.listerMusiques\(\)/);
  let poids = 0;
  for (const f of listerMusiques()) {
    poids += statSync(join(RACINE, f)).size;
    assert.doesNotMatch(readFileSync(join(RACINE, f)).subarray(0, 4096).toString('latin1'), /^ID3|suno|TPE1|TIT2/i, `${f} : pas d’étiquette personnelle`);
  }
  assert.ok(poids < 15e6, `${poids} octets`);
});

test('le Sudoku alterne ses deux morceaux ; les autres reprennent le leur', () => {
  assert.deepEqual([suivant(LIEUX.sudoku), suivant(LIEUX.sudoku, 'accueil'), suivant(LIEUX.sudoku, 'backgammon')], ['accueil', 'backgammon', 'accueil']);
  assert.equal(suivant(LIEUX.mahjong, 'mahjong'), 'mahjong');
});

test('chaque jeu, l’Aventure, l’île et le musée ont une musique ; aucun ne répète le même morceau s’il peut en changer', () => {
  for (const lieu of ['accueil', 'niveaux', 'ile', 'musee', 'sudoku', 'solitaire', 'dames', 'backgammon', 'bulles', 'mahjong', 'memory', 'puzzle']) assert.ok(LIEUX[lieu]?.length, lieu);
  for (const liste of Object.values(LIEUX)) assert.equal(new Set(liste).size, liste.length);
  for (const m of Object.keys(MORCEAUX)) assert.ok(Object.values(LIEUX).filter((l) => l.includes(m)).length >= 4, `${m} s’entend un peu partout`);
});

test('chaque paysage de la route a ses bruits', () => {
  assert.deepEqual(Object.keys(FONDS_ROUTE).sort(), THEMES.map((t) => t.id).sort());
  for (const [id, liste] of Object.entries(FONDS_ROUTE)) { assert.ok(liste.length <= 3, id); for (const c of liste) assert.ok(COUCHES[c], `${id} : ${c}`); }
  for (const [nom, c] of Object.entries(COUCHES)) assert.ok(c.fait || (c.parfois[0] > 0 && c.parfois[1] > c.parfois[0]), nom);
});

test('l’air du démarrage : quatre coups, court, court, long, puis l’arrivée ; et il se tait quand il n’y a pas de son', async () => {
  assert.equal(PARTITION.length, 4);
  const ecarts = PARTITION.slice(1).map((n, i) => n.t - PARTITION[i].t);
  assert.ok(ecarts[2] > 2.5 * ecarts[0] && ecarts[2] > 2.5 * ecarts[1], ecarts.join(' '));
  PARTITION.forEach((n, i) => {
    assert.ok(n.tenue > 0 && n.force > 0 && n.force <= 1 && n.accord.length >= 3);
    if (i < 3) assert.ok(n.tenue < ecarts[i], `le coup ${i + 1} déborde sur le suivant`);
  });
  const fin = PARTITION.at(-1);
  assert.ok(fin.t < 1.5 && fin.t + fin.tenue < DUREE, 'il ne doit pas faire attendre');
  assert.equal(fin.accord[0] % 12, 0, 'il finit en do, comme la musique de l’accueil');
  assert.equal(voulu(), true);
  assert.equal(await pret(), false);
});

test('sans son (ou pas encore permis), tout reste silencieux et rien ne casse', () => {
  assert.equal(moteur(), null);
  assert.equal(lireAmbiance().musique, true);
  for (const [nom, f] of Object.entries(son)) assert.doesNotThrow(() => f(1), nom);
  definirFond(['mer', 'oiseaux']);
  assert.deepEqual(fondsEnCours(), []);
  definirFond([]);
});
