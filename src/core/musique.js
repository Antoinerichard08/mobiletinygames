// La musique : chaque lieu a la sienne, et l'on passe de l'une à l'autre en fondu enchaîné, jamais d'un coup.
// - Le même morceau continue sans s'interrompre quand deux écrans le partagent (l'accueil et le Sudoku).
// - À la fin, il s'enchaîne avec le suivant (ou avec lui-même) avant que le silence n'arrive.
// - En revenant quelque part, il reprend là où on l'avait laissé.
// Les fichiers (assets/musiques) ne sont pas dans le cache de l'appli : ils sont téléchargés une seule fois, sans bloquer
// l'écran, puis gardés à part, même après une mise à jour. Pour remplacer un morceau : un nouveau nom de fichier ici.
import { moteur, lireAmbiance } from './ambiance.js';
import { ecouter } from './evenements.js';

/** Les trois premiers portent le nom de leur lieu ; les deux autres sont « Matin sur l'île » et « Grand large ». */
export const MORCEAUX = {
  accueil: 'accueil-1.mp3', mahjong: 'mahjong-1.mp3', backgammon: 'backgammon-1.mp3',
  matin: 'matin-sur-l-ile-1.mp3', large: 'grand-large-1.mp3',
};
/**
 * Où l'on entend quoi : le premier morceau ouvre, les autres suivent. Si celui qui joue déjà est dans la liste, il continue.
 * Pour qu'un jeu ait son air à lui en venant de l'accueil, ne pas y mettre « accueil ». La nature s'ajoute sur la route et sur l'île (fonds.js).
 */
export const LIEUX = {
  accueil: ['accueil'],
  sudoku: ['accueil', 'backgammon'], // les deux, l'un après l'autre
  backgammon: ['backgammon'],
  mahjong: ['mahjong'],
  musee: ['mahjong'],
  ile: ['matin', 'large', 'backgammon'],
  niveaux: ['large', 'matin', 'mahjong'],
  solitaire: ['matin', 'mahjong'],
  dames: ['large', 'backgammon'],
  bulles: ['accueil', 'large'],
  memory: ['mahjong', 'matin'],
  puzzle: ['matin', 'backgammon', 'large', 'accueil', 'mahjong'], // de longues séances : les cinq
};
const FONDU = 4; // secondes avant la fin du morceau où commence le suivant
const BOITE = 'moms-games-musiques';

/** Le morceau à lancer dans un lieu : celui qui suit le dernier entendu là (ou le premier). */
export const suivant = (liste, dernier = null) => liste[(liste.indexOf(dernier) + 1) % liste.length];

// ---------- Les fichiers ----------

const adresse = (id) => new URL(`../../assets/musiques/${MORCEAUX[id]}`, import.meta.url).href;
const prets = {}, enChemin = {};

/** Le fichier : celui gardé sur le téléphone, sinon on le télécharge et on le garde. */
async function fichier(id) {
  let boite = null;
  try {
    boite = await caches.open(BOITE);
    const garde = await boite.match(adresse(id));
    if (garde) return garde;
  } catch { /* pas de boîte ici : on fera sans */ }
  const r = await fetch(adresse(id));
  if (!r.ok) throw new Error(`musique ${id} : ${r.status}`);
  await boite?.put(adresse(id), r.clone()).catch(() => {});
  return r;
}
/** L'adresse locale d'un morceau, ou null sans réseau (on réessaiera au prochain changement d'écran). */
function charger(id) {
  if (prets[id]) return Promise.resolve(prets[id]);
  enChemin[id] ||= fichier(id)
    .then((r) => r.arrayBuffer())
    .then((octets) => (prets[id] = URL.createObjectURL(new Blob([octets], { type: 'audio/mpeg' }))), () => null)
    .finally(() => { delete enChemin[id]; });
  return enChemin[id];
}
/** Une fois la première musique partie : les autres sont mises de côté, pour quand il n'y aura pas de réseau. */
let deCote = false;
async function mettreDeCote() {
  if (deCote || navigator.connection?.saveData) return;
  deCote = true;
  try {
    for (const id of Object.keys(MORCEAUX)) await fichier(id);
    const boite = await caches.open(BOITE), utiles = new Set(Object.keys(MORCEAUX).map(adresse));
    for (const r of await boite.keys()) if (!utiles.has(r.url)) boite.delete(r); // un morceau remplacé
  } catch { deCote = false; }
}

// ---------- Les platines : deux morceaux peuvent se croiser, un troisième attend ----------

let platines = null, active = null, demande = 0;
let lieu = null, parenthese = null; // parenthese : un lieu dans le lieu (le musée, sur l'île)
let reprise = null; // ce qui jouait quand l'écran s'est éteint
const positions = {}, derniers = {};

function installer(m) {
  if (platines) return;
  platines = [0, 1, 2].map(() => {
    const el = new Audio(), g = m.ctx.createGain(), p = { el, g, id: null, finit: false, minuterie: 0 };
    el.preload = 'auto';
    g.gain.value = 0;
    m.ctx.createMediaElementSource(el).connect(g).connect(m.canaux.musique);
    el.addEventListener('timeupdate', () => {
      if (p !== active || p.finit || !(el.duration - el.currentTime < FONDU)) return;
      p.finit = true;
      active = null;
      baisser(p, 1.1);
      const liste = LIEUX[ici()] || [];
      if (liste.length) lancer(suivant(liste, p.id));
    });
    return p;
  });
  if (navigator.mediaSession && typeof MediaMetadata !== 'undefined') {
    navigator.mediaSession.metadata = new MediaMetadata({ title: 'Mom’s games', artwork: [{ src: new URL('../../assets/icons/icone-192.png', import.meta.url).href, sizes: '192x192', type: 'image/png' }] });
  }
}
function volume(p, but, douceur) { // toujours depuis le volume du moment : même interrompu, un fondu ne saute pas
  const t = moteur().ctx.currentTime;
  p.g.gain.cancelScheduledValues(t);
  p.g.gain.setTargetAtTime(but, t, douceur);
}
function monter(p, douceur = 0.7) {
  clearTimeout(p.minuterie);
  if (p.el.paused) p.el.play().catch(() => {});
  volume(p, 1, douceur);
}
function baisser(p, douceur = 0.45) {
  positions[p.id] = p.finit ? 0 : p.el.currentTime;
  volume(p, 0, douceur);
  clearTimeout(p.minuterie);
  p.minuterie = setTimeout(() => { p.el.pause(); p.id = null; }, douceur * 5000);
}

async function lancer(id) {
  const n = ++demande, src = await charger(id);
  if (n !== demande || !src || !enMarche()) return; // on est déjà ailleurs
  const p = platines.find((x) => !x.id) || platines.find((x) => x !== active);
  clearTimeout(p.minuterie);
  const { ctx } = moteur();
  p.g.gain.cancelScheduledValues(ctx.currentTime);
  p.g.gain.setValueAtTime(0, ctx.currentTime);
  Object.assign(p, { id, finit: false });
  p.el.src = src;
  p.el.currentTime = positions[id] || 0;
  derniers[ici()] = id;
  active = p;
  monter(p);
  poserLeFond();
  setTimeout(mettreDeCote, 9000);
}

// ---------- Où en est-on ? ----------

const ici = () => parenthese || lieu;
const enMarche = () => lireAmbiance().musique && !document.hidden && moteur()?.ctx.state === 'running';
/** Sous une musique, la nature se fait plus discrète, sans disparaître. */
const poserLeFond = () => { const m = moteur(); if (m) m.canaux.fond.gain.setTargetAtTime(active ? 0.5 : 1, m.ctx.currentTime, 0.5); };

function accorder() {
  if (!enMarche()) {
    demande++;
    if (active) reprise = active.id;
    active = null;
    if (platines) for (const p of platines) if (p.id) baisser(p, 0.05); // l'écran s'éteint, ou la musique est coupée
    return;
  }
  installer(moteur());
  const liste = LIEUX[ici()] || [];
  const garde = platines.find((p) => p.id && !p.finit && liste.includes(p.id)) || null;
  for (const p of platines) if (p.id && p !== garde) baisser(p, p.finit ? 1.1 : 0.45);
  demande++;
  active = garde;
  if (garde) monter(garde);
  else if (liste.length) lancer(liste.includes(reprise) ? reprise : suivant(liste, derniers[ici()]));
  reprise = null;
  poserLeFond();
}

/** On change d'écran : sa musique remplace l'ancienne en douceur. */
export function allerEcouter(nouveau) {
  parenthese = null;
  lieu = nouveau;
  accorder();
}
/** Un lieu dans le lieu (le musée ouvert sur l'île) : appeler la fonction renvoyée en le quittant. */
export function entrerDans(nom) {
  const moi = parenthese = nom, base = lieu;
  accorder();
  return () => { if (parenthese === moi && lieu === base) { parenthese = null; accorder(); } };
}

/** À appeler une fois, au démarrage. */
export function demarrerMusique() {
  ecouter('son-pret', accorder);
  ecouter('ambiance', accorder);
  document.addEventListener('visibilitychange', accorder);
  window.addEventListener('online', accorder);
}
/** Pour les essais : ce qui joue, et à quel volume. */
export const etatMusique = () => ({ lieu: ici(), active: active?.id || null, platines: (platines || []).filter((p) => p.id).map((p) => ({ id: p.id, volume: p.g.gain.value, temps: p.el.currentTime, joue: !p.el.paused })) });
