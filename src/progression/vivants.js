// Les petites vies de la route : un mouton qui saute, une barque qui tangue, une cheminée qui fume, un lampion qui
// clignote. Ces objets sont posés par la page (et non peints dans le décor), puis animés en CSS (carte.css, « rtv- »).
// Tout reste discret : des gestes lents, de longues pauses, et chacun à son moment.
import { S } from '../core/tuiles.js';
import { DESSINS } from './paysage.js';
import { hash } from './matiere.js';

const GESTES = {
  // un petit bond de temps en temps
  saute: 'moutons renard lama manchots oies oursBlanc panda singe grenouille licorne lutin herisson renne amiVert triceratops lion crabe chatBarriere phoque',
  // tangue sur l'eau
  flotte: 'voilier canards ilot drakkar baleine iceberg pirogue tortue nenuphars dauphin',
  // va et vient dans l'air ou sous l'eau
  derive: 'nuage montgolfiere dirigeable oiseaux cerfVolant soucoupe satellite astronaute ileVolante poissons sousMarin meduses pieuvre fantomes comete libellules',
  // ondule sous le vent, le pied au sol
  ondule: 'palmier roseaux lavande tournesols tulipes bambous algues fougere acacia cerisier fleursLune plantesRoses ballons drapeau lampions lampes tapis sucettes',
  // s'épanouit puis s'efface
  eclate: 'feuArtifice',
  // hoche la tête (à peine)
  respire: 'elephant girafe chameau buffle diplodocus escargot paon arcEnCiel',
};
const GESTE = Object.fromEntries(Object.entries(GESTES).flatMap(([g, noms]) => noms.split(' ').map((n) => [n, g])));
/** D'où sort la fumée, dans la case de 32 × 32. */
const FUMEES = { maison: [23, 8], cabane: [23, 9], mas: [23, 11], ferme: [23, 6], chalet: [23, 8], maisonRouge: [23, 2], ponton: [20, 5], maisonChampi: [23, 2], volcan: [16, 8], tente: [28, 20], petitTrain: [23, 9] };
/** Une lueur qui bat doucement : [x, y, rayon, couleur]. */
const LUEURS = {
  phare: [16, 6, 9, '#fff0a0'], reverbere: [16, 7, 13, '#ffe88a'], lanternePierre: [16, 15, 9, '#ffe88a'], sapinNoel: [16, 3, 8, '#fff0a0'], manoir: [17, 18, 10, '#ffc93c'],
  arbreLanternes: [24, 12, 7, '#ffc93c'], cristaux: [16, 14, 11, '#c8f8ff'], tresor: [16, 18, 10, '#ffe88a'], etoiles: [9, 9, 8, '#fff6c0'], sapinsEtoiles: [16, 2, 7, '#fff0a0'],
  fontaine: [16, 8, 9, '#dff4ff'], grandeRoue: [16, 14, 15, '#ffd0e0'], manege: [16, 13, 14, '#ffe88a'], braises: [12, 25, 9, '#ff9a3c'], igloo: [17, 28, 7, '#ffe0a0'], tenteNomade: [16, 27, 8, '#ffd98a'], chateauCiel: [16, 12, 11, '#fff0fa'], immeubles: [16, 14, 13, '#ffe88a'],
};

/** Vrai si la page doit poser cet objet elle-même. (Le vent n'agite qu'une plante sur deux.) */
export const vivant = (o) => o.image === 'batiments' || (o.image === 'route' && Boolean(GESTE[o.nom]) && (GESTE[o.nom] !== 'ondule' || hash(o.x, o.a, 401) > 0.45));

const span = (classe, style) => { const e = document.createElement('span'); e.className = classe; e.style.cssText = style; return e; };
const image = ([c, r]) => `--c:${c};--r:${r}`;

/**
 * Les éléments à poser pour un objet du paysage (aucun s'il est entièrement peint et ne fume ni ne brille).
 * @param {object} o     un objet de paysage.js
 * @param {number} g, h  le coin haut gauche de sa case, en pixels d'écran
 * @param {number} px    la taille d'un pixel d'art
 */
export function animerObjet(o, g, h, px) {
  if (o.t !== 32 && o.image !== 'batiments') return null;
  const k = hash(o.x, o.a, 402), retard = (duree) => `animation-delay:${-(k * duree).toFixed(1)}s;animation-duration:${duree.toFixed(1)}s`;
  const boite = span('rtv', `left:${g}px;top:${h}px`);
  if (o.image === 'batiments') { // le moulin : son corps, puis ses ailes qui tournent (deux images)
    boite.append(span('rtv-moulin', ''));
    S.ailes.forEach(([c, r], i) => boite.append(span(`rtv-ailes a${i}`, `--c:${c};--r:${r}`)));
    return boite;
  }
  const geste = vivant(o) ? GESTE[o.nom] : null;
  if (geste) boite.append(span(`rt-dessin rtv-${geste}`, `${image(DESSINS[o.nom])};${retard({ saute: 9, flotte: 3.6, derive: 11, ondule: 5.5, eclate: 6.5, respire: 7 }[geste] * (0.85 + k * 0.4))}`));
  const lueur = LUEURS[o.nom], fumee = FUMEES[o.nom];
  if (lueur) { const [x, y, r, c] = lueur; boite.append(span('rtv-lueur', `left:${(x - r) * px}px;top:${(y - r) * px}px;width:${r * 2 * px}px;height:${r * 2 * px}px;--lueur:${c};${retard(4 + k * 3)}`)); }
  if (fumee) for (let i = 0; i < 3; i++) boite.append(span('rtv-fumee', `left:${(fumee[0] - 1) * px}px;top:${(fumee[1] - 2) * px}px;animation-delay:${(-k * 6 - i * 1.7).toFixed(1)}s`));
  return boite.childElementCount ? boite : null;
}
