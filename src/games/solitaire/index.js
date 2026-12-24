// Solitaire (Klondike) : affichage, animations et commandes. Les règles sont dans moteur.js.
// Trois façons de jouer : glisser une carte ; la toucher puis toucher l'endroit où la poser ; la toucher deux fois
// pour qu'elle se range seule (ou une seule fois, au choix dans le menu).
// Les cartes glissent d'un endroit à l'autre (rien ne se téléporte) ; le jeu se joue aussi téléphone à l'horizontale.
import { $, chargerStyle, pluriel, typo } from '../../core/outils.js';
import { lire, ecrire } from '../../core/stockage.js';
import { confirmer, demander } from '../../core/dialogue.js';
import { conclure } from '../../core/partie.js';
import { revenir } from '../../core/navigation.js';
import { creerTravailleur } from '../../core/travail.js';
import { noterPositions, animerDepuis, animer, secouer, attendre, mouvementReduit, COURBE_REBOND } from '../../core/mouvement.js';
import { ICONES } from '../../core/icones.js';
import { son, vibrer } from '../../core/ambiance.js';
import { ouvrirMenu, rubriqueAmbiance } from '../../core/menu.js';
import { creerChrono, noterRecord, dureeTexte } from '../../core/chrono.js';
import { etincelles } from '../../core/fete.js';
import {
  SYMBOLES, RANGS, NIVEAUX, estRouge, nomCarte, nomCarteAvecArticle, cloner, pile, estPermis, deplacer,
  piocher, destinationAuto, estGagne, indice, fondationPour, peutFinirSeul,
} from './moteur.js';
import { calculer } from './donne.js';
import { versCoup, estFaite } from './conseil.js';
import { APPARENCES, TAPIS, apparence, positionCss } from './apparences.js';
import { FIGURES, figure, dosCss } from './dessins.js';
import { cascade } from './cascade.js';

chargerStyle(new URL('./solitaire.css', import.meta.url));

const NOMS = { facile: 'Facile', moyen: 'Moyen', difficile: 'Difficile' };
const DESCRIPTIONS = { facile: '1 carte, toujours gagnable', moyen: '3 cartes, toujours gagnable', difficile: '3 cartes, au hasard' };
const MAX_HISTORIQUE = 200;
const HISTORIQUE_SAUVE = 30;

const fabrique = creerTravailleur(new URL('./donne-worker.js', import.meta.url), calculer);

let E = null; // { jeu, niveau, gagne, historique, indices, annulations }
let racine = null;
let options = {};
let sel = null;
let conseil = null;
let occupe = false; // animation ou préparation en cours : on ignore les touches
let prochaine = null; // { niveau, promesse } : donne préparée à l'avance
let observateur = null;
let skin = apparence(lire('solitaire.apparence', 'classique')); // l'apparence des cartes (voir apparences.js)
const urlPlanche = (a) => new URL(`../../../${a.planche}`, import.meta.url).href;
const imageSkin = (a) => (a.planche ? ['--planche', `url("${urlPlanche(a)}")`] : ['--dos', dosCss(a.dos)]);
const tapis = () => lire('solitaire.tapis', 'vert');
let unToucher = false; // un seul toucher range la carte
let glisse = null; // carte(s) sous le doigt
let finGlisse = 0; // le navigateur envoie un « click » après un glissement : on l'ignore
const chrono = creerChrono();
let partie = 0; // change à chaque donne et quand on quitte : ce qui attendait encore est oublié
let surveillance = null; // la hauteur des commandes change (message, « Tout ranger ») : le tapis se recale

const cleSauvegarde = () => (options.defi ? `solitaire.defi.${options.defi.id}` : 'solitaire');
const cleCarte = (c) => `c${c.s}-${c.r}`;

function charger() {
  const s = lire(cleSauvegarde(), null);
  E = s && s.jeu && s.jeu.tab ? s : null;
  if (E) {
    E.historique ||= [];
    E.niveau ||= 'facile';
    E.jeu.tirage ||= 1;
    E.indices ||= 0;
    E.annulations ||= 0;
    E.duree ||= 0;
  }
}
function sauver() {
  if (E && !E.gagne && racine) E.duree = chrono.valeur();
  if (E) ecrire(cleSauvegarde(), { ...E, historique: E.historique.slice(-HISTORIQUE_SAUVE) });
}
const partieCommencee = () => Boolean(E) && !E.gagne && E.jeu.moves > 0;

/** Écrit dans la bulle de conseil ; `bouton` = [texte, action] pour proposer quelque chose. */
function dire(texte, bouton = null) {
  if (!racine) return;
  const el = $('#sol-status', racine);
  if (!el) return;
  el.classList.toggle('actif', Boolean(bouton));
  el.innerHTML = `<span>${typo(texte || '')}</span>${bouton ? `<button class="btn primary">${bouton[0]}</button>` : ''}`;
  if (bouton) el.querySelector('button').addEventListener('click', bouton[1]);
}

// ---------- Préparation des donnes ----------

function commanderDonne(niveau) {
  const route = Boolean(options.defi); // un jour de l'Aventure doit toujours pouvoir se gagner
  if (!prochaine || prochaine.niveau !== niveau || prochaine.route !== route) {
    prochaine = { niveau, route, promesse: fabrique.calculer({ niveau, route }).then((r) => r.etat) };
  }
  return prochaine;
}

async function nouvelle(niveau = E?.niveau || options.defi?.niveau || 'facile') {
  occupe = true;
  const ici = ++partie;
  dire('Je mélange les cartes…');
  const etat = await commanderDonne(niveau).promesse;
  if (ici !== partie) return; // on a quitté pendant le mélange : la donne servira la prochaine fois
  prochaine = null;
  E = { jeu: etat, depart: cloner(etat), niveau, gagne: false, historique: [], indices: 0, annulations: 0, duree: 0 };
  chrono.demarrer(0);
  sel = null;
  conseil = null;
  sauver();
  await distribuer();
  if (ici !== partie) return; // on a quitté l'écran pendant la distribution
  occupe = false;
  dire(`Glissez une carte, ou touchez la pioche pour en retourner ${E.jeu.tirage === 3 ? 'trois' : 'une'}.`);
  commanderDonne(niveau); // la suivante se prépare pendant que l'on joue
}

// Animation de distribution : toutes les cartes partent de la pioche, une par une.
async function distribuer() {
  dessiner();
  if (mouvementReduit()) return;
  const table = $('#sol-table', racine);
  const pioche = table.querySelector('[data-loc="stock"]').getBoundingClientRect();
  const avant = new Map();
  const ordre = new Map();
  let n = 0;
  // ordre de distribution classique : rangée par rangée
  for (let rangee = 0; rangee < 7; rangee++) {
    for (let col = rangee; col < 7; col++) {
      const c = E.jeu.tab[col][rangee];
      avant.set(cleCarte(c), pioche);
      ordre.set(cleCarte(c), n++);
    }
  }
  for (let k = 0; k < n; k += 2) setTimeout(() => racine && son.carte(), k * 34);
  await animerDepuis(table, avant, { duree: 280, decalage: 34, rotation: -28, ordre: (k) => ordre.get(k) ?? 99 });
}

// ---------- Affichage ----------

function carteHtml(c, attrs, style, classes = '', a = skin) {
  const cle = `data-cle="${cleCarte(c)}"`;
  // une apparence en images : la carte est une case de la planche
  if (a.planche) {
    return `<div class="card img ${c.up ? '' : 'back'} ${classes}" ${cle} ${attrs} style="${style};background-position:${positionCss(c)}"${c.up ? ` aria-label="${nomCarte(c)}"` : ''}></div>`;
  }
  if (!c.up) return `<div class="card back ${classes}" ${cle} ${attrs} style="${style}"></div>`;
  const noble = c.r > 10;
  return `<div class="card ${estRouge(c) ? 'red' : ''} ${noble ? 'face' : ''} ${c.r === 10 ? 'dix' : ''} ${classes}" ${cle} ${attrs} style="${style}" aria-label="${nomCarte(c)}">`
    + `<span class="idx"><b>${RANGS[c.r]}</b><i>${SYMBOLES[c.s]}\uFE0E</i></span>${noble ? figure(c.r) : `<span class="big">${SYMBOLES[c.s]}\uFE0E</span>`}</div>`;
}

const memeOrigine = (a, b) => a && b && a.loc === b.loc && (a.loc === 'waste' || a.i === b.i);
const paysage = () => matchMedia('(orientation: landscape) and (max-height: 560px)').matches;

// Taille des cartes et écartement des colonnes, selon la place disponible (portrait ou paysage).
function mesures() {
  const table = $('#sol-table', racine);
  const gap = 4;
  const largeur = (racine.clientWidth || 360) + 22; // le tapis va presque d'un bord à l'autre (marges négatives en CSS)
  let cw = (largeur - 6 * gap) / 7;
  let hauteurDispo;
  if (paysage()) {
    const haut = table.getBoundingClientRect().top + window.scrollY;
    hauteurDispo = Math.max(200, window.innerHeight - haut - 16);
    const cote = parseFloat(getComputedStyle(racine).getPropertyValue('--cote')) || 190;
    cw = Math.min((window.innerWidth - cote - 60 - 6 * gap) / 7, hauteurDispo / 3.4);
  } else {
    // le tapis prend toute la hauteur libre : l'écran moins la barre du haut, les commandes et la marge du bas
    const haut = table.getBoundingClientRect().top + window.scrollY;
    let marge = 0;
    for (let n = table.parentElement; n && n !== document.documentElement; n = n.parentElement) {
      const s = getComputedStyle(n);
      marge += (parseFloat(s.paddingBottom) || 0) + (parseFloat(s.marginBottom) || 0);
    }
    const dessous = $('.sol-side', racine).offsetHeight + 12;
    hauteurDispo = Math.max(cw * 6, window.innerHeight - haut - dessous - marge - 2);
  }
  cw = Math.max(34, Math.floor(cw));
  const ch = Math.round(cw * 1.42);
  const colonneMax = hauteurDispo - ch - Math.round(cw * 0.3) - 34;
  return { cw, ch, gap, colonneMax, hauteurDispo, paysage: paysage() };
}

function decalages(col, m) {
  const pasCache = 0.24 * m.cw, pasVisible = 0.6 * m.cw;
  let brut = 0;
  col.forEach((c, k) => { if (k < col.length - 1) brut += c.up ? pasVisible : pasCache; });
  const reste = m.colonneMax - m.ch;
  const f = brut > reste && brut > 0 ? Math.max(reste / brut, 0.4) : 1;
  const out = [];
  let y = 0;
  col.forEach((c) => { out.push(y); y += (c.up ? Math.max(pasVisible * f, 0.38 * m.cw) : Math.max(pasCache * f, 0.1 * m.cw)); });
  return { tops: out, hauteur: out.length ? out[out.length - 1] + m.ch : m.ch };
}

function dessiner() {
  if (!racine || !E) return;
  const J = E.jeu;
  const sous = document.getElementById('sous-titre');
  if (sous) sous.textContent = E.gagne ? 'Gagnée !' : `${NOMS[E.niveau]} · ${pluriel(J.moves, 'coup')}`;
  const m = mesures();
  const table = $('#sol-table', racine);
  table.style.minHeight = `${Math.round(m.hauteurDispo)}px`; // le tapis va jusqu'en bas de l'écran
  table.style.setProperty('--cw', `${m.cw}px`);
  table.style.setProperty(...imageSkin(skin));
  table.style.setProperty('--gap', `${m.gap}px`);
  table.style.width = paysage() ? `${7 * m.cw + 6 * m.gap + 12}px` : '';

  const surbrillance = (o, k) => {
    let cls = '';
    if (sel && memeOrigine(sel, o) && (o.loc !== 'tab' || k >= sel.k)) cls += ' sel';
    if (conseil && conseil.o && memeOrigine(conseil.o, o) && (o.loc !== 'tab' || k >= conseil.o.k)) cls += ' hint';
    return cls;
  };
  const destConseil = (loc, i) => conseil && conseil.dest && conseil.dest.loc === loc && conseil.dest.i === i;

  let h = '<div class="deck"><div class="row7">';
  // pioche
  const piocheConseil = conseil && conseil.pioche ? ' hint' : '';
  const dessus = J.stock[J.stock.length - 1];
  h += `<div class="slot stock${piocheConseil}" data-loc="stock" aria-label="Pioche, ${J.stock.length} cartes">`
    + (dessus ? carteHtml(dessus, 'data-loc="stock"', 'top:-2px;left:-2px') + `<span class="cnt">${J.stock.length}</span>`
      : J.waste.length ? '<span class="recycle" aria-hidden="true">↻</span>' : '')
    + '</div>';
  // défausse (jusqu'à 3 cartes en éventail en mode trois cartes)
  const visibles = J.tirage === 3 ? J.waste.slice(-3) : J.waste.slice(-1);
  h += '<div class="slot plain waste">';
  visibles.forEach((c, n) => {
    const estDessus = n === visibles.length - 1;
    h += carteHtml(c, estDessus ? 'data-loc="waste"' : '', `top:-2px;left:calc(var(--cw) * ${(n * 0.3).toFixed(2)} - 2px)`,
      estDessus ? surbrillance({ loc: 'waste' }, 0) : 'under');
  });
  h += '</div><div></div>';
  // fondations
  for (let f = 0; f < 4; f++) {
    const p = J.found[f], t = p[p.length - 1], d = destConseil('found', f) ? ' hint' : '';
    h += `<div class="slot found${t ? ' plain' : d}" data-loc="found" data-i="${f}">`;
    if (p.length > 1) h += carteHtml(p[p.length - 2], '', 'top:-2px;left:-2px', 'under');
    h += t ? carteHtml(t, `data-loc="found" data-i="${f}"`, 'top:-2px;left:-2px', surbrillance({ loc: 'found', i: f }, 0) + d) : '<span>A</span>';
    h += '</div>';
  }
  h += '</div><div class="row7">';
  // colonnes
  for (let i = 0; i < 7; i++) {
    const col = J.tab[i];
    const d = destConseil('tab', i);
    if (!col.length) {
      h += `<div class="col" data-loc="tab" data-i="${i}" data-k="-1" style="height:var(--ch)"><div class="slot${d ? ' hint' : ''}" style="pointer-events:none"><span>R</span></div></div>`;
      continue;
    }
    const { tops, hauteur } = decalages(col, m);
    let cartes = '';
    col.forEach((c, k) => {
      let cls = surbrillance({ loc: 'tab', i }, k);
      if (d && k === col.length - 1) cls += ' hint';
      cartes += carteHtml(c, `data-loc="tab" data-i="${i}" data-k="${k}"`, `top:${tops[k].toFixed(1)}px`, cls);
    });
    h += `<div class="col" data-loc="tab" data-i="${i}" data-k="-1" style="height:${hauteur.toFixed(1)}px">${cartes}</div>`;
  }
  h += '</div></div>';
  table.innerHTML = h;

  if (sel) montrerCibles(sel);

  $('#sol-undo', racine).disabled = !E.historique.length || occupe || E.gagne; // une partie gagnée ne se rejoue pas
}

/** Les destinations permises pour l'origine o (une seule fondation suffit). */
function ciblesPour(o) {
  const out = [];
  // changer un As de fondation est permis mais ne sert à rien : on ne le montre pas
  for (let i = 0; i < 4 && !out.length && o.loc !== 'found'; i++) if (estPermis(E.jeu, o, { loc: 'found', i })) out.push({ loc: 'found', i });
  for (let i = 0; i < 7; i++) if (estPermis(E.jeu, o, { loc: 'tab', i })) out.push({ loc: 'tab', i });
  return out;
}

/** L'élément sur lequel on poserait la carte : dernière carte de la colonne, ou emplacement vide. */
function elementCible({ loc, i }) {
  const zone = $(`#sol-table .${loc === 'found' ? 'found' : 'col'}[data-i="${i}"]`, racine);
  return [...zone.querySelectorAll('.card:not(.glisse)')].pop() || zone.querySelector('.slot') || zone;
}
const montrerCibles = (o) => ciblesPour(o).forEach((d) => elementCible(d).classList.add('cible'));

// ---------- Animations des coups ----------

/** Exécute une action qui modifie le jeu, puis anime les cartes de l'ancienne à la nouvelle position. */
async function avecAnimation(action, { decalage = 0, duree = 300 } = {}) {
  const table = $('#sol-table', racine);
  const avant = noterPositions(table);
  const pioche = table.querySelector('[data-loc="stock"]')?.getBoundingClientRect();
  const defausse = table.querySelector('.waste')?.getBoundingClientRect();
  const etaientVisibles = new Set();
  const etaientPioche = new Set(E.jeu.stock.map(cleCarte));
  const etaientDefausse = new Set(E.jeu.waste.map(cleCarte));
  for (const col of E.jeu.tab) for (const c of col) if (c.up) etaientVisibles.add(cleCarte(c));
  for (const c of E.jeu.waste) etaientVisibles.add(cleCarte(c));
  for (const p of E.jeu.found) for (const c of p) etaientVisibles.add(cleCarte(c));

  const resultat = action();
  dessiner();

  // cartes qui n'étaient pas dessinées avant (au fond de la pioche ou de la défausse) : elles partent de là
  for (const el of table.querySelectorAll('[data-cle]')) {
    const k = el.dataset.cle;
    if (avant.has(k)) continue;
    if (etaientPioche.has(k) && pioche) avant.set(k, pioche);
    else if (etaientDefausse.has(k) && defausse) avant.set(k, defausse);
  }
  const anim = animerDepuis(table, avant, { decalage, duree });
  // cartes qui viennent d'être retournées : petit effet de retournement
  if (!mouvementReduit()) {
    for (const el of table.querySelectorAll('.card:not(.back)')) {
      if (!etaientVisibles.has(el.dataset.cle)) {
        const dos = document.createElement('i');
        dos.className = 'verso';
        el.append(dos);
        animer(dos, [{ opacity: 1 }, { opacity: 1, offset: 0.45 }, { opacity: 0, offset: 0.46 }, { opacity: 0 }], { duration: 360, easing: 'linear' }).then(() => dos.remove());
        animer(el, [{ transform: 'scaleX(1)' }, { transform: 'scaleX(0.05)', offset: 0.45 }, { transform: 'scaleX(1)' }], { duration: 360, composite: 'add' });
      }
    }
  }
  await anim;
  return resultat;
}

function memoriser() {
  E.historique.push(cloner(E.jeu));
  if (E.historique.length > MAX_HISTORIQUE) E.historique.shift();
}

/** Après une suite de coups automatiques : on range l'affichage et on regarde si c'est gagné. */
async function apresCoup() {
  sel = null;
  conseil = null;
  sauver();
  dessiner();
  if (!E.gagne && estGagne(E.jeu)) await victoire();
  else proposerDeFinir();
}

function proposerDeFinir() {
  if (!E.gagne && peutFinirSeul(E.jeu)) dire('<strong>C’est gagné !</strong> Il ne reste qu’à ranger.', ['Tout ranger', toutRanger]);
}

async function victoire() {
  E.duree = chrono.fin();
  E.gagne = true;
  sauver();
  dessiner();
  dire('<strong>Partie gagnée, bravo !</strong>');
  const record = noterRecord(`solitaire.${E.niveau}`, E.jeu.moves);
  const montrer = conclure({
    jeu: 'solitaire',
    gagne: true,
    difficulte: E.niveau,
    defi: options.defi,
    details: { coups: E.jeu.moves, indices: E.indices, annulations: E.annulations },
    texte: 'Toutes les cartes sont rangées.',
    bilan: [
      { nom: record.nouveau ? 'Record battu !' : 'Coups', valeur: E.jeu.moves, record: record.nouveau },
      { nom: 'Votre temps', valeur: dureeTexte(E.duree) },
      ...(record.meilleur < E.jeu.moves ? [{ nom: 'Votre record', valeur: record.meilleur }] : []),
    ],
  });
  const ici = partie;
  occupe = true;
  son.victoire();
  vibrer('fete');
  const piles = [...$('#sol-table', racine).querySelectorAll('.found')].map((el, i) => ({ carte: E.jeu.found[i].at(-1), rect: el.getBoundingClientRect() }));
  await attendre(350);
  if (ici !== partie) return;
  await cascade(piles);
  if (ici !== partie) return;
  occupe = false;
  const choix = await montrer();
  if (choix === 'rejouer') nouvelle(E.niveau);
  else if (choix === 'carte') revenir('niveaux');
}

/** Joue un coup. L'état change tout de suite : on peut enchaîner sans attendre la fin de l'animation. */
async function jouer(o, dest) {
  const carte = pile(E.jeu, o)[0];
  memoriser();
  sel = null;
  conseil = null;
  dire('');
  const animation = avecAnimation(() => deplacer(E.jeu, o, dest), { duree: 240 });
  sauver();
  vibrer('pose');
  if (dest.loc === 'found') {
    son.montee(carte.r);
    setTimeout(() => racine && etincelles($(`#sol-table .found[data-i="${dest.i}"]`, racine), { n: 8, taille: 11, portee: 110 }), 200);
  } else son.pose();
  if (estGagne(E.jeu)) {
    occupe = true;
    const ici = partie;
    await animation;
    if (ici !== partie) return;
    return victoire();
  }
  proposerDeFinir();
}

function toucherPioche() {
  sel = null;
  memoriser();
  avecAnimation(() => {
    const r = piocher(E.jeu);
    if (r === 'vide') {
      E.historique.pop();
      dire('Il n’y a plus de cartes à piocher.');
      son.refus();
    } else {
      dire(r === 'retour' ? 'Les cartes sont revenues dans la pioche.' : '');
      son.carte();
      vibrer();
    }
  }, { decalage: 50, duree: 220 });
  sauver();
}

// ---------- Glisser une carte ----------

function origineDe(el) {
  const loc = el.dataset.loc;
  return { loc, i: loc === 'waste' ? 0 : Number(el.dataset.i), k: loc === 'tab' ? Number(el.dataset.k) : 0 };
}

function doigtPose(e) {
  if (occupe || glisse || E?.gagne || e.button > 0) return;
  const el = e.target.closest('.card:not(.back):not(.under)');
  if (!el || !['waste', 'found', 'tab'].includes(el.dataset.loc)) return;
  const o = origineDe(el);
  if (!pile(E.jeu, o)) return;
  glisse = { o, id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, el, cartes: null, penche: 0 };
  window.addEventListener('pointermove', doigtBouge);
  window.addEventListener('pointerup', doigtLeve);
  window.addEventListener('pointercancel', doigtLeve);
}

function doigtBouge(e) {
  const g = glisse;
  if (!g || e.pointerId !== g.id) return;
  const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
  if (!g.cartes) {
    if (Math.hypot(dx, dy) < 9) return; // simple toucher, doigt un peu tremblant
    if (sel || conseil) {
      sel = null;
      conseil = null;
      dessiner();
    }
    const { loc, i, k } = g.o;
    g.cartes = [...$('#sol-table', racine).querySelectorAll(loc === 'tab' ? `.card[data-loc="tab"][data-i="${i}"]` : `.card[data-loc="${loc}"]${loc === 'found' ? `[data-i="${i}"]` : ''}`)]
      .filter((c) => loc !== 'tab' || Number(c.dataset.k) >= k);
    g.cartes.forEach((c) => c.classList.add('glisse'));
    montrerCibles(g.o);
    dire('');
    son.carte();
    vibrer();
  }
  // la carte penche dans le sens du mouvement
  g.penche += (Math.max(-9, Math.min(9, (e.clientX - g.x) * 1.4)) - g.penche) * 0.25;
  g.x = e.clientX;
  g.cartes.forEach((c, n) => { c.style.transform = `translate(${dx}px, ${dy}px) rotate(${g.penche.toFixed(1)}deg) scale(${n ? 1.04 : 1.06})`; });
}

/** La destination permise la mieux recouverte par la carte (large tolérance), ou null. */
function destinationSous(o, carte) {
  const a = carte.getBoundingClientRect(), marge = a.width * 0.45;
  let choix = null, mieux = 0;
  for (const d of ciblesPour(o)) {
    // les quatre fondations n'en font qu'une : inutile de viser la bonne
    const els = d.loc === 'found' ? [...$('#sol-table', racine).querySelectorAll('.found')] : [elementCible(d)];
    const rs = els.map((x) => x.getBoundingClientRect());
    const g = Math.min(...rs.map((x) => x.left)) - marge, dr = Math.max(...rs.map((x) => x.right)) + marge;
    const h = Math.min(...rs.map((x) => x.top)) - marge, b = Math.max(...rs.map((x) => x.bottom)) + marge;
    const surface = Math.max(0, Math.min(a.right, dr) - Math.max(a.left, g)) * Math.max(0, Math.min(a.bottom, b) - Math.max(a.top, h));
    if (surface > mieux && surface > a.width * a.height * 0.25) {
      mieux = surface;
      choix = d;
    }
  }
  return choix;
}

function lacherGlisse() {
  window.removeEventListener('pointermove', doigtBouge);
  window.removeEventListener('pointerup', doigtLeve);
  window.removeEventListener('pointercancel', doigtLeve);
  const g = glisse;
  glisse = null;
  return g;
}

function doigtLeve(e) {
  if (!glisse || e.pointerId !== glisse.id) return;
  const g = lacherGlisse();
  if (!g.cartes || !racine) return;
  finGlisse = performance.now();
  // on redresse les cartes avant de mesurer d'où elles repartent
  g.cartes.forEach((c) => { c.style.transform = c.style.transform.replace(/ rotate.*$/, ''); });
  const dest = e.type === 'pointerup' ? destinationSous(g.o, g.cartes[0]) : null;
  if (dest) return jouer(g.o, dest);
  avecAnimation(() => {}, { duree: 260 }); // retour à la place de départ
  son.pose();
  dire('Cette carte ne va pas ici. Les places possibles brillent quand vous la tenez.');
}

// ---------- Toucher ----------

/** Secoue la carte (retrouvée par sa clé : l'affichage vient peut-être d'être refait). */
function refuser(el) {
  secouer($(`#sol-table [data-cle="${el.dataset.cle}"]`, racine) || el);
  son.refus();
  vibrer('refus');
}

async function toucher(loc, i, k, el) {
  if (occupe) return;
  if (E.gagne) return dire('La partie est gagnée.', ['Nouvelle partie', () => nouvelle()]);
  conseil = null;
  if (loc === 'stock') {
    return toucherPioche();
  }
  if (sel) {
    // 1) la sélection va-t-elle là où l'on vient de toucher ?
    if ((loc === 'tab' || loc === 'found') && estPermis(E.jeu, sel, { loc, i })) return jouer(sel, { loc, i });
    // 2) même carte touchée une deuxième fois : rangement automatique
    if (memeOrigine(sel, { loc, i }) && (loc !== 'tab' || sel.k === k)) {
      const dest = destinationAuto(E.jeu, sel);
      if (dest) return jouer(sel, dest);
      sel = null;
      dessiner();
      refuser(el);
      return dire('Cette carte ne peut aller nulle part pour l’instant.');
    }
  }
  // 3) sinon, on sélectionne la carte touchée (si elle est visible)
  const o = loc === 'waste' ? { loc, i: 0, k: 0 } : loc === 'found' ? { loc, i, k: 0 } : { loc, i, k };
  const avait = sel;
  sel = pile(E.jeu, o) && (loc !== 'tab' || k >= 0) ? o : null;
  if (sel && unToucher && loc !== 'found') {
    const dest = destinationAuto(E.jeu, sel);
    if (dest) return jouer(sel, dest);
  }
  dessiner();
  if (sel) {
    son.carte();
    vibrer();
    dire(ciblesPour(sel).length ? 'Touchez une place qui brille, ou touchez la carte encore une fois.' : 'Cette carte n’a pas de place pour l’instant.');
  } else if (avait) {
    dire('Impossible de poser cette carte ici.');
    refuser(el);
  } else dire('');
}

/** Le coup suivant du chemin en cours, ou d'un nouveau chemin (le solveur cherche en arrière-plan). */
async function chercherIndice() {
  const suite = () => {
    while (E.plan?.length && estFaite(E.jeu, E.plan[0])) E.plan.shift();
    return E.plan?.length ? versCoup(E.jeu, E.plan[0]) : null;
  };
  const connu = suite();
  if (connu) return { coup: connu };
  const reponse = await fabrique.calculer({ jeu: E.jeu, historique: E.depart ? [E.depart, ...E.historique] : E.historique });
  E.plan = reponse.chemin || null; // le chemin suivi par les indices, gardé avec la partie
  const coup = suite();
  if (coup || reponse.retour) return coup ? { coup } : reponse;
  return { coup: reponse.aucun ? null : indice(E.jeu) };
}

async function montrerIndice() {
  if (E.gagne || occupe) return;
  sel = null;
  const ici = partie, jeu = JSON.stringify(E.jeu), patience = setTimeout(() => ici === partie && dire('Je réfléchis…'), 250);
  const { coup: c = null, retour } = await chercherIndice();
  clearTimeout(patience);
  if (ici !== partie || occupe || jeu !== JSON.stringify(E.jeu)) return; // on a quitté l'écran, ou joué sans attendre
  conseil = c;
  if (retour) {
    son.indice();
    dessiner();
    return dire(`Je ne vois plus comment gagner d’ici. Je vous ramène ${retour > E.historique.length ? 'au début de cette donne' : `au dernier bon endroit (${pluriel(retour, 'coup', 'coups')} en arrière)`} ?`, ['Oui, revenir', () => revenirEnArriere(retour)]);
  }
  if (c) E.indices++;
  if (!c) dire('Plus aucune carte ne peut bouger.', ['Nouvelle partie', () => nouvelle()]);
  else if (c.pioche) dire('Touchez la pioche, entourée en jaune.');
  else dire(`Déplacez ${nomCarteAvecArticle(pile(E.jeu, c.o)[0])} vers l’endroit entouré en jaune.`);
  son.indice();
  sauver();
  dessiner();
}

/** Annule plusieurs coups d'un seul geste (jusqu'au début de la partie s'il le faut). */
function revenirEnArriere(n) {
  if (occupe || E.gagne) return;
  E.annulations++;
  sel = null;
  conseil = null;
  avecAnimation(() => {
    const debut = n > E.historique.length;
    E.jeu = debut ? cloner(E.depart) : E.historique[E.historique.length - n];
    E.historique.length = debut ? 0 : E.historique.length - n;
  }, { duree: 320 });
  son.carte();
  vibrer();
  sauver();
  dire('Voilà ! D’ici, on peut encore gagner.');
}

function annuler() {
  if (occupe || E.gagne || !E.historique.length) return;
  E.annulations++;
  sel = null;
  conseil = null;
  avecAnimation(() => { E.jeu = E.historique.pop(); }, { duree: 240 });
  son.carte();
  vibrer();
  sauver();
  dire('Dernier coup annulé.');
}

async function monter() {
  if (E.gagne || occupe) return;
  memoriser();
  occupe = true;
  // une carte après l'autre, pour bien voir où elles vont
  let n = 0;
  const ici = partie;
  for (;;) {
    const avant = cloner(E.jeu);
    const fait = await avecAnimation(() => monterUne(E.jeu), { duree: 240 });
    if (ici !== partie) return; // on a quitté l'écran pendant l'animation
    if (!fait) { E.jeu = avant; break; }
    n++;
  }
  occupe = false;
  if (!n) {
    E.historique.pop();
    sel = null;
    conseil = null;
    dessiner();
    return dire('Aucune carte ne peut monter pour l’instant.');
  }
  dire(`${pluriel(n, 'carte rangée', 'cartes rangées')}.`);
  vibrer('pose');
  await apresCoup();
}

// Monte une seule carte (la plus petite possible) ; renvoie true si une carte a bougé.
function monterUne(J) {
  const origines = [];
  if (J.waste.length) origines.push({ loc: 'waste', i: 0, k: 0 });
  J.tab.forEach((col, i) => { if (col.length) origines.push({ loc: 'tab', i, k: col.length - 1 }); });
  origines.sort((a, b) => pile(J, a)[0].r - pile(J, b)[0].r);
  for (const o of origines) {
    const f = fondationPour(J, pile(J, o)[0]);
    if (f >= 0) {
      son.montee(pile(J, o)[0].r);
      return deplacer(J, o, { loc: 'found', i: f });
    }
  }
  return false;
}

async function toutRanger() {
  if (occupe) return;
  memoriser();
  occupe = true;
  dire('');
  const ici = partie;
  while (ici === partie && await avecAnimation(() => monterUne(E.jeu), { duree: 130 }));
  if (ici !== partie) return;
  occupe = false;
  await apresCoup();
}

async function demanderNouvelle(niveau) {
  if (occupe) return;
  if (partieCommencee()) {
    const ok = options.defi
      ? await demander({ titre: 'Recommencer ?', texte: 'La partie en cours sera abandonnée.', oui: 'Oui, recommencer', non: 'Non, continuer' })
      : await confirmer('La partie en cours sera abandonnée.', 'Oui, nouvelle partie');
    if (!ok) return;
  }
  nouvelle(options.defi?.niveau || niveau);
}

function menu() {
  const mini = (a) => `<span class="mini" style='${imageSkin(a).join(':')}'>${carteHtml({ s: 0, r: 13, up: false }, '', 'left:0', '', a)}${carteHtml({ s: 1, r: 1, up: true }, '', 'left:14px;top:8px', '', a)}</span>`;
  ouvrirMenu('Solitaire', [
    options.defi
      ? { type: 'action', nom: 'Recommencer', icone: 'recommencer', principal: true, surClic: () => demanderNouvelle() }
      : { type: 'choix', titre: 'Commencer une nouvelle partie', valeur: '', ferme: true, surChoix: demanderNouvelle,
        options: Object.keys(NIVEAUX).map((n) => ({ id: n, nom: NOMS[n], detail: DESCRIPTIONS[n] })) },
    { type: 'choix', titre: 'Les cartes', apercus: true, valeur: skin.id, surChoix: choisirApparence,
      options: APPARENCES.map((a) => ({ id: a.id, nom: a.nom, apercu: mini(a) })) },
    { type: 'choix', titre: 'Le tapis', apercus: true, valeur: tapis(), surChoix: (id) => { ecrire('solitaire.tapis', id); poserTapis(); },
      options: TAPIS.map((x) => ({ id: x.id, nom: x.nom, apercu: `<i class="pastille-tapis" data-tapis="${x.id}"></i>` })) },
    { type: 'bascule', nom: 'Un seul toucher suffit', detail: 'La carte touchée va seule à sa place.', valeur: unToucher,
      surChoix: (v) => { unToucher = v; ecrire('solitaire.unToucher', v); } },
    ...rubriqueAmbiance(),
    { type: 'regles', titre: 'Comment jouer ?', texte: `<ul>
      <li>Le but : ranger les quatre familles en haut à droite, de l’As au Roi.</li>
      <li>Dans les colonnes, on pose une carte sur la suivante de l’autre couleur : un 7 rouge sur un 8 noir.</li>
      <li>Une colonne vide n’accepte qu’un Roi.</li>
      <li>Glissez une carte, ou touchez-la puis touchez sa place. Deux touchers la rangent toute seule.</li></ul>` },
  ]);
}

const poserTapis = () => { document.body.dataset.tapis = tapis(); };

/** Change l'apparence des cartes (l'image est chargée avant, pour ne rien voir clignoter). */
async function choisirApparence(id) {
  const a = apparence(id);
  if (a.planche) {
    const image = new Image();
    image.src = urlPlanche(a);
    await image.decode().catch(() => {});
  }
  skin = a;
  ecrire('solitaire.apparence', a.id);
  if (racine && !occupe) dessiner();
}

function construire() {
  racine.innerHTML = `${FIGURES}
    <div class="sol-body">
      <div class="table" id="sol-table"></div>
      <div class="sol-side">
        <div class="coach" id="sol-status" aria-live="polite"></div>
        <div class="outils">
          <button class="outil" id="sol-undo">${ICONES.annuler}Annuler</button>
          <button class="outil" id="sol-hint">${ICONES.indice}Indice</button>
          <button class="outil" id="sol-collect">${ICONES.monter}Monter</button>
        </div>
      </div>
    </div>`;
  $('#sol-table', racine).addEventListener('pointerdown', doigtPose);
  $('#sol-table', racine).addEventListener('click', (e) => {
    if (performance.now() - finGlisse < 350) return;
    const t = e.target.closest('[data-loc]');
    if (!t) return;
    const carte = e.target.closest('.card') || t;
    toucher(t.dataset.loc, Number(t.dataset.i || 0), t.dataset.k === undefined ? -1 : Number(t.dataset.k), carte);
  });
  $('#sol-undo', racine).addEventListener('click', annuler);
  $('#sol-hint', racine).addEventListener('click', montrerIndice);
  $('#sol-collect', racine).addEventListener('click', monter);
  observateur = () => { if (!occupe && !glisse) dessiner(); };
  window.addEventListener('resize', observateur);
  let hauteurCommandes = 0;
  surveillance = new ResizeObserver(([e]) => {
    const h = Math.round(e.contentRect.height);
    if (h === hauteurCommandes) return;
    hauteurCommandes = h;
    if (!occupe && !glisse && E) dessiner();
  });
  surveillance.observe($('.sol-side', racine));
}

// ---------- Module ----------

export default {
  id: 'solitaire',
  nom: 'Solitaire',
  description: 'Le classique, à glisser du doigt',
  paysage: true,
  menu,
  icone: `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="3" y="3" width="58" height="58" rx="13" fill="#1F6B52"/><g transform="rotate(-13 26 36)"><rect x="11" y="13" width="28" height="40" rx="4.5" fill="#fff"/><rect x="13.5" y="15.5" width="23" height="35" rx="3" fill="#2F4F9E"/><circle cx="25" cy="33" r="7" fill="none" stroke="#fff" stroke-width="1.8"/></g><g transform="rotate(9 40 36)"><rect x="25" y="12" width="29" height="41" rx="4.5" fill="#fff" stroke="#0002"/><text x="33" y="27" fill="#C0262D" font-size="15" font-weight="700" text-anchor="middle" font-family="Atkinson Hyperlegible, sans-serif">A</text><path d="M41 49c-7-5-9-8-9-11.5 0-5.5 7-6.5 9-1.5 2-5 9-4 9 1.5 0 3.5-2 6.5-9 11.5z" fill="#C0262D"/></g></svg>`,

  resume() {
    options = {};
    charger();
    return partieCommencee() ? `Partie en cours (${NOMS[E.niveau].toLowerCase()}), ${pluriel(E.jeu.moves, 'coup')}` : '';
  },

  monter(conteneur, opts = {}) {
    racine = conteneur;
    options = opts;
    skin = apparence(lire('solitaire.apparence', 'classique'));
    charger();
    if (E && options.defi && E.niveau !== options.defi.niveau) E = null;
    sel = null;
    conseil = null;
    occupe = false;
    unToucher = lire('solitaire.unToucher', false);
    poserTapis();
    construire();
    if (!E || (options.defi && E.gagne)) nouvelle(options.defi?.niveau || 'facile');
    else {
      dessiner();
      if (!E.gagne && estGagne(E.jeu)) victoire(); // quittée pendant que la dernière carte se posait
      else if (E.gagne) dire('Partie gagnée.', ['Nouvelle partie', () => nouvelle()]);
      else {
        chrono.demarrer(E.duree);
        dire('Votre partie a été retrouvée.');
        proposerDeFinir();
      }
      commanderDonne(E.niveau);
    }
  },

  demonter() {
    lacherGlisse();
    sauver();
    chrono.fin();
    window.removeEventListener('resize', observateur);
    surveillance?.disconnect();
    partie++;
    racine = null;
  },
};
