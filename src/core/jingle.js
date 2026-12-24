// Le petit air du démarrage : « tun, tunt, tunnn… tun ! » Cuivres, timbales et marimba, synthétisés comme les bruitages (aucun fichier).
// Il est en do, comme la musique de l'accueil, qui se lève derrière lui. demarrage.js fait sauter le logo sur chaque coup.
import { moteur, lireAmbiance, attenuer } from './ambiance.js';

/** Chaque coup : quand (s), combien de temps il tient (s), la mélodie, l'accord des cuivres, la timbale (notes MIDI), et sa force. */
export const PARTITION = [
  { t: 0, tenue: 0.17, chant: 72, accord: [48, 60, 64, 67], timbale: 48, force: 0.72 },
  { t: 0.2, tenue: 0.17, chant: 76, accord: [48, 60, 67, 72], timbale: 43, force: 0.8 },
  { t: 0.42, tenue: 0.66, chant: 81, accord: [53, 60, 65, 69], timbale: 53, force: 1 },
  { t: 1.16, tenue: 0.6, chant: 79, accord: [48, 60, 64, 67, 72], timbale: 48, force: 1 },
];
export const DUREE = 2.6; // avec la résonance

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

/** Joue l'air dans `sortie`, à partir de l'instant `t0` du contexte `ctx` (qui peut être hors ligne, pour l'écouter en fichier). */
export function interpreter(ctx, sortie, t0, partition = PARTITION) {
  const reglage = (valeur, vers) => { const g = ctx.createGain(); g.gain.value = valeur; g.connect(vers); return g; };
  const table = ctx.createDynamicsCompressor(); // tient l'ensemble, sans jamais saturer
  table.threshold.value = -16; table.ratio.value = 4; table.attack.value = 0.004; table.release.value = 0.16;
  table.connect(reglage(0.42, sortie));
  // une salle : du bruit qui s'éteint
  const bruit = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * 1.3), ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = bruit.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2; }
  const salle = ctx.createConvolver();
  salle.buffer = bruit;
  salle.connect(reglage(0.2, table));
  const melange = reglage(1, table);
  melange.connect(salle);

  /** Une enveloppe : attaque, tenue (elle faiblit un peu), puis extinction. */
  const enveloppe = (t, attaque, tenue, fin, volume, vers) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume, t + attaque);
    if (tenue > attaque) g.gain.exponentialRampToValueAtTime(volume * 0.6, t + tenue);
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attaque, tenue) + fin);
    g.connect(vers);
    return g;
  };
  const onde = (forme, f, t, duree, vers, ecart = 0) => { const o = ctx.createOscillator(); o.type = forme; o.frequency.setValueAtTime(f, t); o.detune.value = ecart; o.connect(vers); o.start(t); o.stop(t + duree); return o; };

  /** Les cuivres : deux dents de scie à peine désaccordées, derrière un filtre qui s'ouvre comme un pavillon. */
  const cuivre = (midi, t, tenue, volume, chute = 0.22) => {
    const f = hz(midi), filtre = ctx.createBiquadFilter(), fin = tenue + chute + 0.04;
    filtre.type = 'lowpass';
    filtre.Q.value = 0.8;
    filtre.frequency.setValueAtTime(f * 1.4, t);
    filtre.frequency.exponentialRampToValueAtTime(Math.min(5200, f * 6.5), t + 0.055);
    filtre.frequency.exponentialRampToValueAtTime(f * 2.4, t + fin);
    filtre.connect(enveloppe(t, 0.022, tenue, chute, volume, melange));
    onde('sawtooth', f, t, fin, filtre, -6);
    onde('sawtooth', f, t, fin, filtre, 6);
  };
  /** La timbale : une peau qui descend à peine, et le feutre de la mailloche. Assez haute pour un haut-parleur de téléphone. */
  const timbale = (midi, t, volume) => {
    for (const [rang, part, duree] of [[1, 1, 0.9], [1.5, 0.6, 0.6], [2, 0.45, 0.45]]) {
      const o = onde('sine', hz(midi) * rang * 1.35, t, duree + 0.05, enveloppe(t, 0.004, 0, duree, volume * part, melange));
      o.frequency.exponentialRampToValueAtTime(hz(midi) * rang, t + 0.045);
    }
    frottement(750, 'bandpass', t, 0.06, volume * 0.9);
  };
  const frottement = (f, type, t, duree, volume, attaque = 0.003) => {
    const s = ctx.createBufferSource(), filtre = ctx.createBiquadFilter();
    s.buffer = bruit;
    s.loop = true;
    filtre.type = type;
    filtre.frequency.value = f;
    s.connect(filtre).connect(enveloppe(t, attaque, attaque, duree, volume, melange));
    s.start(t);
    s.stop(t + attaque + duree + 0.02);
  };
  /** Le marimba du jeu, qui double la mélodie. */
  const marimba = (midi, t, volume) => {
    onde('sine', hz(midi), t, 0.75, enveloppe(t, 0.004, 0.01, 0.65, volume, melange));
    onde('sine', hz(midi) * 4, t, 0.16, enveloppe(t, 0.003, 0.005, 0.12, volume * 0.3, melange));
  };

  partition.forEach(({ t, tenue, chant, accord, timbale: peau, force }, i) => {
    const quand = t0 + t, dernier = i === partition.length - 1;
    for (const n of accord) cuivre(n, quand, tenue, (n < 55 ? 0.15 : 0.1) * force, dernier ? 0.9 : 0.22);
    cuivre(chant, quand, tenue, 0.15 * force, dernier ? 0.9 : 0.22);
    timbale(peau, quand, 0.5 * force);
    marimba(chant, quand, 0.34 * force);
    if (dernier) { // l'arrivée : un souffle de cymbale, et trois notes qui s'envolent
      frottement(5200, 'highpass', quand - 0.42, 0.1, 0.05, 0.42);
      frottement(4600, 'highpass', quand, 1.1, 0.1);
      [84, 88, 91].forEach((n, k) => marimba(n, quand + 0.13 + k * 0.085, 0.15));
    }
  });
}

/** Les bruitages sont-ils allumés ? Sinon, le jeu s'ouvre sans un mot. */
export const voulu = () => lireAmbiance().sons;
/** Peut-on jouer tout de suite ? Oui dans l'appli installée ; dans un navigateur, il faut d'abord un toucher. */
export async function pret() {
  const m = moteur();
  for (let k = 0; m && k < 12 && m.ctx.state !== 'running'; k++) await new Promise((r) => setTimeout(r, 30));
  return m?.ctx.state === 'running';
}
/** Joue l'air ; la musique attend son tour. Renvoie l'instant de chaque coup (performance.now()). */
export function jouer() {
  const { ctx } = moteur(), avance = 0.06;
  attenuer(PARTITION.at(-1).t + 0.75, 0, 0.001);
  interpreter(ctx, ctx.destination, ctx.currentTime + avance);
  const zero = performance.now() + (avance + (ctx.outputLatency || 0)) * 1000;
  return PARTITION.map((n) => zero + n.t * 1000);
}
