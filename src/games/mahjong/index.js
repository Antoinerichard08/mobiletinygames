// Mahjong (solitaire) : on enlève les tuiles deux par deux. L'affichage et les gestes ; les règles sont dans moteur.js.
// Chaque donne peut se terminer, et l'on ne perd jamais : quand plus rien ne va ensemble, on rebat les tuiles.
import { $, $$, chargerStyle, typo } from '../../core/outils.js';
import { lire, ecrire } from '../../core/stockage.js';
import { confirmer, demander } from '../../core/dialogue.js';
import { conclure } from '../../core/partie.js';
import { revenir } from '../../core/navigation.js';
import { animer, attendre, mouvementReduit, pop, secouer } from '../../core/mouvement.js';
import { ICONES } from '../../core/icones.js';
import { son, vibrer } from '../../core/ambiance.js';
import { ouvrirMenu, rubriqueAmbiance } from '../../core/menu.js';
import { creerChrono, noterRecord, dureeTexte } from '../../core/chrono.js';
import { etincelles } from '../../core/fete.js';
import { MOTIFS, motif, preparerMotifs } from '../../core/motifs.js';
import { FORMES, NIVEAUX, formesDe, distribuer, estLibre, paires, prendre, annuler, rebattre, conseil, restantes, estValide, voisins } from './moteur.js';

chargerStyle(new URL('./mahjong.css', import.meta.url));

const CLE = 'mahjong';

let D = null; // { niveau, ...état du moteur, duree, indices, melanges, annulations, fini }
let racine = null;
let options = {}; // { defi } quand la partie vient de la route
let choisie = -1;
let conseillees = [];
let finGlisse = null;
const chrono = creerChrono();

const cleSauvegarde = () => (options.defi ? `mahjong.defi.${options.defi.id}` : CLE);
const niveauPrefere = () => { if (options.defi) return options.defi.niveau; const n = lire(CLE, null)?.niveau; return Object.hasOwn(NIVEAUX, n ?? '') ? n : 'facile'; };
const enCours = () => Boolean(D) && !D.fini && restantes(D) < D.total;

function charger() {
  const s = lire(cleSauvegarde(), null);
  D = estValide(s, MOTIFS.length) ? s : null;
  if (!D) return;
  for (const k of ['indices', 'melanges', 'annulations', 'duree']) D[k] ||= 0;
  D.total ||= D.places.length;
}
function sauver() {
  if (!D) return;
  if (!D.fini && racine) D.duree = chrono.valeur();
  ecrire(cleSauvegarde(), D);
}

function nouvelle(niveau = D?.niveau || niveauPrefere()) {
  // une autre forme que la dernière fois
  const formes = formesDe(niveau).filter((f) => f !== D?.forme), forme = formes[Math.floor(Math.random() * formes.length)];
  D = { niveau, ...distribuer(forme, MOTIFS.length), duree: 0, indices: 0, melanges: 0, annulations: 0, fini: false };
  D.total = D.places.length;
  choisie = -1;
  conseillees = [];
  chrono.demarrer(0);
  sauver();
  construire(true);
}

// ---------- Affichage ----------

function dire(texte, bouton = null) {
  const el = $('#mj-coach', racine);
  el.classList.toggle('actif', Boolean(bouton));
  el.innerHTML = `<span>${typo(texte)}</span>${bouton ? `<button class="btn primary">${bouton[0]}</button>` : ''}`;
  if (bouton) $('button', el).addEventListener('click', bouton[1]);
}

const tuile = (i) => $(`.mj-tuile[data-i="${i}"]`, racine);

function construire(arrivee = false) {
  const t = $('#mj-table', racine);
  t.style.setProperty('--l', (Math.max(...D.places.map((p) => p[0])) + 2) / 2);
  t.style.setProperty('--h', (Math.max(...D.places.map((p) => p[1])) + 2) / 2);
  t.style.setProperty('--e', Math.max(...D.places.map((p) => p[2])));
  // du fond vers l'avant : l'étage d'abord, puis de la gauche en haut vers la droite en bas
  const ordre = D.places.map((_, i) => i).sort((a, b) => { const [x, y, z] = D.places[a], [u, v, w] = D.places[b]; return z - w || y - v || x - u; });
  t.innerHTML = ordre.map((i, rang) => {
    const [x, y, z] = D.places[i], m = D.motifs[i];
    return `<button class="mj-tuile" data-i="${i}" style="--x:${x / 2};--y:${y / 2};--z:${z};z-index:${rang + 1}" ${m === null ? 'hidden' : ''}><span class="mj-face">${m === null ? '' : motif(m)}</span></button>`;
  }).join('');
  dessiner();
  if (!arrivee || mouvementReduit()) return;
  ordre.forEach((i, rang) => animer(tuile(i), [{ translate: '0 -70px', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 300, delay: rang * 11, fill: 'backwards' }));
  for (let k = 0; k < 5; k++) setTimeout(() => racine && son.bois(0.5), 180 + k * ordre.length * 2.4);
}

function dessiner(message = '', bouton = null) {
  if (!racine || !D) return;
  for (const el of $$('.mj-tuile[data-i]', racine)) { // sans les deux tuiles qui s'envolent
    const i = Number(el.dataset.i), m = D.motifs[i];
    if (m === null) continue;
    const libre = estLibre(D.places, D.motifs, i);
    el.classList.toggle('prise', !libre);
    el.classList.toggle('choisie', i === choisie);
    el.classList.toggle('conseil', conseillees.includes(i));
    el.setAttribute('aria-pressed', String(i === choisie));
    el.setAttribute('aria-label', `${MOTIFS[m].nom}${libre ? '' : ', bloquée'}`);
  }
  const reste = restantes(D), possibles = D.fini ? 0 : paires(D.places, D.motifs).length;
  const sous = document.getElementById('sous-titre');
  if (sous) sous.textContent = options.defi ? `Jour ${options.defi.numero} · ${NIVEAUX[D.niveau].nom}` : `${FORMES[D.forme].nom} · ${D.total} tuiles`;
  $('#mj-reste', racine).textContent = reste;
  $('#mj-possibles', racine).textContent = possibles;
  $('#mj-jauge', racine).style.width = `${100 - (reste / D.total) * 100}%`;
  $('#mj-annuler', racine).disabled = D.fini || !D.historique.length;
  $('#mj-indice', racine).disabled = D.fini || !possibles;
  $('#mj-melanger', racine).disabled = D.fini;
  if (D.fini) dire('<strong>Toutes les tuiles sont parties !</strong>', ['Rejouer', () => nouvelle()]);
  else if (!possibles) dire('<strong>Plus aucune paire libre.</strong> On rebat les tuiles ?', ['Rebattre', melangerTuiles]);
  else if (message) dire(message, bouton);
  else if (choisie >= 0) dire('Touchez la <strong>même tuile</strong>, elle aussi bien claire.');
  else dire(D.historique.length || D.melanges ? 'Touchez deux tuiles claires pareilles.' : '<strong>Touchez deux tuiles pareilles.</strong> Seules les tuiles claires sont libres.');
}

// ---------- Jouer ----------

function toucher(i) {
  if (!D || D.fini || D.motifs[i] === null) return;
  conseillees = [];
  if (i === choisie) { choisie = -1; son.touche(); return dessiner(); }
  if (!estLibre(D.places, D.motifs, i)) {
    const couverte = voisins(D.places)[i].dessus.some((j) => D.motifs[j] !== null);
    son.refus();
    vibrer('refus');
    secouer(tuile(i));
    return dessiner(couverte ? 'Cette tuile est <strong>sous une autre</strong>.' : 'Cette tuile est <strong>coincée</strong> entre deux autres.');
  }
  if (choisie < 0 || D.motifs[choisie] !== D.motifs[i]) {
    const autre = choisie >= 0;
    choisie = i;
    son.bois(0.7);
    vibrer('leger');
    return dessiner(autre ? 'Ce n’est pas la même : je garde <strong>celle-ci</strong>.' : '');
  }
  enlever(choisie, i);
}

/** Les deux tuiles se rejoignent à mi-chemin, puis disparaissent dans un éclat. */
async function enlever(a, b) {
  if (!prendre(D, a, b)) return;
  choisie = -1;
  const fini = !restantes(D);
  if (fini) { D.fini = true; D.duree = chrono.fin(); }
  sauver();
  const montrer = fini ? conclurePartie() : null, partie = D;
  const [ea, eb] = [tuile(a), tuile(b)];
  son.bois();
  vibrer('pose');
  dessiner();
  voler(ea, eb);
  if (montrer) finDePartie(montrer, partie);
}

function voler(ea, eb) {
  const [ra, rb] = [ea, eb].map((el) => el.getBoundingClientRect()), mx = (ra.left + rb.left) / 2, my = (ra.top + rb.top) / 2;
  const t = $('#mj-table', racine), [ga, gb] = [ea, eb].map((el) => { const g = el.cloneNode(true); g.removeAttribute('data-i'); g.classList.remove('prise', 'choisie', 'conseil'); g.classList.add('envol'); g.setAttribute('aria-hidden', 'true'); g.tabIndex = -1; t.append(g); return g; });
  ea.hidden = eb.hidden = true;
  if (mouvementReduit()) { ga.remove(); gb.remove(); son.montee(6); return; }
  const cote = ra.left <= rb.left ? -1 : 1;
  [[ga, ra, cote], [gb, rb, -cote]].forEach(([g, r, s], k) => {
    const x = mx - r.left + (s * r.width) / 2, y = my - r.top;
    animer(g, [{ translate: '0 0', scale: 1 }, { translate: `${x * 0.5}px ${y * 0.5 - 18}px`, scale: 1.14, offset: 0.45 }, { translate: `${x}px ${y}px`, scale: 1.1, offset: 0.85 }, { translate: `${x}px ${y}px`, scale: 0.3, opacity: 0 }], { duration: 440, easing: 'ease-in-out', fill: 'forwards' }).then(() => g.remove());
    if (!k) setTimeout(() => { if (!racine || !g.isConnected) return; son.montee(4 + Math.min(8, Math.floor((1 - restantes(D) / D.total) * 9))); etincelles(g, { n: 12 }); }, 350);
  });
}

function reprendre() {
  const d = annuler(D);
  if (!d) return;
  D.annulations++;
  choisie = -1;
  conseillees = [];
  sauver();
  son.carte();
  for (const i of d) { const el = tuile(i); el.hidden = false; $('.mj-face', el).innerHTML = motif(D.motifs[i]); pop(el, 1.12); }
  dessiner('Voilà, les deux tuiles sont revenues.');
}

function donnerIndice() {
  const c = conseil(D);
  if (!c) return;
  D.indices++;
  choisie = -1;
  conseillees = c;
  sauver();
  son.indice();
  dessiner(`Ces deux-là vont ensemble : <strong>${MOTIFS[D.motifs[c[0]]].nom}</strong>.`);
  for (const i of c) pop(tuile(i), 1.12);
}

async function melangerTuiles() {
  if (!D || D.fini || !rebattre(D)) return;
  D.melanges++;
  choisie = -1;
  conseillees = [];
  sauver();
  son.crayon();
  vibrer('pose');
  construire();
  if (!mouvementReduit()) $$('.mj-tuile:not([hidden])', racine).forEach((el, k) => animer(el, [{ rotate: `${k % 2 ? 24 : -24}deg`, scale: 0.6, opacity: 0.2 }, { rotate: '0deg', scale: 1, opacity: 1 }], { duration: 380, delay: k * 5, fill: 'backwards' }));
  dessiner('Les tuiles sont rebattues : <strong>la suite est possible !</strong>');
}

/** Dès la dernière paire : la partie compte, même si l'on quitte pendant la fête. */
function conclurePartie() {
  const seule = !D.indices && !D.melanges, record = seule ? noterRecord(`mahjong.${D.forme}`, D.duree) : null;
  return conclure({
    jeu: 'mahjong', gagne: true, difficulte: D.niveau, defi: options.defi, titre: 'Table nette !', texte: `« ${FORMES[D.forme].nom} » : ${D.total} tuiles, toutes retrouvées.`,
    bilan: [
      { nom: 'Tuiles', valeur: D.total },
      ...(seule ? [] : [{ nom: 'Coups de pouce', valeur: D.indices + D.melanges }]),
      { nom: record?.nouveau ? 'Record battu !' : 'Votre temps', valeur: dureeTexte(D.duree), record: record?.nouveau },
    ],
    details: { indices: D.indices + D.melanges, annulations: D.annulations },
  });
}

async function finDePartie(montrer, partie) {
  await attendre(420);
  if (!racine || partie !== D) return;
  son.victoire();
  vibrer('fete');
  const t = $('#mj-table', racine);
  for (let k = 0; k < 3; k++) setTimeout(() => { if (racine && partie === D) etincelles(t, { n: 22, portee: 170 }); }, k * 260);
  await attendre(1100);
  if (!racine || partie !== D) return;
  const choix = await montrer();
  if (choix === 'rejouer') nouvelle();
  else if (choix === 'carte') revenir('niveaux');
}

async function recommencer(niveau) {
  if (enCours()) {
    const ok = options.defi
      ? await demander({ titre: 'Recommencer ?', texte: 'La partie en cours sera abandonnée.', oui: 'Oui, recommencer', non: 'Non, continuer' })
      : await confirmer('La partie en cours sera perdue.', 'Oui, recommencer');
    if (!ok) return;
  }
  if (racine) nouvelle(niveau);
}

function menu() {
  const tailles = (n) => { const t = formesDe(n).map((f) => FORMES[f].tuiles); const [a, b] = [Math.min(...t), Math.max(...t)]; return a === b ? `${a} tuiles` : `${a} à ${b} tuiles`; };
  ouvrirMenu('Mahjong', [
    options.defi ? { type: 'action', nom: 'Recommencer', icone: 'recommencer', principal: true, surClic: () => recommencer(D.niveau) } : { type: 'choix', titre: 'Nouvelle partie', valeur: D.niveau, ferme: true, surChoix: recommencer, options: Object.entries(NIVEAUX).map(([id, n]) => ({ id, nom: n.nom, detail: tailles(id) })) },
    ...rubriqueAmbiance(),
    { type: 'regles', titre: 'Comment jouer', texte: '<ul><li>Enlevez les tuiles deux par deux : touchez-en deux qui portent le même dessin.</li><li>Une tuile est libre quand rien n’est posé dessus et que son côté gauche ou son côté droit est dégagé. Les tuiles libres sont claires, les autres sont grisées.</li><li>Chaque dessin est là quatre fois. Commencez par les tuiles du haut et par les longues rangées.</li><li>Plus de paire ? « Rebattre » mélange les tuiles qui restent. On ne perd jamais !</li></ul>' },
  ]);
}

/** Les flèches du clavier passent à la tuile la plus proche dans cette direction. */
function clavier(e) {
  const el = e.target.closest?.('.mj-tuile'), sens = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (!el || !sens) return;
  e.preventDefault();
  const [x, y] = D.places[Number(el.dataset.i)];
  let but = -1, mieux = Infinity;
  D.places.forEach(([a, b], i) => {
    if (D.motifs[i] === null) return;
    const long = (a - x) * sens[0] + (b - y) * sens[1], cote = Math.abs((a - x) * sens[1]) + Math.abs((b - y) * sens[0]);
    if (long > 0 && long + cote * 3 <= mieux) { mieux = long + cote * 3; but = i; }
  });
  if (but >= 0) tuile(but).focus();
}

export default {
  id: 'mahjong',
  nom: 'Mahjong',
  description: 'Enlevez les tuiles par paires',
  paysage: true,
  sansBandeau: true, // sur la route : le but est toujours le même, le jour s'écrit sous le titre
  icone: '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#A8432F"/><g><rect x="13" y="21" width="22" height="29" rx="4" fill="#3E8A5B"/><rect x="13" y="18" width="22" height="28" rx="4" fill="#FFF7E6"/><circle cx="24" cy="32" r="6" fill="#E2574C"/><circle cx="24" cy="32" r="2.2" fill="#FFF7E6"/><rect x="31" y="17" width="22" height="29" rx="4" fill="#3E8A5B"/><rect x="31" y="14" width="22" height="28" rx="4" fill="#FFFDF6"/><path d="M42 36V22M42 29c-4 0-6-2-6-5 4 0 6 2 6 5zm0 3c4 0 6-2 6-5-4 0-6 2-6 5z" fill="#3E8A5B" stroke="#3E8A5B" stroke-width="1.8" stroke-linejoin="round"/></g></svg>',
  menu,
  resume() {
    const s = lire(CLE, null);
    return estValide(s, MOTIFS.length) && !s.fini && restantes(s) < (s.total || s.places.length) ? `Partie en cours, encore ${restantes(s)} tuiles` : '';
  },

  monter(conteneur, opts = {}) {
    racine = conteneur;
    options = opts;
    racine.innerHTML = `<div class="mj-corps">
      <div class="mj-tapis"><div class="mj-table" id="mj-table" aria-label="Les tuiles"></div></div>
      <div class="mj-cote">
        <div class="mj-score"><p><small>Tuiles</small><b id="mj-reste"></b></p><span class="mj-barre"><i id="mj-jauge"></i></span><p><small>Paires libres</small><b id="mj-possibles"></b></p></div>
        <p class="coach" id="mj-coach" aria-live="polite"></p>
        <div class="outils">
          <button class="outil" id="mj-annuler">${ICONES.annuler}<span>Annuler</span></button>
          <button class="outil" id="mj-indice">${ICONES.indice}<span>Indice</span></button>
          <button class="outil" id="mj-melanger">${ICONES.melanger}<span>Rebattre</span></button>
        </div>
      </div></div>`;
    preparerMotifs();
    // on joue au contact du doigt ; le clic sert au clavier et aux lecteurs d'écran
    const t = $('#mj-table', racine);
    t.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('.mj-tuile[data-i]');
      if (!b || (e.pointerType === 'mouse' && e.button)) return;
      finGlisse = b;
      toucher(Number(b.dataset.i));
    });
    t.addEventListener('click', (e) => {
      const b = e.target.closest('.mj-tuile[data-i]');
      if (b && e.detail === 0 && finGlisse !== b) toucher(Number(b.dataset.i));
      finGlisse = null;
    });
    t.addEventListener('keydown', clavier);
    $('#mj-annuler', racine).addEventListener('click', reprendre);
    $('#mj-indice', racine).addEventListener('click', donnerIndice);
    $('#mj-melanger', racine).addEventListener('click', melangerTuiles);
    choisie = -1;
    conseillees = [];
    charger();
    if (!D || D.fini || (options.defi && D.niveau !== options.defi.niveau)) { nouvelle(niveauPrefere()); return; }
    chrono.demarrer(D.duree);
    construire();
    if (enCours()) dessiner('Votre partie vous attendait.');
  },

  demonter() {
    if (D) sauver();
    chrono.fin();
    racine = null;
  },
};
