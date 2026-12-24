// L'île et les autres jeux (journal), les niveaux à conditions, les couleurs, le troc, les saisons, les raccords.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as regles from '../src/ile/regles.js';
import { existsSync } from 'node:fs';
import {
  BATIMENTS, DECORS, ORDRE_BATIMENTS, ORDRE_DECORS, MODERNISABLES, TEINTES, VICTOIRES_NIVEAU, MINUTE, etatVide, cle, coord, terrainDe, niveauMax, construire, ameliorer,
  decorer, verrouNiveau, teindre, troquer, trocMax, vendre, prixVente, PRIX_VENTE, avancerChantiers, actualiser, dureeChantier, prixAcceleration, cadeauNiveau, stock, toutRamasser,
} from '../src/ile/regles.js';
import { CHAPITRES, buts, pret, changerJeu, donner, terminerChapitre, noterPartie, etapePhare } from '../src/ile/campagne.js';
import { masqueCoins, tuileCoins, masqueVoisins, tuileVoisins, pavage, plusGrandGroupe, CADRE_MASQUE } from '../src/ile/raccords.js';
import { analyseCampagne } from '../src/ile/journal.js';
import { imageCase, imageType, morceaux } from '../src/ile/peintre.js';
import { conseil } from '../src/ile/conseil.js';
import { saisonDuJour, saisonDe, nuit } from '../src/ile/saisons.js';
import { lire, ecrire } from '../src/core/stockage.js';
import { S, BATIS } from '../src/core/tuiles.js';

const T0 = 1_800_000_000_000;
const riche = () => true;
const libres = (e, n = 0) => Object.keys(e.iles[n].terre).filter((k) => terrainDe(e.iles[n], ...coord(k)) === 'herbe' && !e.iles[n].cases[k]);
const plein = (e) => { e.ressources = { bois: 9999, pierre: 9999, ble: 9999 }; return e; };

test('raccords : une matière pleine partout se dessine sans trou, une case seule a ses quatre coins', () => {
  assert.equal(new Set(CADRE_MASQUE).size, 16);
  assert.equal(tuileCoins(0), null);
  const seule = (x, y) => x === 0 && y === 0;
  assert.deepEqual([[0, 0], [1, 0], [0, 1], [1, 1]].map(([x, y]) => masqueCoins(seule, x, y)), [8, 4, 2, 1]);
  assert.equal(pavage(seule, { x0: -1, y0: -1, x1: 1, y1: 1 }).length, 4);
  assert.equal(pavage(() => true, { x0: 0, y0: 0, x1: 2, y1: 2 }).every((p) => p.tuile[0] === tuileCoins(15)[0] && p.tuile[1] === tuileCoins(15)[1]), true);
  assert.equal(masqueVoisins((x, y) => y === 0, 0, 0), 12, 'une haie horizontale se relie à l’est et à l’ouest');
  assert.deepEqual(tuileVoisins(12), [0, 3]);
  assert.equal(plusGrandGroupe(['0,0', '1,0', '1,1', '5,5']), 3);
});

test('chaque bâtiment a tous ses niveaux dessinés, chaque décoration son image', () => {
  for (const type of ORDRE_BATIMENTS) {
    assert.equal(niveauMax(type), type === 'academie' ? 6 : MODERNISABLES.includes(type) ? 8 : 5, type);
    assert.equal(BATIS[type].hauts.length, niveauMax(type), type);
    for (const c of BATIMENTS[type].cout) assert.ok(c.etoiles > 0, `${type} : un prix en étoiles`);
  }
  for (const type of ORDRE_DECORS) {
    const img = imageType(type);
    if (DECORS[type].raccord) assert.ok(existsSync(new URL(`../assets/ile/${type}.png`, import.meta.url)), type);
    else assert.ok(img.c && S.decor[type], type);
  }
  assert.deepEqual(Object.keys(BATIMENTS).sort(), [...ORDRE_BATIMENTS].sort());
  assert.deepEqual(Object.keys(DECORS).sort(), [...ORDRE_DECORS].sort());
  for (const t of Object.keys(TEINTES)) if (t) assert.ok(existsSync(new URL(`../assets/ile/batiments-${t}.png`, import.meta.url)), t);
});

test('images des cases : haies reliées, pont dans le bon sens, forêts variées', () => {
  const e = etatVide(), ile = e.iles[0];
  ile.terre = {}; ile.terrain = {}; ile.cases = {};
  for (let y = 0; y < 3; y++) for (let x = 0; x < 5; x++) ile.terre[cle(x, y)] = 1;
  ile.ext = { x0: 0, y0: 0, x1: 4, y1: 2 };
  for (const x of [0, 1, 2]) ile.cases[cle(x, 0)] = { type: 'haie', niveau: 1 };
  assert.deepEqual(imageCase(ile, 1, 0, T0).c, tuileVoisins(12));
  for (const x of [1, 2, 3]) ile.terrain[cle(x, 1)] = 'etang';
  ile.cases['2,1'] = { type: 'pont', niveau: 1 };
  assert.deepEqual(imageCase(ile, 2, 1, T0).c, S.pontVertical, 'la rivière coule d’ouest en est : on la traverse du nord au sud');
  ile.terrain['4,2'] = 'foret';
  let n = 0;
  morceaux(imageCase(ile, 4, 2, T0), () => { n++; });
  assert.equal(n, 3);
});

test('maisons de jeux : elles grandissent quand on gagne à leur jeu, et donnent des étoiles', () => {
  const e = plein(etatVide());
  e.campagne.chapitre = 26;
  const [x, y] = coord(libres(e)[0]);
  assert.equal(construire(e, 0, x, y, 'bibliotheque', 99, riche, T0).ok, true);
  actualiser(e, T0 + 60 * MINUTE);
  const r = ameliorer(e, 0, x, y, 99, riche, T0 + 60 * MINUTE);
  assert.equal(r.raison, 'verrou');
  assert.deepEqual(r.verrou, { jeu: 'sudoku', victoires: VICTOIRES_NIVEAU[1], faites: 0 });
  for (let i = 0; i < VICTOIRES_NIVEAU[1]; i++) noterPartie(e, { jeu: 'sudoku', gagne: true }, 0, '2027-01-01');
  assert.equal(ameliorer(e, 0, x, y, 99, riche, T0 + 60 * MINUTE).ok, true);
  actualiser(e, T0 + 3 * 24 * 60 * MINUTE);
  assert.ok(stock(e.iles[0], x, y, T0 + 3 * 24 * 60 * MINUTE) >= 1);
  const avant = { ...e.ressources };
  assert.ok(toutRamasser(e, T0 + 3 * 24 * 60 * MINUTE).etoiles >= 1);
  assert.deepEqual(e.ressources, avant, 'les étoiles ne se mélangent pas aux ressources');
});

test('grands niveaux : ils attendent les plans du Gardien, puis une partie gagnée fait avancer le chantier', () => {
  const e = plein(etatVide()), k = libres(e)[0], [x, y] = coord(k);
  e.iles[0].cases[k] = { type: 'maison', niveau: 3, chantier: null };
  assert.deepEqual(verrouNiveau(e, 'maison', 4), { chapitre: 7 });
  e.campagne.chapitre = 7;
  assert.equal(ameliorer(e, 0, x, y, 99, riche, T0).ok, true);
  assert.equal(avancerChantiers(e, 5, T0), 1);
  const c = e.iles[0].cases[k];
  assert.equal(c.chantier.fin, T0 + dureeChantier('maison', 4) - 5 * MINUTE);
  avancerChantiers(e, 30, T0);
  assert.equal(c.chantier.fin, T0, 'jamais avant maintenant');
  assert.ok(prixAcceleration({ chantier: { fin: T0 + 60 * MINUTE } }, T0) <= 15, 'finir un grand chantier reste abordable');
});

test('couleurs de toit et troc', () => {
  const e = etatVide(), k = libres(e)[0], [x, y] = coord(k);
  e.iles[0].cases[k] = { type: 'maison', niveau: 2, chantier: null };
  assert.equal(teindre(e, 0, x, y, 'bleu'), false, 'pas avant le chapitre 6');
  e.campagne.chapitre = 6;
  assert.equal(teindre(e, 0, x, y, 'bleu'), true);
  assert.equal(imageCase(e.iles[0], x, y, T0).teinte, 'bleu');
  assert.equal(teindre(e, 0, x, y, ''), true);
  assert.equal('teinte' in e.iles[0].cases[k], false);
  e.ressources = { bois: 10, pierre: 0, ble: 0 };
  assert.equal(trocMax(e, 'bois'), 3);
  assert.equal(troquer(e, 'bois', 'pierre', 4), false);
  assert.equal(troquer(e, 'bois', 'pierre', 3), true);
  assert.deepEqual(e.ressources, { bois: 1, pierre: 3, ble: 0 });
});

test('les bateaux achètent le surplus contre des étoiles : le prix double, et redescend le lendemain', () => {
  const e = etatVide();
  e.ressources = { bois: 500, pierre: 100, ble: 0 };
  assert.equal(prixVente(e, 'lundi'), PRIX_VENTE);
  assert.equal(vendre(e, 'ble', 'lundi'), false);
  assert.equal(vendre(e, 'etoiles', 'lundi'), false);
  for (const reste of [500 - PRIX_VENTE, 500 - 3 * PRIX_VENTE, 500 - 7 * PRIX_VENTE]) { assert.equal(vendre(e, 'bois', 'lundi'), true); assert.equal(e.ressources.bois, reste); }
  assert.equal(prixVente(e, 'lundi'), 8 * PRIX_VENTE);
  assert.equal(vendre(e, 'bois', 'lundi'), false);
  assert.equal(prixVente(e, 'mardi'), PRIX_VENTE);
  assert.equal(vendre(e, 'pierre', 'mardi'), true);
  assert.deepEqual(e.ressources, { bois: 80, pierre: 40, ble: 0 });
});

test('carnet : changer de jeu, donner pour le phare, finir un chapitre', () => {
  const e = etatVide();
  e.campagne.chapitre = 2;
  const i = CHAPITRES[1].buts.findIndex((b) => b.t === 'gagner');
  assert.equal(changerJeu(e, i, 'bulles'), true);
  noterPartie(e, { jeu: 'bulles', gagne: true }, 1, '2027-01-01');
  assert.equal(buts(e)[i].ok, true);
  noterPartie(e, { jeu: 'dames', gagne: false }, 0, '2027-01-01');
  assert.equal(buts(e).find((b) => b.t === 'jours').fait, 1, 'deux parties le même jour : un seul jour');
  noterPartie(e, { jeu: 'dames', gagne: false }, 0, '2027-01-09');
  e.ressources.bois = 10;
  assert.equal(donner(e, 'bois'), 10);
  e.ressources.bois = 50;
  assert.equal(donner(e, 'bois'), 5, 'jamais plus que demandé');
  assert.equal(e.ressources.bois, 45);
  assert.equal(terminerChapitre(e), null, 'il manque encore le champ');
  e.iles[0].cases[libres(e)[0]] = { type: 'champ', niveau: 1, chantier: null };
  assert.equal(pret(e), true);
  assert.equal(conseil(e, 0, T0).cible.id, 'carnet');
  const r = terminerChapitre(e);
  assert.equal(r.numero, 2);
  assert.ok(r.nouveautes.batiments.includes('academie'), 'la Maison des savants arrive au chapitre 3');
  assert.deepEqual(r.nouveautes.batiments, ORDRE_BATIMENTS.filter((t) => BATIMENTS[t].chapitre === 3));
  assert.equal(buts(e).find((b) => b.t === 'jours').fait, 0, 'le compte repart à zéro');
});

test('le phare grandit au fil des chapitres, et brille à la fin', () => {
  const e = etatVide(), etapes = CHAPITRES.map((_, i) => { e.campagne.chapitre = i + 1; return etapePhare(e); });
  assert.deepEqual([...etapes].sort((a, b) => a - b), etapes);
  assert.equal(etapes[0], 0);
  assert.equal(new Set(etapes).size, 10);
  e.campagne.chapitre = CHAPITRES.length + 1;
  assert.equal(etapePhare(e), 10);
});

test('journal : une partie finie ailleurs compte pour Rose et fait avancer les chantiers', () => {
  const e = plein(etatVide()), [x, y] = coord(libres(e)[0]);
  construire(e, 0, x, y, 'hameau', 99, riche, T0);
  ecrire('ile', e);
  const lignes = analyseCampagne({ jeu: 'dames', gagne: true, defi: { numero: 3 } }, [{ genre: 'mission' }], T0, '2027-01-01');
  assert.ok(lignes.some((l) => l.genre === 'chantier'));
  assert.ok(lignes.some((l) => l.genre === 'campagne' && /accomplie/.test(l.texte)));
  analyseCampagne({ jeu: 'puzzle', gagne: true, details: { taille: 'petit' } }, [], T0, '2027-01-01');
  assert.deepEqual(lire('ile', null).campagne.compteurs, { parties: 2, 'gagner:dames': 1, 'gagner:puzzle': 1, victoires: 2, aventure: 1, missions: 1, jours: 1, puzzles: 1 });
});

test('niveau de l’île : un cadeau par niveau, une seule fois', () => {
  const e = etatVide();
  assert.equal(cadeauNiveau(e), null);
  for (const k of libres(e)) e.iles[0].cases[k] = { type: 'maison', niveau: 3, chantier: null };
  const c = cadeauNiveau(e);
  assert.ok(c.niveau > 1 && c.etoiles >= 2);
  assert.equal(cadeauNiveau(e), null);
});

test('saisons et soir', () => {
  assert.deepEqual([0, 3, 6, 9, 11].map((m) => saisonDuJour(new Date(2027, m, 15))), ['hiver', 'printemps', 'ete', 'automne', 'hiver']);
  assert.equal(saisonDe({ saison: 'automne' }, new Date(2027, 0, 1)), 'automne');
  assert.equal(nuit(12), 0);
  assert.equal(nuit(23), 1);
  assert.ok(nuit(20) > 0 && nuit(20) < 1);
});

test('la boutique : chaque décoration a son rayon, une seule fois, et seuls les chemins restent en main', () => {
  const rangees = [...regles.CHEMINS, ...regles.FAMILLES.flatMap((f) => f.types)];
  assert.deepEqual([...rangees].sort(), Object.keys(regles.DECORS).sort());
  assert.deepEqual([...rangees].sort(), [...regles.ORDRE_DECORS].sort());
  for (const t of Object.keys(regles.DECORS)) {
    assert.equal(regles.rayonDe(t), regles.CHEMINS.includes(t) ? 'chemins' : 'decors', t);
    if (regles.seSuivent(t)) assert.ok(regles.CHEMINS.includes(t), `${t} se pose à la suite : au rayon des chemins`);
  }
  assert.deepEqual(['chemin', 'haie', 'rails', 'banc', 'statue', 'pont'].map(regles.seSuivent), [true, true, true, false, false, false]);
  assert.equal(regles.rayonDe('maison'), 'batiments');
});
