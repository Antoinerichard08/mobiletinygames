// Bulles : jeu de tir de bonbons. Règles dans moteur.js, niveaux générés (et vérifiés) par generateur.js,
// dessin des bonbons dans rendu.js.
// Visée libre : on pose le doigt où l'on veut envoyer la bulle, une ligne pointillée montre le début du chemin
// (de plus en plus courte au fil des niveaux), on lève le doigt : elle part, et ne se cale dans sa case qu'en arrivant.
// Ce qui tombe atterrit dans cinq bocaux (× 3 sur les bords) ; un ricochet réussi vaut × 1,5 ; cinq tirs réussis
// d'affilée dorent les bocaux (× 2 pendant trois tirs). Petits sons dans sons.js.
// L'animation ne tourne que lorsque quelque chose bouge.
//
// L'écran : le jeu prend toute la place. Les bulles restantes et la jauge de bonus sont dessinées sur le lanceur ;
// le score et les étoiles n'apparaissent, dans un ruban en haut, qu'aux grands moments (montrerMoment).
import { $, chargerStyle, pluriel } from '../../core/outils.js';
import { lire, ecrire } from '../../core/stockage.js';
import { demander } from '../../core/dialogue.js';
import { recompenser } from '../../core/partie.js';
import { texteBonus } from '../../core/resultat.js';
import { revenir } from '../../core/navigation.js';
import { creerTravailleur } from '../../core/travail.js';
import { laisserArriver } from '../../core/doigt.js';
import { retourFerme } from '../../core/retour.js';
import { animer, attendre, mouvementReduit, COURBE_REBOND } from '../../core/mouvement.js';
import { solde, depenserEtoiles } from '../../core/etoiles.js';
import { modeDev } from '../../core/config.js';
import {
  LARGEUR, SQ, RANGEES_MAX, DEPART, ANGLE_MIN, ANGLE_MAX, centre, cloner, cases, trajectoire, resoudre, reussi,
  debordement, couleursPresentes, nbPoussins, points, charge, SEUIL_BONUS, reussite, multiplicateur, BONUS_RESTE,
  nbFruits, changerCameleons, reglerDepart, DEPART_Y, BOCAUX, bocalDe, pointsChute, SERIE_OR, TIRS_OR, descendre, rangeesPlafond,
} from './moteur.js';
import { genererNiveau, meilleurCoup, etoilesNiveau, niveauPourDefi } from './generateur.js';
import { PALETTE, dessinerBulle, dessinerPoussin, fabriquerFond, reglerSymboles } from './rendu.js';
import { ICONES } from '../../core/icones.js';
import { son, reglerSons, reveillerSons } from './sons.js';

chargerStyle(new URL('./bulles.css', import.meta.url));

const usine = creerTravailleur(new URL('./generateur-worker.js', import.meta.url), (d) => (d.genre === 'niveau'
  ? { niveau: genererNiveau(d.n) }
  : { coup: meilleurCoup(d.plateau, d.courante, d.suivante, d.objectif) }));

const SOUS_LANCEUR = 4.1; // la place du lanceur et des bocaux, sous le point de départ
const HAUTEUR_MIN = DEPART_Y + SOUS_LANCEUR;
const PLUS_BAS = 7; // sur un écran haut, le lanceur descend d'autant (au plus)
let HAUTEUR = HAUTEUR_MIN; // hauteur du terrain, en unités (les bocaux tout en bas)
let BOCAL_Y = DEPART_Y + 2.5; // le haut des bocaux
const VITESSE = 0.05; // unités par milliseconde
const TIRS_OFFERTS = 5;
const OBJECTIFS = { vider: 'Videz le plateau', liberer: 'Libérez les poussins', cueillir: 'Faites tomber les cerises' };
const BONUS = {
  bombe: { nom: 'Bombe', prix: 3, aide: 'Elle fait sauter tout ce qui l’entoure.' },
  arc: { nom: 'Arc-en-ciel', court: 'Arc', prix: 3, aide: 'Elle prend la couleur du plus grand groupe touché.' },
  feu: { nom: 'Boule de feu', court: 'Feu', prix: 4, aide: 'Elle traverse tout jusqu’en haut.' },
};
const ETOILE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.8 6 6.5.7-4.9 4.4 1.4 6.4L12 16.9 6.2 20.1l1.4-6.4L2.7 9.3l6.5-.7z"/></svg>';

let racine = null;
let options = {};
let S = null; // partie en cours (sauvegardée)
let profil = null; // { niveauMax, etoiles: {n}, scores: {n}, symboles }
let toile = null, ctx = null, echelle = 20, dpr = 1, fond = null;
let enCours = false; // une bulle vole ou des effets se jouent
let visee = null;
let conseil = null;
let effets = [];
let volante = null;
let anim = null, dernier = 0;
let prochain = null;
let dejaFabrique = null; // le dernier niveau fabriqué, pour rejouer sans attendre
let surRedim = null;
let observateur = null; // surveille la hauteur des commandes (styles chargés, texte agrandi…)
let origine = { x: 0, y: 0 }; // le coin du terrain dans l'écran, en pixels
let partie = 0; // change à chaque niveau lancé et quand on quitte : ce qui attendait encore est oublié
let finMoment = 0; // le ruban du score se referme
let impact = null; // { x, y, t0 } : la bulle vient de se poser, ses voisines tremblent comme de la gelée
let eclatsBocaux = []; // l'heure du dernier bonbon tombé dans chaque bocal (il s'illumine)
let descente = null; // { t0 } : le plafond vient de descendre (le plateau glisse doucement)
const DUREE_DESCENTE = 480;

// ---------- Hasard reproductible (pour qu'« Annuler » redonne les mêmes bulles) ----------
function hasard() {
  S.graine = (S.graine + 0x6d2b79f5) >>> 0;
  let t = S.graine;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
function nouvelleCouleur() {
  const cs = couleursPresentes(S.plateau);
  return cs.length ? { k: cs[Math.floor(hasard() * cs.length)] } : { k: 0 };
}

// ---------- Sauvegarde ----------
const clePartie = () => (options.defi ? `bulles.defi.${options.defi.id}` : 'bulles.partie');
function charger() {
  profil = { niveauMax: 1, etoiles: {}, scores: {}, symboles: true, sons: true, viseeLongue: false, ...lire('bulles', {}) };
  profil.scores ||= {};
  reglerSymboles(profil.symboles !== false);
  reglerSons(profil.sons !== false);
  const p = lire(clePartie(), null);
  S = p && p.plateau && !p.fini && p.paliers ? p : null; // (une partie de l'ancienne version est ignorée)
}
const sauver = () => { ecrire('bulles', profil); if (S) ecrire(clePartie(), S); };
const dire = (t) => { const el = $('#bl-status', racine); if (el) el.innerHTML = t || ''; };
const numeroDuDefi = () => niveauPourDefi(options.defi.niveau, options.defi.numero);

// ---------- Niveaux ----------

function preparer(n) {
  if (dejaFabrique?.n === n) return Promise.resolve(dejaFabrique.niveau);
  if (prochain?.n === n) return prochain.promesse;
  const promesse = usine.calculer({ genre: 'niveau', n }).then((r) => r.niveau);
  prochain = { n, promesse };
  return promesse;
}

async function commencer(n) {
  const ici = ++partie;
  fermerPanneaux();
  enCours = true;
  effets = [];
  volante = null;
  dire('');
  $('#bl-chargement', racine).hidden = false;
  const niveau = await preparer(n);
  if (prochain?.n === n) prochain = null;
  dejaFabrique = { n, niveau };
  if (ici !== partie) return;
  $('#bl-chargement', racine).hidden = true;
  S = {
    n, plateau: cloner(niveau.plateau), objectif: niveau.objectif, tirs: niveau.tirs, paliers: niveau.paliers,
    utilises: 0, score: 0, jauge: 0, bonus: 0, serie: 0, offerts: false, graine: (n * 2654435761) >>> 0, historique: [],
    indices: 0, annulations: 0, poussinsDepart: nbPoussins(niveau.plateau), fruitsDepart: nbFruits(niveau.plateau), reserve: null, or: 0,
    plafond: niveau.plafond || 0, avantDescente: niveau.plafond || 0,
  };
  S.courante = nouvelleCouleur();
  S.suivante = nouvelleCouleur();
  sauver();
  enCours = false;
  peindreFond();
  dessinerHud();
  dessiner();
  if (!options.defi) preparer(n + 1); // le suivant se prépare pendant qu'on joue
  const premier = n === 1 && !options.defi && !profil.scores[1];
  await panneauDebut(premier);
  if (ici !== partie) return;
  montrerMoment('', 2200); // on montre une fois où sont les étoiles
  dire(premier ? 'Posez le doigt sur le jeu pour viser, levez-le pour tirer.' : '');
}

// ---------- Dessin ----------

const px = (u) => u * echelle;

/** Le terrain prend toute la place entre le haut de l'écran et les bonus (à l'horizontale : toute la hauteur, au milieu). */
function mesurer() {
  const scene = $('.bl-scene', racine), L = scene.clientWidth || 360, H = scene.clientHeight || 640;
  const paysage = L > H * 1.1;
  const haut = paysage ? 6 : $('.bl-haut', racine).offsetHeight, bas = paysage ? 6 : $('.bl-bas', racine).offsetHeight;
  const dispo = H - haut - bas;
  const e = Math.max(8, Math.min(L / LARGEUR, 640 / LARGEUR, dispo / HAUTEUR_MIN, paysage ? (L - 300) / LARGEUR : Infinity));
  const plus = Math.max(0, Math.min(PLUS_BAS, dispo / e - HAUTEUR_MIN));
  return { L, H, e, plus, x: Math.round((L - LARGEUR * e) / 2), y: Math.round(haut + (dispo - (HAUTEUR_MIN + plus) * e) * 0.45), paysage };
}
/** Recalcule le terrain si la place a changé. */
function ajuster() {
  if (!racine || !toile) return;
  const m = mesurer();
  if (Math.abs(m.e - echelle) < 0.05 && m.x === origine.x && m.y === origine.y && parseFloat(toile.style.height) === m.H) return;
  dimensionner();
  dessiner();
}

function dimensionner() {
  const m = mesurer();
  echelle = m.e;
  origine = { x: m.x, y: m.y };
  if (!volante) reglerDepart(DEPART_Y + m.plus);
  HAUTEUR = DEPART.y + SOUS_LANCEUR;
  BOCAL_Y = DEPART.y + 2.5;
  dpr = Math.min(2, window.devicePixelRatio || 1);
  toile.style.width = `${m.L}px`;
  toile.style.height = `${m.H}px`;
  toile.width = Math.round(m.L * dpr);
  toile.height = Math.round(m.H * dpr);
  const scene = $('.bl-scene', racine);
  scene.classList.toggle('paysage', m.paysage);
  scene.style.setProperty('--bl-cote', `${m.x}px`);
  scene.style.setProperty('--bl-message', `${m.H - m.y - px(DEPART.y - 3.6)}px`);
  peindreFond();
}
/** Le décor change tous les 10 niveaux (ou tous les 10 jours, sur la route). */
function peindreFond() {
  const n = options.defi?.numero || S?.n || 1;
  fond = fabriquerFond(toile.width / dpr, toile.height / dpr, dpr, Math.floor((n - 1) / 10), { x: origine.x, l: px(LARGEUR), y: origine.y, h: px(HAUTEUR) });
}

function dessinerLanceur(t) {
  const x = px(DEPART.x), y = px(DEPART.y);
  // le socle : un nid doré, et autour la jauge qui se remplit jusqu'au prochain bonus offert
  ctx.beginPath();
  ctx.ellipse(x, y + px(1.35), px(2.1), px(0.5), 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(20, 10, 60, .28)';
  ctx.fill();
  const g = ctx.createLinearGradient(x, y - px(1.9), x, y + px(1.9));
  g.addColorStop(0, '#FFF6CF'); g.addColorStop(0.5, '#FFD04A'); g.addColorStop(1, '#E08E12');
  ctx.beginPath();
  ctx.arc(x, y, px(1.75), 0, Math.PI * 2);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, px(1.32), 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(70, 35, 120, .85)';
  ctx.fill();
  const plein = S ? Math.min(1, S.jauge / SEUIL_BONUS) : 0;
  if (plein > 0) {
    ctx.beginPath();
    ctx.arc(x, y, px(1.54), -Math.PI / 2, -Math.PI / 2 + plein * Math.PI * 2);
    ctx.strokeStyle = '#FF4F9A';
    ctx.lineWidth = px(0.3);
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.lineCap = 'butt';
  }
  // la pointe qui montre où l'on vise
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-(visee?.angle ?? Math.PI / 2) + Math.PI / 2);
  ctx.beginPath();
  ctx.moveTo(-px(0.62), -px(1.68)); ctx.quadraticCurveTo(0, -px(1.95), px(0.62), -px(1.68)); ctx.lineTo(0, -px(2.65));
  ctx.closePath();
  ctx.fillStyle = '#FFE58A';
  ctx.fill();
  ctx.restore();
  if (S && !volante) {
    if (S.courante.tir) {
      ctx.beginPath();
      ctx.arc(x, y, px(1.45 + 0.15 * Math.sin(t / 200)), 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 230, 90, .45)';
      ctx.fill();
    }
    dessinerBulle(ctx, x, y, px(1), S.courante, t, dpr);
  }
  if (!S) return;
  // à gauche, la bulle suivante (on la touche pour échanger) ; à droite, combien il en reste
  const gx = px(DEPART.x - 5.6), dx = px(DEPART.x + 5.6), cy = px(DEPART.y + 0.35), restantes = Math.max(0, S.tirs - S.utilises), peu = restantes <= 3;
  const rond = (cx, remplir) => {
    ctx.beginPath(); ctx.arc(cx, cy, px(1.32), 0, Math.PI * 2);
    ctx.fillStyle = remplir; ctx.fill();
    ctx.lineWidth = px(0.17); ctx.strokeStyle = 'rgba(255, 255, 255, .92)'; ctx.stroke();
  };
  rond(gx, 'rgba(40, 20, 90, .45)');
  dessinerBulle(ctx, gx, cy, px(0.86), S.suivante, t, dpr);
  rond(dx, peu ? '#E23B4E' : 'rgba(40, 20, 90, .62)');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.font = `700 ${px(restantes > 99 ? 1.15 : 1.5)}px "Atkinson Hyperlegible", sans-serif`;
  ctx.fillText(restantes, dx, cy + px(0.08));
  // les petites flèches de l'échange
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = px(0.19);
  ctx.lineCap = 'round';
  const fx = px(DEPART.x - 3.3), r = px(0.62);
  for (const [a, sens] of [[Math.PI * 1.1, 1], [Math.PI * 0.1, 1]]) {
    ctx.beginPath(); ctx.arc(fx, cy, r, a, a + Math.PI * 0.72); ctx.stroke();
    const f = a + Math.PI * 0.72 * sens, ex = fx + Math.cos(f) * r, ey = cy + Math.sin(f) * r;
    ctx.beginPath(); ctx.moveTo(ex + Math.cos(f) * px(0.3), ey + Math.sin(f) * px(0.3) - px(0.05)); ctx.lineTo(ex, ey); ctx.lineTo(ex - Math.cos(f) * px(0.32), ey - Math.sin(f) * px(0.32) - px(0.05) * Math.sign(Math.cos(f))); ctx.stroke();
  }
  ctx.lineCap = 'butt';
}

/** Longueur de la ligne de visée (unités) : complète au début, puis de plus en plus courte. */
function longueurGuide() {
  if (profil.viseeLongue) return Infinity;
  const recul = DEPART.y - DEPART_Y; // le lanceur est plus bas : la ligne s'allonge d'autant
  if (options.defi) return recul + ({ facile: 16, moyen: 11, difficile: 8 }[options.defi.niveau] || 11);
  return S.n <= 3 ? Infinity : recul + (S.n <= 10 ? 16 : S.n <= 25 ? 12 : 9);
}

/**
 * La ligne de visée : des points qui avancent le long du chemin, jusqu'au contact (la case où la bulle se calera
 * n'est pas montrée) et pas plus loin que longueurGuide(). L'indice (`complet`) montre tout, case comprise.
 */
function dessinerGuide(angle, t, couleur = 'rgba(255,255,255,.95)', complet = false) {
  const feu = S.courante.tir === 'feu' && !complet;
  const tr = trajectoire(S.plateau, angle, feu);
  const fin = tr.contact ? tr.points.indexOf(tr.contact) : tr.points.length - 1;
  const pts = tr.points.slice(0, fin + 1);
  const L = complet ? Infinity : longueurGuide();
  const ESPACE = 1.1;
  let parcouru = 0, prochainPoint = mouvementReduit() ? ESPACE : ESPACE - ((t / 420) % ESPACE);
  ctx.fillStyle = feu ? 'rgba(255, 160, 40, .95)' : couleur;
  for (let i = 1; i < pts.length && prochainPoint <= L; i++) {
    const a = pts[i - 1], b = pts[i];
    const long = Math.hypot(b.x - a.x, b.y - a.y);
    while (prochainPoint <= parcouru + long && prochainPoint <= L) {
      const f = (prochainPoint - parcouru) / long;
      // la fin d'une ligne courte s'efface doucement
      ctx.globalAlpha = L === Infinity ? 1 : Math.max(0, Math.min(1, (L - prochainPoint) / (L * 0.35)));
      ctx.beginPath();
      ctx.arc(px(a.x + (b.x - a.x) * f), px(a.y + (b.y - a.y) * f), px(0.2), 0, Math.PI * 2);
      ctx.fill();
      prochainPoint += ESPACE;
    }
    parcouru += long;
  }
  ctx.globalAlpha = 1;
  const cible = complet ? tr.cible : null;
  if (cible) {
    const c = centre(cible.r, cible.c);
    ctx.beginPath();
    ctx.arc(px(c.x), px(c.y), px(0.95), 0, Math.PI * 2);
    ctx.strokeStyle = couleur;
    ctx.lineWidth = 3;
    ctx.setLineDash([px(0.35), px(0.25)]);
    ctx.lineDashOffset = -t / 40;
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function dessiner(t = performance.now()) {
  if (!ctx) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (fond) ctx.drawImage(fond, 0, 0);
  ctx.setTransform(dpr, 0, 0, dpr, origine.x * dpr, origine.y * dpr); // (0, 0) : le coin du terrain
  if (!S) return;
  // ligne à ne pas dépasser
  const yLimite = px(1 + (RANGEES_MAX - 1) * SQ - 1);
  ctx.setLineDash([px(0.5), px(0.5)]);
  ctx.strokeStyle = 'rgba(255, 255, 255, .3)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, yLimite);
  ctx.lineTo(px(LARGEUR), yLimite);
  ctx.stroke();
  ctx.setLineDash([]);
  dessinerBocaux(t);
  // le plafond vient de descendre : tout glisse de deux rangées, en douceur
  const glisse = descente && !mouvementReduit() && t - descente.t0 < DUREE_DESCENTE
    ? -2 * SQ * (1 - (1 - (1 - (t - descente.t0) / DUREE_DESCENTE) ** 3)) : 0;
  dessinerPlafond(glisse);
  // la bulle qui vient de se poser fait trembler ses voisines, comme de la gelée
  const gelee = impact && !mouvementReduit() && t - impact.t0 < 520 ? (t - impact.t0) / 520 : null;
  for (const [r, c, b] of cases(S.plateau)) {
    if (b.type === 'plafond') continue;
    const q = centre(r, c);
    let ox = 0, oy = glisse;
    if (gelee !== null) {
      const dx = q.x - impact.x, dy = q.y - impact.y, d = Math.hypot(dx, dy);
      if (d > 0.1 && d < 4.2) {
        const a = 0.3 * (1 - d / 4.2) * Math.sin(gelee * Math.PI * 3) * (1 - gelee);
        ox = (dx / d) * a; oy = (dy / d) * a;
      }
    }
    dessinerBulle(ctx, px(q.x + ox), px(q.y + oy), px(1), b, t, dpr);
  }
  if (conseil && t < conseil.jusqua) dessinerGuide(conseil.angle, t, 'rgba(255, 220, 60, .95)', true);
  if (visee && !volante) dessinerGuide(visee.angle, t);
  if (volante) dessinerBulle(ctx, px(volante.x), px(volante.y), px(1), volante.b, t, dpr);
  dessinerLanceur(t);
  for (const e of effets) e.dessiner(t);
}

/** Le plafond descendu : une bande de biscuit au chocolat, glaçage rose qui coule, petites billes de sucre. */
function dessinerPlafond(glisse = 0) {
  const k = rangeesPlafond(S.plateau);
  if (!k) return;
  const bas = k * SQ + 0.15 + glisse;
  const g = ctx.createLinearGradient(0, 0, 0, px(bas));
  g.addColorStop(0, '#5A3418'); g.addColorStop(1, '#8A5530');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, px(LARGEUR), px(bas));
  // des carrés de biscuit
  ctx.strokeStyle = 'rgba(40, 20, 8, .35)';
  ctx.lineWidth = 2;
  for (let x = 2.75; x < LARGEUR; x += 2.75) { ctx.beginPath(); ctx.moveTo(px(x), 0); ctx.lineTo(px(x), px(bas - 0.6)); ctx.stroke(); }
  // le glaçage qui coule
  ctx.beginPath();
  ctx.moveTo(0, px(bas - 0.9));
  for (let x = 0; x <= LARGEUR; x += 0.25) ctx.lineTo(px(x), px(bas - 0.55 + Math.max(0, Math.sin(x * 1.3)) * 0.45 + Math.sin(x * 3.1) * 0.06));
  ctx.lineTo(px(LARGEUR), px(bas - 0.9));
  ctx.closePath();
  ctx.fillStyle = '#FF9ACB';
  ctx.fill();
  ctx.strokeStyle = '#D9488A';
  ctx.stroke();
  // billes de sucre (toujours aux mêmes endroits)
  const couleurs = ['#FFE14D', '#7BE0FF', '#FFFFFF', '#9BFF8A'];
  for (let i = 0; i < 12; i++) {
    const x = ((i * 37) % 100) / 100 * LARGEUR, y = bas - 0.75 + ((i * 53) % 10) / 40;
    ctx.fillStyle = couleurs[i % couleurs.length];
    ctx.fillRect(px(x), px(y), px(0.32), px(0.12));
  }
}

/** Les cinq bocaux du bas : ce qui tombe dedans rapporte × 3, × 2, × 1, × 2, × 3 (en or : le double). */
function dessinerBocaux(t) {
  const n = BOCAUX.length, l = LARGEUR / n, haut = BOCAL_Y, bas = HAUTEUR - 0.15;
  const dore = S?.or > 0, TEINTES = { 1: '255, 255, 255', 2: '120, 205, 255', 3: '255, 130, 190' };
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let k = 0; k < n; k++) {
    const x0 = k * l + 0.3, x1 = (k + 1) * l - 0.3, m = (x0 + x1) / 2;
    const eclat = eclatsBocaux[k] && t - eclatsBocaux[k] < 350 ? 1 - (t - eclatsBocaux[k]) / 350 : 0;
    const teinte = dore ? '255, 205, 50' : TEINTES[BOCAUX[k]];
    // le verre, un peu évasé
    ctx.beginPath();
    ctx.moveTo(px(x0), px(haut));
    ctx.lineTo(px(x0 + 0.16), px(bas - 0.5));
    ctx.quadraticCurveTo(px(x0 + 0.2), px(bas), px(x0 + 0.75), px(bas));
    ctx.lineTo(px(x1 - 0.75), px(bas));
    ctx.quadraticCurveTo(px(x1 - 0.2), px(bas), px(x1 - 0.16), px(bas - 0.5));
    ctx.lineTo(px(x1), px(haut));
    ctx.closePath();
    const v = ctx.createLinearGradient(0, px(haut), 0, px(bas));
    v.addColorStop(0, `rgba(${teinte}, ${0.16 + eclat * 0.5})`);
    v.addColorStop(1, `rgba(${teinte}, ${(dore ? 0.95 : 0.62) + eclat * 0.3})`);
    ctx.fillStyle = v;
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, .5)'; // un reflet
    ctx.fillRect(px(x0 + 0.45), px(haut + 0.35), px(0.18), px(0.62));
    // le bord arrondi du bocal
    ctx.beginPath();
    ctx.moveTo(px(x0 - 0.05), px(haut)); ctx.lineTo(px(x1 + 0.05), px(haut));
    ctx.lineCap = 'round';
    ctx.lineWidth = px(0.26);
    ctx.strokeStyle = dore ? '#FFE98A' : 'rgba(255, 255, 255, .92)';
    ctx.stroke();
    ctx.lineCap = 'butt';
    const cy = px((haut + bas) / 2 + 0.12);
    ctx.font = `700 ${px(1.02)}px "Atkinson Hyperlegible", sans-serif`;
    ctx.lineWidth = px(0.2);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = dore ? '#9A5A00' : 'rgba(62, 30, 110, .75)';
    const texte = `×${BOCAUX[k] * (dore ? 2 : 1)}`;
    ctx.strokeText(texte, px(m), cy);
    ctx.fillStyle = '#fff';
    ctx.fillText(texte, px(m), cy);
  }
}

// ---------- Boucle d'animation (seulement quand ça bouge) ----------

function demarrer() {
  if (anim) return;
  dernier = performance.now();
  const boucle = (t) => {
    const dt = Math.min(50, t - dernier);
    dernier = t;
    if (volante) avancer(dt);
    effets = effets.filter((e) => e.avancer(dt, t));
    dessiner(t);
    const besoin = volante || effets.length || visee || (conseil && t < conseil.jusqua) || S?.courante.tir
      || (impact && t - impact.t0 < 600) || (descente && t - descente.t0 < DUREE_DESCENTE + 50)
      || (S && [...cases(S.plateau)].some(([, , b]) => b.type === 'etoile' || b.type === 'bombe' || b.cameleon));
    anim = besoin && racine ? requestAnimationFrame(boucle) : null;
  };
  anim = requestAnimationFrame(boucle);
}

// ---------- Effets ----------

function particules(x, y, couleur, nb = 9, force = 1) {
  if (mouvementReduit()) return;
  for (let i = 0; i < nb; i++) {
    const a = (i / nb) * Math.PI * 2 + Math.random() * 0.5, v = (0.006 + Math.random() * 0.009) * force;
    let px0 = x, py0 = y, vx = Math.cos(a) * v, vy = Math.sin(a) * v, vie = 500 + Math.random() * 300;
    const total = vie, taille = 0.18 + Math.random() * 0.25, etoile = i % 3 === 0;
    effets.push({
      avancer(dt) { px0 += vx * dt; py0 += vy * dt; vy += 0.00002 * dt; vie -= dt; return vie > 0; },
      dessiner() {
        ctx.globalAlpha = Math.max(0, vie / total);
        ctx.fillStyle = etoile ? '#FFF6B0' : couleur;
        ctx.beginPath();
        if (etoile) {
          const s = px(taille * 1.4);
          ctx.moveTo(px(px0), px(py0) - s); ctx.lineTo(px(px0) + s * 0.3, px(py0)); ctx.lineTo(px(px0), px(py0) + s); ctx.lineTo(px(px0) - s * 0.3, px(py0));
        } else ctx.arc(px(px0), px(py0), px(taille), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      },
    });
  }
}

function eclater(x, y, b, delai) {
  let t0 = -delai;
  const duree = 220;
  effets.push({
    avancer(dt) {
      const avant = t0;
      t0 += dt;
      if (avant < 0 && t0 >= 0) particules(x, y, PALETTE[b.k]?.base || '#C9C5D9');
      return t0 < duree;
    },
    dessiner(t) {
      if (t0 < 0) { dessinerBulle(ctx, px(x), px(y), px(1), b, t, dpr); return; }
      const f = t0 / duree;
      ctx.globalAlpha = 1 - f;
      dessinerBulle(ctx, px(x), px(y), px(1 + f * 0.55), b, t, dpr);
      ctx.globalAlpha = 1;
    },
  });
}

/**
 * Un bonbon décroché tombe tout droit dans le bocal du dessous (il se dandine un peu en tombant).
 * `annonce` : { gains: Map bocal → points, montres: Set } pour n'écrire le gain qu'une fois par bocal.
 */
function tomber(x, y, b, delai, annonce = null) {
  let t0 = -delai, vy = -0.004 - Math.random() * 0.004, yy = y;
  const phase = Math.random() * 6, k = bocalDe(x);
  effets.push({
    avancer(dt) {
      t0 += dt;
      if (t0 < 0) return true;
      vy += 0.00006 * dt; yy += vy * dt;
      if (yy < BOCAL_Y + 0.4) return true;
      eclatsBocaux[k] = performance.now();
      particules(x, BOCAL_Y + 0.2, b.type === 'fruit' ? '#E0102A' : PALETTE[b.k]?.base || '#C9C5D9', 4, 0.7);
      if (annonce?.gains.has(k)) {
        son.bocal(BOCAUX[k]);
        if (!annonce.montres.has(k)) {
          annonce.montres.add(k);
          texteVolant(x, BOCAL_Y - 0.6, `+${annonce.gains.get(k)}`, BOCAUX[k] >= 3 ? '#FFE14D' : '#ffffff', 1.1);
        }
      }
      return false;
    },
    dessiner(t) {
      if (t0 < 0) { dessinerBulle(ctx, px(x), px(yy), px(1), b, t, dpr); return; }
      dessinerBulle(ctx, px(x + Math.sin(t0 / 90 + phase) * 0.12), px(yy), px(1), b, t, dpr);
    },
  });
}

function texteVolant(x, y, texte, couleur = '#ffffff', taille = 1.3) {
  let t0 = 0;
  effets.push({
    avancer(dt) { t0 += dt; return t0 < 1100; },
    dessiner() {
      const f = t0 / 1100, echelleTexte = f < 0.15 ? 0.6 + (f / 0.15) * 0.5 : 1.1 - Math.min(0.1, f * 0.1);
      ctx.globalAlpha = 1 - f * f;
      ctx.font = `700 ${px(taille * echelleTexte)}px "Atkinson Hyperlegible", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#4A1E7A';
      ctx.strokeText(texte, px(x), px(y - f * 2.5));
      ctx.fillStyle = couleur;
      ctx.fillText(texte, px(x), px(y - f * 2.5));
      ctx.globalAlpha = 1;
    },
  });
}

function onde(x, y, couleur = '255, 190, 60') {
  let t0 = 0;
  effets.push({
    avancer(dt) { t0 += dt; return t0 < 450; },
    dessiner() {
      const f = t0 / 450;
      ctx.beginPath();
      ctx.arc(px(x), px(y), px(1 + f * 4), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${couleur}, ${1 - f})`;
      ctx.lineWidth = px(0.5) * (1 - f);
      ctx.stroke();
    },
  });
  secouer();
}

function eclair(rangee) {
  let t0 = 0;
  const y = 1 + rangee * SQ;
  effets.push({
    avancer(dt) { t0 += dt; return t0 < 500; },
    dessiner() {
      const f = t0 / 500;
      ctx.globalAlpha = 1 - f;
      ctx.strokeStyle = '#FFF27A';
      ctx.lineWidth = px(0.35);
      ctx.beginPath();
      for (let x = 0; x <= LARGEUR; x += 1) ctx.lineTo(px(x), px(y + (Math.random() - 0.5) * 0.9));
      ctx.stroke();
      ctx.globalAlpha = 1;
    },
  });
  secouer();
}

function secouer() {
  if (mouvementReduit()) return;
  animer(toile, [{ transform: 'translate(0,0)' }, { transform: 'translate(-4px, 2px)' }, { transform: 'translate(4px, -2px)' }, { transform: 'translate(0,0)' }], { duration: 260 });
}

function poussinLibere(x, y, delai) {
  let t0 = -delai, yy = y;
  effets.push({
    avancer(dt) { t0 += dt; if (t0 > 0) yy -= dt * 0.012; return yy > -3; },
    dessiner(t) { if (t0 >= 0) dessinerPoussin(ctx, px(x + Math.sin(t0 / 150) * 0.6), px(yy), px(1.1), Math.sin(t / 60) * 0.5); },
  });
}

function confettis() {
  if (mouvementReduit()) return;
  for (let i = 0; i < 70; i++) {
    let x = Math.random() * LARGEUR, y = -Math.random() * 6, rot = Math.random() * 6;
    const vy = 0.006 + Math.random() * 0.01, couleur = PALETTE[i % PALETTE.length].base, vr = (Math.random() - 0.5) * 0.02;
    effets.push({
      avancer(dt) { y += vy * dt; x += Math.sin(y) * 0.02; rot += vr * dt; return y < HAUTEUR + 1; },
      dessiner() {
        ctx.save();
        ctx.translate(px(x), px(y));
        ctx.rotate(rot);
        ctx.fillStyle = couleur;
        ctx.fillRect(-px(0.3), -px(0.15), px(0.6), px(0.3));
        ctx.restore();
      },
    });
  }
}

/** Une bulle restante s'envole du lanceur et éclate en rapportant le bonus de fin. */
function bulleBonus(delai) {
  let t0 = -delai, y = DEPART.y;
  const x = DEPART.x + (Math.random() - 0.5) * 6, b = { k: Math.floor(Math.random() * 6), type: 'bulle' };
  return new Promise((fini) => {
    effets.push({
      avancer(dt) {
        t0 += dt;
        if (t0 < 0) return true;
        y -= dt * 0.03;
        if (y < 8 + Math.random()) {
          particules(x, y, PALETTE[b.k].base, 8, 1.2);
          texteVolant(x, y, `+${BONUS_RESTE}`, '#FFE14D', 1.1);
          fini();
          return false;
        }
        return true;
      },
      dessiner(t) { if (t0 >= 0) dessinerBulle(ctx, px(x), px(y), px(0.85), b, t, dpr); },
    });
  });
}

// ---------- Tir ----------

function angleVers(ev) {
  const r = toile.getBoundingClientRect();
  const x = (ev.clientX - r.left - origine.x) / echelle, y = (ev.clientY - r.top - origine.y) / echelle;
  if (y > DEPART.y - 0.8) return null; // trop bas : pas de tir
  return Math.min(ANGLE_MAX, Math.max(ANGLE_MIN, Math.atan2(DEPART.y - y, x - DEPART.x)));
}
function surSuivante(ev) {
  const r = toile.getBoundingClientRect();
  const x = (ev.clientX - r.left - origine.x) / echelle, y = (ev.clientY - r.top - origine.y) / echelle;
  return Math.hypot(x - (DEPART.x - 5), y - (DEPART.y + 0.35)) < 2.3 || Math.hypot(x - DEPART.x, y - DEPART.y) < 1.4;
}

function tirer(angle) {
  if (enCours || !S) return;
  const feu = S.courante.tir === 'feu';
  const { points: pts, cible, touchees, contact, rebonds } = trajectoire(S.plateau, angle, feu);
  if (!cible && !feu) return;
  son.tir();
  S.historique.push(JSON.stringify({ ...S, historique: undefined }));
  if (S.historique.length > 8) S.historique.shift();
  enCours = true;
  conseil = null;
  visee = null;
  // les points entre le départ et le contact sont les rebonds sur les bords
  volante = { points: pts, i: 1, x: pts[0].x, y: pts[0].y, b: S.courante, cible, touchees, rebonds, finRebonds: contact ? pts.indexOf(contact) : pts.length - 1 };
  dire('');
  demarrer();
}

function avancer(dt) {
  let reste = dt * VITESSE * (volante.b.tir === 'feu' ? 1.2 : 1);
  while (reste > 0 && volante) {
    const but = volante.points[volante.i];
    const d = Math.hypot(but.x - volante.x, but.y - volante.y);
    if (d <= reste) {
      volante.x = but.x; volante.y = but.y; reste -= d;
      if (volante.i < volante.finRebonds) { son.rebond(); particules(but.x, but.y, '#FFFFFF', 4, 0.5); }
      volante.i++;
      if (volante.i >= volante.points.length) { atterrir(); return; }
    } else {
      volante.x += ((but.x - volante.x) / d) * reste;
      volante.y += ((but.y - volante.y) / d) * reste;
      reste = 0;
    }
    if (volante?.b.tir === 'feu') particules(volante.x, volante.y + 0.6, '#FF8A1F', 1, 0.4);
  }
}

async function atterrir() {
  const { cible, b, touchees, rebonds } = volante;
  volante = null;
  const ev = resoudre(S.plateau, cible, b, touchees);
  const orActif = S.or > 0;
  const estBonus = Boolean(b.tir) && S.bonusEnCours;
  if (!estBonus) S.utilises++;
  S.bonusEnCours = false;
  S.achete = false;
  const c0 = cible ? centre(cible.r, cible.c) : { x: LARGEUR / 2, y: 3 };
  impact = cible ? { x: c0.x, y: c0.y, t0: performance.now() } : null;
  if (!reussite(ev)) son.pose();
  else son.eclats(ev.eclatees.length + Math.min(3, ev.tombees.length), (S.serie || 0) + 1);
  if (ev.explosions.length || ev.eclairs.length) son.explosion();
  // ce qui tombe : les points de chaque bocal, écrits une fois quand le premier bonbon y arrive
  const annonce = { gains: new Map(), montres: new Set() };
  for (const t of ev.tombees) {
    const k = bocalDe(centre(t.r, t.c).x);
    annonce.gains.set(k, (annonce.gains.get(k) || 0) + pointsChute(t, orActif));
  }
  ev.eclatees.forEach(({ r, c, b: v }) => {
    const q = centre(r, c);
    eclater(q.x, q.y, v, Math.hypot(q.x - c0.x, q.y - c0.y) * 22);
    if (v.poussin) poussinLibere(q.x, q.y, 200);
  });
  ev.tombees.forEach(({ r, c, b: v }, i) => {
    const q = centre(r, c);
    tomber(q.x, q.y, v, 120 + i * 18, annonce);
    if (v.poussin) poussinLibere(q.x, q.y, 300);
  });
  const cerises = ev.tombees.filter((x) => x.b.type === 'fruit').length;
  if (cerises) texteVolant(c0.x, c0.y - 1.4, cerises > 1 ? `${cerises} cerises cueillies !` : 'Une cerise cueillie !', '#FFB0C0', 1.3);
  ev.explosions.forEach(({ r, c }) => { const q = centre(r, c); onde(q.x, q.y); });
  ev.etoiles.forEach(({ r, c }) => { const q = centre(r, c); onde(q.x, q.y, '255, 255, 255'); texteVolant(q.x, q.y, 'Toute la couleur !', '#FFF6B0', 1.2); });
  ev.eclairs.forEach(({ r }) => eclair(r));
  ev.glaces.forEach(({ r, c }) => { const q = centre(r, c); particules(q.x, q.y, '#D6F3FF', 6); });
  ev.reveles.forEach(({ r, c }) => { const q = centre(r, c); particules(q.x, q.y, '#FFFFFF', 6); });
  // série : chaque tir réussi d'affilée rapporte un peu plus
  S.serie = reussite(ev) ? (S.serie || 0) + 1 : 0;
  const gain = points(ev, S.serie, { rebonds, or: orActif }), avant = etoilesAtteintes(S.score);
  S.score += gain;
  const grandCoup = ev.tombees.length >= 5 || ev.eclatees.length >= 6;
  if (rebonds && reussite(ev)) texteVolant(c0.x, c0.y + 1.6, 'Ricochet ! × 1,5', '#9BE7FF', 1.2);
  // bocaux en or : cinq tirs réussis d'affilée, et ils comptent double pendant trois tirs
  if (S.or > 0) S.or--;
  if (reussite(ev) && S.serie % SERIE_OR === 0) {
    S.or = TIRS_OR;
    texteVolant(LARGEUR / 2, BOCAL_Y - 2.2, 'Bocaux en or ! × 2', '#FFE14D', 1.6);
    son.or();
  }
  if (gain) texteVolant(c0.x, c0.y, `+${gain}`, ev.tombees.length >= 5 ? '#FFE14D' : '#ffffff', ev.tombees.length >= 5 ? 1.7 : 1.3);
  if (multiplicateur(S.serie) > 1) texteVolant(LARGEUR / 2, 13.5, `Série × ${multiplicateur(S.serie).toLocaleString('fr-FR')}`, '#9BFFB0', 1.4);
  if (ev.tombees.length >= 5) texteVolant(LARGEUR / 2, 10, 'Délicieux !', '#FFE14D', 2);
  else if (ev.eclatees.length >= 6) texteVolant(LARGEUR / 2, 10, 'Bravo !', '#ffffff', 1.8);
  if (ev.poussins) texteVolant(c0.x, c0.y - 2, ev.poussins > 1 ? `${ev.poussins} poussins libérés !` : 'Un poussin libéré !', '#FFE37A', 1.3);
  if (ev.tirsBonus) { S.tirs += ev.tirsBonus; texteVolant(DEPART.x + 4, DEPART.y - 2, `+${ev.tirsBonus} bulles !`, '#9BFFB0', 1.3); }
  // jauge : une bulle spéciale offerte quand elle est pleine
  S.jauge += charge(ev, rebonds);
  let bonusPret = false;
  if (S.jauge >= SEUIL_BONUS) { S.jauge = 0; bonusPret = true; }
  if (S.reserve) { S.courante = S.reserve; S.reserve = null; }
  else { S.courante = S.suivante; S.suivante = nouvelleCouleur(); }
  if (bonusPret) {
    S.reserve = S.courante;
    S.courante = { tir: S.bonus++ % 2 ? 'arc' : 'bombe' };
    S.bonusEnCours = true;
    texteVolant(DEPART.x, DEPART.y - 3, S.courante.tir === 'bombe' ? 'Une bombe offerte !' : 'Un arc-en-ciel offert !', '#FFE14D', 1.3);
    son.bonus();
  }
  // les caméléons prennent leur nouvelle couleur (une petite gerbe pour qu'on le remarque)
  if (!reussi(S.plateau, S.objectif) && changerCameleons(S.plateau)) {
    for (const [r, c, v] of cases(S.plateau)) if (v.cameleon) { const q = centre(r, c); particules(q.x, q.y, PALETTE[v.k].base, 5, 0.6); }
  }
  // certains niveaux : le plafond descend d'un cran tous les `plafond` tirs
  let tropBas = false;
  if (S.plafond && !reussi(S.plateau, S.objectif)) {
    S.avantDescente = (S.avantDescente || S.plafond) - 1;
    if (S.avantDescente <= 0) {
      tropBas = descendre(S.plateau);
      S.avantDescente = S.plafond;
      descente = { t0: performance.now() };
      texteVolant(LARGEUR / 2, 2 * SQ + 2.5, 'Le plafond descend !', '#FFD7A8', 1.5);
      son.plafond();
      secouer();
    } else if (S.avantDescente === 1) dire('Le plafond descend au prochain tir !');
  }
  // une couleur qui n'existe plus sur le plateau est remplacée
  if (S.courante.k !== undefined && !couleursPresentes(S.plateau).includes(S.courante.k)) S.courante = nouvelleCouleur();
  if (S.suivante.k !== undefined && !couleursPresentes(S.plateau).includes(S.suivante.k)) S.suivante = nouvelleCouleur();
  if (S.reserve?.k !== undefined && !couleursPresentes(S.plateau).includes(S.reserve.k)) S.reserve = nouvelleCouleur();
  sauver();
  dessinerHud();
  // le ruban du score ne sort qu'aux grands moments : une étoile de plus, un très beau coup
  if (etoilesAtteintes(S.score) > avant) { montrerMoment(['', 'Première étoile !', 'Deuxième étoile !', 'Troisième étoile !'][etoilesAtteintes(S.score)], 3200, avant); son.bonus(); }
  else if (grandCoup) montrerMoment('', 2200);
  demarrer();
  enCours = false;
  if (reussi(S.plateau, S.objectif)) return victoire();
  if (tropBas) return defaite('Le plafond a poussé les bonbons trop bas.');
  if (debordement(S.plateau)) return defaite('Les bonbons sont descendus trop bas.');
  if (S.utilises >= S.tirs) return plusDeTirs();
  if (!reussite(ev) && S.tirs - S.utilises <= 3) dire(`Attention : plus que ${pluriel(S.tirs - S.utilises, 'bulle')} !`);
}

async function victoire() {
  enCours = true;
  const ici = partie, restantes = Math.max(0, S.tirs - S.utilises), score = S.score + restantes * BONUS_RESTE;
  // tout est gagné et enregistré tout de suite : on peut quitter pendant la fête
  const etoiles = etoilesNiveau(S, score, S.offerts);
  const ancienMeilleur = profil.scores[S.n] || 0, mieux = etoiles > (profil.etoiles[S.n] || 0);
  if (!options.defi) {
    profil.etoiles[S.n] = Math.max(profil.etoiles[S.n] || 0, etoiles);
    profil.scores[S.n] = Math.max(ancienMeilleur, score);
    profil.niveauMax = Math.max(profil.niveauMax, S.n + 1);
  }
  S.fini = true;
  ecrire('bulles', profil);
  ecrire(clePartie(), null);
  const recompense = recompenser({
    jeu: 'bulles',
    gagne: true,
    // en partie libre, les étoiles gagnées suivent la réussite du niveau ; un niveau rejoué sans faire mieux compte comme facile
    difficulte: mieux ? ['facile', 'moyen', 'difficile'][etoiles - 1] : 'facile',
    defi: options.defi,
    details: { indices: S.indices, annulations: S.annulations, tirsRestants: restantes, score, etoiles },
  });
  // les bonbons restants (pierres…) tombent, puis chaque bulle non utilisée rapporte un bonus
  son.victoire();
  for (const [r, c, b] of [...cases(S.plateau)]) { if (b.type === 'plafond') continue; const q = centre(r, c); tomber(q.x, q.y, b, Math.random() * 300); S.plateau[r][c] = null; }
  demarrer();
  montrerMoment('', 60000); // le bonus de fin se compte sous nos yeux
  if (restantes) {
    texteVolant(LARGEUR / 2, 11, 'Bonus de fin !', '#FFE14D', 1.8);
    const montrees = Math.min(restantes, 12);
    const vols = [];
    for (let i = 0; i < montrees; i++) {
      vols.push(bulleBonus(300 + i * (mouvementReduit() ? 0 : 160)).then(() => {
        S.score += BONUS_RESTE * (i === montrees - 1 ? restantes - montrees + 1 : 1);
        dessinerMoment();
      }));
    }
    demarrer();
    await Promise.all(vols);
  }
  if (ici !== partie) return;
  confettis();
  demarrer();
  await attendre(900);
  if (ici !== partie) return;
  panneauFin({ gagne: true, etoiles: recompense.niveau ? recompense.niveau.etoilesNiveau : etoiles, score, meilleur: Math.max(ancienMeilleur, score), nouveauRecord: score > ancienMeilleur && ancienMeilleur > 0, recompense });
}

async function plusDeTirs() {
  const ici = partie;
  if (!S.offerts) {
    const encore = await demander({
      titre: 'Plus de bulles !',
      texte: `Il reste encore ${S.objectif === 'liberer' ? 'des poussins à libérer' : 'des bonbons'}. Voulez-vous ${TIRS_OFFERTS} bulles de plus ? (C’est offert, une fois par niveau.)`,
      oui: `Oui, ${TIRS_OFFERTS} bulles de plus`,
      non: 'Non, j’arrête',
    });
    if (ici !== partie) return; // on a quitté l'écran : la question sera reposée au retour
    if (encore) {
      S.offerts = true;
      S.tirs += TIRS_OFFERTS;
      sauver();
      dessinerHud();
      return;
    }
  }
  defaite('Toutes les bulles ont été tirées.');
}

function defaite(raison) {
  enCours = true;
  son.defaite();
  ecrire(clePartie(), null);
  const fin = { ...S, fini: true };
  S = fin;
  const recompense = recompenser({ jeu: 'bulles', gagne: false, difficulte: 'facile', defi: options.defi, details: { indices: fin.indices, annulations: fin.annulations, tirsRestants: 0 } });
  panneauFin({ gagne: false, etoiles: 0, score: fin.score, meilleur: profil.scores[fin.n] || 0, raison, recompense });
}

// ---------- Panneaux « bonbon » : début, fin, pause ----------

function fermerPanneaux() {
  document.querySelectorAll('.bl-panneau').forEach((p) => p.remove());
}

function panneau(html, classe = '') {
  fermerPanneaux();
  const el = document.createElement('div');
  el.className = `sheet temp bl-panneau ${classe}`;
  el.innerHTML = `<div class="bl-rayons" aria-hidden="true"></div><div class="bl-boite" role="dialog" aria-modal="true">${html}</div>`;
  document.body.append(el);
  laisserArriver(600); // la dernière bulle vient de partir : le doigt est encore sur l'écran
  animer(el.querySelector('.bl-boite'), [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.05)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)', opacity: 1 }], { duration: 450, easing: COURBE_REBOND });
  return el;
}

/** Le bouton touché ; `retour` : la réponse donnée par le bouton Retour du téléphone (sans elle, il quitte l'écran). */
function choixPanneau(el, retour = null) {
  return new Promise((ok) => {
    if (retour) retourFerme(el, () => { el.remove(); ok(retour); });
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-r]');
      if (!b) return;
      el.remove();
      ok(b.dataset.r);
    });
  });
}

async function panneauDebut(premier) {
  const titre = options.defi ? `Jour ${options.defi.numero}` : `Niveau ${S.n}`;
  const objectif = `${OBJECTIFS[S.objectif]}${S.objectif === 'liberer' ? ` (${pluriel(S.poussinsDepart, 'poussin')})` : S.objectif === 'cueillir' ? ` (${pluriel(S.fruitsDepart, 'cerise')})` : ''}`;
  const speciales = new Set([...cases(S.plateau)].map(([, , b]) => (b.type !== 'bulle' ? b.type : b.k2 !== undefined ? 'bicolore' : b.mystere ? 'mystere' : b.glace ? 'glace' : b.plus ? 'plus' : b.cameleon ? 'cameleon' : '')).filter(Boolean));
  const AIDE = {
    etoile: 'Étoile : touchez-la et toute la couleur disparaît.', eclair: 'Éclair : quand il saute, sa rangée entière disparaît.',
    bombe: 'Bombe : elle explose quand ses voisines éclatent.', pierre: 'Pierre : elle n’éclate pas, faites-la tomber.',
    glace: 'Glace : faites éclater une voisine pour la libérer.', mystere: 'Mystère : sa couleur apparaît quand une voisine éclate.',
    bicolore: 'Bicolore : elle compte pour ses deux couleurs.', plus: '« +3 » : trois bulles de plus quand elle éclate.',
    fruit: 'Cerise : elle n’éclate pas. Faites éclater ce qui la tient : elle tombe dans un bocal.',
    cameleon: 'Caméléon : il change de couleur après chaque tir. Visez-le au bon moment !',
  };
  // chaque sorte de bonbon, et les bocaux, ne sont expliqués que la première fois qu'on les rencontre
  const nouvelles = [...speciales].filter((k) => AIDE[k] && !(profil.vus || []).includes(k));
  const astuce = !profil.vuBocaux;
  if (nouvelles.length || astuce) { profil.vus = [...(profil.vus || []), ...nouvelles]; profil.vuBocaux = true; sauver(); }
  const el = panneau(`
    <h3 class="bl-titre-panneau">${titre}</h3>
    <p class="bl-objectif-panneau">${objectif}</p>
    <p class="bl-bulles-panneau"><b>${S.tirs}</b> bulles</p>
    ${S.plafond ? `<p class="bl-aide">Plafond : il descend d’un cran tous les ${S.plafond} tirs. Visez juste !</p>` : ''}
    ${nouvelles.map((k) => `<p class="bl-aide">${AIDE[k]}</p>`).join('')}
    ${premier ? '<p class="bl-aide">Posez le doigt là où vous voulez envoyer la bulle : la ligne montre le début de son chemin. Levez le doigt pour tirer. Trois bonbons de la même couleur éclatent !</p>' : ''}
    ${astuce ? '<p class="bl-aide">Ce qui tombe atterrit dans les bocaux du bas : ceux des bords rapportent le plus. Un ricochet sur le bord avant d’éclater : × 1,5 ! Cinq tirs réussis d’affilée, et les bocaux deviennent en or.</p>' : ''}
    <div class="bl-boutons"><button class="bl-rond grand" data-r="go"><span class="ic">▶</span><span>C’est parti !</span></button></div>`);
  await choixPanneau(el, 'go');
}

function panneauFin({ gagne, etoiles, score, meilleur, nouveauRecord, raison, recompense }) {
  const etoilesHtml = [0, 1, 2].map((i) => `<span class="bl-grande-etoile ${i < etoiles ? 'on' : ''} e${i}">${ETOILE_SVG}</span>`).join('');
  const gainEtoiles = recompense?.etoiles || 0;
  const bonus = recompense?.bonus || [];
  const titre = !gagne ? 'Presque !' : etoiles === 3 ? 'Parfait !' : etoiles === 2 ? 'Bravo !' : 'Gagné !';
  const versIle = '<button class="bl-rond" data-r="ile"><span class="ic"><svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" aria-hidden="true"><path d="M12 3 2.5 11.5h3V20h5v-5.5h3V20h5v-8.5h3z"/></svg></span><span>Mon île</span></button>';
  const boutons = options.defi
    ? `<button class="bl-rond" data-r="rejouer"><span class="ic">↻</span><span>Rejouer</span></button>
       <button class="bl-rond grand" data-r="carte"><span class="ic">▶</span><span>Continuer la route</span></button>`
    : gagne
      ? `<button class="bl-rond" data-r="rejouer"><span class="ic">↻</span><span>${etoiles === 3 ? 'Rejouer' : 'Rejouer pour faire mieux'}</span></button>
         <button class="bl-rond grand" data-r="suivant"><span class="ic">▶</span><span>Niveau suivant</span></button>
         ${versIle}`
      : `<button class="bl-rond grand" data-r="rejouer"><span class="ic">↻</span><span>Réessayer</span></button>
         <button class="bl-rond" data-r="niveaux"><span class="ic">☰</span><span>Niveaux</span></button>
         ${versIle}`;
  const el = panneau(`
    <div class="bl-etoiles-panneau">${etoilesHtml}</div>
    <h3 class="bl-titre-panneau">${titre}</h3>
    ${raison ? `<p class="bl-objectif-panneau">${raison}</p>` : ''}
    <p class="bl-label">Votre score</p>
    <p class="bl-score-panneau" id="bl-compteur">0</p>
    <p class="bl-detail">${nouveauRecord ? '<b>Nouveau record !</b> · ' : meilleur ? `Meilleur score : ${meilleur} · ` : ''}${gainEtoiles ? `+${gainEtoiles} ★ gagnée${gainEtoiles > 1 ? 's' : ''}` : ''}</p>
    ${bonus.length ? `<ul class="bl-bonus">${bonus.map((b) => `<li>${texteBonus(b)}</li>`).join('')}</ul>` : ''}
    <div class="bl-boutons">${boutons}</div>`, gagne ? 'gagne' : 'perdu');
  // le score défile, les étoiles apparaissent une à une
  const compteur = el.querySelector('#bl-compteur');
  if (mouvementReduit()) compteur.textContent = score;
  else {
    const debut = performance.now();
    const duree = Math.min(1600, 400 + score / 4);
    const tic = (t) => {
      const f = Math.min(1, (t - debut) / duree);
      compteur.textContent = Math.round(score * (1 - (1 - f) ** 3));
      if (f < 1 && document.contains(compteur)) requestAnimationFrame(tic);
    };
    requestAnimationFrame(tic);
    el.querySelectorAll('.bl-grande-etoile.on').forEach((s, i) => {
      animer(s, [{ transform: 'scale(0) rotate(-90deg)', opacity: 0 }, { transform: 'scale(1.35) rotate(10deg)', opacity: 1, offset: 0.7 }, { transform: 'scale(1) rotate(0)', opacity: 1 }],
        { duration: 520, delay: 350 + i * 300, easing: COURBE_REBOND, fill: 'backwards' });
    });
  }
  choixPanneau(el).then((r) => {
    const n = S.n;
    if (r === 'rejouer') commencer(options.defi ? numeroDuDefi() : n);
    else if (r === 'suivant') commencer(n + 1);
    else if (r === 'carte') revenir('niveaux');
    else if (r === 'ile') revenir('ile');
    else if (r === 'niveaux') choisirNiveau(true);
  });
}

async function pause() {
  if (enCours || !S) return;
  const el = panneau(`
    <h3 class="bl-titre-panneau">Pause</h3>
    <p class="bl-objectif-panneau">${options.defi ? `Jour ${options.defi.numero}` : `Niveau ${S.n}`} · ${OBJECTIFS[S.objectif]}</p>
    ${rubanHtml()}
    <div class="bl-menu">
      <button class="bl-ligne-menu primaire" data-r="reprendre">Reprendre</button>
      <button class="bl-ligne-menu" data-r="recommencer">Recommencer le niveau</button>
      ${options.defi ? '' : '<button class="bl-ligne-menu" data-r="niveaux">Choisir un niveau</button>'}
      <button class="bl-ligne-menu" data-r="symboles">Symboles sur les bonbons : ${profil.symboles !== false ? 'oui' : 'non'}</button>
      <button class="bl-ligne-menu" data-r="sons">Sons : ${profil.sons !== false ? 'oui' : 'non'}</button>
      <button class="bl-ligne-menu" data-r="visee">Ligne de visée : ${profil.viseeLongue ? 'longue' : 'normale'}</button>
      <button class="bl-ligne-menu" data-r="quitter">Quitter le jeu</button>
    </div>`, 'pause');
  const ici = partie, r = await choixPanneau(el, 'reprendre');
  if (r === 'recommencer') {
    if (await demander({ titre: 'Recommencer ?', texte: 'Le niveau repart de zéro.', oui: 'Oui, recommencer', non: 'Non' }) && ici === partie) commencer(S.n);
  } else if (r === 'niveaux') choisirNiveau();
  else if (r === 'symboles') {
    profil.symboles = profil.symboles === false;
    reglerSymboles(profil.symboles);
    sauver();
    dessiner();
    pause(); // le menu reste ouvert : on voit le réglage changer
  } else if (r === 'sons') {
    profil.sons = profil.sons === false;
    reglerSons(profil.sons);
    sauver();
    if (profil.sons) son.bonus();
    pause();
  } else if (r === 'visee') {
    profil.viseeLongue = !profil.viseeLongue;
    sauver();
    pause();
  } else if (r === 'quitter') revenir(options.defi ? 'niveaux' : '');
}

// ---------- Commandes ----------

function echanger() {
  if (enCours || !S) return;
  if (S.courante.tir) return dire('Tirez d’abord votre bulle spéciale.');
  [S.courante, S.suivante] = [S.suivante, S.courante];
  sauver();
  dessiner();
}

function annuler() {
  if (enCours || !S || !S.historique.length) return dire('Rien à annuler pour l’instant.');
  if (S.achete) return dire('Tirez d’abord votre bulle spéciale : elle est déjà payée.');
  const historique = S.historique.slice(0, -1);
  const avant = JSON.parse(S.historique[S.historique.length - 1]);
  S = { ...avant, historique, annulations: (S.annulations || 0) + 1, indices: S.indices };
  effets = [];
  sauver();
  dessinerHud();
  dessiner();
  dire('Dernier tir annulé.');
}

async function indice() {
  if (enCours || !S) return;
  if (S.courante.tir === 'feu') return dire('La boule de feu traverse tout : visez là où il y a le plus de bonbons.');
  dire('Je cherche un bon tir…');
  const ici = partie, plateau = S.plateau, tirs = S.utilises, courante = S.courante;
  const { coup } = await usine.calculer({ genre: 'conseil', plateau: S.plateau, courante: S.courante, suivante: S.suivante, objectif: S.objectif, depart: DEPART.y });
  if (ici !== partie || enCours || !coup || S.plateau !== plateau || S.utilises !== tirs || S.courante !== courante) return; // on a joué entre-temps
  S.indices++;
  sauver();
  if (coup.echange) {
    echanger();
    dire('Conseil : j’ai échangé les bulles. Visez le long de la ligne dorée.');
  } else dire('Conseil : visez le long de la ligne dorée.');
  conseil = { angle: coup.angle, jusqua: performance.now() + 5000 };
  demarrer();
}

async function utiliserBonus(type) {
  if (enCours || !S) return;
  if (S.courante.tir) return dire('Une bulle spéciale est déjà prête : tirez-la d’abord.');
  const def = BONUS[type], ici = partie;
  if (!modeDev() && !(await demander({ titre: def.nom, texte: `${def.aide} Elle coûte ${pluriel(def.prix, 'étoile')} (vous en avez ${solde()}).`, oui: `Oui, ${def.prix} ★`, non: 'Non merci' }))) return;
  if (ici !== partie || enCours) return;
  if (!depenserEtoiles(def.prix)) return dire(`Il faut ${pluriel(def.prix, 'étoile')} pour cette aide. Jouez pour en gagner !`);
  S.reserve = S.courante;
  S.courante = { tir: type };
  S.bonusEnCours = true;
  S.achete = true; // payée : « Annuler » ne doit pas la faire disparaître
  sauver();
  dessinerHud();
  dire(`${def.nom} prête ! ${def.aide}`);
  demarrer();
}

async function choisirNiveau(direct = false) {
  if (enCours && !direct) return;
  const max = modeDev() ? Math.max(profil.niveauMax, 99) : profil.niveauMax;
  const liste = Array.from({ length: max }, (_, i) => i + 1);
  const el = panneau(`
    <h3 class="bl-titre-panneau">Choisir un niveau</h3>
    <div class="bl-niveaux">
      ${liste.map((n) => `<button class="bl-niv ${n === profil.niveauMax ? 'courant' : ''}" data-r="${n}"><b>${n}</b><small>${'★'.repeat(profil.etoiles[n] || 0)}<span>${'★'.repeat(3 - (profil.etoiles[n] || 0))}</span></small></button>`).join('')}
    </div>
    <div class="bl-boutons"><button class="bl-rond" data-r="fermer"><span class="ic">✕</span><span>Fermer</span></button></div>`, 'niveaux');
  el.querySelector('.bl-niv.courant')?.scrollIntoView({ block: 'center' });
  const r = await choixPanneau(el, S && !S.fini ? 'fermer' : null);
  if (r === 'fermer') { if (!S || S.fini) commencer(profil.niveauMax); return; }
  commencer(Number(r));
}

/** Combien des trois étoiles le score a déjà atteintes. */
const reperes = () => [S.paliers[1] * 0.5, S.paliers[1], S.paliers[2]];
const etoilesAtteintes = (score) => reperes().filter((v) => score >= v && score > 0).length;

/** Le score, la barre et ses trois étoiles (dans le ruban des grands moments, et dans la pause). */
function rubanHtml(titre = '') {
  const max = Math.max(S.paliers[2] * 1.08, S.score, 1), pos = (v) => `${Math.min(100, (v / max) * 100)}%`;
  return `<div class="bl-ruban"><p>${titre ? `<strong>${titre}</strong>` : ''}<span><b>${S.score}</b> points</span></p>
    <span class="bl-progres"><i style="width:${pos(S.score)}"></i>${reperes().map((v) => `<span class="bl-repere ${S.score >= v && S.score > 0 ? 'on' : ''}" style="left:${pos(v)}">${ETOILE_SVG}</span>`).join('')}</span></div>`;
}
function dessinerMoment(titre = '') {
  const el = $('#bl-moment', racine);
  if (el && S) el.innerHTML = rubanHtml(titre);
}
/** Fait descendre le ruban du score un instant. `etoile` : combien d'étoiles étaient allumées avant (la suivante saute). */
function montrerMoment(titre, duree, etoile = null) {
  const el = $('#bl-moment', racine);
  if (!el || !S) return;
  dessinerMoment(titre);
  el.classList.add('la');
  clearTimeout(finMoment);
  finMoment = setTimeout(() => el.classList.remove('la'), duree);
  if (etoile === null) return;
  el.querySelectorAll('.bl-repere.on').forEach((r2, k) => {
    if (k >= etoile) animer(r2.firstElementChild, [{ transform: 'scale(0) rotate(-120deg)' }, { transform: 'scale(1.9) rotate(12deg)', offset: 0.6 }, { transform: 'scale(1)' }], { duration: 750, delay: 260, easing: COURBE_REBOND, fill: 'backwards' });
  });
}

function dessinerHud() {
  if (!racine) return;
  const but = $('#bl-but', racine);
  if (!S) { but.innerHTML = ''; return; }
  // en haut, seulement ce dont on a besoin pour jouer : ce qu'il reste à libérer ou à cueillir, et le plafond
  const reste = S.objectif === 'liberer' ? `<span>Poussins</span> <b>${S.poussinsDepart - nbPoussins(S.plateau)}/${S.poussinsDepart}</b>`
    : S.objectif === 'cueillir' ? `<span>Cerises</span> <b>${S.fruitsDepart - nbFruits(S.plateau)}/${S.fruitsDepart}</b>` : '';
  but.innerHTML = `${reste ? `<p class="bl-pilule">${reste}</p>` : ''}${S.plafond ? `<p class="bl-pilule plafond ${S.avantDescente <= 2 ? 'proche' : ''}"><span>Plafond dans</span> <b>${pluriel(S.avantDescente, 'tir')}</b></p>` : ''}`;
  toile.setAttribute('aria-label', `Plateau de bonbons, ${Math.max(0, S.tirs - S.utilises)} bulles restantes, ${S.score} points. Posez le doigt pour viser, levez-le pour tirer.`);
  if ($('#bl-moment', racine).classList.contains('la')) dessinerMoment();
  $('#bl-annuler', racine).disabled = !S.historique?.length;
  for (const el of racine.querySelectorAll('[data-bonus]')) $('small', el).textContent = modeDev() ? '∞' : `${BONUS[el.dataset.bonus].prix} ★`;
}

function construire() {
  const outil = (id, icone, nom) => `<button class="bl-outil" id="${id}"><span class="bl-ic">${icone}</span><span>${nom}</span></button>`;
  racine.innerHTML = `
    <div class="bl-scene">
      <canvas class="bl-toile"></canvas>
      <p class="bl-message" id="bl-status" aria-live="polite"></p>
      <div class="bl-haut">
        <button class="bl-pause" id="bl-pause" aria-label="Pause et réglages"><i></i><i></i></button>
        <div class="bl-but" id="bl-but"></div>
      </div>
      <div class="bl-moment" id="bl-moment" aria-live="polite"></div>
      <div class="bl-bas">
        ${Object.entries(BONUS).map(([k, b]) => `<button class="bl-outil bonus" data-bonus="${k}"><span class="bl-ic"><canvas width="84" height="84" data-dessin="${k}"></canvas><small></small></span><span>${b.court || b.nom}</span></button>`).join('')}
        ${outil('bl-indice', ICONES.indice, 'Indice')}
        ${outil('bl-annuler', ICONES.annuler, 'Annuler')}
      </div>
      <p class="bl-chargement" id="bl-chargement" hidden>Je prépare les bonbons…</p>
    </div>`;
  toile = $('.bl-toile', racine);
  ctx = toile.getContext('2d');
  racine.querySelectorAll('canvas[data-dessin]').forEach((c) => dessinerBulle(c.getContext('2d'), 42, 42, 36, { tir: c.dataset.dessin }, 0));
  $('#bl-pause', racine).addEventListener('click', pause);
  dimensionner();
  toile.addEventListener('pointerdown', (e) => {
    reveillerSons();
    if (enCours || !S) return;
    if (surSuivante(e)) { echanger(); return; }
    try { toile.setPointerCapture(e.pointerId); } catch { /* pointeur inconnu : on vise quand même */ }
    const a = angleVers(e);
    visee = a === null ? null : { angle: a };
    demarrer();
  });
  toile.addEventListener('pointermove', (e) => {
    if (!visee && !toile.hasPointerCapture(e.pointerId)) return;
    const a = angleVers(e);
    visee = a === null ? null : { angle: a };
  });
  toile.addEventListener('pointerup', (e) => {
    if (!visee && !toile.hasPointerCapture(e.pointerId)) return;
    const a = angleVers(e);
    visee = null;
    if (a !== null) tirer(a);
    else dessiner();
  });
  toile.addEventListener('pointercancel', () => { visee = null; dessiner(); });
  $('#bl-annuler', racine).addEventListener('click', annuler);
  $('#bl-indice', racine).addEventListener('click', indice);
  $('.bl-bas', racine).addEventListener('click', (e) => {
    const b = e.target.closest('[data-bonus]');
    if (b) utiliserBonus(b.dataset.bonus);
  });
  surRedim = () => { if (racine) { dimensionner(); dessiner(); } };
  observateur = new ResizeObserver(() => ajuster());
  for (const q of ['.bl-scene', '.bl-haut', '.bl-bas']) observateur.observe($(q, racine));
  window.addEventListener('resize', surRedim);
}

// ---------- Module ----------

export default {
  id: 'bulles',
  nom: 'Bulles',
  description: 'Faites éclater les bonbons, niveau après niveau',
  pleinEcran: true,
  icone: `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="blfond" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4A2BA8"/><stop offset="1" stop-color="#F08BD8"/></linearGradient></defs>
    <rect x="4" y="4" width="56" height="56" rx="14" fill="url(#blfond)"/>
    <circle cx="20" cy="19" r="9" fill="#F0354B"/><path d="M13 15c5 1 9 5 12 10M15 24c4-1 8-5 9-11" stroke="#FFE1E6" stroke-width="2.5" fill="none"/>
    <circle cx="40" cy="19" r="9" fill="#2C8CF5"/><path d="M40 19m-5 0a5 5 0 1 0 10 0a3 3 0 1 0 -6 0" stroke="#D2F0FF" stroke-width="2.5" fill="none"/>
    <circle cx="30" cy="35" r="9" fill="#FFC21A"/><path d="M23 31l14 8M24 38l12-7" stroke="#FF8B1F" stroke-width="2.5"/>
    <circle cx="32" cy="52" r="7" fill="#4CC92E"/><circle cx="17" cy="16" r="2.5" fill="#fff" opacity=".7"/><circle cx="37" cy="16" r="2.5" fill="#fff" opacity=".7"/></svg>`,

  resume() {
    options = {};
    charger();
    return S ? `Niveau ${S.n} en cours` : `Prochain niveau : ${profil.niveauMax}`;
  },

  monter(conteneur, opts = {}) {
    racine = conteneur;
    options = opts;
    enCours = false;
    effets = [];
    volante = null;
    visee = null;
    conseil = null;
    charger();
    document.documentElement.classList.add('bl-ouverte');
    construire();
    if (S) {
      dessinerHud();
      dessiner();
      demarrer();
      dire('Votre partie a été retrouvée.');
      if (!options.defi) preparer(S.n + 1);
      // quittée juste au dernier tir, ou devant la question des bulles offertes
      if (reussi(S.plateau, S.objectif)) victoire();
      else if (S.utilises >= S.tirs) plusDeTirs();
    } else commencer(options.defi ? numeroDuDefi() : profil.niveauMax);
  },

  demonter() {
    partie++;
    if (anim) cancelAnimationFrame(anim);
    anim = null;
    clearTimeout(finMoment);
    fermerPanneaux();
    reglerDepart();
    document.documentElement.classList.remove('bl-ouverte');
    window.removeEventListener('resize', surRedim);
    observateur?.disconnect();
    racine = null;
    ctx = null;
  },
};
