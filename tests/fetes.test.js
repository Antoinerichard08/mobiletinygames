// Les fêtes de l'île : les dates, les cadeaux, la réserve.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FETES, PALIERS, paques, feteDesMeres, feteDuJour, feteDe, calendrier, avancement, noterFete, essayerFete, cadeauxGagnes } from '../src/ile/fetes.js';
import { DECORS, etatVide, migrer, cle, decorer, retirer, estDebloque, cadeauxEnReserve, terrainDe, ouvrirTout } from '../src/ile/regles.js';
import { analyseCampagne } from '../src/ile/journal.js';
import { lire, ecrire, viderMemoire } from '../src/core/stockage.js';

const d = (a, m, j, h = 12) => new Date(a, m - 1, j, h);
const id = (...x) => feteDuJour(d(...x))?.id ?? null;
const jourMois = (x) => [x.getDate(), x.getMonth() + 1];

test('Pâques et la fête des mères tombent les bons jours', () => {
  assert.deepEqual([2024, 2025, 2026, 2027, 2028, 2038].map((a) => jourMois(paques(a))), [[31, 3], [20, 4], [5, 4], [28, 3], [16, 4], [25, 4]]);
  // 2020 et 2023 : le dernier dimanche de mai était la Pentecôte
  assert.deepEqual([2020, 2023, 2024, 2025, 2026, 2027].map((a) => jourMois(feteDesMeres(a))), [[7, 6], [4, 6], [26, 5], [25, 5], [31, 5], [30, 5]]);
});

test('le calendrier suit l’année, jours de fête compris', () => {
  assert.equal(id(2026, 12, 4, 23), null);
  assert.equal(id(2026, 12, 5, 0), 'noel');
  assert.equal(id(2026, 12, 25), 'noel');
  assert.equal(id(2026, 12, 28, 23), 'noel');
  assert.equal(id(2026, 12, 31), 'nouvelan');
  assert.equal(id(2027, 1, 1), 'nouvelan');
  assert.equal(feteDuJour(d(2027, 1, 1)).cle, feteDuJour(d(2026, 12, 31)).cle, 'la même fête des deux côtés de minuit');
  assert.equal(id(2027, 1, 20), null);
  assert.equal(id(2027, 2, 14), 'valentin');
  assert.equal(id(2027, 5, 1), 'muguet');
  assert.equal(id(2027, 6, 21), 'musique');
  assert.equal(id(2027, 7, 14), 'quatorze');
  assert.equal(id(2027, 10, 31), 'halloween');
  for (let a = 2026; a < 2060; a++) {
    assert.equal(feteDuJour(paques(a)).id, 'paques', `Pâques ${a}`);
    assert.equal(feteDuJour(feteDesMeres(a)).id, 'meres', `fête des mères ${a}`);
    assert.equal(id(a, 5, 1), 'muguet', `1er mai ${a}`);
  }
});

test('calendrier : toutes les fêtes, dans l’ordre, celle du moment d’abord', () => {
  const c = calendrier(d(2026, 12, 23));
  assert.equal(c.length, FETES.length);
  assert.deepEqual(c.slice(0, 3).map((f) => f.id), ['noel', 'nouvelan', 'valentin']);
  assert.ok(c.every((f, i) => !i || f.debut >= c[i - 1].debut));
  assert.equal(calendrier(d(2027, 1, 3))[0].id, 'nouvelan');
});

test('chaque cadeau appartient à une fête, et ne s’achète pas', () => {
  const offerts = FETES.flatMap((f) => f.decors);
  assert.deepEqual(offerts.slice().sort(), Object.keys(DECORS).filter((t) => DECORS[t].fete).sort());
  for (const f of FETES) for (const t of f.decors) { assert.equal(DECORS[t].fete, f.id); assert.deepEqual(DECORS[t].cout, {}); }
});

test('des parties pendant la fête font gagner les cadeaux, une fois chacun', () => {
  const e = etatVide(), noel = d(2026, 12, 20), gagnes = [];
  for (let k = 1; k <= 30; k++) { const t = noterFete(e, noel); if (t) gagnes.push([k, t]); }
  assert.deepEqual(gagnes, PALIERS.map((n, i) => [n, ['cadeaux', 'traineau'][i % 2]]));
  assert.deepEqual(e.fetes.stock, { cadeaux: 2, traineau: 2 });
  assert.equal(avancement(e, feteDuJour(noel)).prochain, null);
  assert.equal(noterFete(e, d(2026, 11, 20)), null);
  assert.equal(cadeauxGagnes(e, 'noel'), 4);
  assert.equal(avancement(e, feteDuJour(d(2027, 12, 20))).prochain.reste, PALIERS[0], 'l’année d’après, on recommence');
});

test('un cadeau se pose, se range et se repose, sans jamais se multiplier', () => {
  ouvrirTout(false);
  const e = etatVide(), libres = [];
  const ile = e.iles[0];
  for (const k of Object.keys(ile.terre)) { const [x, y] = k.split(',').map(Number); if (terrainDe(ile, x, y) === 'herbe') libres.push([x, y]); }
  const poser = ([x, y]) => decorer(e, 0, x, y, 'traineau', 0, () => true);
  assert.equal(estDebloque(e, 'traineau'), false);
  assert.equal(poser(libres[0]).ok, false);
  e.fetes.stock.traineau = 1;
  assert.ok(poser(libres[0]).ok);
  assert.equal(cadeauxEnReserve(e, 'traineau'), 0);
  assert.equal(poser(libres[1]).ok, false, 'il n’y en avait qu’un');
  assert.deepEqual(retirer(e, 0, ...libres[0]), {});
  assert.equal(cadeauxEnReserve(e, 'traineau'), 1);
  assert.ok(poser(libres[1]).ok);
  assert.equal(ile.cases[cle(...libres[1])].type, 'traineau');
});

test('une ancienne île reçoit sa réserve de fêtes ; la fin de partie annonce le cadeau', () => {
  viderMemoire();
  const vieux = etatVide();
  delete vieux.fetes;
  assert.deepEqual(migrer(vieux, Date.now()).fetes.stock, {});
  const e = etatVide();
  delete e.fetes;
  ecrire('ile', e);
  const t = d(2026, 12, 24).getTime(), partie = { jeu: 'memory', gagne: false, difficulte: 'facile' };
  assert.ok(!analyseCampagne(partie, [], t, '2026-12-24').some((l) => l.genre === 'fete'));
  assert.match(analyseCampagne(partie, [], t, '2026-12-24')[0].texte, /cadeau de fête.*Pile de cadeaux/);
  assert.equal(lire('ile').fetes.stock.cadeaux, 1);
  viderMemoire();
});

test('à l’essai : une fête hors saison, sans toucher à la vraie', () => {
  const e = etatVide(), mars = d(2027, 3, 3);
  essayerFete(e, 'quatorze');
  assert.equal(feteDe(e, mars).id, 'quatorze');
  for (let k = 0; k < 2; k++) noterFete(e, mars);
  assert.equal(cadeauxGagnes(e, 'quatorze'), 0);
  essayerFete(e, 'quatorze');
  assert.equal(avancement(e, feteDe(e, mars)).parties, 0);
  essayerFete(e, null);
  assert.equal(feteDe(e, mars), null);
});
