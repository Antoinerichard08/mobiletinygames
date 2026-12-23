// La science : six ères, trente-quatre découvertes, et la Maison des savants qui les mène.
// Sans dépendance au navigateur (testé avec Node) ; toutes les fonctions reçoivent l'heure `t` (ms).
//
// - Le SAVOIR se gagne en jouant aux autres jeux (et la Maison des savants en produit un peu, toute seule).
// - Une DÉCOUVERTE coûte du savoir et un peu de temps ; une partie gagnée la fait avancer, comme les chantiers.
//   Elle ouvre un bâtiment, une décoration, ou rend l'archipel plus efficace.
// - L'ÈRE de la ville est le niveau de la Maison des savants. Toutes les découvertes d'une ère faites, on
//   l'agrandit, et l'ère suivante commence : nouvelles découvertes, et nouveaux niveaux pour les bâtiments.
//
// L'état est rangé dans la sauvegarde de l'île :
//   e.science = { savoir, connues: { id: 1 }, enCours: { id, debut, fin } | null, ere, annonces: ['d:id' | 'e:n'] }

const HEURE = 60 * 60 * 1000;

/** chapitre : quand l'histoire permet d'y entrer. */
export const ERES = [
  null,
  { nom: 'Pionniers', titre: 'L’ère des Pionniers', chapitre: 1, couleur: '#c8a02c', recit: 'Du bois, du blé, des bras courageux : tout commence.' },
  { nom: 'Artisans', titre: 'L’ère des Artisans', chapitre: 7, couleur: '#a56243', recit: 'Le fer, la pierre et les beaux outils. Chaque métier a son atelier.' },
  { nom: 'Lumières', titre: 'L’ère des Lumières', chapitre: 14, couleur: '#4f8f8a', recit: 'On observe, on dessine, on comprend. Les idées éclairent autant que le phare.' },
  { nom: 'Vapeur', titre: 'L’ère de la Vapeur', chapitre: 27, couleur: '#ab523a', recit: 'De l’eau, du feu… et tout se met à tourner. Les premiers rails traversent l’île.' },
  { nom: 'Électricité', titre: 'L’ère de l’Électricité', chapitre: 34, couleur: '#c98a00', recit: 'Une étincelle, et la nuit s’éclaire. Les façades brillent, la radio chante.' },
  { nom: 'Étoiles', titre: 'L’ère des Étoiles', chapitre: 41, couleur: '#3f6f9f', recit: 'Le soleil et le vent nous donnent leur force. Et si nous allions voir là-haut ?' },
];
export const NB_ERES = ERES.length - 1;
/** Les niveaux 6, 7 et 8 des bâtiments arrivent avec les ères 4, 5 et 6. */
export const ereDuNiveau = (niveau) => (niveau > 5 ? niveau - 2 : 1);

/**
 * Les découvertes, ère par ère. savoir : le prix ; heures : la durée ; ouvre : ce qu'elle débloque (types de regles.js) ;
 * bonus : { bois | pierre | ble | etoiles : production, chantier : rapidité, reserve, savoirPartie, savoirMaison, troc, bouteille }.
 * mot : une petite histoire vraie, racontée à la découverte.
 */
export const DECOUVERTES = {
  outils: { ere: 1, nom: 'Outils affûtés', savoir: 12, heures: 0.5, bonus: { bois: 0.25 }, effet: 'Le bois arrive 25 % plus vite', mot: 'Une hache bien aiguisée coupe mieux, et fatigue moins le bûcheron.' },
  semis: { ere: 1, nom: 'Semis en ligne', savoir: 20, heures: 1, bonus: { ble: 0.25 }, effet: 'Le blé pousse 25 % plus vite', mot: 'En rangs bien droits, chaque épi a sa part de soleil.' },
  poulies: { ere: 1, nom: 'Cordes et poulies', savoir: 32, heures: 1.5, bonus: { pierre: 0.25 }, effet: 'La pierre arrive 25 % plus vite', mot: 'Avec quatre poulies, on soulève quatre fois plus lourd.' },
  cadran: { ere: 1, nom: 'Cadran solaire', savoir: 45, heures: 2, ouvre: ['cadran'], effet: 'Une nouvelle décoration', mot: 'Son ombre donne l’heure depuis plus de trois mille ans.' },

  fer: { ere: 2, nom: 'Travail du fer', savoir: 55, heures: 2, ouvre: ['forge'], effet: 'Un nouveau bâtiment : la forge', mot: 'Le fer rougit, puis on le frappe : il prend la forme qu’on veut.' },
  greniers: { ere: 2, nom: 'Grands greniers', savoir: 60, heures: 2, bonus: { reserve: 0.5 }, effet: 'Les réserves sont 50 % plus grandes', mot: 'Bien au sec, le blé se garde plusieurs années.' },
  charpente: { ere: 2, nom: 'Charpente', savoir: 70, heures: 3, bonus: { chantier: 0.2 }, effet: 'Les chantiers sont plus rapides', mot: 'Tenon, mortaise : des toits entiers tiennent sans un seul clou.' },
  boussole: { ere: 2, nom: 'Boussole', savoir: 75, heures: 3, bonus: { bouteille: 1 }, effet: 'Deux fois plus de bouteilles à la mer', mot: 'Son aiguille montre le nord, même au milieu du brouillard.' },
  irrigation: { ere: 2, nom: 'Irrigation', savoir: 85, heures: 4, bonus: { ble: 0.25 }, effet: 'Le blé pousse encore plus vite', mot: 'Un petit canal, et le champ n’a plus jamais soif.' },
  imprimerie: { ere: 2, nom: 'Imprimerie', savoir: 95, heures: 4, bonus: { savoirPartie: 1 }, effet: '+1 savoir à chaque partie', mot: 'Avant elle, il fallait des mois pour recopier un livre à la main.' },

  verre: { ere: 3, nom: 'Verre soufflé', savoir: 120, heures: 5, ouvre: ['serre'], effet: 'Un nouveau bâtiment : la serre', mot: 'Du sable, du feu, et beaucoup de souffle.' },
  ballon: { ere: 3, nom: 'Montgolfière', savoir: 130, heures: 5, ouvre: ['montgolfiere'], effet: 'Une nouvelle décoration', mot: 'Ses premiers passagers furent un mouton, un canard et un coq !' },
  botanique: { ere: 3, nom: 'Botanique', savoir: 140, heures: 6, bonus: { bois: 0.25 }, effet: 'Le bois arrive encore plus vite', mot: 'Chaque plante a son nom latin, et parfois le nom de qui l’a trouvée.' },
  geologie: { ere: 3, nom: 'Géologie', savoir: 150, heures: 6, bonus: { pierre: 0.25 }, effet: 'La pierre arrive encore plus vite', mot: 'Dans une falaise, chaque couche raconte des milliers d’années.' },
  comptoirs: { ere: 3, nom: 'Comptoirs', savoir: 160, heures: 7, bonus: { troc: 1 }, effet: 'Les bateaux échangent 2 contre 1', mot: 'Les épices voyageaient deux ans avant d’arriver dans nos cuisines.' },
  encyclopedie: { ere: 3, nom: 'Encyclopédie', savoir: 180, heures: 8, bonus: { savoirMaison: 0.5 }, effet: 'La Maison des savants travaille plus vite', mot: 'Vingt-huit volumes pour ranger tout le savoir de l’époque.' },

  vapeur: { ere: 4, nom: 'Machine à vapeur', savoir: 230, heures: 8, ouvre: ['manufacture'], effet: 'Un nouveau bâtiment : la manufacture', mot: 'Le couvercle d’une bouilloire qui se soulève : tout est parti de là, dit-on.' },
  rail: { ere: 4, nom: 'Chemin de fer', savoir: 240, heures: 8, ouvre: ['rails', 'gare'], effet: 'Les rails et la gare', mot: 'Les premiers voyageurs avaient peur d’aller à trente kilomètres à l’heure.' },
  telegraphe: { ere: 4, nom: 'Télégraphe', savoir: 220, heures: 8, ouvre: ['telegraphe'], effet: 'Une nouvelle décoration', mot: 'Point, trait, point : un message traverse l’océan en quelques minutes.' },
  grue: { ere: 4, nom: 'Grue à vapeur', savoir: 250, heures: 9, bonus: { chantier: 0.25 }, effet: 'Les chantiers sont encore plus rapides', mot: 'Une seule grue fait le travail de cinquante personnes.' },
  moissonneuse: { ere: 4, nom: 'Moissonneuse', savoir: 250, heures: 9, bonus: { ble: 0.5 }, effet: 'Le blé pousse 50 % plus vite', mot: 'Une matinée suffit, là où il fallait toute une semaine.' },

  dynamo: { ere: 5, nom: 'Dynamo', savoir: 300, heures: 10, ouvre: ['centrale'], effet: 'Un nouveau bâtiment : la centrale', mot: 'On tourne la roue, et la lampe du vélo s’allume : c’est elle !' },
  ampoule: { ere: 5, nom: 'Ampoule', savoir: 290, heures: 10, ouvre: ['reverbere'], effet: 'Une nouvelle décoration', mot: 'On a essayé des milliers de filaments avant de trouver le bon.' },
  automobile: { ere: 5, nom: 'Automobile', savoir: 300, heures: 10, ouvre: ['auto'], effet: 'Une nouvelle décoration', mot: 'Le premier long voyage en auto, c’est Bertha Benz qui l’a fait, en 1888.' },
  cinematographe: { ere: 5, nom: 'Cinématographe', savoir: 320, heures: 11, ouvre: ['cinema'], effet: 'Un nouveau bâtiment : le cinéma', mot: 'Vingt-quatre images par seconde, et l’œil croit que tout bouge.' },
  radio: { ere: 5, nom: 'Radio', savoir: 310, heures: 11, ouvre: ['antenne'], bonus: { savoirPartie: 1 }, effet: 'Une antenne, et +1 savoir par partie', mot: 'La musique traverse les murs, et même les montagnes.' },
  scierie: { ere: 5, nom: 'Scierie électrique', savoir: 310, heures: 11, bonus: { bois: 0.5, pierre: 0.5 }, effet: 'Bois et pierre 50 % plus vite', mot: 'Plus besoin de la rivière pour faire tourner la scie.' },

  solaire: { ere: 6, nom: 'Énergie solaire', savoir: 360, heures: 12, ouvre: ['panneaux'], effet: 'Une nouvelle décoration', mot: 'La lumière du soleil met huit minutes à venir jusqu’à nous.' },
  vent: { ere: 6, nom: 'Éoliennes', savoir: 360, heures: 12, ouvre: ['eolienne'], effet: 'Une nouvelle décoration', mot: 'Ce sont les petites-filles de nos moulins.' },
  robots: { ere: 6, nom: 'Robots jardiniers', savoir: 390, heures: 12, ouvre: ['robot'], bonus: { reserve: 0.5 }, effet: 'Un robot, et des réserves plus grandes', mot: 'Le mot « robot » a été inventé pour une pièce de théâtre, en 1920.' },
  telescope: { ere: 6, nom: 'Grand télescope', savoir: 400, heures: 12, ouvre: ['planetarium'], effet: 'Un nouveau bâtiment : le planétarium', mot: 'Regarder une étoile, c’est la voir telle qu’elle était il y a longtemps.' },
  biosphere: { ere: 6, nom: 'Jardin sous bulle', savoir: 390, heures: 12, ouvre: ['bulle'], effet: 'Une nouvelle décoration', mot: 'Un petit monde à lui tout seul, avec sa pluie et ses oiseaux.' },
  fusee: { ere: 6, nom: 'Fusée', savoir: 440, heures: 14, ouvre: ['fusee'], effet: 'Un nouveau bâtiment : la fusée !', mot: 'Il lui faut onze kilomètres par seconde pour quitter la Terre.' },
};
export const IDS = Object.keys(DECOUVERTES);
/** Quelle découverte ouvre ce bâtiment ou ce décor ? { type: id } */
export const DECOUVERTE_DE = Object.fromEntries(IDS.flatMap((id) => (DECOUVERTES[id].ouvre || []).map((type) => [type, id])));
export const decouvertesDe = (ere) => IDS.filter((id) => DECOUVERTES[id].ere === ere);

export const scienceNeuve = () => ({ savoir: 0, connues: {}, enCours: null, ere: 1, annonces: [] });

export const connait = (e, id) => Boolean(e.science?.connues[id]);
export const ere = (e) => e.science?.ere || 1;
export const nbConnues = (e) => Object.keys(e.science?.connues || {}).length;
/** Ce qu'il reste à découvrir dans une ère. */
export const restantes = (e, n) => decouvertesDe(n).filter((id) => !connait(e, id));

/** La somme d'un bonus sur toutes les découvertes faites (0.25 = +25 %). */
export const bonus = (e, quoi) => Object.keys(e.science?.connues || {}).reduce((s, id) => s + (DECOUVERTES[id]?.bonus?.[quoi] || 0), 0);
/** Les îles gardent une copie des bonus de production : chaque bâtiment sait ainsi à quel rythme il travaille. */
export function majBonus(e) {
  const b = Object.fromEntries(['bois', 'pierre', 'ble', 'savoir', 'reserve'].map((q) => [q, bonus(e, q === 'savoir' ? 'savoirMaison' : q)]));
  for (const ile of e.iles) ile.bonus = b;
}

/** Le savoir d'une partie : 1, ou 2 si elle est gagnée ; un niveau de l'Aventure et une mission en donnent un de plus. */
export function savoirDePartie(e, r, nbMissions = 0) {
  return 1 + (r.gagne ? 1 : 0) + (r.gagne && r.defi ? 1 : 0) + nbMissions + bonus(e, 'savoirPartie');
}

/** Peut-on lancer cette découverte ? null si oui, sinon la raison : 'connue', 'maison', 'en-cours', 'ere', 'savoir'. */
export function empechement(e, id, maison) {
  if (connait(e, id)) return 'connue';
  if (!maison) return 'maison';
  if (e.science.enCours) return 'en-cours';
  if (DECOUVERTES[id].ere > ere(e)) return 'ere';
  if (e.science.savoir < DECOUVERTES[id].savoir) return 'savoir';
  return null;
}
export function chercher(e, id, maison, t) {
  const raison = empechement(e, id, maison);
  if (raison) return { ok: false, raison };
  e.science.savoir -= DECOUVERTES[id].savoir;
  e.science.enCours = { id, debut: t, fin: t + DECOUVERTES[id].heures * HEURE };
  return { ok: true };
}
/** Une partie gagnée fait avancer la recherche en cours. */
export function avancerRecherche(e, minutes, t) {
  const r = e.science?.enCours;
  if (!r || r.fin <= t) return false;
  r.fin = Math.max(t, r.fin - minutes * 60 * 1000);
  return true;
}
/** Termine la recherche si son heure est venue. Renvoie l'identifiant de la découverte, ou null. */
export function actualiserScience(e, t) {
  const r = e.science?.enCours;
  if (!r || t < r.fin) return null;
  e.science.enCours = null;
  e.science.connues[r.id] = 1;
  e.science.annonces.push(`d:${r.id}`);
  majBonus(e);
  return r.id;
}
/** La Maison des savants vient d'atteindre ce niveau : la ville change d'ère. */
export function entrerDansEre(e, n) {
  if (n <= ere(e)) return false;
  e.science.ere = n;
  e.science.annonces.push(`e:${n}`);
  return true;
}
