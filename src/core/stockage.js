// Sauvegarde locale (localStorage). Tout est protégé par try/catch :
// en navigation privée ou si le stockage est plein, le jeu continue avec une mémoire temporaire.
// Hors navigateur (tests Node), la mémoire temporaire est utilisée.

const PREFIXE = 'salon.';
const memoire = new Map();
const enMemoire = new Set(); // ce que le disque a refusé : tant que l'appli est ouverte, la mémoire fait foi

function disque() {
  try {
    return typeof localStorage !== 'undefined' && localStorage ? localStorage : null;
  } catch {
    return null;
  }
}

export function lire(cle, defaut = null) {
  try {
    const d = disque();
    const brut = d && !enMemoire.has(cle) ? d.getItem(PREFIXE + cle) : memoire.get(cle);
    return brut ? JSON.parse(brut) : defaut;
  } catch {
    return memoire.has(cle) ? JSON.parse(memoire.get(cle)) : defaut;
  }
}

export function ecrire(cle, valeur) {
  const brut = JSON.stringify(valeur);
  memoire.set(cle, brut);
  try {
    const d = disque();
    if (d) d.setItem(PREFIXE + cle, brut);
    enMemoire.delete(cle);
  } catch {
    enMemoire.add(cle); // stockage plein ou indisponible
  }
}

export function effacer(cle) {
  memoire.delete(cle);
  enMemoire.delete(cle);
  try {
    const d = disque();
    if (d) d.removeItem(PREFIXE + cle);
  } catch {
    /* rien */
  }
}

/** Pour les tests : repart d'une mémoire vide. */
export function viderMemoire() {
  memoire.clear();
  enMemoire.clear();
}

export function victoires(idJeu) {
  return lire('victoires', {})[idJeu] || 0;
}

export function ajouterVictoire(idJeu) {
  const toutes = lire('victoires', {});
  toutes[idJeu] = (toutes[idJeu] || 0) + 1;
  ecrire('victoires', toutes);
}

// ---------- Tout d'un coup (la copie de sauvegarde, sauvegarde.js) ----------

function clesDisque(d) {
  const cles = [];
  for (let i = 0; i < d.length; i++) if (d.key(i)?.startsWith(PREFIXE)) cles.push(d.key(i).slice(PREFIXE.length));
  return cles;
}

/** Tout ce que l'appli a enregistré, en texte : { clé: JSON }. */
export function toutLire() {
  const tout = {};
  try {
    const d = disque();
    if (d) for (const cle of clesDisque(d)) tout[cle] = d.getItem(PREFIXE + cle);
    else for (const [cle, brut] of memoire) tout[cle] = brut;
  } catch { /* stockage refusé : la mémoire suffit */ }
  for (const cle of enMemoire) tout[cle] = memoire.get(cle);
  return tout;
}

/** Remplace tout, sauf les clés de `garder`. Si le téléphone refuse (plein), tout est remis comme avant. Renvoie true si c'est fait. */
export function toutRemplacer(nouveau, garder = []) {
  const avant = toutLire(), d = disque();
  const poser = (tout) => {
    for (const cle of Object.keys(toutLire())) if (!garder.includes(cle)) effacer(cle);
    for (const [cle, brut] of Object.entries(tout)) {
      if (garder.includes(cle)) continue;
      if (d) d.setItem(PREFIXE + cle, brut);
      memoire.set(cle, brut);
    }
  };
  try {
    poser(nouveau);
    return true;
  } catch {
    try { poser(avant); } catch { /* il y tenait : il y tient encore */ }
    return false;
  }
}
