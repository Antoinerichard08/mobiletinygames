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
  sauver: trait('<path d="M12 4v10"/><path d="M7.5 10L12 14.5l4.5-4.5"/><path d="M4.5 16v3.5h15V16"/>'),
  cadeau: trait('<path d="M4.5 11.5h15V20h-15z"/><path d="M3.5 7.5h17v4h-17z"/><path d="M12 7.5V20"/><path d="M12 7.5C8 7.5 7 3.5 9.3 3.5S12 7.5 12 7.5s.4-4 2.7-4S16 7.5 12 7.5z"/>'),
  oeil: trait('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>'),
  melanger: trait('<path d="M4 7h3.5c5 0 5 10 10 10H20"/><path d="M4 17h3.5c1.6 0 2.7-1 3.6-2.3M13.4 9.3C14.4 8 15.6 7 17.5 7H20"/><path d="M17.5 4.5L20 7l-2.5 2.5M17.5 14.5L20 17l-2.5 2.5"/>'),
  recommencer: trait('<path d="M19.5 12a7.5 7.5 0 1 1-2.3-5.4"/><path d="M19.5 3.5v4h-4"/>'),
};
