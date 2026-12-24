// Réglages globaux.
// Mode développeur : crédits illimités (étoiles, ressources de l'île), tous les niveaux et bâtiments ouverts.
// Il s'active en ouvrant l'appli avec « ?dev=1 » à la fin de l'adresse, et se coupe avec « ?dev=0 »
// (ou le bouton de l'accueil) ; le choix est mémorisé sur le téléphone.
import { lire, ecrire } from './stockage.js';

/**
 * Mettre true pour que le mode développeur soit TOUJOURS actif, sur tous les téléphones (tests plus faciles).
 * Attention : tout y est ouvert et gratuit, l'histoire de l'île (un an de jeu) n'a alors plus de sens. Coupé depuis la version 1.0.0.
 */
export const DEV_TOUJOURS = false;
// (pas « dev » : avant la 1.0.0, un téléphone avait pu le garder allumé sous ce nom)
const CLE = 'essais';

export function modeDev() {
  if (DEV_TOUJOURS && typeof document !== 'undefined') return true;
  return lire(CLE, false) === true;
}

export function definirModeDev(actif) {
  ecrire(CLE, Boolean(actif));
}

/** À appeler au démarrage : lit ?dev=1 / ?dev=0 dans l'adresse. */
export function lireModeDevDansAdresse() {
  if (typeof location === 'undefined') return;
  const p = new URLSearchParams(location.search);
  if (p.has('dev')) definirModeDev(p.get('dev') === '1');
}

/** Étoiles affichées en mode développeur. */
export const ETOILES_DEV = 999999;
