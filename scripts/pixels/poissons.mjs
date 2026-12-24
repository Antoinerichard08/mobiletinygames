// La planche des poissons (poissons.png) : cases de 24 px, trois poissons par rangée, chacun dans ses six coloris (src/ile/poissons.js).
// Le premier est dessiné ici, à la main ou avec poisson() ; les autres reprennent ses ombres et ses lumières dans une autre gamme.
import { Planche, PAL, trait } from './outils.mjs';
import { POISSONS, ORDRE, PLANCHE, casePoisson } from '../../src/ile/poissons.js';

const rvb = (c) => { const h = PAL[c] || c; return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); };
const hexa = (t) => `#${t.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('')}`;
const mele = (a, b, p = 0.5) => { const [x, y] = [rvb(a), rvb(b)]; return hexa(x.map((v, i) => v + (y[i] - v) * p)); };
const lum = ([r, v, b]) => 0.3 * r + 0.59 * v + 0.11 * b;

let yeux = [];
/** L'œil garde ses couleurs dans tous les coloris : une pupille et son reflet. */
const oeil = (g, x, y, reflet = 1) => { x = Math.round(x); y = Math.round(y); g.point(x, y, 'K').point(x + reflet, y, 'v'); yeux.push(`${x},${y}`, `${x + reflet},${y}`); return g; };

// Les silhouettes : la hauteur du corps (0 à 1) de la queue (0) au nez (1), en haut et en bas.
const FORMES = {
  fuseau: [[[0, 0.22], [0.3, 0.72], [0.6, 1], [0.85, 0.72], [1, 0.2]], [[0, 0.22], [0.3, 0.75], [0.6, 1], [0.85, 0.7], [1, 0.15]]],
  haut: [[[0, 0.2], [0.2, 0.6], [0.55, 1], [0.8, 0.8], [1, 0.2]], [[0, 0.2], [0.25, 0.7], [0.55, 1], [0.8, 0.8], [1, 0.2]]],
  bossu: [[[0, 0.2], [0.35, 0.8], [0.62, 1], [0.8, 0.85], [0.93, 0.4], [1, 0.1]], [[0, 0.2], [0.3, 0.6], [0.6, 0.8], [0.85, 0.7], [1, 0.4]]],
  rond: [[[0, 0.3], [0.12, 0.66], [0.3, 0.93], [0.5, 1], [0.72, 0.92], [0.9, 0.62], [1, 0.25]], [[0, 0.3], [0.12, 0.66], [0.3, 0.93], [0.5, 1], [0.72, 0.92], [0.9, 0.62], [1, 0.25]]],
  tete: [[[0, 0.12], [0.3, 0.4], [0.6, 0.85], [0.8, 1], [0.93, 0.8], [1, 0.4]], [[0, 0.12], [0.3, 0.4], [0.6, 0.85], [0.8, 1], [0.93, 0.85], [1, 0.5]]],
  brochet: [[[0, 0.5], [0.2, 0.85], [0.5, 1], [0.72, 0.9], [0.85, 0.5], [1, 0.25]], [[0, 0.5], [0.2, 0.85], [0.5, 1], [0.72, 0.95], [0.85, 0.6], [1, 0.3]]],
  requin: [[[0, 0.15], [0.3, 0.6], [0.55, 1], [0.8, 0.85], [1, 0.25]], [[0, 0.15], [0.3, 0.5], [0.55, 0.85], [0.8, 0.8], [0.92, 0.5], [1, 0.05]]],
};
const interpoler = (pts, t) => { for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) { const [a, b] = [pts[i - 1], pts[i]], p = (t - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * (p * p * (3 - 2 * p)); } return pts[pts.length - 1][1]; };

/** Une queue, à gauche du corps. `n` : sa longueur ; `h` : sa demi-hauteur. */
function queue(g, genre, x0, cy, n, h, c, c2) {
  for (let i = 0; i < n; i++) {
    const t = (i + 1) / n, x = x0 - 1 - i; // t : 0 près du corps, 1 au bout
    const [a, b] = { fourche: [Math.max(0, h * (t - 0.52) * 1.15), 0.9 + h * t ** 0.85], lune: [Math.max(0, h * (t * 1.35 - 0.72)), 0.9 + h * t ** 1.35], droite: [0, 0.9 + h * Math.min(1, t * 1.25)], ronde: [0, h * Math.sqrt(1 - Math.max(0, t - 0.35) ** 2 * 1.6)], voile: [Math.max(0, h * (t - 0.8)), 1 + h * Math.sqrt(t)] }[genre];
    for (let y = -12; y <= 12; y++) { const d = Math.abs(y); if (d >= a - 0.01 && d <= b) g.point(x, cy + y, (i + d) % 3 === 1 ? c2 : c); }
  }
}
/**
 * Un poisson qui nage vers la droite. l et h : longueur et demi-hauteur du corps (sans la queue) ; dorsale et anale : [début, fin, hauteur, genre] ;
 * deco(x, y, t, v) : une couleur par-dessus (t : de la queue au nez, v : du dos au ventre).
 */
function poisson(g, { forme = 'fuseau', l = 16, h = 4, cx = 13, cy = 12, dos, flanc, ventre = 'v', nageoire = dos, clair = null, q = ['fourche', 5, 5], dorsale = [[0.35, 0.65, 2, 'triangle']], anale = [[0.22, 0.42, 1.6, 'triangle']], pectorale = true, deco = null, oeilEn = null, ouie = true, avant = null, barbe = null }) {
  const x0 = Math.round(cx - l / 2), x1 = x0 + l, [haut, bas] = FORMES[forme], rayon = mele(nageoire, 'v', 0.28), lumiere = clair || mele(flanc, 'v', 0.45);
  const top = (t) => cy - h * interpoler(haut, t), fond = (t) => cy + h * interpoler(bas, t);
  queue(g, q[0], x0 + 1, cy, q[1], q[2], nageoire, rayon);
  for (const [liste, signe] of [[dorsale || [], -1], [anale || [], 1]]) for (const [a, b, haute, genre = 'triangle'] of liste) {
    const xa = Math.round(x0 + a * l), xb = Math.round(x0 + b * l);
    for (let x = xa; x <= xb; x++) {
      const p = (x - xa) / Math.max(1, xb - xa), e = { triangle: 1 - Math.abs(p - 0.62) / 0.62, requin: p < 0.25 ? p * 2 : 1 - (p - 0.25) * 1.33, longue: Math.min(1, p * 3, (1 - p) * 4 + 0.35), voile: 0.55 + 0.45 * Math.sin(p * Math.PI) + (1 - p) * 0.25, epines: (x - xa) % 2 ? 0.45 : 1 }[genre];
      const base = signe < 0 ? top((x - x0) / l) : fond((x - x0) / l);
      for (let k = 0; k <= Math.round(haute * Math.max(0, e)); k++) g.point(x - (genre === 'triangle' ? Math.floor(k / 2) : 0), Math.round(base + signe * k), (x + k) % 3 === 0 ? rayon : nageoire);
    }
  }
  avant?.(g, { x0, x1, cy, top, fond });
  for (let x = x0; x < x1; x++) {
    const t = (x + 0.5 - x0) / l, a = top(t), b = fond(t), ya = Math.round(a), yb = Math.max(ya, Math.round(b) - 1);
    for (let y = ya; y <= yb; y++) {
      const v = (y + 0.5 - a) / Math.max(1, b - a);
      let c = v < 0.22 ? dos : v < 0.36 ? mele(dos, flanc, 0.6) : v < 0.5 ? lumiere : v < 0.7 ? flanc : v < 0.86 ? mele(flanc, ventre, 0.65) : ventre;
      if (b - a < 4) c = v < 0.34 ? dos : v < 0.67 ? flanc : ventre;
      g.point(x, y, deco?.(x, y, t, v) || c);
    }
  }
  const oeilX = Math.round(x0 + l * (oeilEn?.[0] ?? 0.82)), oeilY = Math.round(cy - h * (oeilEn?.[1] ?? 0.3));
  if (ouie) for (let y = -1; y <= 1; y++) g.point(Math.round(x0 + l * 0.68) - (y ? 0 : 1), cy + y, mele(flanc, dos, 0.55));
  if (pectorale) g.point(Math.round(x0 + l * 0.6), cy + 1, nageoire).point(Math.round(x0 + l * 0.56), cy + 2, nageoire).point(Math.round(x0 + l * 0.62) - 1, cy + 1, rayon);
  oeil(g, oeilX, oeilY, oeilX + 1 >= x1 - 2 ? -1 : 1);
  if (barbe) for (let i = 0; i < barbe[1]; i++) { const x = x1 - 2 - i * 2, y = Math.round(fond((x + 0.5 - x0) / l)); g.point(x, y, barbe[0]).point(x, y + 1, barbe[0]); }
  return { x0, x1, cy, top, fond };
}
/** Un corps souple (anguille, murène, régalec) : des ronds le long d'une courbe. pts : (t) => [x, y, rayon], t de la queue à la tête. */
function ruban(g, pts, dos, flanc, ventre, deco = null) {
  for (const [dy, c, r] of [[0, dos, 1], [0.5, flanc, 0.72], [0.9, ventre, 0.36]]) for (let i = 0; i <= 90; i++) { const [x, y, k] = pts(i / 90); g.ellipse(x, y + dy * k * 0.55, Math.max(0.55, k * r), Math.max(0.55, k * r), c); }
  if (deco) for (let i = 0; i <= 90; i++) { const [x, y, k] = pts(i / 90); deco(g, i, x, y, k); }
}
const bandes = (c, pas = 3, large = 1, jusque = 0.7) => (x, y, t, v) => (t < 0.72 && v < jusque && x % pas < large ? c : null);
const points = (c, n = 5, lim = 0.75) => (x, y, t, v) => (t < 0.76 && v > 0.12 && v < lim && (x * 7 + y * 5) % n === 0 && (x + y) % 2 === 0 ? c : null);
const ligne = (c, a, b) => (x, y, t, v) => (v >= a && v < b ? c : null);

function homard(g, [f, m, c], k = 1) { // vu de dessus, la tête à droite : k, la grosseur des pinces
  for (const s of [-1, 1]) {
    for (const x of [6, 9, 12]) trait(g, x + 1, 12 + s * 3, x + 1, 12 + s * 4, m).point(x, 12 + s * 5, f).point(x, 12 + s * 6, f);
    trait(g, 14, 12 + s * 2, 16, 12 + s * 5, m); trait(g, 15, 12 + s * 2, 17, 12 + s * 5, f); // les bras
    g.ellipse(19.4, 12.5 + s * 7, 3.6 * k, 2.8 * k, f).ellipse(19.6, 12.5 + s * 7 - 0.4, 2.7 * k, 1.8 * k, m).ellipse(19, 12.5 + s * 7 - 0.9, 1.4 * k, 0.8, c);
    for (let i = 0; i < 3; i++) g.vider(23 - i, Math.round(12 + s * (7 - (i < 2 ? 1 : 0)))); // la pince est ouverte
    trait(g, 17, 12 + s, 20, 12 + s * 2, c); trait(g, 20, 12 + s * 2, 23, 12 + s, c); // les antennes
  }
  [[0.2, -3], [-0.8, 0], [0.2, 3]].forEach(([dx, dy]) => g.ellipse(2 + dx, 12.5 + dy, 1.9, 1.7, f).ellipse(1.8 + dx, 12.5 + dy, 1, 0.8, m)); // l'éventail
  for (let i = 4; i >= 0; i--) { const x = 9 - i * 1.45, r = 3 - i * 0.36; g.ellipse(x, 12.5, 1.5, r, f).ellipse(x + 0.3, 12.3, 0.9, r - 0.7, i % 2 ? m : c); }
  g.ellipse(13, 12.5, 4.6, 3.3, f).ellipse(13.2, 12.3, 3.8, 2.5, m).ellipse(13, 11.4, 2.6, 1, c).point(18, 12, f);
  oeil(g, 16, 11, -1); oeil(g, 16, 13, -1);
}

const DESSINS = {
  // ---------- La mer ----------
  sardine: (g) => poisson(g, { l: 17, h: 2.8, dos: '#3f6f9f', flanc: '#a9c4d8', nageoire: '#6f93b5', q: ['fourche', 5, 4], deco: (x, y, t, v) => (v > 0.4 && v < 0.62 && x % 3 === 0 && t < 0.7 ? '#5f86ab' : null) }),
  anchois: (g) => poisson(g, { l: 16, h: 2.1, dos: '#4a8a6a', flanc: '#b9d6cf', nageoire: '#86ad9c', q: ['fourche', 5, 3.4], oeilEn: [0.86, 0.1], deco: ligne('#e8f4ff', 0.45, 0.66) }),
  maquereau: (g) => poisson(g, { l: 18, h: 3.1, dos: '#2f7a8a', flanc: '#86c6c4', nageoire: '#3f8f98', q: ['fourche', 5, 4.6], dorsale: [[0.55, 0.7, 2], [0.28, 0.42, 1.4]], deco: (x, y, t, v) => (v < 0.45 && (x + y) % 3 === 0 && t < 0.8 ? '#1f5664' : null) }),
  dorade: (g) => poisson(g, { forme: 'bossu', l: 16, h: 5.6, dos: '#d06a55', flanc: '#f0a58a', ventre: '#ffe3d0', nageoire: '#c9452f', dorsale: [[0.2, 0.75, 2, 'longue']], oeilEn: [0.8, 0.3], deco: (x, y, t, v) => (v > 0.3 && v < 0.7 && t < 0.62 && (x + y) % 4 === 0 ? '#e58a72' : null) }),
  rouget: (g) => { poisson(g, { forme: 'bossu', l: 16, h: 3.8, dos: '#c43a2e', flanc: '#ef7a5a', ventre: '#ffd9c4', nageoire: '#e8a040', dorsale: [[0.5, 0.68, 2.6], [0.24, 0.38, 1.6]], deco: ligne('#f5c04a', 0.5, 0.6), barbe: ['#c43a2e', 2] }); },
  mulet: (g) => poisson(g, { l: 18, h: 3.5, dos: '#5b6b78', flanc: '#a8b4ba', nageoire: '#7d8c96', dorsale: [[0.52, 0.64, 2.4], [0.28, 0.38, 1.6]], deco: (x, y, t, v) => (v > 0.35 && v < 0.75 && Math.round(v * 12) % 3 === 0 && t < 0.7 ? '#8795a0' : null) }),
  bar: (g) => poisson(g, { l: 18, h: 3.9, dos: '#5a665c', flanc: '#b7bcae', nageoire: '#7a8578', dorsale: [[0.46, 0.7, 2.6, 'epines'], [0.22, 0.38, 2]], deco: (x, y, t, v) => (v > 0.18 && v < 0.4 && (x * 5 + y * 3) % 7 === 0 ? '#3e4a42' : null) }),
  merlan: (g) => poisson(g, { l: 17, h: 3.2, dos: '#a08a5c', flanc: '#e2d9bd', nageoire: '#c0ad80', q: ['droite', 4, 3], dorsale: [[0.62, 0.74, 2], [0.4, 0.56, 1.8], [0.2, 0.34, 1.4]], anale: [[0.36, 0.6, 1.4, 'longue'], [0.18, 0.32, 1.2]], deco: ligne('#f6f1df', 0.45, 0.62) }),
  hareng: (g) => poisson(g, { l: 17, h: 3.3, dos: '#2f5f9a', flanc: '#bcd3ee', nageoire: '#5a86b8', deco: (x, y, t, v) => (v > 0.4 && v < 0.8 && (x + 2 * y) % 5 === 0 && t < 0.7 ? '#93b4d8' : null) }),
  lieu: (g) => poisson(g, { l: 18, h: 3.5, dos: '#6b6a34', flanc: '#c9b65a', ventre: '#f4ecc0', nageoire: '#8f8a45', q: ['droite', 4, 3.4], dorsale: [[0.6, 0.72, 2.2], [0.38, 0.55, 2], [0.18, 0.32, 1.4]], deco: ligne('#7d7638', 0.36, 0.44) }),
  crabe: (g) => {
    for (const s of [-1, 1]) for (const [y, d] of [[13, 9], [15, 9.5], [17, 8.5]]) { for (let i = 6; i <= d; i++) g.point(11.5 + s * i, y + (i > d - 2 ? 1 : 0), '#b03a24'); g.point(11.5 + s * d, y + 2, '#8c2a1c'); }
    for (const s of [-1, 1]) { g.point(11.5 + s * 7, 10, '#c9452f').point(11.5 + s * 8, 9, '#c9452f'); g.ellipse(12 + s * 8.6, 6.4, 2.9, 2.6, '#c9452f').ellipse(12.3 + s * 8.4, 5.8, 1.9, 1.5, '#ef6a4a'); for (const y of [3, 4, 5]) g.vider(Math.round(11.5 + s * 9.4), y); }
    g.ellipse(12, 14, 7, 5, '#b03a24').ellipse(12.2, 13.4, 6.2, 4.1, '#d9502f').ellipse(12.6, 12.4, 4.4, 2.2, '#ef6a4a');
    for (const [x, y] of [[9, 12], [14, 12], [11, 15], [15, 15], [8, 15]]) g.point(x, y, '#ffb08a');
    g.point(9, 8, '#b03a24').point(14, 8, '#b03a24').point(9, 9, '#b03a24').point(14, 9, '#b03a24'); oeil(g, 9, 7); oeil(g, 14, 7);
  },
  crevette: (g) => {
    const f = '#cf5f50', m = '#f08d78', c = '#ffc4b2', p = '#ffe6dc';
    // les longues antennes, le petit rostre et les pattes
    [[21, 9], [22, 8], [23, 7], [23, 6], [22, 4], [21, 3], [19, 2], [17, 2], [15, 1]].forEach(([x, y], i, l) => i && trait(g, ...l[i - 1], x, y, m));
    trait(g, 21, 11, 23, 13, m).point(23, 14, m).point(22, 15, m);
    for (const x of [14, 16, 18]) trait(g, x, 13, x - 1, 17, f).point(x, 18, f);
    for (const [x, y] of [[8, 13], [10, 13], [12, 13]]) g.rect(x, y, 1, 3, m).point(x + 1, y + 3, m);
    // l'éventail de la queue, ramené dessous
    g.ellipse(6.6, 20.4, 2.4, 1.3, f).ellipse(7, 18.4, 2.2, 1.1, f).ellipse(4.4, 21, 1.3, 1.7, f).ellipse(6.8, 20.2, 1.5, 0.6, c).ellipse(7.2, 18.3, 1.3, 0.5, c);
    // six anneaux, de la queue vers la tête : chacun passe sur le précédent
    [[4.4, 17.6, 1.9], [3.9, 14.8, 2.2], [4.9, 11.9, 2.6], [7.2, 9.6, 2.9], [10.2, 8.4, 3.2], [13.2, 8.5, 3.4]].forEach(([x, y, r]) => g.ellipse(x, y, r, r, f).ellipse(x + 0.35, y - 0.1, r - 0.7, r - 0.75, m).ellipse(x - 0.1, y - r * 0.4, r * 0.5, r * 0.32, c));
    g.ellipse(17, 10, 4.4, 3.7, f).ellipse(17, 9.9, 3.7, 2.9, m).ellipse(16.4, 8.6, 2.6, 1.1, c).ellipse(16.6, 11.9, 2.6, 0.9, p);
    trait(g, 19, 7, 22, 6, f); g.point(18, 6, f);
    oeil(g, 19, 9, -1);
  },
  sole: (g) => {
    poisson(g, { forme: 'rond', l: 18, h: 4.6, cx: 14, dos: '#8f6a38', flanc: '#b98c4c', ventre: '#b98c4c', nageoire: '#dcb97c', q: ['ronde', 4, 3], dorsale: [[0.06, 0.94, 1.6, 'longue']], anale: [[0.06, 0.88, 1.6, 'longue']], pectorale: false, ouie: false,
      deco: (x, y, t, v) => { const n = (x * 3 + y * 5) % 13; return v < 0.12 || v > 0.9 ? '#8f6a38' : n === 0 || n === 3 ? '#7d5a2c' : Math.abs(v - 0.5) < 0.07 ? '#d3ab6a' : v < 0.45 ? '#c79a58' : '#b98c4c'; }, oeilEn: [0.8, 0.55] });
    oeil(g, 19, 12); g.point(22, 13, '#6a4a22').point(21, 14, '#6a4a22');
  },
  etoilemer: (g) => {
    const bras = [0, 1, 2, 3, 4].map((k) => -Math.PI / 2 + (k * 2 * Math.PI) / 5);
    for (const [r0, c, d] of [[3.3, '#d9602a', 0], [2.4, '#f08a3c', 0.3], [1.1, '#ffb568', 0.6]]) for (const a of bras) for (let i = 0; i <= 20; i++) { const p = i / 20; g.ellipse(12 + Math.cos(a) * p * 9.4 + d * 0.4, 12.6 + Math.sin(a) * p * 9.4 - d * 0.4, Math.max(0.6, r0 * (1 - p * 0.72)), Math.max(0.6, r0 * (1 - p * 0.72)), c); }
    for (const a of bras) for (const p of [3, 6]) g.point(11.5 + Math.cos(a) * p, 12 + Math.sin(a) * p, '#fff0c8');
    oeil(g, 10, 11); oeil(g, 13, 11); g.point(11, 14, '#c04a1c').point(12, 14, '#c04a1c');
  },
  raie: (g) => {
    for (let i = 0; i < 9; i++) g.point(8 - i, 15 + Math.round(Math.sin(i / 2)), i % 3 ? '#8a7450' : '#6f5c3c');
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const u = (x - 14.5) / 8.4, w = (y - 12.5) / 9.6, d = Math.abs(u) ** 1.25 + Math.abs(w) ** 1.15; if (d <= 1) g.point(x, y, d > 0.86 ? '#7f6a48' : y < 12 && d < 0.5 ? '#cdb684' : '#ab9262'); }
    for (const [x, y] of [[12, 8], [15, 7], [11, 15], [14, 17], [17, 15], [9, 12], [14, 12]]) g.point(x, y, '#e8d8ac');
    oeil(g, 19, 11); oeil(g, 19, 14); g.point(22, 12, '#7f6a48');
  },
  orphie: (g) => {
    poisson(g, { l: 16, h: 2.4, cx: 11, dos: '#2f8a86', flanc: '#a9dcd2', nageoire: '#5aa8a0', q: ['fourche', 4, 3.4], dorsale: [[0.08, 0.3, 2]], anale: [[0.08, 0.3, 2]], oeilEn: [0.82, 0.3], pectorale: false });
    g.rect(17, 12, 7, 1, '#2f8a86').rect(17, 13, 6, 1, '#7fc4ba'); // le long bec
  },
  seiche: (g) => {
    const f = '#8f5f44', m = '#c99670', c = '#eecba4';
    for (let k = 0; k < 40; k++) { const a = (k / 40) * Math.PI * 2; if (Math.cos(a) < 0.86) g.ellipse(8.6 + Math.cos(a) * 7.4, 11.5 + Math.sin(a) * 5.2, 1.3, 1.3, k % 4 < 2 ? '#f3dcc0' : '#dfb994'); } // la nageoire qui ondule tout autour
    g.ellipse(8.8, 11.5, 7.4, 5, f).ellipse(9, 11.3, 6.6, 4.2, m).ellipse(9.2, 9.6, 4.8, 1.5, c);
    for (const x of [4, 7, 10, 13]) for (let y = 8; y < 15; y++) if (((x - 9) / 6.2) ** 2 + ((y - 11.3) / 3.8) ** 2 < 1) g.point(x + (y > 9 && y < 13 ? 1 : 0), y, f); // les zébrures
g.motif(18, 7, ['....m.', '..mm..', 'mmccm.', 'mccmmm', 'mmmmcc', 'fmccmm', 'ffmm..', '..fmm.', '...ffm'], { m, c, f }); // les bras
    g.ellipse(16.8, 11.5, 2.9, 3.4, f).ellipse(17, 11.3, 2.2, 2.6, m).ellipse(17, 9.8, 1.3, 0.8, c);
    g.rect(16, 11, 3, 2, '#fff6d8'); oeil(g, 16, 11); g.point(17, 12, 'K');
  },
  homard: (g) => homard(g, ['#26508a', '#3a78c0', '#86b6e8']),
  clown: (g) => poisson(g, { forme: 'haut', l: 16, h: 4.6, dos: '#e0601c', flanc: '#f5853a', ventre: '#ffa95e', nageoire: '#d9551a', q: ['ronde', 5, 3.4], dorsale: [[0.22, 0.75, 2, 'longue']], deco: (x, y, t) => ((t > 0.62 && t < 0.74) || (t > 0.28 && t < 0.42) || t < 0.06 ? '#ffffff' : (t >= 0.74 && t < 0.78) || (t >= 0.24 && t <= 0.28) ? '#8a3510' : null), ouie: false, oeilEn: [0.85, 0.25] }),
  pieuvre: (g) => {
    const f = '#a83a52', m = '#d9647c', c = '#f39aa6';
    [[3, 17, -1], [6, 20, -1], [9.5, 21.5, -0.4], [14, 21.5, 0.4], [17.5, 20, 1], [20.5, 17, 1]].forEach(([x, y, s], k) => { for (let i = 0; i <= 14; i++) { const p = i / 14; g.ellipse(12 + (x - 12) * p + s * Math.sin(p * 3) * 0.6, 13 + (y - 13) * p, 1.7 - p * 0.8, 1.7 - p * 0.8, k % 2 ? m : f); } g.point(x + s, y - 1, m).point(x - 0.5, y, c); });
    g.ellipse(12, 8.5, 6.4, 7, f).ellipse(12.3, 8.1, 5.6, 6.1, m).ellipse(13.4, 5.6, 2.8, 2.4, c); g.point(9, 13, c).point(12, 14, c).point(15, 13, c); oeil(g, 9, 9); oeil(g, 14, 9); g.point(11, 11, f).point(12, 11, f);
  },
  grondin: (g) => { poisson(g, { forme: 'tete', l: 17, h: 4.4, dos: '#a8352c', flanc: '#e0694e', ventre: '#ffdcc8', nageoire: '#c9452f', q: ['droite', 4, 3], dorsale: [[0.5, 0.66, 2.6, 'epines'], [0.18, 0.44, 1.5, 'longue']], pectorale: false }); g.motif(9, 13, ['..BBB', '.BDBB', 'BDBB.', 'DBB..', 'BB...'], { B: '#4f86d8', D: '#a9c8ff' }); for (const x of [16, 18]) g.point(x, 16, '#a8352c').point(x + 1, 17, '#a8352c'); },
  calmar: (g) => {
    const f = '#b84e6e', m = '#e58aa2', c = '#fbc6d0', ligneDe = (y, w, col) => { for (let x = Math.round(12 - w); x <= Math.round(11 + w); x++) g.point(x, y, col); };
    // les bras, puis les deux longs tentacules et leurs massues
    [[8, -1.6], [10, -0.6], [11.5, 0.3], [13, 0.6], [15, 1.6]].forEach(([x, d], i) => { for (let j = 0; j < 6; j++) g.point(x + (d * j) / 5 + (j > 3 ? Math.sign(d) * 0.4 : 0), 16 + j, j < 5 && i % 2 ? m : f); });
    for (const s of [-1, 1]) { const x = s < 0 ? 7 : 16; trait(g, x, 15, x + s * 2, 18, m); trait(g, x + s * 2, 18, x + s * 2, 21, m); g.ellipse(x + s * 2 + 0.5, 22, 1.2, 1.7, f).point(x + s * 2, 22, c); }
    // les deux ailerons, en pointe de flèche
    for (let y = 2; y < 9; y++) { const w = y < 6 ? 1.5 + (y - 1) * 1.45 : 7.3 - (y - 5) * 1.5; ligneDe(y, w, f); if (w > 2) ligneDe(y, w - 1, m); }
    for (let y = 0; y < 14; y++) { const w = Math.min(3.9, 0.8 + y * 0.42) - (y > 11 ? (y - 11) * 0.3 : 0); ligneDe(y, w, f); if (w > 1.4) for (let x = Math.round(13 - w); x <= Math.round(10 + w); x++) g.point(x, y, x < 11 ? c : m); }
    for (const [x, y] of [[13, 5], [10, 7], [13, 9], [11, 11]]) g.point(x, y, f);
    g.ellipse(12, 14.6, 4, 2.3, f).ellipse(12, 14.4, 3.2, 1.6, m); oeil(g, 9, 14); oeil(g, 13, 14);
  },
  cabillaud: (g) => { poisson(g, { l: 18, h: 4.4, dos: '#7a7a48', flanc: '#bdb884', nageoire: '#94905c', q: ['droite', 4, 3.6], dorsale: [[0.58, 0.74, 2.2], [0.36, 0.54, 1.9], [0.16, 0.32, 1.5]], anale: [[0.34, 0.5, 1.4], [0.14, 0.3, 1.4]], deco: (x, y, t, v) => (v < 0.6 && (x * 3 + y * 5) % 7 === 0 && t < 0.9 ? '#5c5c34' : v > 0.38 && v < 0.46 ? '#ece6bc' : null), barbe: ['#7a7a48', 1] }); },
  hippocampe: (g) => g.motif(6, 1, ['...O.O......', '...OYOY.....', '..OYYYYO....', '.OYYYYYYYYO.', '.OYLYYYOOOO.', '.OYLYYO.....', '..OYLYYO....', '.PPOYLLYO...', 'PRPOYYLLYO..', 'PRROYYLLYO..', '.PPOYYLLYO..', '...OYYLLYO..', '...OYYLYO...', '....OYYO....', '....OYYO....', '.....OYO....', '.....OYO....', '..OO.OYO....', '.OYYOYYO....', '.OY.OYO.....', '..OOOO......'], { O: '#c9802a', Y: '#f0b84a', L: '#ffe29a', P: '#d9902f', R: '#ffd27a' }) && oeil(g, 11, 4),
  turbot: (g) => {
    poisson(g, { forme: 'rond', l: 17, h: 7.8, cx: 14.5, dos: '#7a7850', flanc: '#a19d6c', ventre: '#a19d6c', nageoire: '#c4bf90', q: ['ronde', 4, 3.6], dorsale: [[0.08, 0.92, 2, 'longue']], anale: [[0.08, 0.86, 2, 'longue']], pectorale: false, ouie: false,
      deco: (x, y, t, v) => { const n = (x * 5 + y * 3) % 17; return v < 0.08 || v > 0.93 ? '#6a6842' : n === 0 || n === 5 ? '#6a6842' : n === 9 ? '#e6e2b8' : v < 0.35 ? '#beba88' : v < 0.62 ? '#aeaa78' : '#96925f'; }, oeilEn: [0.76, 0.45] });
    oeil(g, 19, 12); g.point(22, 13, '#5a5938').point(21, 14, '#5a5938').point(20, 15, '#5a5938');
  },
  chirurgien: (g) => poisson(g, { forme: 'haut', l: 16, h: 5.8, dos: '#2a46a8', flanc: '#4a74e0', ventre: '#6f97f2', nageoire: '#2f3f86', q: ['droite', 4, 4.4], dorsale: [[0.14, 0.78, 1.6, 'longue']], anale: [[0.14, 0.6, 1.4, 'longue']], ouie: false, deco: (x, y, t, v) => { const d = ((t - 0.45) / 0.3) ** 2 + ((v - 0.42) / 0.3) ** 2; return d < 1 && d > 0.42 ? '#27306a' : t < 0.12 ? '#ffd23a' : null; }, avant: (h, { x0, cy }) => { for (let i = 0; i < 4; i++) for (let y = -i; y <= i; y++) h.point(x0 - 1 - i, cy + y, '#ffd23a'); } }),
  globe: (g) => { queue(g, 'ronde', 4, 13, 4, 2.6, '#c08a3a', '#e0b060'); for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2; g.point(12.5 + Math.cos(a) * 10, 12.5 + Math.sin(a) * 9.4, '#c99a4a').point(12.5 + Math.cos(a) * 9, 12.5 + Math.sin(a) * 8.6, '#c99a4a'); } g.ellipse(12.5, 12.8, 8.6, 8, '#c08a3a').ellipse(12.7, 13, 7.8, 7.1, '#e8bc62').ellipse(13, 15.6, 6.4, 4.2, '#fff3d4'); for (const [x, y] of [[8, 8], [11, 6], [14, 7], [7, 11], [10, 9], [17, 8], [12, 10]]) g.point(x, y, '#94632a'); g.ellipse(9, 14, 1.6, 1.2, '#c08a3a'); oeil(g, 16, 11); g.rect(20, 14, 1, 2, '#d9705a'); },
  lune: (g) => {
    g.motif(6, 0, ['...oo', '..ooo', '..onn', '.oonn', '.onnn', '.onnn', 'onnnn'], { n: '#94a2b0', o: '#7487a0' }).motif(6, 17, ['onnnn', '.onnn', '.onnn', '.oonn', '..onn', '..ooo', '...oo'], { n: '#94a2b0', o: '#7487a0' });
    g.ellipse(12.4, 12, 8.4, 7.8, '#7487a0').ellipse(12.8, 11.8, 7.6, 7, '#a9b9c8').ellipse(13.8, 13.8, 5.2, 4.4, '#dde6ec').ellipse(12, 7.8, 4.4, 1.6, '#c6d4de'); for (let y = 6; y < 19; y++) g.point(4, y, '#7487a0').point(3 - (y % 3 === 1 ? 1 : 0), y, '#94a2b0'); for (const [x, y] of [[8, 10], [10, 13], [8, 14], [15, 6]]) g.point(x, y, '#e8f0f4'); oeil(g, 16, 10); g.rect(20, 12, 1, 2, '#7487a0').rect(11, 12, 2, 3, '#8498ac').point(10, 13, '#8498ac');
  },
  thon: (g) => { poisson(g, { forme: 'fuseau', l: 18, h: 4.6, dos: '#1f3f78', flanc: '#7fa0c8', nageoire: '#2f558f', q: ['lune', 5, 6.6], dorsale: [[0.55, 0.72, 2.4, 'requin'], [0.38, 0.48, 3]], anale: [[0.34, 0.46, 3]] }); for (const x of [6, 8, 10]) g.point(x, 9 + (x < 8 ? 1 : 0), '#ffd23a').point(x, 15 - (x < 8 ? 1 : 0), '#ffd23a'); },
  saumon: (g) => poisson(g, { l: 18, h: 4, dos: '#a83a34', flanc: '#e2705a', ventre: '#f6c9b4', nageoire: '#7a8a52', q: ['droite', 4, 4], dorsale: [[0.44, 0.62, 2.4], [0.14, 0.2, 1.2]], deco: (x, y, t, v) => (t > 0.76 ? (v < 0.5 ? '#6f8a4a' : v < 0.7 ? '#94ab66' : '#d8dcb0') : v < 0.42 && (x * 3 + y * 5) % 8 === 0 ? '#6e2420' : null) }),
  murene: (g) => {
    ruban(g, (t) => [2 + t * 16, 14 - Math.sin(t * 6.4 + 0.2) * 4.4 * (1 - t * 0.35), 1.3 + t * 1.9], '#7a5a22', '#c49a3c', '#ecd07a', (h, i, x, y, k) => { if (i % 8 === 0) h.point(x, y - k * 0.5, '#5a4016').point(x + 1, y + k * 0.2, '#5a4016').point(x, y + k * 0.2, '#94702a'); });
    g.ellipse(18.4, 12.4, 3.4, 3.2, '#7a5a22').ellipse(18.6, 12.6, 2.8, 2.5, '#c49a3c').rect(20, 11, 3, 1, '#c49a3c').rect(19, 13, 4, 2, '#a83a3a').rect(19, 15, 4, 1, '#c49a3c').point(20, 13, 'v').point(22, 13, 'v').point(21, 14, 'v'); oeil(g, 18, 10);
  },
  lotte: (g) => { queue(g, 'droite', 4, 14, 4, 2.6, '#6b4f36', '#94714c'); g.ellipse(8, 14, 5.5, 3, '#6b4f36').ellipse(8, 13.8, 4.6, 2, '#94714c').ellipse(15, 13.5, 7.4, 6.2, '#6b4f36').ellipse(15.2, 13, 6.6, 5.2, '#94714c').ellipse(15.4, 11, 4.8, 2.4, '#b48e64'); for (const [x, y] of [[9, 13], [12, 11], [14, 9], [11, 15]]) g.point(x, y, '#50391f'); g.rect(15, 15, 7, 2, '#7a2a30'); for (let x = 15; x < 22; x += 2) g.point(x, 15, 'v').point(x + 1, 16, 'v'); g.point(15, 7, '#6b4f36').point(16, 6, '#6b4f36').point(17, 5, '#6b4f36').point(18, 4, '#6b4f36').point(19, 4, '#6b4f36').ellipse(20.5, 5.5, 1.4, 1.4, '#ffe066'); g.point(20, 4, '#fff8c8'); oeil(g, 18, 10); },
  saintpierre: (g) => poisson(g, { forme: 'rond', l: 16, h: 6.4, dos: '#8a7a34', flanc: '#c9b860', ventre: '#ece2a4', nageoire: '#a08e44', q: ['droite', 4, 2.8], dorsale: [[0.48, 0.8, 4, 'epines'], [0.14, 0.42, 1.6, 'longue']], anale: [[0.14, 0.5, 1.6, 'longue']], pectorale: false, deco: (x, y, t, v) => { const d = ((x - 12.5) / 2.2) ** 2 + ((y - 12) / 2.2) ** 2; return d < 1 ? '#4f5a52' : d < 1.9 ? '#f4ecb8' : v > 0.25 && v < 0.8 && Math.round(v * 16) % 4 === 0 ? '#a89648' : null; }, oeilEn: [0.83, 0.3] }),
  volant: (g) => {
    poisson(g, { l: 17, h: 2.9, cy: 15, dos: '#2a55a8', flanc: '#9cc0f0', nageoire: '#4f7fd0', q: ['fourche', 5, 4.4], dorsale: [[0.1, 0.3, 1.4]], pectorale: false });
    for (let i = 0; i < 11; i++) for (let k = 0; k <= 1.5 + i * 0.55; k++) g.point(16 - i * 0.55 - k, 14 - i, k === 0 ? '#3f6fc4' : (i + k) % 3 ? '#b4d6ff' : '#7fb0f0');
    for (let i = 0; i < 6; i++) for (let k = 0; k <= 1 + i * 0.5; k++) g.point(13 - i * 0.5 - k, 17 + i, k === 0 ? '#3f6fc4' : (i + k) % 3 ? '#b4d6ff' : '#7fb0f0');
  },
  pelerin: (g) => { poisson(g, { forme: 'requin', l: 19, h: 4.2, cx: 13.5, dos: '#56616c', flanc: '#8f9ba6', ventre: '#e6ebee', nageoire: '#5f6b76', q: ['lune', 4, 6], dorsale: [[0.42, 0.58, 4, 'requin'], [0.16, 0.22, 1.4]], anale: [[0.14, 0.2, 1.4]], pectorale: false, ouie: false, oeilEn: [0.86, 0.35], deco: (x, y, t, v) => (t > 0.6 && t < 0.76 && x % 2 === 0 && v > 0.2 && v < 0.8 ? '#4c5661' : null) }); g.motif(10, 15, ['nnnn', '.nnn', '..nn', '...n'], { n: '#5f6b76' }).rect(20, 14, 3, 1, '#7a3a42'); },
  espadon: (g) => { poisson(g, { l: 15, h: 3.6, cx: 10.5, dos: '#2c4a78', flanc: '#8aa4c4', nageoire: '#35588c', q: ['lune', 4, 6.4], dorsale: [[0.5, 0.74, 5, 'requin']], anale: [[0.26, 0.4, 2.2]], oeilEn: [0.86, 0.2], pectorale: false }); g.rect(17, 12, 7, 1, '#4d6f9e').rect(16, 11, 5, 1, '#2c4a78').point(11, 15, '#35588c').point(10, 16, '#35588c').point(9, 17, '#35588c'); },
  dragon: (g) => {
    // des voiles en forme de feuilles d'algue, chacune sur sa tige
    const feuille = (x0, y0, x1, y1) => { trait(g, x0, y0, x1, y1, '#5f8f34'); const s = Math.sign(y1 - y0) || 1; g.ellipse(x1 + 0.5, y1 + 0.5, 2.1, 1.5, '#5f8f34').ellipse(x1 + 0.8, y1 + 0.2, 1.4, 0.9, '#8fc04a').point(x1 + 1, y1, '#c2e07a').point(x1, y1 + s * 2, '#8fc04a'); };
    feuille(6, 13, 4, 9); feuille(10, 10, 8, 5); feuille(14, 7, 12, 2); feuille(7, 17, 8, 21); feuille(12, 14, 14, 18); feuille(16, 10, 19, 14);
    ruban(g, (t) => [1.5 + t * 16.5, 18 - t * 10.5 + Math.sin(t * 6.4) * 1.8, 0.8 + Math.sin(Math.min(1, t * 1.05) * Math.PI * 0.86) * 2], '#a8802a', '#dcb344', '#ffe79a', (h, i, x, y, k) => { if (i % 9 === 0 && i < 72) h.point(x, y - k * 0.4, '#b98f34').point(x, y, '#b98f34'); });
    g.ellipse(18.4, 7.4, 2.6, 2.3, '#a8802a').ellipse(18.6, 7.2, 1.9, 1.6, '#dcb344').rect(20, 7, 4, 1, '#dcb344').rect(20, 8, 4, 1, '#a8802a').point(23, 6, '#dcb344');
    trait(g, 18, 4, 17, 2, '#5f8f34').point(18, 1, '#8fc04a').point(16, 2, '#8fc04a').point(19, 3, '#8fc04a'); oeil(g, 18, 6);
  },
  coelacanthe: (g) => poisson(g, { l: 18, h: 5, dos: '#33507a', flanc: '#5d80ae', ventre: '#8fb0d2', nageoire: '#2f4a74', q: ['ronde', 5, 4.8], dorsale: [[0.56, 0.72, 3.4, 'epines'], [0.24, 0.36, 3.4]], anale: [[0.5, 0.62, 3.4], [0.2, 0.32, 3.2]], deco: (x, y, t, v) => (t < 0.76 && (x * 5 + y * 7) % 9 < 2 ? '#d5e2f0' : null) }),
  regalec: (g) => {
    ruban(g, (t) => [1.5 + t * 17, 14.5 + Math.sin(t * 7 + 0.9) * 4 * (1 - t * 0.55), 1.1 + t * 1.7], '#8ea3bd', '#c6d5e6', '#f2f7fc', (h, i, x, y, k) => { h.point(x, y - k - 0.6, '#e0503c').point(x, y - k + 0.2, '#f07a5e'); if (i % 12 === 5) h.point(x, y + 0.4, '#8ea3bd'); });
    g.ellipse(19.4, 13.4, 3.2, 3, '#8ea3bd').ellipse(19.6, 13.4, 2.5, 2.3, '#e3ecf6').point(22, 15, '#8ea3bd').point(21, 15, '#8ea3bd');
    // sa couronne de plumes rouges, d'un seul tenant
    [[17, 10, 14, 5], [18, 10, 17, 3], [19, 10, 20, 3], [20, 10, 22, 6]].forEach(([a, b, c, d], i) => trait(g, a, b, c, d, i % 2 ? '#f07a5e' : '#e0503c').rect(c - (i < 2 ? 1 : 0), d - 1, 2, 1, '#ffb09a'));
    trait(g, 18, 16, 16, 21, '#e0503c').rect(15, 21, 2, 1, '#ffb09a'); // une longue rame sous le ventre
    oeil(g, 20, 12, -1);
  },
  cerisier: (g) => {
    poisson(g, { forme: 'haut', l: 15, h: 5, cx: 15, dos: '#d9688f', flanc: '#f5a8c0', ventre: '#fff0f4', nageoire: '#e88aa8', q: ['voile', 1, 1], dorsale: [[0.28, 0.72, 2.2, 'longue']], anale: [[0.3, 0.5, 1.6]] });
    g.motif(0, 6, ['..ppp...', '.pPPPp..', '.pPPPp..', '..pPPPp.', 'pp.pPPyo', 'pPPpPyoo', 'pp.pPPyo', '..pPPPp.', '.pPPPp..', '.pPPPp..', '..ppp...'], { p: '#e88aa8', P: '#ffd6e2', y: '#ffd23a', o: '#e0a020' });
    g.motif(11, 11, ['.p.', 'pyp', '.p.'], { p: '#fff6f8', y: '#ffd23a' }); for (const [x, y] of [[6, 2], [17, 2], [12, 21], [21, 19]]) g.point(x, y, '#f5a8c0').point(x + 1, y, '#ffd6e2');
  },
  soleil: (g) => { for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; for (let r = 7; r <= (k % 2 ? 9 : 11); r++) g.point(12 + Math.cos(a) * r, 12 + Math.sin(a) * r, r > 8 ? '#ffb52e' : '#f08a1c'); } queue(g, 'droite', 5, 12, 4, 3.6, '#f08a1c', '#ffc24a'); g.ellipse(12.5, 12.3, 7, 6.6, '#f0951c').ellipse(12.8, 12, 6.2, 5.8, '#ffc52e').ellipse(13.4, 11, 4.4, 3.6, '#ffe26a'); g.point(17, 14, '#e06a3a').point(16, 14, '#e06a3a').ellipse(10, 13.5, 1.6, 1.2, '#f0951c'); oeil(g, 15, 10); },
  erable: (g) => { poisson(g, { forme: 'haut', l: 14, h: 4.4, cx: 15, dos: '#b8431c', flanc: '#ea7a2c', ventre: '#ffc870', nageoire: '#d9541e', q: ['voile', 1, 1], dorsale: [[0.25, 0.72, 3, 'epines']], anale: [[0.28, 0.5, 2]], deco: (x, y, t, v) => (t < 0.7 && Math.abs(v - 0.45) < 0.08 ? '#b8431c' : t < 0.68 && (x + y) % 5 === 0 && v < 0.75 ? '#c9571f' : null) }); g.motif(0, 5, ['....r....', '....rr...', '.r..rr.r.', '.rrrorrr.', '..rroor..', 'rrrooooo.', '.rroooooo', '..rroooo.', 'rrrooooo.', '..rrrrr..', '.rr..rr..', '.r....r..'], { r: '#d9402a', o: '#ef7a34' }); },
  flocon: (g) => { poisson(g, { forme: 'haut', l: 15, h: 4.8, dos: '#5f9ad0', flanc: '#b4dcf5', ventre: '#ffffff', nageoire: '#8cc2ea', q: ['fourche', 5, 5], dorsale: [[0.25, 0.75, 2.6, 'epines']], anale: [[0.28, 0.6, 2, 'epines']], pectorale: false, ouie: false }); g.motif(8, 9, ['..w..', 'w.w.w', '.www.', 'wwwww', '.www.', 'w.w.w', '..w..'], { w: '#ffffff' }); g.point(10, 12, '#5f9ad0'); for (const [x, y] of [[3, 4], [20, 5], [19, 19], [6, 20]]) g.point(x, y, '#e4f4ff'); },

  // ---------- L'étang ----------
  gardon: (g) => poisson(g, { forme: 'haut', l: 16, h: 4.2, dos: '#5a7a80', flanc: '#b8c8c4', nageoire: '#d9552f', dorsale: [[0.36, 0.6, 2.6]], deco: (x, y, t, v) => (v > 0.3 && v < 0.75 && t < 0.68 && (x + 2 * y) % 4 === 0 ? '#93aaa8' : null) }),
  carpe: (g) => { poisson(g, { forme: 'bossu', l: 17, h: 5, dos: '#7a5d38', flanc: '#c08f4a', ventre: '#f2d9a0', nageoire: '#9b6b2f', dorsale: [[0.22, 0.72, 2.2, 'longue']], deco: (x, y, t, v) => (v > 0.25 && v < 0.8 && t < 0.7 && (x + 2 * y) % 4 === 0 ? '#8f6834' : null), barbe: ['#7a5d38', 2] }); },
  ablette: (g) => poisson(g, { l: 16, h: 2.5, dos: '#5f9a7a', flanc: '#d5e6e4', nageoire: '#a8c4b8', q: ['fourche', 5, 4], dorsale: [[0.28, 0.44, 1.8]], oeilEn: [0.86, 0.2] }),
  tanche: (g) => { poisson(g, { l: 17, h: 4.7, dos: '#4a5a2a', flanc: '#8a9a45', ventre: '#d8c86a', nageoire: '#5c6b36', q: ['ronde', 4, 3.8], dorsale: [[0.4, 0.6, 2.6, 'longue']], deco: (x, y, t, v) => (v > 0.25 && v < 0.7 && (x + y) % 2 === 0 && t < 0.68 ? '#7d8d3e' : null), barbe: ['#4a5a2a', 1] }); },
  tetard: (g) => {
    const f = '#4a5730', m = '#76854a', c = '#a3ae70';
    for (let x = 1; x < 13; x++) { const y = 12.5 + Math.sin(x / 1.9) * 1.5 * (1 - x / 16), h = 2.7 * Math.sin(Math.min(1, x / 7) * Math.PI * 0.5) * (x > 9 ? 1 - (x - 9) * 0.12 : 1); for (let j = -3; j <= 3; j++) if (Math.abs(j) <= h) g.point(x, y + j, (x + j) % 4 === 0 ? '#b9c48c' : '#cdd6a4'); g.point(x, y, f); if (x > 5) g.point(x, y + 1, f); if (x > 8) g.point(x, y - 1, m); } // une fine queue dans son voile
    g.ellipse(16.4, 12.5, 6, 5.4, f).ellipse(16.7, 12.2, 5.2, 4.5, m).ellipse(17, 10.2, 3.6, 1.9, c).ellipse(16.4, 15.8, 3.4, 1, '#c8c890');
    oeil(g, 18, 11); g.point(18, 12, 'K').point(19, 12, 'K'); g.point(20, 14, '#33401f').point(19, 15, '#33401f').point(18, 15, '#33401f').point(21, 13, '#33401f').point(16, 14, '#e09a7a');
  },
  vairon: (g) => poisson(g, { l: 15, h: 3, dos: '#5f7a3a', flanc: '#c2b86a', ventre: '#f08a6a', nageoire: '#a08a4a', q: ['fourche', 4, 3.4], deco: (x, y, t, v) => (v > 0.3 && v < 0.55 && x % 3 !== 2 && t < 0.75 ? '#4f6432' : null) }),
  truite: (g) => poisson(g, { l: 18, h: 3.8, dos: '#6f7a3a', flanc: '#cfc27a', ventre: '#f8dcb8', nageoire: '#94823f', q: ['droite', 4, 4], dorsale: [[0.42, 0.6, 2.4], [0.14, 0.2, 1.2]], deco: (x, y, t, v) => { const k = (x * 5 + y * 3) % 11; return v < 0.72 && t < 0.92 && k === 0 ? '#d9412a' : v < 0.6 && k === 5 ? '#4a4a26' : v > 0.44 && v < 0.54 ? '#eea58e' : null; } }),
  perche: (g) => poisson(g, { forme: 'bossu', l: 16, h: 4.8, dos: '#5f7a30', flanc: '#b2be55', ventre: '#f4eec4', nageoire: '#e0502c', dorsale: [[0.46, 0.76, 3, 'epines'], [0.2, 0.4, 2.2]], deco: bandes('#43591f', 4, 2, 0.72) }),
  goujon: (g) => { poisson(g, { l: 16, h: 2.7, dos: '#8a6f42', flanc: '#cdb482', nageoire: '#b0945e', q: ['fourche', 4, 3.4], deco: (x, y, t, v) => (v > 0.34 && v < 0.62 && x % 4 < 2 && t < 0.8 ? '#6d6a5a' : null), barbe: ['#8a6f42', 1] }); },
  rotengle: (g) => poisson(g, { forme: 'haut', l: 16, h: 5, dos: '#7a6a2c', flanc: '#e0bc50', ventre: '#fff0b4', nageoire: '#d9381f', dorsale: [[0.3, 0.52, 2.8]], deco: (x, y, t, v) => (v > 0.26 && v < 0.78 && t < 0.68 && (x + 2 * y) % 4 === 0 ? '#b8923a' : null) }),
  breme: (g) => poisson(g, { forme: 'bossu', l: 16, h: 6.2, dos: '#5f5a44', flanc: '#b4a87c', ventre: '#ece4c4', nageoire: '#6d6850', dorsale: [[0.36, 0.52, 3.4]], anale: [[0.12, 0.5, 2.4, 'longue']], q: ['fourche', 5, 5.4], deco: (x, y, t, v) => (v > 0.25 && v < 0.75 && t < 0.68 && (x + 2 * y) % 5 === 0 ? '#968a62' : null) }),
  chevesne: (g) => poisson(g, { l: 18, h: 3.9, dos: '#4f5a48', flanc: '#b0b696', nageoire: '#a86a4a', deco: (x, y, t, v) => (v > 0.22 && v < 0.75 && t < 0.72 && (x + y * 2) % 3 === 0 ? '#838a6e' : null) }),
  poissonrouge: (g) => poisson(g, { forme: 'haut', l: 13, h: 4.6, cx: 15.5, dos: '#d9431c', flanc: '#f5782e', ventre: '#ffc07a', nageoire: '#f08a4a', q: ['voile', 7, 5.6], dorsale: [[0.22, 0.72, 2.6, 'voile']], anale: [[0.2, 0.42, 2.6]], deco: (x, y, t, v) => (v > 0.3 && v < 0.75 && t < 0.66 && (x + 2 * y) % 4 === 0 ? '#ffa050' : null) }),
  epinoche: (g) => poisson(g, { l: 15, h: 3, dos: '#3f7a78', flanc: '#9cc8b4', ventre: '#f0725a', nageoire: '#6aa098', q: ['droite', 4, 2.8], dorsale: [[0.44, 0.7, 2.6, 'epines'], [0.16, 0.34, 1.6]], deco: (x, y, t, v) => (v < 0.6 && x % 3 === 0 && t < 0.7 ? '#2f625f' : null) }),
  ecrevisse: (g) => homard(g, ['#7a3a22', '#b0603a', '#e09a6a'], 0.86),
  perchesoleil: (g) => poisson(g, { forme: 'rond', l: 15, h: 5.6, dos: '#3f7a6a', flanc: '#e0a03a', ventre: '#ffc84a', nageoire: '#4a8a78', q: ['fourche', 4, 4], dorsale: [[0.18, 0.72, 2.4, 'epines']], deco: (x, y, t, v) => (t > 0.62 && t < 0.72 && v > 0.36 && v < 0.52 ? '#d9301c' : t > 0.54 && t < 0.62 && v > 0.32 && v < 0.52 ? '#23404a' : v < 0.8 && (x * 3 + y * 5) % 7 === 0 ? '#4aa8c0' : null), ouie: false }),
  brochet: (g) => { poisson(g, { forme: 'brochet', l: 20, h: 3.2, cx: 13.5, dos: '#4a6a34', flanc: '#8fae5a', ventre: '#e8e5c0', nageoire: '#a8743a', q: ['fourche', 4, 4], dorsale: [[0.1, 0.28, 2.8]], anale: [[0.1, 0.26, 2.6]], oeilEn: [0.78, 0.35], deco: (x, y, t, v) => (t < 0.74 && v > 0.2 && v < 0.75 && (x * 3 + y * 4) % 7 < 2 ? '#dcd88a' : null) }); g.rect(20, 13, 3, 1, '#5f7a3c'); },
  sandre: (g) => poisson(g, { forme: 'brochet', l: 18, h: 3.6, dos: '#5a6444', flanc: '#a9ab78', ventre: '#ece8cc', nageoire: '#8a8a58', dorsale: [[0.46, 0.7, 3, 'epines'], [0.18, 0.4, 2, 'longue']], deco: bandes('#474f34', 4, 1, 0.6), oeilEn: [0.8, 0.3] }),
  lote: (g) => poisson(g, { forme: 'brochet', l: 19, h: 3.4, cx: 14, dos: '#5c5430', flanc: '#a8965a', ventre: '#e8dcae', nageoire: '#7f7444', q: ['ronde', 4, 2.8], dorsale: [[0.6, 0.72, 1.8], [0.06, 0.54, 1.6, 'longue']], anale: [[0.06, 0.48, 1.6, 'longue']],
    deco: (x, y, t, v) => (v < 0.62 && (x * 3 + y * 5) % 11 < 2 && t < 0.92 ? '#474020' : null), oeilEn: [0.84, 0.35], barbe: ['#474020', 1] }),
  koi: (g) => { poisson(g, { forme: 'haut', l: 17, h: 4.6, dos: '#e8e0d4', flanc: '#fffaf2', ventre: 'v', nageoire: '#f2b8a4', q: ['fourche', 6, 5.4], dorsale: [[0.28, 0.66, 2.2, 'longue']], anale: [[0.2, 0.36, 2]], deco: (x, y) => (((x - 9) / 2.8) ** 2 + ((y - 10) / 2.4) ** 2 < 1 || ((x - 15) / 2.4) ** 2 + ((y - 9.5) / 2) ** 2 < 1 || ((x - 12) / 1.6) ** 2 + ((y - 14.5) / 1.4) ** 2 < 1 ? (y < 9 ? '#c9301c' : '#e8492c') : x === 18 && y < 11 ? '#f5903a' : null), barbe: ['#e8a890', 2] }); },
  anguille: (g) => { ruban(g, (t) => [2 + t * 19, 12.5 + Math.sin(t * 8 + 3.4) * 5 * (1 - t * 0.35), 0.9 + Math.min(1, t * 1.6) * 1.4], '#4a5236', '#7f8a54', '#dcd49a'); for (let i = 5; i < 60; i += 5) { const t = i / 90; g.point(2 + t * 19, 12.5 + Math.sin(t * 8 + 3.4) * 5 * (1 - t * 0.35) - 2, '#5f6a42'); } oeil(g, 20, 8); },
  combattant: (g) => {
    // des rayons qui s'ouvrent en éventail depuis le corps, et un ourlet clair
    const voile = (x, y) => { const a = Math.atan2(y - 12, 15.5 - x), r = Math.hypot(x - 15.5, y - 12); return r > 13.4 ? '#d59af0' : Math.floor(a * 4.6 + 40.5) % 2 ? '#8a42c2' : '#a65ddc'; };
    for (let i = 0; i < 12; i++) { const h = 1.5 + 8.6 * Math.sqrt(i / 11) - (i > 9 ? (i - 9) * 1.3 : 0); for (let y = -Math.round(h); y <= Math.round(h + 1); y++) if (i < 9 || (y + 20) % 4 !== i % 2) g.point(11 - i, 12 + y, voile(11 - i, 12 + y)); }
    for (let x = 9; x < 18; x++) { const h = 6.5 - Math.abs(x - 11) * 0.7; for (let k = 0; k < h; k++) { g.point(x - Math.floor(k / 3), 9 - k, voile(x, 9 - k)); g.point(x - Math.floor(k / 2), 14 + k, voile(x, 14 + k)); } }
    poisson(g, { l: 14, h: 3.4, cx: 16, dos: '#2f3fa8', flanc: '#5f7ae8', ventre: '#a9b8ff', nageoire: '#7430ac', q: ['droite', 1, 1], dorsale: null, anale: null, pectorale: false, deco: (x, y, t, v) => (v > 0.3 && v < 0.8 && (x + y) % 3 === 0 && t < 0.66 ? '#8fa4ff' : null) }); g.point(17, 16, '#d59af0').point(16, 17, '#9a4fd0').point(16, 18, '#9a4fd0');
  },
  discus: (g) => poisson(g, { forme: 'rond', l: 17, h: 7.6, cx: 13, dos: '#c2622a', flanc: '#ef9a4a', ventre: '#ffc87a', nageoire: '#3f8ab0', q: ['droite', 3, 3.4], dorsale: [[0.12, 0.8, 1.8, 'longue']], anale: [[0.12, 0.74, 1.8, 'longue']], pectorale: false, ouie: false, oeilEn: [0.82, 0.2], deco: (x, y, t, v) => (Math.round(y + Math.sin(x / 2.2) * 1.3) % 4 === 0 && t < 0.92 ? '#58c0d8' : null) }),
  ombre: (g) => poisson(g, { l: 18, h: 3.6, cy: 14, dos: '#5a6a8a', flanc: '#aab8cc', nageoire: '#7a5a94', q: ['fourche', 5, 4.6], dorsale: [[0.3, 0.68, 6, 'voile'], [0.12, 0.18, 1.2]], deco: (x, y, t, v) => (v > 0.25 && v < 0.7 && (x * 3 + y * 5) % 9 === 0 ? '#3f4c68' : null) }),
  axolotl: (g) => {
    const f = '#dd7f98', m = '#f8b4c0', c = '#ffdbe0', b = '#d94a72';
    queue(g, 'ronde', 8, 14, 7, 3, f, '#ffc0cc');
    for (const [x0, y0, x1, y1] of [[14, 9, 11, 2], [13, 10, 7, 4], [12, 12, 5, 8], [19, 8, 20, 2], [20, 9, 23, 4]]) { trait(g, x0, y0, x1, y1, b); const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 1; i <= n; i++) { const x = Math.round(x0 + ((x1 - x0) * i) / n), y = Math.round(y0 + ((y1 - y0) * i) / n); g.point(x, y - 1, i % 2 ? '#f58aa8' : b); } } // les branchies en plumet
    for (const x of [7, 13, 18]) g.rect(x, 17, 2, 2, f).point(x + 2, 19, m).point(x, 19, m); // les petites pattes
    g.ellipse(10.5, 14.4, 6.4, 3.3, f).ellipse(10.8, 14.1, 5.7, 2.4, m).ellipse(11, 15.6, 4.6, 1, c);
    g.ellipse(17, 12, 5.4, 4.6, f).ellipse(17.2, 11.7, 4.7, 3.8, m).ellipse(17.4, 13.6, 3.9, 1.9, c);
    oeil(g, 15, 11); oeil(g, 20, 11, -1); g.rect(16, 14, 3, 1, '#c94a6a').point(15, 13, '#c94a6a').point(19, 13, '#c94a6a').point(14, 13, '#f58aa8').point(20, 13, '#f58aa8');
  },
  silure: (g) => {
    const c = '#2f3834';
    poisson(g, { forme: 'tete', l: 18, h: 5.2, cx: 13, dos: '#3f4a48', flanc: '#75806f', ventre: '#ddd8bc', nageoire: '#56615a', q: ['ronde', 4, 3], dorsale: [[0.5, 0.6, 2.2]], anale: [[0.04, 0.5, 1.8, 'longue']], ouie: false,
      deco: (x, y, t, v) => (v > 0.2 && v < 0.6 && (x * 5 + y * 3) % 13 < 2 && t < 0.7 ? '#4a5650' : null), oeilEn: [0.8, 0.45] });
    trait(g, 17, 14, 21, 13, c); // la large bouche, et ses moustaches
    trait(g, 20, 11, 21, 8, c); trait(g, 21, 8, 22, 6, c).point(23, 5, c);
    g.rect(19, 15, 1, 3, c).point(20, 18, c).point(20, 19, c).rect(16, 16, 1, 3, c).point(17, 19, c);
  },
  esturgeon: (g) => {
    poisson(g, { l: 17, h: 3.6, cx: 12, dos: '#5c6470', flanc: '#98a2ac', ventre: '#f0ede2', nageoire: '#6b7480', q: ['lune', 4, 6], dorsale: [[0.12, 0.28, 2.6]], anale: [[0.12, 0.24, 2]], oeilEn: [0.82, 0.3], barbe: ['#5c6470', 2],
      deco: (x, y, t, v) => (t < 0.8 && v > 0.4 && v < 0.54 && x % 3 === 1 ? '#f2f0e4' : v < 0.42 && t < 0.8 ? (x % 3 === 0 ? '#4a525e' : '#77818c') : null) });
    for (const x of [8, 11, 14]) g.point(x, 8 + (x === 8 ? 1 : 0), '#e4e2d6').point(x + 1, 8 + (x === 8 ? 1 : 0), '#b9bdb8'); // les plaques du dos
    g.rect(19, 12, 4, 1, '#5c6470').rect(19, 13, 4, 1, '#98a2ac').point(23, 12, '#5c6470'); // le museau pointu, un peu relevé
  },
  arowana: (g) => { poisson(g, { forme: 'brochet', l: 19, h: 4.2, cx: 13, cy: 12, dos: '#a02a24', flanc: '#e0683a', ventre: '#ffc27a', nageoire: '#c23a28', q: ['ronde', 4, 3.6], dorsale: [[0.04, 0.4, 2.2, 'longue']], anale: [[0.04, 0.5, 2.2, 'longue']], oeilEn: [0.84, 0.35], deco: (x, y, t, v) => (t < 0.76 && v > 0.12 && v < 0.88 ? ((x + (Math.round(y) % 2 ? 2 : 0)) % 4 === 0 ? '#ffd06a' : (x + (Math.round(y) % 2 ? 2 : 0)) % 4 === 1 ? '#c94c2c' : null) : null) }); g.point(22, 13, '#e0683a').point(23, 14, '#e0683a').point(22, 12, '#e0683a').point(23, 11, '#e0683a'); },
  nenuphar: (g) => { poisson(g, { forme: 'haut', l: 16, h: 5, cy: 14, dos: '#2f7a4a', flanc: '#6cba6a', ventre: '#d8f0b4', nageoire: '#3f8f56', q: ['ronde', 5, 3.8], dorsale: null, deco: (x, y, t, v) => (t < 0.7 && v < 0.75 && (x - 12) % 4 === 0 && (y + x) % 2 ? '#4f9f58' : null) }); g.motif(7, 3, ['....p....', '.p.ppp.p.', '.pppfppp.', 'ppfpfpfpp', '.pfffffp.', '..pyyyp..'], { p: '#ee8ab0', f: '#ffd0e0', y: '#ffd23a' }); },
  luciole: (g) => { g.ellipse(7, 12, 6.8, 6.4, '#ffe066', 70).ellipse(7, 12, 5, 4.6, '#ffe066', 90); poisson(g, { l: 16, h: 4, cx: 13.5, dos: '#3f4a78', flanc: '#6a78ac', ventre: '#b4bce0', nageoire: '#4f5c8f', q: ['ronde', 4, 3], dorsale: [[0.4, 0.66, 2.4, 'voile']], deco: (x, y, t, v) => (t < 0.38 && v > 0.2 ? (t < 0.2 ? '#fff6b0' : '#ffe04a') : null) }); g.point(19, 7, '#4f5c8f').point(20, 6, '#4f5c8f').point(21, 5, '#ffe04a'); },
  citrouille: (g) => { queue(g, 'droite', 4, 13, 3, 3.6, '#3f7a34', '#6aa84a'); g.ellipse(12.5, 13, 9, 7, '#c4551a').ellipse(12.8, 12.7, 8.2, 6.2, '#e8802a').ellipse(12.5, 12.7, 2.4, 6.2, '#f5a04a').ellipse(18, 12.7, 1.4, 4.4, '#f5a04a').ellipse(6.8, 12.7, 1.3, 4.2, '#f5a04a'); g.motif(9, 2, ['..dd.', '...d.', '.HdHH', 'HHdH.', '.HHH.'], { d: '#4f7a30', H: '#7fb04a' }); g.rect(13, 16, 6, 1, '#8a3510').point(12, 15, '#8a3510').point(19, 15, '#8a3510').point(15, 16, '#ffe08a').point(17, 16, '#ffe08a').ellipse(9.5, 14, 1.4, 1, '#c4551a'); oeil(g, 14, 11); oeil(g, 18, 11); },
  sapin: (g) => { poisson(g, { forme: 'haut', l: 16, h: 5.4, dos: '#1f6a3a', flanc: '#3f9a4e', ventre: '#8fd07a', nageoire: '#c9302a', q: ['fourche', 5, 5], dorsale: [[0.2, 0.42, 2.4]], pectorale: false, ouie: false, deco: (x, y, t) => { const k = Math.round(10 + Math.sin(x / 1.9) * 1.2); return t < 0.74 && (y === k || y === k + 5) ? (x % 3 === 0 ? '#ff5a3c' : x % 3 === 1 ? '#ffd23a' : '#7ac0ff') : null; } }); g.motif(13, 3, ['..y..', 'yyyyy', '.yyy.', '.y.y.'], { y: '#ffd23a' }); },
};

// ---------- Les coloris : du plus sombre au plus clair ----------
const GAMMES = {
  corail: ['#8c2a1c', '#b83a26', '#dc5536', '#f07a50', '#f9a880', '#ffe0cc'],
  lagon: ['#1d5a66', '#237a85', '#2f9da3', '#55bfbb', '#95ddd2', '#e0f7ee'],
  citron: ['#6d7a16', '#8f9c1e', '#b5bf2c', '#d3d84a', '#e9ec86', '#fafad8'],
  lilas: ['#54387f', '#6f4ca2', '#8d68c0', '#ab8ad6', '#cfb5ec', '#f1e6fb'],
  jade: ['#1f5a35', '#2c7a45', '#3f9d58', '#6cbd78', '#a5dba5', '#e4f7df'],
  rose: ['#8a2f5a', '#b04677', '#d0668f', '#e68fae', '#f3bdcf', '#fde9ef'],
  nuit: ['#343d7a', '#3a458c', '#4a58a8', '#6070c4', '#8b9ae0', '#c9d2fa'],
  nacre: ['#a889b4', '#c9a4c8', '#e2c0d8', '#f2dbe8', '#fbf0f5', '#ffffff'],
  nacre2: ['#86a2c4', '#a2c2dc', '#bedcec', '#daeef5', '#eefafb', '#ffffff'],
  dore: ['#9a5f10', '#c07f16', '#e3a31e', '#f7c433', '#ffe063', '#fff8cc'],
};
function recolorer(planche, source, cible, robe) {
  const g = planche.case(...source), h = planche.case(...cible), garder = new Set(yeux), pixels = [];
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const p = g.lire(x, y); if (p[3]) pixels.push([x, y, p]); }
  const vals = pixels.filter(([x, y]) => !garder.has(`${x},${y}`)).map(([, , p]) => lum(p)).sort((a, b) => a - b), bas = vals[Math.floor(vals.length * 0.03)], haut = vals[Math.floor(vals.length * 0.97)];
  for (const [x, y, p] of pixels) {
    if (garder.has(`${x},${y}`)) { h.point(x, y, p.slice(0, 3), p[3]); continue; }
    const gamme = GAMMES[robe === 'nacre' && Math.floor((x + y) / 3) % 2 ? 'nacre2' : robe], n = Math.min(5, Math.max(0, Math.round(((lum(p) - bas) / Math.max(1, haut - bas)) * 5)));
    const etoile = robe === 'nuit' && (x * 13 + y * 29) % 23 === 0 && p[3] > 200;
    h.point(x, y, etoile ? '#fff2a8' : gamme[n], p[3]);
  }
}
export function dessinerPoissons() {
  const planche = new Planche(PLANCHE.cols, PLANCHE.rangs, PLANCHE.cote, PLANCHE.cote);
  for (const id of ORDRE) {
    yeux = [];
    DESSINS[id](planche.case(...casePoisson(id)));
    [...POISSONS[id].teintes, 'nuit', 'nacre', 'dore'].forEach((robe, i) => recolorer(planche, casePoisson(id), casePoisson(id, i + 1), robe));
  }
  planche.ecrire('poissons.png');
}
