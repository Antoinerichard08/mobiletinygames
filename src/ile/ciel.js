// Le ciel de l'île : pluie et ronds dans l'eau, gros flocons, arc-en-ciel, brume du matin, étoiles filantes.
// Le temps lui-même est calculé dans meteo.js ; ici, on ne fait que le peindre, tout doucement. Appelé par monde.js.
import { rectIle } from './plan.js';
import { hash } from './peintre.js';

const BANDES = ['#ef6a5a', '#f5a04a', '#ffd84a', '#8ed05a', '#6fb6ff', '#5b7be0', '#a98ae8'];
const toile = (l, h) => { const c = document.createElement('canvas'); c.width = l; c.height = h; return c; };

/** @param o { ctx, toile, X, Y, Z, dpr(), etincelle, cible(objet, x0, y0, x1, y1) } : les outils de monde.js */
export function creerCiel(o) {
  const { ctx } = o;
  let voile = null, arc = null;

  /** Un voile de brume tout doux, peint une fois. */
  function brume() {
    if (voile) return voile;
    voile = toile(128, 64);
    const g = voile.getContext('2d'), d = g.createRadialGradient(64, 32, 0, 64, 32, 64);
    d.addColorStop(0, 'rgba(255, 255, 255, .85)');
    d.addColorStop(0.5, 'rgba(250, 252, 255, .45)');
    d.addColorStop(1, 'rgba(245, 250, 255, 0)');
    g.setTransform(1, 0, 0, 0.5, 0, 16);
    g.fillStyle = d;
    g.fillRect(0, -32, 128, 128);
    return voile;
  }
  /** L'arc-en-ciel en pixels : un demi-cercle de sept bandes, qui s'efface vers ses pieds. */
  function imageArc() {
    if (arc) return arc;
    const L = 120, H = 60;
    arc = toile(L, H);
    const g = arc.getContext('2d');
    for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) {
      const d = 59 - Math.hypot(x + 0.5 - L / 2, H - y - 0.5), b = Math.floor(d / 2);
      if (d < 0 || b >= BANDES.length) continue;
      g.globalAlpha = Math.min(1, 0.25 + (H - y) / 22) * (b === 0 || b === 6 ? 0.7 : 0.95);
      g.fillStyle = BANDES[b];
      g.fillRect(x, y, 1, 1);
    }
    return arc;
  }

  /** Sur la mer, avant les îles : les ronds de la pluie, les étoiles qui se reflètent. */
  function fond(s) {
    const ciel = s.ciel, W = o.toile.width, H = o.toile.height, dpr = o.dpr(), z = o.Z();
    if (ciel.id === 'pluie' && !s.reduit) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1, dpr);
      for (let i = 0; i < 34; i++) {
        const p = s.temps * 0.9 + hash(i, 41), k = Math.floor(p), q = p - k;
        const x = hash(k, i) * W, y = hash(i, k + 7) * H;
        ctx.globalAlpha = 0.45 * (1 - q) * ciel.force;
        ctx.beginPath();
        ctx.ellipse(x, y, z * 0.2 * q + dpr, z * 0.09 * q + dpr * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    if (ciel.id === 'etoiles') {
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 40; i++) {
        ctx.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin((s.reduit ? 0 : s.temps * 0.8) + i * 1.9));
        const t = Math.max(1, Math.round(dpr * (hash(i, 3) < 0.25 ? 2.4 : 1.4)));
        ctx.fillRect(Math.round(hash(i, 61) * W), Math.round(hash(i, 67) * H), t, t);
      }
      ctx.globalAlpha = 1;
    }
  }

  /** Sur le monde, mais sous les bulles et les minuteurs : la lumière de la pluie, la brume, et l'arc-en-ciel, transparent, au-dessus de l'île. */
  function voiles(s) {
    const ciel = s.ciel, W = o.toile.width, H = o.toile.height, z = o.Z();
    if (ciel.id === 'pluie' || ciel.id === 'neige') {
      ctx.fillStyle = ciel.id === 'pluie' ? `rgba(48, 66, 104, ${0.2 * ciel.force})` : `rgba(226, 236, 250, ${0.14 * ciel.force})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (ciel.id === 'arcenciel') {
      const n = Math.min(s.E.active, s.ouvertes - 1), r = rectIle(s.E.iles[n], n), l = r.x1 - r.x0 + 5, cx = (r.x0 + r.x1) / 2, bas = Math.max(r.y0 + 1.6, r.y1 - 0.8), h = l / 2 * 0.86;
      const x0 = o.X(cx - l / 2), y0 = o.Y(bas - h), x1 = o.X(cx + l / 2), y1 = o.Y(bas);
      ctx.globalAlpha = 0.62 * ciel.force;
      ctx.drawImage(imageArc(), x0, y0, x1 - x0, y1 - y0);
      ctx.globalAlpha = 1;
      if (!s.arcVu) for (const x of [x0 + z * 0.35, x1 - z * 0.35]) o.cible({ genre: 'arc', x: cx + (x > (x0 + x1) / 2 ? 1 : -1) * (l / 2 - 0.35), y: bas - 0.5 }, x - z * 0.9, y0 + (y1 - y0) * 0.3, x + z * 0.9, y1);
      return;
    }
    if (ciel.id !== 'brume') return;
    const t = s.reduit ? 0 : s.temps;
    ctx.fillStyle = `rgba(236, 243, 250, ${0.2 * ciel.force})`;
    ctx.fillRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = true;
    for (let i = 0; i < 9; i++) {
      const l = W * (0.6 + 0.4 * hash(i, 5)), h = H * (0.34 + 0.2 * hash(i, 8));
      const x = ((hash(i, 13) + t * 0.006 * (1 + hash(i, 2))) % 1) * (W + l) - l, y = hash(i, 19) * H * 1.05 - h / 2 + Math.sin(t * 0.15 + i) * H * 0.02;
      ctx.globalAlpha = 0.6 * ciel.force;
      ctx.drawImage(brume(), x, y, l, h);
    }
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = false;
  }

  /** Tout devant : les gouttes, les flocons, les étoiles filantes. */
  function devant(s) {
    const ciel = s.ciel, W = o.toile.width, H = o.toile.height, dpr = o.dpr();
    if (ciel.id === 'pluie') {
      const n = Math.round(90 * ciel.force), l = 13 * dpr, t = s.reduit ? 0.3 : s.temps;
      ctx.strokeStyle = '#dcebff';
      ctx.lineWidth = Math.max(1, 1.7 * dpr);
      ctx.globalAlpha = s.reduit ? 0.35 : 0.7;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const v = 0.75 + 0.5 * hash(i, 29), y = ((hash(i, 23) + t * v) % 1) * (H + l) - l, x = ((hash(i, 11) + 1 - t * v * 0.12 * (H / W)) % 1 + 1) % 1 * W;
        ctx.moveTo(x, y);
        ctx.lineTo(x - l * 0.2, y + l);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (ciel.id === 'neige' && !s.reduit) {
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 90 * ciel.force; i++) {
        const a = hash(i, 11), b = hash(i, 23), v = 0.07 * (0.6 + b * 0.8), t = Math.max(2, Math.round(dpr * (1.8 + a * 2.6)));
        ctx.globalAlpha = 0.6 + 0.35 * a;
        ctx.fillRect(Math.round((((a + Math.sin(s.temps * 0.4 + i) * 0.02 + s.temps * 0.012) % 1) + 1) % 1 * W), Math.round(((b + s.temps * v) % 1) * H), t, t);
      }
      ctx.globalAlpha = 1;
    } else if (ciel.id === 'etoiles') etoilesFilantes(s, W, H, dpr);
  }

  /** Une étoile filante toutes les cinq secondes. Sa traînée scintille un moment : on a le temps de la toucher. */
  function etoilesFilantes(s, W, H, dpr) {
    const RYTHME = 5, FILE = 1.1, VIE = 3.6, k = s.reduit ? 1 : Math.floor(s.temps / RYTHME), age = s.reduit ? 1.6 : s.temps - k * RYTHME;
    if (age > VIE) return;
    const x0 = (0.32 + 0.36 * hash(k, 5)) * W, y0 = (0.26 + 0.18 * hash(k, 9)) * H, sens = hash(k, 3) < 0.5 ? -1 : 1, l = Math.min(W, H) * 0.42, dx = l * sens, dy = l * 0.42;
    const p = Math.min(1, age / FILE), fin = age > FILE ? 1 - (age - FILE) / (VIE - FILE) : 1, t = Math.max(1, Math.round(dpr * 2.8));
    for (let i = 0; i < 26; i++) {
      const q = p - i * 0.032;
      if (q < 0) break;
      const scintille = age > FILE ? 0.5 + 0.5 * Math.sin(s.temps * 7 + i * 2.1) : 1;
      ctx.globalAlpha = (1 - i / 26) * fin * scintille;
      ctx.fillStyle = i < 3 ? '#ffffff' : i % 3 ? '#fff3b0' : '#ffd84a';
      ctx.fillRect(Math.round(x0 + dx * q), Math.round(y0 + dy * q), i < 2 ? t * 2 : t, i < 2 ? t * 2 : t);
    }
    ctx.globalAlpha = fin;
    o.etincelle(x0 + dx * p, y0 + dy * p, 12 * dpr, s.temps * 4);
    ctx.globalAlpha = 1;
    if (!s.voeuFait) o.cible({ genre: 'voeu' }, Math.min(x0, x0 + dx) - 20 * dpr, y0 - 26 * dpr, Math.max(x0, x0 + dx) + 20 * dpr, y0 + dy + 26 * dpr);
  }

  return { fond, voiles, devant };
}
