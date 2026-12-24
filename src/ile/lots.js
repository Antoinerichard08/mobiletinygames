// Ce qu'un code cadeau peut offrir, et comment on le reçoit. Sans dépendance au navigateur (testé avec Node).
// À n'utiliser que depuis l'accueil : l'écran de l'île garde son état en mémoire et réécrirait par-dessus.
import { lire, ecrire } from '../core/stockage.js';
import { ajouterEtoiles } from '../core/etoiles.js';
import { ajouterPieces } from '../core/pieces.js';
import { S } from '../core/tuiles.js';
import { creerCode, lireCode, signature, NUMEROS } from '../core/codes.js';
import { migrer, DECORS, estCadeau } from './regles.js';
import { FETES } from './fetes.js';

const CLE = 'ile', OUVERTS = 'codes', FAITS = 'codes-faits';

function surIle(changer) {
  const e = migrer(lire(CLE, null), Date.now());
  changer(e);
  ecrire(CLE, e);
}
const offrir = (types, n) => surIle((e) => {
  for (const t of types) e.fetes.stock[t] = (e.fetes.stock[t] || 0) + n;
  e.fetes.recus += types.length; // Rose les annoncera sur l'île
});
const ressource = (id, nom) => ({ id, famille: 'reserve', nom, un: nom, res: id, quantites: [20, 50, 100, 200, 500], donner: (n) => surIle((e) => { e.ressources[id] += n; }) });
const pluriels = (fete) => fete.decors.length > 1;

/** Tous les cadeaux possibles. L'id entre dans les codes déjà envoyés : il ne se renomme pas. */
export const LOTS = [
  { id: 'etoiles', famille: 'reserve', nom: 'étoiles', un: 'étoile', sprite: S.etoile, quantites: [5, 10, 20, 50, 100], donner: (n) => ajouterEtoiles(n, 'cadeau') },
  ressource('bois', 'bois'), ressource('pierre', 'pierre'), ressource('ble', 'blé'),
  { id: 'pieces', famille: 'reserve', nom: 'pièces de puzzle', un: 'pièce de puzzle', sprite: S.piece, quantites: [10, 20, 50, 100, 200], donner: (n) => ajouterPieces(n, 'cadeau') },
  { id: 'appats', famille: 'reserve', nom: 'appâts pour la pêche', un: 'appât pour la pêche', sprite: S.bouchon, quantites: [5, 10, 20, 50], donner: (n) => surIle((e) => { e.nature.appats += n; }) },
  ...FETES.filter(pluriels).map((f) => ({ id: `fete-${f.id}`, famille: 'fete', nom: `${f.nom} : les ${f.decors.length} cadeaux`, sprite: S.decor[f.decors[0]], decors: f.decors, donner: (n) => offrir(f.decors, n) })),
  ...Object.keys(DECORS).filter(estCadeau).map((t) => ({ id: `decor-${t}`, famille: 'decor', nom: DECORS[t].nom, sprite: S.decor[t], decors: [t], donner: (n) => offrir([t], n) })),
];
const parSignature = new Map(LOTS.map((l) => [signature(l.id), l]));
export const lotParId = (id) => LOTS.find((l) => l.id === id) || null;

/** « 20 étoiles », « 1 étoile », « Traîneau du père Noël ». */
export const direLot = (lot, n) => (lot.quantites ? `${n} ${n > 1 ? lot.nom : lot.un}` : `${lot.nom}${n > 1 ? ` × ${n}` : ''}`);

/**
 * Ouvre le cadeau d'un code. Chaque code ne sert qu'une fois.
 * @returns {{ ok: true, lot: object, n: number } | { ok: false, raison: 'vide' | 'faux' | 'deja' | 'recent' }}
 */
export function ouvrirLeCode(texte) {
  if (!String(texte).trim()) return { ok: false, raison: 'vide' };
  const lu = lireCode(texte);
  if (!lu) return { ok: false, raison: 'faux' };
  const ouverts = lire(OUVERTS, []);
  if (ouverts.includes(lu.code)) return { ok: false, raison: 'deja' };
  const lot = parSignature.get(lu.signature);
  if (!lot) return { ok: false, raison: 'recent' }; // un cadeau que cette version ne connaît pas encore
  ecrire(OUVERTS, [...ouverts, lu.code]);
  lot.donner(lu.quantite);
  return { ok: true, lot, n: lu.quantite };
}

/** Les derniers codes créés sur ce téléphone, du plus récent au plus ancien : [{ code, id, n }]. */
export const codesFaits = () => lire(FAITS, []).filter((c) => lotParId(c.id));

/** Un nouveau code, jamais donné par ce téléphone pour ce cadeau. */
export function fabriquerCode(id, n) {
  const faits = lire(FAITS, []);
  let code;
  do code = creerCode(id, n, Math.floor(Math.random() * NUMEROS)); while (faits.some((c) => c.code === code));
  ecrire(FAITS, [{ code, id, n }, ...faits].slice(0, 40));
  return code;
}
