// La campagne : cohérence des chapitres, et surtout son rythme. Une joueuse simulée joue avec les vraies règles
// (ressources, étoiles, chantiers, jours) : il lui faut environ un an, et elle n'est jamais bloquée.
import test from 'node:test';
import assert from 'node:assert/strict';
import { aleaGraine } from '../src/core/outils.js';
import {
  BATIMENTS, DECORS, MINUTE, RESSOURCES, etatVide, migrer, actualiser, toutRamasser, construire, ameliorer, decorer, amenager,
  acheterCase, casesAchetables, coord, cle, estTerre, terrainDe, peutPoser, ilesOuvertes, estDebloque, verrouNiveau, batisseursLibres, beauteTotale,
  dejaConstruit, avancerChantiers, cadeauNiveau, engagerBatisseur, prixBatisseur, niveauMax, apercu, alEssai, produit, voisinsDe, troquer, trocMax, trouver,
} from '../src/ile/regles.js';
import {
  CHAPITRES, NB_CHAPITRES, buts, pret, finie, terminerChapitre, noterPartie, noterPuzzle, donner, etapePhare, nouveautes, texteBut, nommer,
} from '../src/ile/campagne.js';
import { ERES, ere, restantes, chercher, avancerRecherche, nbConnues, IDS, DECOUVERTES, DECOUVERTE_DE } from '../src/ile/science.js';

const JOUR = 24 * 60 * MINUTE;

/** Une joueuse simulée. Renvoie { jours (calendrier), fins: [jour de fin de chaque chapitre], e, manqueEtoiles… }. */
export function simuler({ joursParSemaine = 6, parties = 4, visites = 2, chance = 0.78, graine = 1, max = 900, aime = ['sudoku', 'solitaire', 'dames', 'bulles', 'backgammon'] } = {}) {
  const alea = aleaGraine(graine * 7919);
  const e = etatVide();
  let t = Date.UTC(2026, 0, 5, 9), etoiles = 0, pieces = 0, tour = 0;
  const payer = (n) => { if (n > etoiles) return false; etoiles -= n; return true; };
  const fins = [], eres = [1];
  const ouvertes = () => e.iles.slice(0, ilesOuvertes(e)).map((ile, n) => [ile, n]);

  /** Trouve une case pour ce type ; au besoin défriche ou agrandit. */
  function place(type) {
    let mieux = null;
    for (const [ile, n] of ouvertes()) for (let y = ile.ext.y0 - 1; y <= ile.ext.y1 + 1; y++) for (let x = ile.ext.x0 - 1; x <= ile.ext.x1 + 1; x++) {
      if (!peutPoser(ile, x, y, type)) continue;
      let g = apercu(ile, x, y, type);
      if (BATIMENTS[type]?.prod?.besoin) { if (!alEssai(ile, cle(x, y), { type, niveau: 1 }, () => produit(ile, x, y))) g -= 50; }
      if (ile.cases[cle(x, y)]) g -= 20; // un chemin : elle préfère l'herbe
      if (DECORS[type]?.raccord && voisinsDe(x, y).some(([a, b]) => ile.cases[cle(a, b)]?.type === type)) g += 20;
      if (!mieux || g > mieux.g) mieux = { n, x, y, g };
    }
    return mieux;
  }
  function faireDeLaPlace() {
    for (const [ile, n] of ouvertes()) for (const k of Object.keys(ile.terrain)) {
      const action = { buisson: 'debroussailler', caillou: 'cailloux', foret: 'abattre', montagne: 'casser' }[ile.terrain[k]];
      const reste = Object.values(ile.terrain).filter((x) => x === ile.terrain[k]).length;
      if (action && (reste > 2 || ile.terrain[k] === 'buisson' || ile.terrain[k] === 'caillou') && amenager(e, n, ...coord(k), action, etoiles, payer, t).ok) return true;
    }
    return acheter();
  }
  function acheter() {
    for (const [ile, n] of ouvertes()) for (const k of casesAchetables(ile)) if (acheterCase(e, n, ...coord(k), etoiles, payer).ok) return true;
    return false;
  }
  const poser = (type) => { const p = place(type); if (!p) { faireDeLaPlace(); return false; } return (BATIMENTS[type] ? construire(e, p.n, p.x, p.y, type, etoiles, payer, t) : decorer(e, p.n, p.x, p.y, type, etoiles, payer)).ok; };
  const nb = (type) => e.iles.reduce((s, ile) => s + Object.values(ile.cases).filter((c) => c.type === type).length, 0);
  /** Améliore le bâtiment de ce type le plus avancé qui n'a pas encore le niveau voulu. */
  function monter(filtre, niveau) {
    const c = e.iles.flatMap((ile, n) => Object.entries(ile.cases).map(([k, x]) => ({ n, k, x }))).filter(({ x }) => BATIMENTS[x.type] && filtre(x.type) && !x.chantier && x.niveau > 0 && x.niveau < niveau && !verrouNiveau(e, x.type, x.niveau + 1)).sort((a, b) => b.x.niveau - a.x.niveau)[0];
    return c ? ameliorer(e, c.n, ...coord(c.k), etoiles, payer, t).ok : false;
  }

  /** Une étape vers un but ; vrai si quelque chose a été fait. */
  function avancer(b) {
    if (b.ok) return false;
    if (b.t === 'batir') {
      if (!batisseursLibres(e)) return false;
      if (nb(b.type) < b.n && !(BATIMENTS[b.type].unique && dejaConstruit(e, b.type))) return poser(b.type);
      return b.niveau > 1 && monter((x) => x === b.type, b.niveau);
    }
    if (b.t === 'jeux') return batisseursLibres(e) ? monter((x) => BATIMENTS[x].jeu, b.niveau) : false;
    if (b.t === 'poser') {
      if (b.type === 'pont' && !e.iles.some((ile) => Object.entries(ile.terrain).some(([k, x]) => x === 'etang' && !ile.cases[k]))) return creuser();
      return poser(b.type);
    }
    if (b.t === 'relier') return poser(b.types.find((x) => estDebloque(e, x)));
    if (b.t === 'eau') return creuser();
    if (b.t === 'terre') return acheter();
    if (b.t === 'livrer') return donner(e, b.res) > 0;
    if (b.t === 'habitants') return batisseursLibres(e) ? monter((x) => ['maison', 'village'].includes(x), 8) || poser(alea() < 0.5 ? 'maison' : 'village') : false;
    if (b.t === 'beaute') return batisseursLibres(e) ? monter(() => true, 8) || poser(['maison', 'village', 'chateau', 'chapelle', 'marche'][Math.floor(alea() * 5)]) : poser('cerisier');
    return false;
  }
  function creuser() {
    for (const [ile, n] of ouvertes()) {
      const etangs = Object.entries(ile.terrain).filter(([, x]) => x === 'etang').map(([k]) => k);
      const candidats = etangs.length ? etangs.flatMap((k) => voisinsDe(...coord(k))) : Object.keys(ile.terre).map(coord);
      for (const [x, y] of candidats) if (estTerre(ile, x, y) && terrainDe(ile, x, y) === 'herbe' && amenager(e, n, x, y, 'creuser', etoiles, payer, t).ok) return true;
      if (etangs.length) { // il faut dégager autour de l'eau
        for (const [x, y] of candidats) { const k = cle(x, y); if (estTerre(ile, x, y) && ['foret', 'montagne', 'buisson', 'caillou'].includes(ile.terrain[k])) { delete ile.terrain[k]; return true; } if (DECORS[ile.cases[k]?.type]) { delete ile.cases[k]; return true; } if (casesAchetables(ile).includes(k) && acheterCase(e, n, x, y, etoiles, payer).ok) return true; }
      }
    }
    return acheter();
  }

  /** Elle ramasse ce qui traîne, et échange avec les bateaux ce qu'elle a en trop. */
  function menage() {
    for (const [ile, n] of ouvertes()) for (const k of Object.keys(ile.terrain)) { const a = { buisson: 'debroussailler', caillou: 'cailloux' }[ile.terrain[k]]; if (a) amenager(e, n, ...coord(k), a, etoiles, payer, t); }
    for (const vers of RESSOURCES) for (const de of RESSOURCES) if (e.ressources[de] > 200 && e.ressources[vers] < e.ressources[de] / 4) troquer(e, de, vers, Math.min(Math.max(60, Math.floor(e.ressources[de] / 12)), trocMax(e, de)));
  }

  /** Elle lance la découverte la moins chère de l'ère, puis agrandit la Maison des savants. */
  function savants() {
    const id = restantes(e, ere(e)).sort((a, b) => DECOUVERTES[a].savoir - DECOUVERTES[b].savoir)[0];
    if (id) return chercher(e, id, trouver(e, 'academie'), t).ok;
    return ere(e) < 6 && batisseursLibres(e) ? monter((x) => x === 'academie', ere(e) + 1) : false;
  }

  function visite() {
    actualiser(e, t);
    menage();
    const total = toutRamasser(e, t);
    etoiles += total.etoiles || 0;
    pieces += total.pieces || 0;
    if (e.tresor) e.tresor = null;
    // le nécessaire pour produire, puis les demandes de Rose
    for (let k = 0; k < 40; k++) {
      actualiser(e, t);
      const c = cadeauNiveau(e);
      if (c) etoiles += c.etoiles;
      let fait = false;
      if (batisseursLibres(e)) for (const [type, n] of [['hameau', 2], ['champ', 3], ['carriere', 2], ['atelier', 1], ['hameau', 4], ['carriere', 4], ['champ', 5]]) if (nb(type) < n && estDebloque(e, type) && (n < 4 || ilesOuvertes(e) > 1) && !(BATIMENTS[type].unique && dejaConstruit(e, type))) { fait = poser(type); break; }
      if (prixBatisseur(e) && etoiles > prixBatisseur(e) + 25) engagerBatisseur(e, payer);
      if (savants()) fait = true;
      for (const b of buts(e)) if (avancer(b)) fait = true;
      if (e.science.enCours === null && ere(e) !== eres.length) eres.push(tour + 1);
      if (!fait && etoiles > 60 && batisseursLibres(e)) fait = monter((x) => x !== 'academie', 8); // le reste embellit
      if (!fait) break;
      t += 1.5 * MINUTE; // elle regarde, elle hésite, elle touche
    }
    while (pret(e)) { const r = terminerChapitre(e); etoiles += r.etoiles; fins.push(tour + 1); }
  }

  while (!finie(e) && tour < max) {
    const joue = tour % 7 < joursParSemaine;
    const debut = t;
    if (joue) {
      const jour = new Date(t).toISOString().slice(0, 10);
      let gagnees = 0, aventures = 0;
      for (let v = 0; v < visites; v++) {
        visite();
        for (let p = 0; p < parties / visites; p++) {
          const voulus = buts(e).filter((b) => b.t === 'gagner' && !b.ok).map((b) => b.jeu);
          const defi = aventures < 1 && (voulus.length === 0 || alea() < 0.6);
          const jeu = voulus.length && !defi ? voulus[0] : aime[Math.floor(alea() * aime.length)];
          const gagne = alea() < chance;
          if (gagne) { gagnees++; if (defi) aventures++; }
          etoiles += gagne ? (defi ? 2 : 2) : 1;
          const mission = gagnees === 1 && gagne ? 1 : gagnees === 3 && gagne ? 1 : 0; // une à deux missions par jour
          etoiles += mission * 2;
          noterPartie(e, { jeu, gagne, defi: defi ? {} : null }, mission, jour);
          if (gagne) { avancerChantiers(e, 30, t); avancerRecherche(e, 30, t); }
          t += 12 * MINUTE;
        }
        t += 4 * 60 * MINUTE;
      }
      if (pieces >= 12) { pieces -= 12; noterPuzzle(e, jour); }
      visite();
    }
    tour++;
    t = debut + JOUR;
  }
  return { jours: tour, fins, eres, e, etoiles };
}

test('chapitres : 48, tous avec un récit, des buts faisables et des nouveautés connues', () => {
  assert.equal(NB_CHAPITRES, 48);
  CHAPITRES.forEach((ch, i) => {
    const n = i + 1;
    assert.ok(ch.titre && ch.recit && ch.fin && ch.etoiles > 0, `chapitre ${n}`);
    assert.ok(ch.buts.length >= 4 && ch.buts.length <= 8, `chapitre ${n} : ${ch.buts.length} buts`);
    const jeux = ch.buts.filter((b) => b.t === 'gagner').map((b) => b.jeu);
    assert.equal(new Set(jeux).size, jeux.length, 'pas deux buts sur le même jeu');
    assert.ok(ch.buts.some((b) => ['gagner', 'parties', 'aventure'].includes(b.t)), `chapitre ${n} : on y joue`);
    for (const b of ch.buts) {
      assert.ok(texteBut(b).length < 62, texteBut(b));
      for (const type of b.types || (b.type ? [b.type] : [])) {
        const def = BATIMENTS[type] || DECORS[type];
        assert.ok(def, type);
        // ce qui vient d'une découverte : son ère doit être ouverte à ce chapitre
        if (DECOUVERTE_DE[type]) assert.ok(ERES[DECOUVERTES[DECOUVERTE_DE[type]].ere].chapitre <= n, `${type}, chapitre ${n}`);
        if (b.t !== 'relier') assert.ok((def.chapitre || 1) <= n, `${type} est demandé au chapitre ${n} avant d’être débloqué`);
      }
      if (b.niveau) assert.ok(b.t === 'jeux' ? b.niveau <= 5 : b.niveau <= niveauMax(b.type), `${b.type} ${b.niveau}`);
      if (b.niveau > 3) assert.ok(n >= { 4: 7, 5: 14, 6: 27, 7: 34, 8: 41 }[b.niveau], `chapitre ${n}, niveau ${b.niveau}`);
      if (b.type && BATIMENTS[b.type]?.unique) assert.equal(b.n, 1);
    }
  });
});

test('presque chaque chapitre apporte du neuf', () => {
  let vides = 0;
  for (let n = 2; n <= 26; n++) { // ensuite, ce sont les découvertes qui apportent du neuf
    const x = nouveautes(n);
    if (!x.batiments.length && !x.decors.length && !x.teintes.length && !x.niveau && x.ile < 0) vides++;
  }
  assert.ok(vides <= 4, `${vides} chapitres sans nouveauté`);
});

test('les demandes de Rose sont écrites en bon français (une pagode, 5 parterres)', () => {
  const FEMININ = /^(cabane|maison|pagode|ferme|carrière|forge|serre|manufacture|gare|centrale|fusée|bibliothèque|chapelle|fontaine|statue|arche|haie|barrière|antenne|automobile|éolienne|montgolfière) /;
  for (const type of Object.keys(BATIMENTS)) {
    const [article, ...nom] = nommer(type).split(' ');
    assert.equal(article, FEMININ.test(`${nom.join(' ')} `) ? 'une' : 'un', nommer(type));
  }
  for (const c of CHAPITRES) for (const b of c.buts) if ((b.t === 'batir' || b.t === 'poser') && b.n > 1) assert.match(nommer(b.type, b.n).split(' ').slice(1).join(' '), /^(\S+[sx]\b|pique-niques)/, nommer(b.type, b.n));
});

test('RYTHME : une joueuse régulière finit en un an environ, une ère après l’autre', () => {
  for (const graine of [1, 2, 3]) {
    const r = simuler({ graine });
    if (process.env.DETAIL) console.log(graine, 'jours', r.jours, 'ères', r.eres.join(' '), 'savoir', r.e.science.savoir, 'découvertes', nbConnues(r.e), 'chapitres finis au jour', r.fins.join(' '), 'étoiles', r.etoiles, 'beauté', beauteTotale(r.e), r.e.ressources, buts(r.e).filter((b) => !b.ok).map((b) => `${b.texte} ${b.fait}`));
    assert.ok(finie(r.e), `la campagne se termine (chapitre ${r.fins.length + 1})`);
    assert.ok(r.jours >= 330 && r.jours <= 400, `${r.jours} jours`);
    assert.ok(r.fins[0] <= 1, 'le premier chapitre se finit le premier jour');
    assert.ok(r.fins[2] <= 10, 'trois chapitres en dix jours : le début est vif');
    assert.equal(etapePhare(r.e), 10);
    assert.equal(nbConnues(r.e), IDS.length);
    assert.equal(r.eres.length, 6);
  }
});

test('RYTHME : même en jouant énormément, il faut plus de neuf mois ; en jouant peu, on avance quand même', () => {
  const acharnee = simuler({ joursParSemaine: 7, parties: 12, visites: 4 });
  if (process.env.DETAIL) console.log('acharnée', acharnee.jours);
  assert.ok(finie(acharnee.e) && acharnee.jours >= 280, `${acharnee.jours} jours`);
  const tranquille = simuler({ joursParSemaine: 3, parties: 2, visites: 1, max: 1100 });
  if (process.env.DETAIL) console.log('tranquille', tranquille.jours, tranquille.fins.join(' '), buts(tranquille.e).filter((b) => !b.ok).map((b) => `${b.texte} ${b.fait}`));
  assert.ok(tranquille.fins.length >= 12, `${tranquille.fins.length} chapitres`);
});
