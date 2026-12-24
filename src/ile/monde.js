// Rendu du monde de l'île sur un <canvas> : la mer animée, l'archipel en pixel art, les habitants,
// les chantiers et leurs minuteurs, les récoltes à ramasser, le bâtiment qu'on est en train de poser…
// Tout est dessiné à chaque image, à partir de l'état du jeu (regles.js), de la caméra et de la vie (vie.js).
// Graphismes : « Tiny Islands » (Majadroid, CC0), le reste dessiné pour l'appli dans le même style.
import { T, S, BATIS } from '../core/tuiles.js';
import { BATIMENTS, ILES, cle, coord, recoltePrete, casesAchetables, auBord } from './regles.js';
import { origine, rectIle, disposer, ROCHER } from './plan.js';
import { creerCiel } from './ciel.js';
import { aleaGraine } from '../core/outils.js';
import { peindreCumulus } from '../progression/cumulus.js';
import { mursAuJardin } from './nature.js';
import { hash, imageCase, imageType, morceaux, moyeu, MOYEU_EOLIENNE, chargerPlanches, peindreSol, signatureSol, MARGE } from './peintre.js';

export { imageCase, imageType };

const POLICE = '"Atkinson Hyperlegible", system-ui, sans-serif';
const ICONES = { bois: T.icones.bois, pierre: T.icones.pierre, ble: T.icones.ble };
const CENTRES = { bois: [10.5, 12], pierre: [12, 10.5], ble: [10.5, 11.5] }; // le milieu du dessin, dans sa tuile de 16 px
const DUREES = { pose: 0.5, fini: 0.7, retire: 0.35, terre: 0.6, choisi: 0.35 };

/** Une beauté gagnée ou perdue, écrite pour être lue d'un coup d'œil : +2, −1, 0. */
const signe = (g) => (g > 0 ? `+${g}` : g < 0 ? `−${-g}` : '0');
const duree = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  if (s >= 3600) return `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}`;
  return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s} s`;
};

const DUREE_DECOLLAGE = 7; // secondes

/** Le rocher du Grand Phare : une petite île à part, où l'on ne construit pas. */
const ILOT = (() => {
  const terre = {};
  for (let y = 0; y < ROCHER.h; y++) for (let x = 0; x < ROCHER.l; x++) terre[cle(x, y)] = 1;
  return { terre, terrain: {}, cases: {}, travaux: {}, ext: { x0: 0, y0: 0, x1: ROCHER.l - 1, y1: ROCHER.h - 1 } };
})();

export function creerRendu(toile) {
  const ctx = toile.getContext('2d');
  const planches = chargerPlanches();
  const pret = planches.pret;
  const mer = '#639bff'; // la couleur exacte de la mer de Tiny Islands
  let tenue = null; // les planches aux couleurs de la saison

  let dpr = 1, L = 0, H = 0;
  const effets = { pops: new Map(), textes: [], particules: [], devoiles: new Map(), decollage: null };
  /** Zones touchables dessinées par-dessus les cases (bulles de récolte, bouteille, panneaux). En pixels CSS. */
  let cibles = [];

  function dimensionner(l, h, ratio) {
    L = l; H = h; dpr = ratio;
    toile.width = Math.round(l * dpr);
    toile.height = Math.round(h * dpr);
    toile.style.width = `${l}px`;
    toile.style.height = `${h}px`;
  }

  // ---------- Petits outils de dessin (en pixels de l'écran physique) ----------

  let cam = null;
  const X = (wx) => Math.round(((wx - cam.x) * cam.z + cam.l / 2) * dpr);
  const Y = (wy) => Math.round(((wy - cam.y) * cam.z + cam.h / 2) * dpr);
  const Z = () => cam.z * dpr;

  const visible = (wx, wy) => !(X(wx + 2) < 0 || Y(wy + 2) < 0 || X(wx - 1) > toile.width || Y(wy - 1) > toile.height);
  /** Une image simple (16 × 16), étirée dans un rectangle de l'écran. */
  function image(img, x0, y0, x1, y1) {
    ctx.drawImage(tenue.image(img.f === 's' ? 'sprites' : 'tuiles'), img.c[0] * 16, img.c[1] * 16, 16, 16, x0, y0, x1 - x0, y1 - y0);
  }
  /** Une image dans une case du monde ; elle peut dépasser au nord. L'agrandissement part du bas de la case. */
  function caseMonde(img, wx, wy, echelle = 1, alpha = 1, decalY = 0) {
    if (!visible(wx, wy)) return;
    if (alpha !== 1) ctx.globalAlpha = alpha;
    const x0 = X(wx), y0 = Y(wy), z = Z(), p = z / 16, e = p * echelle;
    const ox = echelle === 1 ? x0 : x0 + (z - z * echelle) / 2, oy = (echelle === 1 ? y0 : y0 + (z - z * echelle)) + decalY * z;
    morceaux(img, (nom, sx, sy, l, h, dx, dy) => {
      const im = tenue.image(nom);
      if (!im) return;
      const a = Math.round(ox + dx * e), b = Math.round(oy + dy * e);
      ctx.drawImage(im, sx, sy, l, h, a, b, Math.round(ox + (dx + l) * e) - a, Math.round(oy + (dy + h) * e) - b);
    }, tenue.neige);
    if (alpha !== 1) ctx.globalAlpha = 1;
  }
  function rondRect(x, y, l, h, r) {
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(x, y, l, h, r) : ctx.rect(x, y, l, h);
  }
  /** Texte blanc cerclé de sombre, comme les jeux de construction (lisible sur tous les fonds). */
  function texte(t, x, y, taille, { couleur = '#fff', contour = '#1c2433', align = 'center', base = 'middle' } = {}) {
    ctx.font = `700 ${Math.round(taille)}px ${POLICE}`;
    ctx.textAlign = align;
    ctx.textBaseline = base;
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(2, taille * 0.22);
    ctx.strokeStyle = contour;
    ctx.strokeText(t, x, y);
    ctx.fillStyle = couleur;
    ctx.fillText(t, x, y);
  }
  const taillePolice = (part, mini = 13) => Math.max(mini * dpr, Z() * part);

  // le temps qu'il fait (ciel.js)
  const ciel = creerCiel({ ctx, toile, X, Y, Z, dpr: () => dpr, etincelle: (...a) => etincelle(...a), cible: (c, a, b, d, e) => cibles.push({ ...c, ...rectCss(a, b, d, e) }) });

  // ---------- La mer ----------

  function dessinerMer(temps, rects) {
    ctx.fillStyle = mer;
    ctx.fillRect(0, 0, toile.width, toile.height);
    const a = { x: Math.floor(cam.x - cam.l / 2 / cam.z) - 1, y: Math.floor(cam.y - cam.h / 2 / cam.z) - 1 };
    const b = { x: Math.ceil(cam.x + cam.l / 2 / cam.z) + 1, y: Math.ceil(cam.y + cam.h / 2 / cam.z) + 1 };
    for (let j = a.y; j <= b.y; j++) for (let i = a.x; i <= b.x; i++) {
      const h = hash(i, j);
      if (h > 0.07) continue;
      if (rects.some((r) => i >= r.x0 - 1 && i < r.x1 + 1 && j >= r.y0 - 1 && j < r.y1 + 1)) continue;
      const image = Math.floor(temps * 1.6 + h * 997) % 7; // 5 images de vague, puis un peu de calme
      if (image < 5) caseMonde({ f: 't', c: T.vagues[image] }, i, j);
    }
  }

  // ---------- Une île ----------

  function echelleEffet(cleEffet, temps) {
    const e = effets.pops.get(cleEffet);
    if (!e) return { s: 1, dy: 0, a: 1 };
    const p = (temps - e.debut) / DUREES[e.genre];
    if (p < 0) return e.genre === 'terre' ? { s: 0, dy: 0, a: 0 } : { s: 1, dy: 0, a: 1 };
    if (p >= 1) { effets.pops.delete(cleEffet); return { s: 1, dy: 0, a: 1 }; }
    // tombe du ciel, dépasse un peu, puis se pose
    if (e.genre === 'pose') return { s: p < 0.6 ? 0.4 + (p / 0.6) * 0.75 : 1.15 - ((p - 0.6) / 0.4) * 0.15, dy: -((1 - p) ** 2) * 0.8, a: Math.min(1, p * 3) };
    if (e.genre === 'fini' || e.genre === 'choisi') return { s: 1 + Math.sin(p * Math.PI) * (e.genre === 'fini' ? 0.28 : 0.12), dy: -Math.sin(p * Math.PI) * 0.12, a: 1 };
    if (e.genre === 'terre') return { s: 0.3 + 0.7 * (1 - (1 - p) ** 3) + Math.sin(p * Math.PI) * 0.1, dy: (1 - p) * 0.4, a: Math.min(1, p * 2) };
    return { s: 1 - p * 0.8, dy: 0, a: 1 - p };
  }

  /** Le sol peint de chaque île (peintre.js), gardé tant que rien ne change. */
  const sols = new Map();
  function solDe(ile, n, sauf) {
    const sig = `${tenue.saison}|${sauf || ''}|${signatureSol(ile, sauf)}`;
    let x = sols.get(n);
    if (!x || x.sig !== sig) { x = { sig, ...peindreSol(ile, tenue, n, sauf) }; sols.set(n, x); }
    return x;
  }
  function dessinerSol(ile, n, ox, oy, s, sauf = null) {
    const { sol, ecume } = solDe(ile, n, sauf);
    const x0 = ox + ile.ext.x0 - MARGE, y0 = oy + ile.ext.y0 - MARGE;
    const a = X(x0), b = Y(y0), l = X(x0 + sol.width / 16) - a, h = Y(y0 + sol.height / 16) - b;
    if (a > toile.width || b > toile.height || a + l < 0 || b + h < 0) return;
    ctx.globalAlpha = s.reduit ? 0.35 : 0.3 + 0.25 * Math.sin(s.temps * 1.3 + n * 2);
    ctx.drawImage(ecume, a, b, l, h);
    ctx.globalAlpha = 1;
    ctx.drawImage(sol, a, b, l, h);
  }

  /** Ajoute à la liste des choses à dessiner ce qui dépasse du sol sur une île (bâtiments, arbres, décor…). */
  function listerCases(s, n, liste) {
    const ile = s.E.iles[n], { ox, oy } = origine(ile, n), { x0, y0, x1, y1 } = ile.ext;
    const pris = s.deplacement && s.deplacement.n === n ? s.deplacement.de : null;
    for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) {
      const k = cle(x, y), wx = ox + x, wy = oy + y;
      if (k === pris || !visible(wx, wy)) continue;
      let img = imageCase(ile, x, y, s.t);
      if (effets.decollage?.n === n && effets.decollage.cle === k) img = imageType('fusee', 1); // elle est là-haut !
      const ef = echelleEffet(`${n}:${k}`, s.temps);
      if (img.sol && ef.s === 1 && !ef.dy) continue;
      if (img.eau) continue;
      if (img.bords) { // le long d'un chemin : le bord du fond passe derrière les promeneurs, celui de devant, devant eux
        for (const devant of [false, true]) {
          const bout = { ...img, bords: img.bords.filter(([, quart]) => (quart > 1) === devant) };
          liste.push({ y: wy + (devant ? 0.96 : 0.2), f: () => caseMonde(bout, wx, wy, ef.s, ef.a, ef.dy) });
        }
        continue;
      }
      liste.push({ y: wy + (img.range?.dy > 0 ? 0.96 : img.range?.dy < 0 ? 0.2 : 0.55), f() {
        caseMonde(img, wx, wy, ef.s, ef.a, ef.dy);
        if (img.f === 'b' && img.type === 'moulin' && !img.echafaudage && ef.s === 1) ailes(wx, wy, moyeu(img.niveau), s, img.niveau > 7);
        if (img.helice && ef.s === 1) ailes(wx, wy, MOYEU_EOLIENNE, s, true);
        if (img.echafaudage) echafaudage(wx, wy);
      } });
    }
  }
  /** Les ailes du moulin (ou l'hélice d'une éolienne) : deux poses, au rythme d'un vent tranquille. `m` : le moyeu, en pixels. */
  function ailes(wx, wy, m, s, helice = false) {
    const z = Z(), p = z / 16, pose = s.reduit ? 0 : Math.floor(s.temps * (helice ? 4 : 2.5) + (helice ? wx * 0.7 : 0)) % 2;
    const cx = X(wx) + m.x * p, cy = Y(wy) + m.y * p;
    image({ f: 's', c: (helice ? S.helice : S.ailes)[pose] }, Math.round(cx - z / 2), Math.round(cy - z / 2), Math.round(cx + z / 2), Math.round(cy + z / 2));
  }

  /** Le Grand Phare sur son rocher ; il grandit avec les chapitres de la campagne. */
  function dessinerPhare(s) {
    const z = Z(), p = z / 16, x = X(ROCHER.x + 1), bas = Y(ROCHER.y + 1.75);
    ctx.drawImage(tenue.image('phare'), s.phare * 32, 0, 32, 64, x, Math.round(bas - 64 * p), Math.round(32 * p), Math.round(64 * p));
    caseMonde({ f: 's', c: S.rochers[0] }, ROCHER.x + 0.1, ROCHER.y + 0.9);
    caseMonde({ f: 's', c: S.rochers[1] }, ROCHER.x + 2.95, ROCHER.y + 0.75);
    if (s.appelPhare) { // Rose a quelque chose à fêter ici
      const saut = s.reduit ? 0 : Math.abs(Math.sin(s.temps * 3)) * z * 0.15;
      fleche(X(ROCHER.x + 2), Y(ROCHER.y - 0.6) - saut - (s.phare > 3 ? z * 1.4 : 0), Math.max(24 * dpr, z * 0.5));
    }
  }

  /** La fusée s'élève dans un nuage de fumée, de plus en plus vite, puis on la retrouve posée sur son pas de tir. */
  function dessinerDecollage(s) {
    const d = effets.decollage;
    if (!d) return;
    const p = (s.temps - d.debut) / DUREE_DECOLLAGE;
    if (p >= 1) { effets.decollage = null; effets.pops.set(`${d.n}:${d.cle}`, { genre: 'fini', debut: s.temps }); return; }
    const ile = s.E.iles[d.n], { ox, oy } = origine(ile, d.n), [x, y] = coord(d.cle), wx = ox + x, wy = oy + y, z = Z(), px = z / 16;
    const t = Math.max(0, p - 0.18) / 0.82, tremble = p < 0.3 && !s.reduit ? Math.sin(s.temps * 70) * px * 0.6 : 0, monte = t * t * 16;
    const gx = X(wx) + 4 * px + tremble, bas = Y(wy - monte) + 11.5 * px;
    // les flammes, puis la fusée (sans son portique)
    const flamme = (l, h, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(gx + 5 * px, bas + h * 0.4, l, h, 0, 0, Math.PI * 2); ctx.fill(); };
    if (p > 0.08) { const v = 1 + Math.sin(s.temps * 40) * 0.12; flamme(px * 3.4 * v, px * 9 * v, '#f57d28'); flamme(px * 2.4, px * 6.5 * v, '#ffd84a'); flamme(px * 1.3, px * 4 * v, '#ffffff'); }
    ctx.drawImage(tenue.image('batiments'), 4 * 16 + 4, BATIS.fusee.rang * 32 + 3, 10, 24, Math.round(gx), Math.round(bas - 24 * px), Math.round(10 * px), Math.round(24 * px));
    // la fumée roule sur le sol, puis suit la fusée
    for (let i = 0; i < 26; i++) {
      const naissance = i / 26 * 0.7, age = (p - naissance) / 0.45;
      if (age < 0 || age > 1) continue;
      const u = Math.max(0, naissance - 0.18) / 0.82, cote = i % 2 ? 1 : -1, a = X(wx) + 9 * px + cote * age * z * (i < 12 ? 1.9 : 0.5) * (0.5 + hash(i, 3)), b = Y(wy - u * u * 16) + 13 * px + hash(i, 5) * z * 0.2;
      ctx.fillStyle = `rgba(250, 250, 250, ${0.85 * (1 - age)})`;
      ctx.beginPath(); ctx.arc(a, b, z * (0.16 + age * 0.45), 0, Math.PI * 2); ctx.fill();
    }
  }

  function echafaudage(wx, wy) {
    const x0 = X(wx), y0 = Y(wy), z = Z();
    ctx.fillStyle = 'rgba(70, 40, 10, .18)';
    ctx.fillRect(x0, y0, z, z);
    ctx.strokeStyle = '#8b5a2b';
    ctx.lineWidth = Math.max(2, z * 0.06);
    ctx.beginPath();
    for (const fx of [0.14, 0.86]) { ctx.moveTo(x0 + z * fx, y0 + z * 0.12); ctx.lineTo(x0 + z * fx, y0 + z * 0.96); }
    for (const fy of [0.38, 0.7]) { ctx.moveTo(x0 + z * 0.08, y0 + z * fy); ctx.lineTo(x0 + z * 0.92, y0 + z * fy); }
    ctx.stroke();
    ctx.strokeStyle = '#c8772c';
    ctx.beginPath();
    ctx.moveTo(x0 + z * 0.14, y0 + z * 0.7); ctx.lineTo(x0 + z * 0.86, y0 + z * 0.38);
    ctx.stroke();
  }

  function bouteille(s, ile, n) {
    const [x, y] = coord(s.E.tresor.cle), { ox, oy } = origine(ile, n);
    const wx = ox + x, wy = oy + y, z = Z(), cx = (X(wx) + X(wx + 1)) / 2, cy = (Y(wy) + Y(wy + 1)) / 2;
    const flotte = s.reduit ? 0 : Math.sin(s.temps * 2.2) * z * 0.05;
    // ronds dans l'eau
    for (let i = 0; i < 2; i++) {
      const p = s.reduit ? 0.5 : (s.temps * 0.6 + i * 0.5) % 1;
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.7 * (1 - p)})`;
      ctx.lineWidth = Math.max(1.5, z * 0.03);
      ctx.beginPath();
      ctx.ellipse(cx, cy + z * 0.18, z * (0.2 + p * 0.3), z * (0.08 + p * 0.12), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(cx, cy + flotte);
    ctx.rotate(s.reduit ? 0 : Math.sin(s.temps * 1.7) * 0.12);
    image({ f: 's', c: S.bouteille }, Math.round(-z * 0.55), Math.round(-z * 0.55), Math.round(z * 0.55), Math.round(z * 0.55));
    ctx.restore();
    etincelle(cx + z * 0.3, cy - z * 0.35, z * 0.14, s.temps * 3);
    cibles.push({ genre: 'tresor', n, cle: s.E.tresor.cle, ...rectCss(cx - z * 0.6, cy - z * 0.6, cx + z * 0.6, cy + z * 0.6) });
  }
  function etincelle(x, y, r, phase) {
    const a = 0.4 + 0.6 * Math.abs(Math.sin(phase));
    ctx.fillStyle = `rgba(255, 244, 170, ${a})`;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4, rr = i % 2 ? r * 0.35 : r * (0.8 + a * 0.4);
      ctx.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr);
    }
    ctx.closePath();
    ctx.fill();
  }
  const rectCss = (a, b, c, d) => ({ x0: a / dpr, y0: b / dpr, x1: c / dpr, y1: d / dpr });

  // ---------- Les nuages qui cachent les îles pas encore découvertes ----------

  // De vrais cumulus en pixels d'art, les mêmes que sur la route (progression/cumulus.js) : quelques modèles peints une fois,
  // rangés du fond vers l'avant sur toute l'île ; chaque rang glisse un peu, dans un sens ou dans l'autre.
  const TEINTE_NUAGES = ['#ffffff', '#ebf4ff', '#cfe2f7', '#a9c6e8'];
  const surface = (l, h) => Object.assign(document.createElement('canvas'), { width: l, height: h });
  let modeles = null;
  function modelesNuages() {
    return modeles ||= [[112, 62], [96, 56], [104, 58], [80, 48], [72, 44], [88, 52]].map(([l, h], i) => {
      const { px } = peindreCumulus(l, h, 11 + i * 17, TEINTE_NUAGES), im = surface(l, h), ombre = surface(l, h);
      im.getContext('2d').putImageData(new ImageData(px, l, h), 0, 0);
      const o = ombre.getContext('2d');
      o.drawImage(im, 0, 0);
      o.globalCompositeOperation = 'source-in';
      o.fillStyle = '#1f3f8a';
      o.fillRect(0, 0, l, h);
      return { im, ombre, l: l / 16, h: h / 16 };
    });
  }
  const nuagesIle = new Map();
  /** Les nuages d'une île : { x, y (le milieu de la base), m (modèle), p (sa place dans la danse), sens }. Refaits si l'île a changé de place ou de taille. */
  function nuages(n, r) {
    const cle = [r.x0, r.y0, r.x1, r.y1].join();
    if (nuagesIle.get(n)?.cle !== cle) {
      const liste = [], alea = aleaGraine(7 + n * 31), l = r.x1 - r.x0, h = r.y1 - r.y0, rangs = Math.max(3, Math.round(h / 1.25) + 1);
      for (let j = 0; j < rangs; j++) {
        // un ovale : les rangs du haut et du bas sont plus courts
        const v = (j / (rangs - 1)) * 2 - 1, large = (l + 1.6) * Math.sqrt(1 - (v * 0.72) ** 2), nb = Math.max(2, Math.round(large / 2.7));
        for (let i = 0; i < nb; i++) liste.push({
          x: (r.x0 + r.x1) / 2 + ((i + 0.5) / nb - 0.5) * large + (alea() - 0.5) * 0.9, y: r.y0 + 1.7 + (j / (rangs - 1)) * (h - 0.9) + (alea() - 0.5) * 0.35,
          m: Math.floor(alea() * 6), p: alea() * 6.28, sens: j % 2 ? 1 : -1,
        });
      }
      nuagesIle.set(n, { cle, liste: liste.sort((a, b) => a.y - b.y) });
    }
    return nuagesIle.get(n).liste;
  }
  function dessinerNuages(s, n) {
    const ile = s.E.iles[n], r = rectIle(ile, n), devoile = effets.devoiles.get(n);
    const p = devoile === undefined ? 0 : Math.min(1, (s.temps - devoile) / 2.2);
    if (p >= 1) return;
    const z = Z(), cxIle = (r.x0 + r.x1) / 2, cyIle = (r.y0 + r.y1) / 2, M = modelesNuages();
    if (X(r.x1 + 5) < 0 || X(r.x0 - 5) > toile.width || Y(r.y1 + 4) < 0 || Y(r.y0 - 4) > toile.height) return;
    const placer = (nu) => { // ils s'écartent, de plus en plus vite, vers le côté où ils sont
      const m = M[nu.m], fuite = p * p, dx = (nu.x - cxIle) * fuite * 1.5 + Math.sign(nu.x - cxIle || 1) * fuite * 3, dy = (nu.y - cyIle) * fuite * 0.5;
      const glisse = s.reduit ? 0 : Math.sin(s.temps * 0.16 + nu.sens * 1.3) * 0.28 * nu.sens + Math.sin(s.temps * 0.4 + nu.p) * 0.05;
      return [m, Math.round(X(nu.x + dx + glisse - m.l / 2)), Math.round(Y(nu.y + dy - m.h)), Math.round(m.l * z), Math.round(m.h * z)];
    };
    const places = nuages(n, r).map(placer);
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 0.13 * (1 - p); // leur ombre sur la mer
    for (const [m, x, y, l, h] of places) ctx.drawImage(m.ombre, x + Math.round(z * 0.35), y + Math.round(z * 0.95), l, h);
    ctx.globalAlpha = 1 - p * p;
    if (!p) { // au cœur du banc, rien ne transparaît entre deux nuages
      ctx.fillStyle = TEINTE_NUAGES[2];
      ctx.fillRect(X(cxIle - (r.x1 - r.x0) * 0.36), Y(r.y0 + 0.6), Math.round((r.x1 - r.x0) * 0.72 * z), Math.round((r.y1 - r.y0 - 0.6) * z));
    }
    for (const [m, x, y, l, h] of places) ctx.drawImage(m.im, x, y, l, h);
    ctx.globalAlpha = 1;
    if (p > 0) return;
    // un écriteau : ce qu'il faut pour découvrir l'île
    const cx = ((cxIle - cam.x) * cam.z + cam.l / 2) * dpr, cy = ((cyIle - cam.y) * cam.z + cam.h / 2) * dpr;
    const taille = Math.max(15 * dpr, z * 0.36);
    cadenas(cx, cy - taille * 1.2, taille * 1.1);
    texte(ILES[n].nom, cx, cy + taille * 0.35, taille * 0.9, { couleur: '#2a3a5c', contour: '#ffffff' });
    texte(`Chapitre ${ILES[n].chapitre}`, cx, cy + taille * 1.45, taille * 0.8, { couleur: '#7a5200', contour: '#fff3c4' });
  }
  function cadenas(x, y, t) {
    ctx.lineWidth = t * 0.16;
    ctx.strokeStyle = '#6b7a99';
    ctx.beginPath();
    ctx.arc(x, y - t * 0.15, t * 0.28, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#f2b632';
    rondRect(x - t * 0.42, y - t * 0.15, t * 0.84, t * 0.62, t * 0.12);
    ctx.fill();
    ctx.lineWidth = Math.max(2, t * 0.06);
    ctx.strokeStyle = '#7a5200';
    ctx.stroke();
    ctx.fillStyle = '#7a5200';
    ctx.beginPath();
    ctx.arc(x, y + t * 0.1, t * 0.08, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---------- Les êtres ----------

  /** Un être, à dessiner parmi les cases (celui qui est plus bas passe devant). */
  function listerEtres(s, liste, dessus) {
    for (const a of s.vie.entites) {
      const demande = a.genre === 'habitant' && a.n === 0 ? s.demandes.find((d) => d.rang === a.rang) : null;
      if (a.genre === 'bateau' || a.genre === 'mouette') { (a.genre === 'mouette' ? dessus : liste).push({ y: a.y, f: () => etre(s, a, a.x, a.y) }); continue; }
      if (a.n >= s.ouvertes) continue;
      const { ox, oy } = origine(s.E.iles[a.n], a.n), wx = ox + a.x, wy = oy + a.y;
      (a.genre === 'papillon' ? dessus : liste).push({ y: wy + (a.genre === 'train' ? 0.12 : 0), // le train passe au-dessus de ses rails
        f: () => etre(s, a, wx, wy, demande) });
      if (demande) dessus.push({ y: wy, f: () => bulleDemande(s, demande, wx, wy) });
    }
  }
  /** Un voisin qui a quelque chose à demander : une bulle au-dessus de sa tête, qu'on peut toucher. */
  function bulleDemande(s, d, wx, wy) {
    const z = Z(), r = Math.max(15 * dpr, z * 0.27), cx = ((wx - cam.x) * cam.z + cam.l / 2) * dpr, saut = s.reduit ? 0 : Math.abs(Math.sin(s.temps * 2.2 + d.rang)) * z * 0.07;
    const cy = ((wy - cam.y) * cam.z + cam.h / 2) * dpr - z * 0.98 - r - saut;
    ctx.fillStyle = d.pret ? '#3a9b1c' : '#ffffff';
    ctx.beginPath(); ctx.moveTo(cx - r * 0.4, cy + r * 0.8); ctx.lineTo(cx, cy + r * 1.5); ctx.lineTo(cx + r * 0.4, cy + r * 0.8); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = Math.max(2, r * 0.13);
    ctx.strokeStyle = d.pret ? '#1d5a0a' : '#c8772c';
    ctx.stroke();
    if (d.pret) {
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = r * 0.28; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath(); ctx.moveTo(cx - r * 0.45, cy); ctx.lineTo(cx - r * 0.1, cy + r * 0.38); ctx.lineTo(cx + r * 0.48, cy - r * 0.36); ctx.stroke(); ctx.lineCap = 'butt';
    } else { ctx.fillStyle = '#e0701a'; ctx.fillRect(cx - r * 0.14, cy - r * 0.58, r * 0.28, r * 0.72); ctx.fillRect(cx - r * 0.14, cy + r * 0.32, r * 0.28, r * 0.28); }
    cibles.push({ genre: 'service', i: d.i, ...rectCss(cx - Math.max(r, 24 * dpr), cy - Math.max(r, 24 * dpr), cx + Math.max(r, 24 * dpr), cy + r + z) });
  }
  /** Un papillon du jour : il bat des ailes, on le touche pour le connaître. */
  function papillon(s, a, x, y) {
    const z = Z(), t = s.reduit ? 0 : s.temps, taille = Math.max(26 * dpr, z * 0.62), bat = 0.35 + 0.65 * Math.abs(Math.cos(t * 5 + a.phase * 9)), cy = y - z * 0.45 + Math.sin(t * 2 + a.phase * 6) * z * 0.12, l = taille * bat;
    ctx.fillStyle = 'rgba(0, 0, 0, .18)';
    ctx.beginPath(); ctx.ellipse(x, y, z * 0.13 * bat, z * 0.04, 0, 0, Math.PI * 2); ctx.fill();
    image({ f: 's', c: S.nature[a.espece] }, Math.round(x - l / 2), Math.round(cy - taille / 2), Math.round(x + l / 2), Math.round(cy + taille / 2));
    etincelle(x + taille * 0.55, cy - taille * 0.45, z * 0.09, t * 2 + a.phase * 5);
    const r = Math.max(26 * dpr, taille * 0.7);
    cibles.push({ genre: 'papillon', i: a.visiteur, ...rectCss(x - r, cy - r, x + r, cy + r) });
  }
  function etre(s, a, wx, wy, demande = null) {
    const z = Z(), t = s.reduit ? 0 : s.temps;
    let img;
    if (a.genre === 'habitant') {
      const marche = a.etat === 'marche', pas = Math.floor(t * 7 + a.phase * 2) % 2;
      let col = 0;
      if (marche) col = a.charge ? 5 + pas : 1 + pas;
      else if (['travaille', 'coupe'].includes(a.etat)) col = 3 + (Math.floor(t * 4 + a.phase * 2) % 2);
      else if (a.charge) col = 5;
      img = { f: 's', c: S.habitant(demande?.v ?? a.variante, col) };
    } else if (a.genre === 'mouton') img = { f: 's', c: S.mouton[a.etat === 'attend' ? 0 : Math.floor(t * 3 + a.phase * 2) % 2] };
    else if (a.genre === 'poule') img = { f: 's', c: S.poule[Math.floor(t * (a.etat === 'marche' ? 6 : 1.5) + a.phase * 2) % 2] };
    else if (a.genre === 'mouette') img = { f: 's', c: S.mouette[Math.floor(t * 4 + a.phase * 2) % 2] };
    else if (a.genre === 'chat') img = { f: 's', c: S.chat[a.etat === 'marche' ? Math.floor(t * 6 + a.phase * 2) % 2 : 0] };
    else if (a.genre === 'papillon') img = { f: 's', c: S.papillon[Math.floor(t * 7 + a.phase * 2) % 2] };
    else if (a.genre === 'train') img = { f: 's', c: a.face ? S.trainFace : S.train };
    else if (a.vapeur) img = { f: 's', c: S.vapeur };
    else img = { f: 't', c: T.bateaux[a.modele] };
    const x = ((wx - cam.x) * cam.z + cam.l / 2) * dpr, y = ((wy - cam.y) * cam.z + cam.h / 2) * dpr;
    if (x < -z || y < -z || x > toile.width + z || y > toile.height + z) return;
    if (a.espece) return papillon(s, a, x, y);
    const taille = a.genre === 'bateau' ? z * 1.1 : a.genre === 'mouette' ? z * 0.8 : z;
    const balance = a.genre === 'bateau' && !s.reduit ? Math.sin(s.temps * 1.8 + a.p * 9) * z * 0.04 : 0;
    if (!['mouette', 'bateau', 'papillon', 'train'].includes(a.genre)) {
      ctx.fillStyle = 'rgba(0, 0, 0, .22)';
      ctx.beginPath();
      ctx.ellipse(x, y, z * 0.17, z * 0.06, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y + balance));
    if (a.gauche) ctx.scale(-1, 1);
    const haut = a.genre === 'bateau' ? -taille * 0.7 : a.genre === 'train' ? -taille * 0.68 : ['mouette', 'papillon'].includes(a.genre) ? -taille / 2 : -taille * 0.95;
    image(img, Math.round(-taille / 2), Math.round(haut), Math.round(taille / 2), Math.round(haut + taille));
    ctx.restore();
  }
  function dessinerFumee(s) {
    const z = Z();
    // la fumée des cheminées
    for (const f of s.vie.fumees) {
      const p = f.age / 2.6;
      const x = ((f.x + f.derive * p - cam.x) * cam.z + cam.l / 2) * dpr, y = ((f.y - p * 0.9 - cam.y) * cam.z + cam.h / 2) * dpr;
      ctx.fillStyle = `rgba(245, 245, 245, ${0.75 * (1 - p)})`;
      ctx.beginPath();
      ctx.arc(x, y, z * (0.05 + p * 0.1), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---------- Au-dessus des cases : minuteurs, récoltes, choix ----------

  function barre(cx, haut, largeur, p, libelle = '', couleur = '#7bd93d') {
    const z = Z(), h = Math.max(7 * dpr, z * 0.14);
    rondRect(cx - largeur / 2, haut, largeur, h, h / 2);
    ctx.fillStyle = 'rgba(20, 28, 40, .78)';
    ctx.fill();
    rondRect(cx - largeur / 2 + 2 * dpr, haut + 2 * dpr, Math.max(h - 4 * dpr, (largeur - 4 * dpr) * p), h - 4 * dpr, (h - 4 * dpr) / 2);
    ctx.fillStyle = couleur;
    ctx.fill();
    if (libelle) texte(libelle, cx, haut - taillePolice(0.17, 12) * 0.62, taillePolice(0.26, 14));
  }

  /** Une récolte prête : une petite bulle ronde, avec seulement ce qu'on y gagne. La zone à toucher est plus large qu'elle. */
  function bulle(cx, bas, res, temps, reduit) {
    const z = Z(), h = Math.max(32 * dpr, z * 0.46), l = h, marge = Math.max(0, 46 * dpr - h) / 2;
    const flotte = reduit ? 0 : Math.sin(temps * 1.8 + cx * 0.01) * z * 0.03;
    const y = bas - h + flotte;
    ctx.fillStyle = 'rgba(0, 0, 0, .25)';
    rondRect(cx - l / 2, y + 3 * dpr, l, h, h / 2);
    ctx.fill();
    ctx.fillStyle = '#fffaf0';
    rondRect(cx - l / 2, y, l, h, h / 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - h * 0.18, y + h - 1); ctx.lineTo(cx, y + h + h * 0.24); ctx.lineTo(cx + h * 0.18, y + h - 1);
    ctx.fill();
    ctx.lineWidth = Math.max(2, dpr * 1.5);
    ctx.strokeStyle = '#d99a2b';
    rondRect(cx - l / 2, y, l, h, h / 2);
    ctx.stroke();
    const special = { pieces: S.piece, etoiles: S.etoile, savoir: S.fiole, jardin: S.nature.tomate }[res];
    // les tuiles des ressources sont dessinées dans un coin de leur carré : on les agrandit et on les recentre
    const [ex, ey] = CENTRES[res] || [8, 8], ic = h * (special ? 0.76 : 1.02), x0 = Math.round(cx - (ex / 16) * ic), y0 = Math.round(y + h / 2 - (ey / 16) * ic);
    image(special ? { f: 's', c: special } : { f: 't', c: ICONES[res] }, x0, y0, Math.round(x0 + ic), Math.round(y0 + ic));
    return rectCss(cx - l / 2 - marge, y - marge, cx + l / 2 + marge, y + h + marge);
  }

  function dessinerDessus(s) {
    const z = Z();
    for (let n = 0; n < s.ouvertes; n++) {
      const ile = s.E.iles[n], { ox, oy } = origine(ile, n);
      const travaux = [
        ...Object.entries(ile.cases).filter(([, c]) => c.chantier).map(([k, c]) => [k, c.chantier]),
        ...Object.entries(ile.travaux),
      ];
      for (const [k, w] of travaux) {
        if (s.deplacement?.n === n && s.deplacement.de === k) continue;
        const [x, y] = coord(k), cx = (X(ox + x) + X(ox + x + 1)) / 2;
        const p = Math.min(1, Math.max(0, (s.t - w.debut) / (w.fin - w.debut)));
        barre(cx, Y(oy + y) - Math.max(7 * dpr, z * 0.14) - 2 * dpr, z * 0.92, p, s.selection?.n === n && s.selection.cle === k ? '' : duree(w.fin - s.t)); // la case choisie dit déjà son temps, dans son étiquette
      }
      const rech = s.E.science.enCours;
      for (const [k, c] of Object.entries(ile.cases)) {
        if (c.type === 'academie' && rech && !c.chantier && !(s.deplacement?.n === n && s.deplacement.de === k)) { // les savants cherchent : une fine barre bleue, sans un mot
          const [x, y] = coord(k), p = Math.min(1, Math.max(0, (s.t - rech.debut) / Math.max(1, rech.fin - rech.debut)));
          barre((X(ox + x) + X(ox + x + 1)) / 2, Y(oy + y) - Math.max(7 * dpr, z * 0.14) - 2 * dpr, z * 0.92, p, '', '#58b4ff');
        }
        if (c.type === 'potager' && !(s.deplacement?.n === n && s.deplacement.de === k)) { // des plantes mûres attendent au potager
          const mur = c.niveau > 0 && mursAuJardin(s.E, s.t);
          if (mur) { const [x, y] = coord(k); cibles.push({ genre: 'jardin', ...bulle((X(ox + x) + X(ox + x + 1)) / 2, Y(oy + y) + z * 0.12, 'jardin', s.temps, s.reduit) }); }
        }
        if (!BATIMENTS[c.type]?.prod || (s.deplacement?.n === n && s.deplacement.de === k)) continue;
        const [x, y] = coord(k);
        if (!recoltePrete(ile, x, y, s.t)) continue;
        const cx = (X(ox + x) + X(ox + x + 1)) / 2;
        const bas = Y(oy + y) + z * 0.12 - (c.chantier ? z * 0.5 : 0);
        const r = bulle(cx, bas, BATIMENTS[c.type].prod.res, s.temps, s.reduit);
        cibles.push({ genre: 'bulle', n, cle: k, ...r });
      }
    }
  }

  function contourCase(n, k, couleur, epaisseur, tirets = null, remplir = null) {
    const ile = s0.E.iles[n], { ox, oy } = origine(ile, n), [x, y] = coord(k);
    const x0 = X(ox + x), y0 = Y(oy + y), l = X(ox + x + 1) - x0, h = Y(oy + y + 1) - y0, r = Z() * 0.14;
    if (remplir) { ctx.fillStyle = remplir; rondRect(x0 + 1, y0 + 1, l - 2, h - 2, r); ctx.fill(); }
    ctx.setLineDash(tirets ? tirets.map((v) => v * dpr) : []);
    ctx.strokeStyle = couleur;
    ctx.lineWidth = epaisseur * dpr;
    rondRect(x0 + epaisseur * dpr / 2 + 1, y0 + epaisseur * dpr / 2 + 1, l - epaisseur * dpr - 2, h - epaisseur * dpr - 2, r);
    ctx.stroke();
    ctx.setLineDash([]);
    return { x0, y0, l, h };
  }
  function badge(textePastille, cx, cy, meilleur) {
    const t = taillePolice(0.3, 15);
    ctx.font = `700 ${Math.round(t)}px ${POLICE}`;
    const l = ctx.measureText(textePastille).width + t * 0.9, h = t * 1.35;
    ctx.fillStyle = meilleur ? '#ffd23f' : 'rgba(20, 28, 40, .82)';
    rondRect(cx - l / 2, cy - h / 2, l, h, h / 2);
    ctx.fill();
    if (meilleur) { ctx.lineWidth = 2 * dpr; ctx.strokeStyle = '#8a5a00'; ctx.stroke(); }
    ctx.fillStyle = meilleur ? '#3a2600' : '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(textePastille, cx, cy + dpr);
  }

  let s0 = null;
  function dessinerChoix(s) {
    const z = Z();
    // les cases proposées, avec la beauté qu'elles rapportent
    if (s.propositions) {
      const { n, gains, meilleur } = s.propositions;
      // le chiffre n'aide que s'il change d'une case à l'autre ; des cases toutes petites : seulement les meilleures
      const pareil = Math.min(...gains.values()) === meilleur, petites = z < 30 * dpr;
      for (const [k, g] of gains) {
        if (s.fantome && s.fantome.cle === k) continue;
        const r = contourCase(n, k, 'rgba(255, 255, 255, .95)', 2.5, [6, 5], 'rgba(255, 255, 255, .16)');
        if (g && !pareil && (!petites || g === meilleur)) badge(signe(g), r.x0 + r.l / 2, r.y0 + r.h / 2, g === meilleur && g > 0);
      }
    }
    // la case choisie : un contour blanc qui respire
    if (s.selection) {
      const a = s.reduit ? 1 : 0.65 + 0.35 * Math.sin(s.temps * 5);
      contourCase(s.selection.n, s.selection.cle, `rgba(255, 255, 255, ${a})`, 3.5);
    }
    // le bâtiment qu'on pose (ou qu'on déplace)
    if (s.fantome) {
      const f = s.fantome, ile = s.E.iles[f.n], { ox, oy } = origine(ile, f.n), [x, y] = coord(f.cle);
      contourCase(f.n, f.cle, f.valide ? '#7bd93d' : '#ff5a4f', 3.5, null, f.valide ? 'rgba(123, 217, 61, .35)' : 'rgba(255, 90, 79, .35)');
      const flotte = s.reduit ? 0 : -0.06 - Math.abs(Math.sin(s.temps * 3)) * 0.06;
      caseMonde(f.image, ox + x, oy + y, 1, 0.88, flotte);
      if (f.valide && f.gain !== null && f.gain !== undefined) {
        const cx = (X(ox + x) + X(ox + x + 1)) / 2;
        badge(f.gain ? `${signe(f.gain)} beauté` : 'même beauté', cx, Y(oy + y + 1), f.gain > 0);
      }
    }
    // agrandir : les cases d'eau qu'on peut acheter, et celle qu'on a choisie
    if (s.agrandir !== null && s.agrandir !== undefined) {
      const n = s.agrandir, ile = s.E.iles[n];
      const respire = s.reduit ? 0.8 : 0.6 + 0.3 * Math.sin(s.temps * 4);
      for (const k of casesAchetables(ile)) {
        const choisie = s.agrandirChoix === k;
        const r = contourCase(n, k, choisie ? '#ffd23f' : `rgba(255, 255, 255, ${respire})`, choisie ? 4 : 2.5, choisie ? null : [6, 5], choisie ? 'rgba(126, 200, 80, .55)' : 'rgba(255, 255, 255, .14)');
        const cx = r.x0 + r.l / 2, cy = r.y0 + r.h / 2;
        if (choisie) {
          // l'herbe à venir, en transparence
          const [x, y] = coord(k), { ox, oy } = origine(ile, n);
          caseMonde({ f: 't', c: T.herbe }, ox + x, oy + y, 1, 0.7); // le prix est dans le bandeau, en haut
        } else {
          // un petit « + » au milieu
          const t2 = Math.max(16 * dpr, z * 0.34);
          ctx.fillStyle = 'rgba(20, 28, 40, .55)';
          ctx.beginPath(); ctx.arc(cx, cy, t2 * 0.62, 0, Math.PI * 2); ctx.fill();
          texte('+', cx, cy + dpr, t2);
        }
      }
    }
    // la flèche du guide
    if (s.guide) {
      const g = s.guide, ile = s.E.iles[g.n], { ox, oy } = origine(ile, g.n), [x, y] = coord(g.cle);
      const cx = (X(ox + x) + X(ox + x + 1)) / 2, haut = Y(oy + y);
      const saut = s.reduit ? 0 : Math.abs(Math.sin(s.temps * 4)) * z * 0.22;
      contourCase(g.n, g.cle, '#ffd23f', 3.5, [8, 6]);
      fleche(cx, haut - z * 0.15 - saut, Math.max(26 * dpr, z * 0.55));
    }
  }
  function fleche(cx, pointe, t) {
    ctx.beginPath();
    ctx.moveTo(cx, pointe);
    ctx.lineTo(cx - t * 0.45, pointe - t * 0.5);
    ctx.lineTo(cx - t * 0.18, pointe - t * 0.5);
    ctx.lineTo(cx - t * 0.18, pointe - t);
    ctx.lineTo(cx + t * 0.18, pointe - t);
    ctx.lineTo(cx + t * 0.18, pointe - t * 0.5);
    ctx.lineTo(cx + t * 0.45, pointe - t * 0.5);
    ctx.closePath();
    ctx.fillStyle = '#ffd23f';
    ctx.fill();
    ctx.lineWidth = Math.max(2, t * 0.08);
    ctx.strokeStyle = '#7a4a00';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  // ---------- Effets : textes qui s'envolent, particules ----------

  function dessinerEffets(s) {
    const z = Z();
    effets.particules = effets.particules.filter((p) => s.temps - p.debut < p.vie);
    for (const p of effets.particules) {
      const age = s.temps - p.debut, q = age / p.vie;
      const wx = p.x + p.vx * age, wy = p.y + p.vy * age + p.g * age * age;
      const x = ((wx - cam.x) * cam.z + cam.l / 2) * dpr, y = ((wy - cam.y) * cam.z + cam.h / 2) * dpr;
      ctx.globalAlpha = 1 - q * q;
      ctx.fillStyle = p.couleur;
      if (p.forme === 'etoile') etincelle(x, y, p.taille * z, age * 8);
      else { ctx.beginPath(); ctx.arc(x, y, p.taille * z * (p.grandit ? 0.6 + q : 1), 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
    effets.textes = effets.textes.filter((t) => s.temps - t.debut < 1.6);
    for (const t of effets.textes) {
      const q = (s.temps - t.debut) / 1.6;
      const x = ((t.x - cam.x) * cam.z + cam.l / 2) * dpr, y = ((t.y - q * 1.1 - cam.y) * cam.z + cam.h / 2) * dpr;
      ctx.globalAlpha = q < 0.75 ? 1 : 1 - (q - 0.75) / 0.25;
      texte(t.texte, x, y, taillePolice(0.34, 17), { couleur: t.couleur });
      ctx.globalAlpha = 1;
    }
  }

  /** L'ombre de grands nuages qui passent lentement : le monde respire. (Une seule tache peinte, puis étirée.) */
  const tache = document.createElement('canvas');
  tache.width = tache.height = 128;
  {
    const gt = tache.getContext('2d'), g = gt.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(10, 30, 60, .13)');
    g.addColorStop(0.6, 'rgba(10, 30, 60, .07)');
    g.addColorStop(1, 'rgba(10, 30, 60, 0)');
    gt.fillStyle = g;
    gt.fillRect(0, 0, 128, 128);
  }
  function ombresNuages(temps, rects) {
    const x0 = Math.min(...rects.map((r) => r.x0)) - 12, x1 = Math.max(...rects.map((r) => r.x1)) + 12;
    const y0 = Math.min(...rects.map((r) => r.y0)), y1 = Math.max(...rects.map((r) => r.y1));
    const z = Z();
    ctx.imageSmoothingEnabled = true;
    for (let i = 0; i < 3; i++) {
      const largeur = x1 - x0, wx = x0 + ((temps * 0.12 + i * largeur / 3 + i * 7.3) % largeur);
      const wy = y0 + ((i * 0.37 + 0.2) % 1) * (y1 - y0) + Math.sin(temps * 0.05 + i) * 1.5;
      const cx = ((wx - cam.x) * cam.z + cam.l / 2) * dpr, cy = ((wy - cam.y) * cam.z + cam.h / 2) * dpr;
      const r = z * (3.2 + i * 0.8);
      ctx.drawImage(tache, cx - r * 1.5, cy - r * 0.8, r * 3, r * 1.6);
    }
    ctx.imageSmoothingEnabled = false;
  }

  // ---------- Le temps qu'il fait, et le soir ----------

  /** Flocons en hiver, pétales au printemps, feuilles en automne : quelques-uns, au gré du vent. */
  function meteo(s) {
    if (s.fete) return effetFete(s);
    if (s.ciel.id === 'pluie' || s.ciel.id === 'neige') return;
    const style = { hiver: { n: 46, c: ['#ffffff', '#ffffff'], v: 0.07, t: 2.4 }, printemps: { n: 10, c: ['#ffc7dd', '#fff0f6'], v: 0.05, t: 3 }, automne: { n: 9, c: ['#e39a35', '#c4672a'], v: 0.06, t: 3.6 } }[tenue.saison];
    if (!style || s.reduit) return;
    const l = toile.width, h = toile.height;
    for (let i = 0; i < style.n; i++) {
      const a = hash(i, 11), b = hash(i, 23), v = style.v * (0.6 + b * 0.8);
      const x = ((a + Math.sin(s.temps * 0.5 + i) * 0.015 + s.temps * v * 0.35) % 1) * l, y = ((b + s.temps * v) % 1) * h;
      const t = Math.round(style.t * dpr * (0.6 + a * 0.7));
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = style.c[i % 2];
      ctx.fillRect(Math.round(x), Math.round(y), t, tenue.saison === 'hiver' ? t : Math.max(dpr, Math.round(t * (0.5 + 0.5 * Math.abs(Math.sin(s.temps * 2 + i))))));
    }
    ctx.globalAlpha = 1;
  }

  /** Les fêtes : de petits dessins qui flottent (cœurs, notes, muguet…), ou des feux d'artifice. Discrets : jamais plus de vingt. */
  const PETITS = {
    coeur: ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'], note: ['..####', '..#..#', '..#..#', '..#..#', '###.##', '##..##'],
    petale: ['.##', '###', '##.'], clochette: ['..#..', '.###.', '.###.', '#####', '#.#.#'], flocon: ['.#.', '###', '.#.'], point: ['#'], braise: ['.#.', '###', '###', '.#.'],
  };
  const FETES = {
    coeurs: { n: 14, f: ['coeur'], c: ['#ff6b81', '#ffb3c6', '#ffffff'], v: -0.035 },
    petales: { n: 18, f: ['petale'], c: ['#ffc7dd', '#fff0f6', '#ffe28a'], v: 0.045 },
    muguet: { n: 14, f: ['clochette', 'petale'], c: ['#ffffff', '#d8f5b8'], v: 0.04 },
    notes: { n: 13, f: ['note'], c: ['#ffffff', '#ffe066', '#a9d8ff', '#ffb3c6'], v: -0.04 },
    lueurs: { n: 16, f: ['braise', 'point'], c: ['#ffb03b', '#b98af0', '#8fd05a'], v: -0.03, pulse: true },
    neige: { n: 40, f: ['point', 'point', 'flocon'], c: ['#ffffff', '#ffffff', '#ffffff', '#ffe9a6'], v: 0.06 },
  };
  const petits = new Map(); // forme et couleur → un petit canvas
  function petit(forme, couleur) {
    const k = forme + couleur;
    if (!petits.has(k)) {
      const d = PETITS[forme], t = document.createElement('canvas');
      t.width = d[0].length; t.height = d.length;
      const g = t.getContext('2d');
      g.fillStyle = couleur;
      d.forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') g.fillRect(x, y, 1, 1); }));
      petits.set(k, t);
    }
    return petits.get(k);
  }
  function effetFete(s) {
    if (s.reduit) return;
    const l = toile.width, h = toile.height;
    if (s.fete === 'feux' || s.fete === 'tricolore') return feux(s, s.fete === 'tricolore' ? ['#5b8be6', '#ffffff', '#ff5a4f'] : ['#ffe066', '#ff8fb0', '#8fe0ff', '#b8f08a', '#ffffff']);
    const f = FETES[s.fete];
    if (!f) return;
    for (let i = 0; i < f.n; i++) {
      const a = hash(i, 11), b = hash(i, 23), v = f.v * (0.6 + b * 0.8), im = petit(f.f[i % f.f.length], f.c[i % f.c.length]);
      const x = ((a + Math.sin(s.temps * 0.5 + i) * 0.02 + s.temps * 0.006 + 1) % 1) * l, y = (((b + s.temps * v) % 1) + 1) % 1, e = Math.max(1, Math.round(dpr * (im.width > 1 ? 1.6 + a : 2 + a * 2)));
      ctx.globalAlpha = (f.pulse ? 0.45 + 0.45 * Math.sin(s.temps * 2 + i * 1.7) : 0.88) * Math.min(1, y * 9, (1 - y) * 9); // ils naissent et s'effacent en douceur
      ctx.drawImage(im, Math.round(x), Math.round(y * h), im.width * e, im.height * e);
    }
    ctx.globalAlpha = 1;
  }
  /** Une fusée toutes les deux secondes et demie, en haut de l'écran : elle monte, elle s'ouvre, elle retombe. */
  function feux(s, couleurs) {
    const RYTHME = 2.5, VIE = 2.9, l = toile.width, h = toile.height, n = Math.floor(s.temps / RYTHME), t = Math.max(1, Math.round(dpr * 2.4));
    for (const k of [n, n - 1]) {
      if (k < 0) continue;
      const age = s.temps - k * RYTHME, cx = (0.15 + 0.7 * hash(k, 5)) * l, cy = (0.16 + 0.26 * hash(k, 9)) * h, r = Math.min(l, h) * (0.13 + 0.07 * hash(k, 3));
      if (age < 0.6) { // elle monte
        const q = age / 0.6;
        ctx.fillStyle = '#fff3b0';
        for (let j = 0; j < 4; j++) { ctx.globalAlpha = 0.9 - j * 0.22; ctx.fillRect(Math.round(cx), Math.round(h * 0.62 + (cy - h * 0.62) * Math.sqrt(Math.max(0, q - j * 0.05))), t, t); }
        continue;
      }
      const q = (age - 0.6) / (VIE - 0.6);
      if (q >= 1) continue;
      const ouvert = 1 - (1 - q) ** 3;
      for (let i = 0; i < 33; i++) {
        const rang = i % 3, ang = (i / 33) * Math.PI * 2 + rang * 0.3, d = r * ouvert * (1 - rang * 0.3);
        ctx.globalAlpha = (1 - q) * (q > 0.45 && (i + Math.floor(s.temps * 14)) % 3 === 0 ? 0.35 : 0.95);
        ctx.fillStyle = couleurs[(rang + k) % couleurs.length];
        ctx.fillRect(Math.round(cx + Math.cos(ang) * d), Math.round(cy + Math.sin(ang) * d + r * 0.45 * q * q), t, t);
      }
    }
    ctx.globalAlpha = 1;
  }

  /** Une lueur ronde (peinte une fois, puis étirée). */
  const lueur = document.createElement('canvas');
  lueur.width = lueur.height = 64;
  {
    const gl = lueur.getContext('2d'), g = gl.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255, 226, 140, .75)');
    g.addColorStop(0.45, 'rgba(255, 200, 100, .28)');
    g.addColorStop(1, 'rgba(255, 190, 90, 0)');
    gl.fillStyle = g;
    gl.fillRect(0, 0, 64, 64);
  }
  const LUEURS = { lampadaire: [0.85, 0.35], maison: [0.6, 0.7], hameau: [0.5, 0.7], village: [0.9, 0.6], chateau: [0.8, 0.5], salon: [0.8, 0.6], bibliotheque: [0.7, 0.6], club: [0.7, 0.6], souvenirs: [0.7, 0.6], pagode: [0.9, 0.6], theatre: [0.9, 0.5], marche: [0.7, 0.6], chapelle: [0.6, 0.5], port: [0.6, 0.6], ferme: [0.6, 0.7], noel: [0.7, 0.5], kiosque: [0.7, 0.5],
    academie: [0.8, 0.6], forge: [0.8, 0.7], serre: [0.8, 0.6], manufacture: [1, 0.5], gare: [0.9, 0.5], centrale: [0.8, 0.5], cinema: [1.2, 0.5], planetarium: [0.9, 0.4], fusee: [1, 0.4], reverbere: [1.3, 0.3], auto: [0.5, 0.6], antenne: [0.5, 0.1], bulle: [0.9, 0.5], feu: [1.3, 0.55], lanternes: [1.3, 0.4], manege: [1, 0.5], roue: [1.1, 0.45], minuscule: [1, 0.15], etoiles: [1.1, 0.4], horloge: [0.6, 0.3], musee: [0.9, 0.5], lampions: [1, 0.35], chaudron: [0.7, 0.8], traineau: [0.5, 0.5], painepices: [0.7, 0.6], cheminee: [0.9, 0.7], bouleneige: [0.7, 0.5], trainnoel: [0.5, 0.4], fusees: [0.5, 0.3], fantome: [0.6, 0.5] };
  function dessinerNuit(s) {
    const q = s.nuit;
    if (q > 0) {
      ctx.fillStyle = `rgba(24, 28, 92, ${0.34 * q})`;
      ctx.fillRect(0, 0, toile.width, toile.height);
      ctx.globalCompositeOperation = 'lighter';
      ctx.imageSmoothingEnabled = true;
      ctx.globalAlpha = q * 0.8;
      const z = Z();
      for (let n = 0; n < s.ouvertes; n++) {
        const ile = s.E.iles[n], { ox, oy } = origine(ile, n);
        for (const k in ile.cases) {
          const c = ile.cases[k], l = c.niveau > 0 && LUEURS[c.type];
          if (!l) continue;
          const [x, y] = coord(k), r = l[0] * z * 1.25, cx = X(ox + x + 0.5 + (auBord(ile, x, y)?.dx || 0) / 16), cy = Y(oy + y + l[1]);
          if (cx > -r && cy > -r && cx < toile.width + r && cy < toile.height + r) ctx.drawImage(lueur, cx - r, cy - r, r * 2, r * 2);
        }
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.imageSmoothingEnabled = false;
    }
    if (s.phare >= 7) faisceau(s, 0.35 + 0.65 * q);
  }
  /** Le Grand Phare est rallumé : son faisceau balaie la mer. */
  function faisceau(s, force) {
    const z = Z(), cx = X(ROCHER.x + 2), cy = Y(ROCHER.y + 1.75) - z * 3.35, a = s.reduit ? 0.3 : s.temps * 0.35, long = z * (s.phare >= 9 ? 24 : 15), blanc = s.phare >= 9 ? '226, 244, 255' : '255, 236, 160';
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const sens of [0, Math.PI]) {
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, long);
      g.addColorStop(0, `rgba(${blanc}, ${0.42 * force})`);
      g.addColorStop(1, `rgba(${blanc}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, long, a + sens - 0.12, a + sens + 0.12);
      ctx.closePath();
      ctx.fill();
    }
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(lueur, cx - z * 1.4, cy - z * 1.4, z * 2.8, z * 2.8);
    ctx.restore();
  }

  // ---------- Une image complète ----------

  /**
   * @param s { E, cam, t (heure), temps (secondes, pour les animations), ouvertes, vie, reduit,
   *            selection {n, cle}, propositions {n, gains: Map, meilleur}, fantome {n, cle, image, valide, gain},
   *            deplacement {n, de}, agrandir (n | null), agrandirChoix (cle | null), guide {n, cle},
   *            ciel { id, force } (meteo.js), arcVu, voeuFait, demandes [{ rang, i, v, pret }] (services.js),
   *            saison, nuit (0 à 1), fete (l'effet de la fête en cours, ou null), phare (étape 0 à 10), appelPhare }
   */
  function dessiner(s) {
    s0 = s;
    cam = s.cam;
    cibles = [];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.imageSmoothingEnabled = false;
    tenue = planches.tenue(s.saison);
    if (!tenue) { ctx.fillStyle = mer; ctx.fillRect(0, 0, toile.width, toile.height); return; }
    disposer(s.E);
    const rects = s.E.iles.map((ile, n) => rectIle(ile, n));
    dessinerMer(s.reduit ? 0 : s.temps, [...rects, { x0: ROCHER.x - 1, y0: ROCHER.y - 1, x1: ROCHER.x + ROCHER.l + 1, y1: ROCHER.y + ROCHER.h + 1 }]);
    ciel.fond(s);
    const liste = [], dessus = [];
    s.E.iles.forEach((ile, n) => {
      const { ox, oy } = origine(ile, n);
      dessinerSol(ile, n, ox, oy, s, s.deplacement?.n === n ? s.deplacement.de : null);
      listerCases(s, n, liste);
    });
    dessinerSol(ILOT, 9, ROCHER.x, ROCHER.y, s);
    liste.push({ y: ROCHER.y + 1.6, f: () => dessinerPhare(s) });
    listerEtres(s, liste, dessus);
    liste.sort((a, b) => a.y - b.y);
    for (const x of liste) x.f();
    dessinerFumee(s);
    for (const x of dessus) x.f();
    dessinerNuit(s);
    ciel.voiles(s);
    dessinerDecollage(s);
    if (s.E.tresor && s.E.tresor.n < s.ouvertes) bouteille(s, s.E.iles[s.E.tresor.n], s.E.tresor.n);
    dessinerDessus(s);
    dessinerChoix(s);
    dessinerEffets(s);
    if (!s.reduit) ombresNuages(s.temps, rects);
    meteo(s);
    ciel.devant(s);
    for (let n = s.ouvertes; n < s.E.iles.length; n++) dessinerNuages(s, n);
    for (const [n, debut] of effets.devoiles) { if (s.temps - debut < 2.2) dessinerNuages(s, n); else effets.devoiles.delete(n); }
  }

  return {
    pret,
    dimensionner,
    dessiner,
    get cibles() { return cibles; },
    /** Fait « sauter » une case : 'pose', 'fini', 'retire', 'terre', 'choisi'. */
    pop(n, k, genre, temps, delai = 0) { effets.pops.set(`${n}:${k}`, { genre, debut: temps + delai }); },
    texte(x, y, t, temps, couleur = '#ffffff') { effets.textes.push({ x, y, texte: t, debut: temps, couleur }); },
    /** Une gerbe de particules au centre d'une case (coordonnées du monde). */
    gerbe(x, y, genre, temps) {
      const presets = {
        poussiere: { n: 14, couleurs: ['#e8d8b8', '#c9b48c', '#ffffff'], v: 1.2, g: -0.2, taille: 0.09, vie: 0.9, grandit: true },
        feuilles: { n: 12, couleurs: ['#3fa34d', '#7bd93d', '#2a6e2a'], v: 1.6, g: 1.4, taille: 0.06, vie: 1 },
        cailloux: { n: 10, couleurs: ['#8a8f86', '#b7bcae', '#6f7468'], v: 1.6, g: 2.2, taille: 0.06, vie: 0.8 },
        eau: { n: 16, couleurs: ['#ffffff', '#a9c8ff', '#dbe8ff'], v: 1.8, g: 2.4, taille: 0.06, vie: 0.8 },
        etoiles: { n: 10, couleurs: ['#ffe066', '#fff3b0'], v: 1.4, g: 0.4, taille: 0.16, vie: 1.1, forme: 'etoile' },
        confettis: { n: 30, couleurs: ['#ff5a4f', '#ffd23f', '#7bd93d', '#4fa3ff', '#d36bff'], v: 2.6, g: 2.4, taille: 0.06, vie: 1.6 },
      };
      const p = presets[genre];
      for (let i = 0; i < p.n; i++) {
        const ang = Math.random() * Math.PI * 2, v = p.v * (0.4 + Math.random() * 0.6);
        effets.particules.push({ x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v - p.v * 0.6, g: p.g, couleur: p.couleurs[i % p.couleurs.length], taille: p.taille * (0.6 + Math.random() * 0.8), vie: p.vie * (0.7 + Math.random() * 0.5), debut: temps, forme: p.forme, grandit: p.grandit });
      }
    },
    /** Trois, deux, un… la fusée de la case k décolle. */
    decollage(n, k, temps) { effets.decollage = { n, cle: k, debut: temps }; },
    /** Les nuages d'une île nouvellement découverte s'écartent. */
    devoiler(n, temps) { effets.devoiles.set(n, temps); },
  };
}
