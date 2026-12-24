// Installer l'appli sur le téléphone, la mettre à jour, et la partager avec un QR code.
// Le QR code (assets/qr/installer.svg, voir scripts/generer-qr.mjs) ouvre l'appli avec « ?installer=1 » :
//   - pas encore installée : une fenêtre qui ne parle que de l'installation ;
//   - déjà installée : la mise à jour est cherchée tout de suite.
import { VERSION } from './version.js';
import { $ } from './core/outils.js';
import { retourFerme } from './core/retour.js';
import { animer } from './core/mouvement.js';

// Dans l'APK (Capacitor), les fichiers sont déjà dans l'appli : pas de service worker ni d'installation.
export const dansApk = Boolean(window.Capacitor);
// En local (npm start), pas de cache pour voir ses modifications tout de suite ; ajouter ?sw=1 pour tester le hors-ligne.
const enLocal = /^(localhost|127\.0\.0\.1|\[::1\]|192\.168\.)/.test(location.hostname) && !location.search.includes('sw=1');
const avecCache = !dansApk && !enLocal && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol);
export const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// Déjà ouvert comme une appli (icône de l'écran d'accueil, ou APK) : rien à installer.
const dejaEnAppli = () => dansApk || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

let invitation = null; // événement beforeinstallprompt mis de côté
let installee = false;
let fenetre = null;

// ---------- Installation ----------

/** Le gros bouton « Installer » quand Chrome le permet ; sinon une aide qui explique où toucher. */
export function majZoneInstallation() {
  const bouton = document.getElementById('install');
  if (bouton) {
    const msg = document.getElementById('install-msg');
    bouton.hidden = !invitation || dejaEnAppli();
    document.getElementById('install-aide').hidden = Boolean(invitation) || dejaEnAppli() || installee;
    msg.hidden = !installee;
    if (installee) msg.textContent = 'C’est installé ! L’icône « Mom’s games » est sur l’écran du téléphone.';
  }
  if (fenetre?.isConnected && $('.inst-etapes', fenetre)) { // la fenêtre ouverte est bien celle de l'installation
    $('.inst-bouton', fenetre).hidden = !invitation;
    $('.inst-etapes', fenetre).hidden = Boolean(invitation) || installee;
    $('.inst-fini', fenetre).hidden = !installee;
  }
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  invitation = e;
  majZoneInstallation();
});

window.addEventListener('appinstalled', () => {
  invitation = null;
  installee = true;
  garderMesDonnees();
  majZoneInstallation();
});

export async function installer() {
  if (!invitation) {
    ouvrirInstallation();
    return;
  }
  const evt = invitation;
  invitation = null;
  majZoneInstallation();
  // Si la personne refuse, Chrome renverra beforeinstallprompt plus tard et le bouton reviendra.
  try {
    await evt.prompt();
  } catch {
    /* rien */
  }
}

const ETAPES = iphone
  ? ['Dans <b>Safari</b>, touchez <b>Partager</b> (le carré avec une flèche vers le haut).', 'Touchez <b>« Sur l’écran d’accueil »</b>, puis <b>« Ajouter »</b>.', 'L’icône <b>Mom’s games</b> apparaît sur l’écran du téléphone.']
  : ['Touchez les <b>trois petits points ⋮</b>, en haut à droite de Chrome.', 'Touchez <b>« Installer l’application »</b> (ou « Ajouter à l’écran d’accueil », puis « Installer »).', 'L’icône <b>Mom’s games</b> apparaît sur l’écran du téléphone.'];
const NOTE = iphone
  ? 'Déjà installée ? Ouvrez-la avec son icône : elle se met à jour toute seule.'
  : 'Le menu propose « Ouvrir dans Chrome » ? Touchez-le d’abord. S’il propose « Ouvrir dans l’application », elle est déjà installée.';

// ---------- Mises à jour ----------

/** Installe le service worker ; `surNouvelle` est appelée quand une nouvelle version vient de prendre la place. */
export function demarrerCache(surNouvelle) {
  if (!avecCache) return;
  const avaitDejaUnSw = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (avaitDejaUnSw) surNouvelle(); // toute première visite : rien à recharger
  });
}

/** Au réveil de l'appli : une nouvelle version est cherchée sans bruit, au plus une fois par heure. */
let derniereRecherche = Date.now();
export function verifierMiseAJour() {
  if (!avecCache || Date.now() - derniereRecherche < 3600000) return;
  derniereRecherche = Date.now();
  navigator.serviceWorker.getRegistration().then((r) => r?.update()).catch(() => {});
}

const prete = (sw) => new Promise((ok, non) => {
  const suivre = () => {
    if (sw.state === 'activated') ok();
    else if (sw.state === 'redundant') non(new Error('interrompu'));
  };
  sw.addEventListener('statechange', suivre);
  suivre();
});

/**
 * Cherche une nouvelle version, et l'installe s'il y en a une (l'appli redémarre alors sur l'accueil).
 * @param {(texte: string) => void} dire
 */
async function chercherMiseAJour(dire) {
  if (!avecCache) return dire('Ici, les mises à jour ne se cherchent pas : ouvrez le jeu depuis le QR code.');
  dire('Je cherche une nouvelle version…');
  let nouvelle = false;
  try {
    const reg = await navigator.serviceWorker.ready;
    await reg.update();
    const sw = reg.installing || reg.waiting;
    if (!sw) return dire('Vous avez la dernière version.');
    nouvelle = true;
    dire('Nouvelle version trouvée ! Elle s’installe, un instant…');
    sessionStorage.setItem('salon.maj', VERSION); // pour l'annoncer après le redémarrage
    await prete(sw);
    location.reload();
  } catch {
    sessionStorage.removeItem('salon.maj');
    dire(nouvelle ? 'L’installation a été interrompue. Réessayez dans un moment.' : 'Pas de réponse. Vérifiez la connexion à internet, puis réessayez.');
  }
}

// ---------- Fenêtres ----------

/** Une fenêtre avec un titre, du HTML et un bouton pour fermer. */
export function ouvrirFenetre(titre, corps, fermeture = 'Fermer') {
  fenetre?.remove();
  const avant = document.activeElement;
  const f = document.createElement('div');
  f.className = 'sheet temp'; // « temp » : retirée par la navigation si l'on change d'écran
  f.innerHTML = `<div class="sheet-box inst" role="dialog" aria-modal="true" aria-label="${titre}">
      <h3>${titre}</h3>${corps}<button class="btn inst-fermer">${fermeture}</button></div>`;
  const fermer = () => { f.remove(); if (avant?.isConnected) avant.focus(); };
  f.addEventListener('click', (e) => { if (e.target === f || e.target.closest('.inst-fermer')) fermer(); });
  f.addEventListener('keydown', (e) => { if (e.key === 'Escape') fermer(); });
  document.body.append(f);
  retourFerme(f, fermer);
  fenetre = f;
  animer(f, [{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
  animer(f.firstElementChild, [{ transform: 'translateY(60px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320 });
  $('.inst-fermer', f).focus({ preventScroll: true });
  return f;
}

const BLOC_VERSION = `<div class="inst-version"><b>Version ${VERSION}</b><p class="inst-etat" aria-live="polite">Les mises à jour arrivent toutes seules, avec internet.</p>
  ${dansApk ? '' : '<button class="btn primary inst-maj">Chercher une mise à jour</button>'}</div>`;

function brancherVersion(f) {
  const bouton = $('.inst-maj', f);
  const chercher = async () => {
    bouton.disabled = true;
    await chercherMiseAJour((t) => { $('.inst-etat', f).textContent = t; });
    bouton.disabled = false;
  };
  bouton?.addEventListener('click', chercher);
  return chercher;
}

/** Comment installer l'appli (depuis l'accueil, ou en arrivant par le QR code). */
export function ouvrirInstallation() {
  const f = ouvrirFenetre('Installer Mom’s games', `
    <p>Gratuit, sans publicité, et ça marche même sans internet.</p>
    <button class="btn primary install inst-bouton" hidden>Installer sur le téléphone</button>
    <div class="inst-etapes"><ol>${ETAPES.map((e) => `<li><span>${e}</span></li>`).join('')}</ol><p class="inst-note">${NOTE}</p></div>
    <p class="inst-fini" hidden><b>C’est installé !</b> L’icône « Mom’s games » est sur l’écran du téléphone.</p>`);
  $('.inst-bouton', f).addEventListener('click', installer);
  majZoneInstallation();
}

/** Le QR code à montrer à un autre téléphone, et la recherche de mise à jour. */
export function ouvrirPartage() {
  const f = ouvrirFenetre('Partager ou mettre à jour', `
    <div class="inst-qr"><img src="assets/qr/installer.svg" alt="QR code qui ouvre Mom’s games"><img class="inst-logo" src="assets/icons/logo-256.png" alt=""></div>
    <p>Visez ce code avec l’<b>appareil photo</b> d’un autre téléphone : le jeu s’ouvre, prêt à être installé.</p>
    ${navigator.share && !dansApk ? '<button class="btn inst-envoyer">Envoyer le lien</button>' : ''}
    ${BLOC_VERSION}`);
  brancherVersion(f);
  $('.inst-envoyer', f)?.addEventListener('click', () => {
    navigator.share({ title: 'Mom’s games', text: 'Des jeux sans publicité, à installer sur le téléphone :', url: `${location.origin}${location.pathname}?installer=1` }).catch(() => {});
  });
}

/** Une appli installée demande au téléphone de ne jamais effacer ses parties, même s'il manque de place (sans question à l'écran). */
function garderMesDonnees() {
  if (dejaEnAppli() || installee) navigator.storage?.persist?.().catch(() => {});
}

/** Au démarrage : arrivée par le QR code, ou redémarrage après une mise à jour. */
export function accueillir() {
  garderMesDonnees();
  let avant = null;
  try {
    avant = sessionStorage.getItem('salon.maj');
    sessionStorage.removeItem('salon.maj');
  } catch { /* stockage refusé par le navigateur : on n'annonce rien */ }
  const p = new URLSearchParams(location.search);
  const parCode = p.has('installer');
  if (parCode) {
    // l'adresse redevient normale : recharger la page ne rouvrira pas la fenêtre
    p.delete('installer');
    const reste = p.toString();
    history.replaceState(null, '', location.pathname + (reste ? `?${reste}` : '') + location.hash);
    try { sessionStorage.setItem('salon.maj', VERSION); } catch { /* rien */ } // si une mise à jour arrive dans la foulée, on l'annoncera
  }
  if (avant && avant !== VERSION) {
    ouvrirFenetre('C’est à jour !', `<p>Mom’s games est passé à la <b>version ${VERSION}</b>. Vos parties et votre île sont toujours là.</p>`);
  } else if (parCode && dejaEnAppli()) {
    const f = ouvrirFenetre('Mise à jour', BLOC_VERSION);
    brancherVersion(f)();
  } else if (parCode) {
    ouvrirInstallation();
  }
}
