// L'île se joue à l'horizontale, dans un seul sens, choisi en l'ouvrant : elle ne tourne plus jamais ensuite, de quelque
// façon qu'on tienne le téléphone.
// - Dans l'appli installée, l'écran lui-même est verrouillé (coucher).
// - Dans un simple onglet, ou sur iPhone, le verrou est refusé et le téléphone tourne la page à sa guise : la scène tourne
//   alors d'autant dans l'autre sens (creerBoussole), et reste où elle était par rapport au téléphone.

/** De combien de quarts de tour la page est-elle tournée par rapport au téléphone ? (0 : droit, 1 : couché, le haut à gauche…) */
export function quartEcran(f = window) {
  const angle = f.orientation ?? f.screen?.orientation?.angle ?? 0; // `orientation` : le même sens partout, anciens iPhone compris
  return ((Math.round(angle / 90) % 4) + 4) % 4;
}

/** Garde la scène fixe par rapport au téléphone. */
export function creerBoussole() {
  let fixe = null, dernier = 0;
  const bon = (q, droit) => q % 2 === (droit ? 1 : 0);
  return {
    /** La page est couchée, et la scène y est d'aplomb : c'est le sens à garder. */
    fixer(ecran) { fixe = ecran; dernier = 0; },
    /** Quarts de tour à donner à la scène. `droit` : la page est plus haute que large ; `ecran` : quartEcran(). */
    quarts(droit, ecran) {
      if (fixe === null) fixe = (ecran + (droit ? 1 : 0)) % 4;
      const q = (fixe - ecran + 4) % 4;
      // l'angle et la taille n'arrivent pas toujours ensemble : la scène reste couchée quoi qu'il arrive
      dernier = bon(q, droit) ? q : bon(dernier, droit) ? dernier : droit ? 1 : 0;
      return dernier;
    },
  };
}

const COUCHES = ['landscape-primary', 'landscape-secondary'];
let verrou = null;

/** Verrouille l'écran à l'horizontale, dans un seul sens. Vrai quand c'est fait ; faux si le téléphone refuse. */
export async function coucher() {
  const ecran = screen.orientation;
  if (!ecran?.lock) return false;
  const sens = verrou = COUCHES.includes(ecran.type) ? ecran.type : COUCHES[0]; // déjà couché : il reste exactement comme il est
  try { await ecran.lock(sens); } catch { if (verrou === sens) verrou = null; return false; }
  return verrou === sens;
}

/** Au retour dans l'appli, le téléphone a pu oublier le verrou. */
export function recoucher() {
  if (verrou) screen.orientation.lock(verrou).catch(() => {});
}

/** Rend l'écran au téléphone. */
export function redresser() {
  verrou = null;
  try { screen.orientation?.unlock?.(); } catch { /* rien */ }
}
