// Les ères et les découvertes : le savoir des parties, la recherche, le passage d'une ère à l'autre, les bonus.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  BATIMENTS, DECORS, MODERNISABLES, MINUTE, etatVide, migrer, cle, coord, terrainDe, construire, ameliorer, actualiser, verrouNiveau, estDebloque,
  periode, plafond, stock, ramasser, dureeChantier, troquer, trocMax, ouvrirTout, trouver,
} from '../src/ile/regles.js';
import {
  ERES, NB_ERES, IDS, DECOUVERTES, DECOUVERTE_DE, decouvertesDe, connait, ere, ereDuNiveau, restantes, empechement, chercher, avancerRecherche, actualiserScience,
  majBonus, savoirDePartie, bonus,
} from '../src/ile/science.js';
import { CHAPITRES, noterPartie, etapePhare } from '../src/ile/campagne.js';
import { analyseCampagne } from '../src/ile/journal.js';
import { conseil } from '../src/ile/conseil.js';
import { creerVie } from '../src/ile/vie.js';
import { imageCase } from '../src/ile/peintre.js';
import { BATIS, S } from '../src/core/tuiles.js';
import { lire, ecrire } from '../src/core/stockage.js';

const T0 = 1_800_000_000_000, H = 60 * MINUTE;
const riche = () => true;
const libres = (e) => Object.keys(e.iles[0].terre).filter((k) => terrainDe(e.iles[0], ...coord(k)) === 'herbe' && !e.iles[0].cases[k]);
/** Une île riche, avec sa Maison des savants au niveau n. */
function savants(n = 1) {
  const e = etatVide(), k = libres(e)[0];
  e.ressources = { bois: 99999, pierre: 99999, ble: 99999 };
  e.campagne.chapitre = 48;
  e.iles[0].cases[k] = { type: 'academie', niveau: n, chantier: null, depuis: T0 };
  e.science.ere = n;
  e.science.savoir = 99999;
  return { e, k, xy: coord(k) };
}
const apprendre = (e, ...ids) => { for (const id of ids) e.science.connues[id] = 1; majBonus(e); };

test('six ères dans l’ordre, des découvertes qui ouvrent toutes quelque chose d’utile', () => {
  assert.equal(NB_ERES, 6);
  for (let n = 1; n <= NB_ERES; n++) {
    assert.ok(decouvertesDe(n).length >= 4 && decouvertesDe(n).length <= 6, ERES[n].nom);
    if (n > 1) assert.ok(ERES[n].chapitre > ERES[n - 1].chapitre && ERES[n].chapitre <= CHAPITRES.length);
  }
  const ouverts = [];
  for (const id of IDS) {
    const d = DECOUVERTES[id];
    assert.ok(d.savoir > 0 && d.heures > 0 && d.nom && d.effet && d.mot, id);
    assert.ok(d.ouvre?.length || d.bonus, `${id} : ouvre ou améliore quelque chose`);
    for (const type of d.ouvre || []) { assert.ok(BATIMENTS[type] || DECORS[type], type); ouverts.push(type); }
  }
  assert.equal(new Set(ouverts).size, ouverts.length, 'une seule découverte par nouveauté');
  // plus une ère est avancée, plus elle demande de savoir
  const prix = (n) => decouvertesDe(n).reduce((s, id) => s + DECOUVERTES[id].savoir, 0);
  for (let n = 2; n <= NB_ERES; n++) assert.ok(prix(n) > prix(n - 1), ERES[n].nom);
  assert.deepEqual([1, 5, 6, 7, 8].map(ereDuNiveau), [1, 1, 4, 5, 6]);
});

test('le savoir vient des parties, même perdues ; l’imprimerie en donne un de plus', () => {
  const e = etatVide();
  assert.equal(noterPartie(e, { jeu: 'dames', gagne: false }, 0, '2027-01-01'), 1);
  assert.equal(noterPartie(e, { jeu: 'dames', gagne: true, defi: {} }, 1, '2027-01-01'), 4);
  assert.equal(e.science.savoir, 5);
  apprendre(e, 'imprimerie');
  assert.equal(savoirDePartie(e, { gagne: false }), 2);
});

test('une découverte : elle coûte du savoir et du temps, une partie gagnée l’avance, une seule à la fois', () => {
  const { e } = savants();
  e.science.savoir = 40;
  assert.equal(empechement(e, 'outils', null), 'maison');
  assert.equal(empechement(e, 'fer', true), 'ere');
  assert.equal(empechement(e, 'cadran', true), 'savoir');
  assert.equal(chercher(e, 'outils', true, T0).ok, true);
  assert.equal(e.science.savoir, 40 - DECOUVERTES.outils.savoir);
  assert.equal(empechement(e, 'semis', true), 'en-cours');
  assert.equal(avancerRecherche(e, 20, T0), true);
  assert.equal(e.science.enCours.fin, T0 + 10 * MINUTE);
  assert.equal(actualiserScience(e, T0 + 9 * MINUTE), null);
  actualiser(e, T0 + 10 * MINUTE);
  assert.equal(connait(e, 'outils'), true);
  assert.deepEqual(e.science.annonces, ['d:outils']);
  assert.equal(empechement(e, 'outils', true), 'connue');
});

test('changer d’ère : tout découvrir, attendre son chapitre, agrandir la Maison des savants', () => {
  const { e, xy } = savants();
  assert.deepEqual(verrouNiveau(e, 'academie', 2), { decouvertes: 4, ere: 1 });
  apprendre(e, ...decouvertesDe(1));
  assert.deepEqual(restantes(e, 1), []);
  e.campagne.chapitre = 6;
  assert.deepEqual(verrouNiveau(e, 'academie', 2), { chapitre: 7 });
  // (à un chapitre où Rose ne demande pas de matériaux : donner passerait d'abord)
  e.campagne.chapitre = CHAPITRES.findIndex((c, i) => i >= 6 && !c.buts.some((b) => b.t === 'livrer')) + 1;
  assert.equal(conseil(e, 99, T0).cible.genre, 'case', 'Rose propose de changer d’ère');
  assert.equal(ameliorer(e, 0, ...xy, 99, riche, T0).ok, true);
  assert.equal(ere(e), 1, 'pas avant la fin des travaux');
  actualiser(e, T0 + H);
  assert.equal(ere(e), 2);
  assert.deepEqual(e.science.annonces, ['e:2']);
  assert.equal(verrouNiveau(e, 'academie', 7), null, 'rien après la dernière ère, et pas d’erreur');
});

test('les niveaux 6, 7 et 8 suivent les ères ; les nouveautés suivent les découvertes', () => {
  const { e } = savants(3);
  for (const type of MODERNISABLES) assert.deepEqual(verrouNiveau(e, type, 6), { ere: 4 }, type);
  e.science.ere = 5;
  assert.equal(verrouNiveau(e, 'maison', 7), null);
  assert.deepEqual(verrouNiveau(e, 'maison', 8), { ere: 6 });
  assert.equal(DECOUVERTE_DE.gare, 'rail');
  for (const id of IDS) {
    const { ouvre = [] } = DECOUVERTES[id];
    for (const type of ouvre) assert.equal(estDebloque(e, type), false, type);
    apprendre(e, id);
    for (const type of ouvre) assert.equal(estDebloque(e, type), true, type);
  }
  ouvrirTout(true);
  assert.equal(verrouNiveau(e, 'maison', 8), null, 'mode développeur : tout est ouvert');
  ouvrirTout(false);
});

test('les bonus : récoltes, réserves, chantiers et troc', () => {
  const { e } = savants(), [k] = libres(e), ile = e.iles[0], [x, y] = coord(k), c = { type: 'champ', niveau: 2, chantier: null, depuis: T0 };
  ile.cases[k] = c;
  majBonus(e);
  const p = periode(c, ile), r = plafond(c, ile), d = dureeChantier('maison', 5, e);
  assert.equal(p, periode(c), 'sans découverte, rien ne change');
  apprendre(e, 'semis', 'greniers', 'charpente', 'comptoirs');
  assert.ok(Math.abs(periode(c, ile) - p / 1.25) < 1e-6);
  assert.equal(plafond(c, ile), r * 1.5);
  assert.ok(dureeChantier('maison', 5, e) < d);
  assert.equal(stock(ile, x, y, T0 + 100 * p), r * 1.5);
  assert.equal(ramasser(e, 0, x, y, T0 + 100 * p).n, r * 1.5);
  e.ressources = { bois: 10, pierre: 0, ble: 0 };
  assert.equal(trocMax(e, 'bois'), 5);
  assert.equal(troquer(e, 'bois', 'pierre', 5), true);
  assert.deepEqual(e.ressources, { bois: 0, pierre: 5, ble: 0 });
  assert.equal(bonus(e, 'troc'), 1);
});

test('la Maison des savants produit du savoir, rangé à part', () => {
  const { e, xy } = savants(2);
  e.science.savoir = 0;
  const avant = { ...e.ressources }, { res, n } = ramasser(e, 0, ...xy, T0 + 48 * H);
  assert.equal(res, 'savoir');
  assert.equal(e.science.savoir, n);
  assert.deepEqual(e.ressources, avant);
});

test('une ancienne sauvegarde reçoit la science sans rien perdre', () => {
  const e = etatVide();
  delete e.science;
  for (const ile of e.iles) delete ile.bonus;
  e.ressources.bois = 77;
  const m = migrer(JSON.parse(JSON.stringify(e)), T0);
  assert.deepEqual(m.science, { savoir: 0, connues: {}, enCours: null, ere: 1, annonces: [] });
  assert.equal(m.ressources.bois, 77);
});

test('la fin d’une partie parle du savoir, dès que la Maison des savants existe', () => {
  const { e } = savants();
  e.science.savoir = 100;
  chercher(e, 'poulies', true, T0);
  ecrire('ile', e);
  const lignes = analyseCampagne({ jeu: 'dames', gagne: true }, [], T0, '2027-01-01');
  assert.match(lignes.find((l) => l.genre === 'savoir').texte, /\+2 savoir.*30 minutes/);
  assert.equal(lire('ile', null).science.enCours.fin, T0 + DECOUVERTES.poulies.heures * H - 30 * MINUTE);
});

test('le petit train : il lui faut une gare et quatre rails reliés, et il ne quitte jamais la voie', () => {
  const e = etatVide(), ile = e.iles[0];
  ile.terre = {}; ile.terrain = {}; ile.cases = {};
  for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) ile.terre[cle(x, y)] = 1;
  ile.ext = { x0: 0, y0: 0, x1: 5, y1: 3 };
  const voie = ['0,0', '1,0', '2,0', '2,1', '2,2'];
  for (const k of [...voie, '5,3']) ile.cases[k] = { type: 'rails', niveau: 1 };
  const vie = creerVie(), train = () => vie.entites.find((a) => a.genre === 'train');
  vie.peupler(e);
  assert.equal(train(), undefined);
  ile.cases['1,1'] = { type: 'gare', niveau: 1, chantier: null };
  vie.peupler(e);
  const vues = new Set();
  for (let i = 0; i < 1500; i++) { vie.maj(0.05, null); const k = cle(Math.floor(train().x), Math.floor(train().y)); assert.ok(voie.includes(k), k); vues.add(k); }
  assert.equal(vues.size, voie.length, 'il fait toute la ligne, aller et retour');
  assert.deepEqual(imageCase(ile, 1, 0, T0).nom, 'rails');
});

test('les planches ont la taille que le CSS et les coordonnées attendent', () => {
  const taille = (f) => { const b = readFileSync(new URL(`../assets/ile/${f}.png`, import.meta.url)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  const [l, h] = taille('batiments'), css = readFileSync(new URL('../src/ile/ile.css', import.meta.url), 'utf8');
  assert.deepEqual([l, h], [8 * 16, Object.keys(BATIS).length * 32]);
  assert.ok(css.includes(`calc(var(--e) * ${l}) calc(var(--e) * ${h})`), 'fond des bâtiments en HTML');
  const base = readFileSync(new URL('../src/styles/base.css', import.meta.url), 'utf8'), [ls, hs] = taille('sprites');
  assert.ok(base.includes(`calc(var(--ts) * ${ls / 16}) calc(var(--ts) * ${hs / 16})`), 'fond des sprites en HTML');
  for (const c of [...Object.values(S.decor), S.fiole, S.vapeur, S.train, S.trainFace, ...S.helice]) assert.ok(c[0] < ls / 16 && c[1] < hs / 16);
  assert.deepEqual(taille('phare'), [11 * 32, 64]);
});

test('le dernier chapitre a sa fusée, et le phare devient électrique au chapitre 36', () => {
  const e = etatVide();
  assert.ok(CHAPITRES.at(-1).buts.some((b) => b.type === 'fusee' && b.niveau === 5));
  const phare = (n) => { e.campagne.chapitre = n; return etapePhare(e); };
  assert.deepEqual([26, 27, 36, 37, 48, 49].map(phare), [7, 8, 8, 9, 9, 10]);
  assert.equal(trouver(e, 'fusee'), null);
});
