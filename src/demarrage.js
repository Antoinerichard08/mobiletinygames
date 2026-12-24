// L'écran de démarrage : le paysage du jour, le nom de l'appli et une vraie barre de chargement.
// Il est déjà dans index.html (il s'affiche tout de suite) ; ce module charge le reste, fait avancer la barre,
// puis laisse la place à l'accueil, au son d'un petit air (core/jingle.js). Ce qui manque (une image, une police) n'empêche jamais d'entrer.
const ecran = document.getElementById('demarrage');
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DUREE = calme ? 400 : 1500; // le temps de voir le décor, même quand tout est déjà sur le téléphone
const PATIENCE = 7000; // au-delà, on entre sans attendre les images

const image = (nom) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = new URL(`../assets/ile/${nom}.png`, import.meta.url); });
const planches = Object.fromEntries(['route', 'sprites', 'batiments'].map((n) => [n, image(n)]));
let appli = false, erreur = null;
const taches = [
  ...Object.values(planches),
  ...['tuiles', 'prairie', 'eau', 'ecume', 'chemin', 'rose'].map(image),
  ...['400 16px "Atkinson Hyperlegible"', '700 16px "Atkinson Hyperlegible"', '400 16px "Young Serif"'].map((f) => document.fonts.load(f)),
  import('./app.js').then(() => { appli = true; }, (e) => { erreur = e; console.error(e); }),
];
let faites = 0;
taches.forEach((t) => Promise.resolve(t).catch(() => {}).then(() => { faites++; }));

// ---------- Le petit air du démarrage ----------

const APPEL = 1100; // il part un peu avant la fin de la barre : la dernière note ouvre l'accueil
const jingle = import('./core/jingle.js').catch(() => null);
let salut = null, arrivee = 0; // salut : une promesse, fausse s'il faut d'abord un toucher ; arrivee : quand tombe la dernière note
const attendre = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)));
/** Le logo saute sur chaque coup ; le troisième, le long, le soulève. */
function rythmer(coups) {
  arrivee = coups.at(-1);
  const logo = ecran.querySelector('.dm-panneau img');
  if (calme) return;
  logo.style.animation = 'none';
  coups.forEach((quand, i) => logo.animate(i === 2 ? [{ transform: 'none' }, { transform: 'translateY(-16px) scale(1.2) rotate(-4deg)', offset: 0.22 }, { transform: 'translateY(-12px) scale(1.16) rotate(3deg)', offset: 0.75 }, { transform: 'none' }]
    : [{ transform: 'none' }, { transform: 'translateY(-7px) scale(1.1)', offset: 0.35 }, { transform: 'none' }], { duration: i === 2 ? 700 : 180, delay: Math.max(0, quand - performance.now()), easing: 'ease-out' }));
}
async function saluer() {
  const j = await jingle;
  if (!j?.voulu()) return true;
  if (!(await j.pret())) return false;
  rythmer(j.jouer());
  return true;
}
/** Un navigateur ne laisse rien sonner avant un premier toucher : on le demande, d'un gros bouton. */
async function demanderUnToucher() {
  const b = document.createElement('button');
  b.className = 'btn primary dm-jouer';
  b.textContent = 'Jouer';
  ecran.querySelector('.dm-texte').textContent = 'Tout est prêt !';
  barre.replaceWith(b);
  // n'importe où sur l'écran, ou une touche du clavier
  await new Promise((ok) => { ecran.addEventListener('click', ok, { once: true }); document.addEventListener('keydown', ok, { once: true }); });
  ecran.classList.add('touche');
  await saluer();
}

let ambiance = null;
/** Le décor : le paysage de la route, là où on en est. */
async function peindreDecor() {
  const [{ peindre, PAS }, { niveauCourant, PAR_THEME, themeDuJour }, { creerAmbiance }, route, sprites, batiments] = await Promise.all([
    import('./progression/paysage.js'), import('./progression/niveaux.js'), import('./progression/ambiance.js'), planches.route, planches.sprites, planches.batiments]);
  if (!route || !sprites || !batiments || !ecran.isConnected) return;
  const L = window.innerWidth, H = window.innerHeight, px = Math.min(L, H) >= 600 ? 4 : 3, l = Math.ceil(L / px / 2) * 2, h = Math.ceil(H / px) + 34;
  const jour = niveauCourant(), theme = Math.floor((jour - 1) / PAR_THEME), toile = ecran.querySelector('.dm-decor');
  peindre(toile, theme * PAR_THEME * PAS + 70, h, l, { route, sprites, batiments }, { courant: jour, total: (theme + 1) * PAR_THEME }); // rien du paysage suivant : c'est une surprise
  toile.style.cssText = `width:${l * px}px;height:${h * px}px`;
  if (!calme) toile.animate([{ transform: `translateY(${-34 * px}px)` }, { transform: 'none' }], { duration: 3200, easing: 'ease-out' });
  ecran.classList.add('peint');
  if (calme) return;
  const vol = ecran.querySelector('.dm-vol');
  ambiance = creerAmbiance(vol);
  ambiance.theme(themeDuJour(jour).id);
  ambiance.taille(Math.ceil(L / px), Math.ceil(H / px));
  vol.style.cssText = `width:${Math.ceil(L / px) * px}px;height:${Math.ceil(H / px) * px}px`;
}
peindreDecor().catch(() => {}); // sans décor, il reste le ciel

const barre = ecran.querySelector('.dm-barre'), debut = performance.now();
let vu = 0;
function avancer(t) {
  const temps = t - debut, but = Math.min(faites / taches.length, temps / DUREE);
  vu = Math.max(vu, Math.min(1, vu + (but - vu) * 0.25));
  if (but >= 1 && vu > 0.985) vu = 1;
  barre.style.setProperty('--vu', vu);
  barre.setAttribute('aria-valuenow', Math.round(vu * 100));
  if (erreur) return echouer();
  if (appli && faites === taches.length && temps > DUREE - APPEL) salut ||= saluer();
  if (vu >= 1 || (appli && temps > PATIENCE)) return entrer();
  requestAnimationFrame(avancer);
}
requestAnimationFrame(avancer);

async function entrer() {
  barre.style.setProperty('--vu', 1);
  if (!(await (salut ||= saluer()))) await demanderUnToucher();
  await attendre(arrivee - performance.now());
  if (!calme) {
    if (!arrivee) await attendre(160);
    // l'écran se referme en rond sur le nom de l'appli, et l'accueil apparaît autour
    ecran.style.pointerEvents = 'none';
    await ecran.animate([{ clipPath: 'circle(120% at 50% 42%)' }, { clipPath: 'circle(24% at 50% 42%)', offset: 0.6, easing: 'cubic-bezier(.6, 0, .9, .4)' }, { clipPath: 'circle(0% at 50% 42%)' }], { duration: 620, easing: 'cubic-bezier(.3, .7, .3, 1)', fill: 'forwards' }).finished.catch(() => {});
  }
  ambiance?.arreter();
  ecran.remove();
}

function echouer() {
  ecran.querySelector('.dm-texte').textContent = 'Le chargement n’a pas abouti.';
  const b = document.createElement('button');
  b.className = 'btn primary';
  b.textContent = 'Réessayer';
  b.addEventListener('click', () => location.reload());
  barre.replaceWith(b);
}
