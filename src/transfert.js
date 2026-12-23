// « Sauvegarder ou transférer » : garder une copie de sa progression, ou reprendre celle d'un autre téléphone.
// Ces fenêtres s'ouvrent depuis l'accueil seulement : aucun jeu n'est là pour réécrire par-dessus.
import { VERSION } from './version.js';
import { $, pluriel, typo } from './core/outils.js';
import { lire, ecrire } from './core/stockage.js';
import { creerCopie, nomFichier, lireCopie, resumeCopie, restaurer } from './core/sauvegarde.js';
import { ouvrirFenetre, dansApk } from './installation.js';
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

export function ouvrirTransfert() {
  const envoi = peutEnvoyer();
  const f = ouvrirFenetre('Sauvegarder ou transférer', `
    <p>${typo('Une copie garde tout : votre île, vos étoiles, l’Aventure et vos parties. Utile avant de changer de téléphone !')}</p>
    <div class="tr-bloc"><b>Garder une copie</b>
      ${envoi ? '<button class="btn primary tr-envoyer">Envoyer la copie</button><small>Par message ou par mail, à vous-même par exemple.</small>' : ''}
      <button class="btn ${envoi ? '' : 'primary'} tr-garder">Enregistrer sur ce téléphone</button>
      <p class="tr-etat" aria-live="polite"></p></div>
    <div class="tr-bloc"><b>Reprendre une copie</b>
      <small>${typo('Sur le nouveau téléphone : enregistrez le fichier reçu, puis choisissez-le ici.')}</small>
      <label class="btn tr-choisir">Choisir le fichier<input type="file" accept=".txt,.json,text/plain,application/json"></label>
      <p class="tr-erreur" role="alert" hidden></p></div>`);
  const etat = $('.tr-etat', f), erreur = $('.tr-erreur', f);
  etat.textContent = derniereCopie();
  const faite = () => { ecrire('copie', new Date().toISOString()); etat.textContent = 'C’est fait ! Gardez bien ce fichier.'; };
  $('.tr-envoyer', f)?.addEventListener('click', async () => {
    try {
      await navigator.share({ files: [fichier()], title: 'Mom’s games' });
      faite();
    } catch (e) {
      if (e.name !== 'AbortError') etat.textContent = 'L’envoi n’a pas marché. Essayez « Enregistrer sur ce téléphone ».';
    }
  });
  $('.tr-garder', f).addEventListener('click', () => {
    const doc = fichier(), url = URL.createObjectURL(doc);
    const a = Object.assign(document.createElement('a'), { href: url, download: doc.name });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    faite();
    etat.textContent = typo(`Le fichier « ${doc.name} » est dans vos téléchargements.`);
  });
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
    <p>Copie du <b>${date}</b></p>
    <ul class="tr-resume">${lignes.map((l) => `<li>${l}</li>`).join('')}</ul>
    <p>Elle <b>remplacera</b> tout ce qui est sur ce téléphone.</p>
    <button class="btn primary tr-oui">Oui, la reprendre</button>
    <p class="tr-erreur" role="alert" hidden></p>`, 'Non, ne rien changer');
  $('.tr-oui', f).addEventListener('click', () => {
    if (restaurer(copie)) { location.reload(); return; }
    const erreur = $('.tr-erreur', f);
    erreur.textContent = 'Il n’y a plus assez de place sur ce téléphone. Rien n’a été changé.';
    erreur.hidden = false;
  });
}
