// Outils de dessin pixel par pixel, partagés par les générateurs de planches (scripts/pixels/*).
// La palette reprend, au code couleur près, celle de « Tiny Islands » (Majadroid, CC0) : tout ce qui est
// dessiné ici se mélange au pack sans qu'on voie la différence. Quelques teintes sourdes la complètent.
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { lirePng, ecrirePng } from '../png.mjs';

export const RACINE = fileURLToPath(new URL('../..', import.meta.url));
export const PACK = lirePng(join(RACINE, 'assets/ile/tuiles.png'));

/** La palette : une lettre par couleur, pour dessiner en lignes de caractères. */
export const PAL = {
  a: '#c29c8a', w: '#b18672', c: '#695747', // toits roses : clair, moyen, ombre
  k: '#a56243', m: '#773421', // toits de brique : clair, ombre
  y: '#d38c35', t: '#b77b30', e: '#9b6b2f', z: '#7a5d38', g: '#533d21', f: '#664a34', // bois et murs, du clair au sombre
  j: '#8c6d49', i: '#826442', // terre
  l: '#927e6a', n: '#727465', p: '#67695b', o: '#57594f', q: '#3e4143', C: '#3d3c3a', // pierre
  b: '#2e5e2b', d: '#507032', h: '#4b692f', G: '#328c19', H: '#5f9a35', // verdure
  r: '#c8b63c', s: '#c89f3c', // blé
  u: '#e8e5de', v: '#ffffff', V: '#cfc6b4', // blancs
  x: '#ef3a0c', X: '#8c2a1c', M: '#c9452f', // rouges
  B: '#639bff', D: '#4a7fdc', F: '#cbdbfc', // eau
  Y: '#ffd84a', O: '#e0a020', // or
  R: '#d9768f', P: '#b25a9a', L: '#8f7bd0', T: '#4f8f8a', S: '#3f6f9f', E: '#2f5278', // fleurs et teintes sourdes
  K: '#2a2420',
};
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/** Une planche de cases de l × h pixels. */
export class Planche {
  constructor(cols, rangs, l = 16, h = 16) {
    Object.assign(this, { cols, rangs, l, h, W: cols * l, H: rangs * h });
    this.px = Buffer.alloc(this.W * this.H * 4);
  }

  /** Un pinceau limité à une case : rien ne déborde sur la voisine. */
  case(c, r) {
    const p = this, x0 = c * p.l, y0 = r * p.h;
    const point = (x, y, couleur, alpha = 255) => {
      x = Math.round(x); y = Math.round(y);
      if (x < 0 || y < 0 || x >= p.l || y >= p.h || !couleur) return g;
      const i = ((y0 + y) * p.W + x0 + x) * 4, [R, V, B] = Array.isArray(couleur) ? couleur : hex(PAL[couleur] || couleur);
      const a = alpha / 255, b = p.px[i + 3] / 255, o = a + b * (1 - a);
      if (!o) return g;
      [R, V, B].forEach((v, k) => { p.px[i + k] = Math.round((v * a + p.px[i + k] * b * (1 - a)) / o); });
      p.px[i + 3] = Math.round(o * 255);
      return g;
    };
    const g = {
      l: p.l, h: p.h, point,
      lire(x, y) { const i = ((y0 + y) * p.W + x0 + x) * 4; return x < 0 || y < 0 || x >= p.l || y >= p.h ? [0, 0, 0, 0] : [...p.px.subarray(i, i + 4)]; },
      vider(x, y) { p.px.fill(0, ((y0 + y) * p.W + x0 + x) * 4, ((y0 + y) * p.W + x0 + x) * 4 + 4); },
      rect(x, y, l, h, couleur, alpha) { for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) point(x + i, y + j, couleur, alpha); return g; },
      /** Des lignes de caractères ; `extra` ajoute ou remplace des couleurs. */
      motif(x, y, lignes, extra = {}) {
        lignes.forEach((ligne, j) => [...ligne].forEach((ch, i) => { const coul = extra[ch] || PAL[ch]; if (ch !== '.' && ch !== ' ' && coul) point(x + i, y + j, coul); }));
        return g;
      },
      ellipse(cx, cy, rx, ry, couleur, alpha) {
        for (let y = 0; y < p.h; y++) for (let x = 0; x < p.l; x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) point(x, y, couleur, alpha);
        return g;
      },
      /** Copie un morceau d'une image (par défaut le pack), avec un échange de couleurs éventuel { '#ancienne': 'nouvelle' }. */
      copier(sx, sy, l, h, x, y, echange = null, src = PACK) {
        for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) {
          const k = ((sy + j) * src.w + sx + i) * 4;
          if (!src.px[k + 3]) continue;
          let coul = [src.px[k], src.px[k + 1], src.px[k + 2]];
          const code = `#${coul.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
          if (echange?.[code]) coul = hex(PAL[echange[code]] || echange[code]);
          point(x + i, y + j, coul, src.px[k + 3]);
        }
        return g;
      },
      /** Une case entière du pack, posée en (x, y). */
      pack(col, rang, x = 0, y = p.h - 16) { return g.copier(col * 16, rang * 16, 16, 16, x, y); },
    };
    return g;
  }

  /** Une copie avec d'autres couleurs { '#ancienne': '#nouvelle' }. */
  repeindre(echange) {
    const q = new Planche(this.cols, this.rangs, this.l, this.h);
    this.px.copy(q.px);
    const t = Object.fromEntries(Object.entries(echange).map(([k, v]) => [PAL[k] || k, hex(PAL[v] || v)]));
    for (let i = 0; i < q.px.length; i += 4) {
      if (!q.px[i + 3]) continue;
      const n = t[`#${[0, 1, 2].map((k) => q.px[i + k].toString(16).padStart(2, '0')).join('')}`];
      if (n) n.forEach((v, k) => { q.px[i + k] = v; });
    }
    return q;
  }

  ecrire(fichier) {
    ecrirePng(join(RACINE, 'assets/ile', fichier), this.W, this.H, this.px);
    console.log(`écrit : assets/ile/${fichier} (${this.W} × ${this.H})`);
  }
}

// ---------- Pièces de construction, à la façon du pack ----------

/** Un trait, du point (x0, y0) au point (x1, y1). */
export const trait = (g, x0, y0, x1, y1, c) => { const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) g.point(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c); return g; };

export const ROSE = ['c', 'a'], BRIQUE = ['m', 'k'], BLEU = ['E', 'S'], VERT = ['#35582f', '#5d8a45'], ARDOISE = ['q', 'n'];

/** Une maison à pignon : la face au milieu, le toit à l'ombre à gauche et au soleil à droite. (cx : milieu, base : dernière ligne) */
export function pignon(g, cx, base, { m = 2, toit = 5, mur = 4, toits = ROSE, murs = 't', porte = true, fenetres = true } = {}) {
  const haut = base - toit - mur + 1;
  for (let j = 0; j < toit; j++) {
    const demi = Math.min(m, j);
    for (let i = -demi; i <= demi; i++) g.point(cx + i, haut + j, i < 0 ? toits[0] : toits[1]);
    const pan = j - (toit - m); // le triangle de mur qui monte dans le toit
    if (pan >= 0) for (let i = -pan; i <= pan; i++) g.point(cx + i, haut + j, murs);
  }
  for (let j = 0; j < mur; j++) for (let i = -m; i <= m; i++) g.point(cx + i, haut + toit + j, murs);
  if (fenetres) { const y = haut + toit; g.point(cx - m + 1, y, 'g'); g.point(cx + m - 1, y, 'g'); if (mur >= 7) { g.point(cx - m + 1, y + 3, 'g'); g.point(cx + m - 1, y + 3, 'g'); } }
  if (porte) { g.point(cx, base, 'g'); g.point(cx, base - 1, 'g'); }
  return haut;
}
/** Un long bâtiment vu de face : le toit au-dessus, une façade à fenêtres. */
export function longere(g, x, base, l, { toit = 4, mur = 4, toits = ROSE, murs = 't', fenetres = 3, porte = null } = {}) {
  const haut = base - toit - mur + 1;
  g.rect(x + 1, haut, l - 2, 1, toits[1]).rect(x, haut + 1, l, toit - 1, toits[1]);
  g.rect(x, haut + toit - 1, l, 1, toits[0]).rect(x, haut + toit, l, mur, murs);
  if (fenetres) for (let i = 0; i < fenetres; i++) g.point(x + Math.round((i + 0.5) * (l / fenetres) - 0.5), haut + toit + 1, 'g');
  if (porte !== null) g.rect(porte, base - 1, 1, 2, 'g');
  return haut;
}
/** Une tour de pierre ; toit pointu ou créneaux. */
export function tour(g, x, base, l, h, { toits = null, pierre = ['p', 'n', 'l'], drapeau = null } = {}) {
  const haut = base - h + 1;
  for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) g.point(x + i, haut + j, i === 0 ? pierre[0] : i === l - 1 ? pierre[2] : pierre[1]);
  let sommet = haut;
  if (toits) {
    const m = (l - 1) / 2 + 0.5, n = Math.ceil(l * 0.9);
    for (let j = 0; j < n; j++) { const demi = Math.min(m, 0.4 + (j * m) / (n - 1)); for (let i = -0.5; i < l + 0.5; i++) { const d = Math.floor(i + 0.5) - (l - 1) / 2; if (Math.abs(d) <= demi) g.point(x + Math.floor(i + 0.5), haut - n + j, d < 0 ? toits[0] : toits[1]); } }
    sommet = haut - n;
  } else for (let i = 0; i < l; i += 2) g.point(x + i, haut - 1, i === 0 ? pierre[1] : pierre[2]);
  if (l >= 3) g.point(x + Math.floor(l / 2), haut + 2, 'g');
  if (drapeau) g.motif(x + Math.floor(l / 2), sommet - 3, ['11', '1', '0'], { 1: drapeau, 0: PAL.f });
  return sommet;
}
export const pin = (g, x, y) => g.motif(x, y, ['.b.', '.b.', 'bbd', 'bbd', 'bbd', 'bbb', '.f.']);
export const grandPin = (g, x, y) => g.motif(x, y, ['..b..', '.bdb.', '.bdd.', 'bbbdb', '.bdd.', 'bbbdb', 'bbddb', '.bbb.', '..f..']);
