// Fait réfléchir l'ordinateur en arrière-plan, pour que l'écran ne se fige jamais.
import { choisirCoup, TEMPS_MAX } from './ia.js';

self.onmessage = (e) => {
  const { id, plateau, camp, N, niveau } = e.data;
  const coup = choisirCoup(plateau, camp, N, { niveau, tempsMax: TEMPS_MAX });
  self.postMessage({ id, coup });
};
