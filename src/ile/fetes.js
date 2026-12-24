// Les fêtes de l'année sur l'île : leurs dates, et les cadeaux qu'on y gagne en jouant.
// Sans dépendance au navigateur (testé avec Node). La fenêtre et le mot de Rose sont dans calendrier.js, les effets dans monde.js.
// État : e.fetes = { stock: { type: à poser }, faites: { 'noel:2026': { parties, gagnes, types } }, vues: { 'noel:2026': 1 }, recus, dit, essai? }.

const jour = (a, m, j) => new Date(a, m - 1, j);
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** Le dimanche de Pâques (calcul de Meeus, calendrier grégorien). */
export function paques(a) {
  const g = a % 19, s = Math.floor(a / 100), r = a % 100;
  const h = (19 * g + s - Math.floor(s / 4) - Math.floor((s - Math.floor((s + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (s % 4) + 2 * Math.floor(r / 4) - h - (r % 4)) % 7;
  const m = Math.floor((g + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return jour(a, Math.floor(n / 31), (n % 31) + 1);
}
/** La fête des mères : le dernier dimanche de mai, ou le premier de juin si c'est la Pentecôte. */
export function feteDesMeres(a) {
  const fin = jour(a, 5, 31), d = plus(fin, -fin.getDay());
  return d.getTime() === plus(paques(a), 49).getTime() ? plus(d, 7) : d;
}

/** Dans l'ordre de l'année. dates(a) : le premier et le dernier jour. decors : les cadeaux. effet : ce qui flotte sur l'île. */
export const FETES = [
  { id: 'valentin', nom: 'La Saint-Valentin', salut: 'Joyeuse Saint-Valentin !', effet: 'coeurs', decors: ['coeur'], dates: (a) => [jour(a, 2, 8), jour(a, 2, 16)], mot: 'L’amour est dans l’air ! J’ai taillé mes rosiers en forme de cœur. Jouez quelques parties : le plus beau sera pour vous.' },
  { id: 'paques', nom: 'Pâques', salut: 'Joyeuses Pâques !', effet: 'petales', decors: ['lapin', 'cloche'], dates: (a) => [plus(paques(a), -8), plus(paques(a), 5)], mot: 'Les cloches sont passées cette nuit ! Elles ont laissé un lapin en chocolat, et l’une d’elles s’est même perdue. Gagnez-les en jouant !' },
  { id: 'muguet', nom: 'Le 1er mai', salut: 'Bon 1er mai !', effet: 'muguet', decors: ['muguet'], dates: (a) => [jour(a, 4, 28), jour(a, 5, 6)], mot: 'Un brin de muguet pour vous porter bonheur toute l’année ! Il y en a de plus gros à gagner en jouant.' },
  { id: 'meres', nom: 'La fête des mères', salut: 'Bonne fête, Maman !', effet: 'petales', decors: ['bouquet', 'balancelle'], dates: (a) => [plus(feteDesMeres(a), -6), plus(feteDesMeres(a), 3)], mot: 'C’est la fête de toutes les mamans, et surtout la vôtre ! Un grand bouquet et une balancelle vous attendent : aujourd’hui, on se repose et on joue.' },
  { id: 'musique', nom: 'La fête de la musique', salut: 'Bonne fête de la musique !', effet: 'notes', decors: ['gramophone'], dates: (a) => [jour(a, 6, 17), jour(a, 6, 25)], mot: 'Vous entendez ? Tout le village joue ! J’ai retrouvé un vieux gramophone au grenier. Il est à vous si vous jouez aussi.' },
  { id: 'quatorze', nom: 'Le 14 juillet', salut: 'Vive le 14 juillet !', effet: 'tricolore', decors: ['fanions', 'lampions'], dates: (a) => [jour(a, 7, 8), jour(a, 7, 18)], mot: 'Ce soir, bal et feu d’artifice ! Il nous manque un mât tricolore et des lampions pour la place. Vous nous aidez à les gagner ?' },
  { id: 'halloween', nom: 'Halloween', salut: 'Bouh ! C’est Halloween !', effet: 'lueurs', decors: ['fantome', 'chaudron'], dates: (a) => [jour(a, 10, 22), jour(a, 11, 3)], mot: 'Bouh ! Je vous ai fait peur ? Un petit fantôme bien gentil cherche une maison, et mon chaudron aussi. Jouez pour les adopter !' },
  { id: 'noel', nom: 'Noël', salut: 'Joyeux Noël !', effet: 'neige', decors: ['cadeaux', 'traineau', 'renne', 'painepices', 'cassenoisette', 'bouleneige', 'trainnoel', 'cheminee'], dates: (a) => [jour(a, 12, 5), jour(a + 1, 1, 20)], tard: { apres: (a) => jour(a, 12, 28), salut: 'C’est encore Noël ici !' }, mot: 'Joyeux Noël ! Le Père Noël a garé son traîneau quelque part sur l’île, avec huit cadeaux, tous différents. Jouez quelques parties, ils sont pour vous !' },
  { id: 'nouvelan', nom: 'Le Nouvel An', salut: 'Bonne année !', effet: 'feux', decors: ['fusees'], dates: (a) => [jour(a, 12, 29), jour(a + 1, 1, 8)], mot: 'Bonne année, et surtout bonne santé ! On tire les fusées depuis la plage : gagnez les vôtres en jouant.' },
];
export const feteParId = (id) => FETES.find((f) => f.id === id) || null;

/** Un cadeau après tant de parties finies (gagnées ou non) pendant la fête. */
export const PALIERS = [2, 5, 9, 14];
const SUITE = [...PALIERS, 19, 24, 30, 36, 42, 48];
/** Une grande fête a plus de cadeaux que de paliers : on les gagne tous, un de chaque. */
export const grandeFete = (fete) => fete.decors.length > PALIERS.length;
/** Ses cadeaux dans l'ordre, ceux déjà gagnés d'abord : [{ type, parties }]. s.types : ce qui a été gagné (avant la 1.2, les deux premiers à tour de rôle). */
export function cadeauxDe(e, fete) {
  const s = e.fetes.faites[fete.cle] || {}, gagnes = Array.from({ length: s.gagnes || 0 }, (_, i) => s.types?.[i] || fete.decors[i % Math.min(2, fete.decors.length)]);
  const types = grandeFete(fete) ? [...gagnes, ...fete.decors.filter((t) => !gagnes.includes(t))] : PALIERS.map((_, i) => fete.decors[i % fete.decors.length]);
  return types.map((type, i) => ({ type, parties: SUITE[i] }));
}

export const fetesNeuves = () => ({ stock: {}, faites: {}, vues: {}, recus: 0, dit: 0 });

const enDate = (f, a) => { const [debut, fin] = f.dates(a); return { ...f, annee: a, cle: `${f.id}:${a}`, debut, fin }; };

/** Les fêtes du calendrier ce jour-là. Deux peuvent se chevaucher (le Nouvel An au milieu de Noël) : celle qui a commencé en dernier d'abord. */
export function fetesDuJour(date) {
  const j = plus(date, 0), a = j.getFullYear();
  return [a - 1, a].flatMap((an) => FETES.map((f) => enDate(f, an))).filter((f) => f.debut <= j && j <= f.fin).sort((x, y) => y.debut - x.debut)
    .map((f) => (f.tard && j > f.tard.apres(f.annee) ? { ...f, salut: f.tard.salut } : f));
}
/** La fête du jour, celle dont l'île se pare ; ou null. */
export const feteDuJour = (date) => fetesDuJour(date)[0] || null;
/** Celle de cette île : e.fetes.essai (mode développeur) passe devant le calendrier. */
export function fetesDe(e, date) {
  const essai = feteParId(e.fetes.essai);
  return essai ? [{ ...essai, annee: 'essai', cle: `${essai.id}:essai`, debut: plus(date, 0), fin: plus(date, 0), essai: true }] : fetesDuJour(date);
}
export const feteDe = (e, date) => fetesDe(e, date)[0] || null;
/** Les fêtes à venir (et celle en cours), dans l'ordre, sur un an. */
export function calendrier(date) {
  const j = plus(date, 0), a = j.getFullYear();
  return FETES.map((f) => [a - 1, a, a + 1].map((an) => enDate(f, an)).find((x) => x.fin >= j)).sort((x, y) => x.debut - y.debut);
}

/** Où en est-on dans cette fête : { parties, gagnes, prochain: { type, reste, de, vers } | null }. */
export function avancement(e, fete) {
  const { parties = 0, gagnes = 0 } = e.fetes.faites[fete.cle] || {};
  const cadeaux = cadeauxDe(e, fete), c = cadeaux[gagnes];
  // si elle a déjà joué plus que le palier (des cadeaux ajoutés en cours de fête), la prochaine partie suffit
  const vers = c && Math.max(c.parties, parties + 1), de = c && Math.min(parties, cadeaux[gagnes - 1]?.parties || 0);
  return { parties, gagnes, cadeaux, prochain: c ? { type: c.type, reste: vers - parties, de, vers } : null };
}

/** Une partie vient de se finir : elle compte pour toutes les fêtes du jour. Le cadeau gagné (son type), ou null. */
export const noterFete = (e, date) => noterFetes(e, date)[0] || null;
export const noterFetes = (e, date) => fetesDe(e, date).map((f) => noterUne(e, f)).filter(Boolean);
function noterUne(e, fete) {
  const s = (e.fetes.faites[fete.cle] ||= { parties: 0, gagnes: 0 });
  s.parties++;
  const cadeaux = cadeauxDe(e, fete), type = cadeaux[s.gagnes]?.type;
  if (!type || s.parties < cadeaux[s.gagnes].parties) return null;
  s.types = [...cadeaux.slice(0, s.gagnes).map((c) => c.type), type];
  s.gagnes++;
  e.fetes.stock[type] = (e.fetes.stock[type] || 0) + 1;
  e.fetes.recus++;
  return type;
}

/** Combien de cadeaux de cette fête a-t-elle déjà gagnés, toutes années confondues ? */
export const cadeauxGagnes = (e, id) => Object.entries(e.fetes.faites).reduce((s, [k, v]) => s + (k.startsWith(`${id}:`) && !k.endsWith(':essai') ? v.gagnes : 0), 0);

/** Mode développeur : on essaie une fête (ou on arrête, avec null). */
export function essayerFete(e, id) {
  if (id && feteParId(id)) { e.fetes.essai = id; delete e.fetes.faites[`${id}:essai`]; delete e.fetes.vues[`${id}:essai`]; } else delete e.fetes.essai;
}
