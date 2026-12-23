// Les formes de base des décors de la route (32 × 32) : feuillages, arbres, sapins, rochers, maisonnettes.
// L'ombre est toujours à gauche, le soleil à droite, et rien n'a de contour noir.

export const BASE = 31; // la dernière ligne d'une case : tout y est posé

/** Une boule de feuillage ou de rocher en trois teintes [ombre, moyen, clair]. */
export const boule = (g, x, y, rx, ry, [o, m, c]) => g.ellipse(x, y, rx, ry, o).ellipse(x + rx * 0.1, y - ry * 0.1, rx * 0.86, ry * 0.84, m).ellipse(x + rx * 0.3, y - ry * 0.36, rx * 0.45, ry * 0.4, c);
/** Un tronc : ombre à gauche. */
export const tronc = (g, x, y, l, h, [o, c] = ['#664a34', '#8c6d49']) => g.rect(x, y, l, h, c).rect(x, y, Math.ceil(l / 2), h, o);

/** Un arbre rond de la hauteur voulue. */
export function arbre(g, cx, base, r, teintes, fruits = null) {
  tronc(g, cx - 1, base - r, 3, r + 1);
  const y = base - r * 1.9;
  boule(g, cx - r * 0.45, y + r * 0.35, r * 0.75, r * 0.7, teintes);
  boule(g, cx + r * 0.5, y + r * 0.3, r * 0.72, r * 0.68, teintes);
  boule(g, cx, y - r * 0.2, r * 0.9, r * 0.85, teintes);
  if (fruits) [[-6, 1], [-2, -4], [3, 2], [6, -1], [-4, 6], [1, 7], [7, 5], [2, -7]].forEach(([dx, dy], k) => { if (Math.hypot(dx, dy) < r + 1) g.rect(cx + dx, y + dy, 2, 2, fruits[k % fruits.length]); });
}
/** Un sapin : des étages de branches, la neige en option. */
export function sapin(g, cx, base, h, [o, m, c], neige = null) {
  tronc(g, cx - 1, base - 3, 3, 4);
  const haut = base - h, etages = Math.max(3, Math.round(h / 7)), pas = (h - 3) / etages;
  for (let e = etages - 1; e >= 0; e--) {
    const y0 = haut + e * pas * 0.92, larg = 3 + ((e + 1) / etages) * h * 0.3, hE = pas + 3;
    for (let j = 0; j < hE; j++) {
      const demi = Math.max(0, Math.round((j / hE) * larg));
      for (let i = -demi; i <= demi; i++) g.point(cx + i, y0 + j, i < -demi * 0.25 ? o : i > demi * 0.45 ? c : m);
      if (neige && (j < 2 || (j > hE - 3 && demi > 1))) for (let i = -demi; i <= demi; i++) if (j < 2 || (i + j + e) % 3) g.point(cx + i, y0 + j, i < 0 ? neige[0] : neige[1]);
    }
  }
}
/** Un rocher à facettes. */
export function rocher(g, cx, base, rx, h, [o, m, c], mousse = null) {
  for (let j = 0; j < h; j++) {
    const f = j / h, demi = Math.round(rx * Math.sqrt(1 - (1 - f) ** 2.4)), dec = Math.round(Math.sin(j * 1.7) * 0.8);
    for (let i = -demi; i <= demi; i++) g.point(cx + i + dec, base - h + 1 + j, i < -demi * 0.35 + f * 2 ? o : i > demi * 0.3 - f * 3 ? c : m);
    if (mousse && f < 0.35) for (let i = -demi; i <= demi; i++) if ((i * 3 + j) % 5 < 4) g.point(cx + i + dec, base - h + 1 + j, i < 0 ? mousse[0] : mousse[1]);
  }
}
/** Une maisonnette vue de face : un grand toit, un mur, une porte, une fenêtre éclairée. */
export function maison(g, x, base, l, { toit = ['#773421', '#a56243'], mur = ['#cfc6b4', '#e8e5de'], h = 8, ht = 8, porte = '#664a34', fenetre = '#ffd84a', cheminee = true, neige = false } = {}) {
  const y = base - h + 1;
  g.rect(x, y, l, h, mur[1]).rect(x, y, Math.ceil(l * 0.35), h, mur[0]);
  if (cheminee) g.rect(x + l - 6, y - ht - 2, 3, 5, '#927e6a').rect(x + l - 6, y - ht - 2, 1, 5, '#727465');
  for (let j = 0; j < ht; j++) {
    const r = Math.round((ht - 1 - j) * 0.55) - 2;
    for (let i = r; i < l - r; i++) g.point(x + i, y - ht + j, neige && j < ht - 2 ? (i < l * 0.4 ? '#cfe0ee' : '#f6fbff') : i < l * 0.4 ? toit[0] : (j % 3 === 2 ? toit[0] : toit[1]));
  }
  g.rect(x + Math.floor(l / 2) - 1, base - 4, 3, 5, porte);
  g.rect(x + 2, y + 2, 3, 3, fenetre).rect(x + l - 5, y + 2, 3, 3, fenetre);
}
export const VERTS = ['#2e5e2b', '#4f8233', '#7bb043'], VERTS2 = ['#2b6b45', '#3f8f52', '#74bd68'], SAPIN = ['#1f5140', '#2f6e4a', '#4f9459'];
export const ROUX = ['#a8431e', '#d9692b', '#f29a45'], OR = ['#b77b1e', '#e0a52c', '#f7d05a'], ROUGE = ['#94301f', '#c8452c', '#ec7748'];
export const PIERRE = ['#6f7468', '#959a8c', '#bfc4b5'], GRES = ['#a34f2e', '#cf7443', '#ec9d63'], GLACE = ['#8fb9d8', '#c4dff0', '#f4fbff'];

/** Un demi-disque posé (coupole, igloo, chapeau de champignon) : `y` est sa dernière ligne. */
export function coupole(g, cx, y, rx, h, [o, m, c]) {
  for (let j = 0; j < h; j++) {
    const d = Math.round(rx * Math.sqrt(1 - ((h - 1 - j) / h) ** 2));
    for (let i = -d; i <= d; i++) g.point(cx + i, y - h + 1 + j, i < -d * 0.3 ? o : i > d * 0.4 ? c : m);
  }
}
/** Un bloc aux deux teintes, ombre à gauche. */
export const bloc = (g, x, y, l, h, [o, c], part = 0.35) => g.rect(x, y, l, h, c).rect(x, y, Math.max(1, Math.round(l * part)), h, o);
/** Un triangle posé (toit, pyramide, tente) : la pointe en (cx, y), h lignes, `f` pixels de demi-largeur par ligne. */
export function pointe(g, cx, y, h, f, [o, c], rayure = null) {
  for (let j = 0; j < h; j++) { const d = Math.round(j * f); for (let i = -d; i <= d; i++) g.point(cx + i, y + j, rayure && j % 4 === 3 ? rayure[i < 0 ? 0 : 1] : i < 0 ? o : c); }
}
