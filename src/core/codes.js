// Les codes cadeaux : dix lettres et chiffres (« 7K3FQ-2MX8A ») qui disent eux-mêmes ce qu'ils offrent.
// Le jeu marche sans serveur : un code contient son numéro, le cadeau, la quantité, et de quoi repérer une faute de frappe.
// Sans dépendance au navigateur (testé avec Node).

const SIGNES = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // sans I, L, O ni U : rien qui se confonde en recopiant
const CORRIGER = { O: '0', I: '1', L: '1' };
export const NUMEROS = 2 ** 13, QUANTITE_MAX = 2 ** 10 - 1;

/** Un nombre sur `bits` bits tiré d'un texte, toujours le même (FNV-1a, bien mélangé à la fin). */
function empreinte(texte, bits) {
  let h = 0x811c9dc5;
  for (const c of texte) h = Math.imul(h ^ c.codePointAt(0), 0x01000193);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) % 2 ** bits;
}
/** Ce qui désigne un cadeau dans un code : tiré de son nom, il ne change pas quand la liste s'allonge. */
export const signature = (cadeau) => empreinte(`cadeau ${cadeau}`, 12);
const masque = (numero) => empreinte(`masque ${numero}`, 22);
const controle = (numero, reste) => empreinte(`maman ${numero} ${reste}`, 15);

/** @returns {string} « XXXXX-XXXXX » */
export function creerCode(cadeau, quantite, numero = Math.floor(Math.random() * NUMEROS)) {
  if (!(Number.isInteger(quantite) && quantite >= 1 && quantite <= QUANTITE_MAX)) throw new RangeError('quantité');
  const reste = (signature(cadeau) * 1024 + quantite) ^ masque(numero);
  let n = (BigInt(numero) << 37n) | (BigInt(reste) << 15n) | BigInt(controle(numero, reste)), texte = '';
  for (let i = 0; i < 10; i++) { texte = SIGNES[Number(n & 31n)] + texte; n >>= 5n; }
  return `${texte.slice(0, 5)}-${texte.slice(5)}`;
}

/** Dix signes bien recopiés : { code, numero, signature, quantite }, ou null. */
function dechiffrer(signes) {
  let n = 0n;
  for (const c of signes) n = (n << 5n) | BigInt(SIGNES.indexOf(c));
  const numero = Number(n >> 37n), reste = Number((n >> 15n) & 0x3fffffn);
  if (controle(numero, reste) !== Number(n & 0x7fffn)) return null;
  const clair = reste ^ masque(numero), quantite = clair % 1024;
  return quantite ? { code: `${signes.slice(0, 5)}-${signes.slice(5)}`, numero, signature: Math.floor(clair / 1024), quantite } : null;
}

/** Trouve le code dans ce qui a été tapé ou collé (même un message entier) ; les O et les I mal lus sont corrigés. */
export function lireCode(texte) {
  const mots = String(texte).slice(0, 2000).toUpperCase().replace(/[OIL]/g, (c) => CORRIGER[c]);
  for (const m of mots.matchAll(/(?:^|[^0-9A-Z])(?=((?:[0-9A-HJKMNP-TV-Z][\s\-–—.]{0,3}){10})(?![0-9A-Z]))/g)) {
    const lu = dechiffrer(m[1].replace(/[^0-9A-Z]/g, ''));
    if (lu) return lu;
  }
  return null;
}
