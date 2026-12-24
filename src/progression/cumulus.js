// Le modelé des nuages en pixels d'art : de gros lobes, des bourgeons sur le dessus, la lumière d'en haut à gauche.
// Partagé par les bancs de la route (brume.js) et par les nuages posés sur les îles pas encore découvertes (île/monde.js).
// Sans dépendance au navigateur (testé avec Node).
import { hash, mod, trame } from './matiere.js';

/** Sept tons, du plus clair au plus sombre, entre les quatre couleurs d'une teinte. */
export function tons(teinte) {
  const rvb = teinte.map((c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16)));
  return [0, 1, 2, 3, 4, 5, 6].map((k) => { const u = k / 2, a = Math.min(2, Math.floor(u)), f = u - a; return rvb[a].map((v, j) => Math.round(v + (rvb[a + 1][j] - v) * f)); });
}

/** Une surface de L × h (qui se raccorde à elle-même en largeur). ton : de 0, clair, à 6, sombre ; -1, le ciel. On la remplit rang par rang, le plus loin d'abord. */
export function relief(L, h) {
  const ton = new Int8Array(L * h).fill(-1), z = new Float32Array(L * h), flou = new Float32Array(L * h), haut = new Float32Array(L * h);
  let y0 = h, y1 = 0; // les lignes touchées par le rang en cours
  const nouveauRang = () => { z.fill(0); y0 = h; y1 = 0; };
  const lobe = (cx, cy, rayon, sommet, corps) => { // une demi-sphère, un peu plus large que haute
    const l = rayon * 1.12;
    y0 = Math.max(0, Math.min(y0, Math.ceil(cy - rayon))); y1 = Math.min(h - 1, Math.max(y1, Math.floor(cy + rayon)));
    for (let y = Math.max(0, Math.ceil(cy - rayon)); y <= Math.min(h - 1, cy + rayon); y++) for (let x = Math.ceil(cx - l); x <= cx + l; x++) {
      const d = 1 - ((x - cx) / l) ** 2 - ((y - cy) / rayon) ** 2;
      if (d <= 0) continue;
      const i = y * L + mod(x, L), v = Math.sqrt(d) * rayon;
      if (v > z[i]) { z[i] = v; haut[i] = (y - sommet) / corps; } // haut : 0 au sommet du nuage, 1 à sa base
    }
  };
  /** Un cumulus : `m` gros lobes de gauche à droite, et leurs bourgeons. r(i, k) : le hasard de ce nuage. */
  const cumulus = ({ cx, base, large, corps, m, penche, r }) => {
    const sommet = base - corps * 1.15;
    for (let j = 0; j < m; j++) {
      const t = ((j + 0.5) / m) * 2 - 1, bosse = 1 - (t - penche) ** 2 * 0.72, a = r(j, 11), rayon = Math.max(5, corps * 0.52 * bosse * (0.72 + a * 0.55));
      const x = cx + t * large * 0.5, y = base - rayon * 0.75 - corps * 0.3 * Math.max(0, bosse) * r(j, 12);
      lobe(x, y, rayon, sommet, corps * 1.2);
      for (let k = 0; k < 5; k++) { // les bourgeons
        const angle = Math.PI * (0.02 + 0.96 * r(k + j * 5, 13)), petit = rayon * (0.26 + 0.34 * r(k + j * 5, 14));
        lobe(x + Math.cos(angle) * rayon * 0.95, y - Math.sin(angle) * rayon * 0.8, Math.max(2.6, petit), sommet, corps * 1.2);
      }
    }
  };
  /** Le rang est complet : son ombre sur celui de derrière, puis sa lumière, qui suit une surface adoucie (les creux entre deux lobes restent, sans trait). */
  const eclairer = () => {
    for (let y = y0; y <= y1; y++) for (let x = 0; x < L; x++) {
      if (!z[y * L + x]) continue;
      const a = Math.max(0, y - 1) * L, b = y * L, c = Math.min(h - 1, y + 1) * L, g = (x + L - 1) % L, d = (x + 1) % L;
      flou[b + x] = (z[a + g] + z[a + x] + z[a + d] + z[b + g] + z[b + x] + z[b + d] + z[c + g] + z[c + x] + z[c + d]) / 9;
    }
    for (let y = Math.max(0, y0 - 7); y <= y1; y++) for (let x = 0; x < L; x++) {
      const i = y * L + x;
      if (z[i] || ton[i] < 0) continue;
      let pres = 0;
      for (let d = 1; d <= 7 && !pres; d++) if (y + d < h && z[(y + d) * L + ((x + (d >> 1)) % L)]) pres = d;
      if (pres && (8 - pres) / 8 > trame(x, y) * 0.9) ton[i] = Math.min(6, ton[i] + 1);
    }
    for (let y = y0; y <= y1; y++) for (let x = 0; x < L; x++) {
      const i = y * L + x;
      if (!z[i]) continue;
      const v = (xx, yy) => { const k = Math.max(0, Math.min(h - 1, yy)) * L + ((xx + L) % L); return z[k] ? flou[k] : 0; };
      const pente = (v(x, y + 2) - v(x, y - 2)) * 0.8 + (v(x + 2, y) - v(x - 2, y)) * 0.42;
      const lumiere = 0.77 + Math.max(-0.5, Math.min(0.42, pente * 0.1)) - Math.max(0, haut[i]) * 0.36 + (trame(x, y) - 0.5) * 0.045;
      ton[i] = Math.max(0, Math.min(6, Math.floor((1 - lumiere) * 7.4)));
    }
  };
  /** Les pixels (rouge, vert, bleu, opacité). */
  const pixels = (teinte) => {
    const px = new Uint8ClampedArray(L * h * 4), couleurs = tons(teinte);
    for (let i = 0; i < L * h; i++) if (ton[i] >= 0) { const [a, b, c] = couleurs[ton[i]]; px.set([a, b, c, 255], i * 4); }
    return px;
  };
  return { ton, nouveauRang, cumulus, eclairer, pixels };
}

/** Un nuage tout seul, sur fond transparent : { l, h, px }. Deux rangs : un gros derrière, de plus petits devant, pour qu'il soit bien rond. */
export function peindreCumulus(l, h, graine, teinte) {
  const f = relief(l, h), r = (i, k) => hash(i, k, graine), milieu = l / 2;
  f.nouveauRang();
  f.cumulus({ cx: milieu + (r(1, 1) - 0.5) * l * 0.1, base: h * 0.8, large: l * 0.56, corps: h * 0.5, m: 5, penche: (r(2, 1) - 0.5) * 0.7, r: (i, k) => r(i, k + 20) });
  f.eclairer();
  f.nouveauRang();
  for (let c = 0; c < 3; c++) f.cumulus({ cx: milieu + (c - 1) * l * (0.18 + r(c, 3) * 0.04), base: h * (0.93 + r(c, 4) * 0.04), large: l * 0.27, corps: h * (0.32 + r(c, 5) * 0.1), m: 3, penche: (r(c, 6) - 0.5) * 0.8, r: (i, k) => r(i, k + 40 + c * 20) });
  f.eclairer();
  return { l, h, px: f.pixels(teinte) };
}
