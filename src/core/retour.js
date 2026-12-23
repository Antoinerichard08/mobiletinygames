// Le bouton Retour du téléphone (Android) ferme d'abord la fenêtre ouverte, avant de quitter l'écran.
// Chrome le permet avec CloseWatcher ; ailleurs (iPhone : pas de bouton Retour), rien à faire.

/**
 * À appeler quand une fenêtre s'ouvre. `fermer` est appelée si l'on touche Retour (ou Échap).
 * @returns {() => void} à appeler quand la fenêtre se ferme autrement
 */
export function surRetour(fermer) {
  if (typeof window === 'undefined' || !window.CloseWatcher) return () => {};
  let veilleur = null;
  try {
    veilleur = new window.CloseWatcher();
    veilleur.onclose = () => { veilleur = null; fermer(); };
  } catch {
    return () => {};
  }
  return () => {
    if (!veilleur) return;
    veilleur.onclose = null;
    veilleur.destroy();
    veilleur = null;
  };
}

/** La même chose pour une fenêtre retirée de la page d'une façon ou d'une autre : on arrête de veiller dès qu'elle n'y est plus. */
export function retourFerme(element, fermer) {
  const oublier = surRetour(() => { if (element.isConnected) fermer(); });
  const o = new MutationObserver(() => { if (!element.isConnected) { o.disconnect(); oublier(); } });
  o.observe(document.body, { childList: true });
  return oublier;
}
