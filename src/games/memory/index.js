// Memory : retrouver les paires. L'affichage et les gestes ; les règles sont dans moteur.js.
// On ne perd jamais, et rien ne presse : deux cartes différentes restent visibles un bon moment, ou jusqu'au toucher suivant.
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
import { NIVEAUX, COUPS_OEIL, distribuer, retourner, refermer, aRefermer, estFini, estValide, pairesTrouvees } from './moteur.js';

chargerStyle(new URL('./memory.css', import.meta.url));

const CLE = 'memory';
const TEMPS_REGARD = 1500; // deux cartes différentes restent ouvertes ce temps-là
/** Le temps de regarder : le même quand les animations sont réduites. */
const regarder = (ms) => new Promise((r) => setTimeout(r, ms));
const DOS = '<svg viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="24" cy="24" r="9"/><path d="M24 4v7M24 37v7M4 24h7M37 24h7M10 10l5 5M33 33l5 5M38 10l-5 5M15 33l-5 5"/></g><circle cx="24" cy="24" r="4" fill="currentColor"/></svg>';

let D = null; // { niveau, ...état du moteur, duree, coups (coups d'œil utilisés), fini }
let racine = null;
let options = {}; // { defi } quand la partie vient de la route
let jeton = 0; // invalide les minuteries d'une partie quittée ou recommencée
let regarde = false; // pendant un coup d'œil
let finGlisse = null;
const chrono = creerChrono();

const cleSauvegarde = () => (options.defi ? `memory.defi.${options.defi.id}` : CLE);
const niveauPrefere = () => { if (options.defi) return options.defi.niveau; const n = lire(CLE, null)?.niveau; return Object.hasOwn(NIVEAUX, n ?? '') ? n : 'facile'; };
const enCours = () => Boolean(D) && !D.fini && D.essais > 0;

function charger() {
  const s = lire(cleSauvegarde(), null);
  D = estValide(s, MOTIFS.length) ? s : null;
  if (!D) return;
  D.ouvertes = []; // on revient : les cartes ouvertes se sont refermées
  D.coups ||= 0;
  D.duree ||= 0;
}
function sauver() {
  if (!D) return;
  if (!D.fini && racine) D.duree = chrono.valeur();
  ecrire(cleSauvegarde(), D);
}

function nouvelle(niveau = D?.niveau || niveauPrefere()) {
  jeton++;
  regarde = false;
  D = { niveau, ...distribuer(niveau, MOTIFS.length), coups: 0, duree: 0, fini: false };
  chrono.demarrer(0);
  sauver();
  construire(true);
}

// ---------- Affichage ----------

function dire(texte, bouton = null) {
  const el = $('#mm-coach', racine);
  el.classList.toggle('actif', Boolean(bouton));
  el.innerHTML = `<span>${typo(texte)}</span>${bouton ? `<button class="btn primary">${bouton[0]}</button>` : ''}`;
  if (bouton) $('button', el).addEventListener('click', bouton[1]);
}

const carte = (i) => $(`.mm-carte[data-i="${i}"]`, racine);

function construire(arrivee = false) {
  const { debout, couche } = NIVEAUX[D.niveau], t = $('#mm-tapis', racine);
  for (const [k, v] of Object.entries({ '--dc': debout[0], '--dr': debout[1], '--cc': couche[0], '--cr': couche[1] })) t.style.setProperty(k, v);
  t.innerHTML = D.motifs.map((m, i) => `<button class="mm-carte" data-i="${i}"><span class="mm-dedans"><span class="mm-dos">${DOS}</span><span class="mm-face f${m % 6}">${motif(m)}</span></span></button>`).join('');
  dessiner();
  if (!arrivee || mouvementReduit()) return;
  $$('.mm-carte', t).forEach((el, i) => animer(el, [{ transform: 'translateY(-60px) rotate(-8deg) scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 340, delay: i * 26, fill: 'backwards' }));
  for (let k = 0; k < 6; k++) setTimeout(() => racine && son.carte(), 60 + k * D.motifs.length * 4);
}

function dessiner(message = '', bouton = null) {
  if (!racine || !D) return;
  D.motifs.forEach((m, i) => {
    const el = carte(i), visible = D.trouvees[i] || D.ouvertes.includes(i) || regarde;
    el.classList.toggle('ouverte', visible);
    el.classList.toggle('trouvee', D.trouvees[i]);
    el.setAttribute('aria-label', `Carte ${i + 1}, ${visible ? MOTIFS[m].nom : 'cachée'}${D.trouvees[i] ? ', trouvée' : ''}`);
  });
  const p = pairesTrouvees(D), total = D.motifs.length / 2;
  $('#mm-paires', racine).textContent = `${p} / ${total}`;
  $('#mm-essais', racine).textContent = D.essais;
  $('#mm-jauge', racine).style.width = `${(p / total) * 100}%`;
  const reste = COUPS_OEIL - D.coups, oeil = $('#mm-oeil', racine);
  oeil.disabled = D.fini || reste <= 0 || regarde;
  $('span', oeil).textContent = reste > 0 ? `Coup d’œil (${reste})` : 'Coup d’œil';
  const sous = document.getElementById('sous-titre');
  if (sous) sous.textContent = options.defi ? `Jour ${options.defi.numero} · ${NIVEAUX[D.niveau].nom}` : `${NIVEAUX[D.niveau].nom} · ${D.motifs.length} cartes`;
  if (D.fini) dire('<strong>Toutes les paires sont trouvées !</strong>', ['Rejouer', () => nouvelle()]);
  else if (message) dire(message, bouton);
  else dire(D.ouvertes.length === 1 ? 'Et maintenant, <strong>où est la même ?</strong>' : D.essais ? 'Touchez une carte.' : '<strong>Touchez deux cartes :</strong> si elles sont pareilles, vous les gagnez.');
}

// ---------- Jouer ----------

function refermerCartes() {
  if (!refermer(D).length) return;
  son.carte();
  sauver();
  dessiner();
}

async function toucher(i) {
  if (!D || D.fini || regarde) return;
  if (aRefermer(D)) { jeton++; refermerCartes(); } // on n'attend pas : toucher une carte referme les deux autres
  const r = retourner(D, i);
  if (r === 'non') { if (D.trouvees[i]) pop(carte(i), 1.06); return; }
  son.carte();
  vibrer('leger');
  if (r === 'une') return dessiner();
  const [a, b] = r === 'rate' ? D.ouvertes : [D.motifs.findIndex((m) => m === D.motifs[i]), D.motifs.lastIndexOf(D.motifs[i])];
  if (r === 'paire') {
    const dernier = estFini(D);
    if (dernier) { D.fini = true; D.duree = chrono.fin(); }
    sauver();
    const montrer = dernier ? conclurePartie() : null, partie = D;
    dessiner(`<strong>Bravo !</strong> C’est ${MOTIFS[D.motifs[i]].nom}.`);
    await attendre(260);
    if (!racine || partie !== D) return;
    son.montee(3 + Math.min(9, pairesTrouvees(D)));
    vibrer('pose');
    for (const k of [a, b]) { const el = carte(k); pop(el, 1.14); etincelles(el, { n: 9 }); }
    if (montrer) finDePartie(montrer);
    return;
  }
  sauver();
  dessiner(D.essais < 3 ? 'Pas les mêmes. <strong>Retenez bien</strong> où elles sont !' : 'Pas les mêmes, cette fois.');
  const monJeton = ++jeton;
  await attendre(380);
  if (!racine || monJeton !== jeton) return;
  for (const k of [a, b]) secouer(carte(k));
  await regarder(TEMPS_REGARD);
  if (!racine || monJeton !== jeton) return;
  refermerCartes();
}

/** Toutes les cartes se montrent un instant. */
async function coupOeil() {
  if (D.fini || regarde || D.coups >= COUPS_OEIL) return;
  jeton++;
  refermer(D);
  D.ouvertes = [];
  D.coups++;
  regarde = true;
  sauver();
  son.indice();
  dessiner('<strong>Regardez bien…</strong>');
  const monJeton = jeton;
  await regarder(D.motifs.length * 90 + 900);
  if (!racine || monJeton !== jeton) return;
  regarde = false;
  son.carte();
  dessiner();
}

/** Dès la dernière paire : la partie compte, même si l'on quitte pendant la fête. */
function conclurePartie() {
  const record = D.coups ? null : noterRecord(`memory.${D.niveau}`, D.essais);
  return conclure({
    jeu: 'memory', gagne: true, difficulte: D.niveau, defi: options.defi, titre: 'Quelle mémoire !', texte: 'Vous avez retrouvé toutes les paires.',
    bilan: [
      { nom: record?.nouveau ? 'Record battu !' : 'Essais', valeur: D.essais, record: record?.nouveau },
      ...(record && !record.nouveau && record.meilleur < D.essais ? [{ nom: 'Votre record', valeur: record.meilleur }] : []),
      { nom: 'Votre temps', valeur: dureeTexte(D.duree) },
    ],
    details: { indices: D.coups, essais: D.essais },
  });
}

async function finDePartie(montrer) {
  const monJeton = jeton;
  son.victoire();
  vibrer('fete');
  $$('.mm-carte', racine).forEach((el, i) => animer(el, [{ transform: 'none' }, { transform: 'translateY(-14%) rotate(3deg)', offset: 0.4 }, { transform: 'none' }], { duration: 460, delay: 200 + i * 30, easing: 'ease-in-out' }));
  await attendre(1300);
  if (monJeton !== jeton || !racine) return;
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
  ouvrirMenu('Memory', [
    options.defi ? { type: 'action', nom: 'Recommencer', icone: 'recommencer', principal: true, surClic: () => recommencer(D.niveau) } : { type: 'choix', titre: 'Nouvelle partie', valeur: D.niveau, ferme: true, surChoix: recommencer, options: Object.entries(NIVEAUX).map(([id, n]) => ({ id, nom: n.nom, detail: `${n.cartes} cartes` })) },
    ...rubriqueAmbiance(),
    { type: 'regles', titre: 'Comment jouer', texte: `<ul><li>Chaque dessin est caché deux fois. Touchez deux cartes pour les retourner.</li><li>Si elles sont pareilles, la paire est gagnée. Sinon, elles se referment : retenez où elles sont !</li><li>Un doute ? Le « coup d’œil » montre toutes les cartes un instant, ${COUPS_OEIL} fois par partie.</li><li>On ne perd jamais. Le record compte les parties sans coup d’œil.</li></ul>` },
  ]);
}

/** Les flèches du clavier passent d'une carte à l'autre. */
function clavier(e) {
  const el = e.target.closest?.('.mm-carte'), sens = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: 0, ArrowDown: 0 };
  if (!el || !(e.key in sens)) return;
  const cols = getComputedStyle(el.parentElement).gridTemplateColumns.split(' ').length;
  const pas = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
  const but = carte(Number(el.dataset.i) + pas);
  if (but) { e.preventDefault(); but.focus(); }
}

export default {
  id: 'memory',
  nom: 'Memory',
  description: 'Retrouvez les dessins cachés',
  paysage: true,
  sansBandeau: true, // sur la route : le but est toujours le même, le jour s'écrit sous le titre
  icone: '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="4" y="4" width="56" height="56" rx="12" fill="#3E6FB5"/><g transform="rotate(-9 23 34)"><rect x="11" y="17" width="23" height="32" rx="5" fill="#FFF7E6" stroke="#fff" stroke-width="2"/><path d="M22.5 40l-6-6.5a4 4 0 0 1 6-5.3 4 4 0 0 1 6 5.3z" fill="#E2574C"/></g><g transform="rotate(8 42 31)"><rect x="30" y="14" width="23" height="32" rx="5" fill="#F2B705" stroke="#fff" stroke-width="2"/><circle cx="41.5" cy="30" r="5.5" fill="none" stroke="#fff" stroke-width="2.5"/><path d="M41.5 19v4M41.5 37v4M33 30h3M47 30h3" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></g></svg>',
  menu,
  resume() {
    const s = lire(CLE, null);
    return estValide(s, MOTIFS.length) && !s.fini && s.essais > 0 ? `Partie en cours, ${pairesTrouvees(s)} paires sur ${s.motifs.length / 2}` : '';
  },

  monter(conteneur, opts = {}) {
    racine = conteneur;
    options = opts;
    racine.innerHTML = `<div class="mm-corps">
      <div class="mm-tapis" id="mm-tapis" aria-label="Les cartes"></div>
      <div class="mm-cote">
        <div class="mm-score"><p><small>Paires</small><b id="mm-paires"></b></p><span class="mm-barre"><i id="mm-jauge"></i></span><p><small>Essais</small><b id="mm-essais"></b></p></div>
        <p class="coach" id="mm-coach" aria-live="polite"></p>
        <div class="outils">
          <button class="outil" id="mm-oeil">${ICONES.oeil}<span>Coup d’œil</span></button>
          <button class="outil" id="mm-nouvelle">${options.defi ? ICONES.recommencer : ICONES.nouveau}<span>${options.defi ? 'Rejouer' : 'Nouvelle'}</span></button>
        </div>
      </div></div>`;
    preparerMotifs();
    // on joue au contact du doigt ; le clic sert au clavier et aux lecteurs d'écran
    const tapis = $('#mm-tapis', racine);
    tapis.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('.mm-carte');
      if (!b || (e.pointerType === 'mouse' && e.button)) return;
      finGlisse = b;
      toucher(Number(b.dataset.i));
    });
    tapis.addEventListener('click', (e) => {
      const b = e.target.closest('.mm-carte'), deja = finGlisse;
      finGlisse = null;
      if (b && (e.detail === 0 || deja !== b)) toucher(Number(b.dataset.i));
    });
    tapis.addEventListener('keydown', clavier);
    $('#mm-oeil', racine).addEventListener('click', coupOeil);
    $('#mm-nouvelle', racine).addEventListener('click', () => recommencer(D.niveau));
    charger();
    if (!D || D.fini || (options.defi && D.niveau !== options.defi.niveau)) { nouvelle(niveauPrefere()); return; }
    chrono.demarrer(D.duree);
    construire();
    if (enCours()) dessiner('Votre partie vous attendait. <strong>Touchez une carte.</strong>');
  },

  demonter() {
    jeton++;
    regarde = false;
    if (D) { refermer(D); sauver(); }
    chrono.fin();
    racine = null;
  },
};
