// L'île se joue à l'horizontale. « Paysage » laisse le téléphone choisir entre les deux sens, et donc retourner l'image
// au moindre mouvement : dès qu'il est tenu couché, on fixe le sens. Il ne change que si on le tient vraiment dans l'autre.
// (Dans l'appli installée ; dans un simple onglet, le navigateur refuse et la scène est tournée par index.js.)

const PESANTEUR = 9.8;
/** L'image est-elle d'aplomb ? 1 : bien droite, 0 : téléphone à plat ou de côté, -1 : à l'envers. */
export const aplomb = (x, y, angle) => (x * Math.sin(angle * Math.PI / 180) + y * Math.cos(angle * Math.PI / 180)) / PESANTEUR;

const ENVERS = { 'landscape-primary': 'landscape-secondary', 'landscape-secondary': 'landscape-primary' };
const DROIT = 0.5, RETOURNE = -0.6, POUR_FIXER = 500, POUR_RETOURNER = 1200;

/** Que faire d'après la façon dont le téléphone est tenu ? À appeler plusieurs fois par seconde ; renvoie le sens à fixer, ou null. */
export function creerVeilleur() {
  let fixe = null, depuis = null;
  return {
    fixer(sens) { fixe = sens; depuis = null; },
    regarder(sens, droit, t) {
      if (!(sens in ENVERS)) { depuis = null; return null; }
      const voulu = fixe === null ? (droit > DROIT ? sens : null) : (droit < RETOURNE ? ENVERS[sens] : null);
      if (!voulu) { depuis = null; return null; }
      depuis ??= t;
      if (t - depuis < (fixe === null ? POUR_FIXER : POUR_RETOURNER)) return null;
      this.fixer(voulu);
      return voulu;
    },
  };
}

let surMouvement = null;

/** Demande l'écran à l'horizontale. Se termine quand le téléphone a tourné, ou refusé. */
export async function coucher() {
  redresser();
  const ecran = screen.orientation;
  if (!ecran?.lock) return;
  const veilleur = creerVeilleur();
  let vu = 0;
  const moi = surMouvement = ({ accelerationIncludingGravity: g, timeStamp: t }) => {
    if (!g || g.x === null || t - vu < 150) return;
    vu = t;
    const sens = veilleur.regarder(ecran.type, aplomb(g.x, g.y, ecran.angle), t);
    if (sens) ecran.lock(sens).catch(() => {});
  };
  const deja = ecran.type in ENVERS ? ecran.type : null;
  try {
    await ecran.lock(deja || 'landscape'); // déjà couché : il reste exactement comme il est
  } catch { return; }
  if (surMouvement !== moi) return; // on a quitté l'île entre-temps
  if (deja) veilleur.fixer(deja);
  window.addEventListener('devicemotion', moi);
}

/** Rend l'écran au téléphone. */
export function redresser() {
  if (surMouvement) window.removeEventListener('devicemotion', surMouvement);
  surMouvement = null;
  try { screen.orientation?.unlock?.(); } catch { /* rien */ }
}
