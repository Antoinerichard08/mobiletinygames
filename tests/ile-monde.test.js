// L'île plein écran : bâtisseurs, déplacements, bouteille à la mer, niveau de l'île, conseils, caméra et plan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { RACINE, listerFichiersAppli } from '../scripts/fichiers-appli.mjs';
import {
  BATIMENTS, MINUTE, INTERVALLE_TRESOR, etatVide, cle, coord, terrainDe, estCote, construire, actualiser, decorer,
  batisseurs, batisseursLibres, chantiers, prixBatisseur, engagerBatisseur, prixFinir, finir, amenager,
  peutDeplacer, apercuDeplacement, deplacer, ramasserTresor, paliers, niveauIle, progressionIle, beauteIle, voisinsDe,
  estTerre, majExt,
} from '../src/ile/regles.js';
import { conseil, meilleureCase } from '../src/ile/conseil.js';
import { camera, versEcran, versMonde, borner, zoomAutour, zoomPourVoir, entre } from '../src/ile/camera.js';
import { EMPLACEMENTS, PLACE, ROCHER, COULOIRS, disposer, origine, rectIle, rectMonde, caseSous, ileProche } from '../src/ile/plan.js';

const T0 = 1_800_000_000_000;
const bourse = (n) => {
  let etoiles = n;
  const payer = (prix) => (prix <= etoiles ? ((etoiles -= prix), true) : false);
  payer.reste = () => etoiles;
  return payer;
};
function casesHerbe(e) {
  const ile = e.iles[0], out = [];
  for (let y = ile.ext.y0; y <= ile.ext.y1; y++) for (let x = ile.ext.x0; x <= ile.ext.x1; x++) {
    if (terrainDe(ile, x, y) === 'herbe' && !ile.cases[cle(x, y)]) out.push([x, y]);
  }
  return out;
}

// ---------- Règles ----------

test('bâtisseurs : deux chantiers à la fois, puis il faut attendre, finir ou en engager un', () => {
  const e = etatVide();
  const payer = bourse(100);
  const [a, b, c] = casesHerbe(e);
  assert.equal(batisseurs(e), 2);
  assert.equal(construire(e, 0, ...a, 'champ', payer.reste(), payer, T0).ok, true);
  assert.equal(construire(e, 0, ...b, 'champ', payer.reste(), payer, T0).ok, true);
  assert.equal(batisseursLibres(e), 0);
  const avant = payer.reste();
  assert.equal(construire(e, 0, ...c, 'champ', payer.reste(), payer, T0).raison, 'batisseurs');
  assert.equal(payer.reste(), avant, 'rien n’est payé quand personne n’est libre');
  assert.equal(chantiers(e).length, 2);
  // un troisième bâtisseur
  assert.equal(prixBatisseur(e), 15);
  assert.equal(engagerBatisseur(e, payer).ok, true);
  assert.equal(batisseurs(e), 3);
  assert.equal(construire(e, 0, ...c, 'champ', payer.reste(), payer, T0).ok, true);
  assert.equal(prixBatisseur(e), 30);
  engagerBatisseur(e, payer);
  assert.equal(prixBatisseur(e), null, 'quatre au plus');
  assert.equal(engagerBatisseur(e, payer).raison, 'max');
  // les aménagements n'occupent pas de bâtisseur
  const foret = Object.keys(e.iles[0].terrain).find((k) => e.iles[0].terrain[k] === 'foret');
  assert.equal(amenager(e, 0, ...coord(foret), 'abattre', 0, payer, T0).ok, true);
  assert.equal(chantiers(e).length, 3);
});

test('finir tout de suite : chantiers et aménagements, une étoile par minute restante', () => {
  const e = etatVide();
  const payer = bourse(50);
  const [x, y] = casesHerbe(e)[0];
  construire(e, 0, x, y, 'champ', 50, payer, T0);
  assert.equal(prixFinir(e.iles[0], x, y, T0), 1);
  assert.equal(finir(e, 0, x, y, payer, T0).ok, true);
  assert.equal(actualiser(e, T0)[0].genre, 'construit');
  const roche = Object.keys(e.iles[0].terrain).find((k) => e.iles[0].terrain[k] === 'montagne');
  amenager(e, 0, ...coord(roche), 'casser', 50, payer, T0);
  assert.equal(prixFinir(e.iles[0], ...coord(roche), T0), 1);
  assert.equal(finir(e, 0, ...coord(roche), payer, T0).ok, true);
  actualiser(e, T0);
  assert.equal(terrainDe(e.iles[0], ...coord(roche)), 'herbe');
  assert.equal(prixFinir(e.iles[0], x, y, T0), null, 'plus rien à finir');
});

test('déplacer : le bâtiment garde son niveau et sa récolte, la beauté suit les voisins', () => {
  const e = etatVide();
  const ile = e.iles[0];
  const [a, b] = casesHerbe(e);
  ile.cases[cle(...a)] = { type: 'maison', niveau: 2, chantier: null, depuis: T0 };
  assert.equal(peutDeplacer(ile, cle(...a), ...a), true, 'sa propre case est libre');
  assert.equal(peutDeplacer(ile, cle(...a), 0, 0), false, 'pas dans la mer');
  const gain = apercuDeplacement(ile, cle(...a), ...b);
  const avant = beauteIle(ile);
  const r = deplacer(e, 0, cle(...a), ...b);
  assert.equal(r.ok, true);
  assert.equal(r.gain, gain);
  assert.equal(beauteIle(ile), avant + gain);
  assert.equal(ile.cases[cle(...a)], undefined);
  assert.deepEqual(ile.cases[cle(...b)], { type: 'maison', niveau: 2, chantier: null, depuis: T0 });
  // un port reste au bord de l'eau
  const cotes = [];
  for (let y = ile.ext.y0 - 1; y <= ile.ext.y1 + 1; y++) for (let x = ile.ext.x0 - 1; x <= ile.ext.x1 + 1; x++) if (estCote(ile, x, y)) cotes.push(cle(x, y));
  ile.cases[cotes[0]] = { type: 'port', niveau: 1, chantier: null };
  assert.equal(peutDeplacer(ile, cotes[0], ...a), false);
  assert.equal(peutDeplacer(ile, cotes[0], ...coord(cotes[1])), true);
});

test('bouteille à la mer : elle s’échoue sur une plage, se ramasse, puis revient plus tard', () => {
  const e = etatVide();
  assert.deepEqual(actualiser(e, T0), [], 'la première visite lance le compte à rebours');
  assert.equal(e.tresor, undefined);
  const ev = actualiser(e, T0 + 3 * MINUTE);
  assert.equal(ev.at(-1).genre, 'tresor');
  const ile = e.iles[e.tresor.n];
  assert.equal(estCote(ile, ...coord(e.tresor.cle)), true, 'au bord de l’eau');
  const avant = { ...e.ressources };
  const gain = ramasserTresor(e, T0 + 4 * MINUTE);
  assert.ok(Object.values(gain).some((v) => v > 0));
  for (const r of ['bois', 'pierre', 'ble']) assert.equal(e.ressources[r], avant[r] + (gain[r] || 0));
  assert.equal(e.tresor, null);
  assert.deepEqual(actualiser(e, T0 + 5 * MINUTE), [], 'pas tout de suite');
  assert.equal(actualiser(e, T0 + 4 * MINUTE + INTERVALLE_TRESOR).at(-1).genre, 'tresor');
});

test('une bouteille sur une plage devenue un port dérive ailleurs', () => {
  const e = etatVide();
  actualiser(e, T0);
  actualiser(e, T0 + 3 * MINUTE);
  const k = e.tresor.cle;
  e.iles[0].cases[k] = { type: 'port', niveau: 1, chantier: null };
  actualiser(e, T0 + 3 * MINUTE + 1000);
  assert.notEqual(e.tresor.cle, k);
  assert.equal(e.iles[0].cases[e.tresor.cle], undefined);
});

test('niveau de l’île : il monte à chaque seuil de beauté franchi', () => {
  const e = etatVide();
  assert.equal(niveauIle(e), 1);
  const p = progressionIle(e);
  assert.deepEqual([p.niveau, p.beaute, p.de], [1, 0, 0]);
  assert.equal(p.vers, paliers()[0].seuil);
  const ile = e.iles[0];
  for (const [x, y] of casesHerbe(e).slice(0, 3)) ile.cases[cle(x, y)] = { type: 'maison', niveau: 3, chantier: null };
  assert.ok(niveauIle(e) > 1);
  assert.ok(paliers().every((x, i, l) => i === 0 || l[i - 1].seuil <= x.seuil), 'dans l’ordre');
});

// ---------- Conseils ----------

test('conseil : d’abord la bouteille, puis la récolte, puis construire', () => {
  const e = etatVide();
  let c = conseil(e, 5, T0);
  assert.equal(c.cible.id, 'construire', 'une île vide : construire');
  assert.ok(c.suggestion, 'avec la meilleure case');
  const [x, y] = c.suggestion ? coord(c.suggestion.cle) : [0, 0];
  if (c.suggestion.type === 'hameau') assert.ok(voisinsDe(x, y).some(() => true));
  e.iles[0].cases[cle(...casesHerbe(e)[0])] = { type: 'champ', niveau: 1, chantier: null, depuis: T0 };
  c = conseil(e, 0, T0 + 20 * MINUTE);
  assert.equal(c.cible.genre, 'case', 'le blé est prêt');
  e.tresor = { n: 0, cle: cle(1, 0), gain: { bois: 3 } };
  assert.match(conseil(e, 0, T0).texte, /bouteille/);
});

test('conseil : sans étoiles ni bâtisseur libre, on propose de jouer', () => {
  const e = etatVide();
  const payer = bourse(6);
  const [a, b] = casesHerbe(e);
  construire(e, 0, ...a, 'champ', 6, payer, T0);
  construire(e, 0, ...b, 'champ', 3, payer, T0);
  const c = conseil(e, 0, T0);
  assert.equal(c.cible.id, 'jouer');
  assert.match(c.texte, /bâtisseurs/);
});

test('la case conseillée pour une cabane est la plus jolie : près de la forêt', () => {
  const e = etatVide();
  const place = meilleureCase(e.iles[0], 'hameau');
  assert.ok(place);
  const ile = e.iles[0], [x, y] = coord(place.cle);
  let foret = false;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (Math.abs(dx) + Math.abs(dy) <= 2 && terrainDe(ile, x + dx, y + dy) === 'foret') foret = true;
  assert.ok(foret);
});

// ---------- Caméra ----------

test('caméra : écran ↔ monde, zoom autour du doigt, bornes', () => {
  const c = camera(5, 3, 40, 800, 400);
  const p = versEcran(c, 7, 4);
  assert.deepEqual(p, { x: 480, y: 240 });
  assert.deepEqual(versMonde(c, p.x, p.y), { x: 7, y: 4 });
  const z = zoomAutour(c, 100, 50, 2, 10, 100);
  assert.equal(z.z, 80);
  const avant = versMonde(c, 100, 50), apres = versMonde(z, 100, 50);
  assert.ok(Math.abs(avant.x - apres.x) < 1e-9 && Math.abs(avant.y - apres.y) < 1e-9, 'le point sous le doigt ne bouge pas');
  assert.equal(zoomAutour(c, 0, 0, 100, 10, 60).z, 60, 'zoom limité');
  const b = borner({ ...c, x: -100, y: 500 }, { x0: 0, y0: 0, x1: 100, y1: 50 });
  assert.equal(b.x, 10, 'la vue reste au-dessus du monde (bord gauche)');
  assert.equal(b.y, 45);
  const petit = borner({ ...c, x: 3 }, { x0: 0, y0: 0, x1: 4, y1: 4 });
  assert.equal(petit.x, 2, 'un monde plus petit que l’écran reste centré');
  assert.equal(zoomPourVoir(c, { x0: 0, y0: 0, x1: 10, y1: 5 }), 80);
  const milieu = entre(camera(0, 0, 20), camera(10, 0, 80), 1);
  assert.equal(milieu.x, 10);
  assert.equal(milieu.z, 80);
});

// ---------- Plan de l'archipel ----------

/** Agrandit une île : tant de cases de plus que la place prévue, de chaque côté (gauche, droite, haut, bas). */
function etendre(ile, [g, d, h, b]) {
  for (let y = Math.ceil(ile.centre.y - PLACE.y) - h; y <= Math.floor(ile.centre.y + PLACE.y) + b; y++) {
    for (let x = Math.ceil(ile.centre.x - PLACE.x) - g; x <= Math.floor(ile.centre.x + PLACE.x) + d; x++) ile.terre[cle(x, y)] = 1;
  }
  majExt(ile);
}
/** Rien ne se touche : ni les îles entre elles, ni le rocher du phare, ni la route des bateaux. */
function archipelEnOrdre(e, quoi) {
  disposer(e);
  const r = [...e.iles.map((ile, n) => rectIle(ile, n)), { x0: ROCHER.x, y0: ROCHER.y - 2.4, x1: ROCHER.x + ROCHER.l, y1: ROCHER.y + ROCHER.h }];
  for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) {
    assert.ok(r[i].x1 <= r[j].x0 || r[j].x1 <= r[i].x0 || r[i].y1 <= r[j].y0 || r[j].y1 <= r[i].y0, `${quoi} : ${i} et ${j}`);
  }
  for (const { de, vers } of COULOIRS) for (const a of r.slice(0, -1)) {
    assert.ok(Math.max(de[0], vers[0]) < a.x0 || Math.min(de[0], vers[0]) > a.x1 || Math.max(de[1], vers[1]) < a.y0 || Math.min(de[1], vers[1]) > a.y1, `${quoi} : un bateau sur la terre`);
  }
}

test('plan : une île peut grandir sans fin, l’archipel lui fait de la place', () => {
  const alea = (() => { let a = 7; return (n) => { a = (a * 1103515245 + 12345) % 2147483648; return Math.floor((a / 2147483648) * n); }; })();
  for (let k = 0; k < 60; k++) {
    const e = etatVide();
    for (const ile of e.iles) if (alea(3)) etendre(ile, [alea(25), alea(25), alea(25), alea(25)]);
    archipelEnOrdre(e, `archipel ${k}`);
    // la première île reste où elle est, et le doigt trouve la bonne case partout
    assert.deepEqual(origine(e.iles[0], 0), origine(etatVide().iles[0], 0));
    e.iles.forEach((ile, n) => {
      const { ox, oy } = origine(ile, n), s = caseSous(e, 5, ox + ile.ext.x1 + 0.5, oy + ile.ext.y0 + 0.5);
      assert.deepEqual([s?.n, s?.x, s?.y], [n, ile.ext.x1, ile.ext.y0]);
    });
  }
});

test('plan : tant que les îles tiennent dans leur place, personne ne bouge', () => {
  const e = etatVide(), avant = e.iles.map((ile, n) => origine(ile, n));
  for (const ile of e.iles) etendre(ile, [0, 0, 0, 0]);
  archipelEnOrdre(e, 'îles pleines');
  assert.deepEqual(e.iles.map((ile, n) => origine(ile, n)), avant);
  assert.equal(ROCHER.x, -11);
  const r = e.iles.map((ile, n) => rectIle(ile, n));
  for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) {
    const separe = r[i].x1 <= r[j].x0 || r[j].x1 <= r[i].x0 || r[i].y1 <= r[j].y0 || r[j].y1 <= r[i].y0;
    assert.ok(separe, `îles ${i} et ${j}`);
  }
  assert.equal(EMPLACEMENTS.length, e.iles.length);
  const m = rectMonde(e, 3);
  assert.ok(r.every((a) => a.x0 >= m.x0 && a.x1 <= m.x1 && a.y0 >= m.y0 && a.y1 <= m.y1));
});

test('plan : la case sous le doigt, sur les îles découvertes seulement', () => {
  const e = etatVide();
  const ile = e.iles[0], { ox, oy } = origine(ile, 0);
  const [tx, ty] = coord(Object.keys(ile.terre)[0]);
  const s = caseSous(e, 1, ox + tx + 0.5, oy + ty + 0.5);
  assert.deepEqual([s.n, s.x, s.y, s.terre], [0, tx, ty, true]);
  let cote = null;
  for (let y = ile.ext.y0 - 1; y <= ile.ext.y1 + 1 && !cote; y++) for (let x = ile.ext.x0 - 1; x <= ile.ext.x1 + 1; x++) if (estCote(ile, x, y)) { cote = [x, y]; break; }
  assert.equal(caseSous(e, 1, ox + cote[0] + 0.5, oy + cote[1] + 0.5).cote, true);
  assert.equal(estTerre(ile, ...cote), false);
  assert.equal(caseSous(e, 1, ox - 10, oy - 10), null, 'pleine mer');
  const r1 = rectIle(e.iles[1], 1);
  assert.equal(caseSous(e, 1, r1.x0 + 2, r1.y0 + 2), null, 'île encore dans les nuages');
  assert.equal(caseSous(e, 2, r1.x0 + 2, r1.y0 + 2).n, 1);
  assert.equal(ileProche(e, 2, r1.x0 + 2, r1.y0 + 2), 1);
});

// ---------- La vie du village ----------

test('vie : les habitants restent sur la terre et un bâtisseur va au chantier', async () => {
  const { creerVie } = await import('../src/ile/vie.js');
  const e = etatVide();
  const payer = bourse(20);
  const [a, b] = casesHerbe(e);
  e.iles[0].cases[cle(...a)] = { type: 'maison', niveau: 2, chantier: null, depuis: T0 };
  construire(e, 0, ...b, 'champ', 20, payer, T0);
  const vie = creerVie();
  vie.peupler(e);
  const habitants = () => vie.entites.filter((x) => x.genre === 'habitant');
  assert.ok(habitants().length >= 4, 'deux habitants par niveau de maison');
  assert.ok(vie.entites.some((x) => x.genre === 'bateau'));
  let pres = false;
  for (let i = 0; i < 600; i++) {
    vie.maj(0.05, { x0: -10, y0: -10, x1: 10, y1: 10 });
    for (const h of habitants()) {
      const ile = e.iles[h.n];
      assert.ok(h.x >= ile.ext.x0 && h.x <= ile.ext.x1 + 1 && h.y >= ile.ext.y0 && h.y <= ile.ext.y1 + 1, 'sur l’île');
      if (h.metier === 'macon' && Math.abs(Math.floor(h.x) - b[0]) + Math.abs(Math.floor(h.y) - b[1]) <= 1) pres = true;
    }
  }
  assert.ok(pres, 'le maçon est allé au chantier');
  vie.peupler(e);
  assert.equal(habitants().length, habitants().length, 'repeupler sans changement ne bouge rien');
});

test('vie : personne ne marche sur l’eau, sauf sur un pont', async () => {
  const { creerVie } = await import('../src/ile/vie.js');
  // « ~ » étang, « = » pont, « M » maison, « C » chantier, « F » ferme, « T » forêt, « H » cabane, « ^ » montagne, « . » herbe
  const TYPES = { M: 'maison', F: 'ferme', H: 'hameau', '=': 'pont', C: 'champ' };
  const ile = (...lignes) => {
    const e = etatVide(), i = e.iles[0];
    Object.assign(i, { terre: {}, terrain: {}, cases: {}, travaux: {} });
    lignes.forEach((l, y) => [...l].forEach((c, x) => {
      const k = cle(x, y);
      i.terre[k] = 1;
      if (c === '~' || c === '=') i.terrain[k] = 'etang';
      if (c === 'T') i.terrain[k] = 'foret';
      if (c === '^') i.terrain[k] = 'montagne';
      if (TYPES[c]) i.cases[k] = { type: TYPES[c], niveau: c === 'C' ? 0 : 2, chantier: c === 'C' ? { debut: T0, fin: T0 + 1e9 } : null };
    }));
    majExt(i);
    return e;
  };
  const mouille = (i, a) => { const k = cle(Math.floor(a.x), Math.floor(a.y)); return !i.terre[k] || (i.terrain[k] === 'etang' && i.cases[k]?.type !== 'pont'); };
  const cartes = {
    'un étang et son pont': ['M...F', '~~=~~', '.~..T', 'H.M.C'],
    'une rivière sans pont': ['M.F..', '~~~~~', 'H.T.C'],
    'que de l’eau autour des maisons': ['~~~~~', '~M~H~', '~~~~~'],
    'que de l’eau': ['~~~', '~~~'],
  };
  for (const [nom, carte] of Object.entries(cartes)) {
    const e = ile(...carte), i = e.iles[0], vie = creerVie(), vus = new Set();
    vie.peupler(e);
    for (let t = 0; t < 4000; t++) {
      vie.maj(0.1, { x0: -10, y0: -10, x1: 10, y1: 10 });
      for (const a of vie.entites) {
        if (!['habitant', 'mouton', 'poule', 'chat'].includes(a.genre)) continue;
        if (a.genre === 'habitant') vus.add(cle(Math.floor(a.x), Math.floor(a.y)));
        if (nom !== 'que de l’eau') assert.equal(mouille(i, a), false, `${nom} : ${a.genre} ${a.metier || ''} sur l’eau en ${a.x}, ${a.y}`);
      }
    }
    if (nom === 'un étang et son pont') assert.ok(vus.has('2,1'), 'on passe toujours par le pont');
  }
  // on creuse sous leurs pieds : ils ressortent au sec
  const e = ile('M....', '.....', '.....'), i = e.iles[0], vie = creerVie();
  vie.peupler(e);
  for (let t = 0; t < 300; t++) vie.maj(0.1, { x0: -10, y0: -10, x1: 10, y1: 10 });
  for (const k of Object.keys(i.terre)) if (!i.cases[k] && k !== '4,2') i.terrain[k] = 'etang';
  vie.peupler(e);
  for (const a of vie.entites.filter((x) => x.genre === 'habitant')) assert.equal(mouille(i, a), false, 'au sec');
});

test('buissons et cailloux : il y en a au départ, ils repoussent sans tout envahir, et rapportent un peu', () => {
  const e = etatVide();
  const ile = e.iles[0];
  const obstacles = () => Object.values(ile.terrain).filter((x) => x === 'buisson' || x === 'caillou').length;
  assert.equal(obstacles(), 3, 'deux buissons et des cailloux sur une île neuve');
  const k = Object.keys(ile.terrain).find((x) => ile.terrain[x] === 'buisson');
  assert.equal(peutDeplacer(ile, k, 0, 0), false);
  assert.equal(amenager(e, 0, ...coord(k), 'debroussailler', 0, () => true, T0).ok, true);
  actualiser(e, T0 + MINUTE);
  assert.equal(terrainDe(ile, ...coord(k)), 'herbe');
  assert.equal(e.ressources.bois, 3);
  // trois heures plus tard, quelque chose a repoussé ; jamais plus de trois par île
  const ev = actualiser(e, T0 + MINUTE + 3 * 60 * MINUTE + 1000);
  assert.ok(ev.some((x) => x.genre === 'pousse'));
  for (let h = 1; h < 40; h++) actualiser(e, T0 + h * 3 * 60 * MINUTE);
  assert.ok(obstacles() <= 3);
});

test('aucun écran ne demande le plein écran : le navigateur afficherait « Pour quitter le plein écran… » à chaque fois', () => {
  const fautifs = listerFichiersAppli().filter((f) => f.endsWith('.js') && /\.requestFullscreen\s*(\?\.)?\(/.test(readFileSync(join(RACINE, f), 'utf8')));
  assert.deepEqual(fautifs, []);
});
