// Memory et Mahjong : les règles, les donnes, les motifs communs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { aleaGraine } from '../src/core/outils.js';
import { MOTIFS } from '../src/core/motifs.js';
import * as memory from '../src/games/memory/moteur.js';
import * as mahjong from '../src/games/mahjong/moteur.js';
import { lirePng } from '../scripts/png.mjs';
import { RACINE } from '../scripts/fichiers-appli.mjs';

test('motifs : tous différents, et bien dessinés', () => {
  const im = lirePng(join(RACINE, 'assets/ile/route.png'));
  assert.equal(new Set(MOTIFS.map((m) => m.id)).size, MOTIFS.length);
  assert.equal(new Set(MOTIFS.map((m) => `${m.c},${m.r}`)).size, MOTIFS.length);
  for (const { id, c, r } of MOTIFS) {
    let pleins = 0;
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) if (im.px[((r * 32 + y) * im.w + c * 32 + x) * 4 + 3] > 127) pleins++;
    assert.ok(pleins > 110, `${id} : ${pleins} pixels`);
  }
});

test('memory : chaque dessin est là deux fois, et la partie se termine', () => {
  for (const niveau of Object.keys(memory.NIVEAUX)) {
    const n = memory.NIVEAUX[niveau], e = { niveau, ...memory.distribuer(niveau, MOTIFS.length, aleaGraine(4)) };
    assert.equal(e.motifs.length, n.cartes);
    for (const d of ['debout', 'couche']) assert.equal(n[d][0] * n[d][1], n.cartes, `${niveau} ${d} : le tapis est plein`);
    assert.ok(memory.estValide(JSON.parse(JSON.stringify(e)), MOTIFS.length));
    for (const m of new Set(e.motifs)) {
      const [a, b, c] = e.motifs.flatMap((x, i) => (x === m ? [i] : []));
      assert.equal(c, undefined);
      assert.equal(memory.retourner(e, a), 'une');
      assert.equal(memory.retourner(e, a), 'non', 'toucher deux fois la même carte ne compte pas');
      assert.equal(memory.retourner(e, b), 'paire');
      assert.equal(memory.retourner(e, b), 'non');
    }
    assert.ok(memory.estFini(e));
    assert.equal(e.essais, n.cartes / 2);
  }
});

test('memory : deux cartes différentes attendent d’être refermées', () => {
  const e = { motifs: [0, 1, 0, 1], trouvees: [false, false, false, false], vues: [false, false, false, false], ouvertes: [], essais: 0 };
  memory.retourner(e, 0);
  assert.equal(memory.retourner(e, 1), 'rate');
  assert.equal(memory.retourner(e, 2), 'non');
  assert.deepEqual(memory.refermer(e), [0, 1]);
  assert.deepEqual(memory.refermer(e), []);
  assert.equal(memory.retourner(e, 2), 'une');
});

test('memory et mahjong : une sauvegarde abîmée est refusée', () => {
  for (const m of [memory, mahjong]) for (const mauvais of [null, {}, { niveau: 'facile' }, { niveau: 'toString', motifs: [] }, { niveau: 'facile', forme: 'jardin', places: [[0, 0]], motifs: [1], historique: [], trouvees: [], vues: [], ouvertes: [] }]) assert.equal(Boolean(m.estValide(mauvais, 48)), false);
});

test('mahjong : les formes tiennent sur un téléphone, sans tuile en l’air ni tuiles mêlées', () => {
  for (const [nom, f] of Object.entries(mahjong.FORMES)) {
    const p = mahjong.placesDe(nom);
    assert.equal(p.length, f.tuiles, nom);
    assert.equal(p.length % 4, 0, `${nom} : ${p.length} tuiles`);
    assert.ok(p.length / 4 <= MOTIFS.length);
    assert.ok(Math.max(...p.map((x) => x[0])) <= 12 && Math.max(...p.map((x) => x[1])) <= 14, `${nom} : 7 colonnes et 8 rangées au plus`);
    p.forEach(([x, y, z], i) => {
      assert.ok(!p.some(([a, b, c], j) => j !== i && c === z && Math.abs(a - x) < 2 && Math.abs(b - y) < 2), `${nom} : deux tuiles se chevauchent`);
      if (z) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) assert.ok(p.some(([a, b, c]) => c === z - 1 && a <= x + dx && x + dx < a + 2 && b <= y + dy && y + dy < b + 2), `${nom} : la tuile ${x},${y},${z} est en l’air`);
    });
  }
  for (const n of Object.keys(mahjong.NIVEAUX)) assert.ok(mahjong.formesDe(n).length >= 2, `${n} : au moins deux formes`);
});

test('mahjong : une tuile est libre si rien n’est dessus et si un côté est dégagé', () => {
  const places = [[0, 0, 0], [2, 0, 0], [4, 0, 0], [1, 0, 1]], motifs = [0, 1, 0, 1];
  assert.deepEqual(mahjong.libres(places, motifs), [2, 3]);
  motifs[3] = null;
  assert.deepEqual(mahjong.libres(places, motifs), [0, 2]);
  const e = { places, motifs, historique: [] };
  assert.equal(mahjong.prendre(e, 0, 1), false);
  assert.equal(mahjong.prendre(e, 0, 0), false);
  assert.equal(mahjong.prendre(e, 0, 2), true);
  assert.deepEqual(mahjong.annuler(e), [0, 2]);
  assert.deepEqual(motifs, [0, 1, 0, null]);
  assert.equal(mahjong.annuler(e), null);
});

test('mahjong : toutes les donnes se terminent en suivant les conseils, au besoin en rebattant', () => {
  let rebattues = 0;
  for (const nom of Object.keys(mahjong.FORMES)) for (let g = 0; g < 3; g++) {
    const alea = aleaGraine(g + 7), e = mahjong.distribuer(nom, MOTIFS.length, alea);
    assert.ok(e.motifs, `${nom} : une donne possible`);
    const compte = new Map();
    for (const m of e.motifs) compte.set(m, (compte.get(m) || 0) + 1);
    assert.ok([...compte.values()].every((n) => n === 4), 'chaque dessin quatre fois');
    for (let k = 0; mahjong.restantes(e) && k < 200; k++) {
      const c = mahjong.conseil(e, alea, 5);
      if (c) assert.ok(mahjong.prendre(e, ...c));
      else { rebattues++; assert.ok(mahjong.rebattre(e, alea)); }
    }
    assert.equal(mahjong.restantes(e), 0, nom);
  }
  assert.ok(rebattues < 4, `${rebattues} fois bloqué`);
});

test('mahjong : en jouant au hasard, rebattre débloque toujours', () => {
  const alea = aleaGraine(3);
  for (const nom of Object.keys(mahjong.FORMES)) for (let g = 0; g < 12; g++) {
    const e = mahjong.distribuer(nom, MOTIFS.length, alea);
    for (let k = 0; mahjong.restantes(e) && k < 300; k++) {
      const l = mahjong.paires(e.places, e.motifs);
      if (l.length) { mahjong.prendre(e, ...l[Math.floor(alea() * l.length)]); continue; }
      const avant = e.motifs.filter((m) => m !== null).sort();
      assert.ok(mahjong.rebattre(e, alea), nom);
      assert.deepEqual(e.motifs.filter((m) => m !== null).sort(), avant, 'les mêmes tuiles');
      assert.ok(mahjong.paires(e.places, e.motifs).length, 'une paire est libre');
    }
    assert.equal(mahjong.restantes(e), 0, nom);
  }
});

test('mahjong : deux tuiles l’une sur l’autre, rebattues, s’étalent', () => {
  const e = { forme: 'jardin', places: [[4, 4, 0], [4, 4, 1]], motifs: [5, 5], historique: [] };
  assert.equal(mahjong.paires(e.places, e.motifs).length, 0);
  assert.ok(mahjong.rebattre(e, aleaGraine(1)));
  assert.equal(mahjong.paires(e.places, e.motifs).length, 1);
});
