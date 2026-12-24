// Dames : affichage, animations et commandes. Règles dans moteur.js, ordinateur dans ia.js (calculé en arrière-plan).
// On touche un pion puis la case d'arrivée, ou on le glisse ; pour une rafle, on joue chaque saut l'un après l'autre.
// Chaque pion a une identité stable : il glisse de case en case, rien ne se téléporte.
import { $, $$, chargerStyle, pluriel, typo } from '../../core/outils.js';
import { lire, ecrire } from '../../core/stockage.js';
import { confirmer, demander } from '../../core/dialogue.js';
import { conclure } from '../../core/partie.js';
import { revenir } from '../../core/navigation.js';
import { creerTravailleur } from '../../core/travail.js';
import { animer, attendre, secouer, pop, mouvementReduit, COURBE_DOUCE } from '../../core/mouvement.js';
import { BLANC, ROUGE, plateauInitial, coupsPermis, jouerCoup, compter } from './moteur.js';
import { NOMS_NIVEAUX, TEMPS_MAX, choisirCoup } from './ia.js';
import { damier } from './bois.js';
import { ICONES } from '../../core/icones.js';
import { son, vibrer } from '../../core/ambiance.js';
import { ouvrirMenu, rubriqueAmbiance } from '../../core/menu.js';
import { creerChrono, dureeTexte, noterRecord } from '../../core/chrono.js';
import { etincelles } from '../../core/fete.js';

chargerStyle(new URL('./dames.css', import.meta.url));

const HISTORIQUE_SAUVE = 40;
const COUPS_SANS_PROGRES = 50; // 25 coups de chaque côté avec seulement des dames, sans prise : match nul
const SEGMENT_JOUEUR = 260; // durée d'un saut (ms)
const SEGMENT_ORDI = 400;

const cerveau = creerTravailleur(
  new URL('./ia-worker.js', import.meta.url),
  ({ plateau, camp, N, niveau }) => ({ coup: choisirCoup(plateau, camp, N, { niveau, tempsMax: TEMPS_MAX }) }),
);

let D = null; // état sauvegardé
let racine = null;
let options = {};
let coups = []; // coups permis pour le camp qui joue
let sel = -1; // pion choisi
let chemin = []; // cases déjà touchées pendant une rafle
let conseil = null;
let reflechit = false;
let anime = false;
let glisse = null; // pion sous le doigt
let finGlisse = 0; // le navigateur envoie un « click » après un glissement : on l'ignore
let jeton = 0; // invalide les réponses de l'ordinateur devenues inutiles (annuler, nouvelle partie…)
const chrono = creerChrono();

const cleSauvegarde = () => (options.defi ? `dames.defi.${options.defi.id}` : 'dames');

// ---------- État ----------

function idsDepuis(plateau) {
  return plateau.map((v, i) => (v ? `p${i}` : null));
}

function charger() {
  const s = lire(cleSauvegarde(), null);
  D = s && s.plateau && s.plateau.length ? s : null;
  if (D) {
    D.historique ||= [];
    D.ids ||= idsDepuis(D.plateau);
    D.indices ||= 0;
    D.annulations ||= 0;
    D.duree ||= 0;
    D.trace ||= null;
  }
}
function sauver() {
  if (D && !D.fini && racine) D.duree = chrono.valeur();
  if (D) ecrire(cleSauvegarde(), { ...D, historique: D.historique.slice(-HISTORIQUE_SAUVE) });
}
const partieCommencee = () => Boolean(D) && !D.fini && D.historique.length > 0;

function nouvelle(n, niveau) {
  jeton++;
  reflechit = false;
  const defi = options.defi;
  const N = defi?.taille || n || (D && D.n) || 8;
  const plateau = plateauInitial(N);
  D = {
    n: N, plateau, ids: idsDepuis(plateau), tour: BLANC,
    niveau: defi?.niveau || niveau || (D && D.niveau) || 'facile',
    dernier: [], calme: 0, fini: false, resultat: '', historique: [], indices: 0, annulations: 0, duree: 0, trace: null,
  };
  chrono.demarrer(0);
  sel = -1;
  chemin = [];
  conseil = null;
  coups = coupsPermis(D.plateau, BLANC, N);
  sauver();
  construirePlateau();
  dessiner();
  // les pions arrivent en douceur, rangée après rangée
  if (!mouvementReduit()) {
    $$('.dm-pieces .pc', racine).forEach((el) => {
      const r = Number(el.style.getPropertyValue('--r'));
      const versLeHaut = r > N / 2;
      animer(el, [
        { opacity: 0, transform: `${transformee(r + (versLeHaut ? 1.2 : -1.2), Number(el.style.getPropertyValue('--c')))} scale(1.3)` },
        { opacity: 1, transform: transformee(r, Number(el.style.getPropertyValue('--c'))) },
      ], { duration: 380, delay: (versLeHaut ? N - 1 - r : r) * 80 + Number(el.style.getPropertyValue('--c')) * 14, fill: 'backwards' });
    });
    for (let k = 0; k < 4; k++) setTimeout(() => racine && son.bois(0.5), 280 + k * 80);
  }
}

// ---------- Affichage ----------

const transformee = (r, c) => `translate(${c * 100}%, ${r * 100}%)`;

function texteStatut() {
  if (D.fini) return `<strong>${{ gagne: 'Bravo, vous avez gagné !', perdu: 'L’ordinateur a gagné cette fois.', nul: 'Match nul.' }[D.resultat]}</strong>`;
  if (D.tour !== BLANC) return '';
  if (sel >= 0 && chemin.length) return '<strong>Continuez la prise :</strong> touchez la case qui brille.';
  if (sel >= 0) return 'Touchez une case qui brille, ou glissez-y le pion.';
  const prise = coups.length && coups[0].caps.length > 0;
  return prise ? '<strong>Une prise est obligatoire :</strong> jouez un pion entouré.' : '<strong>À vous de jouer.</strong> Touchez ou glissez un pion.';
}

/** Écrit dans la bulle de conseil ; `bouton` = [texte, action]. */
function dire(texte, bouton = null) {
  const el = $('#dm-status', racine);
  el.classList.toggle('actif', Boolean(bouton));
  el.innerHTML = `<span>${typo(texte)}</span>${bouton ? `<button class="btn primary">${bouton[0]}</button>` : ''}`;
  if (bouton) el.querySelector('button').addEventListener('click', bouton[1]);
}

function candidats() {
  return coups.filter((m) => m.from === sel && chemin.every((p, k) => m.path[k] === p));
}

function construirePlateau() {
  const N = D.n, el = $('#dm-board', racine);
  el.style.setProperty('--n', N);
  let h = '<div class="dm-squares">';
  for (let i = 0; i < N * N; i++) {
    const r = Math.floor(i / N), c = i % N;
    h += (r + c) % 2 === 0 ? '<div class="sq lt"></div>' : `<button class="sq dk" data-i="${i}" aria-label="Ligne ${r + 1}, colonne ${c + 1}"></button>`;
  }
  el.innerHTML = `${h}</div><svg class="dm-trace" viewBox="0 0 ${N} ${N}" aria-hidden="true"></svg><div class="dm-pieces" aria-hidden="true"></div>`;
  el.prepend(damier(N));
}

/** Vue actuelle (pendant une rafle, le pion est déjà sur la dernière case touchée). */
function vueActuelle() {
  if (sel < 0 || !chemin.length) return { plateau: D.plateau, ids: D.ids, prises: new Set() };
  const plateau = D.plateau.slice(), ids = D.ids.slice();
  const fin = chemin[chemin.length - 1];
  plateau[fin] = plateau[sel]; ids[fin] = ids[sel];
  plateau[sel] = 0; ids[sel] = null;
  const prises = new Set(candidats()[0].caps.slice(0, chemin.length));
  return { plateau, ids, prises };
}

/**
 * Place les pions. Ceux qui ont changé de case glissent (sauf ceux de `sansGlisser`, animés à part),
 * ceux qui ont disparu s'effacent (après le délai indiqué dans `fondus`).
 */
function placerPieces({ sansGlisser = new Set(), fondus = new Map(), glisser = true } = {}) {
  const couche = $('.dm-pieces', racine);
  if (!couche) return;
  const { plateau, ids, prises } = vueActuelle();
  const N = D.n;
  const jouables = new Set(sel < 0 && D.tour === BLANC && !D.fini && !reflechit && !anime ? coups.map((m) => m.from) : []);
  const existants = new Map([...couche.children].filter((e) => !e.classList.contains('sortie')).map((e) => [e.dataset.cle, e]));
  const presents = new Set();
  plateau.forEach((v, i) => {
    if (!v) return;
    const id = ids[i];
    presents.add(id);
    let el = existants.get(id);
    const neuf = !el;
    if (neuf) {
      el = document.createElement('span');
      el.dataset.cle = id;
      el.innerHTML = '<b></b><i></i>'; // l'ombre reste sur le plateau quand le pion se soulève
      couche.append(el);
    }
    const r = Math.floor(i / N), c = i % N;
    const ancienR = Number(el.style.getPropertyValue('--r')), ancienC = Number(el.style.getPropertyValue('--c'));
    el.className = `pc ${v > 0 ? 'w' : 'r'}${Math.abs(v) === 2 ? ' king' : ''}${prises.has(i) ? ' taken' : ''}${jouables.has(i) ? ' can' : ''}${i === (chemin.length ? chemin[chemin.length - 1] : sel) && sel >= 0 ? ' lifted' : ''}`;
    el.style.setProperty('--r', r);
    el.style.setProperty('--c', c);
    if (!neuf && glisser && !sansGlisser.has(id) && (ancienR !== r || ancienC !== c)) {
      animer(el, [{ transform: transformee(ancienR, ancienC) }, { transform: transformee(r, c) }], { duration: 320 });
    } else if (neuf && glisser) {
      animer(el, [{ opacity: 0, transform: `${transformee(r, c)} scale(.5)` }, { opacity: 1, transform: transformee(r, c) }], { duration: 300 });
    }
  });
  for (const [id, el] of existants) {
    if (presents.has(id)) continue;
    el.classList.add('sortie');
    emporter(el, fondus.get(id) || 0);
  }
}

/** Une pièce prise s'envole vers le joueur qui l'a prise. */
function emporter(el, delai) {
  const ici = el.getBoundingClientRect(), blanc = el.classList.contains('w');
  const but = $(blanc ? '#dm-adversaire .dm-prises' : '#dm-vous .dm-prises', racine).getBoundingClientRect();
  const nb = Math.max(0, $$(blanc ? '#dm-adversaire .dm-prises i' : '#dm-vous .dm-prises i', racine).length - 1);
  const dx = Math.min(but.left + nb * 14, but.right - 24) + 12 - ici.left - ici.width / 2, dy = but.top + but.height / 2 - ici.top - ici.height / 2;
  const base = transformee(Number(el.style.getPropertyValue('--r')), Number(el.style.getPropertyValue('--c')));
  setTimeout(() => {
    if (!racine || !el.isConnected) return;
    son.prise();
    vibrer('pose');
    etincelles(el, { n: 8, couleurs: blanc ? ['#FFF6DF', '#D8C79B'] : ['#D9503F', '#8E2A1D'], forme: 'rond', taille: 9, portee: 110 });
  }, delai);
  animer(el, [
    { transform: base },
    { transform: `translate(${dx * 0.3}px, ${dy * 0.3 - 26}px) ${base} scale(1.15)`, offset: 0.4 },
    { transform: `translate(${dx}px, ${dy}px) ${base} scale(.5)` },
  ], { duration: 560, delay: delai, easing: 'ease-in-out', fill: 'both' }).then(() => el.remove());
}

/** Le trajet du dernier coup de l'ordinateur, pour comprendre ce qu'il vient de faire. */
function dessinerTrace() {
  const svg = $('.dm-trace', racine), N = D.n;
  const visible = D.trace && D.tour === BLANC && !anime && !D.fini;
  const cle = visible ? D.trace.join() : '';
  if (svg.dataset.cle === cle) return;
  svg.dataset.cle = cle;
  if (!visible) {
    svg.innerHTML = '';
    return;
  }
  const pts = D.trace.map((i) => [(i % N) + 0.5, Math.floor(i / N) + 0.5]);
  svg.innerHTML = `<polyline points="${pts.map((p) => p.join()).join(' ')}" pathLength="1"/><circle cx="${pts[0][0]}" cy="${pts[0][1]}" r=".17"/>`;
}

const LUI = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="#8E2A1D"/><path d="M20 5v5" stroke="#F2B705" stroke-width="2.4" stroke-linecap="round"/><circle cx="20" cy="5" r="2.4" fill="#F2B705"/><rect x="8" y="10" width="24" height="20" rx="8" fill="#F6E3C2"/><circle cx="15" cy="19" r="2.6" fill="#3A2320"/><circle cx="25" cy="19" r="2.6" fill="#3A2320"/><path d="M16 25q4 3 8 0" stroke="#3A2320" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
const MOI = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="#2E6E58"/><path d="M8 24q-1-17 12-17t12 17q0 6-4 7H12q-4-1-4-7z" fill="#6A3A22"/><path d="M6 40q2-10 14-10t14 10z" fill="#F2B705"/><path d="M12 19q8 0 11-5 2 5 5 5v3q0 9-8 9t-8-9z" fill="#F6CFAE"/><circle cx="16.5" cy="22.5" r="1.5" fill="#3A2320"/><circle cx="23.5" cy="22.5" r="1.5" fill="#3A2320"/><path d="M17 26.500q3 2.5 6 0" stroke="#3A2320" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>';

function dessinerJoueurs() {
  const depart = compter(plateauInitial(D.n), BLANC);
  for (const [id, camp] of [['#dm-adversaire', BLANC], ['#dm-vous', ROUGE]]) {
    const pris = depart - compter(D.plateau, camp), el = $(id, racine), zone = $('.dm-prises', el);
    while (zone.children.length > pris) zone.lastChild.remove();
    while (zone.children.length < pris) zone.append(Object.assign(document.createElement('i'), { className: camp === BLANC ? 'w' : 'r' }));
    zone.setAttribute('aria-label', `${pluriel(pris, 'pièce prise', 'pièces prises')}`);
    el.classList.toggle('actif', !D.fini && D.tour === (id === '#dm-vous' ? BLANC : ROUGE));
  }
  $('#dm-adversaire small', racine).innerHTML = reflechit ? 'réfléchit<span class="dots"><i>.</i><i>.</i><i>.</i></span>' : NOMS_NIVEAUX[D.niveau];
  $('#dm-vous small', racine).textContent = D.plateau.some((v) => v === 2) ? pluriel(D.plateau.filter((v) => v === 2).length, 'dame') : 'pions blancs';
}

function dessiner(message, optionsPieces = {}) {
  if (!racine || !D) return;
  const N = D.n;
  const suivantes = new Set(), conseillees = new Set();
  let ici = sel;
  if (sel >= 0) {
    if (chemin.length) ici = chemin[chemin.length - 1];
    candidats().forEach((m) => { if (m.path.length > chemin.length) suivantes.add(m.path[chemin.length]); });
  }
  if (conseil) [conseil.from, ...conseil.path].forEach((x) => conseillees.add(x));
  $$('.dm-squares .sq.dk', racine).forEach((b) => {
    const i = Number(b.dataset.i);
    b.className = 'sq dk'
      + (D.dernier.includes(i) ? ' last' : '')
      + (i === ici && sel >= 0 ? ' sel' : '')
      + (conseillees.has(i) ? ' hint' : '')
      + (suivantes.has(i) ? ' target' : '');
    const v = vueActuelle().plateau[i];
    b.setAttribute('aria-label', `Ligne ${Math.floor(i / N) + 1}, colonne ${(i % N) + 1}${v ? `, ${v > 0 ? 'blanc' : 'rouge'}${Math.abs(v) === 2 ? ' (dame)' : ''}` : ''}${suivantes.has(i) ? ', case possible' : ''}`);
  });
  placerPieces(optionsPieces);
  dessinerJoueurs();
  dessinerTrace();
  if (D.fini && !anime) dire(texteStatut(), ['Rejouer', () => nouvelle()]);
  else dire(message || texteStatut());
  const sous = document.getElementById('sous-titre');
  if (sous) sous.textContent = `${NOMS_NIVEAUX[D.niveau]} · ${N} × ${N}`;
  $('#dm-undo', racine).disabled = !D.historique.length || reflechit || anime || D.resultat === 'gagne'; // une victoire ne se rejoue pas
  $('#dm-hint', racine).disabled = reflechit || anime || D.fini || D.tour !== BLANC;
}

// ---------- Animation d'un coup ----------

/**
 * Anime le pion qui joue le long de sa rafle, à partir du saut n° `depuis` (les précédents ont déjà été montrés).
 * Les pièces prises s'effacent quand le pion passe au-dessus d'elles.
 */
async function animerCoup(m, idPion, depuis, segment) {
  const el = $(`.dm-pieces [data-cle="${idPion}"]`, racine);
  if (!el || mouvementReduit()) return;
  const N = D.n;
  const points = [m.from, ...m.path].slice(depuis).map((i) => [Math.floor(i / N), i % N]);
  if (points.length < 2) return;
  const images = points.map(([r, c], k) => ({ transform: transformee(r, c), offset: k / (points.length - 1) }));
  el.classList.add('moving');
  const sauts = points.length - 1, saute = m.caps.length > 0;
  // à chaque saut, le pion décolle puis retombe ; son ombre s'éloigne et pâlit
  const corps = $('i', el), ombre = $('b', el);
  const haut = saute ? 'translateY(-52%) scale(1.16)' : 'translateY(-12%) scale(1.06)';
  animer(corps, [{ transform: 'none', easing: 'ease-out' }, { transform: haut, easing: 'ease-in' }, { transform: 'none' }], { duration: segment, iterations: sauts, easing: 'linear' });
  animer(ombre, [{ transform: 'none', opacity: 1 }, { transform: 'translate(10%, 14%) scale(.9)', opacity: 0.5 }, { transform: 'none', opacity: 1 }], { duration: segment, iterations: sauts, easing: 'ease-in-out' });
  for (let k = 1; k <= sauts; k++) setTimeout(() => { if (racine) { son.bois(); vibrer(k === sauts ? 'pose' : 'leger'); } }, k * segment - 25);
  await animer(el, images, { duration: segment * sauts, easing: sauts > 1 ? 'linear' : COURBE_DOUCE });
  el.classList.remove('moving');
}

async function valider(m, depuis = 0) {
  const segment = D.tour === BLANC ? SEGMENT_JOUEUR : SEGMENT_ORDI;
  D.historique.push({ plateau: D.plateau.slice(), ids: D.ids.slice(), tour: D.tour, dernier: D.dernier.slice(), calme: D.calme, trace: D.trace });
  const piece = D.plateau[m.from], joueur = D.tour, idPion = D.ids[m.from];
  const etaitPion = Math.abs(piece) === 1;
  // nouvelles identités : le pion change de case, les pièces prises disparaissent
  const ids = D.ids.slice();
  const fondus = new Map();
  m.caps.forEach((c, k) => {
    // la pièce prise s'efface au moment où le pion passe au-dessus d'elle
    fondus.set(ids[c], Math.max(0, (k - depuis + 0.5) * segment));
    ids[c] = null;
  });
  const arrivee = m.path[m.path.length - 1];
  ids[m.from] = null;
  ids[arrivee] = idPion;
  D.plateau = jouerCoup(D.plateau, m, D.n);
  D.ids = ids;
  D.calme = m.caps.length || etaitPion ? 0 : D.calme + 1;
  D.dernier = [m.from, arrivee];
  D.trace = joueur === ROUGE ? [m.from, ...m.path] : null;
  D.tour = -D.tour;
  sel = -1;
  chemin = [];
  conseil = null;
  coups = coupsPermis(D.plateau, D.tour, D.n);
  if (!coups.length) {
    D.fini = true;
    D.resultat = joueur === BLANC ? 'gagne' : 'perdu';
  } else if (D.calme >= COUPS_SANS_PROGRES) {
    D.fini = true;
    D.resultat = 'nul';
  }
  if (D.fini) D.duree = chrono.fin();
  sauver();
  const montrer = D.fini ? conclurePartie() : null, ecran = racine;
  anime = true;
  dessiner(undefined, { sansGlisser: new Set([idPion]), fondus });
  await animerCoup(m, idPion, depuis, segment);
  if (racine !== ecran) return; // on a quitté l'écran pendant le coup
  // promotion : la couronne apparaît
  if (etaitPion && Math.abs(D.plateau[arrivee]) === 2) {
    const el = $(`.dm-pieces [data-cle="${idPion}"] i`, racine);
    son.couronne();
    vibrer('fete');
    etincelles(el, { n: 16 });
    await pop(el, 1.45);
  }
  if (racine !== ecran) return;
  anime = false;
  dessiner();
  if (montrer) finDePartie(montrer);
  else if (D.tour === ROUGE) tourOrdinateur();
}

/** Dès le dernier coup : la partie compte, même si l'on quitte pendant l'animation. */
function conclurePartie() {
  const gagne = D.resultat === 'gagne';
  const textes = {
    gagne: ['Bravo !', 'Vous avez gagné la partie.'],
    perdu: ['Perdu cette fois', 'L’ordinateur a gagné. On refait une partie ?'],
    nul: ['Match nul', 'Plus personne ne peut gagner.'],
  };
  const [titre, texte] = textes[D.resultat];
  const record = gagne ? noterRecord(`dames.${D.niveau}.${D.n}`, D.duree) : null;
  return conclure({
    jeu: 'dames',
    bilan: [
      { nom: 'Pièces prises', valeur: compter(plateauInitial(D.n), ROUGE) - compter(D.plateau, ROUGE) },
      { nom: record?.nouveau ? 'Record battu !' : 'Votre temps', valeur: dureeTexte(D.duree), record: record?.nouveau },
    ],
    gagne: D.resultat === 'gagne',
    difficulte: D.niveau,
    defi: options.defi,
    titre,
    texte,
    details: {
      pionsRestants: compter(D.plateau, BLANC),
      indices: D.indices,
      annulations: D.annulations,
      taille: D.n,
      nul: D.resultat === 'nul',
    },
  });
}

async function finDePartie(montrer) {
  const monJeton = jeton;
  const gagne = D.resultat === 'gagne';
  if (gagne) {
    son.victoire();
    vibrer('fete');
    // les pions qui restent sautent de joie
    $$('.dm-pieces .pc.w > i', racine).forEach((el, k) => animer(el, [{ transform: 'none' }, { transform: 'translateY(-45%)', offset: 0.4 }, { transform: 'none' }],
      { duration: 460, delay: k * 70, iterations: 2, easing: 'ease-in-out' }));
  } else if (D.resultat === 'perdu') son.defaite();
  await attendre(gagne ? 1200 : 700);
  if (monJeton !== jeton || !racine) return; // on a quitté, annulé ou recommencé entre-temps
  const choix = await montrer();
  if (choix === 'rejouer') nouvelle();
  else if (choix === 'carte') revenir('niveaux');
}

async function tourOrdinateur() {
  reflechit = true;
  const monJeton = ++jeton;
  dessiner();
  const debut = Date.now();
  const { coup } = await cerveau.calculer({ plateau: D.plateau, camp: ROUGE, N: D.n, niveau: D.niveau });
  // une petite pause pour que l'on voie bien l'ordinateur jouer
  const reste = Math.max(0, 600 - (Date.now() - debut));
  await new Promise((r) => setTimeout(r, reste));
  if (monJeton !== jeton || !racine) return;
  reflechit = false;
  await valider(coup);
}

async function toucher(i, bouton, lache = false) {
  if (D.fini || D.tour !== BLANC || reflechit || anime) return;
  conseil = null;
  if (sel >= 0) {
    const cands = candidats();
    if (cands.some((m) => m.path.length > chemin.length && m.path[chemin.length] === i)) {
      const precedent = chemin.length ? chemin[chemin.length - 1] : sel;
      chemin.push(i);
      if (lache) { son.bois(); vibrer('pose'); }
      const complet = cands.find((m) => m.path.length === chemin.length && m.path.every((p, k) => p === chemin[k]));
      // un pion lâché du doigt est déjà arrivé : il ne refait pas le dernier saut
      if (complet) return valider(complet, lache ? chemin.length : chemin.length - 1);
      // étape intermédiaire d'une rafle : le pion saute jusqu'à la case touchée
      const idPion = D.ids[sel];
      anime = true;
      dessiner(undefined, { sansGlisser: new Set([idPion]) });
      if (!lache) await animerCoup({ from: precedent, path: [i], caps: [0] }, idPion, 0, SEGMENT_JOUEUR);
      anime = false;
      dessiner();
      return;
    }
    if (chemin.length) {
      secouer(bouton);
      son.refus();
      return dessiner('<strong>Continuez la prise :</strong> touchez la case qui brille.');
    }
    if (i === sel) {
      sel = -1;
      return dessiner();
    }
  }
  if (D.plateau[i] > 0 && coups.some((m) => m.from === i)) {
    sel = i;
    chemin = [];
    son.touche();
    vibrer();
    dessiner();
  } else if (D.plateau[i] > 0) {
    const prise = coups.length && coups[0].caps.length > 0;
    sel = -1;
    dessiner(prise ? '<strong>Prise obligatoire :</strong> choisissez un pion entouré.' : 'Ce pion ne peut pas bouger pour l’instant.');
    secouer($(`.dm-pieces [data-cle="${D.ids[i]}"] i`, racine));
    son.refus();
    vibrer('refus');
  } else if (sel >= 0) {
    sel = -1;
    dessiner('Cette case n’est pas possible. Choisissez un pion entouré.');
  }
}

// ---------- Glisser un pion ----------

function doigtPose(e) {
  if (glisse || !D || D.fini || D.tour !== BLANC || reflechit || anime || e.button > 0) return;
  const b = e.target.closest('.sq.dk');
  if (!b) return;
  const i = Number(b.dataset.i);
  const ici = chemin.length ? chemin[chemin.length - 1] : null;
  if (ici === null ? !coups.some((m) => m.from === i) : ici !== i) return;
  glisse = { i, id: e.pointerId, x0: e.clientX, y0: e.clientY, el: null };
  window.addEventListener('pointermove', doigtBouge);
  window.addEventListener('pointerup', doigtLeve);
  window.addEventListener('pointercancel', doigtLeve);
}

function doigtBouge(e) {
  const g = glisse;
  if (!g || e.pointerId !== g.id) return;
  const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
  if (!g.el) {
    if (Math.hypot(dx, dy) < 9) return;
    conseil = null;
    if (!chemin.length) sel = g.i;
    dessiner();
    g.el = $(`.dm-pieces [data-cle="${D.ids[sel]}"]`, racine);
    g.el.classList.add('glisse');
    g.taille = g.el.getBoundingClientRect().width;
    vibrer();
  }
  // un peu au-dessus du doigt, pour voir le pion
  g.el.style.translate = `${dx}px ${dy - g.taille * 0.45}px`;
  const vise = caseSous(e);
  $$('.sq.vise', racine).forEach((x) => x.classList.toggle('vise', x === vise));
  vise?.classList.add('vise');
}

/** La case d'arrivée possible la plus proche du pion tenu (à une case près), ou null. */
function caseSous(e) {
  const x = e.clientX, y = e.clientY - glisse.taille * 0.3;
  let mieux = null, distance = glisse.taille * 0.95;
  for (const b of $$('.sq.target', racine)) {
    const r = b.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y);
    if (d < distance) {
      distance = d;
      mieux = b;
    }
  }
  return mieux;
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
  const but = glisse.el && e.type === 'pointerup' ? caseSous(e) : null;
  const g = lacherGlisse();
  if (!g.el || !racine) return;
  finGlisse = performance.now();
  const avant = g.el.getBoundingClientRect();
  g.el.classList.remove('glisse');
  g.el.style.translate = '';
  if (but) toucher(Number(but.dataset.i), but, true);
  // le pion se pose depuis l'endroit où on l'a lâché (ou revient à sa place)
  const apres = g.el.getBoundingClientRect();
  animer(g.el, [{ translate: `${avant.left - apres.left}px ${avant.top - apres.top}px` }, { translate: '0 0' }], { duration: 200 });
}

async function montrerIndice() {
  if (D.fini || D.tour !== BLANC || reflechit || anime) return;
  sel = -1;
  chemin = [];
  const monJeton = jeton;
  dessiner('Je cherche un bon coup…');
  const { coup } = await cerveau.calculer({ plateau: D.plateau, camp: BLANC, N: D.n, niveau: 'conseil' });
  if (monJeton !== jeton || !racine || D.tour !== BLANC || !coup) return;
  conseil = coup;
  son.indice();
  D.indices++;
  sauver();
  dessiner(coup.caps.length > 1
    ? `Conseil : prenez ${pluriel(coup.caps.length, 'pièce')} avec le pion entouré, en passant par les cases entourées.`
    : 'Conseil : jouez le pion entouré vers la case entourée.');
}

function annuler() {
  if (reflechit || anime || D.resultat === 'gagne' || !D.historique.length) return;
  jeton++;
  // on revient au dernier moment où c'était à vous de jouer
  while (D.historique.length) {
    const h = D.historique.pop();
    if (h.tour === BLANC) {
      Object.assign(D, { plateau: h.plateau, ids: h.ids || idsDepuis(h.plateau), tour: BLANC, dernier: h.dernier, calme: h.calme, trace: h.trace || null, fini: false, resultat: '' });
      break;
    }
  }
  D.annulations++;
  son.bois(0.7);
  vibrer();
  chrono.demarrer(D.duree);
  sel = -1;
  chemin = [];
  conseil = null;
  coups = coupsPermis(D.plateau, D.tour, D.n);
  sauver();
  dessiner('Coup annulé. À vous de jouer.');
  if (D.tour === ROUGE) tourOrdinateur();
}

async function demanderNouvelle(taille) {
  if (anime) return;
  if (partieCommencee()) {
    const ok = options.defi
      ? await demander({ titre: 'Recommencer ?', texte: 'La partie en cours sera abandonnée.', oui: 'Oui, recommencer', non: 'Non, continuer' })
      : await confirmer('La partie en cours sera abandonnée.', 'Oui, nouvelle partie');
    if (!ok) return;
  }
  nouvelle(taille);
}

function menu() {
  if (!D) return;
  const defi = Boolean(options.defi);
  ouvrirMenu('Dames', [
    { type: 'action', nom: defi ? 'Recommencer' : 'Nouvelle partie', icone: 'recommencer', principal: true, surClic: () => demanderNouvelle() },
    ...(defi ? [] : [
      { type: 'choix', titre: 'Force de l’ordinateur', valeur: D.niveau, surChoix: (n) => { D.niveau = n; sauver(); dessiner(); },
        options: Object.keys(NOMS_NIVEAUX).map((n) => ({ id: n, nom: NOMS_NIVEAUX[n] })) },
      { type: 'choix', titre: 'Taille du plateau', valeur: String(D.n), ferme: true, surChoix: (n) => { if (Number(n) !== D.n) demanderNouvelle(Number(n)); },
        options: [{ id: '8', nom: '8 × 8', detail: '12 pions' }, { id: '10', nom: '10 × 10', detail: '20 pions' }] },
    ]),
    ...rubriqueAmbiance(),
    { type: 'regles', titre: 'Les règles', texte: `<ul>
      <li>Vous jouez les pions blancs, qui avancent en diagonale.</li>
      <li>On prend une pièce en sautant par-dessus, en avant ou en arrière.</li>
      <li>Prendre est obligatoire, et il faut prendre le plus de pièces possible.</li>
      <li>Un pion arrivé au bout devient une dame : elle se déplace de plusieurs cases.</li></ul>` },
  ]);
}

function construire() {
  const joueur = (id, image, nom) => `<div class="dm-joueur" id="${id}">${image}<p><b>${nom}</b><small></small></p><div class="dm-prises" role="img"></div></div>`;
  racine.innerHTML = `
    <div class="dm-body">
      ${joueur('dm-adversaire', LUI, 'L’ordinateur')}
      <div class="dm-plateau"><div class="dm" id="dm-board"></div></div>
      ${joueur('dm-vous', MOI, 'Vous')}
      <div class="dm-side">
        <div class="coach" id="dm-status" aria-live="polite"></div>
        <div class="outils">
          <button class="outil" id="dm-undo">${ICONES.annuler}Annuler</button>
          <button class="outil" id="dm-hint">${ICONES.indice}Indice</button>
          <button class="outil" id="dm-new">${ICONES.recommencer}${options.defi ? 'Recommencer' : 'Rejouer'}</button>
        </div>
      </div>
    </div>`;

  $('#dm-board', racine).addEventListener('pointerdown', doigtPose);
  $('#dm-board', racine).addEventListener('click', (e) => {
    if (performance.now() - finGlisse < 350) return;
    const b = e.target.closest('.sq.dk');
    if (b) toucher(Number(b.dataset.i), b);
  });
  $('#dm-new', racine).addEventListener('click', () => demanderNouvelle());
  $('#dm-undo', racine).addEventListener('click', annuler);
  $('#dm-hint', racine).addEventListener('click', montrerIndice);
}

// ---------- Module ----------

export default {
  id: 'dames',
  nom: 'Dames',
  description: 'Contre l’ordinateur, 8 × 8 ou 10 × 10',
  paysage: true,
  menu,
  icone: `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="3" y="3" width="58" height="58" rx="13" fill="#5B3119"/><path d="M8 8h24v24H8zM32 32h24v24H32z" fill="#EACFA2"/><path d="M32 8h24v24H32zM8 32h24v24H8z" fill="#7F4E2F"/><circle cx="44" cy="21.5" r="11" fill="#641A10"/><circle cx="44" cy="19" r="11" fill="#C9483A"/><circle cx="44" cy="19" r="6.5" fill="none" stroke="#641A10" stroke-width="1.6"/><circle cx="20" cy="45.5" r="11" fill="#B9A67C"/><circle cx="20" cy="43" r="11" fill="#FBF3DF"/><circle cx="20" cy="43" r="6.5" fill="none" stroke="#B9A67C" stroke-width="1.6"/></svg>`,

  resume() {
    options = {};
    charger();
    return partieCommencee() ? `Partie en cours, plateau ${D.n} × ${D.n}` : '';
  },

  monter(conteneur, opts = {}) {
    racine = conteneur;
    options = opts;
    charger();
    if (D && options.defi && (D.niveau !== options.defi.niveau || D.fini)) D = null;
    sel = -1;
    chemin = [];
    conseil = null;
    reflechit = false;
    anime = false;
    construire();
    if (!D) return nouvelle(options.defi?.taille || 8);
    if (!D.fini) chrono.demarrer(D.duree);
    coups = coupsPermis(D.plateau, D.tour, D.n);
    construirePlateau();
    dessiner();
    if (D.tour === ROUGE && !D.fini) tourOrdinateur();
  },

  demonter() {
    lacherGlisse();
    if (D && !D.fini) sauver();
    chrono.fin();
    jeton++; // ignore un calcul de l'ordinateur encore en cours
    reflechit = false;
    anime = false;
    racine = null;
  },
};
