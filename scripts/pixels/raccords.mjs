// Les raccords : des tuiles qui se joignent toutes seules, sans couture visible.
//
// 1. « Double grille » (chemin, pavés, eau, prairie, lagon) : une planche de 4 × 4 tuiles de 16 px par matière,
//    64 × 64. Chaque tuile se choisit d'après les quatre cases qu'elle touche. C'est la disposition standard à
//    15 morceaux (la même que les tilesets de SpriteCook) : on peut remplacer un de ces PNG par un autre dessin.
// 2. « Quatre voisins » (barrière, haie, muret) : une planche de 4 × 4, la colonne et le rang donnent les voisins reliés.
// 3. « Bordures » (barriere-bord, haie-bord, muret-bord) : les mêmes, le long d'un chemin, un morceau par quart de case
//    (colonne : la forme, rang : le quart ; voir quartsBordure dans src/ile/raccords.js).
import { Planche } from './outils.mjs';
import { CADRE_MASQUE } from '../../src/ile/raccords.js';

const HG = 1, HD = 2, BG = 4, BD = 8;
/** Le bord ondule un peu, mais retombe toujours pile en face de la tuile voisine. */
const ONDE = [0, 0, 0, 1, 1, 0, 0, 0, 0, -1, -1, 0, 0, 1, 0, 0];

/** Le pixel (x, y) est-il dans la matière ? k : demi-largeur, à partir du centre des cases (les coins de la tuile). */
function dedans(m, x, y, k, onde) {
  const w = (i) => (onde ? ONDE[Math.max(0, Math.min(15, i))] : 0);
  const X = x + 0.5, Y = y + 0.5, dX = 16 - X, dY = 16 - Y;
  if (m === 15) return true;
  if ((m & HG) && (m & HD) && Y < k + w(x)) return true;
  if ((m & BG) && (m & BD) && dY < k + w(x)) return true;
  if ((m & HG) && (m & BG) && X < k + w(y)) return true;
  if ((m & HD) && (m & BD) && dX < k + w(y)) return true;
  const r = Math.min(k, 5); // coins arrondis
  const rond = (a, b) => a < k && b < k && !(a > k - r && b > k - r && Math.hypot(a - (k - r), b - (k - r)) > r);
  if (((m & HG) && rond(X, Y)) || ((m & HD) && rond(dX, Y)) || ((m & BG) && rond(X, dY)) || ((m & BD) && rond(dX, dY))) return true;
  // l'angle rentrant : un petit arrondi
  const n = [HG, HD, BG, BD].filter((b) => m & b).length;
  if (n === 3) {
    const [a, b] = [(m & HG) && (m & BG) && ((m & HD) || (m & BD)) ? X : dX, (m & HG) && (m & HD) ? Y : dY];
    if (a - k + (b - k) < 3 && a >= k && b >= k) return true;
  }
  return false;
}
/** Dessine une planche « double grille ». couleur(info) reçoit la distance aux bords et rend une couleur de la palette. */
function doubleGrille(fichier, k, couleur, { onde = true } = {}) {
  const p = new Planche(4, 4);
  for (let m = 1; m < 16; m++) {
    const f = CADRE_MASQUE[m], g = p.case(f % 4, f >> 2);
    const borne = (v) => Math.max(0, Math.min(15, v));
    const dans = (x, y) => dedans(m, borne(x), borne(y), k, onde); // au-delà de la tuile, c'est la même chose qu'au bord
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      if (!dans(x, y)) continue;
      const dist = (dx, dy) => { for (let i = 1; i <= 6; i++) { if (y + dy * i < 0 || y + dy * i > 15 || x + dx * i < 0 || x + dx * i > 15) return 9; if (!dans(x + dx * i, y + dy * i)) return i; } return 9; };
      const coul = couleur({ x, y, haut: dist(0, -1), bas: dist(0, 1), gauche: dist(-1, 0), droite: dist(1, 0) });
      if (coul) Array.isArray(coul) ? g.point(x, y, coul[0], coul[1]) : g.point(x, y, coul);
    }
  }
  p.ecrire(fichier);
}
/** Un grain régulier qui se répète d'une tuile à l'autre. */
const grain = (x, y, a, b, c) => (x * a + y * b) % c;

/** Une planche « quatre voisins » : dessin(pinceau, { n, s, e, o }). */
function quatreVoisins(fichier, dessin) {
  const p = new Planche(4, 4);
  for (let m = 0; m < 16; m++) dessin(p.case(m % 4, m >> 2), { n: m & 1, s: m & 2, e: m & 4, o: m & 8 });
  p.ecrire(fichier);
}

/**
 * Une planche de bordures. dessin(pinceau, { h, v, est, sud }) : h, le bout qui longe le nord (ou le sud) ; v, celui qui longe
 * l'ouest (ou l'est) ; chacun est un intervalle [de, à] dans la case. Le pinceau ne déborde pas du quart.
 */
function bordures(fichier, dessin) {
  const p = new Planche(4, 4);
  for (let quart = 0; quart < 4; quart++) for (let forme = 0; forme < 4; forme++) {
    const est = quart % 2 === 1, sud = quart > 1, c = p.case(forme, quart);
    const g = { point(x, y, coul) { if ((x > 7) === est && (y > 7) === sud) c.point(x, y, coul); return g; }, rect(x, y, l, h, coul) { for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) g.point(x + i, y + j, coul); return g; } };
    // droit : tout le quart ; coin : du coin vers le milieu ; angle rentrant : juste un bout, jusqu'aux voisines
    const X = [est ? 8 : 0, est ? 15 : 7], Y = [sud ? 8 : 0, sud ? 15 : 7];
    const h = forme === 0 ? X : forme === 2 ? (est ? [8, 14] : [1, 7]) : forme === 3 ? (est ? [14, 15] : [0, 1]) : null;
    const v = forme === 1 ? Y : forme === 2 ? (sud ? [8, 14] : [1, 7]) : forme === 3 ? (sud ? [12, 15] : [0, 3]) : null;
    dessin(g, { h, v, est, sud, coin: forme > 1 });
  }
  p.ecrire(fichier);
}

export function dessinerRaccords() {
  // un chemin de terre : bord sombre en haut (il est un peu creusé), clair au milieu, quelques cailloux
  doubleGrille('chemin.png', 5, ({ x, y, haut, bas, gauche, droite }) => {
    if (haut === 1) return '#7a5d38';
    if (bas === 1 || gauche === 1 || droite === 1) return '#a88353';
    if (grain(x, y, 5, 7, 23) === 3) return '#8c6d49';
    if (grain(x, y, 3, 11, 29) === 5) return '#dcbc88';
    return '#c4a06a';
  });
  // des pavés : joints décalés un rang sur deux
  doubleGrille('paves.png', 6, ({ x, y, haut, bas, gauche, droite }) => {
    if (haut === 1) return '#57594f';
    if (bas === 1 || gauche === 1 || droite === 1) return '#727465';
    const rang = y >> 2, joint = y % 4 === 3 || (x + (rang % 2) * 2) % 4 === 3;
    if (joint) return '#8b8d7e';
    return grain(x >> 2, rang, 3, 5, 4) === 1 ? '#bcbdae' : '#a9ab9c';
  }, { onde: false });
  // l'eau douce (étangs qui se rejoignent en lacs et en rivières) : la berge du nord est haute, comme dans le pack
  doubleGrille('eau.png', 7, ({ x, y, haut, bas, gauche, droite }) => {
    if (haut === 1) return '#4b692f';
    if (haut <= 3) return grain(x, y, 3, 1, 5) < 2 ? '#826442' : '#8c6d49';
    if (haut === 4) return x % 5 === 2 ? '#8c6d49' : '#cbdbfc';
    if (bas === 1) return x % 6 === 1 ? '#639bff' : '#cbdbfc';
    if (gauche === 1 || droite === 1) return '#4b692f';
    if (gauche === 2 || droite === 2) return y % 5 === 1 ? '#639bff' : '#cbdbfc';
    return '#639bff';
  });
  // des nappes d'herbe plus claire, pour que les prés ne soient pas tout plats
  doubleGrille('prairie.png', 7, ({ x, y, haut, bas, gauche, droite }) => {
    if ((haut === 1 || bas === 1 || gauche === 1 || droite === 1) && (x + y) % 2) return null; // un bord tramé
    return grain(x, y, 7, 3, 37) === 4 ? '#3f9a24' : '#3b9620';
  });
  // les eaux peu profondes autour des îles, et leur liseré d'écume
  doubleGrille('lagon.png', 9, ({ haut, bas, gauche, droite, x, y }) => {
    if ([haut, bas, gauche, droite].includes(1) && (x + y) % 2) return null;
    return '#79adff';
  });
  doubleGrille('ecume.png', 10, ({ x, y, haut, bas, gauche, droite }) => ([haut, bas].includes(1) ? (x % 8 < 5 ? '#ffffff' : null) : [gauche, droite].includes(1) ? (y % 8 < 5 ? '#ffffff' : null) : null));

  // barrière de bois, comme l'enclos de la ferme du pack
  quatreVoisins('barriere.png', (g, { n, s, e, o }) => {
    if (n) g.rect(7, 0, 1, 9, 'f').rect(8, 0, 1, 9, 'i').point(7, 2, 'g');
    if (s) g.rect(7, 9, 1, 7, 'f').rect(8, 9, 1, 7, 'i').point(7, 13, 'g');
    if (o) { g.rect(0, 6, 7, 1, 'i').rect(0, 9, 7, 1, 'f'); g.rect(2, 5, 1, 6, 'f'); }
    if (e) { g.rect(9, 6, 7, 1, 'i').rect(9, 9, 7, 1, 'f'); g.rect(13, 5, 1, 6, 'f'); }
    g.rect(7, 4, 2, 8, 'f').rect(8, 4, 1, 7, 'j').rect(7, 3, 2, 1, 'i');
  });
  // les mêmes, au bord d'un chemin : la lisse du haut est claire, les poteaux dépassent un peu
  bordures('barriere-bord.png', (g, { h, v, est, sud, coin }) => {
    const x0 = est ? 13 : 1, y0 = sud ? 11 : 0, poteau = (x, y) => g.rect(x, y, 2, 5, 'f').rect(x + 1, y, 1, 4, 'j').rect(x, y, 2, 1, 'i');
    if (v) g.rect(x0, v[0], 1, v[1] - v[0] + 1, 'f').rect(x0 + 1, v[0], 1, v[1] - v[0] + 1, 'i');
    if (h) g.rect(h[0], y0 + 1, h[1] - h[0] + 1, 1, 'i').rect(h[0], y0 + 3, h[1] - h[0] + 1, 1, 'f');
    if (coin) poteau(x0, y0); else if (h) poteau(est ? 11 : 3, y0); else g.rect(x0, sud ? 12 : 3, 2, 1, 'g');
  });
  // haie taillée, avec quelques fleurs blanches
  quatreVoisins('haie.png', (g, { n, s, e, o }) => {
    const x0 = o ? 0 : 4, x1 = e ? 15 : 11, bloc = (a, b, c, d, face) => { for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) g.point(x, y, y > d - 3 && face ? '#24501f' : (x * 5 + y * 3) % 7 === 0 ? '#5f9a35' : (x * 3 + y * 7) % 5 === 0 ? '#2e5e2b' : '#417a2a'); };
    if (n) bloc(4, 0, 11, 6, false);
    bloc(x0, 3, x1, 12, !s);
    if (s) { bloc(4, 9, 11, 15, false); if (o) g.rect(0, 10, 4, 3, '#24501f'); if (e) g.rect(12, 10, 4, 3, '#24501f'); }
    g.point(6, 5, 'v').point(9, 8, 'v'); if (e) g.point(13, 5, 'v'); if (o) g.point(2, 7, 'v');
  });
  bordures('haie-bord.png', (g, { h, v, est, sud, coin }) => {
    const x0 = est ? 12 : 0, y0 = sud ? 11 : 0, feuille = (x, y) => ((x * 5 + y * 3) % 7 === 0 ? '#5f9a35' : (x * 3 + y * 7) % 5 === 0 ? '#2e5e2b' : '#417a2a');
    if (v) for (let y = v[0]; y <= v[1]; y++) for (let x = x0; x < x0 + 4; x++) g.point(x, y, feuille(x, y));
    if (h) for (let x = coin ? (est ? h[0] : 0) : h[0]; x <= (coin && est ? 15 : h[1]); x++) for (let y = y0; y < y0 + 5; y++) g.point(x, y, y > y0 + 2 ? '#24501f' : feuille(x, y));
    if (h && !coin) g.point(est ? 13 : 2, y0 + 1, 'v'); else if (v && !coin) g.point(x0 + 1, sud ? 13 : 2, 'v');
  });
  // la voie ferrée : traverses de bois, deux rails ; elle tourne et se croise toute seule
  quatreVoisins('rails.png', (g, { n, s, e, o }) => {
    const seul = !(n || s || e || o), h = e || o || seul, v = n || s, x0 = o || seul ? 0 : 5, x1 = e || seul ? 16 : 11, y0 = n ? 0 : 5, y1 = s ? 16 : 11;
    if (h) for (let x = x0; x < x1; x++) { g.point(x, 4, '#8c6d49').point(x, 11, '#8c6d49'); if (x % 4 < 2) g.rect(x, 4, 1, 8, x % 4 ? '#826442' : 'f'); }
    if (v) for (let y = y0; y < y1; y++) { if (!h) g.point(4, y, '#8c6d49').point(11, y, '#8c6d49'); if (y % 4 < 2) g.rect(4, y, 8, 1, y % 4 ? '#826442' : 'f'); }
    if (h) g.rect(x0, 5, x1 - x0, 1, 'V').rect(x0, 6, x1 - x0, 1, 'n').rect(x0, 9, x1 - x0, 1, 'V').rect(x0, 10, x1 - x0, 1, 'n');
    if (v) g.rect(5, y0, 1, y1 - y0, 'n').rect(6, y0, 1, y1 - y0, 'V').rect(9, y0, 1, y1 - y0, 'n').rect(10, y0, 1, y1 - y0, 'V');
  });
  // muret de pierre, comme celui de la maison du pack
  quatreVoisins('muret.png', (g, { n, s, e, o }) => {
    const pierre = (x, y, l, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) g.point(x + i, y + j, (x + i + (y + j) * 2) % 5 === 0 ? 'n' : 'l'); };
    if (n) pierre(6, 0, 4, 7);
    pierre(o ? 0 : 6, 5, (e ? 16 : 10) - (o ? 0 : 6), 3);
    g.rect(o ? 0 : 6, 8, (e ? 16 : 10) - (o ? 0 : 6), 3, 'n'); for (let x = o ? 1 : 7; x < (e ? 16 : 10); x += 4) g.point(x, 9, 'o');
    if (s) pierre(6, 8, 4, 8);
    g.rect(6, 3, 4, 2, 'a').rect(6, 5, 4, 1, 'l');
  });
  bordures('muret-bord.png', (g, { h, v, est, sud, coin }) => {
    const x0 = est ? 12 : 1, y0 = sud ? 11 : 0;
    if (v) for (let y = v[0]; y <= v[1]; y++) for (let i = 0; i < 3; i++) g.point(x0 + i, y, i === 0 ? 'n' : (i + y * 2) % 5 === 0 ? 'n' : 'l');
    if (h) for (let x = h[0]; x <= h[1]; x++) { g.rect(x, y0, 1, 1, 'a').rect(x, y0 + 1, 1, 1, 'l').rect(x, y0 + 2, 1, 2, 'n'); if (x % 4 === 1) g.point(x, y0 + 3, 'o'); }
    if (coin) g.rect(x0, y0, 3, 2, 'a').rect(x0, y0 + 2, 3, 2, 'l');
  });
}
