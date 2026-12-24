// La nature, la météo, les petits services et les décorations de chaque niveau.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as N from '../src/ile/nature.js';
import { TEMPS, tempsDuCiel, tempsDe, previsions, surprise } from '../src/ile/meteo.js';
import { SERVICES_PAR_JOUR, TOUS_LES, PAQUET, VOISINS, demanderServices, avancementService, rendreService, texteService, butService, noterPartieService } from '../src/ile/services.js';
import { DECORS, DECORS_NIVEAU, SEUILS_NIVEAU, etatVide, migrer, cle, decorer, retirer, estDebloque, estCadeau, cadeauxEnReserve, niveauIle } from '../src/ile/regles.js';
import { S } from '../src/core/tuiles.js';

const d = (m, j, h = 12, min = 0) => new Date(2026, m - 1, j, h, min);
const SAISON = (m) => ['hiver', 'hiver', 'printemps', 'printemps', 'printemps', 'ete', 'ete', 'ete', 'automne', 'automne', 'automne', 'hiver'][m - 1];
const MIN = 60000;
/** Une petite île avec une maison, sur de l'herbe. */
function ile(...types) {
  const e = etatVide(), libres = Object.keys(e.iles[0].terre).filter((k) => !e.iles[0].terrain[k]);
  types.forEach((type, i) => { e.iles[0].cases[libres[i]] = { type, niveau: 1, depuis: 0 }; });
  return e;
}

test('chaque saison a de quoi pêcher, semer et regarder', () => {
  for (const s of ['printemps', 'ete', 'automne', 'hiver']) {
    assert.ok(N.graines(s).length >= 4, `graines ${s}`);
    assert.ok(N.graines(s).some((id) => N.niveauPour(id) === 1), `une graine facile, ${s}`);
    assert.ok(N.especesDe('papillon').filter((id) => N.deSaison(id, s)).length >= 3, `papillons ${s}`);
  }
  for (const id of N.IDS) { assert.ok(N.ESPECES[id].genre === 'poisson' || S.nature[id], `dessin de ${id}`); assert.ok(N.ESPECES[id].saisons.length && N.ESPECES[id].mot); }
});

test('le matin apporte des appâts et des papillons, une seule fois par jour', () => {
  const e = etatVide();
  assert.ok(N.matin(e, d(6, 1), 'ete', 0));
  assert.equal(e.nature.appats, N.APPATS_PAR_JOUR);
  assert.equal(N.papillonsRestants(e), 1, 'le premier matin, toujours un papillon');
  assert.equal(N.matin(e, d(6, 1, 20), 'ete', 0), false);
  for (let j = 2; j < 20; j++) N.matin(e, d(6, j), 'ete', 12);
  assert.equal(e.nature.appats, N.APPATS_MAX);
});

test('les papillons sont rares, un peu moins sur une île fleurie, et la collection se remplit dans l’année', () => {
  const parAn = [0, 6, 14].map((fleurs) => {
    const e = etatVide();
    let vus = 0;
    for (let j = 0; j < 365; j++) {
      const date = d(1, 1 + j), n = (N.matin(e, date, ['hiver', 'printemps', 'ete', 'automne'][Math.floor(((date.getMonth() + 1) % 12) / 3)], fleurs), N.papillonsRestants(e));
      assert.ok(n <= 1);
      vus += n;
      if (n) N.attraper(e, 0, date);
    }
    assert.ok(N.combien(e, 'papillon').vus >= 9, `${fleurs} fleurs : ${N.combien(e, 'papillon').vus} espèces`);
    return vus;
  });
  assert.ok(parAn[0] > 90 && parAn[0] < 170 && parAn[0] < parAn[1] && parAn[1] < parAn[2] && parAn[2] < 290, parAn.join(' '));
});

test('une nouveauté vaut plus d’étoiles, puis une étoile, puis du blé', () => {
  const e = etatVide();
  e.nature.appats = 20;
  const sardine = { id: 'sardine', cm: 16 };
  const premiere = N.pecher(e, sardine, d(6, 1));
  assert.deepEqual([premiere.nouveau, premiere.etoiles, e.nature.appats], [true, 2, 19]);
  const suite = [...Array(12)].map(() => N.pecher(e, sardine, d(6, 1)));
  assert.equal(suite.reduce((s, g) => s + g.etoiles, 0), N.GAINS_PAR_JOUR);
  assert.ok(suite[11].ble > 0 && e.ressources.ble > 0);
  assert.equal(N.pecher(e, sardine, d(6, 2)).etoiles, 1);
  e.nature.appats = 0;
  assert.equal(N.pecher(e, sardine, d(6, 2)), null);
});

test('un papillon ne se regarde qu’une fois', () => {
  const e = etatVide();
  N.matin(e, d(6, 1), 'ete', 0);
  assert.ok(N.attraper(e, 0, d(6, 1)).nouveau);
  assert.equal(N.attraper(e, 0, d(6, 1)), null);
  assert.equal(N.papillonsRestants(e), 0);
});

test('le potager : semer, arroser une fois, cueillir quand c’est mûr', () => {
  const e = etatVide(), g = N.graines('ete')[0], duree = N.ESPECES[g].minutes * MIN;
  assert.equal(N.semer(e, 4, g, 0, 'ete', 1), false, 'quatre carrés au niveau 1');
  assert.ok(N.semer(e, 2, g, 0, 'ete', 1));
  assert.equal(N.semer(e, 2, g, 0, 'ete', 1), false, 'déjà pris');
  assert.equal(N.cueillir(e, 2, 1, d(6, 1)), null);
  assert.ok(N.arroser(e, 2, 0));
  assert.equal(N.arroser(e, 2, 0), false);
  assert.equal(N.etatCarre(e.nature.jardin[2], duree / 2 - 1), 'pousse');
  assert.equal(N.mursAuJardin(e, duree / 2), 1);
  assert.equal(N.cueillir(e, 2, duree / 2, d(6, 1)).id, g);
  assert.equal(e.nature.jardin[2], null);
  const horsSaison = N.especesDe('jardin').find((id) => !N.deSaison(id, 'ete'));
  assert.equal(N.semer(e, 0, horsSaison, 0, 'ete', 5), false);
  N.semer(e, 0, g, 0, 'ete', 1); N.semer(e, 1, g, 0, 'ete', 1);
  assert.equal(N.pluieAuJardin(e, 0), 2);
  assert.equal(N.pluieAuJardin(e, 0), 0);
});

test('le musée remercie une fois, et sa décoration revient dans la réserve si on la retire', () => {
  const e = ile('maison');
  for (const id of N.especesDe('poisson')) e.nature.vus[id] = 1;
  const r = N.REMERCIEMENTS.find((x) => x.collection === 'poisson' && x.decor);
  assert.ok(N.aRecevoir(e, 0).includes(r));
  assert.equal(estDebloque(e, r.decor), false);
  assert.ok(N.recevoir(e, r.id, 0));
  assert.equal(N.recevoir(e, r.id, 0), null);
  assert.ok(estCadeau(r.decor) && estDebloque(e, r.decor));
  const [x, y] = Object.keys(e.iles[0].terre).find((k) => !e.iles[0].terrain[k] && !e.iles[0].cases[k]).split(',').map(Number);
  assert.ok(decorer(e, 0, x, y, r.decor, 0, () => true).ok);
  assert.equal(cadeauxEnReserve(e, r.decor), 0);
  retirer(e, 0, x, y);
  assert.equal(cadeauxEnReserve(e, r.decor), 1);
});

test('le temps du jour est toujours le même, et ne fait que passer', () => {
  const vus = new Set();
  let agite = 0, total = 0;
  for (let m = 1; m <= 12; m++) for (let j = 1; j <= 28; j++) for (let h = 0; h < 24; h++) for (const min of [5, 35]) {
    const t = tempsDuCiel(d(m, j, h, min), SAISON(m));
    assert.deepEqual(t, tempsDuCiel(d(m, j, h, min), SAISON(m)));
    assert.ok(TEMPS[t.id] && t.force >= 0 && t.force <= 1);
    if (t.id === 'neige') assert.equal(SAISON(m), 'hiver');
    if (t.id === 'pluie') assert.notEqual(SAISON(m), 'hiver');
    if (t.id === 'arcenciel') assert.ok(h >= 8 && h < 19);
    if (t.id === 'brume') assert.ok(h >= 6 && h < 10);
    if (h >= 10 && h < 21) { total++; if (t.id === 'pluie' || t.id === 'neige') agite++; }
    vus.add(t.id);
  }
  assert.equal(vus.size, 6);
  assert.ok(agite / total < 0.2, 'il fait surtout beau');
  assert.equal(tempsDuCiel(d(8, 12, 22), 'ete').id === 'etoiles' || tempsDuCiel(d(8, 12, 22), 'ete').id === 'pluie', true);
  for (let j = 1; j <= 28; j++) assert.match(previsions(d(4, j), 'printemps'), /^[A-ZÀ-Ý].*\.$/);
});

test('la météo se coupe, et ses surprises ne viennent qu’une fois par jour', () => {
  const e = etatVide();
  e.meteo.off = true;
  for (let h = 0; h < 24; h++) assert.equal(tempsDe(e, d(4, 3, h, 5), 'printemps').id, 'clair');
  assert.ok(surprise(e, 'voeu', d(4, 3, 22)) > 0);
  assert.equal(surprise(e, 'voeu', d(4, 3, 23)), 0);
  assert.ok(surprise(e, 'arc', d(4, 3)) > 0);
});

test('deux voisins différents demandent chaque matin une chose possible', () => {
  const vide = etatVide();
  assert.equal(demanderServices(vide, d(4, 1), 'printemps'), false);
  const familles = new Set();
  for (let m = 1; m <= 12; m++) for (let j = 1; j <= 28; j++) {
    const e = ile('maison', 'potager');
    N.matin(e, d(m, j), SAISON(m), 0);
    assert.ok(demanderServices(e, d(m, j), SAISON(m)));
    assert.equal(demanderServices(e, d(m, j, 18), SAISON(m)), false);
    const l = e.services.liste;
    assert.equal(l.length, SERVICES_PAR_JOUR);
    assert.notEqual(l[0].qui, l[1].qui);
    for (const x of l) {
      familles.add(x.t);
      assert.ok(VOISINS[x.qui]);
      assert.doesNotMatch(texteService(x) + butService(x), /undefined|\$n|NaN/);
      if (x.t === 'decor') assert.ok(estDebloque(e, x.decor));
      if (x.t !== 'donner') assert.equal(avancementService(e, x).pret, false, x.t);
    }
  }
  assert.deepEqual([...familles].sort(), ['cueillir', 'decor', 'donner', 'jouer', 'papillon', 'pecher']);
});

test('rendre un service : une seule fois, et un paquet de pièces tous les cinq', () => {
  const e = ile('maison');
  e.ressources.bois = 12;
  e.services.liste = [{ t: 'donner', qui: 1, res: 'bois', mot: '$n', n: 10, fait: 0 }, { t: 'jouer', qui: 0, jeu: 'sudoku', n: 1, base: 0, fait: 0 }];
  e.services.faits = TOUS_LES - 2;
  assert.equal(rendreService(e, 1), null);
  assert.equal(rendreService(e, 0).pieces, 0);
  assert.equal(e.ressources.bois, 2);
  assert.equal(rendreService(e, 0), null);
  noterPartieService(e, 'sudoku');
  assert.equal(rendreService(e, 1).pieces, PAQUET);
});

test('chaque niveau de l’île débloque une décoration', () => {
  assert.equal(DECORS_NIVEAU.length, SEUILS_NIVEAU.length);
  assert.deepEqual(DECORS_NIVEAU.map((t) => DECORS[t].niveau), SEUILS_NIVEAU.map((_, i) => i + 2));
  for (const t of DECORS_NIVEAU) assert.ok(S.decor[t] && DECORS[t].desc && Object.keys(DECORS[t].cout).length, t);
  const e = etatVide();
  assert.equal(niveauIle(e), 1);
  assert.equal(estDebloque(e, DECORS_NIVEAU[0]), false);
});

test('une île d’avant la mise à jour retrouve tout, avec les nouveautés en plus', () => {
  const vieux = JSON.parse(JSON.stringify(ile('maison', 'ferme')));
  vieux.ressources.bois = 33;
  for (const k of ['nature', 'meteo', 'services']) delete vieux[k];
  const e = migrer(vieux, 0);
  assert.equal(e.ressources.bois, 33);
  assert.equal(Object.values(e.iles[0].cases).length, 2);
  assert.ok(N.matin(e, d(5, 5), 'printemps', 0));
  assert.ok(demanderServices(e, d(5, 5), 'printemps'));
  const encore = migrer(JSON.parse(JSON.stringify(e)), 0);
  assert.deepEqual(encore.services, e.services);
  assert.deepEqual(encore.nature, e.nature);
});
