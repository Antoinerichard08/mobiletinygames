// Cohérence graphique : comme dans « Tiny Islands », aucun dessin de l'île n'a de contour noir.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { lirePng } from '../scripts/png.mjs';
import { RACINE } from '../scripts/fichiers-appli.mjs';

/** La part du bord d'un dessin faite de pixels presque noirs. */
function partSombre(im, x0, y0, l, h) {
  const plein = (x, y) => x >= 0 && y >= 0 && x < l && y < h && im.px[((y0 + y) * im.w + x0 + x) * 4 + 3] > 127;
  let bord = 0, sombre = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) {
    if (!plein(x, y) || [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => plein(x + a, y + b))) continue;
    const i = ((y0 + y) * im.w + x0 + x) * 4;
    bord++;
    if (0.3 * im.px[i] + 0.59 * im.px[i + 1] + 0.11 * im.px[i + 2] < 62) sombre++;
  }
  return bord ? sombre / bord : 0;
}

test('aucun dessin n’est cerné de noir', () => {
  const TAILLES = { 'sprites.png': [16, 16], 'vues.png': [16, 16], 'phare.png': [32, 64], 'rose.png': [32, 32], 'route.png': [32, 32], 'poissons.png': [24, 24] };
  for (const f of readdirSync(join(RACINE, 'assets/ile')).filter((n) => n.endsWith('.png') && n !== 'tuiles.png')) {
    const im = lirePng(join(RACINE, 'assets/ile', f));
    const [l, h] = TAILLES[f] || (f.startsWith('batiments') ? [16, 32] : [im.w, im.h]);
    for (let y = 0; y < im.h; y += h) for (let x = 0; x < im.w; x += l) {
      if (f === 'sprites.png' && y < 80) continue; // les villageois : le sombre, c'est leur pantalon (comme dans le pack)
      const p = partSombre(im, x, y, l, h);
      assert.ok(p < 0.5, `${f}, case ${x / l},${y / h} : ${Math.round(p * 100)} % du bord est presque noir`);
    }
  }
});
