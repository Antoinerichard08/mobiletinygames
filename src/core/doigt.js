// Un toucher ne compte qu'une fois.
//
// Quand un jeu répond dès que le doigt se pose ou se lève, le navigateur envoie quand même un « clic » juste après, au
// même endroit. Si une fenêtre ou des boutons viennent d'apparaître sous le doigt, c'est sur eux que ce clic tombe : le
// carnet du phare se refermait aussitôt ouvert quand son bouton « Fermer » arrivait là où l'on venait de toucher.
// Ici, un clic n'est accepté que s'il tombe sur ce que l'on touchait vraiment.

let pose = null; // { cible, parents, x, y } : ce qu'il y avait sous le doigt quand il s'est posé
let calme = 0;

const maintenant = () => performance.now();
// On compare de bouton à bouton : un bouton s'enfonce quand on appuie, et le doigt se retrouve sur un autre de ses morceaux.
const CE_QUI_SE_TOUCHE = 'button, a, label, summary, input, select, [role], [data-i], [data-id], [data-n]';
const entier = (e) => e.closest?.(CE_QUI_SE_TOUCHE) || e;
const lies = (a, b) => { const x = entier(a), y = entier(b); return x === y || x.contains(y) || y.contains(x); };

/** Quelque chose vient d'apparaître : on laisse le temps de le voir avant qu'un deuxième petit coup de doigt n'y réponde. */
export function laisserArriver(ms = 300) {
  calme = Math.max(calme, maintenant() + ms);
}

/**
 * Ce clic vise-t-il autre chose que ce que l'on touchait ?
 * @param {{ cible: Node, parents: Node[], x: number, y: number }} p
 * @param {Node} cible       ce qui reçoit le clic
 * @param {(x, y) => Node}   sous  ce qu'il y a maintenant à cet endroit
 */
export function clicEgare(p, cible, sous) {
  if (lies(p.cible, cible)) return false;
  if (p.cible.isConnected) {
    // le navigateur arrondit un doigt posé juste à côté d'un bouton : rien n'est venu s'interposer, c'est un vrai toucher
    const ici = sous(p.x, p.y);
    return !(ici && lies(p.cible, ici));
  }
  // ce que l'on touchait a été redessiné entre-temps : on accepte son remplaçant, au même endroit de la page
  const reste = p.parents.find((n) => n.isConnected);
  return !(reste && reste !== document.body && reste !== document.documentElement && reste.contains(cible));
}

/** À appeler une fois, au démarrage. */
export function garderLesTouchers() {
  addEventListener('pointerdown', (e) => {
    pose = e.target instanceof Element ? { cible: e.target, parents: e.composedPath().filter((n) => n instanceof Element), x: e.clientX, y: e.clientY } : null;
  }, true);
  addEventListener('pointercancel', () => { pose = null; }, true);
  addEventListener('click', (e) => {
    const p = pose;
    pose = null;
    if (!e.isTrusted || e.detail === 0) return; // clavier, lecteur d'écran
    if (maintenant() < calme || (p && clicEgare(p, e.target, (x, y) => document.elementFromPoint(x, y)))) {
      e.stopImmediatePropagation();
      e.preventDefault();
    }
  }, true);
}
