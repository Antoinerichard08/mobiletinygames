// Au bord des chemins : les barrières, haies et murets longent le chemin ; un lampadaire ou un banc se range sur le côté.
import test from 'node:test';
import assert from 'node:assert/strict';
import { etatVide, cle, peutPoser, decorer, retirer, peutDeplacer, deplacer, bordsFermes, auBord, passeEncore, migrer, pointsCase, beauteIle, apercu } from '../src/ile/regles.js';
import { imageCase, morceaux } from '../src/ile/peintre.js';
import { quartsBordure } from '../src/ile/raccords.js';

const T0 = Date.now(), payer = () => true;
/** Une île d'après un plan : c chemin, b barrière sur un chemin, h haie sur un chemin, H maison, . herbe */
function plan(lignes) {
  const e = etatVide(), ile = e.iles[0];
  e.campagne.chapitre = 20;
  Object.assign(e.ressources, { bois: 1e4, pierre: 1e4 });
  Object.assign(ile, { terre: {}, terrain: {}, cases: {}, ext: { x0: 0, y0: 0, x1: lignes[0].length - 1, y1: lignes.length - 1 } });
  lignes.forEach((l, y) => [...l].forEach((ch, x) => {
    ile.terre[cle(x, y)] = 1;
    const c = { c: { type: 'chemin' }, b: { type: 'barriere', sous: 'chemin' }, h: { type: 'haie', sous: 'chemin' }, H: { type: 'maison' } }[ch];
    if (c) ile.cases[cle(x, y)] = { niveau: 1, chantier: null, ...c };
  }));
  return [e, ile];
}
const fermes = (ile, x, y) => Object.entries(bordsFermes(ile, x, y) || {}).filter(([, f]) => f).map(([c]) => c).join('');

test('une barrière se pose sur un chemin, jamais au milieu de l’herbe', () => {
  const [e, ile] = plan(['....', 'ccc.', '....']);
  assert.equal(peutPoser(ile, 1, 0, 'barriere'), false);
  assert.equal(peutPoser(ile, 1, 1, 'barriere'), true);
  assert.equal(peutPoser(ile, 1, 0, 'haie') && peutPoser(ile, 1, 1, 'haie') && peutPoser(ile, 1, 1, 'muret'), true, 'une haie va aussi au jardin');
  const b0 = beauteIle(ile), prevu = apercu(ile, 1, 1, 'barriere');
  assert.equal(decorer(e, 0, 1, 1, 'barriere', 1e6, payer).ok, true);
  assert.equal(beauteIle(ile) - b0, prevu);
  assert.equal(peutPoser(ile, 1, 1, 'haie'), false, 'une seule bordure par case');
  assert.equal(migrer(JSON.parse(JSON.stringify(e)), T0).iles[0].cases['1,1'].sous, 'chemin', 'la sauvegarde la garde');
  assert.equal(peutDeplacer(ile, '1,1', 3, 1), false);
  assert.equal(deplacer(e, 0, '1,1', 2, 1).ok, true);
  assert.equal(ile.cases['1,1'].type, 'chemin');
  retirer(e, 0, 2, 1);
  assert.equal(ile.cases['2,1'].type, 'chemin');
});

test('une barrière d’avant, dans l’herbe, reste où elle est ; on peut la mettre au bord d’un chemin', () => {
  const [e, ile] = plan(['...', 'ccc']);
  ile.cases['1,0'] = { type: 'barriere', niveau: 1, chantier: null };
  assert.equal(migrer(JSON.parse(JSON.stringify(e)), T0).iles[0].cases['1,0'].type, 'barriere');
  assert.equal(bordsFermes(ile, 1, 0), null);
  assert.equal(deplacer(e, 0, '1,0', 1, 1).ok, true);
  assert.equal(fermes(ile, 1, 1), 'ns');
});

test('les bords suivent le chemin : droit, virage, carrefour, bout, maison', () => {
  const [, ile] = plan(['..H..', 'bbbbb', 'b...b', 'b.H.b', 'bbbbb']);
  assert.equal(fermes(ile, 1, 1), 'ns');
  assert.equal(fermes(ile, 2, 1), 's', 'ouvert devant la maison');
  assert.equal(fermes(ile, 0, 1), 'no', 'un virage');
  assert.equal(fermes(ile, 0, 2), 'eo');
  assert.equal(fermes(ile, 2, 4), 's');
  assert.equal(fermes(plan(['bcc'])[1], 0, 0), 'ns', 'le bout reste ouvert');
  assert.equal(fermes(plan(['.c.', 'cbc', '.c.'])[1], 1, 1), '', 'rien en travers d’un carrefour');
  // dans le virage, un angle rentrant relie les deux voisines
  assert.deepEqual(quartsBordure({ n: true, o: true }, (dx, dy) => dx === 1 && dy === 1), [[2, 0], [0, 1], [1, 2], [3, 3]]);
  assert.equal(imageCase(ile, 0, 1, T0).bords.length, 4);
  const noms = new Set();
  morceaux(imageCase(ile, 0, 1, T0), (nom) => noms.add(nom));
  assert.deepEqual([...noms], ['barriere-bord']);
});

test('un lampadaire se range au bord, une statue reste au milieu', () => {
  const [, ile] = plan(['.c.', '.c.', '.c.', 'ccc', '.c.']);
  const poser = (k, type) => { ile.cases[k] = { type, niveau: 1, chantier: null, sous: 'chemin' }; };
  poser('1,1', 'lampadaire');
  assert.deepEqual(auBord(ile, 1, 1), { dx: 6, dy: 0 });
  ile.cases['2,1'] = { type: 'fleurs', niveau: 1, chantier: null };
  assert.deepEqual(auBord(ile, 1, 1), { dx: -6, dy: 0 }, 'du côté où il n’y a rien');
  assert.deepEqual(imageCase(ile, 1, 1, T0).pile[0].slice(1), [-6, 0]);
  poser('0,3', 'banc');
  assert.deepEqual(auBord(ile, 0, 3), { dx: 0, dy: 1 }, 'devant un chemin horizontal');
  poser('1,3', 'lampadaire');
  assert.equal(auBord(ile, 1, 3), null, 'au milieu d’un carrefour, il est à sa place');
  poser('1,1', 'statue');
  assert.equal(auBord(ile, 1, 1), null);
  assert.equal(passeEncore(ile, 1, 1), false);
  poser('1,1', 'arche');
  assert.equal(passeEncore(ile, 1, 1), true, 'on passe sous l’arche');
});

test('un chemin bordé compte toujours comme un chemin', () => {
  const [, ile] = plan(['...', 'ccc']);
  ile.cases['1,0'] = { type: 'lampadaire', niveau: 1, chantier: null };
  const avant = pointsCase(ile, 1, 0);
  ile.cases['1,1'] = { type: 'barriere', niveau: 1, chantier: null, sous: 'chemin' };
  assert.equal(pointsCase(ile, 1, 0), avant);
});
