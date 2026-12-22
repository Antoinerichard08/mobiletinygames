// La cascade de la victoire : les cartes sautent des quatre piles et rebondissent en laissant leur trace.
import { mouvementReduit } from '../../core/mouvement.js';
import { SYMBOLES, RANGS, estRouge } from './moteur.js';

const POIDS = 1900; // pixels / s²

function dessinerCarte(c, carte, x, y, l, h) {
  c.fillStyle = '#fff';
  c.strokeStyle = 'rgba(0,0,0,.35)';
  c.lineWidth = 1;
  c.beginPath();
  c.roundRect(x, y, l, h, l * 0.12);
  c.fill();
  c.stroke();
  c.fillStyle = estRouge(carte) ? '#C0262D' : '#1B1F24';
  c.textAlign = 'left';
  c.font = `700 ${l * 0.4}px "Atkinson Hyperlegible", sans-serif`;
  c.fillText(RANGS[carte.r], x + l * 0.08, y + l * 0.38);
  c.textAlign = 'center';
  c.font = `${l * 0.7}px sans-serif`;
  c.fillText(SYMBOLES[carte.s] + '\uFE0E', x + l / 2, y + h * 0.82);
}

/**
 * @param {{ carte: object, rect: DOMRect }[]} piles les quatre fondations
 * @returns {Promise<void>} résolue à la fin, ou dès que l'on touche l'écran
 */
export function cascade(piles) {
  if (mouvementReduit() || !piles.length) return Promise.resolve();
  return new Promise((resoudre) => {
    const toile = document.createElement('canvas');
    toile.className = 'sol-cascade';
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    toile.width = innerWidth * dpr;
    toile.height = innerHeight * dpr;
    const c = toile.getContext('2d');
    c.scale(dpr, dpr);
    document.body.append(toile);

    const attente = [];
    for (let r = 13; r >= 1; r--) for (const p of piles) attente.push({ carte: { s: p.carte.s, r }, rect: p.rect });
    const vol = [];
    let dernier = performance.now(), prochain = 0, temps = 0, arret = false;
    const finir = () => {
      if (arret) return;
      arret = true;
      toile.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350 }).finished.catch(() => {}).then(() => toile.remove());
      resoudre();
    };
    toile.addEventListener('pointerdown', finir);
    window.addEventListener('hashchange', finir, { once: true });

    const image = (maintenant) => {
      if (arret) return;
      let dt = Math.min(0.05, (maintenant - dernier) / 1000);
      dernier = maintenant;
      temps += dt;
      while (attente.length && temps >= prochain) {
        const { carte, rect } = attente.shift();
        prochain += 0.085;
        const sens = Math.random() < 0.72 ? -1 : 1; // les piles sont à droite : on va surtout vers la gauche
        vol.push({ carte, x: rect.left, y: rect.top, l: rect.width, h: rect.height, vx: sens * (90 + Math.random() * 260), vy: -Math.random() * 380 });
      }
      // petits pas réguliers : la trace reste serrée même si le téléphone est lent
      const pas = Math.max(1, Math.round(dt / 0.012));
      dt /= pas;
      for (let k = 0; k < pas; k++) {
        for (const v of vol) {
          v.vy += POIDS * dt;
          v.x += v.vx * dt;
          v.y += v.vy * dt;
          const sol = innerHeight - v.h;
          if (v.y > sol) { v.y = sol; v.vy *= -0.78; }
          dessinerCarte(c, v.carte, v.x, v.y, v.l, v.h);
        }
      }
      for (let i = vol.length - 1; i >= 0; i--) if (vol[i].x < -vol[i].l || vol[i].x > innerWidth) vol.splice(i, 1);
      if ((!attente.length && !vol.length) || temps > 7) return finir();
      requestAnimationFrame(image);
    };
    requestAnimationFrame(image);
  });
}
