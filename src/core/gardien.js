// Le gardien : le jeu garde tout seul des copies de la progression sur le téléphone, pour revenir en arrière après une
// mauvaise manipulation. Elles sont rangées à part (IndexedDB) : si le stockage habituel est perdu, elles le remplacent.
// Le tri (aGarder) est sans dépendance au navigateur, testé avec Node.
import { toutLire } from './stockage.js';
import { creerCopie, lireCopie, restaurer } from './sauvegarde.js';

const BASE = 'moms-games-copies', MAGASIN = 'copies';
const JOUR = 864e5, ENTRE_DEUX = 10 * 60e3;
const DERNIERES = 4, JOURS = 7, SEMAINES = 5;

/** Personne n'a encore joué ici : rien à garder. */
export function rienDeJoue(tout = toutLire()) {
  const lu = (cle) => { try { return JSON.parse(tout[cle] ?? 'null'); } catch { return null; } };
  return !(lu('etoiles')?.total > 0) && !Object.keys(lu('victoires') || {}).length && !lu('ile')?.iles?.some((i) => Object.keys(i.cases || {}).length);
}

const minuit = (t) => new Date(t).setHours(0, 0, 0, 0);

/**
 * Les copies à garder : les dernières, puis une par jour pendant une semaine, une par semaine pendant un mois, et toujours
 * la plus avancée (le plus d'étoiles gagnées en tout), au cas où l'on ne s'apercevrait de rien pendant longtemps.
 * @param {{ t: number, total: number }[]} copies
 * @returns {Set<number>} les dates `t` à garder
 */
export function aGarder(copies, maintenant = Date.now()) {
  const tri = [...copies].sort((a, b) => b.t - a.t), garde = new Set(tri.slice(0, DERNIERES).map((c) => c.t)), vus = new Set();
  const aujourdhui = minuit(maintenant);
  for (const { t } of tri) {
    const jours = Math.round((aujourdhui - minuit(t)) / JOUR);
    if (jours >= SEMAINES * 7) continue;
    // la dernière du jour, et la dernière de la semaine du calendrier (une semaine qui glisserait n'en laisserait vieillir aucune)
    for (const paquet of [jours < JOURS && `j${jours}`, `s${Math.floor(minuit(t) / JOUR / 7)}`]) {
      if (!paquet || vus.has(paquet)) continue;
      vus.add(paquet);
      garde.add(t);
    }
  }
  const avance = tri.reduce((m, c) => (!m || c.total > m.total ? c : m), null);
  if (avance) garde.add(avance.t);
  return garde;
}

// ---------- IndexedDB ----------

let base = null;
function ouvrir() {
  base ||= new Promise((ok, ko) => {
    if (typeof indexedDB === 'undefined') return ko(new Error('IndexedDB indisponible'));
    const r = indexedDB.open(BASE, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(MAGASIN, { keyPath: 't' });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
  base.catch(() => { base = null; });
  return base;
}
async function operation(mode, f) {
  const db = await ouvrir();
  return new Promise((ok, ko) => {
    const tx = db.transaction(MAGASIN, mode), r = f(tx.objectStore(MAGASIN));
    tx.oncomplete = () => ok(r?.result);
    tx.onerror = tx.onabort = () => ko(tx.error);
  });
}

/** Toutes les copies, de la plus récente à la plus ancienne : [{ t, total, copie }]. Une copie illisible est laissée de côté. */
export async function copiesGardees() {
  try {
    const tout = await operation('readonly', (m) => m.getAll());
    return tout.reverse().map((c) => ({ ...c, copie: lireCopie(c.texte).copie })).filter((c) => c.copie);
  } catch { return []; }
}

const contenu = (texte) => texte.slice(texte.indexOf('"donnees":'));
let derniere = 0;

/**
 * Garde une copie de la progression, s'il y a du nouveau. `toutDeSuite` : même si la dernière est toute récente.
 * @returns {Promise<boolean>} true si une copie vient d'être faite
 */
export async function garderCopie(version, { toutDeSuite = false, date = new Date() } = {}) {
  const t = date.getTime();
  if (rienDeJoue() || (!toutDeSuite && Math.abs(t - derniere) < ENTRE_DEUX)) return false;
  derniere = t;
  const texte = creerCopie(version, date);
  try {
    const avant = await operation('readonly', (m) => m.getAll());
    if (avant.length && contenu(avant.at(-1).texte) === contenu(texte)) return false;
    const neuve = { t, total: JSON.parse(texte).donnees.etoiles?.total || 0, texte }, garde = aGarder([...avant, neuve], t);
    await operation('readwrite', (m) => {
      m.put(neuve);
      for (const c of avant) if (!garde.has(c.t)) m.delete(c.t);
    });
    return true;
  } catch { return false; } // pas de place, ou navigation privée : le jeu continue sans copie
}

/** Le stockage du jeu a disparu mais pas les copies : on remet la dernière. Renvoie true si c'est fait (il faut recharger). */
export async function retrouver() {
  if (!rienDeJoue()) return false; // (on ne garde jamais une copie sans rien de joué : s'il y en a une, c'est qu'on a perdu quelque chose)
  const [c] = await copiesGardees();
  return Boolean(c) && restaurer(c.copie);
}

/** Copie au démarrage, puis chaque fois que l'on quitte l'appli des yeux. */
export function demarrerGardien(version) {
  garderCopie(version);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') garderCopie(version); });
}
