// Le tutoriel : la bulle ne cache pas ce qu'elle montre, et chaque visite ne s'impose qu'une fois.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { placer, visiteVue, noterVisite } from '../src/core/visite.js';

const seTouchent = (a, b) => a.x < b.x + b.l && b.x < a.x + a.l && a.y < b.y + b.h && b.y < a.y + a.h;

test('la bulle reste à l’écran et à côté de ce qui est éclairé', () => {
  for (const ecran of [{ l: 844, h: 390 }, { l: 667, h: 375 }, { l: 390, h: 844 }]) {
    const carte = { l: Math.min(430, ecran.l - 20), h: 150 };
    for (let x = 0; x <= ecran.l - 90; x += 45) for (let y = 0; y <= ecran.h - 60; y += 30) {
      const cible = { x, y, l: 90, h: 60 }, p = placer(cible, carte, ecran);
      const l = p.l || carte.l;
      assert.ok(p.x >= 0 && p.y >= 0 && p.x + l <= ecran.l && p.y + carte.h <= ecran.h, `hors de l’écran : ${x},${y}`);
      if (p.l) { assert.equal(seTouchent({ ...p, h: 150 }, cible), false); continue; }
      const place = ecran.h - (y + 60) > 180 || y > 180 || ecran.l - (x + 90) > carte.l + 30 || x > carte.l + 30;
      if (place) assert.equal(seTouchent({ ...p, ...carte }, cible), false, `cache la cible : ${x},${y} sur ${ecran.l}`);
    }
  }
});

test('une visite vue ou passée n’est plus proposée, sauf si on la redemande', () => {
  assert.equal(visiteVue('ile'), false);
  noterVisite('ile');
  assert.equal(visiteVue('ile'), true);
  assert.equal(visiteVue('accueil'), false);
  noterVisite('ile', false);
  assert.equal(visiteVue('ile'), false);
});

test('île : tout ce que le tutoriel et les conseils montrent existe vraiment à l’écran', () => {
  const lireSource = (f) => readFileSync(new URL(`../src/ile/${f}`, import.meta.url), 'utf8');
  const index = lireSource('index.js'), ids = new Set([...index.matchAll(/id="(ile-[a-z-]+)"/g)].map((m) => m[1]));
  const montres = [...index.matchAll(/sel\('#(ile-[a-z-]+)/g)].map((m) => m[1]);
  assert.ok(montres.length >= 8);
  for (const id of montres) assert.ok(ids.has(id), `le tutoriel montre #${id}`);
  const ranges = new Set([...index.match(/const RANGES = \{([^}]*)\}/)[1].matchAll(/([a-z]+):/g)].map((m) => m[1]));
  for (const f of ['index.js', 'conseil.js', 'rose.js', 'calendrier.js', 'journee.js', 'musee.js']) for (const [, id] of lireSource(f).matchAll(/genre: 'bouton', id: '([a-z]+)'/g)) assert.ok(ids.has(`ile-${id}`) || ranges.has(id), `${f} : le conseil montre « ${id} »`);
  const entrees = new Set([...index.matchAll(/^    \[?(?:\.\.\.\([^[]*\[\[)?'([a-z]+)', /gm)].map((m) => m[1]));
  for (const [, id] of index.matchAll(/tuileMenu\('([a-z]+)'\)/g)) assert.ok(entrees.has(id), `le menu de Rose a une entrée « ${id} »`);
});
