// En arrière-plan : préparer une donne que le solveur sait gagner, ou chercher le meilleur indice.
import { calculer } from './donne.js';

self.onmessage = (e) => self.postMessage({ id: e.data.id, ...calculer(e.data) });
