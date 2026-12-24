// Point d'entrée : accueil, navigation entre écrans, installation, mises à jour.
//   #/            accueil
//   #/<jeu>       un jeu en partie libre (sudoku, solitaire, dames, backgammon)
//   #/niveaux     la route de l'Aventure
//   #/niveau/<n>  le jour n de la route (un jeu en mode défi)
//   #/ile         Mon île (on construit avec ses étoiles)
//   #/codes       l'accueil, avec la fenêtre qui crée des codes cadeaux (cadeaux.js)
import { JEUX } from './registre.js';
import { $ } from './core/outils.js';
import { victoires } from './core/stockage.js';
import { fermerDialogue } from './core/dialogue.js';
import { solde } from './core/etoiles.js';
import { modeDev, definirModeDev, lireModeDevDansAdresse, ETOILES_DEV, DEV_TOUJOURS } from './core/config.js';
import { ecouter } from './core/evenements.js';
import { definirNavigation } from './core/navigation.js';
import { animer, apparaitre, mouvementReduit, pop } from './core/mouvement.js';
import { ICONES } from './core/icones.js';
import { passerRideau, aUnRideau, annulerRideau } from './core/rideau.js';
import './progression/branchement.js';
import carte from './progression/carte.js';
import { niveau, jourDe, etat as etatAventure, niveauCourant, statut, themeDuJour } from './progression/niveaux.js';
import { liste as listeMissions } from './progression/missions.js';
import ile, { apercuIle } from './ile/index.js';
import { phraseFete } from './ile/calendrier.js';
import { avancement } from './ile/fetes.js';
import { attentes, etiquettes } from './ile/attentes.js';
import { S, sprite } from './core/tuiles.js';
import { portrait } from './ile/rose.js';
import { visiter, arreterVisite, visiteVue, noterVisite } from './core/visite.js';
import { ouvrirMenu, rubriqueAmbiance } from './core/menu.js';
import { son, eveillerAuToucher } from './core/ambiance.js';
import { garderLesTouchers } from './core/doigt.js';
import { allerEcouter, demarrerMusique } from './core/musique.js';
import { definirFond, demarrerFonds } from './core/fonds.js';
import { appliquerTextes, rubriqueTextes } from './core/textes.js';
import { ouvrirTransfert, ouvrirReprise, proposerFichierAuto, demarrerCopies, transfertPossible } from './transfert.js';
import { ouvrirCadeau, ouvrirFabrique } from './cadeaux.js';
import { rienDeJoue } from './core/gardien.js';
import { accueillir, demarrerCache, verifierMiseAJour, installer, majZoneInstallation, ouvrirInstallation, ouvrirPartage } from './installation.js';

appliquerTextes(); // la taille choisie dans les options
lireModeDevDansAdresse(); // « ?dev=1 » active le mode développeur sur ce téléphone
const app = $('#app');
/** Le solde affiché : ∞ en mode développeur. */
const soldeTexte = () => (modeDev() ? '∞' : String(solde()));
const ECRANS = { niveaux: carte, ile };

let actif = null; // module de l'écran affiché (jeu, carte ou île)
let miseAJourEnAttente = false;
const parcours = []; // écrans visités pendant cette session (pour un retour logique)

// Le compteur d'étoiles se met à jour (et saute un peu) quand on en gagne.
ecouter('etoiles', ({ solde: n }) => {
  for (const puce of document.querySelectorAll('.star-chip b')) {
    puce.textContent = n >= ETOILES_DEV ? '∞' : n;
    pop(puce.parentElement, 1.25);
  }
});

// ---------- Le son : la musique du lieu, la nature en fond, et un petit bruit de bois sous chaque bouton ----------

demarrerMusique();
demarrerFonds();
eveillerAuToucher();
garderLesTouchers();
// (les jeux, leurs menus et la pêche ont leurs propres bruits)
document.addEventListener('click', (e) => {
  const b = e.target.closest?.('#home button, .rt-scene button, .rt-fenetre button, .ile-scene button');
  if (b && !b.disabled && !b.closest('.peche')) son.bouton();
}, true);

// ---------- Navigation : le bouton Retour d'Android remonte d'un écran ----------

const idDepuisAdresse = () => location.hash.replace(/^#\/?/, '');
// un jeu lancé depuis l'île y ramène (l'île est le cœur de l'appli)
const parent = (id) => (id.startsWith('niveau/') ? 'niveaux' : parcours[parcours.length - 2] === 'ile' && JEUX.some((j) => j.id === id) ? 'ile' : '');
const profondeur = (id) => (!id ? 0 : id.startsWith('niveau/') ? 2 : 1);

/** Revenir à un écran : en reculant dans l'historique si on en vient, sinon en remplaçant l'adresse. */
let attendu = null; // l'écran où ce recul doit mener
function revenirA(cible) {
  if (cible === '' && parent(idDepuisAdresse()) === 'ile') cible = 'ile';
  if (parcours.length >= 2 && parcours[parcours.length - 2] === cible) {
    attendu = cible;
    history.back();
  } else {
    history.replaceState(null, '', cible ? `#/${cible}` : location.pathname + location.search);
    route();
  }
}
definirNavigation(revenirA);

/**
 * Change d'écran. Vers un jeu, l'île ou la route : un rideau à leurs couleurs (`passage` : { id, icone, nom, sousTitre }),
 * plus bref quand on revient ; vers l'accueil : un glissement (vers la gauche en avançant, vers la droite en revenant).
 */
function changerEcran(dessinerEcran, sens, passage = null) {
  const surPlace = () => {
    window.scrollTo(0, 0); // avant le dessin : un écran peut ensuite défiler où il veut (la carte, vers le niveau en cours)
    dessinerEcran();
  };
  annulerRideau();
  if (parcours.length > 1) son.passage(passage?.id, sens === 'arriere');
  if (document.getElementById('demarrage')) return surPlace(); // l'écran de démarrage est encore devant
  if (passage && aUnRideau(passage.id)) return passerRideau(passage.id, { ...passage, bref: sens === 'arriere' }, surPlace);
  if (mouvementReduit() || !document.startViewTransition || document.visibilityState !== 'visible') {
    surPlace();
    const ecran = $('.screen', app);
    if (ecran && !mouvementReduit()) animer(ecran, [{ opacity: 0, transform: `translateX(${sens === 'arriere' ? -24 : 24}px)` }, { opacity: 1, transform: 'none' }], { duration: 260 });
    return;
  }
  document.documentElement.dataset.sens = sens;
  const transition = document.startViewTransition(surPlace);
  // une transition interrompue (écran éteint, double toucher…) n'est pas une erreur
  for (const p of [transition.ready, transition.finished, transition.updateCallbackDone]) p.catch(() => {});
}

function route() {
  arreterVisite();
  fermerDialogue(false);
  document.querySelectorAll('.sheet.result-sheet, .sheet.temp').forEach((s) => s.remove()); // fenêtres de fin de partie, de choix…
  if (actif) {
    actif.demonter();
    actif = null;
  }
  let id = idDepuisAdresse();
  // l'historique du téléphone ne suivait pas le nôtre : on va quand même où c'était prévu
  if (attendu !== null && attendu !== id) history.replaceState(null, '', (id = attendu) ? `#/${id}` : location.pathname + location.search);
  attendu = null;
  const precedent = parcours[parcours.length - 1];
  if (parcours.length >= 2 && parcours[parcours.length - 2] === id) parcours.pop();
  else if (precedent !== id) parcours.push(id);
  const sens = precedent === undefined || profondeur(id) >= profondeur(precedent) ? 'avant' : 'arriere';

  let dessin, passage = null, lieu = id || 'accueil'; // lieu : ce qu'on y entend
  const versJeu = (jeu, sousTitre = '') => { passage = { id: jeu.id, icone: jeu.icone, nom: jeu.nom, sousTitre }; };
  const versRoute = () => { passage = { id: 'niveaux', icone: ICONE_AVENTURE, nom: 'Aventure', sousTitre: themeDuJour(niveauCourant()).nom }; };
  const m = id.match(/^niveau\/(\d+)$/);
  if (m) {
    const def = niveau(Number(m[1]));
    const jeu = JEUX.find((j) => j.id === def.jeu);
    // un jour pas encore ouvert ramène à la route
    if (!jeu || statut(def.numero) === 'verrouille' || statut(def.numero) === 'demain') { dessin = () => afficherEcran(carte, 'Aventure', ''); versRoute(); }
    else { lieu = jeu.id; versJeu(jeu, `Jour ${def.numero}`); dessin = () => afficherJeu(jeu, { defi: { id: def.id, numero: def.numero, niveau: def.niveau, taille: def.taille, longueur: def.longueur, objectif: def.objectif } }); }
  } else if (ECRANS[id]) {
    dessin = () => afficherEcran(ECRANS[id], id === 'ile' ? 'Mon île' : 'Aventure', '');
    if (id === 'ile') passage = { id: 'ile', icone: ICONE_ILE, nom: 'Mon île' }; else versRoute();
  } else {
    const jeu = JEUX.find((j) => j.id === id);
    if (jeu) versJeu(jeu);
    if (!jeu) lieu = 'accueil';
    dessin = jeu ? () => afficherJeu(jeu) : afficherAccueil;
  }
  allerEcouter(lieu);
  definirFond([]); // la route et l'île poseront le leur
  changerEcran(dessin, sens, passage);
  if (id === 'codes') setTimeout(montrerFabrique, 400);
}

// ---------- Accueil ----------

function texteTuile(jeu) {
  const n = victoires(jeu.id);
  const etat = (jeu.resume && jeu.resume()) || jeu.description;
  return n > 0 ? `${etat} · ${n} victoire${n > 1 ? 's' : ''}` : etat;
}

const ICONE_AVENTURE = `<svg viewBox="0 0 64 64" aria-hidden="true"><rect class="ic-mer" x="4" y="4" width="56" height="56" rx="12"/><path d="M14 46c6-10 14 4 20-6s12-14 18-22" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="1 6" stroke-linecap="round"/><circle cx="14" cy="46" r="6" fill="#1D5C48" stroke="#fff" stroke-width="2.5"/><circle cx="52" cy="18" r="7" fill="#F2B705" stroke="#fff" stroke-width="2.5"/><path d="M30 33h12l-2 5H32z" fill="#7A3E1D"/><path d="M36 22v11M36 22l6 8h-6" fill="#fff" stroke="#fff" stroke-width="1.5"/></svg>`;

const ICONE_ILE = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#5B97F5"/><ellipse cx="32" cy="46" rx="22" ry="8" fill="#F3DDA8"/><ellipse cx="32" cy="43" rx="18" ry="6" fill="#5CA53C"/><path d="M20 42V31h15v11z" fill="#FFFAF0"/><path d="M17 32l10.5-10L38 32z" fill="#D9553F"/><path d="M25 36h5v6h-5z" fill="#7A4A22"/><path d="M44 42c0-8 0-12-2-17" stroke="#8C6D49" stroke-width="3" fill="none"/><path d="M42 25c-5-4-9-2-11 1 5-1 8 0 11 0zm0 0c4-5 9-4 12 0-5-1-8 0-12 0zm0 0c0-5 3-8 8-8-2 3-4 5-8 8z" fill="#3F9A4A"/></svg>';

const ICONE_QR = '<svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M3 3h8v8H3zm2 2v4h4V5zM13 3h8v8h-8zm2 2v4h4V5zM3 13h8v8H3zm2 2v4h4v-4z"/><path d="M13 13h3v3h-3zM18 13h3v3h-3zM16 16h2v2h-2zM13 18h3v3h-3zM18 18h3v3h-3z"/></svg>';

function afficherAccueil() {
  if (miseAJourEnAttente) {
    location.reload();
    return;
  }
  document.title = "Mom's games";
  const e = etatAventure();
  const courant = niveauCourant(e);
  const ouvert = statut(courant, e) === 'ouvert';
  const missions = listeMissions();
  const faites = missions.filter((x) => x.faite).length;
  const monIle = apercuIle();
  const { fete } = monIle;
  const nouvelles = [
    monIle.chapitrePret ? 'Rose vous attend !' : '',
    monIle.bouteille ? 'Une bouteille sur la plage !' : '',
    monIle.aRamasser ? `${monIle.aRamasser} à ramasser` : '',
    monIle.chantiers ? `${monIle.chantiers} chantier${monIle.chantiers > 1 ? 's' : ''} en cours` : '',
  ].filter(Boolean);
  app.innerHTML = `
    <section id="home" class="screen">
      <div class="home-top">
        <h1 class="hors-vue">Mom's games</h1>
        <span class="star-chip" aria-label="Vos étoiles">★ <b>${soldeTexte()}</b></span>
        <button class="bouton-options" id="options">${ICONES.reglages}Options</button>
      </div>
      ${modeDev() ? `<div class="dev-bandeau"><span><b>Mode développeur</b> : étoiles et ressources illimitées.</span>${DEV_TOUJOURS ? '' : '<button class="btn" id="dev-quitter">Quitter ce mode</button>'}</div>` : ''}
      <div class="install-zone">
        <button class="btn primary install" id="install" hidden>Installer sur le téléphone</button>
        <button class="btn install-aide" id="install-aide" hidden>Comment installer l’appli sur le téléphone ?</button>
        ${transfertPossible && rienDeJoue() ? '<button class="btn install-aide" id="reprendre">Vous jouiez déjà ? Retrouver vos parties</button>' : ''}
        <p class="status" id="install-msg" aria-live="polite" hidden></p>
      </div>
      ${fete ? `<button class="fete-accueil" data-aller="ile">${sprite(S.decor[avancement(monIle.etat, fete).prochain?.type || fete.decors[0]], 56)}<span><b>${fete.salut}</b><span>${phraseFete(monIle.etat, fete)}</span></span></button>` : ''}
      <button class="ile-heros" data-aller="ile">
        <span class="ile-heros-mer">${monIle.miniature}</span>
        <span class="ile-heros-texte">
          <span class="t-name">Mon île</span>
          <span class="t-desc">Niveau ${monIle.niveau} · beauté ${monIle.beaute} · ${soldeTexte()} ★ à dépenser</span>
          ${nouvelles.length ? `<span class="ile-heros-nouvelles">${nouvelles.map((x) => `<span>${x}</span>`).join('')}</span>` : `<span class="t-desc">${monIle.chapitre || 'Construisez, récoltez, agrandissez votre île.'}</span>`}
          <span class="ile-heros-bouton">Aller sur mon île</span>
        </span>
      </button>
      <div class="tiles grandes">
        <button class="tile mode" data-aller="niveaux">${ICONE_AVENTURE}<span><span class="t-name">Aventure</span>
          <span class="t-desc">${ouvert ? `Jour ${courant}, ${themeDuJour(courant).nom}. ${niveau(courant).objectif}.` : `Le jour ${courant} s’ouvre demain. Rejouez un jour passé pour plus d’étoiles !`}</span></span></button>
      </div>
      <div class="missions-accueil">
        <p class="titre-section">Missions du jour <b>${faites}/3</b></p>
        <ul>${missions.map((x) => `<li class="${x.faite ? 'ok' : ''}"><span class="coche" aria-hidden="true">${x.faite ? '✓' : ''}</span>${x.texte} <small>+${x.etoiles} ★</small></li>`).join('')}</ul>
      </div>
      <p class="titre-section">Jeux libres</p>
      <div class="tiles"></div>
      <button class="btn partage" id="partage">${ICONE_QR} Partager ou mettre à jour</button>
    </section>`;
  monIle.peindre($('.miniature', app));
  const tuiles = $('.tiles:not(.grandes)', app), attendus = attentes();
  for (const jeu of JEUX) {
    const el = document.createElement('button');
    el.className = 'tile';
    el.dataset.jeu = jeu.id;
    el.innerHTML = `${jeu.icone}<span><span class="t-name"></span><span class="t-desc"></span>${etiquettes(attendus[jeu.id])}</span>`;
    $('.t-name', el).textContent = jeu.nom;
    $('.t-desc', el).textContent = texteTuile(jeu);
    el.addEventListener('click', () => { location.hash = '#/' + jeu.id; });
    tuiles.append(el);
  }
  app.querySelectorAll('[data-aller]').forEach((b) => b.addEventListener('click', () => { location.hash = '#/' + b.dataset.aller; }));
  // les blocs arrivent l'un après l'autre
  [...app.querySelectorAll('.fete-accueil, .ile-heros, .tile, .missions-accueil')].forEach((el, n) => apparaitre(el, { delai: 40 + n * 60 }));
  $('#install', app).addEventListener('click', installer);
  $('#dev-quitter', app)?.addEventListener('click', () => { definirModeDev(false); location.replace(location.pathname); });
  $('#install-aide', app).addEventListener('click', ouvrirInstallation);
  $('#partage', app).addEventListener('click', ouvrirPartage);
  $('#options', app).addEventListener('click', ouvrirOptions);
  $('#reprendre', app)?.addEventListener('click', ouvrirReprise);
  if (!visiteVue('accueil')) proposerTutoriel();
  else { const home = $('#home', app); setTimeout(() => { if (home.isConnected) proposerFichierAuto(() => home.isConnected); }, 1500); }
  majZoneInstallation();
}

// ---------- Options et tutoriel ----------

function ouvrirOptions() {
  ouvrirMenu('Options', [
    rubriqueTextes(),
    ...rubriqueAmbiance(),
    ...(transfertPossible ? [{ type: 'action', nom: 'Sauvegarder ou transférer', icone: 'sauver', principal: true, surClic: ouvrirTransfert }] : []),
    { type: 'action', nom: 'J’ai un code', icone: 'cadeau', surClic: () => ouvrirCadeau(afficherAccueil) },
    { type: 'action', nom: 'Revoir le tutoriel', icone: 'indice', surClic: tutoriel },
    { type: 'action', nom: 'Revoir le tutoriel de l’île', icone: 'indice', surClic: () => { noterVisite('ile', false); location.hash = '#/ile'; } },
    { type: 'action', nom: 'Partager ou mettre à jour', icone: 'recommencer', surClic: ouvrirPartage },
  ]);
}

/** L'adresse #/codes : la fabrique s'ouvre dès que l'accueil est libre. */
function montrerFabrique() {
  if (idDepuisAdresse() !== 'codes') return;
  if (document.querySelector('#demarrage, .rideau, .visite, .sheet:not([hidden])')) { setTimeout(montrerFabrique, 400); return; }
  history.replaceState(null, '', location.pathname + location.search); // recharger la page ne la rouvrira pas
  parcours[parcours.length - 1] = '';
  ouvrirFabrique();
}

/** À la première ouverture, dès que l'accueil est libre (pas pendant l'installation ou l'annonce d'une mise à jour). */
function proposerTutoriel() {
  const home = $('#home', app);
  setTimeout(() => {
    if (!home.isConnected || visiteVue('accueil')) return;
    if (document.querySelector('#demarrage, .rideau, .visite, .sheet:not([hidden])')) proposerTutoriel();
    else tutoriel();
  }, 900);
}

/** Rose présente l'accueil. */
async function tutoriel() {
  const sel = (q) => () => $(q, app);
  const montrer = (q) => () => { $(q, app)?.scrollIntoView({ block: 'center', behavior: 'instant' }); };
  const tuile = () => $('.tiles:not(.grandes) .tile:has(.attentes)', app) || $('.tiles:not(.grandes) .tile', app); // de préférence un jeu qu'on attend
  const etape = (q, texte, plus = {}) => ({ texte, cible: sel(q), avant: montrer(q), ...plus });
  const fini = await visiter({
    hote: document.body, portrait: (h) => portrait(h, 70, true), ecran: () => ({ l: document.documentElement.clientWidth, h: window.innerHeight }),
    cadre: (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, l: r.width, h: r.height }; },
    etapes: [
      { texte: 'Bonjour ! Je suis Rose. Bienvenue dans Mom’s games ! Je vous montre où tout se trouve ?', humeur: 'rit', suivant: 'Oui, montrez-moi' },
      etape('.star-chip', 'Chaque partie vous fait gagner des étoiles, même perdue.'),
      etape('.ile-heros', 'Avec vos étoiles, bâtissez votre île ! Je vous y attends : c’est là que j’habite.'),
      etape('.tile.mode', 'L’Aventure : une longue route, de la plage jusqu’aux étoiles. Un nouveau jour s’ouvre chaque jour.'),
      etape('.missions-accueil', 'Et trois petites missions par jour, pour quelques étoiles de plus.'),
      { texte: 'Vos jeux sont ici. Une étiquette « Aventure », « Mission », « Voisin » ou « Rose » ? C’est qu’on attend une partie de ce jeu !', cible: tuile, avant: () => { tuile()?.scrollIntoView({ block: 'center', behavior: 'instant' }); } },
      etape('.tile[data-jeu="puzzle"]', 'Au Puzzle, des tableaux célèbres se révèlent pièce après pièce. Les pièces se gagnent un peu partout, et la boutique en vend contre des étoiles.'),
      etape('#options', 'La taille des textes, les sons, une copie de sauvegarde, et ce tutoriel : tout est dans les options. Amusez-vous bien !', { humeur: 'rit' }),
    ],
  }).fini;
  if (fini === null) return; // on a changé d'écran en route
  noterVisite('accueil');
  window.scrollTo({ top: 0, behavior: mouvementReduit() ? 'auto' : 'smooth' });
}

// ---------- Écrans : jeu, carte, île ----------

function enveloppe(id, titre, retour, avecPaysage, banniere, surMenu = null) {
  app.innerHTML = `
    <section class="screen game" id="${id}" ${avecPaysage ? 'data-paysage' : ''}>
      <header class="bar">
        <button class="btn ${surMenu ? 'retour-court' : ''}" id="back">${retour}</button>
        ${surMenu ? `<div class="titre-jeu"><h2></h2><span class="sous-titre" id="sous-titre"></span></div>
        <button class="btn bouton-menu" id="menu-jeu" aria-label="Menu et réglages">${ICONES.menu}</button>` : '<h2></h2>'}
      </header>
      ${banniere ? '<p class="defi-banner"></p>' : ''}
      <div class="game-body"></div>
    </section>`;
  $('h2', app).textContent = titre;
  if (banniere) $('.defi-banner', app).textContent = banniere;
  const id2 = idDepuisAdresse();
  $('#back', app).addEventListener('click', () => revenirA(parent(id2)));
  $('#menu-jeu', app)?.addEventListener('click', surMenu);
  return $('.game-body', app);
}

/**
 * @param {object} jeu     module du jeu (registre)
 * @param {object} options { defi } quand le jeu est lancé depuis la route
 */
function afficherJeu(jeu, options = {}) {
  document.title = `${jeu.nom} · Mom's games`;
  if (jeu.pleinEcran) return ecranEntier(jeu, options);
  const corps = enveloppe(jeu.id, jeu.nom, options.defi ? '← Route' : parent(jeu.id) === 'ile' ? '← Mon île' : '← Accueil', jeu.paysage,
    options.defi && !jeu.sansBandeau ? `Jour ${options.defi.numero} : ${options.defi.objectif}` : '', jeu.menu ? () => jeu.menu() : null);
  actif = jeu;
  jeu.monter(corps, options);
}

/** L'écran prend tout : pas de barre de titre, il a ses propres boutons. */
function ecranEntier(module, options) {
  app.innerHTML = `<section class="screen plein" id="${module.id}"><div class="game-body"></div></section>`;
  actif = module;
  module.monter($('.game-body', app), options);
}

function afficherEcran(module, titre) {
  document.title = `${titre} · Mom's games`;
  if (module.pleinEcran) {
    ecranEntier(module);
    return;
  }
  const corps = enveloppe(module.id, titre, '← Accueil', false, '');
  actif = module;
  module.monter(corps);
}

// ---------- Démarrage ----------

// Nouvelle version disponible : on recharge tout de suite sur l'accueil,
// sinon au prochain retour à l'accueil (pour ne pas couper une partie).
demarrerCache(() => {
  if (!actif) location.reload();
  else miseAJourEnAttente = true;
});

window.addEventListener('hashchange', route);
// L'appli reste souvent ouverte d'un jour à l'autre : au réveil, l'accueil et la route passent au nouveau jour.
let jourAffiche = jourDe();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  verifierMiseAJour();
  if (jourAffiche === jourDe()) return;
  jourAffiche = jourDe();
  const id = idDepuisAdresse();
  if ((!id || id === 'niveaux') && !document.querySelector('#demarrage, .rideau, .visite, .sheet:not([hidden])')) route();
});
route();
demarrerCopies();
accueillir(); // après l'affichage : arrivée par le QR code, ou annonce d'une mise à jour
