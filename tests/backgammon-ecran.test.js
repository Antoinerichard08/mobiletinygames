// Un match lancé directement (depuis la route) doit avoir son plateau et ses pions, comme en partie libre.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const code = readFileSync(new URL('../src/games/backgammon/index.js', import.meta.url), 'utf8');
const corps = (nom) => { const m = code.match(new RegExp(`\\n(?:async )?function ${nom}\\([^]*?\\n}\\n`)); assert.ok(m, nom); return m[0]; };

test('le plateau est toujours construit avec l’écran, quel que soit le chemin pour y arriver', () => {
  assert.match(corps('construire'), /construirePlateau\(\)/);
});
test('chaque nouvelle manche pose ses pions', () => {
  assert.match(corps('nouvelleManche'), /placerPions\(/);
});
