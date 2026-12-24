// Les bruits de la nature, en fond, sur la route de l'Aventure et sur l'île : la mer, le vent, les oiseaux, la pluie…
// Tout est synthétisé. Un fond est une liste de « couches » ; quand on change de paysage, celles qui restent continuent,
// les autres s'effacent ou arrivent en douceur. Une couche a un souffle continu (du bruit filtré qui respire), ou des
// petits événements au hasard (un chant d'oiseau, une bulle), ou les deux.
import { moteur, lireAmbiance } from './ambiance.js';
import { ecouter } from './evenements.js';

/** Le fond de chaque paysage de la route (voir THEMES dans progression/niveaux.js). */
export const FONDS_ROUTE = {
  plage: ['mer', 'mouettes'], prairie: ['brise', 'oiseaux', 'abeilles'], lavande: ['brise', 'abeilles', 'cigales'], foret: ['brise', 'oiseaux', 'coucou'],
  lac: ['ruisseau', 'grenouilles'], automne: ['vent', 'corbeaux'], canyon: ['vent', 'aigle'], neige: ['vent', 'clochettes'],
  nuages: ['vent', 'carillon'], etoiles: ['espace', 'scintille'], lune: ['espace', 'scintille'], rose: ['espace', 'bulles'], bonbons: ['brise', 'carillon', 'bulles'],
  aurores: ['vent', 'scintille'], fjord: ['mer', 'vent', 'mouettes'], tulipes: ['brise', 'oiseaux'], vignes: ['brise', 'oiseaux', 'cigales'], tournesols: ['brise', 'abeilles', 'oiseaux'],
  cerisiers: ['brise', 'oiseaux', 'carillon'], bambous: ['brise', 'bambou', 'oiseaux'], rizieres: ['ruisseau', 'grenouilles', 'bambou'], jungle: ['jungle', 'oiseaux', 'grenouilles'],
  savane: ['vent', 'grillons'], desert: ['vent'], orient: ['brise', 'gong'], iles: ['mer', 'oiseaux'],
  recif: ['profondeurs', 'bulles'], abysses: ['profondeurs', 'baleines', 'bulles'], volcan: ['grondement', 'braises'], dinosaures: ['jungle', 'dinosaures'],
  champignons: ['brise', 'grillons', 'carillon'], fees: ['scintille', 'grillons', 'carillon'], citrouilles: ['vent', 'chouette', 'grillons'], noel: ['vent', 'clochettes'],
  ville: ['ville', 'cloche'], chateau: ['brise', 'oiseaux', 'cloche'], fete: ['ville', 'manege'],
};

// ---------- De quoi fabriquer les couches ----------

const tampons = {};
/** Six secondes de bruit qui bouclent sans raccord : « brun » (la mer, le vent), « gouttes » (les braises) ou « averse » (la pluie). */
function tampon(ctx, genre) {
  if (tampons[genre]) return tampons[genre];
  if (genre === 'averse') return (tampons.averse = averse(ctx));
  const n = ctx.sampleRate * 6, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  if (genre === 'gouttes') {
    for (let k = 0; k < 420; k++) { // de tout petits chocs, un peu partout
      const debut = Math.floor(Math.random() * n), f = 900 + Math.random() * 3200, long = ctx.sampleRate * (0.004 + Math.random() * 0.014), v = 0.1 + Math.random() ** 3 * 0.8;
      for (let i = 0; i < long * 4; i++) d[(debut + i) % n] += Math.sin((i / ctx.sampleRate) * f * 6.283) * Math.exp(-i / long) * v;
    }
  } else {
    let brun = 0;
    for (let i = 0; i < n; i++) { brun = brun * 0.985 + (Math.random() * 2 - 1) * 0.12; d[i] = brun; }
    const joint = Math.floor(ctx.sampleRate * 0.4), fin = n - joint; // ce qui suit la fin se fond dans le début
    for (let i = 0; i < joint; i++) d[i] = d[fin + i] * (1 - i / joint) + d[i] * (i / joint);
    b.fin = fin / ctx.sampleRate;
  }
  return (tampons[genre] = b);
}
/** La pluie, à gauche et à droite : des milliers de gouttes feutrées (du bruit très court et assourdi, jamais une note : cela grésillerait). */
function averse(ctx) {
  const sr = ctx.sampleRate, n = sr * 6, b = ctx.createBuffer(2, n, sr);
  for (let cote = 0; cote < 2; cote++) {
    const d = b.getChannelData(cote);
    for (let k = 0; k < 1500; k++) {
      const long = Math.floor(sr * (0.004 + Math.random() * 0.012)), sourd = 0.06 + Math.random() * 0.14, chute = Math.exp(-4 / long);
      let i = Math.floor(Math.random() * n), v = 0.2 + Math.random() ** 5, bas = 0;
      for (let j = 0; j < long; j++) { bas += sourd * (Math.random() * 2 - 1 - bas); d[i] += bas * v; v *= chute; if (++i === n) i = 0; }
    }
  }
  return b;
}
/** Un souffle qui ne s'arrête pas. houle : [fréquence (Hz), force de 0 à 1] ; derive : [Hz, ± hauteur du filtre]. */
function souffle(o, { genre = 'brun', type = 'lowpass', f = 500, q = 0.5, volume = 0.3, houle = null, derive = null }) {
  const { ctx } = o, s = ctx.createBufferSource(), filtre = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = tampon(ctx, genre);
  s.loop = true;
  if (s.buffer.fin) s.loopEnd = s.buffer.fin;
  filtre.type = type; filtre.frequency.value = f; filtre.Q.value = q;
  g.gain.value = houle ? volume * (1 - houle[1] / 2) : volume;
  s.connect(filtre).connect(g).connect(o.sortie);
  s.start(0, Math.random() * 5);
  o.sources.push(s);
  const onde = (hz, force, param) => { const l = ctx.createOscillator(), a = ctx.createGain(); l.frequency.value = hz; a.gain.value = force; l.connect(a).connect(param); l.start(); o.sources.push(l); };
  if (houle) onde(houle[0], (volume * houle[1]) / 2, g.gain);
  if (derive) onde(derive[0], derive[1], filtre.frequency);
}
/** Une note tenue, très douce (l'espace). */
function tenue(o, f, volume, hz) {
  const { ctx } = o, s = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), a = ctx.createGain();
  s.frequency.value = f; g.gain.value = volume * 0.6; l.frequency.value = hz; a.gain.value = volume * 0.4;
  l.connect(a).connect(g.gain); s.connect(g).connect(o.sortie);
  s.start(); l.start();
  o.sources.push(s, l);
}
/** Une note d'un événement : elle glisse jusqu'à f × glisse, d'un côté ou de l'autre (cote : -1 à 1). */
function chant(o, f, { debut = 0, duree = 0.15, volume = 0.1, forme = 'sine', glisse = 1, attaque = 0.012, cote = 0 } = {}) {
  const { ctx } = o, t = ctx.currentTime + 0.02 + debut, s = ctx.createOscillator(), g = ctx.createGain();
  s.type = forme;
  s.frequency.setValueAtTime(f, t);
  if (glisse !== 1) s.frequency.exponentialRampToValueAtTime(f * glisse, t + duree);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), t + attaque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  s.connect(g);
  if (cote && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = cote; g.connect(p).connect(o.sortie); } else g.connect(o.sortie);
  s.start(t);
  s.stop(t + duree + 0.03);
}
const h = (a, b) => a + Math.random() * (b - a), un = (l) => l[Math.floor(Math.random() * l.length)];
const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];
const tinter = (o, f, volume, duree, cote) => { chant(o, f, { duree, volume, cote }); chant(o, f * 2.76, { duree: duree * 0.4, volume: volume * 0.25, cote }); };

/** Les couches. `fait(o)` : ce qui sonne tout le temps ; `parfois` : [au moins, au plus (secondes), un événement]. */
export const COUCHES = {
  mer: { fait(o) { souffle(o, { f: 420, volume: 0.06, houle: [0.09, 0.85], derive: [0.09, 180] }); souffle(o, { type: 'bandpass', f: 1500, q: 0.4, volume: 0.07, houle: [0.082, 1] }); } },
  ruisseau: { fait(o) { souffle(o, { type: 'bandpass', f: 1000, q: 0.7, volume: 0.13, houle: [0.7, 0.3], derive: [0.4, 220] }); }, parfois: [0.15, 0.6, (o) => chant(o, h(500, 1300), { duree: 0.07, volume: h(0.008, 0.028), glisse: 1.6, cote: h(-0.6, 0.6) })] },
  brise: { fait(o) { souffle(o, { type: 'bandpass', f: 380, q: 0.5, volume: 0.1, houle: [0.06, 0.8], derive: [0.05, 120] }); } },
  vent: { fait(o) { souffle(o, { type: 'bandpass', f: 460, q: 1.6, volume: 0.24, houle: [0.07, 0.7], derive: [0.045, 190] }); } },
  // une petite pluie sur les feuilles : elle reste derrière la musique, comme la mer et la brise
  pluie: { fait(o) { souffle(o, { genre: 'averse', f: 2600, q: 0.3, volume: 0.1, houle: [0.07, 0.35] }); souffle(o, { type: 'bandpass', f: 650, q: 0.4, volume: 0.05, houle: [0.05, 0.5] }); }, parfois: [0.3, 1.4, (o) => chant(o, h(520, 980), { duree: 0.06, volume: h(0.004, 0.012), glisse: 1.35, cote: h(-0.8, 0.8) })] },
  jungle: { fait(o) { souffle(o, { type: 'bandpass', f: 700, q: 0.5, volume: 0.07, houle: [0.1, 0.5] }); }, parfois: [2.5, 7, (o) => { const f = h(620, 900), c = h(-0.8, 0.8); for (let i = 0; i < 4; i++) chant(o, f, { debut: i * 0.17, duree: 0.13, volume: 0.045, glisse: 1.35, cote: c, forme: 'triangle' }); }] },
  profondeurs: { fait(o) { souffle(o, { f: 220, volume: 0.075, houle: [0.05, 0.5] }); } },
  grondement: { fait(o) { souffle(o, { f: 170, volume: 0.085, houle: [0.12, 0.6] }); } },
  braises: { fait(o) { souffle(o, { genre: 'gouttes', type: 'bandpass', f: 1500, q: 0.6, volume: 0.09 }); } },
  ville: { fait(o) { souffle(o, { f: 320, volume: 0.065, houle: [0.05, 0.4] }); } },
  espace: { fait(o) { tenue(o, 98, 0.05, 0.05); tenue(o, 147.3, 0.035, 0.073); tenue(o, 220.6, 0.014, 0.11); } },

  oiseaux: { parfois: [1.2, 5, (o) => { const f = h(2300, 3900), c = h(-0.9, 0.9), n = 2 + Math.floor(h(0, 4)), v = h(0.014, 0.04), pas = h(0.1, 0.17); for (let i = 0; i < n; i++) chant(o, f * h(0.94, 1.08), { debut: i * pas, duree: 0.085, volume: v, glisse: un([1.3, 0.76, 1.15]), cote: c }); }] },
  mouettes: { parfois: [5, 13, (o) => { const c = h(-0.9, 0.9), f = h(1050, 1350), n = 2 + Math.floor(h(0, 2)); for (let i = 0; i < n; i++) { chant(o, f * 0.8, { debut: i * 0.42, duree: 0.12, volume: 0.03, glisse: 1.35, forme: 'triangle', cote: c }); chant(o, f, { debut: i * 0.42 + 0.09, duree: 0.28, volume: 0.036, glisse: 0.66, forme: 'triangle', cote: c }); } }] },
  corbeaux: { parfois: [8, 18, (o) => { const c = h(-0.9, 0.9); for (let i = 0; i < 2; i++) chant(o, 520, { debut: i * 0.38, duree: 0.24, volume: 0.02, glisse: 0.72, forme: 'sawtooth', cote: c }); }] },
  aigle: { parfois: [9, 20, (o) => chant(o, 2300, { duree: 0.9, volume: 0.02, glisse: 0.6, cote: h(-0.8, 0.8) })] },
  coucou: { parfois: [7, 16, (o) => { const c = h(-0.8, 0.8); for (let i = 0; i < 2; i++) { chant(o, 659, { debut: i * 1.05, duree: 0.24, volume: 0.032, cote: c }); chant(o, 523, { debut: i * 1.05 + 0.32, duree: 0.34, volume: 0.032, cote: c }); } }] },
  chouette: { parfois: [8, 18, (o) => { const c = h(-0.8, 0.8); [[0, 0.34], [0.62, 0.13], [0.8, 0.5]].forEach(([d, l]) => chant(o, 392, { debut: d, duree: l, volume: 0.036, glisse: 0.94, attaque: 0.05, cote: c })); }] },
  grillons: { parfois: [0.7, 2.4, (o) => { const c = h(-0.9, 0.9), f = h(3900, 4500), v = h(0.006, 0.014); for (let i = 0; i < 9; i++) chant(o, f, { debut: i * 0.042 + Math.floor(i / 3) * 0.09, duree: 0.03, volume: v, cote: c }); }] },
  cigales: { parfois: [2, 6, (o) => { const c = h(-0.9, 0.9); for (let i = 0; i < 16; i++) chant(o, 5200, { debut: i * 0.05, duree: 0.035, volume: 0.006 * Math.sin((i / 15) * 3), cote: c }); }] },
  grenouilles: { parfois: [2.5, 8, (o) => { const c = h(-0.8, 0.8), f = h(150, 230); for (let i = 0; i < 2 + Math.floor(h(0, 2)); i++) chant(o, f, { debut: i * 0.24, duree: 0.13, volume: 0.035, glisse: 1.5, forme: 'triangle', cote: c }); }] },
  abeilles: { parfois: [5, 13, (o) => { const c = h(-0.7, 0.7), f = h(190, 240); chant(o, f, { duree: 1.5, volume: 0.011, glisse: 1.12, forme: 'sawtooth', attaque: 0.6, cote: c }); }] },
  bulles: { parfois: [0.8, 3.2, (o) => { const c = h(-0.7, 0.7), n = 1 + Math.floor(h(0, 4)); for (let i = 0; i < n; i++) chant(o, h(260, 520), { debut: i * 0.11, duree: 0.1, volume: 0.045, glisse: 2.2, cote: c }); }] },
  baleines: { parfois: [9, 20, (o) => { const c = h(-0.6, 0.6); chant(o, 170, { duree: 1.6, volume: 0.06, glisse: 1.9, attaque: 0.5, cote: c }); chant(o, 320, { debut: 1.3, duree: 1.8, volume: 0.05, glisse: 0.5, attaque: 0.3, cote: c }); }] },
  dinosaures: { parfois: [10, 22, (o) => { const c = h(-0.8, 0.8); chant(o, 105, { duree: 1.2, volume: 0.07, glisse: 0.62, attaque: 0.25, forme: 'triangle', cote: c }); chant(o, 158, { debut: 0.05, duree: 1, volume: 0.03, glisse: 0.6, attaque: 0.25, forme: 'triangle', cote: c }); }] },
  scintille: { parfois: [1.4, 4.5, (o) => tinter(o, un(PENTA) * 2, h(0.01, 0.024), 1.7, h(-0.8, 0.8))] },
  carillon: { parfois: [4, 10, (o) => { const c = h(-0.6, 0.6); for (let i = 0; i < 3; i++) tinter(o, un(PENTA), 0.026, 1.4, c + i * 0.1 - 0.1); }] },
  clochettes: { parfois: [5, 12, (o) => { const c = h(-0.7, 0.7); for (let i = 0; i < 6; i++) tinter(o, un([2093, 2349, 2637]), 0.014, 0.35, c); }] },
  bambou: { parfois: [6, 14, (o) => { const c = h(-0.5, 0.5); chant(o, 330, { duree: 0.1, volume: 0.07, glisse: 0.8, forme: 'triangle', cote: c }); chant(o, 660, { duree: 0.05, volume: 0.03, forme: 'triangle', cote: c }); }] },
  gong: { parfois: [9, 19, (o) => { tinter(o, 196, 0.05, 3.2, h(-0.4, 0.4)); chant(o, 294, { duree: 2.4, volume: 0.02 }); }] },
  cloche: { parfois: [11, 24, (o) => { const c = h(-0.6, 0.6); [523.25, 392].forEach((f, i) => tinter(o, f, 0.034, 2.2, c)); }] },
  manege: { parfois: [5, 11, (o) => { const c = h(-0.6, 0.6), air = un([[0, 2, 4, 2, 5, 4, 2, 0], [4, 4, 5, 7, 5, 4, 2, 4], [0, 4, 2, 5, 4, 7, 5, 0]]); air.forEach((k, i) => chant(o, PENTA[k], { debut: i * 0.2, duree: 0.19, volume: 0.022, forme: 'triangle', cote: c })); }] },
};

// ---------- Ce qui sonne en ce moment ----------

let voulu = [];
const enCours = new Map(); // nom → { ctx, sortie, sources, minuterie }

function lancerCouche(nom, m) {
  const o = { ctx: m.ctx, sortie: m.ctx.createGain(), sources: [], minuterie: 0 }, def = COUCHES[nom];
  o.sortie.gain.value = 0;
  o.sortie.gain.setTargetAtTime(1, m.ctx.currentTime, 1);
  o.sortie.connect(m.canaux.fond);
  def.fait?.(o);
  if (def.parfois) {
    const [mini, maxi, evenement] = def.parfois;
    const attendre = (s) => { o.minuterie = setTimeout(() => { if (o.ctx.state === 'running' && !document.hidden) evenement(o); attendre(h(mini, maxi)); }, s * 1000); };
    attendre(h(0.6, Math.min(5, maxi)));
  }
  enCours.set(nom, o);
}
function eteindreCouche(nom) {
  const o = enCours.get(nom);
  enCours.delete(nom);
  clearTimeout(o.minuterie);
  o.sortie.gain.cancelScheduledValues(o.ctx.currentTime);
  o.sortie.gain.setTargetAtTime(0, o.ctx.currentTime, 0.55);
  setTimeout(() => { for (const s of o.sources) s.stop(); o.sortie.disconnect(); }, 3200);
}
function accorder() {
  const m = lireAmbiance().sons ? moteur() : null, liste = m?.ctx.state === 'running' ? voulu : [];
  for (const nom of [...enCours.keys()]) if (!liste.includes(nom)) eteindreCouche(nom);
  for (const nom of liste) if (!enCours.has(nom)) lancerCouche(nom, m);
}

/** Le fond sonore de l'endroit où l'on est ([] : le silence). */
export function definirFond(liste = []) {
  if (liste.length === voulu.length && liste.every((x) => voulu.includes(x))) return;
  voulu = liste;
  accorder();
}
/** À appeler une fois, au démarrage. */
export function demarrerFonds() {
  ecouter('son-pret', accorder);
  ecouter('ambiance', accorder);
}
/** Pour les essais : les couches qui sonnent. */
export const fondsEnCours = () => [...enCours.keys()];
