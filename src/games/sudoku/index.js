// Sudoku : affichage, animations et commandes. Les règles, la génération et les indices expliqués sont dans moteur.js.
// Deux façons de jouer, sans réglage : toucher une case puis un chiffre, ou toucher un chiffre (il reste en main)
// puis toutes les cases où le poser.
import { $, $$, chargerStyle, pluriel, typo } from '../../core/outils.js';
import { lire, ecrire } from '../../core/stockage.js';
import { confirmer, demander } from '../../core/dialogue.js';
import { conclure } from '../../core/partie.js';
import { revenir } from '../../core/navigation.js';
import { animer, attendre, pop, secouer, mouvementReduit, COURBE_REBOND } from '../../core/mouvement.js';
import { ICONES } from '../../core/icones.js';
import { son, vibrer } from '../../core/ambiance.js';
import { ouvrirMenu, rubriqueAmbiance } from '../../core/menu.js';
import { creerChrono, dureeTexte, noterRecord } from '../../core/chrono.js';
import { etincelles } from '../../core/fete.js';
import { NIVEAUX, NOMS_NIVEAUX, VOISINS, genererGrille, conflits, candidats, expliquer, unitesFinies } from './moteur.js';

chargerStyle(new URL('./sudoku.css', import.meta.url));

const MAX_HISTORIQUE = 150;

// État de la partie (sauvegardé) + état d'affichage (non sauvegardé)
let S = null;
let racine = null;
let options = {};
let sel = -1; // case choisie
let main = 0; // chiffre gardé en main (0 : aucun)
let crayon = false;
let fausses = new Set(); // cases signalées par « Vérifier »
let explication = null; // indice en cours : { i, d, genre, cases }
let aide = false; // signaler les erreurs tout de suite
const chrono = creerChrono();
let partie = 0; // change à chaque grille et quand on quitte : ce qui attendait encore est oublié

const cleSauvegarde = () => (options.defi ? `sudoku.defi.${options.defi.id}` : 'sudoku');

function vierge(niveau = 'facile') {
  return { grille: null, solution: null, actuel: null, notes: null, niveau, gagne: false, historique: [], indices: 0, erreurs: 0, annulations: 0, duree: 0 };
}

function charger() {
  const s = lire(cleSauvegarde(), null);
  S = s && s.grille ? s : vierge(options.defi?.niveau);
  S.historique ||= [];
  S.indices ||= 0;
  S.erreurs ||= 0;
  S.annulations ||= 0;
  S.duree ||= 0;
}
function sauver() {
  if (!S.gagne && racine) S.duree = chrono.valeur();
  ecrire(cleSauvegarde(), S);
}
function partieCommencee() {
  return Boolean(S.grille) && !S.gagne && S.actuel.some((v, i) => v !== S.grille[i]);
}
/** Écrit dans la bulle de conseil ; `bouton` = [texte, action] pour proposer quelque chose. */
function dire(texte, bouton = null) {
  if (!racine) return;
  const el = $('#sdk-status', racine);
  if (!el) return;
  el.classList.toggle('actif', Boolean(bouton));
  el.innerHTML = `<span>${typo(texte || '')}</span>${bouton ? `<button class="btn primary">${bouton[0]}</button>` : ''}`;
  if (bouton) {
    el.querySelector('button').addEventListener('click', bouton[1]);
    animer(el, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260 });
  }
}

function nouvelleGrille(niveau) {
  S.niveau = options.defi?.niveau || niveau || S.niveau;
  dire('Préparation de la grille…');
  const ici = ++partie;
  // petit délai pour que le message s'affiche avant le calcul
  setTimeout(() => {
    if (ici !== partie) return;
    const { grille, solution } = genererGrille(NIVEAUX[S.niveau]);
    Object.assign(S, vierge(S.niveau), { grille, solution, actuel: grille.slice(), notes: new Array(81).fill(0) });
    toutLacher();
    chrono.demarrer(0);
    sauver();
    dessiner();
    dire('Touchez une case vide, puis un chiffre.');
    // les carreaux se posent en vague, du coin en haut à gauche vers le bas
    if (!mouvementReduit()) {
      $$('#sdk-board .cell', racine).forEach((el) => {
        const i = Number(el.dataset.i), d = Math.floor(i / 9) + (i % 9);
        animer(el, [{ opacity: 0, transform: 'translateY(-14px) scale(.7)' }, { opacity: 1, transform: 'none' }],
          { duration: 340, delay: d * 26, easing: COURBE_REBOND, fill: 'backwards' });
      });
      son.rangee();
    }
  }, 30);
}

async function demanderNouvelleGrille(niveau) {
  if (partieCommencee()) {
    const ok = options.defi
      ? await demander({ titre: 'Recommencer ?', texte: 'La grille en cours sera effacée.', oui: 'Oui, recommencer', non: 'Non, continuer' })
      : await confirmer('La grille en cours sera abandonnée.', 'Oui, nouvelle grille');
    if (!ok) return;
  }
  nouvelleGrille(niveau);
}

// ---------- Affichage ----------

function construire() {
  // les 81 cases forment 9 carrés séparés par une gouttière (pistes 4 et 8 de la grille CSS)
  const piste = (k) => k + 1 + Math.floor(k / 3);
  racine.innerHTML = `
    <div class="sdk-body">
      <div class="sdk" id="sdk-board">${Array.from({ length: 81 }, (_, i) => `<button class="cell" data-i="${i}" style="grid-area:${piste(Math.floor(i / 9))}/${piste(i % 9)}"></button>`).join('')}</div>
      <div class="sdk-side">
        <div class="coach" id="sdk-status" aria-live="polite"></div>
        <div class="pad" id="sdk-pad">
          ${Array.from({ length: 9 }, (_, k) => `<button data-d="${k + 1}"><b>${k + 1}</b><small></small></button>`).join('')}
          <button class="erase" data-d="0" aria-label="Effacer">${ICONES.gomme}</button>
        </div>
        <div class="outils">
          <button class="outil" id="sdk-undo">${ICONES.annuler}Annuler</button>
          <button class="outil" id="sdk-pencil" aria-pressed="false">${ICONES.crayon}Crayon</button>
          <button class="outil" id="sdk-hint">${ICONES.indice}Indice</button>
          <button class="outil" id="sdk-check">${ICONES.verifier}Vérifier</button>
        </div>
      </div>
    </div>`;

  $('#sdk-board', racine).addEventListener('click', (e) => {
    const c = e.target.closest('.cell');
    if (c) toucherCase(Number(c.dataset.i));
  });
  $('#sdk-pad', racine).addEventListener('click', (e) => {
    const b = e.target.closest('button[data-d]');
    if (b) toucherChiffre(Number(b.dataset.d), b);
  });
  $('#sdk-undo', racine).addEventListener('click', annuler);
  $('#sdk-hint', racine).addEventListener('click', indice);
  $('#sdk-check', racine).addEventListener('click', verifier);
  $('#sdk-pencil', racine).addEventListener('click', () => {
    crayon = !crayon;
    son.crayon();
    vibrer();
    dire(crayon ? 'Crayon : les chiffres deviennent de petites notes.' : 'Crayon rangé.');
    dessiner();
  });
}

function menu() {
  const defi = Boolean(options.defi);
  ouvrirMenu('Sudoku', [
    ...(defi
      ? [{ type: 'action', nom: 'Recommencer', icone: 'recommencer', principal: true, surClic: () => demanderNouvelleGrille() }]
      : [
        { type: 'choix', titre: 'Commencer une nouvelle grille', valeur: '', ferme: true, surChoix: (n) => demanderNouvelleGrille(n),
          options: Object.keys(NIVEAUX).map((n) => ({ id: n, nom: NOMS_NIVEAUX[n], detail: `${NIVEAUX[n]} chiffres` })) },
      ]),
    { type: 'action', nom: 'Écrire toutes les notes possibles', icone: 'crayon', surClic: toutesLesNotes },
    { type: 'bascule', nom: 'Montrer les erreurs tout de suite', detail: 'Un chiffre faux devient rouge dès qu’on le pose.', valeur: aide,
      surChoix: (v) => { aide = v; ecrire('sudoku.aide', v); dessiner(); } },
    ...rubriqueAmbiance(),
    { type: 'regles', titre: 'Comment jouer ?', texte: `<ul>
      <li>Chaque ligne, chaque colonne et chaque carré contient les chiffres de 1 à 9, une seule fois.</li>
      <li>Touchez une case, puis un chiffre. Ou touchez d’abord un chiffre, puis toutes les cases où le poser.</li>
      <li>Le crayon écrit de petites notes. Elles s’effacent seules quand elles deviennent impossibles.</li>
      <li>L’indice explique le raisonnement ; à vous de poser le chiffre, ou de le laisser faire.</li></ul>` },
  ]);
}

function notesHtml(m) {
  if (!m) return '';
  let h = '<span class="notes">';
  for (let d = 1; d <= 9; d++) h += `<span class="${m & (1 << d) && d === main ? 'fort' : ''}">${m & (1 << d) ? d : ''}</span>`;
  return h + '</span>';
}

function dessiner() {
  if (!racine) return;
  $('#sdk-pencil', racine).setAttribute('aria-pressed', String(crayon));
  $('#sdk-undo', racine).disabled = !S.historique.length || S.gagne; // une grille gagnée ne se rejoue pas
  if (!S.grille) return;
  const vides = S.actuel.filter((v) => !v).length;
  const sous = document.getElementById('sous-titre');
  if (sous) sous.textContent = S.gagne ? 'Terminée !' : `${NOMS_NIVEAUX[S.niveau]} · reste ${vides}`;
  const conf = conflits(S.actuel);
  const valeurSel = main || (sel >= 0 ? S.actuel[sel] : 0);
  const voisins = sel >= 0 && !main ? new Set(VOISINS[sel]) : null;
  const zone = explication ? new Set(explication.cases) : null;
  $$('#sdk-board .cell', racine).forEach((el, i) => {
    const donne = S.grille[i] !== 0, v = S.actuel[i];
    let cls = 'cell';
    if (donne) cls += ' given';
    else if (v) cls += ' user';
    if (!donne && (conf.has(i) || (aide && v && v !== S.solution[i]))) cls += ' bad';
    if (fausses.has(i)) cls += ' wrong';
    if (explication) {
      if (i === explication.i) cls += ' but';
      else if (zone.has(i)) cls += ' zone';
      else cls += ' voile';
    } else if (i === sel) cls += ' sel';
    else if (valeurSel && v === valeurSel) cls += ' same';
    else if (voisins && voisins.has(i)) cls += ' peer';
    el.className = cls;
    const contenu = v ? String(v) : notesHtml(S.notes[i]);
    if (el.innerHTML !== contenu) el.innerHTML = contenu;
    el.setAttribute('aria-label', `Ligne ${Math.floor(i / 9) + 1}, colonne ${(i % 9) + 1}, ${v ? 'chiffre ' + v : 'vide'}`);
  });
  $$('#sdk-pad button[data-d]', racine).forEach((b) => {
    const d = Number(b.dataset.d);
    if (!d) return;
    const reste = 9 - S.actuel.filter((v) => v === d).length;
    b.classList.toggle('done', reste <= 0);
    b.setAttribute('aria-pressed', String(d === main));
    b.setAttribute('aria-label', `Chiffre ${d}, ${reste > 0 ? `il en reste ${reste}` : 'terminé'}`);
    $('small', b).textContent = reste > 0 ? String(reste) : '✓';
  });
}

const cellule = (i) => $(`#sdk-board .cell[data-i="${i}"]`, racine);

// ---------- Actions ----------

function memoriser() {
  S.historique.push({ actuel: S.actuel.slice(), notes: S.notes.slice() });
  if (S.historique.length > MAX_HISTORIQUE) S.historique.shift();
}

function toutLacher() {
  sel = -1;
  main = 0;
  fausses = new Set();
  explication = null;
}

/** Ferme l'explication en cours (la bulle redevient discrète). */
function finExplication() {
  if (!explication) return;
  explication = null;
  dire('');
}

function toucherCase(i) {
  if (!S.grille || S.gagne) return;
  finExplication();
  vibrer();
  if (main && !S.actuel[i]) return ecrireChiffre(i, main);
  if (main) main = 0; // on touche une case remplie : on repose le chiffre et on regarde cette case
  sel = sel === i ? -1 : i;
  dire('');
  dessiner();
}

function toucherChiffre(d, bouton) {
  if (!S.grille) return;
  if (S.gagne) return dire('Cette grille est terminée. Ouvrez le menu pour en commencer une autre.');
  finExplication();
  const modifiable = sel >= 0 && !S.grille[sel];
  if (d === 0) return effacer();
  if (modifiable && !main) return ecrireChiffre(sel, d, bouton);
  // aucune case à remplir : on garde le chiffre en main
  if (S.actuel.filter((v) => v === d).length >= 9) {
    main = 0;
    secouer(bouton);
    dire(`Tous les ${d} sont déjà placés.`);
  } else {
    main = main === d ? 0 : d;
    if (main) son.chiffre(d);
    dire(main ? `<strong>Le ${d} est en main.</strong> Touchez les cases où le poser.` : '');
  }
  sel = -1;
  vibrer();
  dessiner();
}

function effacer() {
  if (main) {
    main = 0;
    dire('');
    return dessiner();
  }
  if (sel < 0) return dire('Touchez d’abord la case à effacer.');
  if (S.grille[sel]) {
    secouer(cellule(sel));
    son.refus();
    return dire('Ce chiffre fait partie de la grille de départ.');
  }
  if (!S.actuel[sel] && !S.notes[sel]) return;
  memoriser();
  S.actuel[sel] = 0;
  S.notes[sel] = 0;
  son.gomme();
  vibrer();
  dire('');
  apresCoup();
}

function ecrireChiffre(i, d, bouton = $(`#sdk-pad [data-d="${d}"]`, racine)) {
  if (crayon) {
    if (S.actuel[i]) return dire('Effacez d’abord le chiffre pour écrire des notes.');
    memoriser();
    S.notes[i] ^= 1 << d;
    son.crayon();
    vibrer();
    dire('');
    return apresCoup();
  }
  memoriser();
  if (S.actuel[i] === d) {
    S.actuel[i] = 0;
    son.gomme();
    dire('');
    return apresCoup();
  }
  poser(i, d);
  if (d !== S.solution[i]) S.erreurs++;
  dire('');
  envoler(bouton, i, d);
  const faute = conflits(S.actuel).has(i) || (aide && d !== S.solution[i]);
  if (faute) {
    son.refus();
    vibrer('refus');
  } else {
    son.chiffre(d);
    vibrer('pose');
  }
  apresCoup(i);
  if (faute) secouer(cellule(i));
}

function poser(i, d) {
  S.actuel[i] = d;
  S.notes[i] = 0;
  for (const j of VOISINS[i]) S.notes[j] &= ~(1 << d); // les notes devenues impossibles disparaissent
}

/** Le chiffre s'envole de la touche jusqu'à la case. */
function envoler(depuis, i, d) {
  const but = cellule(i);
  if (!depuis || mouvementReduit()) return;
  const a = depuis.getBoundingClientRect(), b = but.getBoundingClientRect();
  const v = document.createElement('span');
  v.className = 'sdk-vol';
  v.textContent = d;
  v.style.cssText = `left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px`;
  $('.sdk-body', racine).append(v);
  const dx = a.left + a.width / 2 - b.left - b.width / 2, dy = a.top + a.height / 2 - b.top - b.height / 2;
  animer(v, [
    { transform: `translate(${dx}px, ${dy}px) scale(1.2)`, opacity: 0.9 },
    { transform: `translate(${dx * 0.35}px, ${dy * 0.45 - 20}px) scale(1.7)`, opacity: 1, offset: 0.55 },
    { transform: 'none', opacity: 1 },
  ], { duration: 260, easing: 'ease-out' }).then(() => v.remove());
}

async function apresCoup(pose = -1) {
  fausses = new Set();
  explication = null;
  if (main && S.actuel.filter((v) => v === main).length >= 9) main = 0;
  sauver();
  dessiner();
  if (pose >= 0) {
    animer(cellule(pose), [{ transform: 'scale(.86)' }, { transform: 'scale(1.16)', offset: 0.5 }, { transform: 'none' }],
      { duration: 340, delay: 180, easing: 'ease-out' });
  }
  if (!S.gagne && S.actuel.every((v, i) => v === S.solution[i])) return victoire(pose);
  if (S.actuel.every(Boolean)) dire('<strong>La grille est pleine,</strong> mais un chiffre n’est pas à sa place.', ['Vérifier', verifier]);
  if (pose < 0) return;
  // une ligne, une colonne ou un carré complet : une vague dorée part de la case
  const finies = unitesFinies(S.actuel, pose);
  for (const u of finies) vague(u.cases, pose, 34);
  if (finies.length) setTimeout(son.rangee, 160);
  // le chiffre a trouvé ses neuf places
  const d = S.actuel[pose];
  if (S.actuel.filter((v) => v === d).length === 9 && !conflits(S.actuel).size) {
    const b = $(`#sdk-pad [data-d="${d}"]`, racine);
    etincelles(b);
    pop(b, 1.15);
  }
}

function vague(cases, depart, pas) {
  const r0 = Math.floor(depart / 9), c0 = depart % 9;
  for (const i of cases) {
    const d = Math.hypot(Math.floor(i / 9) - r0, (i % 9) - c0);
    animer(cellule(i), [
      { transform: 'none', backgroundColor: 'var(--carreau)' },
      { transform: 'scale(1.1) translateY(-3px)', backgroundColor: 'var(--gold)', color: '#2A2000', offset: 0.4 },
      { transform: 'none', backgroundColor: 'var(--carreau)' },
    ], { duration: 520, delay: 140 + d * pas, easing: 'ease-out' });
  }
}

async function victoire(depart) {
  S.duree = chrono.fin();
  S.gagne = true;
  toutLacher();
  sauver();
  dessiner();
  dire('<strong>Grille terminée, bravo !</strong>');
  const record = noterRecord(`sudoku.${S.niveau}`, S.duree);
  const montrer = conclure({
    jeu: 'sudoku',
    gagne: true,
    difficulte: S.niveau,
    defi: options.defi,
    texte: 'Vous avez terminé la grille.',
    libelleRejouer: 'Nouvelle grille',
    details: { indices: S.indices, erreurs: S.erreurs, annulations: S.annulations },
    bilan: [
      { nom: record.nouveau ? 'Record battu !' : 'Votre temps', valeur: dureeTexte(S.duree), record: record.nouveau },
      record.meilleur < S.duree ? { nom: 'Votre record', valeur: dureeTexte(record.meilleur) } : { nom: 'Indices', valeur: S.indices },
    ],
  });
  const ici = partie;
  son.victoire();
  vibrer('fete');
  vague([...Array(81).keys()], depart >= 0 ? depart : 40, 60);
  await attendre(1250);
  if (ici !== partie) return;
  const choix = await montrer();
  if (choix === 'rejouer') nouvelleGrille();
  else if (choix === 'carte') revenir('niveaux');
}

/** Premier toucher : on montre où regarder et pourquoi. Le bouton de la bulle pose le chiffre. */
function indice() {
  if (S.gagne || !S.grille) return;
  if (explication) return poserIndice();
  main = 0;
  const erreur = S.actuel.findIndex((v, i) => v && v !== S.solution[i]);
  if (erreur >= 0) {
    // inutile de raisonner sur une base fausse
    sel = erreur;
    fausses = new Set([erreur]);
    S.indices++;
    sauver();
    dessiner();
    secouer(cellule(erreur));
    return dire('<strong>Avant d’aller plus loin :</strong> le chiffre en rouge est à corriger.');
  }
  let e = expliquer(S.actuel, sel);
  if (!e) {
    // grille difficile : pas de raisonnement simple, on révèle la case choisie ou la plus contrainte
    const compte = (i) => candidats(S.actuel, i).toString(2).replaceAll('0', '').length;
    const vides = S.actuel.flatMap((v, i) => (v ? [] : [i]));
    if (!vides.length) return;
    const i = sel >= 0 && !S.actuel[sel] ? sel : vides.reduce((a, b) => (compte(b) < compte(a) ? b : a));
    e = { i, d: S.solution[i], genre: 'revele', cases: VOISINS[i] };
  }
  S.indices++;
  sel = e.i;
  fausses = new Set();
  explication = e;
  son.indice();
  sauver();
  dessiner();
  const ici = 'dans la case dorée';
  dire({
    carre: `Dans ce carré, le <strong>${e.d}</strong> ne peut aller que ${ici}.`,
    ligne: `Sur cette ligne, le <strong>${e.d}</strong> ne peut aller que ${ici}.`,
    colonne: `Dans cette colonne, le <strong>${e.d}</strong> ne peut aller que ${ici}.`,
    seul: `Les autres chiffres sont déjà pris autour : il ne reste que le <strong>${e.d}</strong>.`,
    revele: `Passage difficile : ${ici}, c’est un <strong>${e.d}</strong>.`,
  }[e.genre], [`Poser le ${e.d}`, poserIndice]);
}

function poserIndice() {
  if (!explication) return;
  const { i, d } = explication;
  memoriser();
  explication = null;
  sel = i;
  poser(i, d);
  dire('');
  son.chiffre(d);
  vibrer('pose');
  apresCoup(i);
  etincelles(cellule(i));
}

function toutesLesNotes() {
  if (S.gagne || !S.grille) return;
  finExplication();
  memoriser();
  S.notes = S.actuel.map((v, i) => (v ? 0 : candidats(S.actuel, i)));
  son.crayon();
  dire('Les notes possibles sont écrites dans chaque case.');
  apresCoup();
}

function verifier() {
  if (S.gagne || !S.grille) return;
  finExplication();
  const f = new Set();
  S.actuel.forEach((v, i) => {
    if (v && v !== S.solution[i]) f.add(i);
  });
  fausses = f;
  dessiner();
  dire(f.size ? `<strong>${pluriel(f.size, 'case')} à corriger</strong>, en rouge.` : '<strong>Tout est juste.</strong> Continuez !');
  if (f.size) {
    son.refus();
    vibrer('refus');
  } else son.indice();
  for (const i of f) secouer(cellule(i));
}

function annuler() {
  if (S.gagne) return;
  const h = S.historique.pop();
  if (!h) return;
  const avant = S.actuel;
  S.actuel = h.actuel;
  S.notes = h.notes;
  S.annulations++;
  main = 0;
  son.gomme();
  vibrer();
  dire('Dernier coup annulé.');
  apresCoup();
  S.actuel.forEach((v, i) => { if (v !== avant[i]) pop(cellule(i), 1.12); });
}

// ---------- Module ----------

export default {
  id: 'sudoku',
  nom: 'Sudoku',
  description: 'Trois niveaux de difficulté',
  paysage: true,
  menu,
  icone: `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="3" y="3" width="58" height="58" rx="13" fill="#3A4A94"/><rect x="7.0" y="7.0" width="15.5" height="15.5" rx="3.5" fill="#fff"/><text x="14.75" y="19.7" fill="#1B2347" font-size="14" font-weight="700" text-anchor="middle" font-family="Atkinson Hyperlegible, sans-serif">5</text><rect x="24.25" y="7.0" width="15.5" height="15.5" rx="3.5" fill="#D5DDF7"/><rect x="41.5" y="7.0" width="15.5" height="15.5" rx="3.5" fill="#fff"/><text x="49.25" y="19.7" fill="#1B2347" font-size="14" font-weight="700" text-anchor="middle" font-family="Atkinson Hyperlegible, sans-serif">8</text><rect x="7.0" y="24.25" width="15.5" height="15.5" rx="3.5" fill="#D5DDF7"/><rect x="24.25" y="24.25" width="15.5" height="15.5" rx="3.5" fill="#FFE48F"/><text x="32.0" y="36.95" fill="#2450C8" font-size="14" font-weight="700" text-anchor="middle" font-family="Atkinson Hyperlegible, sans-serif">3</text><rect x="41.5" y="24.25" width="15.5" height="15.5" rx="3.5" fill="#D5DDF7"/><rect x="7.0" y="41.5" width="15.5" height="15.5" rx="3.5" fill="#fff"/><text x="14.75" y="54.2" fill="#1B2347" font-size="14" font-weight="700" text-anchor="middle" font-family="Atkinson Hyperlegible, sans-serif">1</text><rect x="24.25" y="41.5" width="15.5" height="15.5" rx="3.5" fill="#D5DDF7"/><rect x="41.5" y="41.5" width="15.5" height="15.5" rx="3.5" fill="#fff"/><text x="49.25" y="54.2" fill="#1B2347" font-size="14" font-weight="700" text-anchor="middle" font-family="Atkinson Hyperlegible, sans-serif">9</text></svg>`,

  resume() {
    options = {};
    charger();
    return partieCommencee() ? `Partie en cours, niveau ${NOMS_NIVEAUX[S.niveau].toLowerCase()}` : '';
  },

  monter(conteneur, opts = {}) {
    racine = conteneur;
    options = opts;
    aide = lire('sudoku.aide', false);
    charger();
    if (options.defi && S.gagne) S = vierge(options.defi.niveau);
    crayon = false;
    toutLacher();
    construire();
    if (!S.grille) nouvelleGrille();
    else {
      if (!S.gagne) chrono.demarrer(S.duree);
      dessiner();
      if (S.gagne) dire('Grille terminée.', ['Nouvelle grille', () => nouvelleGrille()]);
      else dire(partieCommencee() ? 'Votre partie a été retrouvée. Bonne continuation !' : 'Touchez une case vide, puis un chiffre.');
    }
  },

  demonter() {
    if (S.grille && !S.gagne) sauver();
    chrono.fin();
    partie++;
    racine = null;
  },
};
