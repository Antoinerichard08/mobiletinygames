// Le moteur du son, et les bruitages. Les bruitages sont synthétisés (Web Audio) : aucun fichier.
// La musique (musique.js) et les ambiances de nature (fonds.js) passent par le même moteur, chacune par son « canal » :
//   effets ─────────────────┐
//   musique ┐               ├─ haut-parleur
//   fond ───┴─ retrait ─────┘   (« retrait » s'efface un instant pendant une fanfare)
// Les réglages (sons, musique, vibrations) sont mémorisés et communs à toute l'appli.
import { lire, ecrire } from './stockage.js';
import { annoncer } from './evenements.js';

let reglages = null;
let ctx = null;
let canaux = null; // { effets, musique, fond, retrait }
let souffle = null; // une seconde de bruit blanc, partagée par tous les sons « de matière » (carte, bois)
const derniers = new Map(); // pour ne pas empiler vingt fois le même son

export function lireAmbiance() {
  reglages ||= { sons: true, musique: true, vibrations: true, ...lire('ambiance', {}) };
  return reglages;
}

export function reglerAmbiance(changements) {
  reglages = { ...lireAmbiance(), ...changements };
  ecrire('ambiance', reglages);
  annoncer('ambiance', reglages);
}

/** Le téléphone n'autorise le son qu'après un premier toucher (sauf, souvent, pour une appli installée). */
const dejaTouche = () => typeof navigator === 'undefined' || !navigator.userActivation || navigator.userActivation.hasBeenActive;
const installee = () => typeof matchMedia === 'function' && matchMedia('(display-mode: standalone)').matches;

/** Le moteur : { ctx, canaux }, ou null s'il n'y a pas de son ici, ou pas encore. Quand il démarre, il annonce « son-pret ». */
export function moteur() {
  if (!ctx) {
    const Contexte = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!Contexte || !(dejaTouche() || installee())) return null;
    try {
      ctx = new Contexte();
      const canal = (volume, vers) => { const g = ctx.createGain(); g.gain.value = volume; g.connect(vers); return g; };
      const retrait = canal(1, ctx.destination);
      canaux = { effets: canal(0.32, ctx.destination), musique: canal(0.45, retrait), fond: canal(1, retrait), retrait };
      souffle = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = souffle.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      ctx.addEventListener?.('statechange', () => { if (ctx.state === 'running') annoncer('son-pret'); });
      // l'appli passe derrière une autre, ou l'écran s'éteint : plus un bruit
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) setTimeout(() => { if (document.hidden) ctx.suspend().catch(() => {}); }, 260);
        else if (ctx.state !== 'running') ctx.resume().catch(() => {});
      });
    } catch {
      ctx = null;
      return null;
    }
  }
  if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {});
  return { ctx, canaux };
}

/** Le premier toucher réveille le son, et les suivants aussi si le téléphone l'a coupé (un appel, par exemple). */
export function eveillerAuToucher() {
  const veille = () => { if (ctx?.state !== 'running' && (lireAmbiance().sons || lireAmbiance().musique)) moteur(); };
  for (const geste of ['pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(geste, veille, { capture: true, passive: true });
  if (installee()) veille();
}

function audio() {
  if (!lireAmbiance().sons || !moteur()) return null;
  // pas encore permis : on se tait, sinon tout sortirait d'un coup au premier toucher
  return ctx.state === 'running' || dejaTouche() ? ctx : null;
}

/** La musique et la nature s'effacent un instant (jusqu'à `reste`), le temps d'une fanfare. */
export function attenuer(secondes, reste = 0.3, douceur = 0.07) {
  if (ctx?.state !== 'running') return;
  const g = canaux.retrait.gain, t = ctx.currentTime;
  g.cancelScheduledValues(t);
  g.setTargetAtTime(reste, t, douceur);
  g.setTargetAtTime(1, t + secondes, 0.6);
}

function enveloppe(a, t, attaque, duree, volume) {
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + attaque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  g.connect(canaux.effets);
  return g;
}

/** Une note : `glisse` multiplie la hauteur entre le début et la fin. */
function note(frequence, { debut = 0, duree = 0.2, forme = 'sine', volume = 0.3, glisse = 0 } = {}) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + debut, o = a.createOscillator();
  o.type = forme;
  o.frequency.setValueAtTime(frequence, t);
  if (glisse) o.frequency.exponentialRampToValueAtTime(Math.max(30, frequence * glisse), t + duree);
  o.connect(enveloppe(a, t, 0.006, duree, volume));
  o.start(t);
  o.stop(t + duree + 0.03);
}

/** Un frottement ou un choc : du bruit filtré autour d'une fréquence. */
function matiere(frequence, { debut = 0, duree = 0.06, volume = 0.3, q = 1, type = 'bandpass', vers = 0 } = {}) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + debut, s = a.createBufferSource(), f = a.createBiquadFilter();
  s.buffer = souffle;
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(frequence, t);
  if (vers) f.frequency.exponentialRampToValueAtTime(vers, t + duree);
  s.connect(f).connect(enveloppe(a, t, 0.004, duree, volume));
  s.start(t, Math.random() * 0.7);
  s.stop(t + duree + 0.03);
}

/** Vrai si le son `nom` n'a pas été joué depuis `ms` millisecondes. */
function espace(nom, ms) {
  const t = performance.now();
  if (t - (derniers.get(nom) || -1e9) < ms) return false;
  derniers.set(nom, t);
  return true;
}

// lame de marimba : une fondamentale et une harmonique courte
const lame = (f, debut = 0, volume = 0.34) => {
  note(f, { debut, duree: 0.34, volume });
  note(f * 4, { debut, duree: 0.07, volume: volume * 0.22 });
};
// pentatonique de do : quel que soit l'enchaînement, cela sonne juste
const GAMME = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98];

export const son = {
  touche: () => matiere(2400, { duree: 0.025, volume: 0.12 }),
  refus: () => note(196, { duree: 0.16, volume: 0.22, glisse: 0.8 }),
  // Sudoku : une lame par chiffre
  chiffre: (d) => lame(GAMME[d - 1]),
  gomme: () => matiere(1500, { duree: 0.14, volume: 0.14, vers: 700 }),
  crayon: () => matiere(4200, { duree: 0.07, volume: 0.1, q: 2 }),
  rangee: () => [4, 5, 7, 8, 10].forEach((g, i) => lame(GAMME[g], i * 0.06, 0.24)),
  indice: () => [7, 10].forEach((g, i) => lame(GAMME[g], i * 0.12, 0.2)),
  // Solitaire : le papier glisse, puis se pose
  carte: () => { if (espace('carte', 22)) matiere(2600, { duree: 0.07, volume: 0.2, vers: 1100, q: 0.8 }); },
  pose: () => { matiere(700, { duree: 0.05, volume: 0.34, q: 0.7 }); note(150, { duree: 0.05, volume: 0.16 }); },
  montee: (rang) => lame(GAMME[Math.min(GAMME.length - 1, rang)], 0, 0.24),
  // Dames : bois contre bois
  bois(force = 1) {
    matiere(1900, { duree: 0.03, volume: 0.32 * force, q: 1.4 });
    note(410, { duree: 0.06, volume: 0.3 * force, glisse: 0.75, forme: 'triangle' });
  },
  prise() {
    son.bois(1.1);
    note(620, { debut: 0.05, duree: 0.05, volume: 0.18, glisse: 1.3, forme: 'triangle' });
  },
  couronne: () => [5, 7, 8, 10, 13].forEach((g, i) => lame(GAMME[g], i * 0.07, 0.24)),
  victoire: () => { attenuer(1.7); [5, 7, 8, 10, 8, 10, 13].forEach((g, i) => lame(GAMME[g], i * 0.12, 0.3)); },
  defaite: () => { attenuer(1.2); [392, 349.23, 293.66].forEach((f, i) => lame(f, i * 0.2, 0.22)); },

  // Partout : un bouton de bois, une fenêtre de fête, le rideau entre deux écrans
  bouton: () => { if (espace('bouton', 40)) { note(560, { duree: 0.05, volume: 0.13, glisse: 0.72, forme: 'triangle' }); matiere(2600, { duree: 0.02, volume: 0.07 }); } },
  nouveau: () => { if (!espace('nouveau', 900)) return; attenuer(1.5); [5, 8, 10, 12, 13].forEach((g, i) => lame(GAMME[g], i * 0.09, 0.26)); etincelles(5, 0.5); },
  /** Le passage vers un écran, dans sa matière ; plus discret quand on revient (bref). */
  passage(id, bref = false) {
    if (!espace('passage', 250)) return;
    const v = bref ? 0.55 : 1;
    matiere(420, { duree: 0.42, volume: 0.13 * v, vers: 1900, q: 0.6 });
    if (!bref) matiere(1700, { debut: 0.6, duree: 0.4, volume: 0.09, vers: 380, q: 0.6 });
    PASSAGES[id]?.(v);
  },

  // La route : on marche, les étoiles s'allument, les nuages s'écartent
  pas: (n) => { matiere(n % 2 ? 520 : 640, { duree: 0.06, volume: 0.4, q: 0.8 }); },
  etoile: (n) => { lame(GAMME[8 + n * 2], 0, 0.26); etincelles(3, 0.05); },
  ferme: () => { note(240, { duree: 0.09, volume: 0.2, forme: 'triangle', glisse: 0.85 }); note(205, { debut: 0.1, duree: 0.12, volume: 0.2, forme: 'triangle', glisse: 0.85 }); },
  nuages: () => { matiere(300, { duree: 1.5, volume: 0.4, vers: 1500, q: 0.5 }); matiere(900, { debut: 0.4, duree: 1.4, volume: 0.17, vers: 3200, q: 0.5 }); },

  // L'île
  rose: () => { if (espace('rose', 600)) [0, 1, 2, 3].forEach((i) => note(360 + Math.random() * 130, { debut: i * 0.085, duree: 0.08, volume: 0.13, forme: 'triangle', glisse: i === 3 ? 1.35 : 0.9 + Math.random() * 0.25 })); },
  poser: () => { note(125, { duree: 0.16, volume: 0.42, glisse: 0.6 }); matiere(480, { duree: 0.12, volume: 0.26, q: 0.6 }); },
  marteau: () => [0, 0.2, 0.4].forEach((d, i) => { matiere(2100, { debut: d, duree: 0.03, volume: 0.24, q: 1.6 }); note(330 + i * 30, { debut: d, duree: 0.07, volume: 0.24, forme: 'triangle', glisse: 0.8 }); }),
  fini: () => { if (espace('fini', 500)) { son.marteau(); [5, 8, 10].forEach((g, i) => lame(GAMME[g], 0.55 + i * 0.09, 0.24)); etincelles(4, 0.75); } },
  feuilles: () => { if (espace('feuilles', 90)) for (let i = 0; i < 4; i++) matiere(3000 + Math.random() * 1800, { debut: i * 0.055, duree: 0.07, volume: 0.24, q: 0.7 }); },
  cailloux: () => { if (espace('cailloux', 90)) for (let i = 0; i < 4; i++) matiere(1200 + Math.random() * 900, { debut: i * 0.05 + Math.random() * 0.02, duree: 0.035, volume: 0.6, q: 3 }); },
  eau: () => { if (espace('eau', 90)) { matiere(900, { duree: 0.28, volume: 0.2, vers: 420, q: 0.7 }); for (let i = 0; i < 4; i++) note(420 + Math.random() * 380, { debut: 0.05 + i * 0.06, duree: 0.08, volume: 0.13, glisse: 1.8 }); } },
  /** Une récolte qui arrive dans son compteur : chaque ressource a son bruit. */
  recolte(res, rang = 0) {
    const d = rang * 0.08;
    if (res === 'bois') { note(430 + rang * 25, { debut: d, duree: 0.07, volume: 0.24, forme: 'triangle', glisse: 0.75 }); matiere(1700, { debut: d, duree: 0.03, volume: 0.18, q: 1.4 }); }
    else if (res === 'pierre') matiere(1500 + rang * 120, { debut: d, duree: 0.04, volume: 0.32, q: 4 });
    else if (res === 'ble') matiere(3400 + rang * 200, { debut: d, duree: 0.09, volume: 0.18, q: 0.8 });
    else lame(GAMME[Math.min(GAMME.length - 1, 7 + rang)], d, 0.17);
  },
  decollage: () => { attenuer(5); matiere(90, { duree: 5.5, volume: 0.9, vers: 900, q: 0.3, type: 'lowpass' }); note(60, { duree: 5, volume: 0.25, glisse: 4, forme: 'triangle' }); },
  cueillir: () => { note(480, { duree: 0.09, volume: 0.26, glisse: 1.7 }); matiere(3200, { debut: 0.03, duree: 0.07, volume: 0.12 }); },
  papillon: () => { for (let i = 0; i < 6; i++) matiere(2600 + (i % 2) * 700, { debut: i * 0.045, duree: 0.03, volume: 0.07 }); [10, 12, 13].forEach((g, i) => lame(GAMME[g], 0.2 + i * 0.08, 0.16)); },
};

/** De petites notes très aiguës, comme de la poussière d'étoile. */
function etincelles(n, debut = 0) {
  for (let i = 0; i < n; i++) note(GAMME[8 + Math.floor(Math.random() * 6)] * 2, { debut: debut + i * 0.06 + Math.random() * 0.03, duree: 0.22, volume: 0.055 });
}

/** Ce qu'on entend quand le rideau d'un écran se ferme (v : le volume). */
const PASSAGES = {
  sudoku: (v) => [0, 2, 4, 7].forEach((g, i) => lame(GAMME[g], 0.08 + i * 0.05, 0.12 * v)),
  solitaire: (v) => { for (let i = 0; i < 9; i++) matiere(2600 - i * 90, { debut: i * 0.032, duree: 0.045, volume: 0.13 * v, q: 0.8 }); },
  dames: (v) => [0, 0.07, 0.14, 0.21].forEach((d, i) => note(410 + (i % 2) * 70, { debut: d, duree: 0.05, volume: 0.15 * v, forme: 'triangle', glisse: 0.75 })),
  backgammon: (v) => { for (let i = 0; i < 6; i++) matiere(1900 + Math.random() * 900, { debut: i * 0.045 + Math.random() * 0.02, duree: 0.03, volume: 0.2 * v, q: 3 }); },
  bulles: (v) => { for (let i = 0; i < 7; i++) note(380 + Math.random() * 520, { debut: i * 0.045, duree: 0.08, volume: 0.14 * v, glisse: 1.9 }); },
  memory: (v) => { for (let i = 0; i < 6; i++) matiere(2200, { debut: i * 0.05, duree: 0.05, volume: 0.12 * v, vers: 1100, q: 0.8 }); },
  mahjong: (v) => { for (let i = 0; i < 6; i++) { const d = i * 0.05; matiere(2700, { debut: d, duree: 0.022, volume: 0.2 * v, q: 2 }); note(720 + (i % 3) * 90, { debut: d, duree: 0.035, volume: 0.09 * v, forme: 'triangle', glisse: 0.8 }); } },
  puzzle: (v) => [0.05, 0.13, 0.22, 0.29].forEach((d) => matiere(850, { debut: d, duree: 0.045, volume: 0.24 * v, q: 0.8 })),
  ile: (v) => matiere(700, { duree: 0.95, volume: 0.22 * v, vers: 260, q: 0.4, type: 'lowpass' }),
  niveaux: (v) => matiere(520, { duree: 0.9, volume: 0.14 * v, vers: 1300, q: 1.4 }),
};

const VIBRATIONS = { leger: 8, pose: 14, refus: [18, 40, 18], fete: [20, 60, 20, 60, 45] };

/** Petite vibration (Android) : 'leger', 'pose', 'refus' ou 'fete'. */
export function vibrer(genre = 'leger') {
  if (!lireAmbiance().vibrations || typeof navigator === 'undefined' || !navigator.vibrate) return;
  try {
    navigator.vibrate(VIBRATIONS[genre]);
  } catch {
    /* pas de vibreur */
  }
}
