// Le jeu Puzzle : cinq tableaux à compléter avec les pièces de puzzle fabriquées sur l'île.
// 1. On place ses pièces sur le puzzle de son choix (le tableau, flou, se précise à mesure).
// 2. Quand il a toutes ses pièces, on l'assemble : grosses pièces, aimantées vers leur place, bouton Annuler,
//    pas d'indice. On fait glisser une pièce, ou on la touche puis on touche sa place.
// 3. Le tableau terminé rejoint la bibliothèque (elle marche sans réseau) ; un nouveau puzzle le remplace.
// Règles : moteur.js · images : images.js · tableaux : data/catalogue-puzzles.json.
import { $, $$, chargerStyle, pluriel, typo } from '../../core/outils.js';
import { lire, ecrire } from '../../core/stockage.js';
import { soldePieces, totalPieces, ajouterPieces, depenserPieces } from '../../core/pieces.js';
import { modeDev } from '../../core/config.js';
import { conclure } from '../../core/partie.js';
import { revenir } from '../../core/navigation.js';
import { retourFerme } from '../../core/retour.js';
import { animer, pop, secouer, mouvementReduit, apparaitre, COURBE_REBOND } from '../../core/mouvement.js';
import { son, vibrer } from '../../core/ambiance.js';
import { laisserArriver } from '../../core/doigt.js';
import { sprite, S } from '../../core/tuiles.js';
import {
  TAILLES, NOMS_TAILLES, etatNeuf, investir, terminer, pret, manquantes, grille, formes, bordsPiece, aimantee, melangees,
} from './moteur.js';
import { chargerCatalogue, obtenirImage, imageGardee, quandVisible } from './images.js';
import { ouvrirBoutique } from './boutique.js';
import { boutiqueDemandee, peutAcheter } from '../../progression/boutique.js';

chargerStyle(new URL('./puzzle.css', import.meta.url));

const cleEtat = () => (modeDev() ? 'puzzle.dev' : 'puzzle'); // le mode développeur a ses puzzles à part
let racine = null;
let catalogue = null;
let etat = null;
let vue = 'accueil';
let urls = new Map(); // id → adresse locale de l'image nette (objet Blob)
let surRedim = null;
let bienvenue = false; // la toute première visite : douze pièces offertes
let assemblage = null; // l'assemblage en cours (voir ouvrirAssemblage)

const sauver = () => ecrire(cleEtat(), etat);
const tableau = (id) => catalogue.images.find((t) => t.id === id);
const icone = (taille = 26) => sprite(S.piece, taille);
const soldeTexte = () => (modeDev() ? '∞' : String(soldePieces()));
const motPiece = () => (soldePieces() > 1 ? 'pièces' : 'pièce');

async function charger() {
  catalogue = await chargerCatalogue();
  etat = lire(cleEtat(), null);
  // un tableau retiré du catalogue (nouvelle version) est remplacé sans rien perdre des pièces placées
  if (!etat || !etat.emplacements) etat = etatNeuf(catalogue);
  etat.assemblages ||= {};
  for (const e of etat.emplacements) if (!tableau(e.id)) e.id = catalogue.images.find((t) => t.taille === e.taille)?.id || catalogue.images[0].id;
  bienvenue = !modeDev() && !totalPieces() && !etat.termines.length;
  if (bienvenue) ajouterPieces(TAILLES.petit, 'bienvenue'); // de quoi finir un premier petit tableau
  sauver();
}

/** L'image nette d'un tableau (adresse locale), si elle est sur le téléphone ou si on peut la télécharger. */
async function urlNette(entree, telecharger = true) {
  if (urls.has(entree.id)) return urls.get(entree.id);
  const blob = telecharger ? await obtenirImage(entree) : await imageGardee(entree.id);
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  urls.set(entree.id, url);
  return url;
}

const dire = (html) => { const el = $('#pz-message', racine); if (el) { el.innerHTML = typo(html || ''); el.hidden = !html; } };

// ---------- 1. Les cinq puzzles ----------

/** « Placer 12 » : tout ce qu'on peut mettre d'un coup. */
const texteTout = (e) => {
  const n = Math.min(manquantes(e), modeDev() ? Infinity : soldePieces());
  return n ? `Placer\u00a0${n}` : 'Placer';
};

function carte(e, i) {
  const t = tableau(e.id), total = TAILLES[e.taille], part = e.investies / total, ok = pret(e);
  const solde = soldePieces();
  const flou = Math.round(14 * (1 - part) + 3);
  return `<article class="pz-carte ${ok ? 'pret' : ''}" data-i="${i}">
    <div class="pz-image" style="aspect-ratio:${t.largeur} / ${t.hauteur}; --flou:${flou}px">
      <img class="pz-vignette" src="${t.vignette}" alt="">
      <img class="pz-nette" alt="" hidden>
      <span class="pz-taille" title="${NOMS_TAILLES[e.taille]}">${total} pièces</span>
      ${ok ? '<span class="pz-pret">Prêt à assembler</span>' : ''}
    </div>
    <p class="pz-auteur">Un tableau de <b>${t.artiste}</b></p>
    <div class="pz-barre" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${e.investies}">
      <i style="width:${Math.round(part * 100)}%"></i><span>${e.investies} / ${total} pièces</span>
    </div>
    <div class="pz-actions">
      ${ok
        ? '<button class="btn primary pz-assembler" data-action="assembler">Assembler</button>'
        : `<button class="btn" data-action="une" ${solde < 1 ? 'disabled' : ''} aria-label="Placer une seule pièce">+1</button>
           <button class="btn primary" data-action="tout" ${solde < 1 ? 'disabled' : ''}>${texteTout(e)}</button>`}
    </div>
    <p class="pz-reseau" hidden>Connectez-vous à internet pour recevoir ce tableau. Rien n’est perdu.</p>
  </article>`;
}

/** En haut de l'écran : quoi faire, ou d'où viendront les prochaines pièces. */
function aide() {
  if (bienvenue) return `<p class="pz-aide offre"><b>Un cadeau pour commencer\u00a0: ${TAILLES.petit}\u00a0pièces\u00a0!</b> C’est assez pour un petit tableau. Choisissez-en un, puis «\u00a0Placer\u00a0${TAILLES.petit}\u00a0».</p>`;
  if (!modeDev() && soldePieces() < 1 && !etat.emplacements.some(pret)) return `<div class="pz-aide vide"><p><b>Plus de pièces pour l’instant.</b> L’Atelier du puzzle, sur votre île, en fabrique même quand l’appli est fermée.${peutAcheter() ? ' La boutique en vend aussi.' : ''}</p><button class="btn primary" id="pz-ile">Mon île</button></div>`;
  return '<p class="pz-aide">Placez vos pièces sur le tableau de votre choix. Quand il les a toutes, assemblez-le\u00a0: le tableau se révèle\u00a0!</p>';
}

function dessinerAccueil() {
  vue = 'accueil';
  const tous = etat.termines.length;
  racine.innerHTML = `
    <div class="pz">
      <div class="pz-haut">
        <span class="pz-solde" aria-label="${soldeTexte()} ${motPiece()} de puzzle">${icone(30)}<b>${soldeTexte()}</b> <span>${motPiece()}</span></span>
        <div class="pz-portes"><button class="btn" id="pz-boutique">Boutique</button><button class="btn" id="pz-biblio">Bibliothèque${tous ? ` (${tous})` : ''}</button></div>
      </div>
      ${aide()}
      <p class="status pz-message" id="pz-message" aria-live="polite" hidden></p>
      <div class="pz-cartes">${etat.emplacements.map(carte).join('')}</div>
      <p class="pz-note">Les pièces se fabriquent à l’<b>Atelier du puzzle</b>, sur votre île (dès 15 de beauté). Chaque partie gagnée et chaque mission le font avancer. L’Aventure, les voisins et le musée en offrent aussi, et la <b>boutique</b> en vend contre des étoiles.</p>
      <p class="pz-note petit">Seules les images des tableaux sont téléchargées, depuis le site de l’appli, sans identifiant ni envoi de données. Une fois reçues, elles restent sur ce téléphone.</p>
    </div>`;
  $$('.pz-carte', racine).forEach((el, n) => apparaitre(el, { delai: 40 + n * 50 }));
  $('#pz-biblio', racine).addEventListener('click', dessinerBibliotheque);
  $('#pz-boutique', racine).addEventListener('click', allerBoutique);
  racine.onclick = (ev) => { if (ev.target.closest('#pz-ile')) revenir('ile'); }; // l'encart se redessine à chaque pièce placée
  $('.pz-cartes', racine).addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-action]');
    if (!b || b.disabled) return;
    const i = Number(b.closest('.pz-carte').dataset.i);
    if (b.dataset.action === 'assembler') ouvrirAssemblage(i);
    else placer(i, b.dataset.action === 'une' ? 1 : Infinity);
  });
  // les images nettes déjà sur le téléphone apparaissent en fondu ; celles qui ont des pièces sont demandées
  etat.emplacements.forEach((e, i) => montrerNette(i, e.investies > 0));
}

async function allerBoutique() {
  const ecran = racine, achetees = await ouvrirBoutique();
  if (!achetees || racine !== ecran || vue !== 'accueil') return;
  const y = window.scrollY;
  dessinerAccueil();
  window.scrollTo(0, y);
  dire(`${pluriel(achetees, 'pièce')} de plus : choisissez votre tableau !`);
}

async function montrerNette(i, telecharger) {
  const e = etat.emplacements[i], url = await urlNette(tableau(e.id), telecharger);
  const el = racine && vue === 'accueil' ? $(`.pz-carte[data-i="${i}"]`, racine) : null;
  if (!el) return;
  $('.pz-reseau', el).hidden = Boolean(url) || !telecharger;
  if (!url) return;
  const img = $('.pz-nette', el);
  if (!img.hidden && img.src === url) return;
  img.src = url;
  img.hidden = false;
  animer(img, [{ opacity: 0 }, { opacity: 1 }], { duration: 700 });
}

function placer(i, combien) {
  const e = etat.emplacements[i];
  const voulu = Math.min(combien, manquantes(e), modeDev() ? Infinity : soldePieces());
  if (voulu < 1) return dire('Plus de pièces pour l’instant : votre Atelier en fabrique, et la boutique en vend.');
  if (!depenserPieces(voulu)) return;
  investir(etat, i, voulu);
  bienvenue = false;
  sauver();
  const el = $(`.pz-carte[data-i="${i}"]`, racine);
  el.outerHTML = carte(e, i);
  const neuf = $(`.pz-carte[data-i="${i}"]`, racine);
  pop($('.pz-barre', neuf), 1.06);
  $('.pz-solde b', racine).textContent = soldeTexte();
  $('.pz-solde > span:last-child', racine).textContent = motPiece();
  $('.pz-aide', racine).outerHTML = aide();
  $$('.pz-carte', racine).forEach((c) => {
    // le nombre de pièces disponibles a changé : on met à jour les boutons des autres cartes (sans les redessiner)
    const j = Number(c.dataset.i), ej = etat.emplacements[j];
    if (j === i || pret(ej)) return;
    c.querySelectorAll('[data-action]').forEach((b) => { b.disabled = soldePieces() < 1; });
    const tout = $('[data-action="tout"]', c);
    if (tout) tout.textContent = texteTout(ej);
  });
  etat.emplacements.forEach((x, j) => montrerNette(j, x.investies > 0));
  dire(pret(e)
    ? 'Toutes les pièces sont là : touchez « Assembler » !'
    : `${pluriel(voulu, 'pièce placée', 'pièces placées')}. Encore ${pluriel(manquantes(e), 'pièce')} pour ce tableau.`);
}

// ---------- 2. L'assemblage ----------

/** Dessine le contour d'une pièce (ergots et encoches) ; le chemin commence en haut à gauche, dans le sens des aiguilles. */
function chemin(ctx, x, y, l, h, b) {
  const cote = (ax, ay, bx, by, s) => {
    if (!s) { ctx.lineTo(bx, by); return; }
    const dx = bx - ax, dy = by - ay, nx = dy, ny = -dx; // la normale vers l'extérieur
    const P = (t, k) => [ax + dx * t + nx * k * s, ay + dy * t + ny * k * s];
    ctx.lineTo(...P(0.34, 0));
    ctx.bezierCurveTo(...P(0.40, 0), ...P(0.43, 0.06), ...P(0.39, 0.12));
    ctx.bezierCurveTo(...P(0.33, 0.22), ...P(0.43, 0.27), ...P(0.5, 0.27));
    ctx.bezierCurveTo(...P(0.57, 0.27), ...P(0.67, 0.22), ...P(0.61, 0.12));
    ctx.bezierCurveTo(...P(0.57, 0.06), ...P(0.60, 0), ...P(0.66, 0));
    ctx.lineTo(bx, by);
  };
  ctx.beginPath();
  ctx.moveTo(x, y);
  cote(x, y, x + l, y, b.haut);
  cote(x + l, y, x + l, y + h, b.droite);
  cote(x + l, y + h, x, y + h, b.bas);
  cote(x, y + h, x, y, b.gauche);
  ctx.closePath();
}

async function ouvrirAssemblage(i) {
  const e = etat.emplacements[i], t = tableau(e.id);
  dire('');
  const ecran = racine, url = await urlNette(t, true);
  if (racine !== ecran || vue !== 'accueil') return; // on est parti ailleurs pendant le téléchargement
  if (!url) {
    const el = $(`.pz-carte[data-i="${i}"] .pz-reseau`, racine);
    if (el) el.hidden = false;
    return dire('Connectez-vous à internet pour recevoir ce tableau. Les autres restent jouables, rien n’est perdu.');
  }
  const image = new Image();
  image.src = url;
  await image.decode().catch(() => {});
  if (racine !== ecran || vue !== 'accueil') return;
  const n = TAILLES[e.taille], { colonnes, lignes } = grille(n, image.naturalWidth / image.naturalHeight);
  etat.assemblages[e.id] ||= { places: [] };
  assemblage = { i, e, t, image, n, colonnes, lignes, f: formes(colonnes, lignes, e.id), ordre: melangees(n, e.id), places: etat.assemblages[e.id].places, choisie: null };
  vue = 'assemblage';
  dessinerAssemblage();
}

/** La taille du tableau, mesurée une fois la page posée : il tient dans l'écran, la réserve prend le reste. */
function mesures(zone, paysage) {
  const a = assemblage;
  const largeurDispo = zone.clientWidth;
  const hauteurDispo = Math.max(200, window.innerHeight - zone.getBoundingClientRect().top - 12);
  const ratio = a.image.naturalWidth / a.image.naturalHeight;
  const cadre = 20; // le cadre de bois autour du tableau
  // à l'horizontale : le tableau à gauche ; à la verticale : en haut
  let l = paysage ? largeurDispo - 200 - cadre : largeurDispo - cadre;
  let h = l / ratio;
  const hMax = (paysage ? hauteurDispo : hauteurDispo * 0.58) - cadre;
  if (h > hMax) { h = hMax; l = h * ratio; }
  const cw = l / a.colonnes, ch = h / a.lignes;
  return { l, h, cw, ch, m: Math.ceil(0.28 * Math.max(cw, ch)) + 2, paysage, hauteurDispo };
}

/** Une pièce : un petit canvas avec le morceau de tableau découpé et un contour bien visible. */
function creerPiece(k, M) {
  const a = assemblage, c = k % a.colonnes, l = Math.floor(k / a.colonnes);
  const b = bordsPiece(a.f, a.colonnes, a.lignes, c, l);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const L = M.cw + 2 * M.m, H = M.ch + 2 * M.m;
  const el = document.createElement('div');
  el.className = 'pz-piece';
  el.dataset.k = k;
  el.style.width = `${L}px`;
  el.style.height = `${H}px`;
  const toile = document.createElement('canvas');
  toile.width = Math.round(L * dpr);
  toile.height = Math.round(H * dpr);
  const g = toile.getContext('2d');
  g.scale(dpr, dpr);
  chemin(g, M.m, M.m, M.cw, M.ch, b);
  g.save();
  g.clip();
  g.drawImage(a.image, M.m - c * M.cw, M.m - l * M.ch, M.l, M.h);
  g.restore();
  g.lineJoin = 'round';
  g.lineWidth = 3;
  g.strokeStyle = 'rgba(40, 25, 10, .85)';
  g.stroke();
  g.lineWidth = 1.2;
  g.strokeStyle = 'rgba(255, 255, 255, .7)';
  g.stroke();
  el.append(toile);
  el.setAttribute('aria-label', `Pièce ${k + 1}`);
  return el;
}

function dessinerAssemblage() {
  const a = assemblage, paysage = window.innerWidth > window.innerHeight;
  const aide = a.places.length ? '' : 'Faites glisser une pièce sur le tableau, ou touchez-la puis touchez sa place.';
  racine.innerHTML = `
    <div class="pz-assemblage ${paysage ? 'paysage' : ''}">
      <div class="pz-commandes">
        <button class="btn" id="pz-retour">← Puzzles</button>
        <span class="pz-compte" id="pz-compte"></span>
        <button class="btn" id="pz-annuler">Annuler</button>
      </div>
      <p class="status pz-message" id="pz-message" aria-live="polite">${aide}</p>
      <div class="pz-zone">
        <div class="pz-plateau"><canvas class="pz-fond"></canvas></div>
        <div class="pz-reserve" aria-label="Les pièces à placer"></div>
      </div>
    </div>`;
  // on mesure une fois la page posée, pour que le tableau tienne entier dans l'écran
  const M = mesures($('.pz-zone', racine), paysage);
  a.M = M;
  Object.assign($('.pz-plateau', racine).style, { width: `${M.l}px`, height: `${M.h}px` });
  // le cadre : la forme de chaque pièce, en pointillés clairs (pour voir où vont les ergots, pas l'image)
  const fond = $('.pz-fond', racine), dpr = Math.min(2, window.devicePixelRatio || 1);
  fond.width = Math.round(M.l * dpr);
  fond.height = Math.round(M.h * dpr);
  fond.style.width = `${M.l}px`;
  fond.style.height = `${M.h}px`;
  const g = fond.getContext('2d');
  g.scale(dpr, dpr);
  g.setLineDash([5, 4]);
  g.lineWidth = 1.5;
  g.strokeStyle = 'rgba(120, 95, 60, .45)';
  for (let k = 0; k < a.n; k++) {
    const c = k % a.colonnes, l = Math.floor(k / a.colonnes);
    chemin(g, c * M.cw, l * M.ch, M.cw, M.ch, bordsPiece(a.f, a.colonnes, a.lignes, c, l));
    g.stroke();
  }
  const plateau = $('.pz-plateau', racine), reserve = $('.pz-reserve', racine);
  const hauteurReserve = Math.max(130, M.paysage ? M.hauteurDispo : M.hauteurDispo - M.h - 34);
  reserve.style.maxHeight = `${hauteurReserve}px`;
  // à la verticale, la réserve est un bandeau qui défile de côté (le doigt monte pour soulever une pièce)
  if (!M.paysage) reserve.style.setProperty('--rangs', String(Math.max(1, Math.min(3, Math.floor((hauteurReserve - 16) / (M.ch + 2 * M.m + 2))))));
  for (const k of a.places) poserSurPlateau(creerPiece(k, M), k, false);
  for (const k of a.ordre) if (!a.places.includes(k)) reserve.append(creerPiece(k, M));
  majCompte();
  $('#pz-retour', racine).addEventListener('click', () => { assemblage = null; dessinerAccueil(); });
  $('#pz-annuler', racine).addEventListener('click', annuler);
  brancherGestes(plateau, reserve);
}

function majCompte() {
  const a = assemblage;
  $('#pz-compte', racine).textContent = `${a.places.length} / ${a.n} placées`;
  $('#pz-annuler', racine).disabled = a.places.length === 0;
}

function poserSurPlateau(el, k, anime = true, depuis = null) {
  const a = assemblage, M = a.M, c = k % a.colonnes, l = Math.floor(k / a.colonnes);
  el.classList.add('placee');
  el.classList.remove('choisie', 'volante');
  el.style.left = `${c * M.cw - M.m}px`;
  el.style.top = `${l * M.ch - M.m}px`;
  el.style.transform = '';
  $('.pz-plateau', racine).append(el);
  if (anime && depuis) animer(el, [{ transform: `translate(${depuis.x}px, ${depuis.y}px)` }, { transform: 'none' }], { duration: 260, easing: COURBE_REBOND });
  else if (anime) pop(el, 1.08);
}

function placerPiece(el, k, depuis = null) {
  const a = assemblage;
  a.places.push(k);
  sauver();
  poserSurPlateau(el, k, true, depuis);
  a.choisie = null;
  majCompte();
  dire('');
  son.pose();
  vibrer('pose');
  if (a.places.length === a.n) {
    // c'est gagné : on l'enregistre tout de suite (rien ne se perd si l'on quitte pendant la révélation)
    a.fini = true;
    $('#pz-annuler', racine).disabled = true;
    terminer(etat, a.i, catalogue);
    sauver();
    a.montrer = conclureTableau(a);
    son.victoire();
    vibrer('fete');
    setTimeout(() => finir(a), mouvementReduit() ? 0 : 350);
  }
}

function annuler() {
  const a = assemblage;
  if (!a || a.fini) return;
  const k = a.places.pop();
  if (k === undefined) return;
  sauver();
  const el = $(`.pz-plateau .pz-piece[data-k="${k}"]`, racine);
  el.classList.remove('placee');
  el.style.left = el.style.top = '';
  $('.pz-reserve', racine).prepend(el);
  animer(el, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260 });
  majCompte();
}

/** Glisser une pièce, ou la toucher puis toucher sa place. */
function brancherGestes(plateau, reserve) {
  const a = assemblage;
  let tenue = null; // { el, k, dx, dy, x0, y0, bouge, origine }
  const caseDe = (cx, cy) => {
    const r = plateau.getBoundingClientRect(), M = a.M;
    return { c: (cx - r.left) / M.cw, l: (cy - r.top) / M.ch, dedans: cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom };
  };
  reserve.addEventListener('pointerdown', (ev) => {
    const el = ev.target.closest('.pz-piece');
    if (!el) return;
    ev.preventDefault();
    const r = el.getBoundingClientRect();
    tenue = { el, k: Number(el.dataset.k), dx: ev.clientX - r.left, dy: ev.clientY - r.top, x0: ev.clientX, y0: ev.clientY, bouge: false, origine: r };
    a.tenue = true;
    // pendant le geste, on écoute toute la page : la pièce quitte la réserve pour suivre le doigt
    document.addEventListener('pointermove', bouger);
    document.addEventListener('pointerup', lacher);
    document.addEventListener('pointercancel', lacher);
  });
  const bouger = (ev) => {
    if (!tenue) return;
    if (!tenue.bouge && Math.hypot(ev.clientX - tenue.x0, ev.clientY - tenue.y0) < 8) return;
    if (!tenue.bouge) {
      // un geste dans le sens où la réserve défile la fait défiler (le navigateur s'en charge) : on ne soulève pas la pièce
      const dx = Math.abs(ev.clientX - tenue.x0), dy = Math.abs(ev.clientY - tenue.y0);
      if (a.M.paysage ? dy > dx : dx > dy) return;
      tenue.bouge = true;
      tenue.el.classList.add('volante');
      document.body.append(tenue.el);
    }
    tenue.el.style.left = `${ev.clientX - tenue.dx}px`;
    tenue.el.style.top = `${ev.clientY - tenue.dy}px`;
  };
  const lacher = (ev) => {
    document.removeEventListener('pointermove', bouger);
    document.removeEventListener('pointerup', lacher);
    document.removeEventListener('pointercancel', lacher);
    a.tenue = false;
    if (!tenue) return;
    const { el, k, bouge } = tenue;
    tenue = null;
    if (!bouge) {
      if (ev.type === 'pointerup') choisir(el, k); // un simple toucher (pas un défilement de la réserve)
      return redessinerSiBesoin();
    }
    // où est le coin de la case de la pièce ?
    const M = a.M, r = el.getBoundingClientRect(), pr = plateau.getBoundingClientRect();
    const x = (r.left + M.m - pr.left) / M.cw, y = (r.top + M.m - pr.top) / M.ch;
    const c = k % a.colonnes, l = Math.floor(k / a.colonnes);
    if (aimantee(x, y, c, l)) {
      const cible = { x: pr.left + c * M.cw - M.m, y: pr.top + l * M.ch - M.m };
      placerPiece(el, k, { x: r.left - cible.x, y: r.top - cible.y });
    } else {
      // pas sa place : la pièce retourne doucement dans la réserve
      el.classList.remove('volante');
      el.style.left = el.style.top = '';
      reserve.prepend(el);
      animer(el, [{ transform: `translate(${r.left - el.getBoundingClientRect().left}px, ${r.top - el.getBoundingClientRect().top}px)` }, { transform: 'none' }], { duration: 300 });
      if (Math.hypot(x - c, y - l) < 3 && caseDe(ev.clientX, ev.clientY).dedans) dire('Pas tout à fait : essayez une autre place.');
    }
    redessinerSiBesoin();
  };
  // l'écran a changé de taille pendant le geste : on redessine maintenant que la pièce est posée
  const redessinerSiBesoin = () => {
    if (!a.redessiner || assemblage !== a || !racine) return;
    a.redessiner = false;
    dessinerAssemblage();
  };
  // une pièce choisie, puis un toucher sur le tableau
  plateau.addEventListener('click', (ev) => {
    if (a.choisie === null) return;
    const { c, l } = caseDe(ev.clientX, ev.clientY);
    const k = a.choisie, el = $(`.pz-reserve .pz-piece[data-k="${k}"]`, racine);
    if (!el) return;
    if (Math.floor(c) === k % a.colonnes && Math.floor(l) === Math.floor(k / a.colonnes)) {
      const r = el.getBoundingClientRect(), pr = plateau.getBoundingClientRect(), M = a.M;
      placerPiece(el, k, { x: r.left - (pr.left + (k % a.colonnes) * M.cw - M.m), y: r.top - (pr.top + Math.floor(k / a.colonnes) * M.ch - M.m) });
    } else {
      secouer(el);
      dire('Ce n’est pas sa place : essayez ailleurs.');
    }
  });
}

function choisir(el, k) {
  const a = assemblage;
  $$('.pz-reserve .pz-piece.choisie', racine).forEach((p) => p.classList.remove('choisie'));
  if (a.choisie === k) { a.choisie = null; return; }
  a.choisie = k;
  el.classList.add('choisie');
  dire('Touchez maintenant sa place sur le tableau.');
}

/** Un tableau terminé compte comme une partie gagnée : des étoiles, du savoir, les missions, les demandes de Rose. */
function conclureTableau(a) {
  return conclure({
    jeu: 'puzzle', gagne: true, difficulte: { petit: 'facile', moyen: 'moyen', grand: 'difficile' }[a.e.taille],
    titre: 'Le tableau est terminé !', texte: `« ${a.t.titre} », ${a.t.artiste}, ${a.t.date}. Il rejoint votre bibliothèque, et un nouveau puzzle prend sa place.`,
    details: { taille: a.e.taille, indices: 0 },
    boutons: [{ action: 'bibliotheque', texte: 'Voir la bibliothèque', principal: true }, { action: 'fermer', texte: 'Retour aux puzzles' }],
  });
}

async function finir(a) {
  if (assemblage !== a || !racine) return; // on a déjà quitté l'assemblage
  // le tableau se révèle : les découpes s'effacent
  const plateau = $('.pz-plateau', racine);
  const revele = document.createElement('img');
  revele.className = 'pz-revele';
  revele.src = a.image.src;
  revele.alt = a.t.titre;
  plateau.append(revele);
  await animer(revele, [{ opacity: 0, filter: 'brightness(1.4)' }, { opacity: 1, filter: 'brightness(1)' }], { duration: 1200, fill: 'forwards' });
  if (assemblage !== a || !racine) return;
  $$('.pz-piece', plateau).forEach((p) => p.remove());
  // on le regarde aussi longtemps qu'on veut ; les étoiles et la suite n'arrivent qu'après
  await contempler(a.t, a.image.src, { bouton: 'Continuer', depuis: plateau.getBoundingClientRect() });
  if (assemblage !== a || !racine) return;
  const choix = await a.montrer();
  if (assemblage !== a || !racine) return;
  assemblage = null;
  if (choix === 'bibliotheque') dessinerBibliotheque(); else dessinerAccueil();
}

// ---------- 3. La bibliothèque ----------

async function dessinerBibliotheque() {
  vue = 'bibliotheque';
  const finis = [...etat.termines].reverse().filter((f, i, tous) => tous.findIndex((x) => x.id === f.id) === i); // refait : une seule fois
  racine.innerHTML = `
    <div class="pz">
      <div class="pz-haut"><button class="btn" id="pz-retour">← Puzzles</button><b class="pz-titre-biblio">Ma bibliothèque</b></div>
      ${finis.length ? `<p class="pz-note"><b>${pluriel(finis.length, 'tableau', 'tableaux')}</b> sur ${catalogue.images.length}</p>` : ''}
      ${finis.length ? `<div class="pz-galerie">${finis.map((f, n) => {
        const t = tableau(f.id);
        return t ? `<button class="pz-oeuvre" data-id="${t.id}" data-n="${n}">
          <span class="pz-cadre"><img class="pz-vignette" src="${t.vignette}" alt=""><img class="pz-nette" alt="" hidden></span>
          <b>${t.titre}</b><small>${t.artiste}, ${t.date}</small></button>` : '';
      }).join('')}</div>` : '<p class="pz-aide">Pas encore de tableau terminé. Placez des pièces sur un puzzle, puis assemblez-le : il viendra se ranger ici.</p>'}
    </div>`;
  $('#pz-retour', racine).addEventListener('click', dessinerAccueil);
  $('.pz-galerie', racine)?.addEventListener('click', (ev) => {
    const b = ev.target.closest('.pz-oeuvre');
    if (b) voirTableau(tableau(b.dataset.id));
  });
  // les images nettes sont sur le téléphone (pas besoin du réseau) ; chacune n'est lue qu'en arrivant à l'écran
  quandVisible($$('.pz-oeuvre', racine), async (b) => {
    const url = await urlNette(tableau(b.dataset.id), true);
    if (!url || vue !== 'bibliotheque' || !b.isConnected) return;
    const img = $('.pz-nette', b);
    img.src = url;
    img.hidden = false;
  });
}

async function voirTableau(t) {
  const ecran = racine, url = await urlNette(t, true);
  if (racine !== ecran || vue !== 'bibliotheque') return;
  contempler(t, url || t.vignette, { floue: !url, depuis: $(`.pz-oeuvre[data-id="${t.id}"] .pz-cadre`, racine)?.getBoundingClientRect() });
}

const APPROCHER = 'Touchez le tableau pour vous approcher.', RECULER = 'Touchez encore pour reculer.';
/**
 * Le tableau en grand, seul sur son mur, sans rien par-dessus : on le regarde aussi longtemps qu'on veut.
 * Un toucher s'en approche (et l'on s'y promène du doigt), un autre recule.
 * @param {object} o { bouton, floue : l'image nette n'est pas sur le téléphone, depuis : d'où il vient à l'écran }
 * @returns {Promise<void>} quand on s'en va
 */
function contempler(t, src, { bouton = 'Fermer', floue = false, depuis = null } = {}) {
  const fond = document.createElement('div');
  fond.className = 'sheet temp pz-contempler';
  fond.setAttribute('role', 'dialog');
  fond.setAttribute('aria-modal', 'true');
  fond.setAttribute('aria-label', t.titre);
  fond.innerHTML = `
    <div class="pz-mur"><img src="${src}" alt="${t.titre}" class="${floue ? 'floue' : ''}"></div>
    <div class="pz-cartel"><p><b>${t.titre}</b><span>${t.artiste}, ${t.date}</span><small ${floue ? 'hidden' : ''}>${APPROCHER}</small></p><button class="btn primary">${bouton}</button></div>`;
  document.body.append(fond);
  laisserArriver(500); // le doigt vient de poser la dernière pièce
  const mur = $('.pz-mur', fond), img = $('img', mur), aide = $('small', fond), cartel = $('.pz-cartel', fond);
  animer(fond, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
  animer(cartel, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 400, delay: 350, fill: 'backwards' });
  img.decode().catch(() => {}).then(() => { // il quitte sa place et vient à nous
    const r = img.getBoundingClientRect();
    if (!depuis?.width || !r.width) return;
    const dx = depuis.left + depuis.width / 2 - r.left - r.width / 2, dy = depuis.top + depuis.height / 2 - r.top - r.height / 2;
    animer(img, [{ transform: `translate(${dx}px, ${dy}px) scale(${depuis.width / r.width})` }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.3, .7, .2, 1)' });
  });
  img.addEventListener('click', (ev) => {
    if (floue) return;
    const r = img.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
    const pres = mur.classList.toggle('pres');
    aide.textContent = pres ? RECULER : APPROCHER;
    // de près, il remplit le mur, et fait au moins deux fois et demie sa taille
    img.style.width = pres ? `${Math.round(r.width * Math.max(2.5, mur.clientWidth / r.width, mur.clientHeight / r.height))}px` : '';
    if (pres) { // l'endroit touché vient au milieu
      const q = img.getBoundingClientRect(), m = mur.getBoundingClientRect();
      mur.scrollTo(q.left - m.left + mur.scrollLeft + x * q.width - mur.clientWidth / 2, q.top - m.top + mur.scrollTop + y * q.height - mur.clientHeight / 2);
    }
    const fin = img.getBoundingClientRect(), transformOrigin = `${x * 100}% ${y * 100}%`;
    const dx = r.left + x * r.width - fin.left - x * fin.width, dy = r.top + y * r.height - fin.top - y * fin.height;
    animer(img, [{ transformOrigin, transform: `translate(${dx}px, ${dy}px) scale(${r.width / fin.width})` }, { transformOrigin, transform: 'none' }], { duration: 380 });
  });
  return new Promise((ok) => {
    const partir = () => { fond.remove(); ok(); };
    retourFerme(fond, partir);
    $('button', fond).addEventListener('click', partir);
  });
}

// ---------- Module ----------

export default {
  id: 'puzzle',
  nom: 'Puzzle',
  description: 'De beaux tableaux à reconstituer, pièce par pièce',
  paysage: true,
  icone: `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#2f7ae5"/><path d="M12 22h10a5 5 0 1 1 10 0h10v10a5 5 0 1 1 0 10v10H12V42a5 5 0 1 0 0-10z" fill="#ffc21a" stroke="#5a3a00" stroke-width="2.5" stroke-linejoin="round"/><path d="M42 12h10v10H42z" fill="#8fe06a" stroke="#1d5a0a" stroke-width="2.5"/></svg>`,

  resume() {
    const e = lire(cleEtat(), null);
    if (!e?.emplacements) return 'Reconstituez de beaux tableaux';
    const prets = e.emplacements.filter((x) => x.investies >= TAILLES[x.taille]).length;
    if (prets) return prets > 1 ? `${prets} tableaux prêts à assembler` : 'Un tableau prêt à assembler';
    return `${pluriel(soldePieces(), 'pièce')} à placer · ${pluriel(e.termines.length, 'tableau terminé', 'tableaux terminés')}`;
  },

  async monter(conteneur) {
    racine = conteneur;
    racine.innerHTML = '<p class="pz-aide">Un instant…</p>';
    try {
      await charger();
    } catch {
      if (racine === conteneur) racine.innerHTML = '<p class="pz-aide">Les tableaux n’ont pas pu s’ouvrir. Revenez à l’accueil, puis réessayez.</p>';
      return;
    }
    if (racine !== conteneur) return;
    dessinerAccueil();
    if (boutiqueDemandee()) allerBoutique();
    surRedim = () => {
      if (vue !== 'assemblage' || !assemblage || !racine || assemblage.fini) return;
      if (assemblage.tenue) assemblage.redessiner = true; // une pièce est au bout du doigt : on attend qu'elle soit lâchée
      else dessinerAssemblage();
    };
    window.addEventListener('resize', surRedim);
  },

  demonter() {
    window.removeEventListener('resize', surRedim);
    $$('body > .pz-piece.volante').forEach((p) => p.remove());
    for (const url of urls.values()) URL.revokeObjectURL(url);
    urls = new Map();
    assemblage = null;
    racine = null;
  },
};
