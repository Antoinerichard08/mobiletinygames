// Le décor de la route : chaque thème est complet, et les bandes peintes séparément se raccordent.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DESSINS, PAS, objets } from '../src/progression/paysage.js';
import { SOLS_SUITE, RIVES_SUITE, CHEMINS_SUITE, SCENES_SUITE, DESSINS_SUITE } from '../src/progression/decors-suite.js';
import { THEMES, JOURS_PREVUS, PAR_THEME } from '../src/progression/niveaux.js';
import { lirePng } from '../scripts/png.mjs';

test('chaque nouveau paysage a son sol, sa rive, son chemin, ses objets et ce qui y vole', () => {
  const ids = THEMES.slice(10).map((t) => t.id), ambiance = readFileSync(new URL('../src/progression/ambiance.js', import.meta.url), 'utf8');
  for (const [nom, table] of Object.entries({ sol: SOLS_SUITE, rive: RIVES_SUITE, chemin: CHEMINS_SUITE, scène: SCENES_SUITE })) assert.deepEqual(Object.keys(table).sort(), [...ids].sort(), nom);
  for (const { id } of THEMES) assert.match(ambiance, new RegExp(`\\b${id}: `), `rien ne vole dans « ${id} »`);
  for (const [id, s] of Object.entries(SCENES_SUITE)) for (const n of [...s.grands, ...s.petits.filter((o) => o.image === 'route').map((o) => o.nom)]) assert.ok(DESSINS[n] || n === 'moulin', `${id} : dessin inconnu « ${n} »`);
});

test('la planche a une case pour chaque dessin', () => {
  const im = lirePng(new URL('../assets/ile/route.png', import.meta.url).pathname);
  assert.equal(im.w, 8 * 32);
  assert.equal(im.h, (10 + DESSINS_SUITE.length) * 32);
  assert.ok(DESSINS_SUITE.every((l) => l.length === 8));
  const noms = DESSINS_SUITE.flat();
  assert.equal(new Set(noms).size, noms.length);
});

test('les objets sont les mêmes quelle que soit la bande demandée, tout au long de l’année', () => {
  const dernier = Math.floor((JOURS_PREVUS - 1) / PAR_THEME), cle = (o) => `${o.nom || o.casep}@${o.x},${o.a}`;
  for (const l of [130, 282]) for (let j = 5; j < JOURS_PREVUS; j += 45) {
    const bas = j * PAS, tout = objets(bas, bas + 400, l, dernier).filter((o) => o.a >= bas && o.a < bas + 400).map(cle).sort();
    const deux = [...objets(bas, bas + 170, l, dernier).filter((o) => o.a >= bas && o.a < bas + 170), ...objets(bas + 170, bas + 400, l, dernier).filter((o) => o.a >= bas + 170 && o.a < bas + 400)].map(cle).sort();
    assert.ok(tout.length > 3, `jour ${j} : du monde sur la route`);
    assert.deepEqual(deux, tout, `jour ${j}, largeur ${l}`);
  }
});
