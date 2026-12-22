// Sons et vibrations des jeux de table (Sudoku, Solitaire, Dames).
// Tout est synthétisé (Web Audio) : aucun fichier audio. Les deux réglages sont mémorisés et communs aux trois jeux.
import { lire, ecrire } from './stockage.js';

let reglages = null;
let ctx = null;
let maitre = null;
let souffle = null; // une seconde de bruit blanc, partagée par tous les sons « de matière » (carte, bois)
const derniers = new Map(); // pour ne pas empiler vingt fois le même son

export function lireAmbiance() {
  reglages ||= { sons: true, vibrations: true, ...lire('ambiance', {}) };
  return reglages;
}

export function reglerAmbiance(changements) {
  reglages = { ...lireAmbiance(), ...changements };
  ecrire('ambiance', reglages);
}

function audio() {
  if (!lireAmbiance().sons) return null;
  if (!ctx) {
    const Contexte = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!Contexte) return null;
    try {
      ctx = new Contexte();
      maitre = ctx.createGain();
      maitre.gain.value = 0.32;
      maitre.connect(ctx.destination);
      souffle = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = souffle.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch {
      ctx = null;
      return null;
    }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function enveloppe(a, t, attaque, duree, volume) {
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + attaque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  g.connect(maitre);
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
  victoire: () => [5, 7, 8, 10, 8, 10, 13].forEach((g, i) => lame(GAMME[g], i * 0.12, 0.3)),
  defaite: () => [392, 349.23, 293.66].forEach((f, i) => lame(f, i * 0.2, 0.22)),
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
