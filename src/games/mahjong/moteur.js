// Mahjong (solitaire) : les règles, sans affichage (testé avec Node).
// Une place : [x, y, z] en demi-tuiles (une tuile couvre 2 × 2), z : l'étage. Une tuile est libre si rien n'est posé dessus
// et si son côté gauche ou son côté droit est dégagé.
// État : { places, motifs (n° du dessin, ou null quand la tuile est partie), historique: [[a, b]…] }.
import { melanger } from '../../core/outils.js';
import FORMES from './formes.js';

export { FORMES };
export const NIVEAUX = {
  facile: { nom: 'Facile' },
  moyen: { nom: 'Moyen' },
  difficile: { nom: 'Difficile' },
};
export const formesDe = (niveau) => Object.keys(FORMES).filter((f) => FORMES[f].niveau === niveau);

/** Les places d'une forme, étage par étage. L'étage d'un morceau : un de plus que ce qu'il recouvre. */
export function placesDe(forme) {
  const places = [];
  for (const [dx, dy, rangs] of FORMES[forme].etages) {
    const morceau = rangs.flatMap((r, j) => [...r].flatMap((c, i) => (c === '#' ? [[dx + 2 * i, dy + 2 * j]] : [])));
    const z = Math.max(-1, ...places.filter(([x, y]) => morceau.some(([a, b]) => Math.abs(a - x) < 2 && Math.abs(b - y) < 2)).map((p) => p[2])) + 1;
    for (const [x, y] of morceau) places.push([x, y, z]);
  }
  return places;
}

/** Qui gêne qui : { dessus, gauche, droite } pour chaque place (calculé une fois par tas). */
const voisinages = new WeakMap();
export function voisins(places) {
  let v = voisinages.get(places);
  if (v) return v;
  v = places.map(([x, y, z]) => {
    const r = { dessus: [], gauche: [], droite: [] };
    places.forEach(([a, b, c], j) => {
      if (Math.abs(b - y) > 1) return;
      if (c > z && Math.abs(a - x) < 2) r.dessus.push(j);
      else if (c === z && a - x === -2) r.gauche.push(j);
      else if (c === z && a - x === 2) r.droite.push(j);
    });
    return r;
  });
  voisinages.set(places, v);
  return v;
}

export function estLibre(places, motifs, i) {
  if (motifs[i] === null) return false;
  const v = voisins(places)[i], la = (j) => motifs[j] !== null;
  return !v.dessus.some(la) && (!v.gauche.some(la) || !v.droite.some(la));
}
export const libres = (places, motifs) => places.flatMap((_, i) => (estLibre(places, motifs, i) ? [i] : []));
export const restantes = (e) => e.motifs.filter((m) => m !== null).length;

/** Les paires qu'on peut prendre tout de suite. */
export function paires(places, motifs) {
  const l = libres(places, motifs), r = [];
  l.forEach((a, k) => { for (const b of l.slice(k + 1)) if (motifs[a] === motifs[b]) r.push([a, b]); });
  return r;
}

/**
 * Pose les paires de dessins `sacs` sur ces places de façon que le tas puisse se vider : on le démonte au hasard, deux tuiles
 * libres à la fois, et chaque couple démonté reçoit le même dessin. null si l'on n'y arrive pas.
 */
export function poser(places, sacs, alea = Math.random, essais = 300) {
  for (let t = 0; t < essais; t++) {
    const pleins = places.map(() => -1), motifs = places.map(() => null), paquet = melanger(sacs.slice(), alea);
    let bloque = false;
    for (const m of paquet) {
      const l = melanger(libres(places, pleins), alea);
      if (l.length < 2) { bloque = true; break; }
      // on prend plus volontiers en hauteur : cela évite de finir sur une colonne
      l.sort((a, b) => places[b][2] - places[a][2] + (alea() - 0.5) * 2.4);
      motifs[l[0]] = motifs[l[1]] = m;
      pleins[l[0]] = pleins[l[1]] = null;
    }
    if (!bloque) return motifs;
  }
  return null;
}

/** Une nouvelle donne, toujours possible à terminer. Chaque dessin est là quatre fois : on a souvent le choix. */
export function distribuer(forme, nbMotifs, alea = Math.random) {
  const places = placesDe(forme), n = places.length / 4;
  const dessins = melanger(Array.from({ length: nbMotifs }, (_, i) => i), alea).slice(0, n);
  return { forme, places, motifs: poser(places, [...dessins, ...dessins], alea), historique: [] };
}

/** Prend deux tuiles : true si c'est permis. */
export function prendre(e, a, b) {
  if (a === b || e.motifs[a] !== e.motifs[b] || !estLibre(e.places, e.motifs, a) || !estLibre(e.places, e.motifs, b)) return false;
  e.historique.push([a, b, e.motifs[a]]);
  e.motifs[a] = e.motifs[b] = null;
  return true;
}
/** Remet les deux dernières tuiles ; les renvoie (ou null). */
export function annuler(e) {
  const d = e.historique.pop();
  if (!d) return null;
  e.motifs[d[0]] = e.motifs[d[1]] = d[2];
  return [d[0], d[1]];
}

/** Rebat les tuiles qui restent, pour que la partie puisse de nouveau se terminer. */
export function rebattre(e, alea = Math.random) {
  const ici = e.places.flatMap((_, i) => (e.motifs[i] === null ? [] : [i]));
  const sacs = [];
  for (const m of new Set(ici.map((i) => e.motifs[i]))) for (let k = 0; k < ici.filter((i) => e.motifs[i] === m).length / 2; k++) sacs.push(m);
  let places = ici.map((i) => e.places[i]), motifs = poser(places, sacs, alea);
  if (!motifs) { // des tuiles empilées qui ne se démontent pas deux à deux : on les étale, du bas vers le haut
    places = placesDe(e.forme).sort((a, b) => a[2] - b[2]).slice(0, ici.length);
    motifs = poser(places, sacs, alea, 2000);
  }
  if (!motifs) return false;
  Object.assign(e, { places, motifs, historique: [] });
  return true;
}

/** La paire à conseiller : celle après laquelle on arrive le plus souvent à vider le tas, en jouant au hasard. */
export function conseil(e, alea = Math.random, parties = 12) {
  const choix = paires(e.places, e.motifs);
  if (choix.length < 2) return choix[0] || null;
  let meilleur = null, note = -1;
  for (const [a, b] of melanger(choix, alea).slice(0, 14)) {
    let total = 0;
    for (let p = 0; p < parties; p++) {
      const m = e.motifs.slice();
      m[a] = m[b] = null;
      for (;;) {
        const l = paires(e.places, m);
        if (!l.length) break;
        const [c, d] = l[Math.floor(alea() * l.length)];
        m[c] = m[d] = null;
      }
      const reste = m.filter((x) => x !== null).length;
      total += reste ? -reste : 40;
    }
    if (meilleur === null || total > note) { meilleur = [a, b]; note = total; }
  }
  return meilleur;
}

/** Une partie enregistrée est-elle lisible ? */
export const estValide = (e, nbMotifs) => Boolean(e) && Object.hasOwn(NIVEAUX, e.niveau) && Object.hasOwn(FORMES, e.forme)
  && [e.places, e.motifs, e.historique].every(Array.isArray) && e.places.length === e.motifs.length && e.places.length > 0
  && e.places.every((p) => Array.isArray(p) && p.length === 3 && p.every(Number.isInteger))
  && e.motifs.every((m) => m === null || (Number.isInteger(m) && m >= 0 && m < nbMotifs));
