// La pêche : les espèces, le hasard des tailles et des coloris, la difficulté, et le livre des records.
import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { aleaGraine } from '../src/core/outils.js';
import * as Q from '../src/ile/poissons.js';
import * as N from '../src/ile/nature.js';
import { etatVide, migrer } from '../src/ile/regles.js';
import { lirePng } from '../scripts/png.mjs';
import { RACINE } from '../scripts/fichiers-appli.mjs';

const SAISONS = ['printemps', 'ete', 'automne', 'hiver'], JOUR = new Date(2026, 5, 1, 12);
const part = (n, f) => { let k = 0; for (let i = 0; i < n; i++) if (f(i)) k++; return (100 * k) / n; };

test('en mer comme à l’étang, chaque saison a ses poissons courants, ses rares, son légendaire et son visiteur', () => {
  assert.equal(Q.ORDRE.length, 75);
  for (const lieu of ['mer', 'etang']) for (const s of SAISONS) {
    const ici = Q.poissonsDe(lieu, s), rang = (r) => ici.filter((id) => Q.POISSONS[id].rare === r).length;
    assert.ok(rang(1) >= 5 && rang(2) >= 2 && rang(3) >= 1 && rang(4) >= 2 && rang(5) === 1, `${lieu} ${s}`);
    assert.equal(ici.filter((id) => Q.POISSONS[id].saisonnier).length, 1, `visiteur ${lieu} ${s}`);
  }
  for (const id of Q.ORDRE) { const p = Q.POISSONS[id]; assert.ok(p.taille[1] >= p.taille[0] * 1.6, `tailles de ${id}`); assert.match(p.mot, /[.!]$/); for (let c = 0; c < 6; c++) assert.ok(Q.nomColoris(id, c), `coloris ${c} de ${id}`); }
});

test('les courants reviennent souvent, les rares sont rares, et la pluie les attire', () => {
  const alea = aleaGraine(7), rare = (pluie) => part(20000, () => Q.POISSONS[Q.quiMord('mer', 'ete', { pluie, alea })].rare >= 4);
  assert.ok(part(20000, () => Q.POISSONS[Q.quiMord('mer', 'ete', { alea })].rare === 1) > 55);
  const sec = rare(false), mouille = rare(true);
  assert.ok(sec > 3 && sec < 5 && mouille > sec * 1.6, `${sec} ${mouille}`);
  assert.ok(part(20000, () => Q.tirerColoris(alea) === 0) > 70);
  const dore = part(40000, () => Q.tirerColoris(alea) === 5);
  assert.ok(dore > 0.3 && dore < 0.8, `doré ${dore}`);
});

test('la taille : surtout des ordinaires ; même en ferrant très vite, un gros sur sept et un géant sur cent, presque jamais le record', () => {
  const alea = aleaGraine(11), classes = (v) => { const n = [0, 0, 0, 0, 0]; for (let i = 0; i < 30000; i++) { const id = Q.ORDRE[i % 75], cm = Q.tirerTaille(id, v, alea); assert.ok(cm >= Q.tailleMin(id) - 0.1 && cm <= Q.POISSONS[id].taille[1], `${id} ${cm}`); n[Q.classeTaille(id, cm)]++; } return n.map((x) => x / 300); };
  const [lent, moyen, vif] = [0, 0.5, 1].map(classes);
  assert.ok(vif[4] > 0.7 && vif[4] < 1.5 && lent[4] > 0 && lent[4] < 0.5, `géants ${lent[4]} ${vif[4]}`);
  assert.ok(vif[3] > 10 && vif[3] < 18 && moyen[3] < 9, `gros ${moyen[3]} ${vif[3]}`);
  assert.ok(moyen[0] > 3 && moyen[0] < 10 && moyen[2] > 50, moyen.join(' '));
  assert.ok(part(60000, (i) => Q.surLaCourbe(Q.ORDRE[i % 75], Q.tirerTaille(Q.ORDRE[i % 75], 1, alea)) >= 95) < 0.2, 'frôler le record : moins de 2 sur 1000');
  assert.ok(lent[4] < moyen[4] && moyen[4] < vif[4] && lent[3] < moyen[3] && moyen[3] < vif[3]);
  assert.deepEqual([Q.vitesseFerrage(200), Q.vitesseFerrage(3000)], [1, 0]);
  assert.ok(Q.vitesseFerrage(450) < 0.95 && Q.vitesseFerrage(700) < 0.8, 'un réflexe ordinaire n’est pas un éclair');
  for (const id of Q.ORDRE) { const [typ, record] = Q.POISSONS[id].taille; assert.ok(Math.abs(Q.surLaCourbe(id, typ) - 46) < 1e-9); assert.equal(Q.surLaCourbe(id, record), 100); assert.equal(Q.classeTaille(id, record), 4); assert.equal(Q.classeTaille(id, typ), 2); }
});

test('plus il est gros, plus il est dur à remonter ; après deux échecs, la barre s’adoucit', () => {
  const [typ, record] = Q.POISSONS.gardon.taille, c = [typ * 0.4, typ * 0.7, typ, typ * 1.3, record].map((cm) => Q.combat('gardon', cm));
  for (let i = 1; i < 5; i++) assert.ok(c[i].zone < c[i - 1].zone && c[i].trajet < c[i - 1].trajet && c[i].coups >= c[i - 1].coups);
  for (const id of Q.ORDRE) { const g = Q.combat(id, Q.POISSONS[id].taille[1]); assert.ok(g.zone * g.trajet > 105, `${id} : le vert reste assez longtemps`); }
  assert.deepEqual(Q.combat('gardon', typ, 1), Q.combat('gardon', typ, 0));
  assert.ok(Q.combat('gardon', typ, 2).zone > c[2].zone && Q.combat('gardon', typ, 9).zone < 0.4);
  assert.deepEqual([0, 1, 2, 3, 4].map((k) => Q.apresRate(2, k)), [2, 2, 2, 1, 1], 'un gros redescend quand on le rate');
  assert.equal(Q.apresRate(0, 4), 0);
  assert.deepEqual([Q.juger(0.5, 0.5, 0.2), Q.juger(0.58, 0.5, 0.2), Q.juger(0.62, 0.5, 0.2)], [2, 1, 0]);
  assert.deepEqual([0, 500, 1000, 1500, 2000].map((t) => Q.curseur(t, 1000)), [0, 0.5, 1, 0.5, 0]);
  const alea = aleaGraine(3);
  for (let i = 0, avant = null; i < 500; i++) { const z = Q.placerZone(0.3, avant, alea); assert.ok(z - 0.15 >= 0 && z + 0.15 <= 1); avant = z; }
});

test('le livre garde le plus grand, le plus petit et les robes, et les raretés rapportent', () => {
  const e = etatVide();
  e.nature.appats = 10;
  e.nature.rates = 3;
  const a = N.pecher(e, { id: 'gardon', cm: 18, coloris: 0 }, JOUR), b = N.pecher(e, { id: 'gardon', cm: 12, coloris: 5 }, JOUR), c = N.pecher(e, { id: 'gardon', cm: 38, coloris: 5 }, JOUR);
  assert.deepEqual([a.record, a.nouveau, a.robe, a.etoiles], [true, true, false, 2]);
  assert.deepEqual([b.record, b.avant, b.robe, b.etoiles], [false, 18, true, 1 + 8]);
  assert.deepEqual([c.record, c.avant, c.robe, c.classe, c.etoiles], [true, 18, false, 4, 1 + N.PRIME_GEANT]);
  assert.deepEqual(Q.page(e, 'gardon'), { max: 38, min: 12, c: [1, 0, 0, 0, 0, 2], jour: '2026-06-01' });
  assert.deepEqual([Q.robesVues(e, 'gardon'), Q.totalRobes(e), e.nature.rates], [2, 2, 0]);
  assert.equal(N.pecher(e, { id: 'coelacanthe', cm: 140 }, JOUR).etoiles, 14);
});

test('une partie d’avant garde ses poissons ; ils seront mesurés à la prochaine prise', () => {
  const vieux = JSON.parse(JSON.stringify(etatVide()));
  vieux.nature.vus = { sardine: 4, koi: 1 };
  delete vieux.nature.livre;
  delete vieux.nature.rates;
  const e = migrer(vieux, 0);
  assert.ok(N.connu(e, 'koi') && Q.page(e, 'koi') === null && e.nature.rates === 0);
  assert.equal(N.combien(e, 'poisson').vus, 2);
  e.nature.appats = 1;
  assert.deepEqual([N.pecher(e, { id: 'koi', cm: 50 }, JOUR)].map((g) => [g.nouveau, g.record]), [[false, true]]);
});

test('tailles et comparaisons se lisent bien', () => {
  assert.deepEqual([4.2, 16, 45, 162].map(Q.enCm), ['4,2\u00a0cm', '16\u00a0cm', '45\u00a0cm', '1,62\u00a0m']);
  for (const id of Q.ORDRE) for (const cm of [Q.tailleMin(id), ...Q.POISSONS[id].taille]) assert.match(Q.comparaison(cm), /^une? /);
});

test('la planche a un dessin par poisson et par coloris, tous différents', () => {
  const im = lirePng(join(RACINE, 'assets/ile/poissons.png')), { cols, rangs, cote } = Q.PLANCHE;
  assert.deepEqual([im.w, im.h], [cols * cote, rangs * cote]);
  const vus = new Set();
  for (const id of Q.ORDRE) for (let c = 0; c < 6; c++) {
    const [x, y] = Q.casePoisson(id, c), morceau = [];
    for (let j = 0; j < cote; j++) morceau.push(im.px.subarray(((y * cote + j) * im.w + x * cote) * 4, ((y * cote + j) * im.w + (x + 1) * cote) * 4));
    const b = Buffer.concat(morceau);
    let pleins = 0;
    for (let i = 3; i < b.length; i += 4) if (b[i] > 127) pleins++;
    assert.ok(pleins > 45, `${id} ${c} : ${pleins} pixels`);
    vus.add(b.toString('base64'));
  }
  assert.equal(vus.size, 75 * 6);
});
