import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { viderMemoire, ecrire, lire } from '../src/core/stockage.js';
import { solde, ajouterEtoiles } from '../src/core/etoiles.js';
import { recompenser } from '../src/core/partie.js';
import {
  niveau, etoilesObtenues, etat, niveauCourant, statut, enregistrer, ouvrirDemain, vautLeJour, conditionDuJour, avancerAuPassage, estPasse, passerLeJour, PRIX_PASSER, themeDuJour, PAR_THEME, THEMES, JOURS_PREVUS,
} from '../src/progression/niveaux.js';
import { missionsDuJour, jeuPrecis, signaler, liste, BONUS_COFFRE } from '../src/progression/missions.js';
import '../src/progression/branchement.js';
import { attentes } from '../src/ile/attentes.js';
import { etatVide } from '../src/ile/regles.js';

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

test('la route : gagner rapporte comme une partie libre, plus les objectifs réussis pour la première fois ; rejouer rapporte encore', () => {
  const def = niveau(1);
  const r1 = enregistrer(def, victoire({ indices: 3, erreurs: 2 }), '2026-10-10');
  assert.equal(r1.etoilesNiveau, 1);
  assert.equal(r1.etoilesGagnees, 2);
  const r2 = enregistrer(def, victoire(), '2026-10-10');
  assert.equal(r2.etoilesGagnees, 4);
  const r3 = enregistrer(def, victoire(), '2026-10-10');
  assert.equal(r3.etoilesGagnees, 2, 'jamais moins qu’une partie libre');
  assert.equal(enregistrer(def, { gagne: false }, '2026-10-10').etoilesGagnees, 1);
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
  assert.equal(etoiles, 4, 'deux pour la partie facile, deux pour les objectifs');
  assert.ok(solde() >= avant + 4);
});

test('fin de partie libre : 2 à 4 étoiles selon la difficulté, 1 d’encouragement en cas de défaite', () => {
  assert.equal(recompenser({ jeu: 'dames', gagne: true, difficulte: 'facile' }).etoiles, 2);
  assert.equal(recompenser({ jeu: 'dames', gagne: true, difficulte: 'difficile' }).etoiles, 4);
  assert.equal(recompenser({ jeu: 'dames', gagne: false, difficulte: 'difficile' }).etoiles, 1);
  assert.equal(recompenser({ jeu: 'backgammon', gagne: true, difficulte: 'facile', details: { longueur: 5 } }).etoiles, 10, 'un long match rapporte autant que plusieurs parties');
});

test('un puzzle terminé compte comme une partie : étoiles selon sa taille, savoir, demandes de Rose', () => {
  assert.deepEqual(['petit', 'moyen', 'grand'].map((taille) => recompenser({ jeu: 'puzzle', gagne: true, details: { taille } }).etoiles), [3, 5, 8]);
  const { compteurs } = lire('ile', null).campagne;
  assert.equal(compteurs.puzzles, 3);
  assert.equal(compteurs.parties, 3);
});

test('tous les jeux sont sur la route à partir du troisième thème, et chaque jour y est faisable', () => {
  const jeux = new Set([...Array(PAR_THEME)].map((_, k) => niveau(21 + k).jeu));
  assert.deepEqual([...jeux].sort(), ['backgammon', 'bulles', 'dames', 'mahjong', 'memory', 'solitaire', 'sudoku']);
  for (let n = 21; n <= 400; n++) {
    const def = niveau(n);
    assert.ok(def.nomJeu && def.objectif && def.bonus.length === 2, `jour ${n}`);
    if (def.jeu === 'memory') assert.equal(etoilesObtenues(def, { gagne: true, details: { indices: 0, essais: 18 } }), 3);
    if (def.jeu === 'mahjong') assert.equal(etoilesObtenues(def, { gagne: true, details: { indices: 1, annulations: 0 } }), 2);
  }
});

test('missions : elles changent vraiment d’un jour à l’autre', () => {
  let pareilles = 0;
  for (let j = 1; j < 28; j++) {
    const p = (x) => `2027-02-${String(x).padStart(2, '0')}`, hier = missionsDuJour(p(j)).map((m) => m.id);
    pareilles += missionsDuJour(p(j + 1)).filter((m) => hier.includes(m.id)).length;
    assert.equal(new Set(hier).size, 3);
    const precis = missionsDuJour(p(j)).filter(jeuPrecis).length;
    assert.ok(precis === 1 || precis === 2, `${precis} jeux imposés`);
  }
  assert.ok(pareilles <= 9, `${pareilles} missions répétées en un mois`);
});

test('qui attend quel jeu : Rose, le voisin et les missions', () => {
  const e = etatVide();
  e.campagne.chapitre = 6; // Bulles et Sudoku
  e.services = { ...e.services, liste: [{ t: 'jouer', jeu: 'dames', qui: 0, n: 1, base: 0, fait: 0 }] };
  const a = attentes(e);
  assert.ok(a.bulles.some((x) => x.genre === 'rose' && x.texte === 'Rose 0/3'));
  assert.ok(a.sudoku.some((x) => x.genre === 'rose'));
  assert.ok(a.dames.some((x) => x.genre === 'voisin'));
  const missions = Object.values(a).flat().filter((x) => x.genre === 'mission').length;
  assert.equal(missions, liste().filter((m) => m.id === 'niveau' || jeuPrecis(m)).length);
  e.services.parties.dames = 1;
  assert.ok(!(attentes(e).dames || []).some((x) => x.genre === 'voisin'), 'c’est joué');
  assert.deepEqual(Object.values(attentes()).flat().filter((x) => !['mission', 'aventure'].includes(x.genre)), [], 'sans île, rien que les missions et l’Aventure');
  assert.deepEqual(attentes().sudoku.filter((x) => x.genre === 'aventure'), [{ genre: 'aventure', texte: 'Aventure' }], 'le jour 1 demande un Sudoku');
  enregistrer(niveau(1), victoire());
  assert.ok(!Object.values(attentes()).flat().some((x) => x.genre === 'aventure'), 'le jour 2 n’ouvre que demain');
});

test('une partie libre gagnée fait avancer la route toute seule, si elle vaut l’objectif du jour', () => {
  const libre = (plus = {}) => recompenser({ jeu: 'sudoku', difficulte: 'facile', ...victoire(), ...plus });
  assert.equal(niveau(1).jeu, 'sudoku');
  libre({ gagne: false });
  libre({ jeu: 'memory' });
  assert.equal(niveauCourant(), 1, 'perdue, ou un autre jeu : la route attend');

  const avant = solde(), r = libre();
  const ligne = r.bonus.find((b) => b.genre === 'aventure');
  assert.equal(niveauCourant(), 2);
  assert.equal(etat().etoiles[1], 3, 'les étoiles du jour comptent comme sur la route');
  assert.match(ligne.texte, /jour 1 réussi, 3 étoiles sur 3/);
  assert.equal(r.etoiles, 2, 'l’écran montre la partie d’un côté, la route de l’autre');
  assert.equal(solde() - avant, r.etoiles + r.bonus.reduce((s, b) => s + b.etoiles, 0), 'tout ce qui est annoncé est versé, une seule fois');
  assert.equal(etat().derniere.numero, 1, 'et la route s’animera à la prochaine visite');

  libre({ jeu: niveau(2).jeu, difficulte: 'difficile' });
  assert.equal(niveauCourant(), 2, 'un seul nouveau jour par jour');
});

test('une partie libre plus facile ou plus courte que l’objectif du jour ne le remplace pas', () => {
  const jours = Array.from({ length: 365 }, (_, i) => niveau(i + 1));
  const partie = (def, plus = {}) => ({ jeu: def.jeu, gagne: true, difficulte: def.niveau, details: { taille: def.jeu === 'dames' ? def.taille : undefined, longueur: def.longueur }, ...plus });
  for (const def of jours) assert.ok(vautLeJour(def, partie(def)), `jour ${def.numero}`);
  const dur = jours.find((d) => d.jeu === 'sudoku' && d.niveau === 'difficile'), grand = jours.find((d) => d.taille === 10), match = jours.find((d) => d.longueur === 3);
  assert.ok(!vautLeJour(dur, partie(dur, { difficulte: 'moyen' })));
  assert.ok(vautLeJour(jours[0], partie(jours[0], { difficulte: 'difficile' })), 'plus difficile, c’est bien aussi');
  assert.ok(!vautLeJour(grand, partie(grand, { details: { taille: 8 } })));
  assert.ok(!vautLeJour(match, partie(match, { details: { longueur: 1 } })));
  assert.deepEqual([dur, grand, match].map((d) => conditionDuJour(d).length > 0), [true, true, true], 'et l’étiquette du jeu le dit');
});

test('le bon jeu mais trop facile : la route attend, et l’écran de fin dit quoi choisir', () => {
  const n = Array.from({ length: 60 }, (_, i) => niveau(i + 1)).find((d) => d.jeu === 'memory' && d.niveau === 'moyen').numero;
  ecrire('progression', { etoiles: Object.fromEntries(Array.from({ length: n - 1 }, (_, i) => [i + 1, 1])), derniere: null, gagneLe: null });
  const jouer = (difficulte) => recompenser({ jeu: 'memory', difficulte, gagne: true, details: { indices: 0, essais: 10 } }).bonus.find((b) => b.genre === 'aventure');
  const mot = jouer('facile');
  assert.match(mot.texte, /choisissez « moyen »/);
  assert.equal(mot.etoiles, 0);
  assert.equal(niveauCourant(), n);
  assert.match(jouer('moyen').texte, /réussi/);
  assert.equal(niveauCourant(), n + 1);
});

test('la mission « un jour de l’Aventure » se fait aussi avec une partie libre, et l’île la compte', () => {
  const jour = Array.from({ length: 40 }, (_, i) => `2026-10-${String(i + 1).padStart(2, '0')}`).slice(0, 31).find((j) => missionsDuJour(j).some((m) => m.id === 'niveau'));
  const route = avancerAuPassage({ jeu: 'sudoku', difficulte: 'facile', ...victoire() }, jour);
  const r = { jeu: 'sudoku', difficulte: 'facile', ...victoire(), etoiles: 2 };
  assert.ok(!signaler(r, jour).some((b) => /Aventure/.test(b.texte)), 'une partie ordinaire ne suffit pas');
  assert.ok(signaler({ ...r, defi: route.defi }, jour).some((b) => /Aventure/.test(b.texte)));
});

test('passer un jour trop difficile : cher, le suivant s’ouvre tout de suite, et on peut revenir le gagner', () => {
  const jour = '2026-10-05';
  ajouterEtoiles(PRIX_PASSER - 1, 'essai');
  assert.equal(passerLeJour(jour), 0, 'il manque une étoile');
  assert.equal(niveauCourant(), 1);
  assert.equal(solde(), PRIX_PASSER - 1, 'rien n’est pris');

  ajouterEtoiles(1, 'essai');
  assert.equal(passerLeJour(jour), 1);
  assert.equal(solde(), 0);
  assert.deepEqual([niveauCourant(), statut(1, etat(jour)), statut(2, etat(jour)), estPasse(1)], [2, 'gagne', 'ouvert', true]);
  assert.equal(etat().etoiles[1] || 0, 0, 'passé, pas gagné');

  // revenir gagner le jour 1 : ses étoiles, sans fermer le jour 2 ni refaire marcher le personnage
  const r = enregistrer(niveau(1), victoire(), jour);
  assert.ok(r.etoilesGagnees > 0);
  assert.equal(estPasse(1), false);
  assert.equal(etat().derniere.nouveau, false);
  assert.equal(statut(2, etat(jour)), 'ouvert');
  assert.equal(niveauCourant(), 2);
  // et le jour 2 gagné, le 3 attend demain comme d'habitude
  enregistrer(niveau(2), victoire(), jour);
  assert.equal(statut(3, etat(jour)), 'demain');
  ajouterEtoiles(PRIX_PASSER, 'essai');
  assert.equal(passerLeJour(jour), 0, 'un jour qui n’est pas ouvert ne se passe pas');
});

test('après deux défaites sur le jour en cours, l’écran rappelle qu’on peut le passer', () => {
  const perdue = { gagne: false, details: {} };
  assert.doesNotMatch(enregistrer(niveau(1), perdue).texte, /passer/);
  assert.match(enregistrer(niveau(1), perdue).texte, /passer/);
  enregistrer(niveau(1), victoire());
  assert.doesNotMatch(enregistrer(niveau(2), perdue).texte, /passer/, 'le compte repart à chaque jour');
});
