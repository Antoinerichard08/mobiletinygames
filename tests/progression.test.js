import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { viderMemoire, ecrire } from '../src/core/stockage.js';
import { solde } from '../src/core/etoiles.js';
import { recompenser } from '../src/core/partie.js';
import {
  niveau, etoilesObtenues, etat, niveauCourant, statut, enregistrer, ouvrirDemain, themeDuJour, PAR_THEME, THEMES, JOURS_PREVUS,
} from '../src/progression/niveaux.js';
import { missionsDuJour, signaler, liste, BONUS_COFFRE } from '../src/progression/missions.js';
import '../src/progression/branchement.js';

beforeEach(() => viderMemoire());

const victoire = (details = {}) => ({ gagne: true, details: { indices: 0, erreurs: 0, annulations: 0, coups: 100, pionsRestants: 12, ...details } });

test('les niveaux alternent les 4 jeux et deviennent plus difficiles', () => {
  const jeux = new Set();
  for (let n = 1; n <= 8; n++) jeux.add(niveau(n).jeu);
  assert.equal(jeux.size, 4);
  assert.ok([1, 2, 3, 4, 5].every((n) => niveau(n).niveau === 'facile'), 'le début est facile');
  assert.equal(niveau(PAR_THEME).grandDefi, true);
  assert.equal(niveau(PAR_THEME).cadeau, 'coffre');
  assert.ok(niveau(60).niveau !== 'facile');
  assert.ok(niveau(500).objectif.length > 0, 'la carte continue sans fin');
});

test('étoiles d’un niveau : 1 pour la victoire, +1 par objectif bonus', () => {
  const def = niveau(1);
  assert.equal(etoilesObtenues(def, { gagne: false }), 0);
  assert.equal(etoilesObtenues(def, victoire()), 3);
  assert.equal(etoilesObtenues(def, victoire({ indices: 2, erreurs: 3, coups: 999, pionsRestants: 1, annulations: 4 })), 1);
});

test('la route : un thème tous les dix jours pendant un an, puis elle continue ; jamais deux fois le même jeu de suite', () => {
  assert.equal(JOURS_PREVUS, 365);
  assert.equal(THEMES.length, Math.ceil(JOURS_PREVUS / PAR_THEME));
  for (const cle of ['id', 'nom']) assert.equal(new Set(THEMES.map((t) => t[cle])).size, THEMES.length, 'chaque paysage est unique');
  assert.equal(themeDuJour(10).id, 'plage');
  assert.equal(themeDuJour(11).id, 'prairie');
  assert.equal(themeDuJour(100).id, 'etoiles');
  assert.equal(themeDuJour(101).id, 'lune');
  assert.equal(themeDuJour(365).id, 'fete');
  assert.equal(themeDuJour(371).id, 'plage', 'après un an, on repart de la plage');
  for (let n = 2; n <= 400; n++) assert.notEqual(niveau(n).jeu, niveau(n - 1).jeu, `jours ${n - 1} et ${n}`);
  for (let n = 10; n <= 100; n += 10) assert.ok(niveau(n).grandDefi && niveau(n).pieces > 0);
  assert.equal(niveau(100).etoilesCadeau, 50, 'le centième jour a un grand coffre');
  assert.equal(niveau(365).cadeau, 'coffre');
  assert.equal(niveau(365).etoilesCadeau, 100, 'le dernier jour de l’année, le plus grand');
  assert.ok(niveau(365).grandDefi);
});

test('rythme : un seul nouveau jour par jour, les autres sont fermés, rejouer reste libre', () => {
  const lundi = '2026-10-10', mardi = '2026-10-11';
  assert.equal(statut(1, etat(lundi)), 'ouvert');
  for (const n of [2, 3, 50]) assert.equal(statut(n, etat(lundi)), 'verrouille');
  enregistrer(niveau(1), { gagne: false }, lundi);
  assert.equal(statut(1, etat(lundi)), 'ouvert', 'une partie perdue se retente le jour même');
  enregistrer(niveau(1), victoire(), lundi);
  assert.equal(niveauCourant(etat(lundi)), 2);
  assert.equal(statut(1, etat(lundi)), 'gagne', 'un jour gagné se rejoue');
  assert.equal(statut(2, etat(lundi)), 'demain');
  assert.equal(statut(3, etat(lundi)), 'verrouille');
  enregistrer(niveau(1), victoire(), mardi); // rejouer un jour passé ne ferme pas le nouveau
  assert.equal(statut(2, etat(mardi)), 'ouvert');
  assert.equal(statut(3, etat(mardi)), 'verrouille');
  assert.equal(statut(2, etat('2027-01-01')), 'ouvert', 'une longue absence ne fait rien perdre');
});

test('le mode développeur n’ouvre pas les jours, il peut seulement avancer à demain', () => {
  const avant = globalThis.document;
  globalThis.document = {}; // comme sur un téléphone : DEV_TOUJOURS s'applique
  try {
    assert.equal(statut(2, etat()), 'verrouille');
    enregistrer(niveau(1), victoire());
    assert.equal(statut(2), 'demain');
    ouvrirDemain();
    assert.equal(statut(2), 'ouvert');
    assert.equal(statut(3), 'verrouille');
  } finally { if (avant === undefined) delete globalThis.document; else globalThis.document = avant; }
});

test('une ancienne sauvegarde (trois niveaux par jour) reprend où elle en était', () => {
  ecrire('progression', { etoiles: { 1: 3, 2: 2, 3: 1, 9: 3 }, jetons: 4, jour: '2026-10-09', derniere: null });
  const e = etat('2026-10-10');
  assert.equal(statut(3, e), 'gagne');
  assert.equal(statut(4, e), 'ouvert');
  assert.equal(statut(9, e), 'verrouille', 'pas de jour ouvert loin devant');
  assert.equal(e.jetons, undefined);
});

test('rejouer un niveau pour améliorer son score ne donne que la différence', () => {
  const def = niveau(1);
  const r1 = enregistrer(def, victoire({ indices: 3, erreurs: 2 }), '2026-10-10');
  assert.equal(r1.etoilesNiveau, 1);
  assert.equal(r1.etoilesGagnees, 1);
  const r2 = enregistrer(def, victoire(), '2026-10-10');
  assert.equal(r2.etoilesGagnees, 2);
  const r3 = enregistrer(def, victoire(), '2026-10-10');
  assert.equal(r3.etoilesGagnees, 0);
});

test('cadeaux sur la route : un cadeau au milieu du thème, un coffre à la fin', () => {
  assert.equal(enregistrer(niveau(5), victoire(), '2026-10-10').cadeau, 3);
  assert.equal(enregistrer(niveau(PAR_THEME), victoire(), '2026-10-10').cadeau, 10);
});

test('missions du jour : toujours les mêmes pour une date, 3 différentes', () => {
  const a = missionsDuJour('2026-10-10').map((m) => m.id);
  assert.deepEqual(a, missionsDuJour('2026-10-10').map((m) => m.id));
  assert.equal(new Set(a).size, 3);
  assert.notDeepEqual(a, missionsDuJour('2026-10-11').map((m) => m.id));
});

test('missions : progression, récompense et coffre quand les trois sont faites', () => {
  const jour = '2026-10-10';
  let recompenses = [];
  // on joue jusqu'à tout accomplir (victoires variées en niveau difficile, en défi, sans indice)
  for (let i = 0; i < 12; i++) {
    for (const jeu of ['sudoku', 'solitaire', 'dames', 'backgammon', 'bulles', 'mahjong', 'memory']) {
      recompenses = recompenses.concat(signaler({ jeu, gagne: true, difficulte: 'difficile', defi: { numero: 1 }, details: { indices: 0 }, etoiles: 3 }, jour));
    }
  }
  assert.ok(liste(jour).every((m) => m.faite));
  assert.equal(recompenses.filter((r) => r.texte.includes('coffre')).length, 1);
  assert.equal(recompenses.find((r) => r.texte.includes('coffre')).etoiles, BONUS_COFFRE);
  assert.equal(recompenses.length, 4, '3 missions + le coffre, chacun une seule fois');
});

test('fin de partie en défi : la tirelire reçoit les étoiles du niveau et des missions', () => {
  const avant = solde();
  const def = niveau(1);
  const { etoiles, niveau: res } = recompenser({ jeu: def.jeu, gagne: true, difficulte: def.niveau, defi: { numero: 1, id: 'n1' }, details: victoire().details });
  assert.equal(res.etoilesNiveau, 3);
  assert.equal(etoiles, 3);
  assert.ok(solde() >= avant + 3);
});

test('fin de partie libre : 1 à 3 étoiles selon la difficulté, 1 d’encouragement en cas de défaite', () => {
  assert.equal(recompenser({ jeu: 'dames', gagne: true, difficulte: 'facile' }).etoiles, 1);
  assert.equal(recompenser({ jeu: 'dames', gagne: true, difficulte: 'difficile' }).etoiles, 3);
  assert.equal(recompenser({ jeu: 'dames', gagne: false, difficulte: 'difficile' }).etoiles, 1);
});
