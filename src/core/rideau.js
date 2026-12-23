// Le rideau : un petit écran de passage (un peu moins d'une seconde) quand on change de jeu.
// Chacun a sa matière : les cases du sudoku, les cartes, le damier, les flèches du backgammon, les bonbons, les pièces
// du puzzle, la mer pour l'île, les nuages pour la route. Il se ferme, l'écran change dessous, il s'ouvre.
import { animer, mouvementReduit, COURBE_REBOND } from './mouvement.js';

const borne = (v) => Math.max(0, Math.min(1, v));
const doux = (t) => t * t * (3 - 2 * t);
const alea = (i, g = 1) => { const v = Math.sin(i * 127.1 + g * 311.7) * 43758.5453; return v - Math.floor(v); };
/** L'avancement d'un élément qui part à `retard` (0 à 1) quand l'ensemble en est à p. */
const part = (p, retard, etale = 0.55) => doux(borne((p - retard * etale) / (1 - etale)));

/** Parcourt une grille qui couvre l'écran ; f(x, y, côté, i, j, retard) avec le retard en diagonale. */
function grille(L, H, colonnes, f) {
  const c = Math.max(L, H) / colonnes, nx = Math.ceil(L / c), ny = Math.ceil(H / c), ox = (L - nx * c) / 2, oy = (H - ny * c) / 2;
  for (let j = ny - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) f(ox + i * c, oy + j * c, c, i, j, (i / Math.max(1, nx - 1) + j / Math.max(1, ny - 1)) / 2);
}
const texte = (g, t, x, y, taille, couleur) => { g.fillStyle = couleur; g.font = `700 ${taille}px "Atkinson Hyperlegible", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); };
const arrondi = (g, x, y, l, h, r) => { g.beginPath(); if (g.roundRect) g.roundRect(x, y, l, h, r); else g.rect(x, y, l, h); };

/** Chaque matière dessine l'écran couvert à p (0 : rien, 1 : tout) ; `sortie` : on est en train de rouvrir. */
const MATIERES = {
  sudoku(g, L, H, p) {
    const T = ['#D6E8DE', '#FFFFFF', '#B9DFC9', '#EBF4EE'];
    grille(L, H, 9, (x, y, c, i, j, r) => {
      const q = part(p, r), k = c * q + (q === 1 ? 1 : 0);
      if (q <= 0) return;
      g.fillStyle = T[(i * 3 + j * 5 + ((i / 3) | 0)) % 4];
      g.fillRect(x + (c - k) / 2, y + (c - k) / 2, k, k);
      if (alea(i + j * 13) > 0.35) texte(g, 1 + Math.floor(alea(i * 7 + j, 2) * 9), x + c / 2, y + c / 2, c * 0.52 * q, alea(i + j * 5, 3) > 0.6 ? '#1F56C4' : '#1D5C48');
    });
  },
  solitaire(g, L, H, p, sortie) {
    const haut = H * 1.02 * doux(p);
    g.fillStyle = '#1E5A47';
    if (sortie) g.fillRect(0, 0, L, haut); else g.fillRect(0, H - haut, L, haut);
    const l = Math.max(L, H) / 6.5, h = l * 1.42;
    for (let k = 0; k < 26; k++) {
      const q = part(p, alea(k), 0.5), x = (0.02 + 0.96 * alea(k, 4)) * L, but = (0.02 + 0.96 * ((k * 0.382) % 1)) * H;
      g.save();
      g.translate(x, but + (sortie ? -1 : 1) * (1 - q) * (H + h));
      g.rotate((alea(k, 5) - 0.5) * 1.1 + (1 - q) * (k % 2 ? 1.6 : -1.6));
      arrondi(g, -l / 2, -h / 2, l, h, l * 0.1);
      g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = '#9FB3AA'; g.lineWidth = 2; g.stroke();
      if (k % 3) { // une face : la valeur et l'enseigne
        const s = '♥♠♦♣'[k % 4], c = k % 4 % 2 ? '#1B1F24' : '#C0262D';
        texte(g, s, 0, l * 0.06, l * 0.62, c); texte(g, 'ARDV10'.match(/10|./g)[k % 5], -l * 0.32, -h * 0.36, l * 0.24, c);
      } else {
        arrondi(g, -l * 0.42, -h * 0.44, l * 0.84, h * 0.88, l * 0.06); g.fillStyle = '#2E4C8C'; g.fill();
        g.strokeStyle = 'rgba(255, 255, 255, .5)'; g.lineWidth = l * 0.03; arrondi(g, -l * 0.33, -h * 0.37, l * 0.66, h * 0.74, l * 0.04); g.stroke();
      }
      g.restore();
    }
  },
  dames(g, L, H, p) {
    grille(L, H, 8, (x, y, c, i, j, r) => { // les cases se retournent, du coin haut au coin bas
      const q = part(p, r), l = c * q + (q === 1 ? 1 : 0), noir = (i + j) % 2;
      if (q <= 0) return;
      g.fillStyle = noir ? '#2F5D4B' : '#E8E2D0';
      g.fillRect(x + (c - l) / 2, y, l, c + 1);
      if (!noir || alea(i + j * 9) < 0.55) return;
      const clair = alea(i * 3 + j) > 0.5;
      g.beginPath(); g.ellipse(x + c / 2, y + c * 0.54, c * 0.36 * q, c * 0.36, 0, 0, 7); g.fillStyle = clair ? '#B7AB8C' : '#7A1E17'; g.fill();
      g.beginPath(); g.ellipse(x + c / 2, y + c * 0.48, c * 0.36 * q, c * 0.36, 0, 0, 7); g.fillStyle = clair ? '#F4EEDD' : '#C23A2E'; g.fill();
    });
  },
  backgammon(g, L, H, p) {
    const n = Math.max(6, Math.round(L / 62)), l = L / n, q = doux(p), dent = l * 2.4;
    for (const sens of [1, -1]) { // les deux moitiés du plateau se referment, flèches en avant
      g.save();
      if (sens < 0) { g.translate(0, H); g.scale(1, -1); }
      const y = (H / 2 + dent + 2) * q - dent;
      g.fillStyle = '#6B3F22'; g.fillRect(0, 0, L, Math.max(0, y + 1));
      for (let i = 0; i < n; i++) {
        const long = dent * (0.75 + 0.25 * ((i + (sens < 0 ? 1 : 0)) % 2));
        g.beginPath(); g.moveTo(i * l, y); g.lineTo((i + 1) * l, y); g.lineTo((i + 0.5) * l, y + long); g.closePath();
        g.fillStyle = (i + (sens < 0 ? 1 : 0)) % 2 ? '#F0E0BE' : '#C23A2E'; g.fill();
      }
      g.restore();
    }
    if (p > 0.96) { g.fillStyle = '#6B3F22'; g.globalAlpha = borne((p - 0.96) / 0.04); g.fillRect(0, 0, L, H); g.globalAlpha = 1; for (let i = 0; i < n; i++) for (const s of [0, 1]) { const y = s ? H : 0, b = s ? H * 0.58 : H * 0.42; g.beginPath(); g.moveTo(i * l, y); g.lineTo((i + 1) * l, y); g.lineTo((i + 0.5) * l, b); g.closePath(); g.fillStyle = (i + s) % 2 ? '#F0E0BE' : '#C23A2E'; g.globalAlpha = borne((p - 0.96) / 0.04); g.fill(); g.globalAlpha = 1; } }
  },
  bulles(g, L, H, p, sortie) {
    const T = [['#FF9AA8', '#E8384F'], ['#9BD8FF', '#2F8DE4'], ['#D8F58A', '#7DB81E'], ['#FFD98A', '#F59A1C'], ['#EBB0FF', '#A94BD8']];
    if (p > 0.55) { g.fillStyle = '#8350CC'; g.globalAlpha = borne((p - 0.55) / 0.3); g.fillRect(0, 0, L, H); g.globalAlpha = 1; }
    grille(L, H, 9, (x, y, c, i, j) => { // les bonbons montent en gonflant, puis éclatent
      const q = part(p, (sortie ? y / H : 1 - y / H) * 0.75 + alea(i + j * 11) * 0.25), r = c * 0.74 * q;
      if (q <= 0) return;
      const cx = x + c / 2 + (j % 2 ? c / 3 : -c / 6), cy = y + c / 2 + (1 - q) * c * (sortie ? -1 : 2), [clair, base] = T[Math.floor(alea(i * 5 + j * 3) * 5)];
      g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fillStyle = base; g.fill();
      g.beginPath(); g.arc(cx - r * 0.08, cy - r * 0.1, r * 0.8, 0, 7); g.fillStyle = clair; g.globalAlpha = 0.45; g.fill();
      g.beginPath(); g.ellipse(cx - r * 0.32, cy - r * 0.42, r * 0.32, r * 0.18, -0.6, 0, 7); g.fillStyle = '#fff'; g.globalAlpha = 0.8; g.fill(); g.globalAlpha = 1;
    });
  },
  memory(g, L, H, p) {
    const T = ['#CDE9B5', '#BFE1F7', '#FBDDA6', '#F9CFDA', '#D9CFF3', '#BDEAE0'];
    if (p > 0.6) { g.fillStyle = '#2F5EA3'; g.globalAlpha = borne((p - 0.6) / 0.3); g.fillRect(0, 0, L, H); g.globalAlpha = 1; }
    grille(L, H, 7, (x, y, c, i, j, r) => { // les cartes se retournent l'une après l'autre
      const q = part(p, r), tour = Math.cos((1 - q) * Math.PI), l = c * 0.9 * Math.abs(tour), face = tour > 0 && alea(i + j * 9) > 0.45;
      if (q <= 0) return;
      arrondi(g, x + (c - l) / 2, y + c * 0.05, l, c * 0.9, c * 0.14);
      g.fillStyle = face ? T[(i + j * 2) % 6] : '#5B8FD6'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = c * 0.05; g.stroke();
      if (l > c * 0.3) { g.save(); g.translate(x + c / 2, y + c / 2); g.scale(Math.abs(tour), 1); if (face) texte(g, '★♥●◆'[(i * 3 + j) % 4], 0, c * 0.03, c * 0.5, ['#E2574C', '#2B5C9E', '#3E8A5B'][(i + j) % 3]); else { g.beginPath(); g.arc(0, 0, c * 0.2, 0, 7); g.strokeStyle = 'rgba(255, 255, 255, .6)'; g.stroke(); } g.restore(); }
    });
  },
  mahjong(g, L, H, p, sortie) {
    if (p > 0.5) { g.fillStyle = '#25573C'; g.globalAlpha = borne((p - 0.5) / 0.35); g.fillRect(0, 0, L, H); g.globalAlpha = 1; }
    const n = Math.max(6, Math.round(L / 70)), l = L / n, h = l * 1.2, r = Math.ceil(H / h) + 1;
    for (let j = 0; j < r; j++) for (let i = 0; i < n; i++) { // les tuiles tombent en rangs, puis glissent vers le bas
      const q = part(p, (sortie ? j / r : 1 - j / r) * 0.7 + alea(i + j * 7) * 0.3);
      if (q <= 0) continue;
      const x = i * l, y = j * h - l * 0.1 + (1 - q) * (sortie ? 1 : -1) * H * 0.7, e = l * 0.09;
      arrondi(g, x + 1, y + e, l - 2, h, l * 0.13); g.fillStyle = '#3E8A5B'; g.fill();
      arrondi(g, x + 1, y, l - 2, h - e * 0.4, l * 0.13); g.fillStyle = '#FFF9EA'; g.fill(); g.strokeStyle = '#D9C79E'; g.lineWidth = 1.5; g.stroke();
      const k = Math.floor(alea(i * 3 + j * 5, 2) * 4), c = ['#C23A2E', '#2F8D5B', '#2B5C9E', '#E09A00'][k];
      g.fillStyle = c;
      for (const [a, b] of [[[0.5, 0.5]], [[0.5, 0.3], [0.5, 0.7]], [[0.32, 0.3], [0.68, 0.3], [0.32, 0.7], [0.68, 0.7]], [[0.5, 0.26], [0.32, 0.66], [0.68, 0.66]]][k]) { g.beginPath(); g.arc(x + l * a, y + h * b, l * (k ? 0.13 : 0.24), 0, 7); g.fill(); }
    }
  },
  puzzle(g, L, H, p, sortie) {
    const T = ['#F2B705', '#E8806A', '#5DA9C9', '#7FB069', '#B98AD0'];
    grille(L, H, 7, (x, y, c, i, j, r) => { // les pièces tombent en place
      const q = part(p, r * 0.7 + alea(i + j * 17) * 0.3);
      if (q <= 0) return;
      g.save();
      g.translate(x + c / 2, y + c / 2 + (1 - q) * (sortie ? 1 : -1) * H * 0.6);
      g.rotate((1 - q) * (alea(i * 3 + j) - 0.5) * 3); g.scale(0.6 + 0.4 * q, 0.6 + 0.4 * q); g.globalAlpha = borne(q * 3);
      const d = c / 2 + 0.6, t = c * 0.15;
      g.beginPath(); g.moveTo(-d, -d); g.lineTo(d, -d); g.lineTo(d, -t * 0.6); g.arc(d + t * 0.75, 0, t, Math.PI * 1.22, Math.PI * 0.78); g.lineTo(d, d); g.lineTo(t * 0.6, d); g.arc(0, d + t * 0.75, t, Math.PI * 1.72, Math.PI * 1.28); g.lineTo(-d, d); g.closePath();
      g.fillStyle = T[(i * 2 + j * 3) % 5]; g.fill(); g.strokeStyle = 'rgba(255, 255, 255, .55)'; g.lineWidth = 2; g.stroke();
      g.restore();
    });
  },
  ile(g, L, H, p, sortie, t) {
    ['#A9CCFF', '#79A9FF', '#4F86EA'].forEach((c, k) => { // trois vagues montent, puis redescendent
      const y = H + 60 - (H + 130) * part(p, k / 3, 0.35);
      g.beginPath(); g.moveTo(0, H);
      for (let x = 0; x <= L + 10; x += 10) g.lineTo(x, y + Math.sin(x / 62 + t / 190 + k * 2) * 15 + Math.sin(x / 23 - t / 260 + k) * 4);
      g.lineTo(L + 10, H); g.closePath(); g.fillStyle = c; g.fill();
      g.lineWidth = 5; g.strokeStyle = 'rgba(255, 255, 255, .85)'; g.stroke();
    });
    for (let k = 0; k < 16; k++) { const y = alea(k) * H; if (y > H + 90 - (H + 130) * part(p, 2 / 3, 0.35)) { g.fillStyle = 'rgba(255, 255, 255, .4)'; g.fillRect(alea(k, 2) * L + Math.sin(t / 400 + k) * 8, y, 34, 4); } }
  },
  niveaux(g, L, H, p, sortie, t) {
    const q = doux(p);
    if (p > 0.45) { g.fillStyle = '#8CC4F8'; g.globalAlpha = borne((p - 0.45) / 0.35); g.fillRect(0, 0, L, H); g.globalAlpha = 1; }
    for (let k = 0; k < 12; k++) { // les nuages arrivent des deux côtés, et repartent
      const cote = k % 2 ? 1 : -1, r = Math.max(L * 0.17, H * 0.075) * (0.8 + alea(k) * 0.5), y = ((k + 0.5) / 12) * H;
      const x = L / 2 + cote * (L * (0.1 + alea(k, 3) * 0.36) + (1 - q) * (L * 0.6 + r * 2.5)) + Math.sin(t / 500 + k) * 4;
      for (const [c, dy] of [['#C3DDF6', r * 0.22], ['#FFFFFF', 0]]) { g.fillStyle = c; g.beginPath(); for (const [dx, h, b] of [[0, 0, 1], [-1.1, 0.35, 0.66], [1.1, 0.3, 0.72]]) { const cx = x + dx * r, cy = y + h * r + dy; g.moveTo(cx + b * r, cy); g.arc(cx, cy, b * r, 0, 7); } g.fill(); }
    }
  },
};

let enCours = null; // { annuler() }

/** Un écran de passage existe-t-il pour cet écran ? */
export const aUnRideau = (id) => Boolean(MATIERES[id]) && !mouvementReduit() && document.visibilityState === 'visible';

/**
 * Ferme le rideau, change l'écran dessous, le rouvre. Un nouvel appel remplace le passage en cours.
 * @param {string} id        l'écran qui arrive (sudoku, ile, niveaux…)
 * @param {object} o         { icone, nom, sousTitre, bref } ; bref : au retour, on passe plus vite et sans panneau
 * @param {Function} changer dessine le nouvel écran
 */
export function passerRideau(id, { icone = '', nom = '', sousTitre = '', bref = false }, changer) {
  enCours?.annuler();
  const [FERMER, TENIR, OUVRIR] = bref ? [230, 90, 260] : [300, 330, 320];
  const el = document.createElement('div');
  el.className = 'rideau';
  el.setAttribute('role', 'status');
  el.innerHTML = `<canvas></canvas>${bref ? '' : `<div class="rideau-carte rideau-${id}">${icone}<b></b>${sousTitre ? '<small></small>' : ''}<span class="rideau-barre"><i></i></span></div>`}`;
  if (!bref) { el.querySelector('b').textContent = nom; if (sousTitre) el.querySelector('small').textContent = sousTitre; }
  document.body.append(el);
  const toile = el.firstChild, g = toile.getContext('2d'), L = window.innerWidth, H = window.innerHeight, dpr = Math.min(1.5, window.devicePixelRatio || 1);
  toile.width = L * dpr; toile.height = H * dpr;
  let vivant = true, change = false, ouvre = 0;
  const finir = () => { if (!vivant) return; vivant = false; el.remove(); if (enCours === moi) enCours = null; };
  const moi = { annuler: finir };
  enCours = moi;
  const carte = el.querySelector('.rideau-carte');
  if (carte) {
    animer(carte, [{ transform: 'translate(-50%, -50%) scale(.3) rotate(-8deg)', opacity: 0 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }], { duration: 340, delay: 130, easing: COURBE_REBOND, fill: 'backwards' });
    animer(carte.querySelector('.rideau-barre i'), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: FERMER + TENIR - 200, delay: 200, easing: 'ease-in-out', fill: 'backwards' });
  }
  const t0 = performance.now();
  const image = (t) => {
    if (!vivant) return;
    const e = t - t0;
    if (!change && e >= FERMER) { // tout est couvert : on change l'écran, d'abord en laissant s'afficher le rideau fermé
      dessiner(1, false, t);
      change = true;
      requestAnimationFrame(() => setTimeout(() => {
        if (!vivant) return;
        try { changer(); } finally { ouvre = Math.max(performance.now() + 60, t0 + FERMER + TENIR); requestAnimationFrame(image); }
      }));
      return;
    }
    if (!change) dessiner(borne(e / FERMER), false, t);
    else if (t < ouvre) dessiner(1, false, t);
    else {
      if (carte && !carte.dataset.part) { carte.dataset.part = 1; animer(carte, [{ transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }, { transform: 'translate(-50%, -50%) scale(1.25)', opacity: 0 }], { duration: 180, easing: 'ease-in', fill: 'forwards' }); }
      const p = 1 - (t - ouvre) / OUVRIR;
      if (p <= 0) return finir();
      dessiner(p, true, t);
    }
    requestAnimationFrame(image);
  };
  function dessiner(p, sortie, t) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, L, H);
    MATIERES[id](g, L, H, p, sortie, t);
  }
  requestAnimationFrame(image);
}

/** L'adresse a encore changé avant la fin : on oublie le passage en cours. */
export const annulerRideau = () => enCours?.annuler();
