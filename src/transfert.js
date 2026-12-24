// « Sauvegarder ou transférer » : les copies que le jeu garde tout seul (core/gardien.js), le fichier de la semaine,
// et une copie à envoyer ou à reprendre pour changer de téléphone.
// Ces fenêtres s'ouvrent depuis l'accueil seulement : aucun jeu n'est là pour réécrire par-dessus.
import { VERSION } from './version.js';
import { $, pluriel, typo } from './core/outils.js';
import { lire, ecrire } from './core/stockage.js';
import { creerCopie, nomFichier, lireCopie, resumeCopie, restaurer } from './core/sauvegarde.js';
import { copiesGardees, demarrerGardien, garderCopie, retrouver, rienDeJoue } from './core/gardien.js';
import { modeDev } from './core/config.js';
import { demander } from './core/dialogue.js';
import { ouvrirFenetre, dansApk, iphone } from './installation.js';
import { migrer, progressionIle, chapitre } from './ile/regles.js';

/** Dans l'APK, le téléphone sauvegarde l'appli lui-même, et la page ne peut pas enregistrer de fichier. */
export const transfertPossible = !dansApk;

const JOUR = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const RAISONS = {
  autre: 'Ce fichier n’est pas une copie de Mom’s games. Cherchez un fichier dont le nom commence par « moms-games ».',
  abime: 'Cette copie est abîmée : il en manque un morceau. Refaites-en une sur l’autre téléphone.',
  recent: 'Cette copie vient d’une version plus récente du jeu. Mettez d’abord le jeu à jour sur ce téléphone.',
};

const fichier = () => new File([creerCopie(VERSION)], nomFichier(), { type: 'text/plain' });
const peutEnvoyer = () => { try { return Boolean(navigator.canShare?.({ files: [new File(['x'], 'x.txt', { type: 'text/plain' })] })); } catch { return false; } };

function derniereCopie() {
  const d = lire('copie', null);
  return d ? `Dernière copie : ${JOUR.format(new Date(d))}.` : 'Vous n’avez pas encore fait de copie.';
}

// ---------- Le fichier de la semaine : une copie hors du navigateur, même si l'on efface ses données ----------

const SEMAINE = 7 * 864e5;
/** Sur iPhone, chaque fichier ouvre une fenêtre : on ne l'impose pas. */
const fichierAutoPossible = transfertPossible && !iphone;
const fichierAuto = () => lire('copie-auto', null) === true;
const copieEnRetard = () => Date.now() - new Date(lire('copie', 0)).getTime() >= SEMAINE;

/** Range une copie dans les téléchargements du téléphone (à appeler pendant un toucher). Renvoie le nom du fichier. */
function telecharger() {
  const doc = fichier(), url = URL.createObjectURL(doc);
  Object.assign(document.createElement('a'), { href: url, download: doc.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  ecrire('copie', new Date().toISOString());
  return doc.name;
}

/** Un petit mot en bas de l'écran, qui s'en va tout seul. Il attend que l'écran de démarrage soit parti. */
function avis(texte) {
  if (document.getElementById('demarrage')) { setTimeout(avis, 300, texte); return; }
  document.querySelector('.avis')?.remove();
  const el = Object.assign(document.createElement('p'), { className: 'avis', textContent: typo(texte) });
  el.setAttribute('role', 'status');
  document.body.append(el);
  setTimeout(() => el.remove(), 5000);
}

/** À chaque toucher sur l'accueil : si la copie de la semaine est à faire, elle se fait. */
export function brancherFichierAuto() {
  if (!fichierAutoPossible) return;
  document.addEventListener('click', (e) => {
    if (!e.isTrusted || !e.target.closest?.('#home button') || !fichierAuto() || !copieEnRetard() || rienDeJoue()) return;
    telecharger();
    avis('Copie de la semaine rangée dans vos téléchargements.');
  }, true);
}

/** Après les premières victoires, une seule question : un fichier par semaine ? (« non » : on redemande une fois, deux semaines plus tard) */
export async function proposerFichierAuto(ici) {
  const choix = lire('copie-auto', null);
  if (!fichierAutoPossible || choix === true || choix === false || (choix && Date.now() < choix.apres)) return;
  if (Object.values(lire('victoires', {})).reduce((s, n) => s + n, 0) < 3) return;
  while (document.querySelector('#demarrage, .rideau, .visite, .sheet:not([hidden])')) await new Promise((r) => setTimeout(r, 900)); // l'accueil n'est pas encore libre
  if (!ici()) return;
  const oui = await demander({
    titre: 'Mettre vos parties à l’abri ?',
    texte: 'Chaque semaine, le jeu peut ranger une copie de vos parties dans les téléchargements de ce téléphone. Vous n’avez rien à faire.',
    oui: 'Oui, bonne idée', non: 'Non merci',
  });
  if (!oui && !ici()) return; // la fenêtre s'est fermée parce qu'on a changé d'écran : ce n'est pas une réponse
  ecrire('copie-auto', oui || (choix ? false : { apres: Date.now() + 2 * SEMAINE }));
  if (oui) { telecharger(); avis('C’est fait ! La première copie est dans vos téléchargements.'); }
}

// ---------- Les copies gardées par le jeu ----------

const HEURE = new Intl.DateTimeFormat('fr-FR', { hour: 'numeric', minute: '2-digit' });
const COURT = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
/** « Aujourd'hui à 14:05 », « Hier à 21:30 », « Lundi 21 décembre à 9:12 » */
function quand(t) {
  const jours = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5), nom = COURT.format(t);
  return `${jours === 0 ? 'Aujourd’hui' : jours === 1 ? 'Hier' : nom[0].toUpperCase() + nom.slice(1)} à ${HEURE.format(t)}`;
}

async function ouvrirCopies() {
  const lues = [];
  for (const c of await copiesGardees()) try { lues.push({ ...c, resume: decrire(c.copie) }); } catch { /* illisible : on ne la propose pas */ }
  const f = ouvrirFenetre('Revenir en arrière', `
    <p>${typo(lues.length ? 'Choisissez le moment où tout allait bien.' : 'Pas encore de copie : jouez un peu, le jeu s’en occupe.')}</p>
    <div class="tr-liste">${lues.map((c, i) => `<button class="btn" data-i="${i}"><b>${quand(c.t)}</b><small>${c.resume.lignes.join(' · ')}</small></button>`).join('')}</div>`);
  $('.tr-liste', f).addEventListener('click', (e) => {
    const c = lues[e.target.closest('button')?.dataset.i];
    if (c) proposer(c.copie, { ...c.resume, date: quand(c.t) });
  });
}

const BLOC_REPRENDRE = `<div class="tr-bloc"><b>Reprendre un fichier</b>
      <small>${typo('Il s’appelle « moms-games », suivi d’une date. Cherchez-le dans les téléchargements.')}</small>
      <label class="btn tr-choisir">Choisir le fichier<input type="file" accept=".txt,.json,text/plain,application/json"></label>
      <p class="tr-erreur" role="alert" hidden></p></div>`;

/** Sur un jeu qui repart de zéro : retrouver sa progression. */
export async function ouvrirReprise() {
  const gardees = await copiesGardees();
  const f = ouvrirFenetre('Retrouver vos parties', `
    ${gardees.length ? `<div class="tr-bloc"><b>Gardées par le jeu</b><small>${typo(`La dernière : ${quand(gardees[0].t)}.`)}</small><button class="btn primary tr-arriere">Voir les copies</button></div>` : ''}
    ${BLOC_REPRENDRE}`, 'Non, je commence');
  $('.tr-arriere', f)?.addEventListener('click', ouvrirCopies);
  brancherReprendre(f);
}

export function ouvrirTransfert() {
  const envoi = peutEnvoyer();
  const f = ouvrirFenetre('Sauvegarder ou transférer', `
    <div class="tr-bloc"><b>Sauvegarde automatique</b>
      <small class="tr-auto">${typo('Le jeu garde des copies tout seul. Une mauvaise manipulation ? Revenez en arrière.')}</small>
      <button class="btn primary tr-arriere">Revenir en arrière</button>
      ${fichierAutoPossible ? `<button class="mn-bascule tr-semaine" role="switch" aria-checked="${fichierAuto()}"><span><b>Un fichier par semaine</b><small>${typo('Rangé dans les téléchargements')}</small></span><i></i></button>` : ''}</div>
    <div class="tr-bloc"><b>Garder une copie</b>
      <small>${typo('Tout y est : votre île, vos étoiles, l’Aventure et vos parties. Utile avant de changer de téléphone !')}</small>
      ${envoi ? '<button class="btn tr-envoyer">Envoyer la copie</button><small>Par message ou par mail, à vous-même par exemple.</small>' : ''}
      <button class="btn tr-garder">Enregistrer sur ce téléphone</button>
      <p class="tr-etat" aria-live="polite"></p></div>
    ${BLOC_REPRENDRE}`);
  const etat = $('.tr-etat', f);
  etat.textContent = derniereCopie();
  copiesGardees().then(([c]) => { if (c && f.isConnected) $('.tr-auto', f).textContent = typo(`Le jeu garde des copies tout seul. La dernière : ${quand(c.t).toLowerCase()}.`); });
  $('.tr-arriere', f).addEventListener('click', ouvrirCopies);
  $('.tr-semaine', f)?.addEventListener('click', (e) => {
    const actif = !fichierAuto();
    ecrire('copie-auto', actif);
    e.currentTarget.setAttribute('aria-checked', actif);
    if (actif && copieEnRetard() && !rienDeJoue()) etat.textContent = typo(`Le fichier « ${telecharger()} » est dans vos téléchargements.`);
  });
  $('.tr-envoyer', f)?.addEventListener('click', async () => {
    try {
      await navigator.share({ files: [fichier()], title: 'Mom’s games' });
      ecrire('copie', new Date().toISOString());
      etat.textContent = 'C’est fait ! Gardez bien ce fichier.';
    } catch (e) {
      if (e.name !== 'AbortError') etat.textContent = 'L’envoi n’a pas marché. Essayez « Enregistrer sur ce téléphone ».';
    }
  });
  $('.tr-garder', f).addEventListener('click', () => { etat.textContent = typo(`Le fichier « ${telecharger()} » est dans vos téléchargements.`); });
  brancherReprendre(f);
}

function brancherReprendre(f) {
  const erreur = $('.tr-erreur', f);
  $('input', f).addEventListener('change', async (e) => {
    const choisi = e.target.files[0];
    e.target.value = ''; // pouvoir choisir deux fois le même
    if (!choisi) return;
    let lu;
    try { lu = lireCopie(choisi.size > 1e7 ? '' : await choisi.text()); } catch { lu = { ok: false, raison: 'autre' }; }
    let resume = null;
    if (lu.ok) try { resume = decrire(lu.copie); } catch { lu = { ok: false, raison: 'abime' }; }
    if (!f.isConnected) return;
    erreur.hidden = lu.ok;
    if (!lu.ok) { erreur.textContent = typo(RAISONS[lu.raison]); return; }
    proposer(lu.copie, resume);
  });
}

/** Ce que contient la copie. L'île passe par la même remise à jour qu'au démarrage : une copie illisible s'arrête ici. */
function decrire(copie) {
  const r = resumeCopie(copie), lignes = [];
  if (r.ile) {
    const e = migrer(JSON.parse(JSON.stringify(r.ile)), Date.now());
    lignes.push(`Île de niveau ${progressionIle(e).niveau}`, `Chapitre ${chapitre(e)}`);
  }
  lignes.push(pluriel(r.etoiles, 'étoile'), pluriel(r.victoires, 'victoire'));
  return { date: JOUR.format(r.date), lignes };
}

function proposer(copie, { date, lignes }) {
  const f = ouvrirFenetre('Reprendre cette copie ?', `
    <p>${typo('Copie :')} <b>${date}</b></p>
    <ul class="tr-resume">${lignes.map((l) => `<li>${l}</li>`).join('')}</ul>
    <p>${typo('Elle remplacera ce qui est sur ce téléphone. Vous changez d’avis ? L’état d’avant reste dans « Revenir en arrière ».')}</p>
    <button class="btn primary tr-oui">Oui, la reprendre</button>
    <p class="tr-erreur" role="alert" hidden></p>`, 'Non, ne rien changer');
  $('.tr-oui', f).addEventListener('click', async () => {
    await garderCopie(VERSION, { toutDeSuite: true }); // ce qu'on remplace reste à portée de main
    if (restaurer(copie)) {
      annoncerRetour();
      return;
    }
    const erreur = $('.tr-erreur', f);
    erreur.textContent = 'Il n’y a plus assez de place sur ce téléphone. Rien n’a été changé.';
    erreur.hidden = false;
  });
}

/** Recharge le jeu, qui dira que c'est fait. */
function annoncerRetour() {
  try { sessionStorage.setItem('salon.retour', '1'); } catch { /* il se rechargera sans rien dire */ }
  location.reload();
}

/** Au démarrage : les copies automatiques, le fichier de la semaine, et la progression perdue que l'on remet. */
export async function demarrerCopies() {
  brancherFichierAuto();
  let retour = false;
  try { retour = sessionStorage.getItem('salon.retour'); sessionStorage.removeItem('salon.retour'); } catch { /* rien */ }
  if (retour) avis('Voilà, vos parties sont de retour !');
  if (modeDev()) return; // les copies ne valent que pour de vraies parties
  if (!retour && await retrouver()) return annoncerRetour();
  demarrerGardien(VERSION);
}
