// Particules : confettis de victoire et étincelles. Un seul <canvas> par-dessus la page, retiré dès qu'il est vide.
import { mouvementReduit } from './mouvement.js';

const COULEURS = ['#F2B705', '#E5604D', '#2FA37A', '#4C7BE0', '#F29BB5', '#FFFFFF'];
let toile = null, c2d = null, particules = [], dernier = 0;

function preparer() {
  if (toile) return;
  toile = document.createElement('canvas');
  toile.className = 'fete';
  toile.setAttribute('aria-hidden', 'true');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  toile.width = innerWidth * dpr;
  toile.height = innerHeight * dpr;
  c2d = toile.getContext('2d');
  c2d.scale(dpr, dpr);
  document.body.append(toile);
  dernier = performance.now();
  requestAnimationFrame(image);
}

const FORMES = {
  ruban(p) { c2d.fillRect(-p.t / 2, -p.t / 4, p.t, p.t / 2); },
  rond(p) { c2d.beginPath(); c2d.arc(0, 0, p.t / 2.4, 0, 7); c2d.fill(); },
  petale(p) { c2d.beginPath(); c2d.ellipse(0, 0, p.t / 2, p.t / 4.5, 0, 0, 7); c2d.fill(); },
  coeur(p) {
    const t = p.t / 2;
    c2d.beginPath();
    c2d.moveTo(0, t * 0.9);
    c2d.bezierCurveTo(-t * 1.5, -t * 0.1, -t * 0.7, -t * 1.1, 0, -t * 0.35);
    c2d.bezierCurveTo(t * 0.7, -t * 1.1, t * 1.5, -t * 0.1, 0, t * 0.9);
    c2d.fill();
  },
  etoile(p) {
    c2d.beginPath();
    for (let k = 0; k < 8; k++) {
      const r = k % 2 ? p.t * 0.16 : p.t * 0.6, a = (k * Math.PI) / 4;
      c2d.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    c2d.fill();
  },
};

function image(maintenant) {
  const dt = Math.min(0.04, (maintenant - dernier) / 1000);
  dernier = maintenant;
  c2d.clearRect(0, 0, innerWidth, innerHeight);
  particules = particules.filter((p) => p.age < p.vie && p.y < innerHeight + 30);
  for (const p of particules) {
    p.age += dt;
    if (p.age < 0) continue; // part un peu plus tard
    const frein = Math.exp(-p.frein * dt);
    p.vx *= frein;
    p.vy = p.vy * frein + p.poids * dt;
    p.x += (p.vx + Math.sin(p.age * p.onde + p.phase) * p.flotte) * dt;
    p.y += p.vy * dt;
    p.angle += p.rotation * dt;
    c2d.save();
    c2d.translate(p.x, p.y);
    c2d.rotate(p.angle);
    if (p.voltige) c2d.scale(1, Math.cos(p.age * p.voltige + p.phase)); // le papier se retourne en tombant
    c2d.globalAlpha = Math.min(1, (p.vie - p.age) / (p.vie * 0.35));
    c2d.fillStyle = p.couleur;
    FORMES[p.forme](p);
    c2d.restore();
  }
  if (particules.length) return requestAnimationFrame(image);
  toile.remove();
  toile = null;
}

const entre = (a, b) => a + Math.random() * (b - a);
const parmi = (t) => t[Math.floor(Math.random() * t.length)];

/** Deux canons à confettis, en bas à gauche et à droite. */
export function confettis(n = 130) {
  if (mouvementReduit()) return;
  preparer();
  const elan = Math.min(1500, 700 + innerHeight * 0.9);
  for (let i = 0; i < n; i++) {
    const gauche = i % 2 === 0, a = entre(0.95, 1.45);
    const v = elan * entre(0.55, 1.15);
    particules.push({
      x: gauche ? -10 : innerWidth + 10, y: innerHeight * 0.85,
      vx: Math.cos(a) * v * (gauche ? 1 : -1), vy: -Math.sin(a) * v,
      frein: 1.7, poids: 620, flotte: entre(10, 60), onde: entre(2, 5), phase: entre(0, 6),
      angle: entre(0, 6), rotation: entre(-5, 5), voltige: entre(4, 10),
      t: entre(9, 17), couleur: parmi(COULEURS), forme: parmi(['ruban', 'ruban', 'petale', 'rond', 'coeur']),
      age: -entre(0, 0.35), vie: entre(2.4, 4),
    });
  }
}

/** Une petite gerbe à partir du centre d'un élément. */
export function etincelles(el, { n = 12, couleurs = ['#F2B705', '#FFE08A', '#FFFFFF'], forme = 'etoile', portee = 150, taille = 14 } = {}) {
  if (!el || mouvementReduit()) return;
  const r = el.getBoundingClientRect();
  if (!r.width) return;
  preparer();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + entre(-0.2, 0.2), v = portee * entre(0.7, 1.5);
    particules.push({
      x: r.left + r.width / 2, y: r.top + r.height / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40,
      frein: 2.6, poids: 160, flotte: 0, onde: 0, phase: 0, angle: entre(0, 6), rotation: entre(-4, 4), voltige: 0,
      t: taille * entre(0.6, 1.2), couleur: parmi(couleurs), forme, age: 0, vie: entre(0.45, 0.85),
    });
  }
}
