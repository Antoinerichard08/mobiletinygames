import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  nouvellePartie, deplacer, estPermis, piocher, destinationAuto, monterCartes, estGagne, indice, cloner, peutFinirSeul,
} from '../src/games/solitaire/moteur.js';
import { aleaGraine } from '../src/core/outils.js';

// Raccourcis pour fabriquer des cartes : c(rang, couleur, visible) ; couleurs 0 ♠, 1 ♥, 2 ♦, 3 ♣
const c = (r, s, up = true) => ({ r, s, up });
const vide = () => ({ stock: [], waste: [], found: [[], [], [], []], tab: [[], [], [], [], [], [], []], moves: 0 });

test('la donne : 28 cartes en colonnes, 24 dans la pioche, 52 cartes différentes', () => {
  const e = nouvellePartie(aleaGraine(1));
  assert.deepEqual(e.tab.map((col) => col.length), [1, 2, 3, 4, 5, 6, 7]);
  assert.equal(e.stock.length, 24);
  for (const col of e.tab) {
    col.forEach((carte, k) => assert.equal(carte.up, k === col.length - 1, 'seule la dernière carte est visible'));
  }
  const toutes = [...e.stock, ...e.tab.flat()].map((x) => `${x.r}-${x.s}`);
  assert.equal(new Set(toutes).size, 52);
});

test('colonnes : rang inférieur de couleur opposée seulement', () => {
  const e = vide();
  e.tab[0] = [c(8, 0)]; // 8 ♠
  e.waste = [c(7, 0)]; // 7 ♠ : même couleur → refusé
  assert.equal(deplacer(e, { loc: 'waste' }, { loc: 'tab', i: 0 }), false);
  e.waste = [c(6, 1)]; // 6 ♥ : mauvais rang → refusé
  assert.equal(deplacer(e, { loc: 'waste' }, { loc: 'tab', i: 0 }), false);
  e.waste = [c(7, 1)]; // 7 ♥ → accepté
  assert.equal(deplacer(e, { loc: 'waste' }, { loc: 'tab', i: 0 }), true);
  assert.equal(e.tab[0].length, 2);
  assert.equal(e.moves, 1);
});

test('colonne vide : seulement un Roi', () => {
  const e = vide();
  e.waste = [c(12, 1)];
  assert.equal(estPermis(e, { loc: 'waste' }, { loc: 'tab', i: 3 }), false);
  e.waste = [c(13, 1)];
  assert.equal(deplacer(e, { loc: 'waste' }, { loc: 'tab', i: 3 }), true);
});

test('déplacer une suite découvre la carte cachée dessous', () => {
  const e = vide();
  e.tab[0] = [c(2, 3, false), c(9, 2), c(8, 0), c(7, 1)];
  e.tab[1] = [c(10, 0)];
  assert.equal(deplacer(e, { loc: 'tab', i: 0, k: 1 }, { loc: 'tab', i: 1 }), true);
  assert.equal(e.tab[1].length, 4);
  assert.equal(e.tab[0].length, 1);
  assert.equal(e.tab[0][0].up, true, 'la carte cachée est retournée');
});

test('on ne peut pas prendre une carte face cachée', () => {
  const e = vide();
  e.tab[0] = [c(12, 1, false), c(5, 0)];
  e.tab[1] = [c(13, 0)];
  assert.equal(estPermis(e, { loc: 'tab', i: 0, k: 0 }, { loc: 'tab', i: 1 }), false);
});

test('fondations : As d’abord, puis même couleur dans l’ordre, une carte à la fois', () => {
  const e = vide();
  e.waste = [c(2, 1)];
  assert.equal(deplacer(e, { loc: 'waste' }, { loc: 'found', i: 0 }), false, 'pas de 2 sur une fondation vide');
  e.waste = [c(1, 1)];
  assert.equal(deplacer(e, { loc: 'waste' }, { loc: 'found', i: 0 }), true);
  e.waste = [c(2, 2)];
  assert.equal(deplacer(e, { loc: 'waste' }, { loc: 'found', i: 0 }), false, 'pas de 2 ♦ sur l’As ♥');
  e.waste = [c(2, 1)];
  assert.equal(deplacer(e, { loc: 'waste' }, { loc: 'found', i: 0 }), true);
  e.tab[0] = [c(4, 1), c(3, 0)];
  assert.equal(estPermis(e, { loc: 'tab', i: 0, k: 0 }, { loc: 'found', i: 0 }), false, 'pas de suite de cartes sur une fondation');
});

test('pioche : une carte à la fois, puis retour illimité', () => {
  const e = vide();
  e.stock = [c(1, 0, false), c(2, 0, false), c(3, 0, false)];
  assert.equal(piocher(e), 'carte');
  assert.equal(e.waste[0].r, 3);
  assert.equal(e.waste[0].up, true);
  piocher(e);
  piocher(e);
  assert.equal(e.stock.length, 0);
  for (let tour = 0; tour < 5; tour++) {
    assert.equal(piocher(e), 'retour');
    assert.equal(e.stock.length, 3);
    assert.ok(e.stock.every((x) => !x.up));
    assert.equal(e.stock[e.stock.length - 1].r, 3, 'même ordre qu’au premier tour');
    piocher(e); piocher(e); piocher(e);
  }
  const rien = vide();
  assert.equal(piocher(rien), 'vide');
});

test('double-touche : la carte va d’abord sur une fondation, sinon sur une colonne', () => {
  const e = vide();
  e.found[2] = [c(1, 0)];
  e.tab[0] = [c(2, 0)];
  e.tab[1] = [c(3, 1)];
  assert.deepEqual(destinationAuto(e, { loc: 'tab', i: 0, k: 0 }), { loc: 'found', i: 2 });
  e.found[2] = [];
  assert.deepEqual(destinationAuto(e, { loc: 'tab', i: 0, k: 0 }), { loc: 'tab', i: 1 });
  e.tab[4] = [c(13, 0)];
  assert.equal(destinationAuto(e, { loc: 'tab', i: 4, k: 0 }), null, 'un Roi seul ne change pas de colonne vide');
});

test('« Monter les cartes » range tout ce qui peut l’être', () => {
  const e = vide();
  e.tab[0] = [c(3, 1), c(2, 1)];
  e.tab[1] = [c(1, 1)];
  e.waste = [c(1, 0)];
  assert.equal(monterCartes(e), 4);
  assert.equal(e.found.flat().length, 4);
  assert.equal(monterCartes(e), 0);
});

test('victoire quand les 52 cartes sont sur les fondations', () => {
  const e = vide();
  for (let s = 0; s < 4; s++) for (let r = 1; r <= 12; r++) e.found[s].push(c(r, s));
  for (let s = 0; s < 4; s++) e.tab[s] = [c(13, s)];
  assert.equal(estGagne(e), false);
  monterCartes(e);
  assert.equal(estGagne(e), true);
});

test('l’indice propose un coup permis', () => {
  for (let graine = 1; graine <= 50; graine++) {
    const e = nouvellePartie(aleaGraine(graine));
    const h = indice(e);
    assert.ok(h, 'au début, il y a toujours au moins la pioche');
    if (!h.pioche) assert.ok(estPermis(e, h.o, h.dest));
  }
});

test('parties automatiques en suivant les indices : jamais de coup interdit, cartes conservées', (t) => {
  let gagnees = 0;
  for (let graine = 1; graine <= 40; graine++) {
    const e = nouvellePartie(aleaGraine(graine));
    let piochesDeSuite = 0;
    for (let tour = 0; tour < 1500 && !estGagne(e); tour++) {
      const h = indice(e);
      if (!h) break;
      if (h.pioche) {
        if (++piochesDeSuite > e.stock.length + e.waste.length + 1) break; // tour de pioche sans rien trouver
        piocher(e);
      } else {
        piochesDeSuite = 0;
        const avant = cloner(e);
        assert.ok(deplacer(e, h.o, h.dest), 'le coup proposé est accepté');
        assert.notDeepEqual(e, avant);
      }
      const n = e.stock.length + e.waste.length + e.found.flat().length + e.tab.flat().length;
      assert.equal(n, 52);
    }
    if (estGagne(e)) gagnees++;
  }
  t.diagnostic(`${gagnees} parties gagnées sur 40 en suivant seulement les indices`);
});

// ---------- Version 2 : tirage par 3, solveur, donnes gagnables ----------
import { estGagnable } from '../src/games/solitaire/solveur.js';
import { preparerDonne } from '../src/games/solitaire/donne.js';

test('pioche par trois : trois cartes retournées d’un coup, la dernière jouable', () => {
  const e = vide();
  e.tirage = 3;
  e.stock = [c(1, 0, false), c(2, 0, false), c(3, 0, false), c(4, 0, false)];
  piocher(e);
  assert.deepEqual(e.waste.map((x) => x.r), [4, 3, 2]);
  assert.equal(e.stock.length, 1);
  piocher(e);
  assert.equal(e.waste.length, 4, 'il ne restait qu’une carte');
  assert.equal(piocher(e), 'retour');
  assert.equal(e.stock.length, 4);
});

test('solveur : une position déjà gagnée est reconnue', () => {
  const e = vide();
  for (let s = 0; s < 4; s++) for (let r = 1; r <= 12; r++) e.found[s].push(c(r, s));
  for (let s = 0; s < 4; s++) e.tab[s] = [c(13, s)];
  assert.equal(estGagnable(e), true);
});

test('solveur : une position bloquée est reconnue perdue', () => {
  const e = vide();
  e.tab[0] = [c(1, 0, false), c(2, 0)]; // l’As est sous le 2 de pique, qui ne peut aller nulle part
  assert.equal(estGagnable(e), false);
});

test('donnes gagnables : le solveur confirme chaque donne Facile et Moyen', () => {
  for (const niveau of ['facile', 'moyen']) {
    for (let g = 1; g <= 4; g++) {
      const e = preparerDonne(niveau, { alea: aleaGraine(1000 + g) });
      assert.equal(e.tirage, niveau === 'facile' ? 1 : 3);
      assert.equal(estGagnable(e, { tirage: e.tirage, limite: 1500 }), true, `${niveau} ${g}`);
    }
  }
});

test('niveau Difficile : donne au hasard, trois cartes à la fois', () => {
  const e = preparerDonne('difficile', { alea: aleaGraine(5) });
  assert.equal(e.tirage, 3);
  assert.equal(e.stock.length, 24);
});

test('en suivant les indices, une donne gagnable se gagne toujours', async () => {
  const { conseiller, versCoup, estFaite, resteUnCoup } = await import('../src/games/solitaire/conseil.js');
  const { preparerDonne } = await import('../src/games/solitaire/donne.js');
  for (const [niveau, graine] of [['facile', 3], ['facile', 11], ['moyen', 5], ['moyen', 8]]) {
    const jeu = preparerDonne(niveau, { alea: aleaGraine(graine) }), depart = cloner(jeu);
    let plan = null, k = 0;
    while (!estGagne(jeu) && !peutFinirSeul(jeu)) {
      assert.ok(++k < 1200, `${niveau} : la partie avance`);
      while (plan?.length && estFaite(jeu, plan[0])) plan.shift();
      let c = plan?.length ? versCoup(jeu, plan[0]) : null;
      if (!c) { plan = conseiller(jeu).chemin; assert.ok(plan, `${niveau} : toujours un chemin`); c = versCoup(jeu, plan[0]); }
      if (c.pioche) piocher(jeu);
      else assert.ok(deplacer(jeu, c.o, c.dest));
      if (k % 70 === 0) plan = null; // comme si l'on avait joué autre chose entre-temps
    }
    assert.ok(resteUnCoup(depart));
  }
});

test('une partie bloquée : l’indice ramène au dernier bon endroit', async () => {
  const { conseiller, resteUnCoup } = await import('../src/games/solitaire/conseil.js');
  const C = (s, r, up = true) => ({ s, r, up });
  // rien ne peut bouger : l'as de pique est caché sous un roi, et les autres cartes ne s'emboîtent pas
  const bloque = { stock: [], waste: [], moves: 9, tirage: 1, found: [[], [], [], []], tab: [[C(0, 1, false), C(1, 13)], [C(2, 2)], [C(1, 2)], [C(3, 9)], [C(0, 9)], [C(2, 5)], [C(1, 5)]] };
  assert.equal(resteUnCoup(bloque), false);
  assert.deepEqual(conseiller(bloque), { aucun: true });
  const complet = (r) => Array.from({ length: r }, (_, k) => k + 1);
  const bon = { stock: [], waste: [C(0, 13)], moves: 3, tirage: 1, found: [complet(12).map((r) => C(0, r)), complet(13).map((r) => C(1, r)), complet(13).map((r) => C(2, r)), complet(13).map((r) => C(3, r))], tab: [[], [], [], [], [], [], []] };
  assert.deepEqual(conseiller(bloque, [bon, bloque]), { retour: 2 });
});

test('dans l’Aventure, même une donne difficile peut se gagner', async () => {
  const { calculer, preparerDonne } = await import('../src/games/solitaire/donne.js');
  const { estGagnable } = await import('../src/games/solitaire/solveur.js');
  for (let n = 0; n < 4; n++) {
    const { etat } = calculer({ niveau: 'difficile', route: true });
    assert.equal(etat.tirage, 3);
    assert.equal(estGagnable(etat, { tirage: 3, limite: 3000 }), true);
  }
  assert.equal(preparerDonne('difficile').tirage, 3);
});
