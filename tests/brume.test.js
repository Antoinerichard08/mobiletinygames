// Les nuages de la route : on voit la suite proche, jamais le paysage d'après.
import test from 'node:test';
import assert from 'node:assert/strict';
import { limites, bord, joursAvantPaysage, teinteNuages, peindreNuages, TEINTE_DE, ELASTIQUE, DESSUS, TUILE } from '../src/progression/brume.js';
import { peindreCumulus } from '../src/progression/cumulus.js';
import { THEMES, PAR_THEME, JOURS_PREVUS } from '../src/progression/niveaux.js';
import { PAS } from '../src/progression/paysage.js';

const altitude = (n) => (n - 1) * PAS, totalDe = (n) => (n <= JOURS_PREVUS ? JOURS_PREVUS : Math.ceil((n + 1) / PAR_THEME) * PAR_THEME);

test('on voit deux jours devant soi, sans jamais dépasser le paysage où l’on est', () => {
  for (let n = 1; n <= 420; n++) {
    const b = bord(n), finDuPaysage = Math.ceil(n / PAR_THEME) * PAR_THEME;
    assert.ok(b >= altitude(n) + 14, `jour ${n} : son étape n’est pas sous les nuages`);
    assert.ok(b < altitude(finDuPaysage + 1) - 20, `jour ${n} : le paysage suivant reste caché`);
    if (n + 2 <= finDuPaysage) assert.ok(b > altitude(n + 2) + 14 || n + 2 === finDuPaysage, `jour ${n} : on voit le jour ${n + 2}`);
    if (n > 1) assert.ok(b >= bord(n - 1) && b - bord(n - 1) <= DESSUS, `jour ${n} : les nuages reculent, et le banc suffit à les faire descendre`);
  }
});

test('au repos, l’étape du jour n’est ni sous les nuages ni sous les boutons, et l’on peut tirer un peu plus haut', () => {
  for (const h of [213, 260, 305, 320]) for (let n = 1; n <= 420; n++) {
    const l = limites(n, totalDe(n), h);
    if (!l.couvert) { assert.ok(l.sommet === l.repos && l.sommet > altitude(n)); continue; }
    assert.equal(l.sommet - l.repos, ELASTIQUE);
    assert.ok(l.repos - altitude(n) >= 44, `jour ${n}, écran ${h}`);
    assert.ok(l.repos > l.bord + 30 && l.repos - h < altitude(n), `jour ${n}, écran ${h} : il est à l’écran`);
  }
});

test('le dernier jour de l’année se découvre en entier ; le compte à rebours est juste', () => {
  assert.equal(limites(365, 365, 305).couvert, false);
  assert.equal(limites(362, 365, 305).couvert, true);
  assert.equal(limites(366, 370, 305).couvert, true);
  assert.deepEqual([1, 9, 10, 11].map(joursAvantPaysage), [10, 2, 1, 10]);
  for (const id of Object.values(TEINTE_DE).flat()) assert.ok(THEMES.some((t) => t.id === id), id);
  for (const t of THEMES) assert.equal(teinteNuages(t.id).length, 4);
});

test('les nuages cachent vraiment : pleins en haut, un bord irrégulier en bas, jamais deux fois les mêmes', () => {
  const H = 150, px = peindreNuages(H, 12, teinteNuages('plage')), opaque = (x, y) => px[(y * TUILE + x) * 4 + 3] === 255;
  for (let y = 0; y < H - 46; y++) for (let x = 0; x < TUILE; x++) assert.ok(opaque(x, y), `trou en ${x}, ${y}`);
  const bas = Array.from({ length: TUILE }, (_, x) => { let y = H - 1; while (!opaque(x, y)) y--; return y; });
  for (let x = 0; x < TUILE; x++) for (let y = 0; y < bas[x]; y++) assert.ok(opaque(x, y), `trou en ${x}, ${y}`);
  assert.ok(new Set(bas).size > 10, 'le bord ondule');
  assert.ok(Math.max(...bas) < H, 'il ne descend pas plus bas que prévu');
  assert.notDeepEqual(peindreNuages(H, 13, teinteNuages('plage')), px);
  assert.deepEqual(peindreNuages(H, 12, teinteNuages('plage')), px, 'le même jour, les mêmes nuages');
});

test('un nuage tout seul : bien plein, sans toucher les bords de son image, et toujours le même pour une graine', () => {
  for (const [l, h, g] of [[112, 62, 11], [96, 56, 28], [104, 58, 45], [80, 48, 62], [72, 44, 79], [88, 52, 96]]) { // ceux des îles cachées (monde.js)
    const { px } = peindreCumulus(l, h, g, teinteNuages('plage')), plein = (x, y) => px[(y * l + x) * 4 + 3] === 255;
    let n = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) if (plein(x, y)) n++;
    assert.ok(n > l * h * 0.35 && n < l * h * 0.8, `${l} × ${h} : ${Math.round((100 * n) / (l * h))} %`);
    for (let y = 0; y < h; y++) assert.ok(!plein(0, y) || !plein(l - 1, y), `${l} × ${h} : il fait le tour de son image`);
    for (let x = 0; x < l; x++) assert.ok(!plein(x, 0), `${l} × ${h} : coupé en haut`);
    assert.deepEqual(peindreCumulus(l, h, g, teinteNuages('plage')).px, px);
  }
});
