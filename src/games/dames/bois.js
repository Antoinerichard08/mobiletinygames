// Le plateau en bois, dessiné par le code (aucune image) : veines, cases claires en érable et foncées en noyer.
// Toujours le même dessin pour une taille donnée ; gardé en mémoire tant que l'appli est ouverte.
import { aleaGraine } from '../../core/outils.js';

const COTE = 960; // pixels du dessin
const pretes = new Map();

const ERABLE = { fond: [236, 209, 164], veine: '120, 72, 28', force: 0.13 };
const NOYER = { fond: [122, 74, 44], veine: '40, 18, 6', force: 0.26 };

function planche(c, x, y, t, bois, alea) {
  const nuance = (alea() - 0.5) * 16;
  const [r, v, b] = bois.fond.map((n) => Math.round(n + nuance));
  c.save();
  c.beginPath();
  c.rect(x, y, t, t);
  c.clip();
  c.fillStyle = `rgb(${r},${v},${b})`;
  c.fillRect(x, y, t, t);
  // les veines : des lignes presque parallèles, qui contournent un nœud imaginaire hors de la case
  const cx = x + t * (alea() * 3 - 1), bosse = t * (0.15 + alea() * 0.4), phase = alea() * 6;
  for (let k = -3; k < 26; k++) {
    const y0 = y + (k + alea() * 0.7) * (t / 22);
    c.strokeStyle = `rgba(${bois.veine}, ${(bois.force * (0.35 + alea())).toFixed(3)})`;
    c.lineWidth = 0.6 + alea() * 2.2;
    c.beginPath();
    for (let s = 0; s <= 8; s++) {
      const px = x + (s / 8) * t;
      const py = y0 + Math.exp(-(((px - cx) / t) ** 2)) * bosse * Math.sin(k * 0.35 + phase) * 0.5 + Math.sin(px * 0.012 + phase) * 3;
      if (s) c.lineTo(px, py);
      else c.moveTo(px, py);
    }
    c.stroke();
  }
  // pores
  c.fillStyle = `rgba(${bois.veine}, ${bois.force * 0.9})`;
  for (let k = 0; k < 14; k++) c.fillRect(x + alea() * t, y + alea() * t, 3 + alea() * 8, 1);
  // reflet et arête, pour que chaque case semble taillée
  const g = c.createLinearGradient(x, y, x + t, y + t);
  g.addColorStop(0, 'rgba(255,255,255,.14)');
  g.addColorStop(0.5, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(0,0,0,.12)');
  c.fillStyle = g;
  c.fillRect(x, y, t, t);
  c.strokeStyle = 'rgba(40,18,6,.35)';
  c.lineWidth = 1.5;
  c.strokeRect(x, y, t, t);
  c.restore();
}

/** Renvoie le <canvas> du damier N × N. */
export function damier(N) {
  if (!pretes.has(N)) {
    const toile = document.createElement('canvas');
    toile.width = toile.height = COTE;
    const c = toile.getContext('2d'), alea = aleaGraine(1871 + N), t = COTE / N;
    for (let r = 0; r < N; r++) for (let k = 0; k < N; k++) planche(c, k * t, r * t, t, (r + k) % 2 ? NOYER : ERABLE, alea);
    toile.className = 'dm-bois';
    toile.setAttribute('aria-hidden', 'true');
    pretes.set(N, toile);
  }
  return pretes.get(N);
}
