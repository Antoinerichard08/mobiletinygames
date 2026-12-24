// Qui attend une partie de quel jeu ? Les demandes de Rose, le voisin du jour et les missions, réunis pour les listes de jeux
// (l'accueil et « Jouer » sur l'île) : on choisit son jeu en sachant ce qu'il fera avancer. Sans dépendance au navigateur (testé avec Node).
import { lire } from '../core/stockage.js';
import { liste as missions, jeuPrecis } from '../progression/missions.js';
import { migrer } from './regles.js';
import { buts } from './campagne.js';
import { avancementService } from './services.js';
import { jourOuvert, conditionDuJour } from '../progression/niveaux.js';

/** { jeu | 'niveaux' (la route) : [{ genre: 'rose' | 'voisin' | 'aventure' | 'mission', texte }] } ; `e` : l'état de l'île (celui qui est affiché, ou la sauvegarde). */
export function attentes(e = null) {
  const out = {}, noter = (jeu, genre, texte) => { (out[jeu] ||= []).push({ genre, texte }); };
  e ||= lire('ile', null) && migrer(lire('ile', null), Date.now());
  if (e) {
    for (const b of buts(e)) {
      const jeu = { gagner: b.jeu, puzzles: 'puzzle', aventure: 'niveaux' }[b.t];
      if (jeu && !b.ok) noter(jeu, 'rose', b.n > 1 ? `Rose ${b.fait}/${b.n}` : 'Rose');
    }
    for (const x of e.services?.liste || []) if (x.t === 'jouer' && !x.fait && !avancementService(e, x).pret) noter(x.jeu, 'voisin', 'Voisin');
  }
  const jour = jourOuvert();
  if (jour) noter(jour.jeu, 'aventure', ['Aventure', conditionDuJour(jour)].filter(Boolean).join(' : '));
  for (const m of missions()) {
    const jeu = m.id === 'niveau' ? 'niveaux' : jeuPrecis(m);
    if (jeu && !m.faite) noter(jeu, 'mission', 'Mission');
  }
  return out;
}

/** Les petites étiquettes d'un jeu (ou rien). */
export const etiquettes = (liste = []) => (liste.length ? `<span class="attentes">${liste.map((a) => `<i class="${a.genre}">${a.texte}</i>`).join('')}</span>` : '');
