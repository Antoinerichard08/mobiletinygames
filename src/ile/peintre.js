// La palette et les pinceaux de l'île : quelles images dessiner pour chaque case, et le sol de chaque île
// (herbe, prairies, étangs, chemins, côte) peint une fois pour toutes sur une toile à part.
// Utilisé par le monde (monde.js) et par la miniature de l'accueil (index.js).
import { T, S, BATIS } from '../core/tuiles.js';
import { BATIMENTS, DECORS, cle, coord, terrainDe, estTerre, alleeEn, bordureEn, bordsFermes, auBord } from './regles.js';
import { vueDe, CASES_VUES } from './vues.js';
import { pavage, masqueVoisins, tuileVoisins, quartsBordure } from './raccords.js';
import { creerCotes, masqueCote } from './cote.js';
import { SAISONS, FEUILLAGE } from './saisons.js';

export const hash = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// ---------- Quelle image pour quoi ----------

/**
 * Une image : { f, c: [colonne, rang] } ; f : 't' (tuiles.png), 's' (sprites.png), 'b' (batiments.png, 16 × 32),
 * 'v' (vues.png : les décorations tournées), 'r' (un raccord : `nom` de la planche ; `bords` : ses morceaux le long d'un chemin). `pile` : plusieurs sprites [c, dx, dy], du fond vers l'avant.
 */
export function imageType(type, niveau = 1, teinte = '') {
  const def = DECORS[type];
  if (def?.raccord === 'sol') return { f: 'r', nom: type, c: [2, 1] };
  if (def?.raccord) return { f: 'r', nom: type, c: tuileVoisins(12) };
  if (def) return { f: 's', c: S.decor[type], ...(type === 'eolienne' ? { helice: true } : {}) };
  return { f: 'b', type, niveau: Math.min(BATIS[type].hauts.length, Math.max(1, niveau)), teinte };
}

/** Une forêt : trois sapins jamais rangés pareil. */
function bosquet(x, y) {
  const h = (i) => hash(x * 13 + i * 7, y * 17 - i * 5), pin = (i) => S.pins[Math.floor(h(i) * 4)];
  return [[pin(1), -4 + Math.round(h(2) * 2), -7 + Math.round(h(3) * 2)], [pin(4), 3 + Math.round(h(5) * 2), -6 + Math.round(h(6) * 2)], [pin(7), -2 + Math.round(h(8) * 4), 0]];
}
const rocaille = (x, y) => (hash(x + 5, y * 3) < 0.5
  ? [[S.rochers[1], 3, -5], [S.rochers[0], -2, 0]] : [[S.rochers[0], -3, -5], [S.rochers[1], 2, 0]]);

/** Image d'une case. `eau: true` pour la mer (la côte est peinte avec le sol), `vide: true` s'il n'y a que de l'herbe. */
export function imageCase(ile, x, y, t) {
  const k = cle(x, y), c = ile.cases[k], w = ile.travaux[k], terrain = terrainDe(ile, x, y);
  if (c) {
    if (c.niveau === 0 && c.chantier) {
      if (BATIMENTS[c.type]?.cote) return { ...imageType(c.type, 1), echafaudage: true };
      const p = (t - c.chantier.debut) / (c.chantier.fin - c.chantier.debut);
      return { f: 's', c: S.chantier[Math.min(2, Math.max(0, Math.floor(p * 3)))] };
    }
    const img = imageType(c.type, Math.max(1, c.niveau), c.teinte), def = DECORS[c.type];
    const ferme = bordsFermes(ile, x, y);
    if (ferme) { // le long du chemin ; dans un virage, l'angle rentrant relie les deux voisines
      const angle = (dx, dy) => bordureEn(ile, cle(x + dx, y)) && bordureEn(ile, cle(x, y + dy)) && (dy < 0 ? bordsFermes(ile, x + dx, y).n : bordsFermes(ile, x + dx, y).s) && (dx < 0 ? bordsFermes(ile, x, y + dy).o : bordsFermes(ile, x, y + dy).e);
      img.bords = quartsBordure(ferme, angle);
    } else if (def?.raccord === 'trait') img.c = tuileVoisins(masqueVoisins((a, b) => ile.cases[cle(a, b)]?.type === c.type, x, y));
    const vue = def ? vueDe(ile, x, y) : 0;
    if (vue) Object.assign(img, { f: 'v', face: img.c, c: CASES_VUES[c.type][vue] });
    const range = def && !def.raccord && auBord(ile, x, y);
    if (range) Object.assign(img, { pile: [[img.c, range.dx, range.dy]], range });
    if (def?.raccord === 'sol') img.sol = true; // déjà peint avec le sol
    if (c.type === 'pont') { // on traverse l'eau : le pont relie les deux rives de terre
      const eau = (dx, dy) => ['etang', 'eau'].includes(terrainDe(ile, x + dx, y + dy));
      if ((eau(1, 0) || eau(-1, 0)) && !(eau(0, 1) || eau(0, -1))) img.c = S.pontVertical;
    }
    if (c.chantier) img.echafaudage = true;
    return img;
  }
  if (w) return { f: 's', c: { abattre: S.souche, casser: S.gravats, planter: S.pousse, rochers: S.gravats, creuser: S.chantier[0], combler: S.chantier[0], debroussailler: S.souche, cailloux: S.chantier[0] }[w.action] };
  if (terrain === 'foret') { const pile = bosquet(x, y); return { f: 's', c: S.pins[0], pile }; }
  if (terrain === 'montagne') return { f: 's', c: S.rochers[0], pile: rocaille(x, y) };
  if (terrain === 'etang') return { f: 's', c: S.etang, sol: true };
  if (terrain === 'buisson') return { f: 's', c: S.broussailles };
  if (terrain === 'caillou') return { f: 's', c: S.gravats };
  if (terrain === 'herbe') return { f: 't', c: T.herbe, sol: true, vide: true };
  return { f: 't', c: T.eau, sol: true, eau: true, masque: masqueCote((dx, dy) => estTerre(ile, x + dx, y + dy)) };
}

const FEUILLES = { s: 'sprites', t: 'tuiles', v: 'vues' };
/** Les morceaux d'une image : f(planche, sx, sy, largeur, hauteur, dx, dy), en pixels depuis le coin haut gauche de la case. */
export function morceaux(img, f, neige = false) {
  if (img.f === 'b') {
    const sx = (img.niveau - 1) * 16, sy = BATIS[img.type].rang * 32;
    f(img.teinte ? `batiments-${img.teinte}` : 'batiments', sx, sy, 16, 32, 0, -16);
    if (neige) f('batiments-neige', sx, sy, 16, 32, 0, -16);
  } else if (img.bords) for (const [forme, quart] of img.bords) f(`${img.nom}-bord`, forme * 16, quart * 16, 16, 16, 0, 0);
  else if (img.f === 'r') f(img.nom, img.c[0] * 16, img.c[1] * 16, 16, 16, 0, 0);
  else if (img.pile) for (const [c, dx, dy] of img.pile) f(FEUILLES[img.f], c[0] * 16, c[1] * 16, 16, 16, dx, dy);
  else f(FEUILLES[img.f], img.c[0] * 16, img.c[1] * 16, 16, 16, 0, 0);
}
/** Le moyeu des ailes du moulin, en pixels depuis le coin haut gauche de sa case. */
export const moyeu = (niveau) => ({ x: 8, y: 7 - 2 * Math.min(5, niveau) });
/** Le moyeu de l'éolienne (la décoration). */
export const MOYEU_EOLIENNE = { x: 8, y: 4 };

// ---------- Les planches ----------

const fichier = (nom) => new URL(`../../assets/ile/${nom}.png`, import.meta.url).href;
const NOMS = ['tuiles', 'sprites', 'vues', 'batiments', 'batiments-neige', 'phare', 'chemin', 'paves', 'eau', 'prairie', 'lagon', 'ecume', 'barriere', 'haie', 'muret', 'barriere-bord', 'haie-bord', 'muret-bord', 'rails'];

const toile = (l, h) => { const c = document.createElement('canvas'); c.width = l; c.height = h; return c; };
const rvb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Une copie recolorée. zones : cases [c, r] de 16 px concernées (toutes si absent). neige : poudre le haut de ces cases. */
function recolorer(source, echange, { zones = null, neige = null } = {}) {
  const c = toile(source.width, source.height), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(source, 0, 0);
  const table = new Map(Object.entries(echange).map(([a, b]) => { const [r, v, bl] = rvb(a); return [(r << 16) | (v << 8) | bl, rvb(b)]; }));
  const teindre = (x, y, l, h) => {
    const d = g.getImageData(x, y, l, h), p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const n = p[i + 3] && table.get((p[i] << 16) | (p[i + 1] << 8) | p[i + 2]);
      if (n) [p[i], p[i + 1], p[i + 2]] = n;
    }
    g.putImageData(d, x, y);
  };
  if (table.size) { if (zones) for (const [a, b] of zones) teindre(a * 16, b * 16, 16, 16); else teindre(0, 0, c.width, c.height); }
  for (const [a, b] of neige || []) {
    const d = g.getImageData(a * 16, b * 16, 16, 16), p = d.data, plein = (x, y) => y >= 0 && p[(y * 16 + x) * 4 + 3] > 200;
    const blancs = [];
    for (let x = 0; x < 16; x++) for (let y = 0; y < 15; y++) {
      // les bords tournés vers le ciel, un pixel sous le contour
      if (plein(x, y) && !plein(x, y - 1)) { blancs.push([x, y, 255]); if (plein(x, y + 1)) blancs.push([x, y + 1, hash(x, y) < 0.6 ? 238 : 0]); break; }
    }
    for (const [x, y, v] of blancs) if (v) { const i = (y * 16 + x) * 4; p[i] = v - 6; p[i + 1] = v; p[i + 2] = 255; }
    g.putImageData(d, a * 16, b * 16);
  }
  return c;
}

const FEUILLUS = [S.decor.arbre, S.decor.buisson, S.decor.cabane, S.decor.tonnelle, S.broussailles, S.pins[1], S.pins[3]];
const ENNEIGES = [...['pots', 'boite', 'nichoir', 'parasol', 'brouette', 'vasque', 'nain', 'balancoire', 'tonnelle', 'toboggan', 'lavande', 'tournesols', 'velo', 'niche', 'horloge', 'manege', 'cabane', 'palmier', 'chatpierre', 'longuevue', 'lanternes', 'fontaine2', 'minuscule', 'rose', 'etoiles'].map((t) => S.decor[t]), ...S.pins, ...S.rochers, S.decor.arbre, S.decor.sapin, S.decor.buisson, S.decor.automne, S.decor.cerisier, S.decor.rosiers, S.decor.topiaire, S.decor.banc, S.decor.puits, S.decor.ruche, S.decor.statue, S.decor.kiosque, S.decor.panneau, S.decor.lampadaire, S.decor.charrette, S.decor.arche, S.decor.cadran, S.decor.montgolfiere, S.decor.telegraphe, S.decor.reverbere, S.decor.auto, S.decor.bulle, S.broussailles, S.gravats];

/** En hiver, l'herbe qui dépasse des falaises est blanche elle aussi. */
const RIVE_BLANCHE = { '#4b692f': '#b9cbdc', '#507032': '#c9d8e6', '#2e5e2b': '#a4b8cb' };

let planches = null;
/** Charge toutes les planches (une seule fois pour toute l'appli). */
export function chargerPlanches() {
  if (planches) return planches;
  const images = new Map(), tenues = new Map();
  const charger = (nom) => {
    if (images.has(nom)) return images.get(nom);
    const im = new Image();
    im.src = fichier(nom);
    images.set(nom, im);
    return im;
  };
  const pret = Promise.all(NOMS.map((n) => { const im = charger(n); return im.decode ? im.decode().catch(() => {}) : Promise.resolve(); }));
  const ok = (im) => im && (im.width > 0) && (im.complete !== false) && (im.naturalWidth !== 0);
  planches = {
    pret,
    /** Les planches aux couleurs d'une saison : { image(nom), cotes(masque), saison }. Null tant que rien n'est chargé. */
    tenue(saison) {
      if (tenues.has(saison)) return tenues.get(saison);
      if (!NOMS.every((n) => ok(images.get(n)))) return null;
      const s = SAISONS[saison], propres = {};
      propres.tuiles = recolorer(images.get('tuiles'), { [SAISONS.ete.sol]: s.sol, ...(saison === 'hiver' ? RIVE_BLANCHE : {}) });
      propres.prairie = recolorer(images.get('prairie'), { [SAISONS.ete.prairie]: s.prairie, [SAISONS.ete.prairie2]: s.prairie2 });
      if (saison === 'automne') propres.sprites = recolorer(images.get('sprites'), FEUILLAGE, { zones: FEUILLUS });
      if (saison === 'hiver') {
        propres.sprites = recolorer(images.get('sprites'), {}, { neige: ENNEIGES });
        propres.vues = recolorer(images.get('vues'), {}, { neige: Object.entries(CASES_VUES).filter(([t]) => ENNEIGES.includes(S.decor[t])).flatMap(([, cases]) => cases.filter(Boolean)) });
        propres.eau = recolorer(images.get('eau'), RIVE_BLANCHE);
        for (const n of ['haie', 'haie-bord']) propres[n] = recolorer(images.get(n), { '#5f9a35': '#f4f8fc', '#417a2a': '#4f7d4a' });
      }
      const tenue = {
        saison, couleurs: s, neige: saison === 'hiver',
        image: (nom) => propres[nom] || (ok(charger(nom)) ? charger(nom) : nom.startsWith('batiments-') && nom !== 'batiments-neige' ? images.get('batiments') : null),
        cotes: creerCotes(propres.tuiles),
      };
      tenues.set(saison, tenue);
      return tenue;
    },
  };
  return planches;
}

// ---------- Le sol d'une île ----------

export const MARGE = 3; // cases de mer peintes autour de l'île (lagon)

/** Un bruit doux entre 0 et 1, pour les taches de prairie. */
function bruit(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, l = (a, b, t) => a + (b - a) * t * t * (3 - 2 * t);
  return l(l(hash(i, j), hash(i + 1, j), u), l(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}

/** Ce qui change le dessin du sol : si la signature est la même, on garde la toile. */
export function signatureSol(ile, sauf = null) {
  let s = `${ile.ext.x0},${ile.ext.y0},${ile.ext.x1},${ile.ext.y1}|${Object.keys(ile.terre).length}|`;
  for (const k in ile.terrain) s += `${k}${ile.terrain[k][0]}${ile.terrain[k][1]};`;
  s += '|';
  for (const k in ile.cases) if (k !== sauf || ile.cases[k].sous) s += `${k}${k === sauf ? ile.cases[k].sous : alleeEn(ile, k) || ''}${ile.cases[k].sous && k !== sauf ? '+' : ''};`;
  return s;
}

/**
 * Peint le sol (16 px par case) : renvoie { sol, ecume } (deux toiles), dont le coin est la case (x0 - MARGE, y0 - MARGE).
 * graine : pour que deux îles n'aient pas les mêmes prairies. sauf : une case à dessiner vide (bâtiment qu'on déplace).
 */
export function peindreSol(ile, tenue, graine = 0, sauf = null) {
  const { x0, y0, x1, y1 } = ile.ext, l = (x1 - x0 + 1 + 2 * MARGE) * 16, h = (y1 - y0 + 1 + 2 * MARGE) * 16;
  const sol = toile(l, h), g = sol.getContext('2d'), ecume = toile(l, h), ge = ecume.getContext('2d');
  const px = (x) => (x - x0 + MARGE) * 16, py = (y) => (y - y0 + MARGE) * 16;
  const terre = (x, y) => Boolean(ile.terre[cle(x, y)]);
  const cas = (x, y) => (cle(x, y) === sauf ? null : ile.cases[cle(x, y)]);
  const cadre = { x0: x0 - 2, y0: y0 - 2, x1: x1 + 2, y1: y1 + 2 };
  const paver = (ctx, nom, plein) => {
    const im = tenue.image(nom);
    for (const { x, y, tuile } of pavage(plein, cadre)) ctx.drawImage(im, tuile[0] * 16, tuile[1] * 16, 16, 16, px(x) - 8, py(y) - 8, 16, 16);
  };
  // le lagon : l'eau claire tout autour de la terre, et son liseré d'écume
  // (des hauts-fonds irréguliers : toujours au contact de la côte, parfois une case plus loin, jamais un rectangle)
  const cotoie = (x, y) => terre(x, y) || terre(x + 1, y) || terre(x - 1, y) || terre(x, y + 1) || terre(x, y - 1);
  const pres = (x, y) => cotoie(x, y) || (hash(x * 3 + graine * 7 + 1, y * 5 - graine) < 0.42 && (cotoie(x + 1, y) || cotoie(x - 1, y) || cotoie(x, y + 1) || cotoie(x, y - 1)));
  paver(g, 'lagon', pres);
  paver(ge, 'ecume', pres);
  // la côte et l'herbe
  for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) {
    if (terre(x, y)) { g.fillStyle = tenue.couleurs.sol; g.fillRect(px(x), py(y), 16, 16); continue; }
    const cote = tenue.cotes(masqueCote((dx, dy) => terre(x + dx, y + dy)));
    if (cote) g.drawImage(cote, px(x), py(y));
  }
  const dansTerre = (x, y) => terre(x, y);
  paver(g, 'prairie', (x, y) => dansTerre(x, y) && bruit(x * 0.42 + graine * 9.3, y * 0.42 - graine * 4.1) > 0.52);
  // quelques touffes d'herbe et de petites fleurs, toujours aux mêmes endroits
  for (const k of Object.keys(ile.terre)) {
    const [x, y] = coord(k);
    if (cas(x, y) || ile.travaux[k] || terrainDe(ile, x, y) !== 'herbe') continue;
    const n = hash(x * 7 + 3 + graine, y * 13 + 5);
    if (n > 0.8) continue;
    for (let i = 0; i < 1 + Math.floor(n * 4); i++) {
      const a = px(x) + 2 + Math.floor(hash(x * 31 + i, y * 17 - i) * 11), b = py(y) + 3 + Math.floor(hash(x * 5 - i, y * 29 + i) * 11);
      if (i === 0 && n < 0.16 && tenue.couleurs.fleurs) {
        g.fillStyle = n < 0.08 ? '#fff6d0' : '#ffd2e6';
        g.fillRect(a - 1, b, 3, 1); g.fillRect(a, b - 1, 1, 3);
        g.fillStyle = '#f2c94c'; g.fillRect(a, b, 1, 1);
      } else {
        g.fillStyle = tenue.couleurs.touffe;
        g.fillRect(a, b, 1, 1); g.fillRect(a + 1, b - 1, 1, 1); g.fillRect(a + 2, b, 1, 1);
      }
    }
  }
  // l'eau douce, puis les chemins (ils passent sous les bâtiments qu'ils desservent)
  paver(g, 'eau', (x, y) => terre(x, y) && terrainDe(ile, x, y) === 'etang');
  for (const type of ['chemin', 'paves']) {
    const est = (x, y) => (cle(x, y) === sauf ? ile.cases[sauf]?.sous : alleeEn(ile, cle(x, y))) === type; // même sous un bâtiment
    paver(g, type, est);
    for (const k of Object.keys(ile.cases)) {
      const [x, y] = coord(k), c = cas(x, y);
      if (!c || !BATIMENTS[c.type] || c.sous === type || !est(x, y + 1) || !terre(x, y)) continue;
      const [bord, fond] = type === 'chemin' ? ['#a88353', '#c4a06a'] : ['#8d8677', '#cfc6b4'];
      g.fillStyle = bord; g.fillRect(px(x) + 4, py(y) + 10, 8, 10);
      g.fillStyle = fond; g.fillRect(px(x) + 5, py(y) + 10, 6, 11);
    }
  }
  return { sol, ecume };
}
