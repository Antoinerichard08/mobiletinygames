// Écran « Aventure » : la route des jours. Un long paysage en pixel art qu'on remonte du doigt, de la plage aux étoiles.
// Le jour 1 est en bas. Un seul jour est ouvert à la fois. On voit les deux suivants, puis des nuages cachent la suite
// (brume.js) : chaque paysage se découvre en y arrivant. On peut tirer un peu sur les nuages, la route redescend toute seule.
// Le paysage est peint par bandes, seulement près de l'écran (paysage.js), et les étapes sont créées de même, dix par
// dix : la route peut être aussi longue qu'on veut. Ce qui vole est dans ambiance.js, ce qui bouge sur place dans vivants.js.
import { retourFerme } from '../core/retour.js';
import { demander } from '../core/dialogue.js';
import { $, chargerStyle } from '../core/outils.js';
import { animer, attendre, pop, mouvementReduit, COURBE_REBOND } from '../core/mouvement.js';
import { S, sprite } from '../core/tuiles.js';
import { niveau, etat, niveauCourant, statut, prendreDerniere, ouvrirDemain, themeDuJour, totalEtoilesCarte, estPasse, passerLeJour, PRIX_PASSER, PAR_THEME, JOURS_PREVUS } from './niveaux.js';
import { limites, bord, joursAvantPaysage, dessinerNuages, teinteNuages, TUILE, DESSUS } from './brume.js';
import { son } from '../core/ambiance.js';
import { laisserArriver } from '../core/doigt.js';
import { definirFond, FONDS_ROUTE } from '../core/fonds.js';
import { liste as listeMissions, coffreOuvert, BONUS_COFFRE } from './missions.js';
import { solde } from '../core/etoiles.js';
import { modeDev } from '../core/config.js';
import { revenir } from '../core/navigation.js';
import { JEUX } from '../registre.js';
import { ICONE } from '../ile/icones.js';
import { PAS, BAS, DESSINS, ecart, route, objets, peindre } from './paysage.js';
import { vivant, animerObjet } from './vivants.js';
import { creerAmbiance } from './ambiance.js';

chargerStyle(new URL('./carte.css', import.meta.url));

const BANDE = 105; // hauteur d'une bande peinte, en pixels d'art
const ETOILE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.8 6 6.5.7-4.9 4.4 1.4 6.4L12 16.9 6.2 20.1l1.4-6.4L2.7 9.3l6.5-.7z"/></svg>';

let racine = null;
let M = null; // le monde affiché : { px, l, total, courant, hautMonde, butee, bord, marge, e, bandes: Map, lots: Map }
let ambiance = null;
let images = null;
let attenteImage = 0; // une mise à jour est déjà prévue
let avance = false; // une bande sera peinte d'avance
let dernierHaut = 0;
let surRedimension = null;
let doigt = false; // un doigt est posé sur la route
let attenteButee = 0;
let reserve = 0; // des nuages en plus au-dessus de l'écran, les jours où ils vont se lever
const bancs = new Map(); // les nuages déjà peints : clé → image

const charger = (nom) => new Promise((ok, non) => { const i = new Image(); i.onload = () => ok(i); i.onerror = non; i.src = new URL(`../../assets/ile/${nom}.png`, import.meta.url); });
const toutesImages = () => (images ||= Promise.all(['route', 'sprites', 'batiments'].map(charger)).then(([r, s, b]) => ({ route: r, sprites: s, batiments: b })).catch((e) => { images = null; throw e; }));

const vue = () => $('.rt-vue', racine);
/** Un point du monde (pixels d'art) → pixels d'écran dans .rt-monde. */
const xEcran = (x) => M.marge + (Math.floor(M.l / 2) + x + 0.5) * M.px;
const yEcran = (a) => (M.hautMonde - a) * M.px;
const altitude = (n) => (n - 1) * PAS;
const dessinRoute = ([c, r], classe = '') => `<span class="rt-dessin ${classe}" style="--c:${c};--r:${r}" aria-hidden="true"></span>`;

// ---------- Le monde ----------

function construireMonde() {
  const e = etat(), courant = niveauCourant(e);
  const scene = racine.firstElementChild, L = scene.clientWidth || window.innerWidth, H = scene.clientHeight || window.innerHeight;
  const px = Math.min(L, H) >= 600 ? 4 : 3;
  const l = Math.ceil(L / px / 2) * 2;
  // la route est dessinée pour l'année entière, puis toujours jusqu'au bout du thème en cours
  const total = courant <= JOURS_PREVUS ? JOURS_PREVUS : Math.ceil((courant + 1) / PAR_THEME) * PAR_THEME;
  // le monde s'arrête dans les nuages ; butee : le défilement (en pixels d'écran) où il s'arrête au repos
  const lim = limites(courant, total, H / px);
  M = { px, l, total, courant, hautMonde: lim.sommet, butee: (lim.sommet - lim.repos) * px, bord: lim.bord, marge: Math.floor((L - l * px) / 2), e, bandes: new Map(), lots: new Map() };
  scene.style.setProperty('--px', `${px}px`);

  const monde = $('.rt-monde', racine), anniversaire = total === JOURS_PREVUS;
  monde.style.height = `${(M.hautMonde - BAS) * px}px`;
  monde.innerHTML = `
    <div class="rt-fin" style="top:${yEcran(altitude(total) + 62)}px"><b>${anniversaire ? 'Une année de route !' : 'La route continue…'}</b><small>${anniversaire ? 'Un grand coffre vous attend au jour 365.' : 'Toujours un nouveau jour, demain.'}</small></div>
    <div class="rt-voyageuse">${voyageuse(courant)}</div>
    ${lim.couvert ? '<div class="rt-nuages" aria-hidden="true"><i class="loin"></i><i class="pres"></i><p></p></div>' : ''}`;
  if (lim.couvert) poserNuages(courant);
  placerVoyageuse(courant);
  const toile = $('.rt-ambiance', racine);
  ambiance.theme(themeDuJour(courant).id);
  if (!mouvementReduit()) ambiance.taille(Math.ceil(L / px), Math.ceil(H / px));
  toile.style.width = `${Math.ceil(L / px) * px}px`;
  toile.style.height = `${Math.ceil(H / px) * px}px`;
  $('.rt-plaque small', racine).textContent = `${totalEtoilesCarte(e)} ★ sur la route`;
  dessinerHud(e);
}

/** Les nuages, du bas de ce qu'on voit jusqu'en haut du monde : deux bancs qui glissent l'un devant l'autre. */
function poserNuages(courant) {
  const el = $('.rt-nuages', racine), teinte = teinteNuages(themeDuJour(courant).id), h = M.hautMonde - M.bord, n = joursAvantPaysage(courant);
  el.style.height = `${h * M.px}px`;
  // le banc du fond ne dépasse que par le bas : inutile de le peindre en entier
  for (const [nom, graine, debut, fin] of [['loin', 40, Math.max(0, h - 90), h + 9], ['pres', 12, -reserve, h]]) {
    const cle = `${nom} ${courant} ${debut} ${fin}`;
    if (!bancs.has(cle)) {
      const toile = document.createElement('canvas');
      dessinerNuages(toile, fin - debut, graine + courant, teinte);
      if (bancs.size > 5) bancs.clear();
      bancs.set(cle, toile.toDataURL());
    }
    $(`.${nom}`, el).style.cssText = `top:${debut * M.px}px;height:${(fin - debut) * M.px}px;background-image:url(${bancs.get(cle)});background-size:${TUILE * M.px}px auto`;
  }
  const mot = $('p', el);
  mot.textContent = n === 1 ? 'Un nouveau paysage, juste derrière !' : `Un nouveau paysage dans ${n} jours`;
  mot.style.bottom = `${2 * M.px}px`; // au ras des nuages, pour ne pas passer sous la pancarte
}

/** Les dix étapes d'un thème et sa pancarte (rien de ce que les nuages cachent). */
function htmlLot(lot) {
  const { l, px, total, e } = M;
  let html = '';
  for (let n = lot * PAR_THEME + 1; n <= Math.min(total, (lot + 1) * PAR_THEME); n++) {
    if (altitude(n) > M.bord) break;
    const def = niveau(n), st = statut(n, e), best = st === 'gagne' ? e.etoiles[n] || 0 : 0, passe = estPasse(n, e);
    const genre = st === 'gagne' ? 'gagne' : st === 'ouvert' ? 'ouvert' : 'ferme';
    const pastille = DESSINS.etapes[def.grandDefi ? `grand${genre[0].toUpperCase()}${genre.slice(1)}` : genre];
    const jeu = JEUX.find((j) => j.id === def.jeu);
    const etatTexte = passe ? 'passé, à gagner quand vous voulez' : { gagne: `réussi, ${best} étoile${best > 1 ? 's' : ''} sur 3`, ouvert: 'à jouer aujourd’hui', demain: 's’ouvre demain', verrouille: 'fermé' }[st];
    html += `<button class="rt-jour ${st}" data-n="${n}" style="left:${xEcran(ecart(n, l))}px;top:${yEcran(altitude(n))}px" aria-label="Jour ${n}, ${etatTexte}${st === 'verrouille' ? '' : `, ${def.nomJeu}`}">
      ${dessinRoute(pastille)}<b>${n}</b>
      ${st === 'verrouille' || st === 'demain' ? `<i class="rt-cadenas">${ICONE.cadenas}</i>` : `<i class="rt-jeu">${jeu?.icone || ''}</i>`}
      ${st === 'gagne' ? `<span class="rt-etoiles">${[0, 1, 2].map((k) => `<i class="${k < best ? 'on' : ''}">${ETOILE}</i>`).join('')}</span>` : ''}
      ${def.cadeau && (passe || st !== 'gagne') ? `<span class="rt-cadeau ${def.cadeau}" title="${def.etoilesCadeau} étoiles">${CADEAUX[def.cadeau]}</span>` : ''}
      ${st === 'ouvert' ? '<span class="rt-bulle">Jouer</span>' : st === 'demain' ? '<span class="rt-bulle demain">Demain</span>' : ''}
    </button>`;
    if ((n - 1) % PAR_THEME === 0) { // la pancarte du thème, au bord de la route, là où il y a de la place
      const a = altitude(n) - PAS / 2, x = n === 1 ? ecart(1, l) : route(a, l).x, cote = x > 0 ? -1 : 1;
      const milieu = (x + cote * (l / 2 + 8)) / 2 + cote * 2;
      html += `<div class="rt-pancarte" style="left:${xEcran(milieu)}px;top:${yEcran(a)}px;max-width:${Math.floor((l / 2 - 14 + Math.abs(x)) * px)}px"><b>${def.nomTheme}</b><small>jours ${n} à ${Math.min(total, n + PAR_THEME - 1)}</small></div>`;
    }
  }
  return html;
}

/** Crée les étapes proches de l'écran, oublie les autres. */
function monterJours() {
  const v = vue(), haut = M.hautMonde - v.scrollTop / M.px, bas = haut - v.clientHeight / M.px;
  const lotDe = (a) => Math.max(0, Math.min(Math.ceil(M.total / PAR_THEME) - 1, Math.floor((a / PAS) / PAR_THEME)));
  const premier = lotDe(bas - PAS * 2), dernier = lotDe(haut + PAS * 2);
  for (let k = premier; k <= dernier; k++) {
    if (M.lots.has(k)) continue;
    const el = document.createElement('div');
    el.className = 'rt-lot';
    el.innerHTML = htmlLot(k);
    $('.rt-monde', racine).append(el);
    M.lots.set(k, el);
  }
  for (const [k, el] of M.lots) if (k < premier - 1 || k > dernier + 1) { el.remove(); M.lots.delete(k); }
}

const CADEAUX = {
  cadeau: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h18v4H3z" fill="#ff8fb0"/><path d="M5 13h14v8H5z" fill="#e0517f"/><path d="M10.5 9h3v12h-3z" fill="#ffe27a"/><path d="M12 9C9 9 6.5 4.2 9.3 3.8 11.4 3.5 12 9 12 9s.6-5.5 2.7-5.2C17.5 4.2 15 9 12 9z" fill="#ffc93c"/></svg>',
  coffre: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11V9a5 5 0 0 1 5-5h8a5 5 0 0 1 5 5v2z" fill="#d38c35"/><path d="M3 11h18v9H3z" fill="#a5642a"/><path d="M6 4.5h2.5V20H6zM15.5 4.5H18V20h-2.5zM3 10h18v2H3z" fill="#ffd84a"/><path d="M10 9.5h4V14h-4z" fill="#fff0a0"/></svg>',
};

/** Qui voyage : à pied, puis en montgolfière au-dessus des nuages, puis en fusée. */
function voyageuse(n, pas = 0) {
  const t = themeDuJour(n).id;
  if (t === 'nuages') return dessinRoute(DESSINS.montgolfiere, 'vole');
  if (t === 'etoiles') return dessinRoute(DESSINS.fusee, 'vole');
  return sprite(S.habitant(2, pas), 16 * M.px);
}
/** Elle attend à côté de l'étape, du côté où il y a de la place. */
function placeVoyageuse(n) {
  const x = ecart(n, M.l), vole = ['nuages', 'etoiles'].includes(themeDuJour(n).id);
  return { x: x + (x > 0 ? -1 : 1) * (vole ? 29 : 21), a: altitude(n) - (vole ? 14 : 10) };
}
function placerVoyageuse(n) {
  const p = placeVoyageuse(n), el = $('.rt-voyageuse', racine);
  el.style.left = `${xEcran(p.x)}px`;
  el.style.top = `${yEcran(p.a)}px`;
}

/** Peint tout de suite les bandes visibles, puis d'avance leurs voisines, une par une, quand le téléphone a le temps. */
async function peindreAutour() {
  const im = await toutesImages();
  if (!racine || !M) return;
  const v = vue(), haut = v.scrollTop / M.px, bas = haut + v.clientHeight / M.px, derniere = Math.ceil((M.hautMonde - BAS) / BANDE) - 1;
  const de = Math.max(0, Math.floor(haut / BANDE)), a = Math.min(derniere, Math.floor(bas / BANDE));
  for (let k = de; k <= a; k++) peindreBande(k, im);
  for (const [k, poses] of M.bandes) if (k < de - 3 || k > a + 3) { poses.forEach((el) => el.remove()); M.bandes.delete(k); }
  const suivante = [de - 1, a + 1, de - 2, a + 2].find((k) => k >= 0 && k <= derniere && !M.bandes.has(k));
  if (suivante === undefined || avance) return;
  avance = true;
  (window.requestIdleCallback || ((f) => setTimeout(f, 60)))(() => { avance = false; if (racine && M) { peindreBande(suivante, im); peindreAutour(); } }, { timeout: 400 });
}
function peindreBande(k, im) {
  if (M.bandes.has(k)) return;
  const c = document.createElement('canvas'), monde = $('.rt-monde', racine), calme = mouvementReduit();
  c.className = 'rt-bande';
  const h = Math.min(BANDE, M.hautMonde - BAS - k * BANDE), bas = M.hautMonde - k * BANDE - h;
  if (h <= 0) return;
  peindre(c, bas, h, M.l, im, { courant: M.courant, total: M.total, sans: calme ? null : vivant });
  c.style.cssText = `left:${M.marge}px;top:${k * BANDE * M.px}px;width:${M.l * M.px}px;height:${h * M.px}px`;
  monde.prepend(c);
  const poses = [c];
  if (!calme) for (const o of objets(bas, bas + h, M.l, Math.floor((M.total - 1) / PAR_THEME))) {
    if (o.a < bas || o.a >= bas + h) continue; // il est à la bande voisine
    const el = animerObjet(o, M.marge + (Math.floor(M.l / 2) + o.x - 16) * M.px, (M.hautMonde - o.a - 32) * M.px, M.px);
    if (el) { c.after(el); poses.push(el); }
  }
  M.bandes.set(k, poses);
}

// ---------- L'interface ----------

function dessinerHud(e) {
  const missions = listeMissions(), faites = missions.filter((m) => m.faite).length;
  const st = statut(M.courant, e), def = niveau(M.courant);
  $('.rt-solde b', racine).textContent = modeDev() ? '∞' : solde();
  $('#rt-missions', racine).innerHTML = `<span class="rt-ic">${ICONE.coche}</span><span>Missions</span><b>${faites}/3</b>`;
  $('#rt-missions', racine).classList.toggle('finies', coffreOuvert());
  const jouer = $('#rt-jouer', racine);
  jouer.classList.toggle('attente', st !== 'ouvert');
  jouer.innerHTML = st === 'ouvert'
    ? `<span>Jouer le jour ${M.courant}</span><small>${def.nomJeu}</small>`
    : `<span>Jour ${M.courant} : demain</span><small>Rejouez un jour passé !</small>`;
}

/** À chaque glissement : le nom du paysage, les bandes à peindre, le bouton pour revenir à son jour. */
function suivre() {
  attenteImage = 0;
  if (!racine || !M) return;
  const v = vue();
  ambiance.defiler((dernierHaut - v.scrollTop) / M.px);
  dernierHaut = v.scrollTop;
  clearTimeout(attenteButee);
  if (v.scrollTop < M.butee - 1) attenteButee = setTimeout(redescendre, 110);
  const n = Math.max(1, Math.min(M.courant, Math.round((M.hautMonde - (v.scrollTop + v.clientHeight * 0.5) / M.px) / PAS + 1)));
  const t = themeDuJour(n), plaque = $('.rt-plaque', racine);
  if (plaque.dataset.theme !== t.id) {
    const premiere = !plaque.dataset.theme;
    plaque.dataset.theme = t.id;
    $('b', plaque).textContent = t.nom;
    if (!premiere) pop(plaque, 1.06);
    ambiance.theme(t.id);
    definirFond(FONDS_ROUTE[t.id]);
  }
  const y = yEcran(altitude(M.courant)) - v.scrollTop, retour = $('#rt-retour', racine);
  retour.hidden = y > 60 && y < v.clientHeight - 90;
  retour.classList.toggle('bas', y > v.clientHeight / 2);
  monterJours();
  peindreAutour();
}
/** On a trop tiré sur les nuages : une fois le doigt levé, la route redescend doucement. */
function redescendre() {
  const v = racine && vue();
  if (!v || !M || doigt || v.scrollTop >= M.butee - 1) return;
  v.scrollTo({ top: M.butee, behavior: mouvementReduit() ? 'auto' : 'smooth' });
}
const demanderSuivi = () => { if (!attenteImage) attenteImage = requestAnimationFrame(suivre); };

function viser(n, comportement = 'auto') {
  const v = vue();
  v.scrollTo({ top: Math.max(M.butee, yEcran(altitude(n)) - v.clientHeight * 0.52), behavior: mouvementReduit() ? 'auto' : comportement });
  monterJours();
}

// ---------- Fenêtres ----------

function fenetre(html) {
  return new Promise((resoudre) => {
    const fond = document.createElement('div');
    fond.className = 'sheet temp';
    fond.innerHTML = `<div class="sheet-box rt-fenetre" role="dialog" aria-modal="true">${html}</div>`;
    document.body.append(fond);
    laisserArriver();
    retourFerme(fond, () => fond.click()); // comme toucher à côté
    animer(fond.firstElementChild, [{ transform: 'translateY(50px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300 });
    fond.addEventListener('click', (ev) => {
      const b = ev.target.closest('button[data-r]');
      if (!b && ev.target !== fond) return;
      fond.remove();
      resoudre(b ? b.dataset.r : '');
    });
    fond.querySelector('.btn.primary, .btn')?.focus({ preventScroll: true });
  });
}

async function ouvrirJour(n) {
  const e = etat(), def = niveau(n), st = statut(n, e), best = st === 'gagne' ? e.etoiles[n] || 0 : 0, passe = estPasse(n, e);
  const tete = `<p class="rt-theme">${def.nomTheme}</p><h3>Jour ${n}${def.grandDefi ? ' · Grand défi' : ''}</h3>`;
  const cadeaux = [def.cadeau ? `${def.cadeau === 'coffre' ? 'un coffre' : 'un cadeau'} de ${def.etoilesCadeau} ★` : '', def.pieces ? `${def.pieces} pièces de puzzle` : ''].filter(Boolean).join(' et ');
  const promesse = cadeaux && (passe || st !== 'gagne') ? `<p class="rt-note">Au bout : ${cadeaux} !</p>` : '';
  if (st === 'verrouille' || st === 'demain') son.ferme();
  if (st === 'verrouille') {
    const reste = n - M.courant;
    await fenetre(`${tete}<p class="rt-ferme"><i>${ICONE.cadenas}</i>Ce jour est encore fermé.</p>
      <p class="rt-note">Un nouveau jour s’ouvre chaque jour, l’un après l’autre. Vous en êtes au jour ${M.courant} : encore ${reste} jour${reste > 1 ? 's' : ''} de route.</p>${promesse}
      <div class="sheet-actions"><button class="btn primary" data-r="">D’accord</button></div>`);
    return;
  }
  if (st === 'demain') {
    const r = await fenetre(`${tete}<p class="rt-ferme"><i>${ICONE.horloge}</i>Ce jour s’ouvre demain.</p>
      <p class="rt-note">Belle étape aujourd’hui ! En attendant, rejouez un jour passé pour gagner les étoiles qui manquent.</p>${promesse}
      <div class="sheet-actions">${modeDev() ? '<button class="btn" data-r="ouvrir">Ouvrir tout de suite (essais)</button>' : ''}<button class="btn primary" data-r="">D’accord</button></div>`);
    if (r === 'ouvrir') { ouvrirDemain(); redessiner(); }
    return;
  }
  const criteres = [{ texte: def.jeu === 'backgammon' && def.longueur > 1 ? 'Gagner le match' : 'Gagner' }, ...def.bonus]
    .map((b, k) => `<li class="${k < best ? 'ok' : ''}"><i>${ETOILE}</i>${b.texte}</li>`).join('');
  const jeu = JEUX.find((j) => j.id === def.jeu);
  const r = await fenetre(`<div class="rt-entete">${jeu?.icone || ''}<div>${tete}</div></div>
    <p class="rt-objectif">${def.objectif}</p>
    <ul class="rt-criteres">${criteres}</ul>${promesse}${st === 'ouvert' ? '<p class="rt-note">Une partie lancée depuis l’accueil ou l’île compte aussi.</p>' : passe ? '<p class="rt-note">Vous avez passé ce jour. Ses étoiles vous attendent : revenez le gagner quand vous voulez !</p>' : ''}
    <div class="sheet-actions"><button class="btn" data-r="">Fermer</button><button class="btn primary" data-r="jouer">${st === 'gagne' && !passe ? 'Rejouer' : 'Jouer'}</button></div>
    ${st === 'ouvert' ? `<button class="rt-passer" data-r="passer">Trop difficile ? Passer ce jour pour ${PRIX_PASSER} ★</button>` : ''}`);
  if (r === 'jouer') location.hash = `#/niveau/${n}`;
  if (r === 'passer') proposerDePasser(n);
}

/** Un jour trop difficile : on le passe, mais cher, et jamais par mégarde. */
async function proposerDePasser(n) {
  const manque = PRIX_PASSER - solde();
  if (manque > 0) {
    await demander({ titre: `Il vous manque ${manque} ★`, texte: `Passer un jour coûte ${PRIX_PASSER} étoiles. Les parties, les missions et l’île en rapportent chaque jour. En attendant, les indices sont là pour vous aider !`, oui: 'D’accord' });
    return;
  }
  const oui = await demander({
    titre: `Passer le jour ${n} ?`,
    texte: `Cela coûte ${PRIX_PASSER} étoiles${modeDev() ? '' : `, et vous en avez ${solde()}`}. Le jour ${n + 1} s’ouvre tout de suite. Vous pourrez revenir gagner celui-ci quand vous voudrez.`,
    oui: `Passer pour ${PRIX_PASSER} ★`, non: 'Non, je réessaie',
  });
  if (!oui || !racine || !passerLeJour()) return;
  son.nouveau();
  const derniere = prendreDerniere();
  reserve = DESSUS;
  redessiner();
  arriver(derniere);
}

async function montrerMissions() {
  const lignes = listeMissions().map((m) => `
    <li class="${m.faite ? 'ok' : ''}">
      <span class="m-texte">${m.texte}</span>
      <span class="m-recompense">+${m.etoiles} ★</span>
      <span class="m-barre"><i style="width:${(m.progres / m.but) * 100}%"></i></span>
      <span class="m-progres">${m.faite ? 'Fait !' : `${m.progres} / ${m.but}`}</span>
    </li>`).join('');
  await fenetre(`
    <h3>Missions du jour</h3>
    <ul class="rt-missions">${lignes}</ul>
    <p class="rt-note">${coffreOuvert() ? 'Le coffre du jour est ouvert. De nouvelles missions arrivent demain !' : `Les trois missions faites ouvrent le coffre du jour : +${BONUS_COFFRE} ★.`}</p>
    <div class="sheet-actions"><button class="btn primary" data-r="">Fermer</button></div>`);
}

// ---------- Arrivée : les étoiles s'allument, puis on marche jusqu'au jour suivant ----------

async function arriver(derniere) {
  const n = derniere?.numero, suite = M.courant, marche = Boolean(derniere?.nouveau) && suite === n + 1;
  const decouverte = marche && themeDuJour(suite).id !== themeDuJour(n).id; // on entre dans un nouveau paysage
  if (!derniere || mouvementReduit()) { viser(suite); if (decouverte) annoncerPaysage(suite); return; }
  const jour = (k) => $(`.rt-jour[data-n="${k}"]`, racine), nuages = $('.rt-nuages', racine);
  viser(n);
  if (marche) { $('.rt-voyageuse', racine).innerHTML = voyageuse(n); placerVoyageuse(n); }
  // les nuages sont encore là où on les avait laissés
  const recul = marche && nuages ? (M.bord - bord(n)) * M.px : 0;
  if (recul) { nuages.style.transform = `translateY(${recul}px)`; $('p', nuages).style.opacity = 0; }
  await attendre(450);
  if (!racine) return;
  const etoiles = jour(n)?.querySelectorAll('.rt-etoiles i.on') || [];
  for (let k = derniere.avant; k < etoiles.length; k++) {
    son.etoile(k);
    animer(etoiles[k], [{ transform: 'scale(0) rotate(-60deg)' }, { transform: 'scale(1.6)', offset: 0.6 }, { transform: 'scale(1)' }], { duration: 420, easing: COURBE_REBOND });
    await attendre(220);
  }
  if (!marche || !racine) return;
  await attendre(200);
  if (!racine) return;
  const el = $('.rt-voyageuse', racine), depart = placeVoyageuse(n), but = placeVoyageuse(suite), duree = 2200, t0 = performance.now();
  viser(suite, 'smooth');
  if (recul) { // ils se lèvent à mesure qu'elle avance
    nuages.style.transform = $('p', nuages).style.opacity = '';
    animer($('p', nuages), [{ opacity: 0 }, { opacity: 0, offset: 0.8 }, { opacity: 1 }], { duration: 3000 });
    animer(nuages, [{ transform: `translateY(${recul}px)` }, { transform: 'none' }], { duration: decouverte ? 2600 : 1900, easing: 'cubic-bezier(.45, 0, .3, 1)' });
    son.nuages();
  }
  if (decouverte) setTimeout(() => { if (racine) annoncerPaysage(suite); }, 1500);
  await new Promise((fini) => {
    let image = -1;
    const pas = (t) => {
      if (!racine || !el.isConnected) return fini();
      const f = Math.min(1, (t - t0) / duree), g = f * f * (3 - 2 * f);
      // elle rejoint la route, la suit, puis s'arrête à côté de l'étape
      const a = depart.a + (but.a - depart.a) * g, surRoute = Math.min(1, Math.min(g, 1 - g) * 6);
      const cote = depart.x + (but.x - depart.x) * g, x = cote + (route(a, M.l).x - cote) * surRoute;
      el.style.left = `${xEcran(x)}px`;
      el.style.top = `${yEcran(a)}px`;
      const i = Math.floor(t / 150) % 2;
      if (i !== image && f < 1) { if (!['nuages', 'etoiles'].includes(themeDuJour(suite).id)) son.pas(i); image = i; el.innerHTML = voyageuse(f < 0.5 ? n : suite, 1 + i); }
      if (f < 1) requestAnimationFrame(pas); else fini();
    };
    requestAnimationFrame(pas);
  });
  if (!racine) return;
  el.innerHTML = voyageuse(suite);
  pop(jour(suite), 1.2);
}

/** « Nouveau paysage ! » et son nom, un instant, au milieu de l'écran. */
function annoncerPaysage(n) {
  const el = document.createElement('div');
  el.className = 'rt-decouverte';
  el.setAttribute('role', 'status');
  el.innerHTML = `<small>Nouveau paysage</small><b>${themeDuJour(n).nom}</b>`;
  racine.firstElementChild.append(el);
  son.nouveau();
  const vu = 3000;
  if (!mouvementReduit()) {
    animer(el, [{ transform: 'translate(-50%, -50%) scale(.4)', opacity: 0 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }], { duration: 480, easing: COURBE_REBOND });
    setTimeout(() => animer(el, [{ opacity: 1 }, { transform: 'translate(-50%, -80%)', opacity: 0 }], { duration: 420, fill: 'forwards' }), vu);
  }
  setTimeout(() => el.remove(), vu + 400);
}

/** Tout refaire (taille de l'écran changée, jour ouvert) : on revient à son jour, ou on reste où l'on regardait. */
function redessiner(rester = false) {
  const v = vue(), milieu = rester === true && M ? M.hautMonde - (v.scrollTop + v.clientHeight / 2) / M.px : null;
  construireMonde();
  if (milieu === null) viser(M.courant);
  else v.scrollTop = Math.max(M.butee, yEcran(milieu) - v.clientHeight / 2);
  suivre();
}

// ---------- Module ----------

export default {
  id: 'niveaux',
  nom: 'Aventure',
  pleinEcran: true,

  monter(conteneur) {
    racine = conteneur;
    document.documentElement.classList.add('rt-ouverte');
    racine.innerHTML = `
      <div class="rt-scene">
        <div class="rt-vue"><div class="rt-monde"></div></div>
        <canvas class="rt-ambiance" aria-hidden="true"></canvas>
        <div class="rt-haut">
          <button class="rt-rond" id="rt-accueil" aria-label="Retour à l’accueil">${ICONE.maison}</button>
          <div class="rt-plaque" aria-live="polite"><b></b><small></small></div>
          <span class="rt-solde" aria-label="Vos étoiles">${ETOILE}<b></b></span>
        </div>
        <button class="rt-rond" id="rt-retour" aria-label="Revenir à mon jour" hidden>${ICONE.monter}</button>
        <div class="rt-pied">
          <button class="rt-bouton" id="rt-missions"></button>
          <button class="rt-bouton principal" id="rt-jouer"></button>
        </div>
      </div>`;
    ambiance = creerAmbiance($('.rt-ambiance', racine));
    const derniere = prendreDerniere();
    reserve = derniere?.nouveau ? DESSUS : 0;
    construireMonde();
    const v = vue();
    v.addEventListener('scroll', demanderSuivi, { passive: true });
    for (const geste of ['touchstart', 'touchend', 'touchcancel']) {
      v.addEventListener(geste, (e) => { doigt = e.touches.length > 0; if (!doigt) { clearTimeout(attenteButee); attenteButee = setTimeout(redescendre, 110); } }, { passive: true });
    }
    $('.rt-monde', racine).addEventListener('click', (e) => { const b = e.target.closest('.rt-jour'); if (b) ouvrirJour(Number(b.dataset.n)); });
    $('#rt-accueil', racine).addEventListener('click', () => revenir(''));
    $('#rt-retour', racine).addEventListener('click', () => viser(M.courant, Math.abs(yEcran(altitude(M.courant)) - v.scrollTop) < 5000 ? 'smooth' : 'auto'));
    $('#rt-missions', racine).addEventListener('click', montrerMissions);
    $('#rt-jouer', racine).addEventListener('click', () => ouvrirJour(M.courant));
    // les styles arrivent parfois après le contenu : on vise une fois la hauteur connue
    const pret = () => { if (!racine || !v.isConnected) return; if (v.clientHeight < 50 || getComputedStyle(v).overflowY === 'visible') return requestAnimationFrame(pret); redessiner(); dernierHaut = v.scrollTop; arriver(derniere); };
    pret();
    surRedimension = () => { if (racine) redessiner(true); };
    window.addEventListener('resize', surRedimension);
  },

  demonter() {
    window.removeEventListener('resize', surRedimension);
    document.documentElement.classList.remove('rt-ouverte');
    cancelAnimationFrame(attenteImage);
    attenteImage = 0;
    clearTimeout(attenteButee);
    doigt = false;
    definirFond([]);
    ambiance?.arreter();
    ambiance = null;
    racine = null;
    M = null;
  },
};
