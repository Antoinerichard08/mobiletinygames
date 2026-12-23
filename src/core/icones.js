// Icônes de l'interface des jeux, dessinées au trait (héritent de la couleur du texte).
const trait = (d) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;

export const ICONES = {
  annuler: trait('<path d="M8 5L4 9l4 4"/><path d="M4 9h10a5.5 5.5 0 0 1 0 11H9"/>'),
  crayon: trait('<path d="M4 20l1-4.5L16.5 4a2.1 2.1 0 0 1 3 0l.5.5a2.1 2.1 0 0 1 0 3L8.5 19z"/><path d="M14.5 6l3.5 3.5"/>'),
  indice: trait('<path d="M9 17.5c0-2-3-3.5-3-7.5a6 6 0 0 1 12 0c0 4-3 5.5-3 7.5z"/><path d="M9.7 21h4.6"/>'),
  verifier: trait('<path d="M4.5 12.5l5 5 10-11"/>'),
  gomme: trait('<path d="M9 19h11"/><path d="M4.6 13.4l8.3-8.3a2 2 0 0 1 2.8 0l3.7 3.7a2 2 0 0 1 0 2.8L12 19H8.7l-4.1-4.1a1.1 1.1 0 0 1 0-1.5z"/><path d="M9 9l6 6"/>'),
  monter: trait('<path d="M12 20V9"/><path d="M7 13.5L12 8.5l5 5"/><path d="M5 4h14"/>'),
  nouveau: trait('<path d="M12 5v14M5 12h14"/>'),
  menu: trait('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  fermer: trait('<path d="M6 6l12 12M18 6L6 18"/>'),
  reglages: trait('<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/>'),
  recommencer: trait('<path d="M19.5 12a7.5 7.5 0 1 1-2.3-5.4"/><path d="M19.5 3.5v4h-4"/>'),
};
