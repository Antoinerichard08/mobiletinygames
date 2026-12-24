// La copie de sauvegarde : toute la progression dans un petit fichier, pour changer de téléphone sans rien perdre.
// Sans dépendance au navigateur (testé avec Node) ; les fenêtres sont dans src/transfert.js.
import { toutLire, toutRemplacer } from './stockage.js';

const APPLI = 'moms-games', FORMAT = 1;
const POIDS_MAX = 8e6;
/** Ce qui appartient au téléphone, pas à la joueuse : ni copié, ni remplacé. */
const DU_TELEPHONE = ['essais', 'dev', 'copie', 'copie-auto', 'codes-faits']; // (« dev » : l'ancien nom de « essais »)

/** Le texte du fichier. */
export function creerCopie(version, date = new Date()) {
  const donnees = {};
  for (const [cle, brut] of Object.entries(toutLire())) {
    if (DU_TELEPHONE.includes(cle)) continue;
    try { donnees[cle] = JSON.parse(brut); } catch { /* une valeur abîmée ne vaut pas la peine d'être copiée */ }
  }
  return JSON.stringify({ appli: APPLI, format: FORMAT, version, date: date.toISOString(), donnees });
}

/** « moms-games-2026-12-23.txt » : en .txt, car les téléphones refusent souvent de partager un .json. */
export function nomFichier(date = new Date()) {
  const deux = (n) => String(n).padStart(2, '0');
  return `moms-games-${date.getFullYear()}-${deux(date.getMonth() + 1)}-${deux(date.getDate())}.txt`;
}

const objet = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);

/**
 * Lit et vérifie un fichier.
 * @returns {{ ok: true, copie: object } | { ok: false, raison: 'autre' | 'abime' | 'recent' }}
 */
export function lireCopie(texte) {
  let copie;
  if (typeof texte !== 'string' || texte.length > POIDS_MAX) return { ok: false, raison: 'autre' };
  try { copie = JSON.parse(texte.replace(/^\uFEFF/, '').trim()); } catch { return { ok: false, raison: texte.trimStart().startsWith('{') && texte.includes(APPLI) ? 'abime' : 'autre' }; }
  if (!objet(copie) || copie.appli !== APPLI) return { ok: false, raison: 'autre' };
  if (copie.format > FORMAT) return { ok: false, raison: 'recent' };
  const d = copie.donnees;
  if (!objet(d) || Number.isNaN(Date.parse(copie.date))) return { ok: false, raison: 'abime' };
  if (!Object.keys(d).every((cle) => /^[\w.:-]{1,80}$/.test(cle))) return { ok: false, raison: 'abime' };
  // les trois morceaux qui comptent le plus doivent avoir la bonne forme
  if (d.etoiles !== undefined && !(objet(d.etoiles) && Number.isFinite(d.etoiles.solde) && Number.isFinite(d.etoiles.total))) return { ok: false, raison: 'abime' };
  if (d.ile !== undefined && d.ile !== null && !(objet(d.ile) && Array.isArray(d.ile.iles) && d.ile.iles.length)) return { ok: false, raison: 'abime' };
  if (d.progression !== undefined && !objet(d.progression)) return { ok: false, raison: 'abime' };
  return { ok: true, copie };
}

/** De quoi reconnaître une copie : sa date, les étoiles, les victoires. */
export function resumeCopie(copie) {
  const d = copie.donnees;
  return {
    date: new Date(copie.date),
    etoiles: d.etoiles?.solde || 0,
    victoires: objet(d.victoires) ? Object.values(d.victoires).reduce((s, n) => s + (Number(n) || 0), 0) : 0,
    ile: d.ile || null,
  };
}

/** Met la copie à la place de la progression de ce téléphone. false : pas assez de place, rien n'a changé. */
export function restaurer(copie) {
  const bruts = {};
  for (const [cle, valeur] of Object.entries(copie.donnees)) if (!DU_TELEPHONE.includes(cle)) bruts[cle] = JSON.stringify(valeur);
  return toutRemplacer(bruts, DU_TELEPHONE);
}
